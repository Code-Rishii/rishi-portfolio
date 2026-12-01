import type { WeaponId } from '@/lib/game/data'
import { WEAPONS } from '@/lib/game/data'
import { FistArt, WeaponArt } from '@/components/game/weapon-art'
import { cn } from '@/lib/utils'

export type WeaponAnim = { type: 'idle' | 'fire' | 'swap' | 'punch'; key: number }

export function WeaponView({
  weaponId,
  anim,
  bobPhase = 0,
  moving = false,
}: {
  weaponId: WeaponId
  anim: WeaponAnim
  bobPhase?: number
  moving?: boolean
}) {
  const color = WEAPONS.find((w) => w.id === weaponId)?.color ?? '#2ee6ff'
  const motion =
    anim.type === 'fire' ? 'animate-recoil' : anim.type === 'swap' ? 'animate-swap' : anim.type === 'punch' ? 'animate-gun-dip' : ''

  const swayX = moving ? Math.cos(bobPhase * 0.5) * 10 : 0
  const swayY = moving ? Math.abs(Math.sin(bobPhase * 0.5)) * 9 : 0

  return (
    <div
      className="pointer-events-none absolute -bottom-2 left-1/2 h-[48%] w-[min(74vw,640px)] -translate-x-1/2"
      aria-hidden="true"
    >
      <div
        className="absolute inset-0 transition-transform duration-75"
        style={{ transform: `translate3d(${swayX.toFixed(1)}px, ${swayY.toFixed(1)}px, 0)` }}
      >
        <div key={`gun-${anim.key}`} className={cn('absolute inset-0 origin-bottom', motion)}>
          <WeaponArt
            id={weaponId}
            className="absolute bottom-0 left-1/2 h-full w-auto -translate-x-1/2 drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]"
          />
          {anim.type === 'fire' ? (
            <div className="pointer-events-none absolute left-1/2 top-[3%] -translate-x-1/2">
              <span
                className="block size-28 animate-muzzle rounded-full"
                style={{
                  background: `radial-gradient(circle, #ffffff 0%, #fff6d1 24%, ${color} 48%, transparent 74%)`,
                }}
              />
              <svg
                viewBox="0 0 120 120"
                className="absolute left-1/2 top-1/2 size-32 -translate-x-1/2 -translate-y-1/2 animate-muzzle"
              >
                <polygon
                  points="60,2 70,44 114,28 78,60 116,86 70,74 60,118 50,74 4,86 42,60 6,28 50,44"
                  fill="#fff9e6"
                  opacity="0.92"
                />
              </svg>
            </div>
          ) : null}
        </div>
      </div>

      {anim.type === 'punch' ? (
        <div key={`fist-${anim.key}`} className="absolute bottom-0 left-1/2 h-[82%] animate-punch">
          <FistArt className="h-full w-auto drop-shadow-[0_12px_20px_rgba(0,0,0,0.8)]" />
        </div>
      ) : null}
    </div>
  )
}
