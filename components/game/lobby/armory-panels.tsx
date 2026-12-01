'use client'

import { useMemo, useState } from 'react'
import { Check, Coins, Crosshair, Lock, Shirt, Sparkles } from 'lucide-react'
import { SlideOver, StatBar } from '@/components/game/hud'
import { WeaponArt } from '@/components/game/weapon-art'
import { MAX_WEAPON_LEVEL, SKILL_UNLOCK_LEVEL, WEAPONS, getWeaponStats, upgradeCost, type WeaponId } from '@/lib/game/data'
import { useGame } from '@/lib/game/store'
import { WALL_THEMES, createWallTexture } from '@/lib/game/themes'
import { createGlyph } from '@/lib/game/glyph'
import { cn } from '@/lib/utils'

export function FashionPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, dispatch } = useGame()
  const previews = useMemo(
    () =>
      Object.fromEntries(
        WALL_THEMES.map((t) => [t.id, createWallTexture(t, 1, { glyph: createGlyph(7), mode: 'decoy' }, 192).toDataURL()]),
      ),
    [],
  )

  return (
    <SlideOver open={open} onClose={onClose} title="Fashion" subtitle="Wall designs · lobby + maze" icon={Shirt}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Wall design">
        {WALL_THEMES.map((t) => {
          const active = state.theme === t.id
          return (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => dispatch({ type: 'SET_THEME', theme: t.id })}
              className={cn('group p-px text-left chamfer-sm transition-colors', active ? 'bg-gold' : 'bg-cyber/30 hover:bg-cyber/70')}
            >
              <span className="chamfer-sm hud-glass flex h-full flex-col">
                <span
                  className="relative block h-24 w-full"
                  style={{ backgroundImage: `url(${previews[t.id]})`, backgroundSize: '96px 96px' }}
                >
                  {active ? (
                    <span className="absolute right-2 top-2 flex items-center gap-1 bg-gold px-1.5 py-0.5 text-[10px] font-bold uppercase text-accent-foreground">
                      <Check className="size-3" aria-hidden="true" /> Equipped
                    </span>
                  ) : null}
                </span>
                <span className="flex flex-col gap-0.5 p-3">
                  <span className="flex items-center gap-2 font-bold uppercase tracking-wide text-foreground">
                    <span className="size-2.5 rounded-full" style={{ background: t.accent }} aria-hidden="true" />
                    {t.name}
                  </span>
                  <span className="text-xs text-muted-foreground">{t.tagline}</span>
                </span>
              </span>
            </button>
          )
        })}
      </div>
      <p className="mt-4 text-xs text-muted-foreground">
        Your selection repaints the lobby instantly and is used for every wall inside the maze — target glyphs camouflage
        to match.
      </p>
    </SlideOver>
  )
}

export function GunsPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, dispatch } = useGame()
  const [selected, setSelected] = useState<WeaponId>(state.equipped)
  const weapon = WEAPONS.find((w) => w.id === selected)!
  const owned = state.weapons[selected]
  const stats = getWeaponStats(selected, owned.level)
  const cost = upgradeCost(owned.level)
  const maxed = owned.level >= MAX_WEAPON_LEVEL

  return (
    <SlideOver open={open} onClose={onClose} title="Guns" subtitle="Inspect · upgrade · equip" icon={Crosshair}>
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-3 gap-2" role="tablist" aria-label="Weapons">
          {WEAPONS.map((w) => {
            const isSel = w.id === selected
            return (
              <button
                key={w.id}
                type="button"
                role="tab"
                aria-selected={isSel}
                onClick={() => setSelected(w.id)}
                className={cn('p-px chamfer-sm transition-colors', isSel ? 'bg-cyber' : 'bg-cyber/25 hover:bg-cyber/50')}
              >
                <span className="chamfer-sm hud-glass flex flex-col items-center gap-1 px-1 py-2">
                  <WeaponArt id={w.id} className="h-12 w-16" />
                  <span className="text-[11px] font-bold uppercase leading-tight">{w.name}</span>
                  <span className="text-[10px] text-muted-foreground">
                    {state.weapons[w.id].owned ? `LV ${state.weapons[w.id].level}` : <Lock className="mx-auto size-3" aria-label="Locked" />}
                  </span>
                </span>
              </button>
            )
          })}
        </div>

        <div className="relative flex items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_60%,rgba(46,230,255,0.15),transparent_65%)] py-2 chamfer-sm">
          <WeaponArt id={selected} className="h-40 w-56" />
          <span className="absolute left-3 top-2 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{weapon.className}</span>
        </div>

        <div>
          <h3 className="text-lg font-bold uppercase tracking-wide" style={{ color: weapon.color }}>
            {weapon.name}
          </h3>
          <p className="text-sm text-muted-foreground">{weapon.description}</p>
        </div>

        <div className="flex flex-col gap-2.5">
          <StatBar label="Fire rate" value={1000 / stats.cooldown} max={11} display={`${(1000 / stats.cooldown).toFixed(1)}/s`} />
          <StatBar label="Precision window" value={stats.tolerance} max={0.2} display={`${Math.round(stats.tolerance * 100)}`} />
          <StatBar label="Range" value={stats.range} max={26} display={`${stats.range}m`} />
        </div>

        <div className="flex items-center gap-1" aria-label={`Level ${owned.level} of ${MAX_WEAPON_LEVEL}`}>
          {Array.from({ length: MAX_WEAPON_LEVEL }, (_, i) => (
            <span key={i} className={cn('h-2 flex-1', i < owned.level && owned.owned ? 'bg-gold' : 'bg-white/10')} />
          ))}
        </div>

        <div className={cn('flex gap-3 p-3 chamfer-sm', stats.skillUnlocked && owned.owned ? 'bg-gold/10' : 'bg-white/5')}>
          {stats.skillUnlocked && owned.owned ? (
            <Sparkles className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
          ) : (
            <Lock className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          )}
          <div>
            <p className="text-sm font-bold uppercase tracking-wide">
              {weapon.skill.name}{' '}
              <span className="text-xs font-normal text-muted-foreground">
                {stats.skillUnlocked && owned.owned ? '· Active' : `· Unlocks at LV ${SKILL_UNLOCK_LEVEL}`}
              </span>
            </p>
            <p className="text-xs text-muted-foreground">{weapon.skill.description}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {!owned.owned ? (
            <ActionButton
              disabled={state.coins < weapon.cost}
              onClick={() => dispatch({ type: 'BUY_WEAPON', id: selected })}
              primary
            >
              <Coins className="size-4" aria-hidden="true" /> Unlock · {weapon.cost}
            </ActionButton>
          ) : (
            <>
              <ActionButton
                disabled={maxed || state.coins < cost}
                onClick={() => dispatch({ type: 'UPGRADE_WEAPON', id: selected })}
                primary
              >
                {maxed ? 'Max level' : (
                  <>
                    <Coins className="size-4" aria-hidden="true" /> Upgrade · {cost}
                  </>
                )}
              </ActionButton>
              <ActionButton disabled={state.equipped === selected} onClick={() => dispatch({ type: 'EQUIP_WEAPON', id: selected })}>
                {state.equipped === selected ? (
                  <>
                    <Check className="size-4" aria-hidden="true" /> Equipped
                  </>
                ) : (
                  'Equip'
                )}
              </ActionButton>
            </>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          Balance: <span className="font-mono text-gold">{state.coins.toLocaleString()}</span> coins
        </p>
      </div>
    </SlideOver>
  )
}

function ActionButton({
  children,
  onClick,
  disabled,
  primary = false,
}: {
  children: React.ReactNode
  onClick: () => void
  disabled?: boolean
  primary?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'flex flex-1 items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-bold uppercase tracking-wider chamfer-sm transition',
        primary ? 'bg-gold text-accent-foreground' : 'bg-cyber/15 text-cyber',
        disabled ? 'cursor-not-allowed opacity-50' : 'hover:brightness-110',
      )}
    >
      {children}
    </button>
  )
}
