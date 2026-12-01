'use client'

import { useMemo, type CSSProperties } from 'react'
import type { WeaponId } from '@/lib/game/data'
import { createGlyph } from '@/lib/game/glyph'
import { createWallTexture, getTheme, type SkyThemeId, type WallThemeId } from '@/lib/game/themes'
import { cn } from '@/lib/utils'
import { LobbySky } from './lobby-sky'
import { Operator3D } from './operator-3d'

const U = (n: number) => `calc(var(--u) * ${n})`

export function LobbyStage({
  themeId,
  skyId,
  weaponId,
  zooming,
}: {
  themeId: WallThemeId
  skyId: SkyThemeId
  weaponId: WeaponId
  zooming: boolean
}) {
  const { theme, plain } = useMemo(() => {
    const t = getTheme(themeId)
    const p = createWallTexture(t, 0, { glyph: createGlyph(42), mode: 'decoy' }, 256).toDataURL()
    return { theme: t, plain: p }
  }, [themeId])

  return (
    <div
      className="absolute inset-0 overflow-hidden bg-[#04070b]"
      style={{ '--u': 'max(1vw, 1.8vh)', perspective: U(70), perspectiveOrigin: '50% 42%' } as CSSProperties}
    >
      <LobbySky skyId={skyId} />

      <div
        className="pointer-events-none absolute inset-0 transition-transform duration-[950ms] ease-in"
        style={{
          transformStyle: 'preserve-3d',
          transform: zooming ? `translateZ(${U(28)})` : 'translateZ(0)',
        }}
        aria-hidden="true"
      >
        <div
          className="absolute left-1/2 top-[62%] h-[90vh] w-[140vw] -translate-x-1/2"
          style={{
            transform: 'rotateX(74deg)',
            transformOrigin: 'top center',
            backgroundColor: theme.floor,
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(255,255,255,0.05) 0 2px, transparent 2px 18px), repeating-linear-gradient(90deg, rgba(0,0,0,0.4) 0 2px, transparent 2px 18px)',
          }}
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_22%,transparent_10%,rgba(0,0,0,0.82)_78%)]" />
          <div
            className="absolute left-1/2 top-[12%] h-[34%] w-[28%] -translate-x-1/2 border-2 border-gold"
            style={{ boxShadow: '0 0 28px 4px var(--gold), inset 0 0 24px 2px var(--gold)' }}
          />
          <div
            className="absolute left-1/2 top-[22%] h-[22%] w-[20%] -translate-x-1/2 rounded-full opacity-45 blur-2xl"
            style={{ background: theme.accent }}
          />
        </div>

        <div
          className="absolute bottom-0 left-[6%] h-[42%] w-[7%] border-r border-cyber/30 opacity-85"
          style={{ backgroundImage: `url(${plain})`, backgroundSize: '96px 96px' }}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-black/75 to-black/20" />
        </div>
        <div
          className="absolute bottom-0 right-[6%] h-[42%] w-[7%] border-l border-cyber/30 opacity-85"
          style={{ backgroundImage: `url(${plain})`, backgroundSize: '96px 96px' }}
        >
          <div className="absolute inset-0 bg-gradient-to-l from-black/75 to-black/20" />
        </div>
      </div>

      <Operator3D weaponId={weaponId} skyId={skyId} zooming={zooming} />

      <div className="pointer-events-none absolute inset-0 scanlines opacity-40" />
      <div
        className={cn(
          'pointer-events-none absolute inset-0 bg-black transition-opacity duration-[950ms] ease-in',
          zooming ? 'opacity-100' : 'opacity-0',
        )}
      />
    </div>
  )
}
