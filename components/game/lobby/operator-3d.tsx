'use client'

import { useEffect, useRef, useState } from 'react'
import { Pause, Play, RotateCcw, RotateCw } from 'lucide-react'
import type { WeaponId } from '@/lib/game/data'
import { getSkyTheme, type SkyThemeId } from '@/lib/game/themes'
import { cn } from '@/lib/utils'

type Vec3 = [number, number, number]

type MeshBuilder = {
  positions: number[]
  normals: number[]
  colors: number[]
  emissive: number[]
  groups: number[]
}

function createBuilder(): MeshBuilder {
  return { positions: [], normals: [], colors: [], emissive: [], groups: [] }
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
}

function sub(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
}

function norm(v: Vec3): Vec3 {
  const l = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / l, v[1] / l, v[2] / l]
}

function rotVec(v: Vec3, rx: number, ry: number, rz: number): Vec3 {
  let [x, y, z] = v
  if (rx !== 0) {
    const c = Math.cos(rx)
    const s = Math.sin(rx)
    const ny = y * c - z * s
    const nz = y * s + z * c
    y = ny
    z = nz
  }
  if (ry !== 0) {
    const c = Math.cos(ry)
    const s = Math.sin(ry)
    const nx = x * c + z * s
    const nz = -x * s + z * c
    x = nx
    z = nz
  }
  if (rz !== 0) {
    const c = Math.cos(rz)
    const s = Math.sin(rz)
    const nx = x * c - y * s
    const ny = x * s + y * c
    x = nx
    y = ny
  }
  return [x, y, z]
}

function pushTri(
  b: MeshBuilder,
  a: Vec3,
  p: Vec3,
  c: Vec3,
  color: Vec3,
  emissive: number,
  group: number,
) {
  const n = norm(cross(sub(p, a), sub(c, a)))
  for (const v of [a, p, c]) {
    b.positions.push(v[0], v[1], v[2])
    b.normals.push(n[0], n[1], n[2])
    b.colors.push(color[0], color[1], color[2])
    b.emissive.push(emissive)
    b.groups.push(group)
  }
}

function addBox(
  b: MeshBuilder,
  center: Vec3,
  size: Vec3,
  color: Vec3,
  opts?: { rot?: Vec3; emissive?: number; group?: number; topScale?: number },
) {
  const [hx, hy, hz] = [size[0] / 2, size[1] / 2, size[2] / 2]
  const [rx, ry, rz] = opts?.rot ?? [0, 0, 0]
  const em = opts?.emissive ?? 0
  const grp = opts?.group ?? 1
  const ts = opts?.topScale ?? 1

  const corners: Vec3[] = [
    [-hx, -hy, hz],
    [hx, -hy, hz],
    [hx * ts, hy, hz * ts],
    [-hx * ts, hy, hz * ts],
    [-hx, -hy, -hz],
    [hx, -hy, -hz],
    [hx * ts, hy, -hz * ts],
    [-hx * ts, hy, -hz * ts],
  ].map((v) => {
    const r = rotVec(v as Vec3, rx, ry, rz)
    return [r[0] + center[0], r[1] + center[1], r[2] + center[2]] as Vec3
  })

  const faces: [number, number, number, number][] = [
    [0, 1, 2, 3],
    [5, 4, 7, 6],
    [4, 0, 3, 7],
    [1, 5, 6, 2],
    [3, 2, 6, 7],
    [4, 5, 1, 0],
  ]
  for (const [i0, i1, i2, i3] of faces) {
    pushTri(b, corners[i0], corners[i1], corners[i2], color, em, grp)
    pushTri(b, corners[i0], corners[i2], corners[i3], color, em, grp)
  }
}

function addCylinder(
  b: MeshBuilder,
  center: Vec3,
  rTop: number,
  rBot: number,
  height: number,
  segs: number,
  color: Vec3,
  opts?: { rot?: Vec3; emissive?: number; group?: number },
) {
  const [rx, ry, rz] = opts?.rot ?? [0, 0, 0]
  const em = opts?.emissive ?? 0
  const grp = opts?.group ?? 0
  const hy = height / 2
  const xf = (v: Vec3): Vec3 => {
    const r = rotVec(v, rx, ry, rz)
    return [r[0] + center[0], r[1] + center[1], r[2] + center[2]]
  }
  const topC = xf([0, hy, 0])
  const botC = xf([0, -hy, 0])

  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2
    const a1 = ((i + 1) / segs) * Math.PI * 2
    const t0 = xf([Math.cos(a0) * rTop, hy, Math.sin(a0) * rTop])
    const t1 = xf([Math.cos(a1) * rTop, hy, Math.sin(a1) * rTop])
    const b0 = xf([Math.cos(a0) * rBot, -hy, Math.sin(a0) * rBot])
    const b1 = xf([Math.cos(a1) * rBot, -hy, Math.sin(a1) * rBot])

    pushTri(b, b0, b1, t1, color, em, grp)
    pushTri(b, b0, t1, t0, color, em, grp)
    pushTri(b, topC, t1, t0, color, em, grp)
    pushTri(b, botC, b0, b1, color, em, grp)
  }
}

function buildOperatorMesh(weaponId: WeaponId): MeshBuilder {
  const b = createBuilder()

  const armorDark: Vec3 = [0.14, 0.17, 0.22]
  const armorMid: Vec3 = [0.22, 0.27, 0.34]
  const armorLight: Vec3 = [0.34, 0.4, 0.48]
  const suitBlack: Vec3 = [0.09, 0.1, 0.13]
  const leather: Vec3 = [0.2, 0.16, 0.13]
  const cyan: Vec3 = [0.18, 0.9, 1.0]
  const gold: Vec3 = [1.0, 0.72, 0.18]
  const orange: Vec3 = [1.0, 0.42, 0.24]
  const weaponAccent: Vec3 = weaponId === 'plasma' ? orange : weaponId === 'rail' ? gold : cyan

  // Hex turntable pedestal
  addCylinder(b, [0, -0.05, 0], 0.76, 0.84, 0.1, 6, [0.1, 0.14, 0.2], { group: 0 })
  addCylinder(b, [0, 0.006, 0], 0.68, 0.7, 0.015, 6, gold, { emissive: 0.75, group: 0 })
  addCylinder(b, [0, 0.012, 0], 0.56, 0.56, 0.01, 24, [0.08, 0.12, 0.18], { group: 0 })
  addCylinder(b, [0, 0.018, 0], 0.52, 0.54, 0.008, 24, cyan, { emissive: 0.6, group: 0 })

  // Boots & legs
  for (const sx of [-1, 1]) {
    const legX = sx * 0.16
    addBox(b, [legX, 0.07, 0.04], [0.16, 0.12, 0.28], suitBlack, { group: 0 })
    addBox(b, [legX, 0.04, 0.13], [0.14, 0.07, 0.11], armorDark, { group: 0 })
    addBox(b, [legX, 0.12, 0.0], [0.15, 0.05, 0.17], armorMid, { group: 0 })
    addBox(b, [legX, 0.34, 0.0], [0.15, 0.4, 0.17], armorDark, { group: 0, topScale: 1.08 })
    addBox(b, [legX, 0.35, 0.085], [0.1, 0.32, 0.04], armorMid, { group: 0 })
    addBox(b, [legX, 0.56, 0.08], [0.13, 0.13, 0.08], armorLight, { group: 0 })
    addBox(b, [legX, 0.56, 0.125], [0.06, 0.03, 0.02], cyan, { emissive: 0.85, group: 0 })
    addBox(b, [legX, 0.77, 0.0], [0.18, 0.36, 0.2], suitBlack, { group: 0 })
    addBox(b, [legX, 0.78, 0.07], [0.15, 0.25, 0.08], armorMid, { group: 0 })
    addBox(b, [legX + sx * 0.1, 0.76, 0.0], [0.05, 0.18, 0.13], leather, { group: 0 })
  }

  // Pelvis & belt
  addBox(b, [0, 0.99, 0], [0.42, 0.16, 0.26], armorDark, { group: 1 })
  addBox(b, [0, 1.04, 0], [0.46, 0.075, 0.29], leather, { group: 1 })
  addBox(b, [0, 1.04, 0.15], [0.11, 0.08, 0.03], gold, { emissive: 0.35, group: 1 })
  for (const sx of [-1, 1]) {
    addBox(b, [sx * 0.17, 1.04, 0.14], [0.09, 0.09, 0.06], armorMid, { group: 1 })
    addBox(b, [sx * 0.16, 1.04, -0.14], [0.1, 0.09, 0.06], armorMid, { group: 1 })
  }

  // Torso & chest rig
  addBox(b, [0, 1.29, 0], [0.44, 0.44, 0.26], suitBlack, { group: 1, topScale: 1.12 })
  addBox(b, [0, 1.33, 0.11], [0.42, 0.34, 0.12], armorMid, { group: 1, topScale: 1.06 })
  addBox(b, [0, 1.42, 0.17], [0.34, 0.15, 0.05], armorLight, { group: 1 })
  addBox(b, [0, 1.38, 0.2], [0.12, 0.055, 0.02], cyan, { emissive: 0.95, group: 1 })
  addBox(b, [-0.14, 1.24, 0.17], [0.08, 0.11, 0.05], armorDark, { group: 1 })
  addBox(b, [0.14, 1.24, 0.17], [0.08, 0.11, 0.05], armorDark, { group: 1 })

  // Exo-backpack & twin thrusters (360 rear detail)
  addBox(b, [0, 1.34, -0.18], [0.34, 0.4, 0.16], armorDark, { group: 1 })
  addBox(b, [0, 1.38, -0.26], [0.24, 0.26, 0.06], armorMid, { group: 1 })
  addBox(b, [-0.07, 1.38, -0.295], [0.05, 0.18, 0.025], cyan, { emissive: 0.95, group: 1 })
  addBox(b, [0.07, 1.38, -0.295], [0.05, 0.18, 0.025], cyan, { emissive: 0.95, group: 1 })
  addCylinder(b, [-0.1, 1.12, -0.22], 0.045, 0.06, 0.1, 10, armorLight, { group: 1 })
  addCylinder(b, [0.1, 1.12, -0.22], 0.045, 0.06, 0.1, 10, armorLight, { group: 1 })
  addCylinder(b, [-0.1, 1.07, -0.22], 0.038, 0.038, 0.02, 10, gold, { emissive: 0.9, group: 1 })
  addCylinder(b, [0.1, 1.07, -0.22], 0.038, 0.038, 0.02, 10, gold, { emissive: 0.9, group: 1 })
  addCylinder(b, [-0.15, 1.66, -0.2], 0.008, 0.012, 0.34, 6, armorLight, { group: 1 })
  addBox(b, [-0.15, 1.83, -0.2], [0.024, 0.024, 0.024], cyan, { emissive: 1.0, group: 1 })

  // Helmet & visor
  addCylinder(b, [0, 1.54, 0], 0.095, 0.115, 0.12, 10, suitBlack, { group: 1 })
  addBox(b, [0, 1.72, 0.0], [0.27, 0.27, 0.3], armorMid, { group: 2, topScale: 0.92 })
  addBox(b, [0, 1.86, -0.01], [0.22, 0.055, 0.25], armorLight, { group: 2, topScale: 0.85 })
  addBox(b, [0, 1.88, -0.01], [0.06, 0.04, 0.27], armorDark, { group: 2 })
  addBox(b, [0, 1.73, 0.145], [0.23, 0.085, 0.04], cyan, { emissive: 1.0, group: 2 })
  addBox(b, [0, 1.63, 0.14], [0.17, 0.095, 0.07], armorDark, { group: 2 })
  addBox(b, [0, 1.63, 0.18], [0.09, 0.045, 0.02], armorLight, { group: 2 })
  addCylinder(b, [-0.145, 1.72, 0.0], 0.055, 0.055, 0.05, 10, armorDark, { rot: [0, 0, Math.PI / 2], group: 2 })
  addCylinder(b, [0.145, 1.72, 0.0], 0.055, 0.055, 0.05, 10, armorDark, { rot: [0, 0, Math.PI / 2], group: 2 })
  addBox(b, [-0.175, 1.72, 0.0], [0.012, 0.04, 0.04], gold, { emissive: 0.8, group: 2 })
  addBox(b, [0.175, 1.72, 0.0], [0.012, 0.04, 0.04], gold, { emissive: 0.8, group: 2 })
  addBox(b, [0, 1.69, -0.155], [0.14, 0.07, 0.03], armorDark, { group: 2 })
  addBox(b, [0, 1.69, -0.172], [0.09, 0.02, 0.01], cyan, { emissive: 0.8, group: 2 })

  // Shoulders & arms
  addBox(b, [-0.31, 1.46, 0.0], [0.17, 0.16, 0.21], armorLight, { rot: [0, 0, 0.18], group: 1 })
  addBox(b, [-0.39, 1.46, 0.0], [0.02, 0.08, 0.12], cyan, { emissive: 0.85, group: 1 })
  addBox(b, [0.31, 1.46, 0.0], [0.17, 0.16, 0.21], armorLight, { rot: [0, 0, -0.18], group: 1 })
  addBox(b, [0.39, 1.46, 0.0], [0.02, 0.08, 0.12], gold, { emissive: 0.85, group: 1 })

  addBox(b, [0.31, 1.27, 0.05], [0.12, 0.26, 0.13], suitBlack, { rot: [-0.35, 0, -0.12], group: 1 })
  addBox(b, [0.24, 1.15, 0.22], [0.11, 0.11, 0.28], armorMid, { rot: [0.12, -0.42, 0], group: 1 })
  addBox(b, [0.14, 1.13, 0.34], [0.09, 0.09, 0.11], leather, { group: 1 })

  addBox(b, [-0.31, 1.27, 0.06], [0.12, 0.26, 0.13], suitBlack, { rot: [-0.45, 0, 0.15], group: 1 })
  addBox(b, [-0.21, 1.18, 0.26], [0.11, 0.11, 0.3], armorMid, { rot: [-0.15, 0.55, 0], group: 1 })
  addBox(b, [-0.15, 1.2, 0.33], [0.05, 0.04, 0.09], cyan, { emissive: 0.9, group: 1 })
  addBox(b, [-0.07, 1.2, 0.4], [0.09, 0.085, 0.1], leather, { group: 1 })

  // Equipped 3D weapon
  const gunMetal: Vec3 = [0.16, 0.19, 0.24]
  const gunSteel: Vec3 = [0.32, 0.37, 0.44]
  const gunRot: Vec3 = [-0.22, -0.58, 0.12]
  if (weaponId === 'pulse') {
    addBox(b, [0.02, 1.22, 0.38], [0.08, 0.12, 0.56], gunMetal, { rot: gunRot, group: 1 })
    addBox(b, [-0.12, 1.28, 0.56], [0.045, 0.05, 0.36], gunSteel, { rot: gunRot, group: 1 })
    addBox(b, [-0.02, 1.31, 0.42], [0.05, 0.055, 0.14], armorDark, { rot: gunRot, group: 1 })
    addBox(b, [-0.04, 1.26, 0.46], [0.086, 0.024, 0.34], weaponAccent, { rot: gunRot, emissive: 0.95, group: 1 })
    addBox(b, [0.07, 1.09, 0.34], [0.055, 0.16, 0.08], armorDark, { rot: [-0.05, -0.58, 0.12], group: 1 })
  } else if (weaponId === 'plasma') {
    addBox(b, [0.03, 1.22, 0.39], [0.095, 0.14, 0.42], gunMetal, { rot: gunRot, group: 1 })
    addCylinder(b, [-0.02, 1.24, 0.44], 0.058, 0.058, 0.16, 12, weaponAccent, {
      rot: [Math.PI / 2 - 0.22, 0, 0.58],
      emissive: 0.95,
      group: 1,
    })
    addBox(b, [-0.1, 1.27, 0.54], [0.06, 0.07, 0.2], gunSteel, { rot: gunRot, group: 1 })
    addBox(b, [0.06, 1.1, 0.34], [0.05, 0.14, 0.07], armorDark, { rot: gunRot, group: 1 })
  } else {
    addBox(b, [0.02, 1.22, 0.37], [0.09, 0.13, 0.54], gunMetal, { rot: gunRot, group: 1 })
    addBox(b, [-0.14, 1.3, 0.62], [0.028, 0.05, 0.54], gunSteel, { rot: gunRot, group: 1 })
    addBox(b, [-0.18, 1.28, 0.58], [0.028, 0.05, 0.54], gunSteel, { rot: gunRot, group: 1 })
    addBox(b, [-0.16, 1.29, 0.6], [0.024, 0.024, 0.5], weaponAccent, { rot: gunRot, emissive: 1.0, group: 1 })
    addCylinder(b, [0.0, 1.32, 0.4], 0.035, 0.035, 0.22, 10, armorDark, {
      rot: [Math.PI / 2 - 0.22, 0, 0.58],
      group: 1,
    })
  }

  return b
}

function mat4Perspective(fovRad: number, aspect: number, near: number, far: number): Float32Array {
  const f = 1 / Math.tan(fovRad / 2)
  const nf = 1 / (near - far)
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0,
  ])
}

function mat4Mul(a: Float32Array, b: Float32Array): Float32Array {
  const o = new Float32Array(16)
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      o[col * 4 + row] =
        a[0 * 4 + row] * b[col * 4 + 0] +
        a[1 * 4 + row] * b[col * 4 + 1] +
        a[2 * 4 + row] * b[col * 4 + 2] +
        a[3 * 4 + row] * b[col * 4 + 3]
    }
  }
  return o
}

function mat4Translate(x: number, y: number, z: number): Float32Array {
  return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1])
}

function mat4RotY(rad: number): Float32Array {
  const c = Math.cos(rad)
  const s = Math.sin(rad)
  return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1])
}

function mat4RotX(rad: number): Float32Array {
  const c = Math.cos(rad)
  const s = Math.sin(rad)
  return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1])
}

const VERT_SRC = `
attribute vec3 aPos;
attribute vec3 aNormal;
attribute vec3 aColor;
attribute float aEmissive;
attribute float aGroup;

uniform mat4 uProj;
uniform mat4 uView;
uniform mat4 uModel;
uniform float uTime;

varying vec3 vNormal;
varying vec3 vColor;
varying float vEmissive;
varying vec3 vWorldPos;

void main() {
  vec3 p = aPos;
  if (aGroup > 0.5) {
    float breath = sin(uTime * 2.1) * 0.012;
    p.y += breath;
  }
  if (aGroup > 1.5) {
    float headYaw = sin(uTime * 0.9) * 0.09;
    float c = cos(headYaw);
    float s = sin(headYaw);
    p.xz = mat2(c, -s, s, c) * p.xz;
  }
  vec4 world = uModel * vec4(p, 1.0);
  vWorldPos = world.xyz;
  vNormal = normalize((uModel * vec4(aNormal, 0.0)).xyz);
  vColor = aColor;
  vEmissive = aEmissive;
  gl_Position = uProj * uView * world;
}
`

const FRAG_SRC = `
precision mediump float;

varying vec3 vNormal;
varying vec3 vColor;
varying float vEmissive;
varying vec3 vWorldPos;

uniform vec3 uKeyColor;
uniform vec3 uRimColor;
uniform vec3 uAmbient;

void main() {
  vec3 n = normalize(vNormal);
  vec3 keyDir = normalize(vec3(0.55, 0.72, 0.65));
  vec3 fillDir = normalize(vec3(-0.7, 0.25, -0.5));
  vec3 viewDir = normalize(vec3(0.0, 0.1, 3.8) - vWorldPos);

  float diff = max(dot(n, keyDir), 0.0);
  float fill = max(dot(n, fillDir), 0.0) * 0.42;

  vec3 halfDir = normalize(keyDir + viewDir);
  float spec = pow(max(dot(n, halfDir), 0.0), 28.0) * 0.42;

  float rim = pow(1.0 - max(dot(n, viewDir), 0.0), 2.6) * 0.65;

  vec3 lit = vColor * (uAmbient + uKeyColor * diff * 0.95 + uRimColor * fill) + uKeyColor * spec + uRimColor * rim;
  vec3 finalColor = mix(lit, vColor * 1.25, vEmissive);
  gl_FragColor = vec4(finalColor, 1.0);
}
`

export function Operator3D({
  weaponId,
  skyId,
  zooming,
}: {
  weaponId: WeaponId
  skyId: SkyThemeId
  zooming: boolean
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [autoSpin, setAutoSpin] = useState(true)
  const [angleDeg, setAngleDeg] = useState(0)

  const stateRef = useRef({
    yaw: 0.25,
    pitch: 0.06,
    velY: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
    autoSpin: true,
    skyId,
  })
  stateRef.current.autoSpin = autoSpin
  stateRef.current.skyId = skyId

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const mesh = buildOperatorMesh(weaponId)
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false })

    let raf = 0
    let last = performance.now()
    let degAcc = 0

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.max(240, Math.round(rect.width * dpr))
      canvas.height = Math.max(280, Math.round(rect.height * dpr))
      if (gl) gl.viewport(0, 0, canvas.width, canvas.height)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)

    if (gl) {
      const compile = (type: number, src: string) => {
        const s = gl.createShader(type)!
        gl.shaderSource(s, src)
        gl.compileShader(s)
        return s
      }
      const prog = gl.createProgram()!
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT_SRC))
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG_SRC))
      gl.linkProgram(prog)
      gl.useProgram(prog)

      const bindAttr = (name: string, data: number[], size: number) => {
        const buf = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, buf)
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW)
        const loc = gl.getAttribLocation(prog, name)
        gl.enableVertexAttribArray(loc)
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0)
        return buf
      }

      const buffers = [
        bindAttr('aPos', mesh.positions, 3),
        bindAttr('aNormal', mesh.normals, 3),
        bindAttr('aColor', mesh.colors, 3),
        bindAttr('aEmissive', mesh.emissive, 1),
        bindAttr('aGroup', mesh.groups, 1),
      ]

      const uProj = gl.getUniformLocation(prog, 'uProj')
      const uView = gl.getUniformLocation(prog, 'uView')
      const uModel = gl.getUniformLocation(prog, 'uModel')
      const uTime = gl.getUniformLocation(prog, 'uTime')
      const uKeyColor = gl.getUniformLocation(prog, 'uKeyColor')
      const uRimColor = gl.getUniformLocation(prog, 'uRimColor')
      const uAmbient = gl.getUniformLocation(prog, 'uAmbient')

      gl.enable(gl.DEPTH_TEST)
      gl.clearColor(0, 0, 0, 0)
      const vertCount = mesh.positions.length / 3

      const loop = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000)
        last = now
        const st = stateRef.current

        if (!st.dragging) {
          if (Math.abs(st.velY) > 0.001) {
            st.yaw += st.velY * dt
            st.velY *= Math.pow(0.08, dt)
          } else if (st.autoSpin) {
            st.yaw += dt * 0.55
          }
        }

        degAcc += dt
        if (degAcc > 0.08) {
          degAcc = 0
          const d = ((Math.round((st.yaw * 180) / Math.PI) % 360) + 360) % 360
          setAngleDeg(d)
        }

        const sky = getSkyTheme(st.skyId)
        const aspect = canvas.width / Math.max(1, canvas.height)
        const proj = mat4Perspective((36 * Math.PI) / 180, aspect, 0.1, 30)
        const view = mat4Translate(0, -0.02, -3.75)
        const model = mat4Mul(mat4Mul(mat4RotX(st.pitch), mat4RotY(st.yaw)), mat4Translate(0, -0.92, 0))

        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
        gl.uniformMatrix4fv(uProj, false, proj)
        gl.uniformMatrix4fv(uView, false, view)
        gl.uniformMatrix4fv(uModel, false, model)
        gl.uniform1f(uTime, now * 0.001)
        gl.uniform3fv(uKeyColor, sky.keyLight)
        gl.uniform3fv(uRimColor, sky.rimLight)
        gl.uniform3fv(uAmbient, sky.ambient)
        gl.drawArrays(gl.TRIANGLES, 0, vertCount)

        raf = requestAnimationFrame(loop)
      }
      raf = requestAnimationFrame(loop)

      return () => {
        cancelAnimationFrame(raf)
        ro.disconnect()
        buffers.forEach((buf) => gl.deleteBuffer(buf))
        gl.deleteProgram(prog)
      }
    }

    // Canvas2D fallback if WebGL is unavailable
    const ctx = canvas.getContext('2d')
    if (!ctx) return () => ro.disconnect()
    const triCount = mesh.positions.length / 9
    const loop2d = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const st = stateRef.current
      if (!st.dragging) {
        if (Math.abs(st.velY) > 0.001) {
          st.yaw += st.velY * dt
          st.velY *= Math.pow(0.08, dt)
        } else if (st.autoSpin) {
          st.yaw += dt * 0.55
        }
      }
      const W = canvas.width
      const H = canvas.height
      ctx.clearRect(0, 0, W, H)
      const f = H * 1.15
      const tris: { pts: [number, number][]; z: number; fill: string }[] = []
      const cy = Math.cos(st.yaw)
      const sy = Math.sin(st.yaw)
      for (let i = 0; i < triCount; i++) {
        const base = i * 9
        let zSum = 0
        const pts: [number, number][] = []
        for (let k = 0; k < 3; k++) {
          const px = mesh.positions[base + k * 3]
          const py = mesh.positions[base + k * 3 + 1] - 0.92
          const pz = mesh.positions[base + k * 3 + 2]
          const rx = px * cy + pz * sy
          const rz = -px * sy + pz * cy + 3.8
          zSum += rz
          pts.push([W / 2 + (rx * f) / rz, H / 2 - (py * f) / rz])
        }
        const r = Math.min(255, Math.round(mesh.colors[base] * 255))
        const g = Math.min(255, Math.round(mesh.colors[base + 1] * 255))
        const b = Math.min(255, Math.round(mesh.colors[base + 2] * 255))
        tris.push({ pts, z: zSum / 3, fill: `rgb(${r},${g},${b})` })
      }
      tris.sort((a, b) => b.z - a.z)
      for (const tr of tris) {
        ctx.fillStyle = tr.fill
        ctx.beginPath()
        ctx.moveTo(tr.pts[0][0], tr.pts[0][1])
        ctx.lineTo(tr.pts[1][0], tr.pts[1][1])
        ctx.lineTo(tr.pts[2][0], tr.pts[2][1])
        ctx.closePath()
        ctx.fill()
      }
      raf = requestAnimationFrame(loop2d)
    }
    raf = requestAnimationFrame(loop2d)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [weaponId])

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    stateRef.current.dragging = true
    stateRef.current.lastX = e.clientX
    stateRef.current.lastY = e.clientY
    stateRef.current.velY = 0
  }

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = stateRef.current
    if (!st.dragging) return
    const dx = e.clientX - st.lastX
    const dy = e.clientY - st.lastY
    st.lastX = e.clientX
    st.lastY = e.clientY
    st.yaw += dx * 0.012
    st.pitch = Math.max(-0.28, Math.min(0.32, st.pitch + dy * 0.005))
    st.velY = dx * 0.22
  }

  const onPointerUp = () => {
    stateRef.current.dragging = false
  }

  const nudge = (delta: number) => {
    setAutoSpin(false)
    stateRef.current.velY = delta
  }

  return (
    <div
      className={cn(
        'pointer-events-none absolute inset-0 flex flex-col items-center justify-center transition-transform duration-[950ms] ease-in',
        zooming && 'scale-[2.2] opacity-0',
      )}
    >
      <div className="relative h-[68vh] w-[min(74vw,440px)] max-h-[600px] min-h-[280px] translate-y-[4%]">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="Interactive 3D tactical operator. Drag horizontally to rotate 360 degrees."
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className="pointer-events-auto h-full w-full cursor-grab touch-none active:cursor-grabbing"
        />
      </div>

      <div
        className={cn(
          'pointer-events-auto z-20 -mt-2 flex items-center gap-1.5 rounded-full border border-cyber/35 bg-[#061019]/80 px-2.5 py-1 text-[11px] uppercase tracking-wider text-cyber backdrop-blur-md transition-opacity duration-300',
          zooming && 'opacity-0',
        )}
      >
        <button
          type="button"
          onClick={() => nudge(-3.2)}
          aria-label="Rotate character left"
          className="flex size-6 items-center justify-center rounded-full hover:bg-cyber/20"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setAutoSpin((v) => !v)}
          className={cn(
            'flex items-center gap-1 rounded-full px-2 py-0.5 font-bold transition-colors',
            autoSpin ? 'bg-cyber/20 text-cyber' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {autoSpin ? <Pause className="size-3" aria-hidden="true" /> : <Play className="size-3" aria-hidden="true" />}
          360°
        </button>
        <span className="w-9 text-center font-mono text-[10px] text-gold">{String(angleDeg).padStart(3, '0')}°</span>
        <button
          type="button"
          onClick={() => nudge(3.2)}
          aria-label="Rotate character right"
          className="flex size-6 items-center justify-center rounded-full hover:bg-cyber/20"
        >
          <RotateCw className="size-3.5" aria-hidden="true" />
        </button>
      </div>
      <p
        className={cn(
          'mt-1 text-[10px] uppercase tracking-[0.22em] text-foreground/70 drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]',
          zooming && 'opacity-0',
        )}
      >
        Drag Character to Rotate 360°
      </p>
    </div>
  )
}
