export type WeaponId = 'pulse' | 'plasma' | 'rail'

export type Weapon = {
  id: WeaponId
  name: string
  className: string
  description: string
  color: string
  cost: number
  baseCooldown: number
  baseTolerance: number
  baseRange: number
  skill: { name: string; description: string }
}

export const MAX_WEAPON_LEVEL = 5
export const SKILL_UNLOCK_LEVEL = 3

export const WEAPONS: Weapon[] = [
  {
    id: 'pulse',
    name: 'Pulse Rifle',
    className: 'Assault',
    description: 'Balanced service rifle. Reliable cadence and a forgiving hit window.',
    color: '#2ee6ff',
    cost: 0,
    baseCooldown: 320,
    baseTolerance: 0.06,
    baseRange: 9,
    skill: { name: 'Stabilizer', description: 'Gyro-damped barrel widens the hit window by 0.05.' },
  },
  {
    id: 'plasma',
    name: 'Plasma SMG',
    className: 'Close Quarters',
    description: 'Blistering fire rate for rapid wall sweeps at short range.',
    color: '#ff6b3d',
    cost: 600,
    baseCooldown: 130,
    baseTolerance: 0.04,
    baseRange: 6,
    skill: { name: 'Rapid Cycle', description: 'Coolant loop cuts the shot cooldown by 30%.' },
  },
  {
    id: 'rail',
    name: 'Precision Railgun',
    className: 'Marksman',
    description: 'Slow, devastating rail shots that reach deep down long corridors.',
    color: '#ffb020',
    cost: 1200,
    baseCooldown: 900,
    baseTolerance: 0.1,
    baseRange: 16,
    skill: { name: 'Piercing Lens', description: 'Adds +6m range and a 0.03 wider hit window.' },
  },
]

export function upgradeCost(level: number) {
  return 200 * level
}

export type WeaponStats = {
  cooldown: number
  tolerance: number
  range: number
  skillUnlocked: boolean
}

export function getWeaponStats(id: WeaponId, level: number): WeaponStats {
  const w = WEAPONS.find((weapon) => weapon.id === id) ?? WEAPONS[0]
  const step = level - 1
  const skillUnlocked = level >= SKILL_UNLOCK_LEVEL
  let cooldown = w.baseCooldown * (1 - 0.07 * step)
  let tolerance = w.baseTolerance + 0.01 * step
  let range = w.baseRange + step
  if (skillUnlocked) {
    if (id === 'pulse') tolerance += 0.05
    if (id === 'plasma') cooldown *= 0.7
    if (id === 'rail') {
      range += 6
      tolerance += 0.03
    }
  }
  return { cooldown: Math.round(cooldown), tolerance, range, skillUnlocked }
}

export type BoostId = 'overdrive' | 'servo' | 'feather'
export type Boost = {
  id: BoostId
  name: string
  effect: string
  speedMul: number
  turnMul: number
  jumpMul: number
  duration: number
  cooldown: number
}

export const BOOSTS: Boost[] = [
  { id: 'overdrive', name: 'Overdrive Sprint', effect: '+30% movement speed', speedMul: 1.3, turnMul: 1, jumpMul: 1, duration: 20, cooldown: 35 },
  { id: 'servo', name: 'Servo Glide', effect: '+15% speed, +35% turn rate', speedMul: 1.15, turnMul: 1.35, jumpMul: 1, duration: 30, cooldown: 40 },
  { id: 'feather', name: 'Feather Step', effect: '+10% speed, +40% jump height', speedMul: 1.1, turnMul: 1, jumpMul: 1.4, duration: 25, cooldown: 35 },
]

export type SkillId = 'surge2' | 'focus' | 'surge3'
export type Skill = {
  id: SkillId
  name: string
  effect: string
  multiplier: number
  toleranceBonus: number
  duration: number
  cooldown: number
}

export const SKILLS: Skill[] = [
  { id: 'surge2', name: '2x Score Surge', effect: 'Doubles points per glyph', multiplier: 2, toleranceBonus: 0, duration: 30, cooldown: 60 },
  { id: 'focus', name: 'Focus Lock', effect: '1.5x points, wider hit window', multiplier: 1.5, toleranceBonus: 0.05, duration: 40, cooldown: 60 },
  { id: 'surge3', name: 'Triple Overclock', effect: 'Triples points per glyph', multiplier: 3, toleranceBonus: 0, duration: 12, cooldown: 75 },
]

export type HandId = 'thermal' | 'dash' | 'ping'
export type HandSkill = {
  id: HandId
  name: string
  effect: string
  duration: number
  cooldown: number
}

export const HAND_SKILLS: HandSkill[] = [
  { id: 'thermal', name: 'Thermal Scan', effect: 'Lights up camouflaged target glyphs', duration: 6, cooldown: 22 },
  { id: 'dash', name: 'Quick Dash', effect: 'Explosive forward burst down corridors', duration: 0.25, cooldown: 8 },
  { id: 'ping', name: 'Sonar Ping', effect: 'Reveals target walls on the radar', duration: 5, cooldown: 25 },
]
