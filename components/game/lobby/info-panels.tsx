'use client'

import { useEffect, useState } from 'react'
import { CalendarClock, Check, Coins, Crosshair, DoorOpen, Eye, Info, Sparkles, Timer } from 'lucide-react'
import { GlyphCanvas, SlideOver } from '@/components/game/hud'
import { missionProgress, useGame } from '@/lib/game/store'
import { formatClock } from '@/lib/game/rng'
import { cn } from '@/lib/utils'

const CONTROLS: [string, string][] = [
  ['W / S · ↑ / ↓', 'Move forward / back'],
  ['A / D · ← / →', 'Turn left / right'],
  ['Q / E', 'Strafe'],
  ['RUN button', 'Auto-run forward without holding keys'],
  ['Shift (hold)', 'Sprint while moving'],
  ['C · Auto-Aim', 'Toggle nearest-target auto-aim lock'],
  ['G · Gate button', 'Open / Close nearby maze security gate'],
  ['F · Click / Tap view', 'Fire'],
  ['Space', 'Jump'],
  ['R', 'Change gun'],
  ['V', 'Fist melee'],
  ['1 · 2 · 3', 'Boost · Skill · Hand skill'],
  ['Drag view', 'Look around (or spin 3D operator in lobby)'],
]

export function AboutPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state } = useGame()
  return (
    <SlideOver open={open} onClose={onClose} title="About" subtitle="Briefing · Lore · Controls" icon={Info}>
      <div className="flex flex-col gap-6 text-sm leading-relaxed">
        <section className="flex flex-col gap-2">
          <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-cyber">Lore</h3>
          <p className="text-pretty text-muted-foreground">
            After the Grid Collapse, rogue AI cells hide their command keys as tactical glyphs painted across the
            Undercity labyrinth. You are an Ops operator — navigate security gates, track the signal compass, and
            neutralize each target glyph before its timer expires.
          </p>
        </section>

        <section className="flex flex-col gap-3">
          <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-cyber">How to hunt the Target Glyph</h3>
          <div className="flex items-center gap-3 bg-cyber/5 p-3 chamfer-sm">
            <GlyphCanvas glyph={state.targetGlyph} size={56} label="Example target glyph" />
            <p className="text-muted-foreground">
              Watch the glyph in the upper-right frame and its <strong className="text-foreground">25s symbol timer</strong>.
              Follow the radar beacon and compass indicator to find it before it rotates to a new random symbol.
            </p>
          </div>
          <ol className="flex flex-col gap-2">
            {[
              { icon: Eye, text: 'Target walls show subtle tactical brackets and a radar beacon on your minimap.' },
              { icon: Crosshair, text: 'Auto-Aim locks onto the nearest visible target glyph. Toggle it anytime with C.' },
              { icon: DoorOpen, text: 'Approach blast gates and press G (or tap Open / Close) to operate them. Opened gates stay open for the match and reset on a new game.' },
              { icon: Sparkles, text: 'Each hit scores +100 (multiplied by Skills) and spawns a fresh random target symbol.' },
              { icon: Timer, text: 'Each run lasts 3:00 and each symbol has 25s before cycling randomly.' },
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="flex gap-2.5">
                <Icon className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
                <span className="text-muted-foreground">{text}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="flex flex-col gap-2">
          <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-cyber">Controls</h3>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
            {CONTROLS.map(([key, action]) => (
              <div key={key} className="contents">
                <dt className="font-mono text-xs text-foreground">{key}</dt>
                <dd className="text-xs text-muted-foreground">{action}</dd>
              </div>
            ))}
          </dl>
          <p className="text-xs text-muted-foreground">On touch screens use the on-screen D-Pad, Auto-Run, Auto-Aim, Gate Open/Close and action buttons.</p>
        </section>

        <section className="flex flex-col gap-1 border-t border-cyber/15 pt-4">
          <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-cyber">Developer</h3>
          <p className="text-muted-foreground">
            GLYPH OPS · built with React, Tailwind CSS, WebGL 3D Lobby & HTML5 Canvas raycasting engine. Ready for GitHub Pages.
          </p>
        </section>
      </div>
    </SlideOver>
  )
}

export function EventPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, dispatch } = useGame()
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!open) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [open])

  return (
    <SlideOver open={open} onClose={onClose} title="Events" subtitle="Rotating missions · live timers" icon={CalendarClock}>
      <ul className="flex flex-col gap-3">
        {state.missions.map((m) => {
          const progress = missionProgress(m, state.stats)
          const complete = progress >= m.target
          const remaining = (m.expiresAt - now) / 1000
          return (
            <li key={m.id} className={cn('p-px chamfer-sm', complete ? 'bg-gold/70' : 'bg-cyber/30')}>
              <div className="chamfer-sm hud-glass flex flex-col gap-3 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-bold uppercase tracking-wide text-foreground">{m.title}</p>
                    <p className="text-xs text-muted-foreground">
                      Progress counts from when this mission went live
                    </p>
                  </div>
                  <span
                    className={cn(
                      'flex shrink-0 items-center gap-1 font-mono text-sm',
                      remaining < 60 ? 'text-danger' : 'text-cyber',
                    )}
                  >
                    <Timer className="size-3.5" aria-hidden="true" />
                    <span className="sr-only">Time left</span>
                    {formatClock(remaining)}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div
                    className="h-2 flex-1 bg-white/10"
                    role="progressbar"
                    aria-label={`${m.title} progress`}
                    aria-valuemin={0}
                    aria-valuemax={m.target}
                    aria-valuenow={progress}
                  >
                    <div
                      className={cn('h-full transition-all', complete ? 'bg-gold' : 'bg-cyber')}
                      style={{ width: `${(progress / m.target) * 100}%` }}
                    />
                  </div>
                  <span className="font-mono text-xs text-muted-foreground">
                    {progress}/{m.target}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <p className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1 text-gold">
                      <Coins className="size-3.5" aria-hidden="true" /> {m.reward.coins}
                    </span>
                    <span>+{m.reward.xp} XP</span>
                  </p>
                  <button
                    type="button"
                    disabled={!complete}
                    onClick={() => dispatch({ type: 'CLAIM_MISSION', id: m.id })}
                    className={cn(
                      'flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold uppercase tracking-wider chamfer-sm transition-colors',
                      complete
                        ? 'bg-gold text-accent-foreground hover:brightness-110'
                        : 'cursor-not-allowed bg-white/5 text-muted-foreground',
                    )}
                  >
                    {complete ? <Check className="size-3.5" aria-hidden="true" /> : null}
                    {complete ? 'Claim' : 'In progress'}
                  </button>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
      <p className="mt-4 text-xs text-muted-foreground">
        Missions rotate automatically when their timer expires or once you claim the reward.
      </p>
    </SlideOver>
  )
}
