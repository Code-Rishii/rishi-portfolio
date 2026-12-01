'use client'

import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import {
  ArrowBigUpDash,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Crosshair,
  DoorClosed,
  DoorOpen,
  Footprints,
  Hand,
  Repeat,
  Target,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export type Direction = 'fwd' | 'back' | 'left' | 'right'

function holdHandlers(onChange: (pressed: boolean) => void) {
  return {
    onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => {
      e.preventDefault()
      e.currentTarget.setPointerCapture(e.pointerId)
      onChange(true)
    },
    onPointerUp: () => onChange(false),
    onPointerCancel: () => onChange(false),
    onLostPointerCapture: () => onChange(false),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  }
}

function PadButton({
  label,
  icon: Icon,
  onChange,
  className,
}: {
  label: string
  icon: LucideIcon
  onChange: (p: boolean) => void
  className?: string
}) {
  return (
    <button
      type="button"
      aria-label={label}
      {...holdHandlers(onChange)}
      className={cn(
        'flex items-center justify-center border border-cyber/40 bg-[#0b1620]/80 text-cyber backdrop-blur-sm transition-colors active:bg-cyber/30 touch-none',
        className,
      )}
    >
      <Icon className="size-6" aria-hidden="true" />
    </button>
  )
}

export function DPad({ onChange }: { onChange: (dir: Direction, pressed: boolean) => void }) {
  return (
    <div className="grid size-36 grid-cols-3 grid-rows-3 short:size-28 sm:size-40" role="group" aria-label="Movement pad">
      <PadButton label="Move forward" icon={ChevronUp} onChange={(p) => onChange('fwd', p)} className="col-start-2 row-start-1 rounded-t-md" />
      <PadButton label="Turn left" icon={ChevronLeft} onChange={(p) => onChange('left', p)} className="col-start-1 row-start-2 rounded-l-md" />
      <div className="col-start-2 row-start-2 border-y border-cyber/40 bg-[#0b1620]/80" aria-hidden="true">
        <div className="m-auto mt-[38%] size-3 rounded-full bg-cyber/40" />
      </div>
      <PadButton label="Turn right" icon={ChevronRight} onChange={(p) => onChange('right', p)} className="col-start-3 row-start-2 rounded-r-md" />
      <PadButton label="Move back" icon={ChevronDown} onChange={(p) => onChange('back', p)} className="col-start-2 row-start-3 rounded-b-md" />
    </div>
  )
}

export function RunToggle({ active, onToggle }: { active: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onToggle}
      className={cn(
        'flex items-center gap-1.5 px-3 py-2 text-xs font-bold uppercase tracking-wider chamfer-sm transition-colors',
        active
          ? 'bg-gold text-accent-foreground shadow-[0_0_16px_rgba(255,176,32,0.55)]'
          : 'bg-[#0b1620]/85 text-cyber ring-1 ring-cyber/40 hover:bg-cyber/15',
      )}
    >
      <Footprints className="size-4" aria-hidden="true" />
      {active ? 'Auto-Run ON' : 'Auto-Run'}
    </button>
  )
}

export function AutoAimToggle({ active, locked, onToggle }: { active: boolean; locked: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onToggle}
      title="Toggle nearest-target auto-aim (key C)"
      className={cn(
        'flex items-center gap-1.5 px-3 py-2 text-xs font-bold uppercase tracking-wider chamfer-sm transition-colors',
        active
          ? locked
            ? 'bg-gold text-accent-foreground shadow-[0_0_16px_rgba(255,176,32,0.6)]'
            : 'bg-cyber/25 text-cyber ring-1 ring-cyber'
          : 'bg-[#0b1620]/85 text-muted-foreground ring-1 ring-white/20 hover:text-foreground',
      )}
    >
      <Target className="size-4" aria-hidden="true" />
      {active ? (locked ? 'Aim Locked' : 'Auto-Aim ON') : 'Auto-Aim OFF'}
    </button>
  )
}

export function GateControl({
  isOpen,
  blockedClose,
  onOpen,
  onClose,
}: {
  isOpen: boolean
  blockedClose: boolean
  onOpen: () => void
  onClose: () => void
}) {
  return (
    <div
      className="flex flex-col items-center gap-1.5 bg-[#08121c]/90 px-3.5 py-2.5 ring-1 ring-gold/70 backdrop-blur-md chamfer-sm shadow-[0_0_24px_rgba(255,176,32,0.3)]"
      role="region"
      aria-label="Maze gate control"
    >
      <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-gold">
        Security Gate · {isOpen ? 'OPEN' : 'CLOSED'} (G)
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={isOpen}
          onClick={onOpen}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-wider chamfer-sm transition',
            isOpen
              ? 'cursor-default bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/50'
              : 'bg-emerald-500 text-black hover:brightness-110',
          )}
        >
          <DoorOpen className="size-4" aria-hidden="true" />
          Open Gate
        </button>
        <button
          type="button"
          disabled={!isOpen || blockedClose}
          onClick={onClose}
          title={blockedClose ? 'Step clear of doorway to close' : 'Close this gate'}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-wider chamfer-sm transition',
            !isOpen
              ? 'cursor-default bg-red-500/20 text-red-300 ring-1 ring-red-400/50'
              : blockedClose
                ? 'cursor-not-allowed bg-white/10 text-muted-foreground'
                : 'bg-red-500 text-white hover:brightness-110',
          )}
        >
          <DoorClosed className="size-4" aria-hidden="true" />
          Close Gate
        </button>
      </div>
      {blockedClose && isOpen ? (
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Step clear of doorway to close</span>
      ) : null}
    </div>
  )
}

function RoundAction({
  label,
  icon: Icon,
  onPress,
  onRelease,
  className,
  hint,
  children,
}: {
  label: string
  icon: LucideIcon
  onPress: () => void
  onRelease?: () => void
  className?: string
  hint?: string
  children?: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={hint ? `${label} (${hint})` : label}
      onPointerDown={(e) => {
        e.preventDefault()
        e.currentTarget.setPointerCapture(e.pointerId)
        onPress()
      }}
      onPointerUp={onRelease}
      onPointerCancel={onRelease}
      onLostPointerCapture={onRelease}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onPress()
          onRelease?.()
        }
      }}
      onContextMenu={(e) => e.preventDefault()}
      className={cn(
        'flex flex-col items-center justify-center rounded-full border-2 backdrop-blur-sm transition-transform active:scale-95 touch-none',
        className,
      )}
    >
      <Icon className="size-[40%]" aria-hidden="true" />
      {children}
    </button>
  )
}

export function ActionCluster({
  onFireStart,
  onFireEnd,
  onJump,
  onSwap,
  onFist,
}: {
  onFireStart: () => void
  onFireEnd: () => void
  onJump: () => void
  onSwap: () => void
  onFist: () => void
}) {
  return (
    <div className="relative size-44 short:size-36 sm:size-52" role="group" aria-label="Combat actions">
      <RoundAction
        label="Fire"
        hint="F"
        icon={Crosshair}
        onPress={onFireStart}
        onRelease={onFireEnd}
        className="absolute bottom-0 right-0 size-24 border-gold bg-gold/20 text-gold shadow-[0_0_24px_rgba(255,176,32,0.45)] short:size-20 sm:size-28"
      >
        <span className="text-[10px] font-bold uppercase tracking-wider">Fire</span>
      </RoundAction>
      <RoundAction
        label="Jump"
        hint="Space"
        icon={ArrowBigUpDash}
        onPress={onJump}
        className="absolute bottom-1 left-0 size-14 border-cyber/60 bg-[#0b1620]/80 text-cyber short:size-12 sm:size-16"
      />
      <RoundAction
        label="Change gun"
        hint="R"
        icon={Repeat}
        onPress={onSwap}
        className="absolute left-4 top-6 size-14 border-cyber/60 bg-[#0b1620]/80 text-cyber short:left-2 short:top-3 short:size-12 sm:size-16"
      />
      <RoundAction
        label="Fist melee"
        hint="V"
        icon={Hand}
        onPress={onFist}
        className="absolute right-1 top-0 size-14 border-cyber/60 bg-[#0b1620]/80 text-cyber short:size-12 sm:size-16"
      />
    </div>
  )
}

export type PerkView = {
  key: string
  slotLabel: string
  name: string | null
  icon: LucideIcon
  hotkey: string
  activeLeft: number
  cooldownLeft: number
  duration: number
  onActivate: () => void
}

export function PerksBar({ perks }: { perks: PerkView[] }) {
  return (
    <ul className="flex gap-2" aria-label="Active perks">
      {perks.map((p) => {
        const active = p.activeLeft > 0
        const cooling = !active && p.cooldownLeft > 0
        const disabled = !p.name || active || cooling
        const status = !p.name ? 'Empty' : active ? `${p.activeLeft.toFixed(1)}s` : cooling ? `${Math.ceil(p.cooldownLeft)}s` : 'Ready'
        return (
          <li key={p.key}>
            <button
              type="button"
              disabled={disabled}
              onClick={p.onActivate}
              aria-label={p.name ? `${p.slotLabel}: ${p.name}, ${status} (key ${p.hotkey})` : `${p.slotLabel} slot empty — equip in lobby`}
              className={cn(
                'relative flex w-20 flex-col items-center gap-0.5 overflow-hidden px-2 py-1.5 chamfer-sm transition sm:w-24',
                active ? 'bg-gold/25 text-gold ring-1 ring-gold' : cooling ? 'bg-black/55 text-muted-foreground' : 'bg-[#0b1620]/85 text-cyber ring-1 ring-cyber/40',
                !p.name && 'opacity-50',
                !disabled && 'hover:bg-cyber/20',
              )}
            >
              <p.icon className="size-4" aria-hidden="true" />
              <span className="w-full truncate text-center text-[10px] font-bold uppercase leading-tight">{p.name ?? p.slotLabel}</span>
              <span className="font-mono text-[11px] leading-none">{status}</span>
              {active ? (
                <span className="absolute inset-x-0 bottom-0 h-0.5 bg-gold" style={{ width: `${(p.activeLeft / p.duration) * 100}%` }} />
              ) : null}
              <span className="absolute left-1 top-0.5 font-mono text-[9px] text-muted-foreground">{p.hotkey}</span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
