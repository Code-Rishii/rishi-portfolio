import { mulberry32, randomSeed } from './rng'

export type GlyphCore = 'dot' | 'ring' | 'cross' | 'diamond' | 'none'

export type Glyph = {
  seed: number
  outerSides: number
  outerRot: number
  innerSides: number
  innerRot: number
  innerScale: number
  spokes: number
  spokeRot: number
  spokeFrom: number
  spokeTo: number
  dots: number
  dotRot: number
  arcs: number
  arcRot: number
  core: GlyphCore
  signature: string
}

const CORES: GlyphCore[] = ['dot', 'ring', 'cross', 'diamond', 'none']

export function createGlyph(seed = randomSeed()): Glyph {
  const r = mulberry32(seed)
  const pick = <T,>(arr: T[]) => arr[Math.floor(r() * arr.length)]
  const outerSides = pick([0, 3, 4, 5, 6, 8])
  const innerSides = pick([0, 3, 4, 6])
  let spokes = pick([0, 2, 3, 4, 6])
  if (innerSides === 0 && spokes === 0) spokes = 3
  const dots = pick([0, 3, 4, 5])
  const arcs = pick([0, 0, 2, 3])
  const core = pick(CORES)
  const quarter = Math.PI / 2
  const glyph: Omit<Glyph, 'signature'> = {
    seed,
    outerSides,
    outerRot: Math.round(r() * 4) * (quarter / 2) - quarter,
    innerSides,
    innerRot: r() * Math.PI * 2,
    innerScale: 0.42 + r() * 0.2,
    spokes,
    spokeRot: r() * Math.PI * 2,
    spokeFrom: 0.18 + r() * 0.15,
    spokeTo: 0.7 + r() * 0.25,
    dots,
    dotRot: r() * Math.PI * 2,
    arcs,
    arcRot: r() * Math.PI * 2,
    core,
  }
  return {
    ...glyph,
    signature: `${outerSides}|${innerSides}|${spokes}|${dots}|${arcs}|${core}`,
  }
}

export function createDistinctGlyph(excludeSignatures: string[]): Glyph {
  let glyph = createGlyph()
  for (let i = 0; i < 60 && excludeSignatures.includes(glyph.signature); i++) {
    glyph = createGlyph()
  }
  return glyph
}

function polyPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, sides: number, rot: number) {
  ctx.beginPath()
  for (let i = 0; i <= sides; i++) {
    const a = rot + (i / sides) * Math.PI * 2
    const x = cx + Math.cos(a) * radius
    const y = cy + Math.sin(a) * radius
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
}

export type GlyphStyle = {
  color: string
  lineWidth: number
  alpha?: number
  glow?: number
}

export function drawGlyph(
  ctx: CanvasRenderingContext2D,
  g: Glyph,
  cx: number,
  cy: number,
  size: number,
  { color, lineWidth, alpha = 1, glow = 0 }: GlyphStyle,
) {
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = lineWidth
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  if (glow > 0) {
    ctx.shadowBlur = glow
    ctx.shadowColor = color
  }

  if (g.outerSides === 0) {
    ctx.beginPath()
    ctx.arc(cx, cy, size, 0, Math.PI * 2)
  } else {
    polyPath(ctx, cx, cy, size, g.outerSides, g.outerRot)
  }
  ctx.stroke()

  if (g.innerSides > 0) {
    polyPath(ctx, cx, cy, size * g.innerScale, g.innerSides, g.innerRot)
    ctx.stroke()
  }

  for (let i = 0; i < g.spokes; i++) {
    const a = g.spokeRot + (i / g.spokes) * Math.PI * 2
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(a) * size * g.spokeFrom, cy + Math.sin(a) * size * g.spokeFrom)
    ctx.lineTo(cx + Math.cos(a) * size * g.spokeTo, cy + Math.sin(a) * size * g.spokeTo)
    ctx.stroke()
  }

  for (let i = 0; i < g.arcs; i++) {
    const a = g.arcRot + (i / g.arcs) * Math.PI * 2
    ctx.beginPath()
    ctx.arc(cx, cy, size * 0.68, a, a + 0.75)
    ctx.stroke()
  }

  for (let i = 0; i < g.dots; i++) {
    const a = g.dotRot + (i / g.dots) * Math.PI * 2
    ctx.beginPath()
    ctx.arc(cx + Math.cos(a) * size * 0.45, cy + Math.sin(a) * size * 0.45, size * 0.075, 0, Math.PI * 2)
    ctx.fill()
  }

  switch (g.core) {
    case 'dot':
      ctx.beginPath()
      ctx.arc(cx, cy, size * 0.12, 0, Math.PI * 2)
      ctx.fill()
      break
    case 'ring':
      ctx.beginPath()
      ctx.arc(cx, cy, size * 0.16, 0, Math.PI * 2)
      ctx.stroke()
      break
    case 'cross':
      ctx.beginPath()
      ctx.moveTo(cx - size * 0.2, cy)
      ctx.lineTo(cx + size * 0.2, cy)
      ctx.moveTo(cx, cy - size * 0.2)
      ctx.lineTo(cx, cy + size * 0.2)
      ctx.stroke()
      break
    case 'diamond':
      polyPath(ctx, cx, cy, size * 0.18, 4, 0)
      ctx.stroke()
      break
    default:
      break
  }
  ctx.restore()
}
