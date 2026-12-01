'use client'

import { createContext, useContext, useEffect, useMemo, useReducer, type Dispatch, type ReactNode } from 'react'
import { MAX_WEAPON_LEVEL, WEAPONS, upgradeCost, type BoostId, type HandId, type SkillId, type WeaponId } from './data'
import { createDistinctGlyph, createGlyph, type Glyph } from './glyph'
import type { SkyThemeId, WallThemeId } from './themes'

export type Stats = { glyphs: number; score: number; melee: number; rounds: number }
export type StatKey = keyof Stats

export type Mission = {
  id: string
  kind: StatKey
  title: string
  target: number
  baseline: number
  reward: { coins: number; xp: number }
  expiresAt: number
}

export type Loadout = { boost: BoostId | null; skill: SkillId | null; hand: HandId | null }

export type GameState = {
  coins: number
  xp: number
  hp: number
  theme: WallThemeId
  sky: SkyThemeId
  targetGlyph: Glyph
  weapons: Record<WeaponId, { owned: boolean; level: number }>
  equipped: WeaponId
  loadout: Loadout
  stats: Stats
  missions: Mission[]
  bestScore: number
  lastReward: { coins: number; xp: number } | null
}

export type GameAction =
  | { type: 'SET_THEME'; theme: WallThemeId }
  | { type: 'SET_SKY'; sky: SkyThemeId }
  | { type: 'REROLL_TARGET' }
  | { type: 'SET_TARGET'; next: Glyph }
  | { type: 'GLYPH_FOUND'; points: number; melee: boolean; next: Glyph }
  | { type: 'ROUND_END'; score: number }
  | { type: 'BUY_WEAPON'; id: WeaponId }
  | { type: 'UPGRADE_WEAPON'; id: WeaponId }
  | { type: 'EQUIP_WEAPON'; id: WeaponId }
  | { type: 'SET_LOADOUT'; slot: keyof Loadout; id: string | null }
  | { type: 'CLAIM_MISSION'; id: string }
  | { type: 'REFRESH_MISSIONS'; now: number }

export const XP_PER_LEVEL = 500
export const levelFromXp = (xp: number) => Math.floor(xp / XP_PER_LEVEL) + 1
export const levelProgress = (xp: number) => (xp % XP_PER_LEVEL) / XP_PER_LEVEL

const MISSION_TEMPLATES: Record<StatKey, (r: () => number) => Omit<Mission, 'id' | 'kind' | 'baseline' | 'expiresAt'> & { minutes: number }> = {
  glyphs: (r) => {
    const target = 3 + Math.floor(r() * 4)
    return { target, minutes: 3 + Math.floor(r() * 3), title: `Spot ${target} hidden glyphs`, reward: { coins: target * 60, xp: target * 80 } }
  },
  score: (r) => {
    const target = (4 + Math.floor(r() * 8)) * 100
    return { target, minutes: 4 + Math.floor(r() * 3), title: `Bank ${target} points`, reward: { coins: Math.round(target / 4), xp: Math.round(target / 2) } }
  },
  melee: (r) => {
    const target = 1 + Math.floor(r() * 2)
    return { target, minutes: 5 + Math.floor(r() * 3), title: `Fist-strike ${target} target glyph${target > 1 ? 's' : ''}`, reward: { coins: 250 * target, xp: 300 * target } }
  },
  rounds: (r) => {
    const target = 1 + Math.floor(r() * 2)
    return { target, minutes: 6 + Math.floor(r() * 3), title: `Complete ${target} maze run${target > 1 ? 's' : ''}`, reward: { coins: 150 * target, xp: 200 * target } }
  },
}

const ALL_KINDS: StatKey[] = ['glyphs', 'score', 'melee', 'rounds']
let missionCounter = 0

function createMission(kind: StatKey, stats: Stats, now: number): Mission {
  const { minutes, ...rest } = MISSION_TEMPLATES[kind](Math.random)
  missionCounter += 1
  return { ...rest, id: `m-${now}-${missionCounter}`, kind, baseline: stats[kind], expiresAt: now + minutes * 60_000 }
}

function replacementKind(others: Mission[]): StatKey {
  const free = ALL_KINDS.filter((k) => !others.some((m) => m.kind === k))
  const pool = free.length ? free : ALL_KINDS
  return pool[Math.floor(Math.random() * pool.length)]
}

export function missionProgress(m: Mission, stats: Stats) {
  return Math.min(m.target, Math.max(0, stats[m.kind] - m.baseline))
}

function createInitialState(): GameState {
  const stats: Stats = { glyphs: 0, score: 0, melee: 0, rounds: 0 }
  const now = Date.now()
  return {
    coins: 2000,
    xp: 31 * XP_PER_LEVEL + 220,
    hp: 86,
    theme: 'neon-graffiti',
    sky: 'sunset',
    targetGlyph: createGlyph(),
    weapons: {
      pulse: { owned: true, level: 1 },
      plasma: { owned: false, level: 1 },
      rail: { owned: false, level: 1 },
    },
    equipped: 'pulse',
    loadout: { boost: 'overdrive', skill: 'surge2', hand: 'thermal' },
    stats,
    missions: (['glyphs', 'score', 'rounds'] as StatKey[]).map((k) => createMission(k, stats, now)),
    bestScore: 0,
    lastReward: null,
  }
}

function reducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'SET_THEME':
      return { ...state, theme: action.theme }
    case 'SET_SKY':
      return { ...state, sky: action.sky }
    case 'REROLL_TARGET':
      return { ...state, targetGlyph: createDistinctGlyph([state.targetGlyph.signature]) }
    case 'SET_TARGET':
      return { ...state, targetGlyph: action.next }
    case 'GLYPH_FOUND':
      return {
        ...state,
        targetGlyph: action.next,
        stats: {
          ...state.stats,
          glyphs: state.stats.glyphs + 1,
          score: state.stats.score + action.points,
          melee: state.stats.melee + (action.melee ? 1 : 0),
        },
      }
    case 'ROUND_END': {
      const coins = Math.floor(action.score / 10)
      const xp = Math.floor(action.score / 2)
      return {
        ...state,
        coins: state.coins + coins,
        xp: state.xp + xp,
        bestScore: Math.max(state.bestScore, action.score),
        stats: { ...state.stats, rounds: state.stats.rounds + 1 },
        lastReward: { coins, xp },
      }
    }
    case 'BUY_WEAPON': {
      const weapon = WEAPONS.find((w) => w.id === action.id)
      if (!weapon || state.weapons[action.id].owned || state.coins < weapon.cost) return state
      return {
        ...state,
        coins: state.coins - weapon.cost,
        weapons: { ...state.weapons, [action.id]: { owned: true, level: 1 } },
        equipped: action.id,
      }
    }
    case 'UPGRADE_WEAPON': {
      const current = state.weapons[action.id]
      const cost = upgradeCost(current.level)
      if (!current.owned || current.level >= MAX_WEAPON_LEVEL || state.coins < cost) return state
      return {
        ...state,
        coins: state.coins - cost,
        weapons: { ...state.weapons, [action.id]: { ...current, level: current.level + 1 } },
      }
    }
    case 'EQUIP_WEAPON':
      if (!state.weapons[action.id].owned) return state
      return { ...state, equipped: action.id }
    case 'SET_LOADOUT':
      return { ...state, loadout: { ...state.loadout, [action.slot]: action.id } }
    case 'CLAIM_MISSION': {
      const mission = state.missions.find((m) => m.id === action.id)
      if (!mission || missionProgress(mission, state.stats) < mission.target) return state
      const others = state.missions.filter((m) => m.id !== mission.id)
      const fresh = createMission(replacementKind(others), state.stats, Date.now())
      return {
        ...state,
        coins: state.coins + mission.reward.coins,
        xp: state.xp + mission.reward.xp,
        missions: state.missions.map((m) => (m.id === mission.id ? fresh : m)),
      }
    }
    case 'REFRESH_MISSIONS': {
      if (!state.missions.some((m) => m.expiresAt <= action.now)) return state
      const missions = [...state.missions]
      missions.forEach((m, i) => {
        if (m.expiresAt <= action.now) {
          missions[i] = createMission(replacementKind(missions.filter((_, j) => j !== i)), state.stats, action.now)
        }
      })
      return { ...state, missions }
    }
    default:
      return state
  }
}

type GameContextValue = { state: GameState; dispatch: Dispatch<GameAction> }
const GameContext = createContext<GameContextValue | null>(null)

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, createInitialState)

  useEffect(() => {
    const id = setInterval(() => dispatch({ type: 'REFRESH_MISSIONS', now: Date.now() }), 1000)
    return () => clearInterval(id)
  }, [])

  const value = useMemo(() => ({ state, dispatch }), [state])
  return <GameContext.Provider value={value}>{children}</GameContext.Provider>
}

export function useGame() {
  const ctx = useContext(GameContext)
  if (!ctx) throw new Error('useGame must be used inside GameProvider')
  return ctx
}
