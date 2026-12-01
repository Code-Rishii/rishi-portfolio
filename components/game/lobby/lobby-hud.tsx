'use client'

import { Coins, Heart, RefreshCw, Shield } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { GlyphCanvas, HudPanel } from '@/components/game/hud'
import { levelFromXp, levelProgress, useGame, XP_PER_LEVEL } from '@/lib/game/store'
import { cn } from '@/lib/utils'

export function LobbyRadar() {
  return (
    <div className="relative size-20 shrink-0 short:size-14 sm:size-24" aria-hidden="true">
      <div className="absolute inset-0 rounded-full border-2 border-cyber/60 bg-[#06131c]/80 shadow-[0_0_18px_rgba(46,230,255,0.35)]" />
      <div className="absolute inset-[18%] rounded-full border border-cyber/25" />
      <div className="absolute inset-[38%] rounded-full border border-cyber/20" />
      <div className="absolute inset-x-0 top-1/2 h-px bg-cyber/20" />
      <div className="absolute inset-y-0 left-1/2 w-px bg-cyber/20" />
      {[
        'left-[24%] top-[30%] size-[16%]',
        'left-[56%] top-[22%] size-[12%]',
        'left-[60%] top-[56%] size-[18%]',
        'left-[28%] top-[60%] size-[10%]',
      ].map((c) => (
        <div key={c} className={cn('absolute rotate-45 bg-cyber/25', c)} />
      ))}
      <div className="absolute inset-0 animate-radar rounded-full bg-[conic-gradient(from_0deg,rgba(46,230,255,0.45),transparent_25%)]" />
      <div className="absolute left-1/2 top-1/2 size-0 -translate-x-1/2 -translate-y-1/2 border-x-[5px] border-b-[9px] border-x-transparent border-b-gold" />
    </div>
  )
}

export function PlayerStats() {
  const { state } = useGame()
  const level = levelFromXp(state.xp)
  const xpPct = levelProgress(state.xp) * 100
  const hpSegments = 10
  const hpFilled = Math.round((state.hp / 100) * hpSegments)

  return (
    <HudPanel className="min-w-0" innerClassName="flex items-center gap-3 px-3 py-2 sm:gap-5 sm:px-5">
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex items-center gap-2">
          <Heart className="size-4 shrink-0 fill-danger text-danger" aria-hidden="true" />
          <span className="sr-only">Health {state.hp} of 100</span>
          <div className="flex gap-0.5" aria-hidden="true">
            {Array.from({ length: hpSegments }, (_, i) => (
              <span
                key={i}
                className={cn('h-2.5 w-2 sm:w-3', i < hpFilled ? (i > 7 ? 'bg-gold' : 'bg-danger') : 'bg-white/10')}
              />
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-4 text-center font-mono text-[10px] text-gold" aria-hidden="true">
            XP
          </span>
          <div
            className="h-1.5 w-[5.5rem] bg-white/10 sm:w-[8.5rem]"
            role="progressbar"
            aria-label="Experience to next level"
            aria-valuemin={0}
            aria-valuemax={XP_PER_LEVEL}
            aria-valuenow={Math.round((xpPct / 100) * XP_PER_LEVEL)}
          >
            <div className="h-full bg-gold shadow-[0_0_8px_var(--gold)]" style={{ width: `${xpPct}%` }} />
          </div>
        </div>
      </div>
      <Stat icon={Shield} label="Level" value={String(level)} tone="text-cyber" />
      <Stat icon={Coins} label="Coins" value={state.coins.toLocaleString()} tone="text-gold" />
    </HudPanel>
  )
}

function Stat({ icon: Icon, label, value, tone }: { icon: LucideIcon; label: string; value: string; tone: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <Icon className={cn('size-5', tone)} aria-hidden="true" />
      <span className="sr-only">{label}</span>
      <span className="font-mono text-base text-foreground sm:text-lg">{value}</span>
    </div>
  )
}

export function TargetGlyphPanel({ compact = false }: { compact?: boolean }) {
  const { state, dispatch } = useGame()
  return (
    <HudPanel tone="cyan" innerClassName={cn('flex items-center gap-3', compact ? 'p-2' : 'p-3')}>
      <div className="relative flex items-center justify-center bg-cyber/5 chamfer-sm">
        <GlyphCanvas glyph={state.targetGlyph} size={compact ? 52 : 76} label="Current target glyph to hunt" />
        <span className="pointer-events-none absolute inset-1 border border-dashed border-cyber/25" />
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-cyber">Target Glyph</p>
        {!compact && <p className="max-w-[11rem] text-xs leading-snug text-muted-foreground">Find this camouflaged mark in the maze and shoot it.</p>}
        <button
          type="button"
          onClick={() => dispatch({ type: 'REROLL_TARGET' })}
          className="mt-0.5 inline-flex w-fit items-center gap-1 text-[11px] uppercase tracking-wider text-muted-foreground transition-colors hover:text-cyber"
        >
          <RefreshCw className="size-3" aria-hidden="true" /> Re-roll
        </button>
      </div>
    </HudPanel>
  )
}
