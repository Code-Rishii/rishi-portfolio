'use client'

import { useCallback, useState } from 'react'
import { CalendarClock, CloudLightning, Crosshair, Flame, Hand, Info, MoonStar, Play, Shirt, Sun, Sunset, Zap } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { HudPanel } from '@/components/game/hud'
import { BOOSTS, HAND_SKILLS, SKILLS, WEAPONS } from '@/lib/game/data'
import { missionProgress, useGame } from '@/lib/game/store'
import { SKY_THEMES, getTheme, type SkyThemeId } from '@/lib/game/themes'
import { cn } from '@/lib/utils'
import { FashionPanel, GunsPanel } from './armory-panels'
import { AboutPanel, EventPanel } from './info-panels'
import { LobbyRadar, PlayerStats, TargetGlyphPanel } from './lobby-hud'
import { LobbyStage } from './lobby-stage'
import { LoadoutDrawer } from './loadout-drawer'
import { MenuTile } from './menu-tile'

type PanelId = 'about' | 'event' | 'fashion' | 'guns' | 'boost' | 'skill' | 'hand'

const SKY_ICONS: Record<SkyThemeId, LucideIcon> = {
  sunset: Sunset,
  night: MoonStar,
  storm: CloudLightning,
  daylight: Sun,
}

export function LobbyView({ zooming, onPlay }: { zooming: boolean; onPlay: () => void }) {
  const { state, dispatch } = useGame()
  const [panel, setPanel] = useState<PanelId | null>(null)
  const close = useCallback(() => setPanel(null), [])
  const claimable = state.missions.some((m) => missionProgress(m, state.stats) >= m.target)
  const weapon = WEAPONS.find((w) => w.id === state.equipped)!

  return (
    <div className="relative h-dvh w-full overflow-hidden select-none">
      <LobbyStage themeId={state.theme} skyId={state.sky} weaponId={state.equipped} zooming={zooming} />

      <div className={cn('pointer-events-none absolute inset-0 transition-opacity duration-500', zooming && 'opacity-0')}>
        <header className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3 sm:p-4">
          <div className="pointer-events-auto flex min-w-0 items-center gap-3">
            <LobbyRadar />
            <div className="hidden min-[480px]:block">
              <PlayerStats />
            </div>
          </div>

          <div className="pointer-events-auto hidden sm:block">
            <TargetGlyphPanel />
          </div>
          <div className="pointer-events-auto sm:hidden">
            <TargetGlyphPanel compact />
          </div>
        </header>

        {/* Lobby Sky Switcher */}
        <div className="pointer-events-auto absolute left-1/2 top-3 z-20 hidden -translate-x-1/2 lg:block">
          <HudPanel tone="cyan" small innerClassName="flex items-center gap-1 p-1">
            {SKY_THEMES.map((s) => {
              const Icon = SKY_ICONS[s.id]
              const active = state.sky === s.id
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => dispatch({ type: 'SET_SKY', sky: s.id })}
                  title={s.tagline}
                  aria-pressed={active}
                  className={cn(
                    'flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider chamfer-sm transition-colors',
                    active ? 'bg-gold text-accent-foreground' : 'text-muted-foreground hover:bg-white/10 hover:text-foreground',
                  )}
                >
                  <Icon className="size-3.5" aria-hidden="true" />
                  <span>{s.shortName}</span>
                </button>
              )
            })}
          </HudPanel>
        </div>

        <nav
          aria-label="Lobby menu"
          className="pointer-events-auto absolute left-3 top-1/2 flex -translate-y-1/2 flex-col gap-3 pt-10 short:gap-1.5 short:pt-14 sm:left-5 sm:gap-4"
        >
          <MenuTile icon={Info} label="About" onClick={() => setPanel('about')} active={panel === 'about'} />
          <MenuTile
            icon={CalendarClock}
            label="Event"
            onClick={() => setPanel('event')}
            active={panel === 'event'}
            badge={claimable ? 'CLAIM' : 'NEW'}
          />
          <MenuTile icon={Shirt} label="Fashion" onClick={() => setPanel('fashion')} active={panel === 'fashion'} />
          <MenuTile icon={Crosshair} label="Guns" onClick={() => setPanel('guns')} active={panel === 'guns'} />
        </nav>

        <nav
          aria-label="Loadout"
          className="pointer-events-auto absolute right-3 top-1/2 flex -translate-y-1/2 flex-col gap-3 pt-10 short:gap-1.5 short:pt-14 sm:right-5 sm:gap-4"
        >
          <MenuTile
            icon={Zap}
            label="Boost"
            onClick={() => setPanel('boost')}
            active={panel === 'boost'}
            status={state.loadout.boost ? 'Equipped' : 'Empty'}
          />
          <MenuTile
            icon={Flame}
            label="Skills"
            onClick={() => setPanel('skill')}
            active={panel === 'skill'}
            status={state.loadout.skill ? 'Equipped' : 'Empty'}
          />
          <MenuTile
            icon={Hand}
            label="Hand Skill"
            onClick={() => setPanel('hand')}
            active={panel === 'hand'}
            status={state.loadout.hand ? 'Equipped' : 'Empty'}
          />
        </nav>

        {/* Bottom-left info + compact sky switcher for mobile/tablet */}
        <div className="pointer-events-auto absolute bottom-3 left-3 flex flex-col gap-2">
          <div className="lg:hidden">
            <HudPanel tone="cyan" small innerClassName="flex items-center gap-1 p-1">
              {SKY_THEMES.map((s) => {
                const Icon = SKY_ICONS[s.id]
                const active = state.sky === s.id
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => dispatch({ type: 'SET_SKY', sky: s.id })}
                    aria-label={s.name}
                    aria-pressed={active}
                    className={cn(
                      'flex items-center gap-1 px-2 py-1 text-[10px] font-bold uppercase tracking-wider chamfer-sm transition-colors',
                      active ? 'bg-gold text-accent-foreground' : 'text-muted-foreground hover:bg-white/10 hover:text-foreground',
                    )}
                  >
                    <Icon className="size-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">{s.shortName}</span>
                  </button>
                )
              })}
            </HudPanel>
          </div>
          <div className="hidden md:block">
            <HudPanel tone="muted" small innerClassName="flex items-center gap-4 px-3 py-2 text-xs uppercase tracking-wider">
              <span className="text-muted-foreground">
                Gun <span className="text-foreground">{weapon.name}</span>
              </span>
              <span className="text-muted-foreground">
                Walls <span className="text-foreground">{getTheme(state.theme).name}</span>
              </span>
              {state.bestScore > 0 ? (
                <span className="text-muted-foreground">
                  Best <span className="font-mono text-gold">{state.bestScore}</span>
                </span>
              ) : null}
            </HudPanel>
          </div>
        </div>

        <button
          type="button"
          onClick={onPlay}
          className="pointer-events-auto group absolute bottom-4 right-4 animate-play-pulse outline-none sm:bottom-6 sm:right-6"
        >
          <span className="block bg-gold p-0.5 chamfer">
            <span className="chamfer flex items-center gap-3 bg-[linear-gradient(180deg,#2a2112,#120d06)] px-7 py-3 short:px-5 short:py-2 sm:gap-4 sm:px-12 sm:py-5">
              <Play className="size-7 fill-gold text-gold sm:size-10" aria-hidden="true" />
              <span className="text-3xl font-bold uppercase tracking-[0.12em] text-gold short:text-2xl sm:text-5xl">
                Play
              </span>
            </span>
          </span>
          <span className="sr-only"> — enter the maze</span>
        </button>
      </div>

      <AboutPanel open={panel === 'about'} onClose={close} />
      <EventPanel open={panel === 'event'} onClose={close} />
      <FashionPanel open={panel === 'fashion'} onClose={close} />
      <GunsPanel open={panel === 'guns'} onClose={close} />
      <LoadoutDrawer
        open={panel === 'boost'}
        onClose={close}
        slot="boost"
        title="Boost"
        subtitle="Movement enhancements"
        icon={Zap}
        options={BOOSTS}
        hotkey="1"
      />
      <LoadoutDrawer
        open={panel === 'skill'}
        onClose={close}
        slot="skill"
        title="Skills"
        subtitle="Timed score multipliers"
        icon={Flame}
        options={SKILLS}
        hotkey="2"
      />
      <LoadoutDrawer
        open={panel === 'hand'}
        onClose={close}
        slot="hand"
        title="Hand Skill"
        subtitle="Active abilities · cooldowns"
        icon={Hand}
        options={HAND_SKILLS}
        hotkey="3"
      />
    </div>
  )
}
