'use client'

import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export function MenuTile({
  icon: Icon,
  label,
  onClick,
  active = false,
  badge,
  status,
}: {
  icon: LucideIcon
  label: string
  onClick: () => void
  active?: boolean
  badge?: string
  status?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-haspopup="dialog"
      className="group relative flex flex-col items-center gap-1 outline-none"
    >
      <span
        className={cn(
          'relative chamfer-sm p-px transition-colors',
          active ? 'bg-gold' : 'bg-cyber/45 group-hover:bg-cyber group-focus-visible:bg-cyber',
        )}
      >
        <span
          className={cn(
            'chamfer-sm hud-glass flex size-14 items-center justify-center short:size-11 sm:size-[4.5rem]',
            active && 'bg-gold/15',
          )}
        >
          <Icon
            className={cn(
              'size-7 transition-transform group-hover:scale-110 short:size-6 sm:size-9',
              active ? 'text-gold' : 'text-cyber drop-shadow-[0_0_6px_rgba(46,230,255,0.6)]',
            )}
            aria-hidden="true"
          />
        </span>
      </span>
      {badge ? (
        <span className="absolute -right-2 -top-1.5 bg-gold px-1 text-[9px] font-bold text-accent-foreground">{badge}</span>
      ) : null}
      <span
        className={cn(
          'text-[11px] font-bold uppercase tracking-wider short:text-[10px] sm:text-sm',
          active ? 'text-gold' : 'text-foreground',
        )}
      >
        {label}
      </span>
      {status ? <span className="sr-only">{status}</span> : null}
    </button>
  )
}
