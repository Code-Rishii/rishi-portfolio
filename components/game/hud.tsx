'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { X, type LucideIcon } from 'lucide-react'
import { drawGlyph, type Glyph } from '@/lib/game/glyph'
import { cn } from '@/lib/utils'

const TONES = {
  cyan: 'bg-cyber/45',
  gold: 'bg-gold/80',
  muted: 'bg-white/12',
  danger: 'bg-danger/70',
}

export function HudPanel({
  children,
  className,
  innerClassName,
  tone = 'cyan',
  small = false,
}: {
  children: ReactNode
  className?: string
  innerClassName?: string
  tone?: keyof typeof TONES
  small?: boolean
}) {
  const clip = small ? 'chamfer-sm' : 'chamfer'
  return (
    <div className={cn(clip, TONES[tone], 'p-px', className)}>
      <div className={cn(clip, 'hud-glass h-full w-full', innerClassName)}>{children}</div>
    </div>
  )
}

export function GlyphCanvas({
  glyph,
  size,
  color = '#2ee6ff',
  className,
  label,
}: {
  glyph: Glyph
  size: number
  color?: string
  className?: string
  label?: string
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const dpr = window.devicePixelRatio || 1
    canvas.width = size * dpr
    canvas.height = size * dpr
    const ctx = canvas.getContext('2d')!
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, size, size)
    drawGlyph(ctx, glyph, size / 2, size / 2, size * 0.4, { color, lineWidth: Math.max(1.5, size / 36), glow: size / 10 })
  }, [glyph, size, color])
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={label ?? 'Target glyph'}
      className={className}
      style={{ width: size, height: size }}
    />
  )
}

export function SlideOver({
  open,
  onClose,
  side = 'left',
  title,
  subtitle,
  icon: Icon,
  children,
  compact = false,
}: {
  open: boolean
  onClose: () => void
  side?: 'left' | 'right'
  title: string
  subtitle?: string
  icon: LucideIcon
  children: ReactNode
  compact?: boolean
}) {
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    panelRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      previous?.focus?.()
    }
  }, [open, onClose])

  if (!open) return null
  const titleId = `dialog-${title.replace(/\s+/g, '-').toLowerCase()}`

  return (
    <div className="fixed inset-0 z-50 flex">
      <button
        type="button"
        aria-label="Close panel"
        className="absolute inset-0 bg-black/55 backdrop-blur-[2px] animate-in fade-in duration-200"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          'relative z-10 flex h-full flex-col outline-none animate-in duration-300',
          side === 'left' ? 'slide-in-from-left mr-auto' : 'slide-in-from-right ml-auto',
          compact ? 'w-[min(92vw,380px)]' : 'w-[min(94vw,560px)]',
        )}
      >
        <HudPanel className="m-2 h-[calc(100%-1rem)]" innerClassName="flex flex-col overflow-hidden scanlines">
          <header className="flex items-center gap-3 border-b border-cyber/20 px-4 py-3">
            <span className="flex size-9 items-center justify-center bg-cyber/10 text-cyber chamfer-sm">
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 id={titleId} className="text-lg font-bold uppercase tracking-[0.14em] text-foreground">
                {title}
              </h2>
              {subtitle ? <p className="truncate text-xs text-muted-foreground">{subtitle}</p> : null}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${title}`}
              className="flex size-9 items-center justify-center text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
        </HudPanel>
      </div>
    </div>
  )
}

export function StatBar({ label, value, max, display }: { label: string; value: number; max: number; display: string }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between text-[11px] uppercase tracking-wider text-muted-foreground">
        <span>{label}</span>
        <span className="font-mono text-foreground">{display}</span>
      </div>
      <div className="h-1.5 w-full bg-white/8">
        <div className="h-full bg-cyber shadow-[0_0_8px_var(--cyber)]" style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
      </div>
    </div>
  )
}
