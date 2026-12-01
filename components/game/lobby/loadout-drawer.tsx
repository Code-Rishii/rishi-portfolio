'use client'

import type { LucideIcon } from 'lucide-react'
import { Timer } from 'lucide-react'
import { SlideOver } from '@/components/game/hud'
import type { Loadout } from '@/lib/game/store'
import { useGame } from '@/lib/game/store'
import { cn } from '@/lib/utils'

export type LoadoutOption = { id: string; name: string; effect: string; duration: number; cooldown: number }

export function LoadoutDrawer({
  open,
  onClose,
  slot,
  title,
  subtitle,
  icon,
  options,
  hotkey,
}: {
  open: boolean
  onClose: () => void
  slot: keyof Loadout
  title: string
  subtitle: string
  icon: LucideIcon
  options: LoadoutOption[]
  hotkey: string
}) {
  const { state, dispatch } = useGame()
  const equipped = state.loadout[slot]

  return (
    <SlideOver open={open} onClose={onClose} title={title} subtitle={subtitle} icon={icon} side="right" compact>
      <ul className="flex flex-col gap-2.5">
        {options.map((o) => {
          const on = equipped === o.id
          const durationPct = Math.min(100, (o.duration / o.cooldown) * 100)
          return (
            <li key={o.id}>
              <div className={cn('p-px chamfer-sm', on ? 'bg-gold/80' : 'bg-cyber/25')}>
                <div className="chamfer-sm hud-glass flex flex-col gap-2 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className={cn('font-bold uppercase tracking-wide', on ? 'text-gold' : 'text-foreground')}>{o.name}</p>
                      <p className="text-xs text-muted-foreground">{o.effect}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={on}
                      aria-label={`Equip ${o.name}`}
                      onClick={() => dispatch({ type: 'SET_LOADOUT', slot, id: on ? null : o.id })}
                      className={cn(
                        'relative h-6 w-11 shrink-0 rounded-full border transition-colors',
                        on ? 'border-gold bg-gold/30' : 'border-cyber/40 bg-white/5',
                      )}
                    >
                      <span
                        className={cn(
                          'absolute top-0.5 size-4.5 rounded-full transition-all',
                          on ? 'left-[1.35rem] bg-gold shadow-[0_0_8px_var(--gold)]' : 'left-0.5 bg-muted-foreground',
                        )}
                      />
                    </button>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                    <Timer className="size-3.5 text-cyber" aria-hidden="true" />
                    <span className="font-mono">
                      {o.duration >= 1 ? `${o.duration}s active` : 'Instant'} · {o.cooldown}s cooldown
                    </span>
                  </div>
                  <div className="h-1 w-full bg-white/10" aria-hidden="true">
                    <div className="h-full bg-cyber" style={{ width: `${Math.max(4, durationPct)}%` }} />
                  </div>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
      <p className="mt-4 text-xs text-muted-foreground">
        Equipped perks appear in the in-maze perks bar. Trigger with the button or press{' '}
        <kbd className="font-mono text-foreground">{hotkey}</kbd>; live timers show duration and cooldown.
      </p>
    </SlideOver>
  )
}
