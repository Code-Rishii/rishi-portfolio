'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Coins, Compass, Flame, Hand, LogOut, RotateCcw, Timer, Trophy, Zap } from 'lucide-react'
import { GlyphCanvas, HudPanel } from '@/components/game/hud'
import { BOOSTS, HAND_SKILLS, SKILLS, WEAPONS, getWeaponStats } from '@/lib/game/data'
import {
  SYMBOL_SECONDS,
  buildBaseTextures,
  buildTargetTextures,
  createEngine,
  relocateTargets,
  renderMinimap,
  renderView,
  setNearbyGateState,
  shoot,
  updateEngine,
  type Engine,
  type FrameConfig,
} from '@/lib/game/engine'
import { createDistinctGlyph } from '@/lib/game/glyph'
import { formatClock } from '@/lib/game/rng'
import { useGame } from '@/lib/game/store'
import { getTheme } from '@/lib/game/themes'
import { cn } from '@/lib/utils'
import { ActionCluster, AutoAimToggle, DPad, GateControl, PerksBar, RunToggle, type Direction, type PerkView } from './controls'
import { WeaponView, type WeaponAnim } from './weapon-view'

const ROUND_SECONDS = 180
const FIST = { range: 1.7, tolerance: 0.1, cooldown: 450 }
const MINIMAP_SIZE = 124

type Feedback = { id: number; kind: 'hit' | 'decoy' | 'miss' | 'range' | 'info'; text: string; sub?: string }
type Result = { score: number; glyphs: number; coins: number; xp: number }

const KEY_MOVES: Record<string, keyof Engine['input']> = {
  KeyW: 'fwd',
  ArrowUp: 'fwd',
  KeyS: 'back',
  ArrowDown: 'back',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  KeyQ: 'strafeL',
  KeyE: 'strafeR',
}

export function MazeGame({ onExit, onReplay }: { onExit: () => void; onReplay: () => void }) {
  const { state, dispatch } = useGame()
  const theme = getTheme(state.theme)
  const weapon = WEAPONS.find((w) => w.id === state.equipped)!
  const weaponStats = getWeaponStats(state.equipped, state.weapons[state.equipped].level)
  const boost = BOOSTS.find((b) => b.id === state.loadout.boost) ?? null
  const skill = SKILLS.find((s) => s.id === state.loadout.skill) ?? null
  const hand = HAND_SKILLS.find((h) => h.id === state.loadout.hand) ?? null

  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const miniRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<Engine | null>(null)
  if (!engineRef.current) engineRef.current = createEngine(ROUND_SECONDS, state.targetGlyph)
  const engine = engineRef.current

  const cfgRef = useRef({ theme, weaponStats, boost, skill, hand, state })
  cfgRef.current = { theme, weaponStats, boost, skill, hand, state }

  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [weaponAnim, setWeaponAnim] = useState<WeaponAnim>({ type: 'idle', key: 0 })
  const [hitGlow, setHitGlow] = useState(0)
  const [result, setResult] = useState<Result | null>(null)
  const [runOn, setRunOn] = useState(false)
  const [autoAimOn, setAutoAimOn] = useState(true)
  const [, setTick] = useState(0)

  useEffect(() => {
    buildBaseTextures(engine, theme)
    buildTargetTextures(engine, theme, cfgRef.current.state.targetGlyph)
  }, [engine, theme])

  useEffect(() => {
    buildTargetTextures(engine, cfgRef.current.theme, state.targetGlyph)
    relocateTargets(engine)
    engine.symbolTimeLeft = SYMBOL_SECONDS
  }, [engine, state.targetGlyph])

  const endRound = useCallback(() => {
    if (engine.ended) return
    engine.ended = true
    engine.fireHeld = false
    engine.runToggle = false
    const score = engine.score
    dispatch({ type: 'ROUND_END', score })
    setResult({ score, glyphs: engine.glyphs, coins: Math.floor(score / 10), xp: Math.floor(score / 2) })
  }, [dispatch, engine])

  const cycleExpiredSymbol = useCallback(() => {
    if (engine.ended) return
    const cfg = cfgRef.current
    const now = performance.now()
    const next = createDistinctGlyph([cfg.state.targetGlyph.signature, ...engine.decoyGlyphs.map((g) => g.signature)])
    engine.symbolTimeLeft = SYMBOL_SECONDS
    dispatch({ type: 'SET_TARGET', next })
    setFeedback({ id: now, kind: 'info', text: 'NEW SYMBOL', sub: 'Symbol timer expired · targets relocated' })
  }, [dispatch, engine])

  const handleGateAction = useCallback(
    (desiredOpen?: boolean) => {
      if (engine.ended) return
      const now = performance.now()
      const res = setNearbyGateState(engine, desiredOpen)
      if (res.action === 'opened') {
        setFeedback({ id: now, kind: 'info', text: 'GATE OPENED', sub: 'Stays open for this match' })
      } else if (res.action === 'closed') {
        setFeedback({ id: now, kind: 'info', text: 'GATE CLOSED', sub: 'Passage sealed' })
      } else if (res.action === 'blocked') {
        setFeedback({ id: now, kind: 'range', text: 'STEP BACK', sub: 'Move clear of doorway to close gate' })
      }
      setTick((n) => n + 1)
    },
    [engine],
  )

  const fire = useCallback(
    (mode: 'gun' | 'fist') => {
      const e = engine
      if (e.ended) return
      const now = performance.now()
      if (now < e.nextFireAt) return
      const cfg = cfgRef.current
      const skillActive = cfg.skill !== null && now < e.perks.skillUntil
      e.nextFireAt = now + (mode === 'gun' ? cfg.weaponStats.cooldown : FIST.cooldown)
      setWeaponAnim({ type: mode === 'gun' ? 'fire' : 'punch', key: now })

      const tolerance = (mode === 'gun' ? cfg.weaponStats.tolerance : FIST.tolerance) + (skillActive ? cfg.skill!.toleranceBonus : 0)
      const range = mode === 'gun' ? cfg.weaponStats.range : FIST.range
      const shot = shoot(e, { tolerance, range })

      if (shot.kind === 'target') {
        const mult = skillActive ? cfg.skill!.multiplier : 1
        const points = Math.round(100 * mult * (mode === 'fist' ? 1.5 : 1))
        e.score += points
        e.glyphs += 1
        if (mode === 'fist') e.melee += 1
        e.flashCell = shot.cell
        e.flashUntil = now + 450
        e.symbolTimeLeft = SYMBOL_SECONDS
        const next = createDistinctGlyph([cfg.state.targetGlyph.signature, ...e.decoyGlyphs.map((g) => g.signature)])
        dispatch({ type: 'GLYPH_FOUND', points, melee: mode === 'fist', next })
        setFeedback({ id: now, kind: 'hit', text: `+${points}`, sub: mult > 1 ? `${mult}x surge · random next glyph` : 'Target neutralized · new symbol' })
        setHitGlow(now)
      } else if (shot.kind === 'gate') {
        setFeedback({ id: now, kind: 'info', text: 'GATE CLOSED', sub: 'Approach & press G or Open Gate' })
      } else if (shot.kind === 'decoy') {
        setFeedback({ id: now, kind: 'decoy', text: 'DECOY', sub: 'Pattern mismatch' })
      } else if (shot.kind === 'range') {
        setFeedback({ id: now, kind: 'range', text: mode === 'fist' ? 'TOO FAR' : 'OUT OF RANGE', sub: `Max ${range}m` })
      } else {
        setFeedback({ id: now, kind: 'miss', text: 'MISS' })
      }
    },
    [dispatch, engine],
  )

  const jump = useCallback(() => {
    const e = engine
    if (e.jumpZ > 0 || e.jumpV !== 0 || e.ended) return
    const cfg = cfgRef.current
    const boosted = cfg.boost && performance.now() < e.perks.boostUntil
    e.jumpV = 1.7 * (boosted ? cfg.boost!.jumpMul : 1)
  }, [engine])

  const swapGun = useCallback(() => {
    const { state: s } = cfgRef.current
    const owned = WEAPONS.filter((w) => s.weapons[w.id].owned)
    const now = performance.now()
    setWeaponAnim({ type: 'swap', key: now })
    engine.nextFireAt = now + 480
    if (owned.length < 2) {
      setFeedback({ id: now, kind: 'info', text: 'ONE GUN OWNED', sub: 'Unlock more in the Guns armory' })
      return
    }
    const idx = owned.findIndex((w) => w.id === s.equipped)
    const next = owned[(idx + 1) % owned.length]
    setTimeout(() => dispatch({ type: 'EQUIP_WEAPON', id: next.id }), 220)
  }, [dispatch, engine])

  const activatePerk = useCallback(
    (slot: 'boost' | 'skill' | 'hand') => {
      const e = engine
      if (e.ended) return
      const now = performance.now()
      const cfg = cfgRef.current
      const p = e.perks
      if (slot === 'boost' && cfg.boost && now >= p.boostCd) {
        p.boostUntil = now + cfg.boost.duration * 1000
        p.boostCd = now + cfg.boost.cooldown * 1000
      }
      if (slot === 'skill' && cfg.skill && now >= p.skillCd) {
        p.skillUntil = now + cfg.skill.duration * 1000
        p.skillCd = now + cfg.skill.cooldown * 1000
      }
      if (slot === 'hand' && cfg.hand && now >= p.handCd) {
        p.handKind = cfg.hand.id
        p.handUntil = now + cfg.hand.duration * 1000
        p.handCd = now + cfg.hand.cooldown * 1000
        if (cfg.hand.id === 'dash') e.dashUntil = now + cfg.hand.duration * 1000
      }
      setTick((t) => t + 1)
    },
    [engine],
  )

  const toggleAutoAim = useCallback(() => {
    engine.autoAim = !engine.autoAim
    setAutoAimOn(engine.autoAim)
    setFeedback({
      id: performance.now(),
      kind: 'info',
      text: engine.autoAim ? 'AUTO-AIM ON' : 'AUTO-AIM OFF',
      sub: engine.autoAim ? 'Locks onto nearest visible target' : 'Manual aiming enabled',
    })
  }, [engine])

  const actionsRef = useRef({ fire, jump, swapGun, activatePerk, endRound, cycleExpiredSymbol, handleGateAction, toggleAutoAim })
  actionsRef.current = { fire, jump, swapGun, activatePerk, endRound, cycleExpiredSymbol, handleGateAction, toggleAutoAim }

  useEffect(() => {
    const canvas = canvasRef.current!
    const container = containerRef.current!
    const mini = miniRef.current!
    const ctx = canvas.getContext('2d', { alpha: false })!
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    mini.width = MINIMAP_SIZE * dpr
    mini.height = MINIMAP_SIZE * dpr
    const mctx = mini.getContext('2d')!

    const resize = () => {
      const rect = container.getBoundingClientRect()
      const w = Math.max(320, Math.min(900, Math.round(rect.width)))
      canvas.width = w
      canvas.height = Math.max(180, Math.round((w * rect.height) / Math.max(1, rect.width)))
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(container)

    let raf = 0
    let last = performance.now()
    let hudAcc = 0
    const frame = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000)
      last = t
      const cfg = cfgRef.current
      const p = engine.perks
      const boostActive = cfg.boost !== null && t < p.boostUntil
      const frameCfg: FrameConfig = {
        speedMul: boostActive ? cfg.boost!.speedMul : 1,
        turnMul: boostActive ? cfg.boost!.turnMul : 1,
        thermal: p.handKind === 'thermal' && t < p.handUntil,
        ping: p.handKind === 'ping' && t < p.handUntil,
        theme: cfg.theme,
        sky: cfg.state.sky,
        weaponRange: cfg.weaponStats.range,
      }
      if (!engine.ended) {
        updateEngine(engine, dt, frameCfg, t)
        if (engine.fireHeld) actionsRef.current.fire('gun')
        if (engine.symbolTimeLeft <= 0) actionsRef.current.cycleExpiredSymbol()
        if (engine.timeLeft <= 0) actionsRef.current.endRound()
      }
      renderView(ctx, engine, frameCfg, t)
      renderMinimap(mctx, engine, frameCfg, t)
      hudAcc += dt
      if (hudAcc > 0.09) {
        hudAcc = 0
        setTick((n) => n + 1)
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [engine])

  useEffect(() => {
    const down = (ev: KeyboardEvent) => {
      const target = ev.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return
      const move = KEY_MOVES[ev.code]
      if (move) {
        engine.input[move] = true
        ev.preventDefault()
        return
      }
      if (ev.code === 'ShiftLeft' || ev.code === 'ShiftRight') engine.runHeld = true
      if (ev.code === 'KeyF') engine.fireHeld = true
      if (ev.repeat) return
      const a = actionsRef.current
      switch (ev.code) {
        case 'Space':
          ev.preventDefault()
          a.jump()
          break
        case 'KeyR':
          a.swapGun()
          break
        case 'KeyV':
          a.fire('fist')
          break
        case 'KeyG':
          a.handleGateAction()
          break
        case 'KeyC':
          a.toggleAutoAim()
          break
        case 'Digit1':
          a.activatePerk('boost')
          break
        case 'Digit2':
          a.activatePerk('skill')
          break
        case 'Digit3':
          a.activatePerk('hand')
          break
      }
    }
    const up = (ev: KeyboardEvent) => {
      const move = KEY_MOVES[ev.code]
      if (move) engine.input[move] = false
      if (ev.code === 'ShiftLeft' || ev.code === 'ShiftRight') engine.runHeld = false
      if (ev.code === 'KeyF') engine.fireHeld = false
    }
    const blur = () => {
      Object.keys(engine.input).forEach((k) => (engine.input[k as keyof Engine['input']] = false))
      engine.runHeld = false
      engine.fireHeld = false
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
    }
  }, [engine])

  const drag = useRef<{ id: number; x: number; moved: number } | null>(null)
  const onViewPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { id: e.pointerId, x: e.clientX, moved: 0 }
  }
  const onViewPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const dx = e.clientX - d.x
    d.x = e.clientX
    d.moved += Math.abs(dx)
    if (!engine.ended) engine.angle += dx * 0.006
  }
  const onViewPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current
    drag.current = null
    if (d && d.id === e.pointerId && d.moved < 6) fire('gun')
  }

  const setDir = (dir: Direction, pressed: boolean) => {
    engine.input[dir] = pressed
  }

  const now = performance.now()
  const p = engine.perks
  const perks: PerkView[] = [
    {
      key: 'boost',
      slotLabel: 'Boost',
      name: boost?.name ?? null,
      icon: Zap,
      hotkey: '1',
      activeLeft: Math.max(0, (p.boostUntil - now) / 1000),
      cooldownLeft: Math.max(0, (p.boostCd - now) / 1000),
      duration: boost?.duration ?? 1,
      onActivate: () => activatePerk('boost'),
    },
    {
      key: 'skill',
      slotLabel: 'Skill',
      name: skill?.name ?? null,
      icon: Flame,
      hotkey: '2',
      activeLeft: Math.max(0, (p.skillUntil - now) / 1000),
      cooldownLeft: Math.max(0, (p.skillCd - now) / 1000),
      duration: skill?.duration ?? 1,
      onActivate: () => activatePerk('skill'),
    },
    {
      key: 'hand',
      slotLabel: 'Hand',
      name: hand?.name ?? null,
      icon: Hand,
      hotkey: '3',
      activeLeft: p.handKind === hand?.id ? Math.max(0, (p.handUntil - now) / 1000) : 0,
      cooldownLeft: Math.max(0, (p.handCd - now) / 1000),
      duration: hand?.duration ?? 1,
      onActivate: () => activatePerk('hand'),
    },
  ]
  const thermalOn = p.handKind === 'thermal' && now < p.handUntil
  const timeLeft = engine.timeLeft
  const symLeft = engine.symbolTimeLeft
  const symPct = Math.max(0, Math.min(100, (symLeft / SYMBOL_SECONDS) * 100))
  const locked = Boolean(engine.autoAim && engine.lockedTarget)
  const nearest = engine.nearestTarget
  const nearbyGate = engine.nearbyGate

  const exit = () => {
    endRound()
    onExit()
  }

  return (
    <div ref={containerRef} className="relative h-dvh w-full touch-none overflow-hidden bg-black select-none animate-game-enter">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="First-person maze view. Drag to look around, tap to fire."
        className="absolute inset-0 h-full w-full cursor-crosshair"
        onPointerDown={onViewPointerDown}
        onPointerMove={onViewPointerMove}
        onPointerUp={onViewPointerUp}
        onPointerCancel={() => (drag.current = null)}
      />
      <div className="pointer-events-none absolute inset-0 scanlines opacity-45" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_58%,rgba(0,0,0,0.58)_100%)]" />
      {thermalOn ? <div className="pointer-events-none absolute inset-0 bg-[#ff7a1a]/10 mix-blend-screen" /> : null}
      {hitGlow ? (
        <div
          key={hitGlow}
          className="pointer-events-none absolute inset-0 animate-glow-flash shadow-[inset_0_0_120px_30px_rgba(46,230,255,0.55)]"
        />
      ) : null}

      <Crosshair feedback={feedback} locked={locked} lockedDist={engine.lockedTarget?.dist ?? null} />
      <WeaponView weaponId={state.equipped} anim={weaponAnim} bobPhase={engine.bobPhase} moving={engine.movingSpeed > 0.2} />

      {/* Top HUD Bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-2 sm:p-3">
        <HudPanel className="pointer-events-auto" innerClassName="flex flex-col items-center gap-1 p-1.5">
          <canvas
            ref={miniRef}
            role="img"
            aria-label="Maze radar with target beacons and gates"
            className="block"
            style={{ width: MINIMAP_SIZE, height: MINIMAP_SIZE }}
          />
          <span className="font-mono text-[10px] uppercase tracking-widest text-cyber/85">
            {weapon.name} · {Math.round(weaponStats.range)}m
          </span>
          {nearest ? (
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-gold">
              <Compass
                className="size-3.5 text-gold transition-transform duration-100"
                style={{ transform: `rotate(${Math.round((nearest.bearing * 180) / Math.PI)}deg)` }}
                aria-hidden="true"
              />
              <span>Target {nearest.dist.toFixed(1)}m</span>
            </div>
          ) : null}
        </HudPanel>

        <div className="pointer-events-auto hidden md:flex md:flex-col md:items-center md:gap-2">
          <PerksBar perks={perks} />
          {nearest ? (
            <div className="flex items-center gap-2 rounded-full border border-cyber/30 bg-[#07111b]/80 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-cyber backdrop-blur-sm">
              <span
                className="inline-block text-gold transition-transform duration-100"
                style={{ transform: `rotate(${Math.round((nearest.bearing * 180) / Math.PI)}deg)` }}
              >
                ▲
              </span>
              <span>Nearest Target:</span>
              <span className="font-bold text-gold">{nearest.dist.toFixed(1)}m</span>
              {locked ? <span className="ml-1 rounded bg-gold px-1.5 py-0.5 text-[9px] font-bold text-black">LOCKED</span> : null}
            </div>
          ) : null}
        </div>

        <div className="pointer-events-auto flex items-start gap-2">
          <HudPanel tone={symLeft < 7 ? 'danger' : 'cyan'} innerClassName="flex flex-col gap-1.5 p-2">
            <div className="flex items-center gap-3">
              <GlyphCanvas glyph={state.targetGlyph} size={58} label="Target glyph to find" />
              <div className="flex flex-col gap-0.5 pr-1">
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyber">Target</span>
                <span className="font-mono text-xl leading-none text-foreground" aria-label={`Score ${engine.score}`}>
                  {engine.score.toString().padStart(5, '0')}
                </span>
                <span
                  className={cn('flex items-center gap-1 font-mono text-xs', timeLeft < 20 ? 'text-danger' : 'text-gold')}
                  aria-label={`Match time left ${formatClock(timeLeft)}`}
                >
                  <Timer className="size-3" aria-hidden="true" />
                  Run {formatClock(timeLeft)}
                </span>
              </div>
            </div>
            {/* Per-symbol countdown bar */}
            <div className="flex flex-col gap-0.5 border-t border-white/10 pt-1">
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider">
                <span className={symLeft < 7 ? 'font-bold text-danger' : 'text-muted-foreground'}>Symbol Timer</span>
                <span className={symLeft < 7 ? 'font-bold text-danger' : 'text-cyber'}>{Math.ceil(symLeft)}s</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden bg-white/10">
                <div
                  className={cn('h-full transition-all duration-100', symLeft < 7 ? 'bg-danger' : 'bg-cyber')}
                  style={{ width: `${symPct}%` }}
                />
              </div>
            </div>
          </HudPanel>
          <button
            type="button"
            onClick={exit}
            aria-label="Exit to lobby"
            className="flex size-10 items-center justify-center bg-[#0b1620]/85 text-cyber ring-1 ring-cyber/40 chamfer-sm transition-colors hover:bg-danger/30 hover:text-foreground"
          >
            <LogOut className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="absolute left-1/2 top-[7.8rem] -translate-x-1/2 md:hidden short:top-2 short:left-[58%]">
        <PerksBar perks={perks} />
      </div>

      {/* Nearby Maze Gate Open / Close Panel */}
      {nearbyGate ? (
        <div className="pointer-events-auto absolute bottom-[36%] left-1/2 z-20 -translate-x-1/2">
          <GateControl
            isOpen={nearbyGate.open}
            blockedClose={nearbyGate.playerInside}
            onOpen={() => handleGateAction(true)}
            onClose={() => handleGateAction(false)}
          />
        </div>
      ) : null}

      {/* Bottom Left Controls: Auto-Run, Auto-Aim, D-Pad */}
      <div className="absolute bottom-3 left-3 flex flex-col items-start gap-2 sm:bottom-5 sm:left-5">
        <div className="flex flex-wrap items-center gap-1.5">
          <RunToggle
            active={runOn}
            onToggle={() => {
              engine.runToggle = !engine.runToggle
              setRunOn(engine.runToggle)
            }}
          />
          <AutoAimToggle active={autoAimOn} locked={locked} onToggle={toggleAutoAim} />
        </div>
        <DPad onChange={setDir} />
      </div>

      {/* Bottom Right Combat Cluster */}
      <div className="absolute bottom-3 right-3 sm:bottom-5 sm:right-5">
        <ActionCluster
          onFireStart={() => {
            engine.fireHeld = true
            fire('gun')
          }}
          onFireEnd={() => (engine.fireHeld = false)}
          onJump={jump}
          onSwap={swapGun}
          onFist={() => fire('fist')}
        />
      </div>

      {result ? <RoundResults result={result} onReplay={onReplay} onExit={onExit} /> : null}
    </div>
  )
}

function Crosshair({
  feedback,
  locked,
  lockedDist,
}: {
  feedback: Feedback | null
  locked: boolean
  lockedDist: number | null
}) {
  const tone =
    feedback?.kind === 'hit'
      ? 'text-cyber'
      : feedback?.kind === 'decoy'
        ? 'text-danger'
        : feedback?.kind === 'info'
          ? 'text-cyber'
          : 'text-gold'
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" aria-hidden="true">
      <svg
        viewBox="0 0 48 48"
        className={cn(
          'size-12 transition-transform duration-100',
          locked
            ? 'scale-110 text-gold drop-shadow-[0_0_8px_rgba(255,176,32,0.95)]'
            : 'text-cyber drop-shadow-[0_0_4px_rgba(46,230,255,0.8)]',
        )}
      >
        <g stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <line x1="24" y1="6" x2="24" y2="16" />
          <line x1="24" y1="32" x2="24" y2="42" />
          <line x1="6" y1="24" x2="16" y2="24" />
          <line x1="32" y1="24" x2="42" y2="24" />
        </g>
        {locked ? (
          <g stroke="currentColor" strokeWidth="1.8" fill="none">
            <path d="M 10,16 L 10,10 L 16,10" />
            <path d="M 32,10 L 38,10 L 38,16" />
            <path d="M 10,32 L 10,38 L 16,38" />
            <path d="M 32,38 L 38,38 L 38,32" />
          </g>
        ) : null}
        <circle cx="24" cy="24" r="1.8" fill="currentColor" />
      </svg>

      {locked ? (
        <span className="absolute left-1/2 top-12 -translate-x-1/2 whitespace-nowrap rounded bg-gold/90 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-widest text-black shadow">
          AUTO-AIM {lockedDist !== null ? `${lockedDist.toFixed(1)}m` : ''}
        </span>
      ) : null}

      {feedback?.kind === 'hit' ? (
        <svg key={`hm-${feedback.id}`} viewBox="0 0 48 48" className="absolute inset-0 size-12 animate-hit-pop text-gold">
          <g stroke="currentColor" strokeWidth="3" strokeLinecap="round">
            <line x1="24" y1="2" x2="24" y2="14" />
            <line x1="24" y1="34" x2="24" y2="46" />
            <line x1="2" y1="24" x2="14" y2="24" />
            <line x1="34" y1="24" x2="46" y2="24" />
          </g>
        </svg>
      ) : null}
      {feedback?.kind === 'decoy' ? (
        <span key={`dc-${feedback.id}`} className="absolute -inset-4 animate-glow-flash rounded-full border-2 border-danger" />
      ) : null}
      {feedback ? (
        <div
          key={`fb-${feedback.id}`}
          role="status"
          className={cn('absolute left-1/2 top-[-4.8rem] w-72 -translate-x-1/2 text-center animate-feedback', tone)}
        >
          <p className="text-2xl font-bold tracking-[0.15em] drop-shadow-[0_0_10px_currentColor]">{feedback.text}</p>
          {feedback.sub ? <p className="text-[11px] uppercase tracking-widest text-foreground/85">{feedback.sub}</p> : null}
        </div>
      ) : null}
    </div>
  )
}

function RoundResults({ result, onReplay, onExit }: { result: Result; onReplay: () => void; onExit: () => void }) {
  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="results-title"
    >
      <HudPanel tone="gold" className="w-full max-w-sm" innerClassName="flex flex-col items-center gap-4 p-6 text-center">
        <Trophy className="size-10 text-gold" aria-hidden="true" />
        <h2 id="results-title" className="text-2xl font-bold uppercase tracking-[0.18em]">
          Run complete
        </h2>
        <dl className="grid w-full grid-cols-2 gap-3 text-left">
          {[
            ['Score', result.score.toLocaleString()],
            ['Glyphs found', String(result.glyphs)],
            ['Coins earned', `+${result.coins}`],
            ['XP earned', `+${result.xp}`],
          ].map(([k, v]) => (
            <div key={k} className="bg-white/5 p-2 chamfer-sm">
              <dt className="text-[10px] uppercase tracking-widest text-muted-foreground">{k}</dt>
              <dd className="font-mono text-lg text-foreground">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="flex w-full gap-2">
          <button
            type="button"
            onClick={onReplay}
            autoFocus
            className="flex flex-1 items-center justify-center gap-1.5 bg-gold px-4 py-2.5 text-sm font-bold uppercase tracking-wider text-accent-foreground chamfer-sm hover:brightness-110"
          >
            <RotateCcw className="size-4" aria-hidden="true" /> Run again
          </button>
          <button
            type="button"
            onClick={onExit}
            className="flex flex-1 items-center justify-center gap-1.5 bg-cyber/15 px-4 py-2.5 text-sm font-bold uppercase tracking-wider text-cyber chamfer-sm hover:bg-cyber/25"
          >
            <Coins className="size-4" aria-hidden="true" /> Lobby
          </button>
        </div>
      </HudPanel>
    </div>
  )
}
