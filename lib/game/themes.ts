import { drawGlyph, type Glyph } from './glyph'
import { hashString, mulberry32, type Rng } from './rng'

export type WallThemeId = 'neon-graffiti' | 'industrial-steel' | 'cyber-grid' | 'stealth-concrete'

export type SkyThemeId = 'sunset' | 'night' | 'storm' | 'daylight'

export type SkyTheme = {
  id: SkyThemeId
  name: string
  shortName: string
  tagline: string
  skyTop: string
  skyMid: string
  skyHorizon: string
  sunColor: string
  keyLight: [number, number, number]
  rimLight: [number, number, number]
  ambient: [number, number, number]
  mazeCeilingTop: string
  mazeCeilingHorizon: string
}

export const SKY_THEMES: SkyTheme[] = [
  {
    id: 'sunset',
    name: 'Dramatic Sunset',
    shortName: 'Sunset',
    tagline: 'Blazing amber horizon with violet twilight clouds.',
    skyTop: '#160b2c',
    skyMid: '#6e2142',
    skyHorizon: '#ff7b39',
    sunColor: '#ffd27d',
    keyLight: [1.0, 0.72, 0.45],
    rimLight: [0.65, 0.3, 0.95],
    ambient: [0.3, 0.2, 0.28],
    mazeCeilingTop: '#1d102e',
    mazeCeilingHorizon: '#4c2230',
  },
  {
    id: 'night',
    name: 'Starry Night',
    shortName: 'Night',
    tagline: 'Deep cosmos, twinkling stars, moon glow and aurora.',
    skyTop: '#020512',
    skyMid: '#07142b',
    skyHorizon: '#102948',
    sunColor: '#d9ecff',
    keyLight: [0.7, 0.85, 1.0],
    rimLight: [0.18, 0.9, 1.0],
    ambient: [0.16, 0.22, 0.34],
    mazeCeilingTop: '#030816',
    mazeCeilingHorizon: '#0d1e33',
  },
  {
    id: 'storm',
    name: 'Stormy Dusk',
    shortName: 'Storm',
    tagline: 'Rolling thunderclouds with live lightning strikes.',
    skyTop: '#0e111b',
    skyMid: '#23283b',
    skyHorizon: '#3c4559',
    sunColor: '#a8c5ff',
    keyLight: [0.72, 0.78, 0.92],
    rimLight: [0.5, 0.75, 1.0],
    ambient: [0.22, 0.24, 0.3],
    mazeCeilingTop: '#111521',
    mazeCeilingHorizon: '#2a3040',
  },
  {
    id: 'daylight',
    name: 'Bright Daylight',
    shortName: 'Daylight',
    tagline: 'Clear azure sky with drifting sunlit clouds.',
    skyTop: '#1565c0',
    skyMid: '#4da6ff',
    skyHorizon: '#cde9ff',
    sunColor: '#fff7d6',
    keyLight: [1.0, 0.97, 0.9],
    rimLight: [0.45, 0.78, 1.0],
    ambient: [0.38, 0.44, 0.52],
    mazeCeilingTop: '#1f5ea8',
    mazeCeilingHorizon: '#6ba8db',
  },
]

export function getSkyTheme(id: SkyThemeId): SkyTheme {
  return SKY_THEMES.find((s) => s.id === id) ?? SKY_THEMES[0]
}

export type WallTheme = {
  id: WallThemeId
  name: string
  tagline: string
  base: string
  base2: string
  seam: string
  accent: string
  accent2: string
  camo: string
  decoy: string
  fog: string
  ceiling: string
  floor: string
}

export const WALL_THEMES: WallTheme[] = [
  {
    id: 'neon-graffiti',
    name: 'Neon Graffiti',
    tagline: 'Spray-tagged bunker concrete with bleeding neon strokes.',
    base: '#2a2c33',
    base2: '#3a3a40',
    seam: '#15161b',
    accent: '#22d3ee',
    accent2: '#f59e0b',
    camo: '#7be8ff',
    decoy: '#7dd3e8',
    fog: '#07090d',
    ceiling: '#0b0e14',
    floor: '#16130f',
  },
  {
    id: 'industrial-steel',
    name: 'Industrial Steel',
    tagline: 'Riveted bulkhead plating, hazard trim and worn alloy.',
    base: '#3b434c',
    base2: '#4c5560',
    seam: '#1b2026',
    accent: '#f5a524',
    accent2: '#9fb3c4',
    camo: '#ffd06b',
    decoy: '#c7d3de',
    fog: '#080a0d',
    ceiling: '#0d1014',
    floor: '#17191c',
  },
  {
    id: 'cyber-grid',
    name: 'Cyber Grid',
    tagline: 'Holographic lattice panels humming with cyan circuitry.',
    base: '#0b1a2b',
    base2: '#102640',
    seam: '#05101c',
    accent: '#2ee6ff',
    accent2: '#ffb020',
    camo: '#6cf3ff',
    decoy: '#47d8f0',
    fog: '#03070d',
    ceiling: '#050b14',
    floor: '#071019',
  },
  {
    id: 'stealth-concrete',
    name: 'Stealth Concrete',
    tagline: 'Matte low-signature concrete built to swallow light.',
    base: '#3a3c37',
    base2: '#44463f',
    seam: '#22241f',
    accent: '#8fa38a',
    accent2: '#d0a651',
    camo: '#d5e6c8',
    decoy: '#9aa596',
    fog: '#090a08',
    ceiling: '#0e0f0c',
    floor: '#151612',
  },
]

export function getTheme(id: WallThemeId): WallTheme {
  return WALL_THEMES.find((t) => t.id === id) ?? WALL_THEMES[0]
}

export const TEX_SIZE = 128
export const GLYPH_RADIUS = 0.29

function noise(ctx: CanvasRenderingContext2D, size: number, rng: Rng, count: number, colors: string[], alpha: [number, number]) {
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = alpha[0] + rng() * (alpha[1] - alpha[0])
    ctx.fillStyle = colors[Math.floor(rng() * colors.length)]
    const s = 1 + Math.floor(rng() * 2.2) * (size / TEX_SIZE)
    ctx.fillRect(rng() * size, rng() * size, s, s)
  }
  ctx.globalAlpha = 1
}

function scratches(ctx: CanvasRenderingContext2D, size: number, rng: Rng, count: number, color: string) {
  ctx.strokeStyle = color
  ctx.lineWidth = Math.max(1, size / 256)
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = 0.15 + rng() * 0.25
    const x = rng() * size
    const y = rng() * size
    const len = (6 + rng() * 22) * (size / TEX_SIZE)
    const a = rng() * Math.PI
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
}

function paintBase(ctx: CanvasRenderingContext2D, size: number, theme: WallTheme, rng: Rng, variant: number) {
  const k = size / TEX_SIZE
  const grad = ctx.createLinearGradient(0, 0, 0, size)
  grad.addColorStop(0, theme.base2)
  grad.addColorStop(1, theme.base)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)

  switch (theme.id) {
    case 'industrial-steel': {
      noise(ctx, size, rng, 900 * k, ['#ffffff', '#000000'], [0.03, 0.09])
      ctx.strokeStyle = theme.seam
      ctx.lineWidth = 3 * k
      ctx.strokeRect(1.5 * k, 1.5 * k, size - 3 * k, size - 3 * k)
      ctx.beginPath()
      ctx.moveTo(0, size * 0.5)
      ctx.lineTo(size, size * 0.5)
      ctx.stroke()
      ctx.fillStyle = 'rgba(255,255,255,0.06)'
      ctx.fillRect(3 * k, 3 * k, size - 6 * k, 2 * k)
      ctx.fillStyle = '#20262c'
      for (const [x, y] of [
        [8, 8], [120, 8], [8, 56], [120, 56], [8, 72], [120, 72], [8, 120], [120, 120],
      ]) {
        ctx.beginPath()
        ctx.arc(x * k, y * k, 2.2 * k, 0, Math.PI * 2)
        ctx.fill()
      }
      scratches(ctx, size, rng, 24, '#d7dee6')
      if (variant % 4 === 1) {
        ctx.save()
        ctx.beginPath()
        ctx.rect(0, size * 0.86, size, size * 0.1)
        ctx.clip()
        for (let x = -size; x < size * 2; x += 16 * k) {
          ctx.fillStyle = theme.accent
          ctx.globalAlpha = 0.55
          ctx.beginPath()
          ctx.moveTo(x, size)
          ctx.lineTo(x + 8 * k, size)
          ctx.lineTo(x + 20 * k, size * 0.84)
          ctx.lineTo(x + 12 * k, size * 0.84)
          ctx.fill()
        }
        ctx.restore()
        ctx.globalAlpha = 1
      }
      break
    }
    case 'neon-graffiti': {
      noise(ctx, size, rng, 1400 * k, ['#ffffff', '#000000', '#555'], [0.04, 0.12])
      ctx.strokeStyle = theme.seam
      ctx.lineWidth = 2 * k
      ctx.strokeRect(1 * k, 1 * k, size - 2 * k, size - 2 * k)
      const strokes = 2 + Math.floor(rng() * 3)
      const palette = [theme.accent, theme.accent2, '#a855f7', '#f43f5e']
      for (let i = 0; i < strokes; i++) {
        ctx.strokeStyle = palette[Math.floor(rng() * palette.length)]
        ctx.globalAlpha = 0.25 + rng() * 0.2
        ctx.lineWidth = (6 + rng() * 10) * k
        ctx.lineCap = 'round'
        ctx.beginPath()
        const y = rng() * size
        ctx.moveTo(-10, y)
        ctx.bezierCurveTo(size * 0.3, y - 40 * k * rng(), size * 0.7, y + 40 * k * rng(), size + 10, rng() * size)
        ctx.stroke()
        ctx.lineWidth = 1.5 * k
        for (let d = 0; d < 3; d++) {
          const dx = rng() * size
          ctx.beginPath()
          ctx.moveTo(dx, y)
          ctx.lineTo(dx, y + (8 + rng() * 22) * k)
          ctx.stroke()
        }
      }
      ctx.globalAlpha = 1
      scratches(ctx, size, rng, 12, '#000')
      break
    }
    case 'cyber-grid': {
      ctx.strokeStyle = theme.accent
      ctx.lineWidth = 1 * k
      ctx.globalAlpha = 0.18
      for (let i = 0; i <= size; i += 16 * k) {
        ctx.beginPath()
        ctx.moveTo(i, 0)
        ctx.lineTo(i, size)
        ctx.moveTo(0, i)
        ctx.lineTo(size, i)
        ctx.stroke()
      }
      ctx.globalAlpha = 0.45
      ctx.lineWidth = 1.5 * k
      for (let t = 0; t < 5; t++) {
        let x = Math.round((rng() * size) / (16 * k)) * 16 * k
        let y = Math.round((rng() * size) / (16 * k)) * 16 * k
        ctx.beginPath()
        ctx.moveTo(x, y)
        for (let s = 0; s < 4; s++) {
          if (rng() > 0.5) x += (rng() > 0.5 ? 1 : -1) * 16 * k
          else y += (rng() > 0.5 ? 1 : -1) * 16 * k
          ctx.lineTo(x, y)
        }
        ctx.stroke()
        ctx.fillStyle = rng() > 0.8 ? theme.accent2 : theme.accent
        ctx.fillRect(x - 2 * k, y - 2 * k, 4 * k, 4 * k)
      }
      ctx.globalAlpha = 1
      noise(ctx, size, rng, 300 * k, [theme.accent, '#000'], [0.04, 0.1])
      ctx.strokeStyle = theme.accent
      ctx.globalAlpha = 0.5
      ctx.lineWidth = 2 * k
      ctx.strokeRect(1 * k, 1 * k, size - 2 * k, size - 2 * k)
      ctx.globalAlpha = 1
      break
    }
    case 'stealth-concrete': {
      noise(ctx, size, rng, 2200 * k, ['#ffffff', '#000000', '#6b6e64'], [0.04, 0.12])
      ctx.strokeStyle = theme.seam
      ctx.lineWidth = 2 * k
      ctx.strokeRect(1 * k, 1 * k, size - 2 * k, size - 2 * k)
      ctx.fillStyle = '#1d1f1a'
      for (const [x, y] of [
        [22, 22], [106, 22], [22, 106], [106, 106],
      ]) {
        ctx.beginPath()
        ctx.arc(x * k, y * k, 3 * k, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.strokeStyle = '#1b1c18'
      ctx.lineWidth = 1 * k
      ctx.globalAlpha = 0.6
      let x = rng() * size
      let y = 0
      ctx.beginPath()
      ctx.moveTo(x, y)
      while (y < size) {
        x += (rng() - 0.5) * 14 * k
        y += (6 + rng() * 10) * k
        ctx.lineTo(x, y)
      }
      ctx.stroke()
      ctx.globalAlpha = 1
      break
    }
  }
}

export type GlyphMode = 'target' | 'thermal' | 'decoy'

export function createWallTexture(
  theme: WallTheme,
  variant: number,
  overlay?: { glyph: Glyph; mode: GlyphMode },
  size = TEX_SIZE,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const rng = mulberry32(variant * 7919 + hashString(theme.id))
  paintBase(ctx, size, theme, rng, variant)

  if (overlay) {
    const k = size / TEX_SIZE
    const c = size / 2
    const r = size * GLYPH_RADIUS
    if (overlay.mode === 'decoy') {
      drawGlyph(ctx, overlay.glyph, c, c, r, { color: theme.decoy, lineWidth: 2.2 * k, alpha: 0.44 })
    } else if (overlay.mode === 'target') {
      const back = ctx.createRadialGradient(c, c, r * 0.2, c, c, r * 1.35)
      back.addColorStop(0, 'rgba(6, 12, 18, 0.56)')
      back.addColorStop(1, 'rgba(6, 12, 18, 0)')
      ctx.fillStyle = back
      ctx.fillRect(0, 0, size, size)

      ctx.strokeStyle = theme.accent
      ctx.globalAlpha = 0.5
      ctx.lineWidth = 1.5 * k
      const b = r * 1.15
      const t = 8 * k
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        ctx.beginPath()
        ctx.moveTo(c + sx * b, c + sy * (b - t))
        ctx.lineTo(c + sx * b, c + sy * b)
        ctx.lineTo(c + sx * (b - t), c + sy * b)
        ctx.stroke()
      }
      ctx.globalAlpha = 1

      drawGlyph(ctx, overlay.glyph, c, c, r, {
        color: theme.camo,
        lineWidth: 2.8 * k,
        alpha: 0.92,
        glow: 7 * k,
      })

      const camoRng = mulberry32(overlay.glyph.seed)
      ctx.save()
      ctx.beginPath()
      ctx.arc(c, c, r * 1.12, 0, Math.PI * 2)
      ctx.clip()
      noise(ctx, size, camoRng, 190 * k, [theme.base, theme.base2], [0.08, 0.18])
      ctx.restore()
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.42)'
      ctx.fillRect(0, 0, size, size)
      drawGlyph(ctx, overlay.glyph, c, c, r, { color: '#ffb547', lineWidth: 3.4 * k, alpha: 1, glow: 14 * k })
    }
  }
  return canvas
}

export function createGateTexture(theme: WallTheme, isOpen: boolean, size = TEX_SIZE): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const k = size / TEX_SIZE

  const bg = ctx.createLinearGradient(0, 0, size, size)
  bg.addColorStop(0, '#2a3340')
  bg.addColorStop(0.5, '#192029')
  bg.addColorStop(1, '#10151c')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, size, size)

  for (let x = 10 * k; x < size; x += 22 * k) {
    ctx.fillStyle = 'rgba(255,255,255,0.06)'
    ctx.fillRect(x, 8 * k, 4 * k, size - 16 * k)
    ctx.fillStyle = 'rgba(0,0,0,0.45)'
    ctx.fillRect(x + 4 * k, 8 * k, 3 * k, size - 16 * k)
  }

  ctx.fillStyle = '#252e3a'
  ctx.fillRect(0, size * 0.22, size, 10 * k)
  ctx.fillRect(0, size * 0.72, size, 10 * k)
  ctx.strokeStyle = '#0c1016'
  ctx.lineWidth = 2 * k
  ctx.strokeRect(2 * k, 2 * k, size - 4 * k, size - 4 * k)

  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, size, 11 * k)
  ctx.rect(0, size - 11 * k, size, 11 * k)
  ctx.clip()
  ctx.fillStyle = '#14181f'
  ctx.fillRect(0, 0, size, size)
  ctx.fillStyle = isOpen ? '#22c55e' : '#f59e0b'
  for (let x = -size; x < size * 2; x += 18 * k) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x + 9 * k, 0)
    ctx.lineTo(x - 5 * k, size)
    ctx.lineTo(x - 14 * k, size)
    ctx.fill()
  }
  ctx.restore()

  const statusColor = isOpen ? '#22e58b' : '#ff4545'
  ctx.fillStyle = '#0b1017'
  ctx.fillRect(size * 0.2, size * 0.37, size * 0.6, size * 0.26)
  ctx.strokeStyle = statusColor
  ctx.lineWidth = 2.4 * k
  ctx.shadowColor = statusColor
  ctx.shadowBlur = 10 * k
  ctx.strokeRect(size * 0.2, size * 0.37, size * 0.6, size * 0.26)

  ctx.fillStyle = statusColor
  ctx.font = `bold ${Math.round(13 * k)}px monospace`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(isOpen ? 'OPEN' : 'GATE', size / 2, size * 0.48)
  ctx.font = `bold ${Math.round(8 * k)}px monospace`
  ctx.fillText(isOpen ? 'PASS' : 'CLOSED', size / 2, size * 0.57)
  ctx.shadowBlur = 0

  ctx.strokeStyle = theme.accent
  ctx.globalAlpha = 0.35
  ctx.lineWidth = 1.5 * k
  ctx.strokeRect(6 * k, 14 * k, size - 12 * k, size - 28 * k)
  ctx.globalAlpha = 1

  return canvas
}
