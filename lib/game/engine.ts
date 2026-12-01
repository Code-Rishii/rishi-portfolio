import type { HandId } from './data'
import { createDistinctGlyph, type Glyph } from './glyph'
import {
  CELL_DECOY,
  CELL_PLAIN,
  CELL_TARGET,
  GRID_GATE,
  GRID_WALL,
  exposedWallCells,
  generateMaze,
  isGate,
  isWall,
  type Maze,
} from './maze'
import { mulberry32, randomSeed, shuffle } from './rng'
import {
  GLYPH_RADIUS,
  TEX_SIZE,
  createGateTexture,
  createWallTexture,
  getSkyTheme,
  type SkyThemeId,
  type WallTheme,
} from './themes'

export const MAZE_SIZE = 17
export const TARGET_COUNT = 5
export const SYMBOL_SECONDS = 25
const PLANE = 0.66
const PLAYER_RADIUS = 0.22
const MAX_SHADE_DIST = 11.5
const DECOY_COUNT = 10
const PLAIN_COUNT = 4

export type GateState = {
  cell: number
  x: number
  y: number
  open: boolean
  openAmt: number
}

export type NearbyGate = {
  cell: number
  x: number
  y: number
  open: boolean
  dist: number
  playerInside: boolean
}

export type LockedTarget = {
  cell: number
  dist: number
  angle: number
  delta: number
}

export type NearestTargetInfo = {
  cell: number
  dist: number
  bearing: number
}

export type Engine = {
  maze: Maze
  gates: Record<number, GateState>
  px: number
  py: number
  angle: number
  input: { fwd: boolean; back: boolean; left: boolean; right: boolean; strafeL: boolean; strafeR: boolean }
  runToggle: boolean
  runHeld: boolean
  autoAim: boolean
  fireHeld: boolean
  movingSpeed: number
  jumpZ: number
  jumpV: number
  bobPhase: number
  bob: number
  dashUntil: number
  perks: {
    boostUntil: number
    boostCd: number
    skillUntil: number
    skillCd: number
    handUntil: number
    handCd: number
    handKind: HandId | null
  }
  nextFireAt: number
  flashCell: number
  flashUntil: number
  score: number
  glyphs: number
  melee: number
  timeLeft: number
  symbolTimeLeft: number
  ended: boolean
  viewH: number
  lockedTarget: LockedTarget | null
  nearestTarget: NearestTargetInfo | null
  nearbyGate: NearbyGate | null
  textures: {
    plain: HTMLCanvasElement[]
    decoy: HTMLCanvasElement[]
    target: HTMLCanvasElement | null
    thermal: HTMLCanvasElement | null
    gateClosed: HTMLCanvasElement | null
    gateOpen: HTMLCanvasElement | null
  }
  decoyGlyphs: Glyph[]
}

export type FrameConfig = {
  speedMul: number
  turnMul: number
  thermal: boolean
  ping: boolean
  theme: WallTheme
  sky: SkyThemeId
  weaponRange: number
}

function normalizeAngle(a: number): number {
  let r = a
  while (r > Math.PI) r -= Math.PI * 2
  while (r < -Math.PI) r += Math.PI * 2
  return r
}

export function createEngine(roundSeconds: number, target: Glyph): Engine {
  const maze = generateMaze(MAZE_SIZE, mulberry32(randomSeed()))
  const decoyGlyphs: Glyph[] = []
  for (let i = 0; i < DECOY_COUNT; i++) {
    decoyGlyphs.push(createDistinctGlyph([target.signature, ...decoyGlyphs.map((g) => g.signature)]))
  }
  const gates: Record<number, GateState> = {}
  for (const cell of maze.gateCells) {
    gates[cell] = {
      cell,
      x: cell % maze.size,
      y: Math.floor(cell / maze.size),
      open: false,
      openAmt: 0,
    }
  }
  const startAngle = isWall(maze, 2, 1) ? Math.PI / 2 : 0
  return {
    maze,
    gates,
    px: 1.5,
    py: 1.5,
    angle: startAngle,
    input: { fwd: false, back: false, left: false, right: false, strafeL: false, strafeR: false },
    runToggle: false,
    runHeld: false,
    autoAim: true,
    fireHeld: false,
    movingSpeed: 0,
    jumpZ: 0,
    jumpV: 0,
    bobPhase: 0,
    bob: 0,
    dashUntil: 0,
    perks: { boostUntil: 0, boostCd: 0, skillUntil: 0, skillCd: 0, handUntil: 0, handCd: 0, handKind: null },
    nextFireAt: 0,
    flashCell: -1,
    flashUntil: 0,
    score: 0,
    glyphs: 0,
    melee: 0,
    timeLeft: roundSeconds,
    symbolTimeLeft: SYMBOL_SECONDS,
    ended: false,
    viewH: 1,
    lockedTarget: null,
    nearestTarget: null,
    nearbyGate: null,
    textures: { plain: [], decoy: [], target: null, thermal: null, gateClosed: null, gateOpen: null },
    decoyGlyphs,
  }
}

export function buildBaseTextures(e: Engine, theme: WallTheme) {
  e.textures.plain = Array.from({ length: PLAIN_COUNT }, (_, i) => createWallTexture(theme, i))
  e.textures.decoy = e.decoyGlyphs.map((glyph, i) => createWallTexture(theme, i % PLAIN_COUNT, { glyph, mode: 'decoy' }))
  e.textures.gateClosed = createGateTexture(theme, false)
  e.textures.gateOpen = createGateTexture(theme, true)
}

export function buildTargetTextures(e: Engine, theme: WallTheme, target: Glyph) {
  e.decoyGlyphs = e.decoyGlyphs.map((g) =>
    g.signature === target.signature ? createDistinctGlyph([target.signature, ...e.decoyGlyphs.map((d) => d.signature)]) : g,
  )
  e.textures.target = createWallTexture(theme, 0, { glyph: target, mode: 'target' })
  e.textures.thermal = createWallTexture(theme, 0, { glyph: target, mode: 'thermal' })
}

export function relocateTargets(e: Engine) {
  const { maze } = e
  for (let i = 0; i < maze.kind.length; i++) {
    if (maze.kind[i] === CELL_TARGET) maze.kind[i] = CELL_PLAIN
  }
  const candidates = shuffle(exposedWallCells(maze))
  const preferred = candidates.filter((c) => {
    const x = c % maze.size
    const y = Math.floor(c / maze.size)
    const dist = Math.hypot(x + 0.5 - e.px, y + 0.5 - e.py)
    return dist > 2.2 && dist < 12
  })
  const pool = preferred.length >= TARGET_COUNT ? preferred : candidates
  const chosen: number[] = []
  for (const c of pool) {
    if (chosen.length >= TARGET_COUNT) break
    const cx = c % maze.size
    const cy = Math.floor(c / maze.size)
    const spaced = chosen.every((other) => {
      const ox = other % maze.size
      const oy = Math.floor(other / maze.size)
      return Math.hypot(cx - ox, cy - oy) >= 2.5
    })
    if (spaced) chosen.push(c)
  }
  for (const c of pool) {
    if (chosen.length >= TARGET_COUNT) break
    if (!chosen.includes(c)) chosen.push(c)
  }
  chosen.forEach((c) => {
    maze.kind[c] = CELL_TARGET
  })
}

function isBlockingCell(e: Engine, x: number, y: number): boolean {
  const { maze } = e
  if (x < 0 || y < 0 || x >= maze.size || y >= maze.size) return true
  const idx = y * maze.size + x
  const val = maze.grid[idx]
  if (val === GRID_WALL) return true
  if (val === GRID_GATE) {
    const g = e.gates[idx]
    return !g || g.openAmt < 0.72
  }
  return false
}

export function getNearbyGate(e: Engine): NearbyGate | null {
  let best: NearbyGate | null = null
  let bestScore = Infinity
  for (const g of Object.values(e.gates)) {
    const gx = g.x + 0.5
    const gy = g.y + 0.5
    const dist = Math.hypot(gx - e.px, gy - e.py)
    if (dist > 2.25) continue
    const toGate = Math.atan2(gy - e.py, gx - e.px)
    const angleDiff = Math.abs(normalizeAngle(toGate - e.angle))
    const score = dist + angleDiff * 0.35
    if (score < bestScore) {
      bestScore = score
      const playerInside =
        Math.abs(e.px - gx) < 0.5 + PLAYER_RADIUS * 0.9 && Math.abs(e.py - gy) < 0.5 + PLAYER_RADIUS * 0.9
      best = { cell: g.cell, x: g.x, y: g.y, open: g.open, dist, playerInside }
    }
  }
  return best
}

export function setNearbyGateState(
  e: Engine,
  desiredOpen?: boolean,
): { ok: boolean; action?: 'opened' | 'closed' | 'blocked' | 'none'; cell?: number } {
  const near = getNearbyGate(e)
  if (!near) return { ok: false, action: 'none' }
  const gate = e.gates[near.cell]
  if (!gate) return { ok: false, action: 'none' }
  const nextOpen = desiredOpen !== undefined ? desiredOpen : !gate.open
  if (!nextOpen && near.playerInside) {
    return { ok: false, action: 'blocked', cell: gate.cell }
  }
  gate.open = nextOpen
  return { ok: true, action: nextOpen ? 'opened' : 'closed', cell: gate.cell }
}

type RayHit = {
  cell: number
  perp: number
  side: 0 | 1
  wallX: number
  rdx: number
  rdy: number
  isGate: boolean
  openAmt: number
  gateOpen: boolean
}

type ColumnTrace = {
  wall: RayHit | null
  gates: RayHit[]
}

function castRayAngle(e: Engine, rdx: number, rdy: number, includePartialGates = false): ColumnTrace {
  let mapX = Math.floor(e.px)
  let mapY = Math.floor(e.py)
  const ddx = rdx === 0 ? 1e30 : Math.abs(1 / rdx)
  const ddy = rdy === 0 ? 1e30 : Math.abs(1 / rdy)
  const stepX = rdx < 0 ? -1 : 1
  const stepY = rdy < 0 ? -1 : 1
  let sideX = rdx < 0 ? (e.px - mapX) * ddx : (mapX + 1 - e.px) * ddx
  let sideY = rdy < 0 ? (e.py - mapY) * ddy : (mapY + 1 - e.py) * ddy
  let side: 0 | 1 = 0
  const size = e.maze.size
  const gateHits: RayHit[] = []

  for (let i = 0; i < 64; i++) {
    if (sideX < sideY) {
      sideX += ddx
      mapX += stepX
      side = 0
    } else {
      sideY += ddy
      mapY += stepY
      side = 1
    }
    const inBounds = mapX >= 0 && mapY >= 0 && mapX < size && mapY < size
    const cellIdx = inBounds ? mapY * size + mapX : -1

    if (!inBounds || e.maze.grid[cellIdx] === GRID_WALL) {
      const perp = Math.max(0.0001, side === 0 ? sideX - ddx : sideY - ddy)
      let wallX = side === 0 ? e.py + perp * rdy : e.px + perp * rdx
      wallX -= Math.floor(wallX)
      return {
        wall: { cell: cellIdx, perp, side, wallX, rdx, rdy, isGate: false, openAmt: 0, gateOpen: false },
        gates: gateHits,
      }
    }

    if (e.maze.grid[cellIdx] === GRID_GATE) {
      const g = e.gates[cellIdx]
      const openAmt = g ? g.openAmt : 0
      const gateOpen = g ? g.open : false
      if (openAmt < 0.96) {
        const perp = Math.max(0.0001, side === 0 ? sideX - ddx : sideY - ddy)
        let wallX = side === 0 ? e.py + perp * rdy : e.px + perp * rdx
        wallX -= Math.floor(wallX)
        const hit: RayHit = { cell: cellIdx, perp, side, wallX, rdx, rdy, isGate: true, openAmt, gateOpen }
        if (openAmt <= 0.02 || !includePartialGates) {
          return { wall: hit, gates: gateHits }
        }
        gateHits.push(hit)
      }
    }
  }
  return { wall: null, gates: gateHits }
}

function castRay(e: Engine, camX: number): RayHit | null {
  const dirX = Math.cos(e.angle)
  const dirY = Math.sin(e.angle)
  const rdx = dirX - dirY * PLANE * camX
  const rdy = dirY + dirX * PLANE * camX
  return castRayAngle(e, rdx, rdy, false).wall
}

function findTargetsAnalysis(e: Engine, maxRange: number): { locked: LockedTarget | null; nearest: NearestTargetInfo | null } {
  const { maze } = e
  let nearest: NearestTargetInfo | null = null
  let bestLos: LockedTarget | null = null
  const acquireFov = 0.88

  for (let i = 0; i < maze.kind.length; i++) {
    if (maze.kind[i] !== CELL_TARGET) continue
    const tx = i % maze.size
    const ty = Math.floor(i / maze.size)

    const centerDist = Math.hypot(tx + 0.5 - e.px, ty + 0.5 - e.py)
    const centerAngle = Math.atan2(ty + 0.5 - e.py, tx + 0.5 - e.px)
    if (!nearest || centerDist < nearest.dist) {
      nearest = { cell: i, dist: centerDist, bearing: normalizeAngle(centerAngle - e.angle) }
    }

    const faces: [number, number, number, number][] = [
      [tx + 0.5, ty, tx, ty - 1],
      [tx + 0.5, ty + 1, tx, ty + 1],
      [tx, ty + 0.5, tx - 1, ty],
      [tx + 1, ty + 0.5, tx + 1, ty],
    ]

    for (const [fx, fy, nx, ny] of faces) {
      if (isWall(maze, nx, ny)) continue
      const dx = fx - e.px
      const dy = fy - e.py
      const dist = Math.hypot(dx, dy)
      if (dist > Math.max(maxRange + 3.5, 11) || dist < 0.25) continue
      const angle = Math.atan2(dy, dx)
      const delta = normalizeAngle(angle - e.angle)
      if (Math.abs(delta) > acquireFov) continue

      const trace = castRayAngle(e, dx / dist, dy / dist, false)
      if (trace.wall && trace.wall.cell === i && !trace.wall.isGate) {
        if (!bestLos || dist < bestLos.dist) {
          bestLos = { cell: i, dist, angle, delta }
        }
      }
    }
  }

  return { locked: bestLos, nearest }
}

export function snapAutoAim(e: Engine, maxRange: number): boolean {
  if (!e.autoAim) return false
  const { locked } = findTargetsAnalysis(e, maxRange)
  if (!locked) return false
  e.angle = locked.angle
  e.lockedTarget = { ...locked, delta: 0 }
  return true
}

function textureFor(e: Engine, cell: number, thermal: boolean) {
  const { maze, textures } = e
  if (cell < 0) return textures.plain[0]
  if (maze.grid[cell] === GRID_GATE) {
    const g = e.gates[cell]
    return (g?.open ? textures.gateOpen : textures.gateClosed) ?? textures.plain[0]
  }
  const kind = maze.kind[cell]
  const v = maze.variant[cell]
  if (kind === CELL_TARGET) return (thermal ? textures.thermal : textures.target) ?? textures.plain[0]
  if (kind === CELL_DECOY) return textures.decoy[v % textures.decoy.length] ?? textures.plain[0]
  return textures.plain[v % textures.plain.length]
}

export function updateEngine(e: Engine, dt: number, cfg: FrameConfig, now: number) {
  for (const g of Object.values(e.gates)) {
    const targetAmt = g.open ? 1 : 0
    if (g.openAmt < targetAmt) {
      g.openAmt = Math.min(1, g.openAmt + dt * 3.1)
    } else if (g.openAmt > targetAmt) {
      g.openAmt = Math.max(0, g.openAmt - dt * 3.1)
    }
  }

  const dashing = now < e.dashUntil
  const running = e.runToggle || e.runHeld
  const speed = 2.6 * cfg.speedMul * (running ? 1.65 : 1) * (dashing ? 4.5 : 1)
  const turnSpeed = 2.5 * cfg.turnMul

  const turn = Number(e.input.right) - Number(e.input.left)
  e.angle += turn * turnSpeed * dt

  // Auto-run: clicking Run moves forward automatically without holding any other button
  const forward = dashing ? 1 : e.runToggle ? (e.input.back ? -1 : 1) : Number(e.input.fwd) - Number(e.input.back)
  const strafe = Number(e.input.strafeR) - Number(e.input.strafeL)
  const dirX = Math.cos(e.angle)
  const dirY = Math.sin(e.angle)
  let mx = dirX * forward - dirY * strafe
  let my = dirY * forward + dirX * strafe
  const len = Math.hypot(mx, my)
  if (len > 0) {
    mx = (mx / len) * speed * dt
    my = (my / len) * speed * dt
    const nx = e.px + mx
    const ny = e.py + my
    const rx = Math.sign(mx) * PLAYER_RADIUS
    const ry = Math.sign(my) * PLAYER_RADIUS
    const prevX = e.px
    const prevY = e.py
    if (
      !isBlockingCell(e, Math.floor(nx + rx), Math.floor(e.py - PLAYER_RADIUS)) &&
      !isBlockingCell(e, Math.floor(nx + rx), Math.floor(e.py + PLAYER_RADIUS))
    ) {
      e.px = nx
    }
    if (
      !isBlockingCell(e, Math.floor(e.px - PLAYER_RADIUS), Math.floor(ny + ry)) &&
      !isBlockingCell(e, Math.floor(e.px + PLAYER_RADIUS), Math.floor(ny + ry))
    ) {
      e.py = ny
    }
    const moved = Math.hypot(e.px - prevX, e.py - prevY)
    e.movingSpeed = moved / Math.max(dt, 0.001)
    if (moved > 0.0005) {
      e.bobPhase += dt * (running ? 13 : 9)
      e.bob = Math.sin(e.bobPhase) * e.viewH * 0.012
    } else {
      e.bob *= 0.85
    }
  } else {
    e.movingSpeed = 0
    e.bob *= 0.85
  }

  if (e.jumpZ > 0 || e.jumpV !== 0) {
    e.jumpV -= 6 * dt
    e.jumpZ += e.jumpV * dt
    if (e.jumpZ <= 0) {
      e.jumpZ = 0
      e.jumpV = 0
    }
  }

  e.nearbyGate = getNearbyGate(e)

  const analysis = findTargetsAnalysis(e, cfg.weaponRange)
  e.nearestTarget = analysis.nearest
  if (e.autoAim && analysis.locked && turn === 0) {
    const pull = Math.min(1, dt * 10.5)
    e.angle += analysis.locked.delta * pull
    e.lockedTarget = {
      ...analysis.locked,
      delta: normalizeAngle(analysis.locked.angle - e.angle),
    }
  } else {
    e.lockedTarget = e.autoAim ? analysis.locked : null
  }

  if (!e.ended) {
    e.timeLeft = Math.max(0, e.timeLeft - dt)
    e.symbolTimeLeft = Math.max(0, e.symbolTimeLeft - dt)
  }
}

export function renderView(ctx: CanvasRenderingContext2D, e: Engine, cfg: FrameConfig, now: number) {
  const W = ctx.canvas.width
  const H = ctx.canvas.height
  e.viewH = H
  const horizon = H / 2 + e.bob
  const { theme } = cfg
  const skyTheme = getSkyTheme(cfg.sky)

  const sky = ctx.createLinearGradient(0, 0, 0, horizon)
  sky.addColorStop(0, skyTheme.mazeCeilingTop)
  sky.addColorStop(0.7, skyTheme.mazeCeilingHorizon)
  sky.addColorStop(1, theme.fog)
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, W, horizon + 1)

  if (cfg.sky === 'night') {
    ctx.fillStyle = 'rgba(220, 240, 255, 0.55)'
    for (let i = 0; i < 36; i++) {
      const sx = ((i * 197 + Math.floor(-e.angle * 160)) % W + W) % W
      const sy = (i * 83) % Math.max(20, Math.floor(horizon * 0.72))
      const tw = 0.4 + 0.6 * Math.sin(now * 0.003 + i * 1.7)
      ctx.globalAlpha = tw * 0.75
      ctx.fillRect(sx, sy, i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1)
    }
    ctx.globalAlpha = 1
  }

  const ground = ctx.createLinearGradient(0, horizon, 0, H)
  ground.addColorStop(0, theme.fog)
  ground.addColorStop(1, theme.floor)
  ctx.fillStyle = ground
  ctx.fillRect(0, horizon, W, H - horizon)

  ctx.strokeStyle = theme.accent
  ctx.lineWidth = 1
  const camH = 0.5 + e.jumpZ
  for (let d = 1; d <= 9; d++) {
    const y = horizon + (camH * H) / d
    ctx.globalAlpha = 0.09 / d + 0.02
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(W, y)
    ctx.stroke()
  }
  ctx.globalAlpha = 1

  ctx.imageSmoothingEnabled = false
  const flashing = now < e.flashUntil
  const dirX = Math.cos(e.angle)
  const dirY = Math.sin(e.angle)

  for (let x = 0; x < W; x++) {
    const camX = (2 * x) / W - 1
    const rdx = dirX - dirY * PLANE * camX
    const rdy = dirY + dirX * PLANE * camX
    const trace = castRayAngle(e, rdx, rdy, true)

    const drawStrip = (hit: RayHit, partialLift: boolean) => {
      const lineH = H / hit.perp
      const fullTop = H / 2 - lineH / 2 + (e.jumpZ * H) / hit.perp + e.bob
      const visibleFrac = partialLift ? Math.max(0, 1 - hit.openAmt) : 1
      const drawH = lineH * visibleFrac
      if (drawH <= 0.5) return

      let texX = Math.floor(hit.wallX * TEX_SIZE)
      if (hit.side === 0 && hit.rdx > 0) texX = TEX_SIZE - texX - 1
      if (hit.side === 1 && hit.rdy < 0) texX = TEX_SIZE - texX - 1

      const tex = textureFor(e, hit.cell, cfg.thermal)
      if (partialLift) {
        const srcY = Math.floor(hit.openAmt * TEX_SIZE)
        const srcH = Math.max(1, TEX_SIZE - srcY)
        ctx.drawImage(tex, texX, srcY, 1, srcH, x, fullTop, 1, drawH)
      } else {
        ctx.drawImage(tex, texX, 0, 1, TEX_SIZE, x, fullTop, 1, lineH)
      }

      const shade = Math.min(0.84, hit.perp / MAX_SHADE_DIST + (hit.side ? 0.14 : 0))
      ctx.globalAlpha = shade
      ctx.fillStyle = theme.fog
      ctx.fillRect(x, fullTop, 1, drawH)

      if (!hit.isGate && hit.cell >= 0 && e.maze.kind[hit.cell] === CELL_TARGET) {
        const pulse = 0.08 + 0.07 * Math.sin(now * 0.006)
        ctx.globalAlpha = pulse
        ctx.fillStyle = theme.accent
        ctx.fillRect(x, fullTop, 1, drawH)
      }

      if (flashing && hit.cell === e.flashCell) {
        ctx.globalAlpha = ((e.flashUntil - now) / 450) * 0.65
        ctx.fillStyle = '#7ff3ff'
        ctx.fillRect(x, fullTop, 1, drawH)
      }
      ctx.globalAlpha = 1
    }

    if (trace.wall) drawStrip(trace.wall, trace.wall.isGate && trace.wall.openAmt > 0.02)
    for (let gi = trace.gates.length - 1; gi >= 0; gi--) {
      drawStrip(trace.gates[gi], true)
    }
  }
}

export function renderMinimap(ctx: CanvasRenderingContext2D, e: Engine, cfg: FrameConfig, now: number) {
  const size = ctx.canvas.width
  const { maze } = e
  const cell = size / maze.size
  ctx.clearRect(0, 0, size, size)
  ctx.fillStyle = 'rgba(4, 12, 20, 0.88)'
  ctx.fillRect(0, 0, size, size)

  for (let y = 0; y < maze.size; y++) {
    for (let x = 0; x < maze.size; x++) {
      const i = y * maze.size + x
      const gVal = maze.grid[i]
      if (gVal === GRID_WALL) {
        const isTarget = maze.kind[i] === CELL_TARGET
        const dist = Math.hypot(x + 0.5 - e.px, y + 0.5 - e.py)
        if (isTarget && (cfg.ping || dist < 6.5)) {
          const alpha = cfg.ping ? 0.6 + Math.sin(now / 110) * 0.38 : 0.45 + Math.sin(now / 190) * 0.3
          ctx.fillStyle = `rgba(255, 181, 71, ${alpha})`
        } else {
          ctx.fillStyle = 'rgba(46, 230, 255, 0.3)'
        }
        ctx.fillRect(x * cell, y * cell, cell + 0.5, cell + 0.5)
      } else if (gVal === GRID_GATE) {
        const gate = e.gates[i]
        if (gate?.open) {
          ctx.strokeStyle = '#22e58b'
          ctx.lineWidth = Math.max(1.2, cell * 0.16)
          ctx.strokeRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2)
        } else {
          ctx.fillStyle = '#ff4b4b'
          ctx.fillRect(x * cell + cell * 0.1, y * cell + cell * 0.1, cell * 0.8, cell * 0.8)
        }
      }
    }
  }

  if (e.nearestTarget) {
    const tx = ((e.nearestTarget.cell % maze.size) + 0.5) * cell
    const ty = (Math.floor(e.nearestTarget.cell / maze.size) + 0.5) * cell
    const r = cell * (0.45 + 0.3 * Math.abs(Math.sin(now / 260)))
    ctx.strokeStyle = 'rgba(255, 196, 66, 0.85)'
    ctx.lineWidth = Math.max(1.2, cell * 0.14)
    ctx.beginPath()
    ctx.arc(tx, ty, r, 0, Math.PI * 2)
    ctx.stroke()
  }

  const px = e.px * cell
  const py = e.py * cell
  const cone = ctx.createRadialGradient(px, py, 0, px, py, cell * 4.5)
  cone.addColorStop(0, 'rgba(46, 230, 255, 0.55)')
  cone.addColorStop(1, 'rgba(46, 230, 255, 0)')
  ctx.fillStyle = cone
  ctx.beginPath()
  ctx.moveTo(px, py)
  ctx.arc(px, py, cell * 4.5, e.angle - 0.58, e.angle + 0.58)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = '#ffb547'
  ctx.beginPath()
  ctx.arc(px, py, Math.max(2.5, cell * 0.35), 0, Math.PI * 2)
  ctx.fill()
}

export type ShotResult = { kind: 'target' | 'decoy' | 'wall' | 'gate' | 'range' | 'none'; cell: number; perp: number }

export function shoot(e: Engine, { tolerance, range }: { tolerance: number; range: number }): ShotResult {
  if (e.autoAim) {
    snapAutoAim(e, range)
  }
  const hit = castRay(e, 0)
  if (!hit || hit.cell < 0) return { kind: 'none', cell: -1, perp: Infinity }
  if (hit.isGate || isGate(e.maze, hit.cell % e.maze.size, Math.floor(hit.cell / e.maze.size))) {
    return { kind: 'gate', cell: hit.cell, perp: hit.perp }
  }
  const texY = 0.5 - e.jumpZ - (e.bob * hit.perp) / e.viewH
  const d = Math.hypot(hit.wallX - 0.5, texY - 0.5)
  const onGlyph = d <= GLYPH_RADIUS * 0.92 + tolerance
  const kind = e.maze.kind[hit.cell]
  if (onGlyph && (kind === CELL_TARGET || kind === CELL_DECOY)) {
    if (hit.perp > range) return { kind: 'range', cell: hit.cell, perp: hit.perp }
    return { kind: kind === CELL_TARGET ? 'target' : 'decoy', cell: hit.cell, perp: hit.perp }
  }
  return { kind: hit.perp > range ? 'range' : 'wall', cell: hit.cell, perp: hit.perp }
}
