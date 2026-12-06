// Building blocks for 3D models coded from photos, in three.js.
// General: materials for everyday objects, a merger that keeps exported files small, placement
// helpers, turned shapes (lathe), rounded boxes, extruded outlines, swept tubes, arrays,
// soft organic blobs and canvas textures (labels, prints, wood grain).
// Specialist: jewellery (chains, beads, filigree, gems, halos, ring bands, flowers, roses).
// Units: centimetres at real size while building; the exporter scales to metres.

import * as THREE from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export { V }
export const TAU = Math.PI * 2

// ── Materials ───────────────────────────────────────────────────────────────────────────
// Photo colours are darkened by the shop's light; metal base colours need to be bright.
export const mat = {
  // ── everyday objects ──
  /** Painted or coated surface: hex colour, roughness 0 (gloss) .. 1 (matte). */
  paint: (hex = '#c8c8c8', roughness = 0.45) => new THREE.MeshPhysicalMaterial({ name: `paint-${hex}`, color: hex, metalness: 0, roughness, clearcoat: roughness < 0.3 ? 0.6 : 0 }),
  plastic: (hex = '#e8e8e8', roughness = 0.35) => new THREE.MeshPhysicalMaterial({ name: `plastic-${hex}`, color: hex, metalness: 0, roughness, clearcoat: 0.2, clearcoatRoughness: 0.4 }),
  rubber: (hex = '#1c1c1c') => new THREE.MeshPhysicalMaterial({ name: `rubber-${hex}`, color: hex, metalness: 0, roughness: 0.85 }),
  metal: (hex = '#c9ccd1', roughness = 0.28) => new THREE.MeshPhysicalMaterial({ name: `metal-${hex}`, color: hex, metalness: 1, roughness }),
  ceramic: (hex = '#f4f1ea') => new THREE.MeshPhysicalMaterial({ name: `ceramic-${hex}`, color: hex, metalness: 0, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 }),
  glass: (hex = '#ffffff', tint = 0.0) => new THREE.MeshPhysicalMaterial({ name: `glass-${hex}`, color: hex, metalness: 0, roughness: 0.02, transmission: 1 - tint, thickness: 0.4, ior: 1.5, transparent: true, opacity: 0.35 + tint * 0.6 }),
  wood: (hex = '#a0703f', roughness = 0.6, map = null) => new THREE.MeshPhysicalMaterial({ name: `wood-${hex}`, color: map ? '#ffffff' : hex, map, metalness: 0, roughness }),
  fabric: (hex = '#6b7a8f') => new THREE.MeshPhysicalMaterial({ name: `fabric-${hex}`, color: hex, metalness: 0, roughness: 0.9, sheen: 1, sheenColor: hex, sheenRoughness: 0.6 }),
  leather: (hex = '#5a3a24') => new THREE.MeshPhysicalMaterial({ name: `leather-${hex}`, color: hex, metalness: 0, roughness: 0.55, clearcoat: 0.3, clearcoatRoughness: 0.5 }),
  /** Any of the above with a canvas texture (labels, prints, patterns): see canvasTexture(). */
  printed: (map, roughness = 0.4) => new THREE.MeshPhysicalMaterial({ name: `printed-${map.uuid}`, map, metalness: 0, roughness }),
  // ── jewellery ──
  gold: (hex = '#f2c464', roughness = 0.2) =>
    new THREE.MeshPhysicalMaterial({ name: 'gold', color: hex, metalness: 1, roughness, clearcoat: 0.25, clearcoatRoughness: 0.15 }),
  goldMatte: (hex = '#e9b858') =>
    new THREE.MeshPhysicalMaterial({ name: 'gold-matte', color: hex, metalness: 1, roughness: 0.42 }),
  silver: (hex = '#e6e8ea', roughness = 0.24) =>
    new THREE.MeshPhysicalMaterial({ name: 'silver', color: hex, metalness: 1, roughness, clearcoat: 0.2 }),
  silverOld: () => new THREE.MeshPhysicalMaterial({ name: 'silver-old', color: '#cfd2d3', metalness: 1, roughness: 0.38 }),
  pote: (hex) =>
    new THREE.MeshPhysicalMaterial({ name: `pote-${hex}`, color: hex, metalness: 0, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.06, specularIntensity: 0.9 }),
  stone: (hex = '#ffffff') =>
    new THREE.MeshPhysicalMaterial({ name: `stone-${hex}`, color: hex === '#ffffff' ? '#eef3fb' : hex, metalness: 0.15, roughness: 0.0, clearcoat: 1, clearcoatRoughness: 0, ior: 2.4, specularIntensity: 1, iridescence: 0.35, iridescenceIOR: 1.8 }),
  gem: (hex) =>
    new THREE.MeshPhysicalMaterial({ name: `gem-${hex}`, color: hex, metalness: 0, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, specularIntensity: 1 }),
  pearl: () =>
    new THREE.MeshPhysicalMaterial({ name: 'pearl', color: '#efe6d6', metalness: 0, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 1, sheenColor: '#ffe9c8', sheenRoughness: 0.3, iridescence: 0.45, iridescenceIOR: 1.6 }),
  enamel: (hex) =>
    new THREE.MeshPhysicalMaterial({ name: `enamel-${hex}`, color: hex, metalness: 0, roughness: 0.12, clearcoat: 1 }),
  silk: (hex) => new THREE.MeshPhysicalMaterial({ name: `silk-${hex}`, color: hex, metalness: 0, roughness: 0.55, sheen: 1, sheenColor: hex }),
}

// ── Kit: collects geometry per material, merges at the end (few meshes, small files) ────
export class Kit {
  constructor() {
    this.parts = new Map()
  }
  /** Adds a geometry with a material, placed by an optional Matrix4. Returns the kit. */
  add(material, geometry, matrix) {
    let g = geometry.index ? geometry.clone() : mergeVertices(geometry.clone(), 1e-4)
    for (const name of Object.keys(g.attributes)) {
      if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name)
    }
    if (!g.attributes.uv) {
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2))
    }
    if (!g.attributes.normal) g.computeVertexNormals()
    g.morphAttributes = {}
    g.clearGroups()
    if (matrix) g.applyMatrix4(matrix)
    const key = material.name + '|' + material.uuid
    if (!this.parts.has(key)) this.parts.set(key, { material, geos: [] })
    this.parts.get(key).geos.push(g)
    return this
  }
  /** Adds everything from another kit, moved by a matrix. */
  merge(other, matrix) {
    for (const { material, geos } of other.parts.values()) {
      for (const g of geos) this.add(material, g, matrix)
    }
    return this
  }
  build(name = 'piece') {
    const group = new THREE.Group()
    group.name = name
    for (const { material, geos } of this.parts.values()) {
      // Keep each merged mesh under the 16-bit index limit only if needed (three uses 32-bit fine)
      const merged = mergeGeometries(geos, false)
      const mesh = new THREE.Mesh(merged, material)
      mesh.name = material.name
      group.add(mesh)
    }
    return group
  }
}

// ── Placement helpers ───────────────────────────────────────────────────────────────────
export const m4 = () => new THREE.Matrix4()
export function place(pos, quat = new THREE.Quaternion(), scale = V(1, 1, 1)) {
  return new THREE.Matrix4().compose(pos, quat, scale)
}
export function quatFromTo(a, b) {
  return new THREE.Quaternion().setFromUnitVectors(a.clone().normalize(), b.clone().normalize())
}
/** Orientation with +Y along `up` and +Z along `forward` (made orthogonal). */
export function frame(up, forward) {
  const y = up.clone().normalize()
  const x = new THREE.Vector3().crossVectors(y, forward).normalize()
  const z = new THREE.Vector3().crossVectors(x, y).normalize()
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z))
}

// ── General shapes ──────────────────────────────────────────────────────────────────────
/**
 * A turned shape (bottle, mug, vase, lamp base, knob, wheel hub) from a side profile.
 * profile: [[radius, height], ...] from bottom to top; the shape spins round the Y axis.
 * Add an inner wall by continuing the profile back down on the inside (see the mug example).
 * Order matters: points going UP face outward, points going DOWN face inward. For a thin open
 * shell seen from both sides (a lampshade, a bowl), give its material side: THREE.DoubleSide.
 */
export function lathe(profile, segments = 48) {
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), segments)
}
/** A smooth profile through a few control points: [[r, y], ...] → many points (for lathe). */
export function smoothProfile(points, n = 40) {
  const c = new THREE.SplineCurve(points.map(([r, y]) => new THREE.Vector2(r, y)))
  return c.getPoints(n).map((p) => [p.x, p.y])
}
/** A box with rounded edges (furniture, devices, packaging, buttons). Centred on the origin. */
export function roundedBox(w, h, d, radius = 0.5, segments = 3) {
  return new RoundedBoxGeometry(w, h, d, segments, Math.min(radius, w / 2, h / 2, d / 2) * 0.999)
}
/**
 * A flat outline pushed out into a solid (signs, phone shapes, cut-outs, logos you were given,
 * chair backs, leaves). outline: [[x, y], ...] closed; holes: list of outlines. Centred in depth.
 */
export function slab(outline, depth = 1, bevel = 0.1, holes = []) {
  const s = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)))
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))))
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 24 })
  g.translate(0, 0, -depth / 2)
  return g
}
/** A rounded rectangle outline for slab(): w × h with corner radius r. */
export function roundedRect(w, h, r, n = 6) {
  const pts = []
  const corners = [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, Math.PI / 2], [-w / 2 + r, -h / 2 + r, Math.PI], [w / 2 - r, -h / 2 + r, Math.PI * 1.5]]
  for (const [cx, cy, a0] of corners) for (let i = 0; i <= n; i++) {
    const a = a0 + (i / n) * (Math.PI / 2)
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r])
  }
  return pts
}
/** A tube along points (handles, cables, frames, pipes, straps). points: [[x, y, z], ...]. */
export function sweep(points, radius = 0.3, { closed = false, segments = 64, radial = 10 } = {}) {
  const c = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)), closed, 'centripetal')
  return new THREE.TubeGeometry(c, segments, radius, radial, closed)
}
/** A cylinder between two points (legs, rods, posts, spokes). */
export function rod(a, b, radius = 0.5, radial = 16, radiusB = radius) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b)
  const g = new THREE.CylinderGeometry(radiusB, radius, A.distanceTo(B), radial)
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()))
  g.translate(...A.clone().add(B).multiplyScalar(0.5).toArray())
  return g
}
/** Copies of a geometry in a circle (bolts, petals, spokes, chair legs round a stool). */
export function ringOf(kit, material, geometry, count, radius, { y = 0, faceOut = true, start = 0 } = {}) {
  for (let i = 0; i < count; i++) {
    const a = start + (i / count) * TAU
    const p = new THREE.Vector3(Math.cos(a) * radius, y, Math.sin(a) * radius)
    const q = faceOut ? new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a) : new THREE.Quaternion()
    kit.add(material, geometry, new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1)))
  }
}
/** Copies along a straight line (buttons, slats, keys, teeth). */
export function rowOf(kit, material, geometry, count, from, to) {
  const A = new THREE.Vector3(...from), B = new THREE.Vector3(...to)
  for (let i = 0; i < count; i++) {
    const p = A.clone().lerp(B, count === 1 ? 0.5 : i / (count - 1))
    kit.add(material, geometry, new THREE.Matrix4().makeTranslation(p.x, p.y, p.z))
  }
}
/**
 * A soft organic shape (cushions, fruit, stones, bread, simple toy bodies): a sphere stretched
 * to size and pushed in or out by `shape(direction) → factor` (1 = unchanged).
 */
export function blob(rx, ry, rz, shape = () => 1, detail = 32) {
  const g = new THREE.SphereGeometry(1, detail * 2, detail)
  const p = g.attributes.position
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const f = shape(v.clone().normalize())
    p.setXYZ(i, v.x * rx * f, v.y * ry * f, v.z * rz * f)
  }
  g.computeVertexNormals()
  return g
}
/**
 * A texture drawn with the 2D canvas API (labels, prints, screens, wood grain, fabric patterns).
 * draw(ctx, w, h) paints it. The texture is embedded in the exported .glb.
 * Don't reproduce real brand logos or artwork unless the user owns them; draw a generic label.
 */
export function canvasTexture(draw, w = 1024, h = 512) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}
/** Wood grain for canvasTexture(): base colour and darker grain lines. */
export function woodGrain(base = '#b07a45', grain = '#7a4e26') {
  return (ctx, w, h) => {
    ctx.fillStyle = base
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = grain
    for (let i = 0; i < 70; i++) {
      ctx.globalAlpha = 0.15 + Math.random() * 0.25
      ctx.lineWidth = 1 + Math.random() * 3
      const y = Math.random() * h
      ctx.beginPath()
      for (let x = 0; x <= w; x += 16) ctx.lineTo(x, y + Math.sin(x / 90 + i) * 6 + Math.sin(x / 23) * 1.5)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  }
}

// ══ Jewellery ══════════════════════════════════════════════════════════════════════════
// ── Necklace drapes ─────────────────────────────────────────────────────────────────────
/**
 * A closed loop that sits round a neck and hangs lower in front, like on a bust.
 * neck: radius at the back of the neck; front: half-width at the lowest point;
 * drop: how far the front hangs below the nape; depth: forward reach of the front.
 */
export function drapeCurve({ neck = 6, front = 7, drop = 12, depth = 7, sharp = 1.6, n = 64 } = {}) {
  const pts = []
  for (let i = 0; i < n; i++) {
    const th = (i / n) * TAU - Math.PI // -π..π, 0 = front centre
    const f = Math.pow((1 + Math.cos(th)) / 2, sharp) // 0 at back, 1 at front
    const r = neck + (front - neck) * f * 0.6
    const x = Math.sin(th) * r * (1 - 0.45 * f * f)
    const z = Math.cos(th) * (neck * 0.85 + (depth - neck * 0.85) * f)
    const y = -drop * f
    pts.push(V(x, y, z))
  }
  return new THREE.CatmullRomCurve3(pts, true, 'centripetal')
}

/** Only the front part of a drape (u from a to b, 0.5 = front centre). */
export function curveSlice(curve, a, b, n = 80) {
  const pts = []
  for (let i = 0; i <= n; i++) pts.push(curve.getPointAt(wrap(a + ((b - a) * i) / n)))
  return new THREE.CatmullRomCurve3(pts, false, 'centripetal')
}
const wrap = (u) => ((u % 1) + 1) % 1

/** Points evenly along a curve (by length), with tangent and an outward normal. */
export function along(curve, spacing, { from = 0, to = 1, offset = 0 } = {}) {
  const len = curve.getLength() * (to - from)
  const count = Math.max(1, Math.floor(len / spacing))
  const out = []
  for (let i = 0; i < count; i++) {
    const u = wrap(from + ((to - from) * (i + 0.5 + offset)) / count)
    const p = curve.getPointAt(u)
    const t = curve.getTangentAt(u)
    // outward: away from the curve's vertical axis, flattened
    const out_ = V(p.x, 0, p.z).normalize()
    if (out_.lengthSq() < 1e-6) out_.set(0, 0, 1)
    out.push({ p, t, n: out_, u, i, count })
  }
  return out
}

// ── Chains and strands ──────────────────────────────────────────────────────────────────
/** A cable chain: oval links, each turned 90° from the last. */
export function chain(kit, material, curve, { link = 0.32, wire = 0.05, opt = {} } = {}) {
  const geo = new THREE.TorusGeometry(link * 0.5, wire, 4, 8)
  const step = link * 0.78
  for (const { p, t, i } of along(curve, step, opt)) {
    const q = quatFromTo(V(1, 0, 0), t)
    const twist = new THREE.Quaternion().setFromAxisAngle(t, i % 2 ? Math.PI / 2 : 0)
    kit.add(material, geo, place(p, twist.multiply(q), V(1.25, 0.8, 1)))
  }
}

/** A flat curb chain: links lie flat against the body, slightly overlapping. */
export function curbChain(kit, material, curve, { link = 0.42, wire = 0.07, opt = {} } = {}) {
  const geo = new THREE.TorusGeometry(link * 0.5, wire, 4, 10)
  const step = link * 0.66
  for (const { p, t, n, i } of along(curve, step, opt)) {
    // ring's flat face points outwards, its long side runs along the chain
    const x = t.clone().normalize()
    const z = n.clone().sub(x.clone().multiplyScalar(n.dot(x))).normalize()
    const y = new THREE.Vector3().crossVectors(z, x)
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z))
    const tilt = new THREE.Quaternion().setFromAxisAngle(x, i % 2 ? 0.28 : -0.28)
    kit.add(material, geo, place(p, tilt.multiply(q), V(1.3, 1, 0.6)))
  }
}

/** Beads strung along a curve. */
export function beads(kit, material, curve, { r = 0.18, gap = 0.02, shape = 'sphere', opt = {} } = {}) {
  const geo =
    shape === 'pote'
      ? new THREE.CapsuleGeometry(r * 0.75, r * 0.9, 3, 8, 1) // short glass tube bead
      : shape === 'disc'
        ? new THREE.CylinderGeometry(r, r, r * 0.7, 12, 1)
        : new THREE.SphereGeometry(r, 10, 8)
  const step = shape === 'pote' ? r * 2.3 + gap : r * 2 + gap
  for (const { p, t } of along(curve, step, opt)) {
    kit.add(material, geo, place(p, quatFromTo(V(0, 1, 0), t)))
  }
}

/** A thin wire / cord following a curve. */
export function wire(kit, material, curve, r = 0.04, segs = 200, closed = false) {
  kit.add(material, new THREE.TubeGeometry(curve, segs, r, 6, closed))
}

/** Several strands side by side, following a base drape, slightly fanned. */
export function strands(base, count, spread, dropStep = 0) {
  const out = []
  for (let k = 0; k < count; k++) {
    const s = count === 1 ? 0 : k / (count - 1) - 0.5
    const pts = []
    const n = 96
    for (let i = 0; i < n; i++) {
      const u = i / n
      const p = base.getPointAt(u)
      const f = Math.pow((1 + Math.cos(u * TAU - Math.PI)) / 2, 1.4)
      const o = V(p.x, 0, p.z).normalize()
      pts.push(p.clone().add(o.multiplyScalar(s * spread * (0.3 + f))).add(V(0, -dropStep * k * f, 0)))
    }
    out.push(new THREE.CatmullRomCurve3(pts, true, 'centripetal'))
  }
  return out
}

// ── Details ─────────────────────────────────────────────────────────────────────────────
/** A round filigree medallion: rim, a ring of open loops, a domed centre. Faces +Z. */
export function medallion(kit, gold, { r = 1, loops = 10, centre = null, dome = true } = {}) {
  const seg = r > 1.2 ? 1 : 0.6
  kit.add(gold, new THREE.TorusGeometry(r, r * 0.08, 5, Math.round(40 * seg)))
  kit.add(gold, new THREE.TorusGeometry(r * 0.55, r * 0.06, 4, Math.round(30 * seg)))
  const loop = new THREE.TorusGeometry(r * 0.2, r * 0.045, 4, 10)
  for (let i = 0; i < loops; i++) {
    const a = (i / loops) * TAU
    const q = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a - Math.PI / 2)
    kit.add(gold, loop, place(V(Math.cos(a) * r * 0.77, Math.sin(a) * r * 0.77, 0), q, V(1, 1.35, 1)))
  }
  // a thin backing so it reads as one piece from behind
  kit.add(gold, new THREE.CylinderGeometry(r * 0.98, r * 0.98, r * 0.04, Math.round(40 * seg)), place(V(0, 0, -r * 0.06), quatFromTo(V(0, 1, 0), V(0, 0, 1))))
  if (dome) {
    kit.add(gold, new THREE.SphereGeometry(r * 0.42, Math.round(20 * seg), 6, 0, TAU, 0, Math.PI / 2), place(V(0, 0, 0), quatFromTo(V(0, 1, 0), V(0, 0, 1)), V(1, 0.55, 1)))
  }
  if (centre) {
    kit.add(centre, new THREE.SphereGeometry(r * 0.2, 12, 10), place(V(0, 0, r * 0.22)))
  }
}

/** A jhumka bell: dome with ribs and a fringe of small beads. Hangs from y=0 downwards. */
export function jhumka(kit, gold, { r = 0.9, h = 1.1, fringe = 18, bead = null } = {}) {
  const prof = []
  for (let i = 0; i <= 14; i++) {
    const t = i / 14
    prof.push(new THREE.Vector2(0.08 + r * Math.sin((t * Math.PI) / 2) ** 1.4, -t * h))
  }
  prof.push(new THREE.Vector2(r * 0.94, -h - 0.04))
  kit.add(gold, new THREE.LatheGeometry(prof, 32))
  // ribs
  const rib = new THREE.TorusGeometry(r * 0.62, 0.035, 5, 28)
  kit.add(gold, rib, place(V(0, -h * 0.5, 0), quatFromTo(V(0, 0, 1), V(0, 1, 0)), V(1, 1, 1)))
  kit.add(gold, new THREE.TorusGeometry(r, 0.05, 5, 32), place(V(0, -h, 0), quatFromTo(V(0, 0, 1), V(0, 1, 0))))
  // fringe of beads
  const b = new THREE.SphereGeometry(0.075, 8, 6)
  const stem = new THREE.CylinderGeometry(0.018, 0.018, 0.28, 4)
  for (let i = 0; i < fringe; i++) {
    const a = (i / fringe) * TAU
    const x = Math.cos(a) * r
    const z = Math.sin(a) * r
    kit.add(gold, stem, place(V(x, -h - 0.16, z)))
    kit.add(bead ?? gold, b, place(V(x, -h - 0.34, z)))
  }
  // cap
  kit.add(gold, new THREE.SphereGeometry(0.16, 10, 8), place(V(0, 0.05, 0)))
}

/** A round stone in a gold collet, facing `dir`. */
export function setStone(kit, gold, stone, pos, dir, r = 0.15) {
  const q = quatFromTo(V(0, 1, 0), dir)
  kit.add(gold, new THREE.CylinderGeometry(r * 1.15, r * 0.8, r * 0.7, 14, 1, true), place(pos, q))
  kit.add(gold, new THREE.TorusGeometry(r * 1.12, r * 0.18, 5, 14), place(pos.clone().add(dir.clone().normalize().multiplyScalar(r * 0.35)), q.clone().multiply(quatFromTo(V(0, 0, 1), V(0, 1, 0)))))
  // brilliant-ish stone: low-poly cone + crown
  const crown = new THREE.CylinderGeometry(r * 0.55, r, r * 0.45, 8, 1)
  const pav = new THREE.ConeGeometry(r, r * 0.8, 8, 1)
  const up = dir.clone().normalize()
  kit.add(stone, crown, place(pos.clone().add(up.clone().multiplyScalar(r * 0.45)), q))
  kit.add(stone, pav, place(pos.clone().add(up.clone().multiplyScalar(-r * 0.15)), q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI))))
}

/** An earring hook (french wire) rising from y=0. */
export function earHook(kit, gold) {
  const c = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0, 0.5, 0.05), V(0.05, 1.1, 0.25), V(0, 1.45, 0.65), V(0, 1.25, 1.0), V(0, 0.75, 1.05)])
  wire(kit, gold, c, 0.045, 40)
  kit.add(gold, new THREE.SphereGeometry(0.1, 8, 6))
}

/** Pairs: copies a kit to the left and right. */
export function pair(single, gap) {
  const k = new Kit()
  k.merge(single, place(V(-gap / 2, 0, 0)))
  k.merge(single, place(V(gap / 2, 0, 0), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI * 0.15)))
  return k
}

/** A teardrop outline (point up), for drops and leaves. */
export function teardropShape(w = 1, h = 1.5) {
  const s = new THREE.Shape()
  s.moveTo(0, h / 2)
  s.bezierCurveTo(w * 0.15, h * 0.3, w * 0.55, h * 0.05, w * 0.5, -h * 0.18)
  s.bezierCurveTo(w * 0.45, -h * 0.45, -w * 0.45, -h * 0.45, -w * 0.5, -h * 0.18)
  s.bezierCurveTo(-w * 0.55, h * 0.05, -w * 0.15, h * 0.3, 0, h / 2)
  return s
}

export function extrude(shape, depth = 0.1, bevel = 0.03, curveSegments = 16) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments })
  g.translate(0, 0, -depth / 2)
  return g
}

/**
 * A strand of glass beads as one light mesh: a tube that swells into a bead every `beadLen`.
 * Used for pote (thousands of tiny beads would make huge files).
 */
export function beadedTube(curve, { r = 0.14, beadLen = 0.3, radial = 6, rings = 4, from = 0, to = 1, closed = false, pinch = 0.32 } = {}) {
  const len = curve.getLength() * (to - from)
  const beadsN = Math.max(2, Math.round(len / beadLen))
  const segs = beadsN * rings
  const frames = curve.computeFrenetFrames(segs, closed)
  const pos = [], uv = [], idx = []
  for (let i = 0; i <= segs; i++) {
    const u = from + ((to - from) * i) / segs
    const p = curve.getPointAt(closed ? ((u % 1) + 1) % 1 : Math.min(1, Math.max(0, u)))
    const N = frames.normals[i], B = frames.binormals[i]
    const phase = (i % rings) / rings
    const rr = r * (1 - pinch * Math.pow(Math.cos(Math.PI * phase), 8))
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * TAU
      const c = Math.cos(a), s_ = Math.sin(a)
      pos.push(p.x + rr * (c * N.x + s_ * B.x), p.y + rr * (c * N.y + s_ * B.y), p.z + rr * (c * N.z + s_ * B.z))
      uv.push(i / segs, j / radial)
    }
  }
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j, b = (i + 1) * (radial + 1) + j
      idx.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** Curves for `count` cords twisted round a centre curve (a rope of pote strands). */
export function twisted(curve, { count = 3, radius = 0.25, turns = 0.6, from = 0, to = 1, n = 400, closed = false } = {}) {
  const frames = curve.computeFrenetFrames(n, closed)
  const len = curve.getLength() * (to - from)
  const out = []
  for (let k = 0; k < count; k++) {
    const pts = []
    for (let i = 0; i <= n; i++) {
      const u = from + ((to - from) * i) / n
      const p = curve.getPointAt(((u % 1) + 1) % 1)
      const phi = (k / count) * TAU + (i / n) * len * turns
      const o = frames.normals[i].clone().multiplyScalar(Math.cos(phi) * radius).add(frames.binormals[i].clone().multiplyScalar(Math.sin(phi) * radius))
      pts.push(p.clone().add(o))
    }
    out.push(new THREE.CatmullRomCurve3(pts, false, 'centripetal'))
  }
  return out
}

/** A thin twisted rope (two wires round each other) following a curve, for twisted bangles. */
export function rope(kit, material, curve, { r = 0.06, gap = 0.05, turns = 3, closed = true } = {}) {
  for (const c of twisted(curve, { count: 2, radius: gap, turns, closed, n: 600 })) {
    kit.add(material, new THREE.TubeGeometry(c, 600, r, 6, closed))
  }
}

// ── Rings, gems and flowers ─────────────────────────────────────────────────────────────
const Q = (axis, angle) => new THREE.Quaternion().setFromAxisAngle(axis, angle)
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1)
export { Q, X, Y, Z }
/** Makes a function that creates a material once and then reuses it (fewer meshes per model). */
export const once = (make) => { let m; return () => (m ??= make()) }

// ── Gems and outlines ───────────────────────────────────────────────────────────────────
/** Points of a flat outline in the XY plane: round, oval, marquise, square, pear. */
export function outline(kind, w, l, n = 48) {
  const pts = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU
    const s = Math.sin(a), c = Math.cos(a)
    let x = (w / 2) * s, y = (l / 2) * c
    if (kind === 'marquise') x = (w / 2) * Math.sign(s) * Math.abs(s) ** 1.45
    if (kind === 'square') {
      x = (w / 2) * Math.sign(s) * Math.abs(s) ** 0.28
      y = (l / 2) * Math.sign(c) * Math.abs(c) ** 0.28
    }
    if (kind === 'pear' && c > 0) x *= 1 - 0.75 * c ** 2
    pts.push(V(x, y, 0))
  }
  return pts
}
export const loop = (pts) => new THREE.CatmullRomCurve3(pts, true, 'centripetal')

/** A faceted gem facing +Z: table, crown and pavilion. kind: round/oval/marquise/square/pear. */
export function gem(k, material, { kind = 'round', w = 0.5, l = 0.5, h = 0.32, at = V() } = {}) {
  const seg = kind === 'square' ? 4 : kind === 'round' ? 12 : 10
  const crown = new THREE.CylinderGeometry(0.62, 1, 0.38, seg, 1)
  const pav = new THREE.ConeGeometry(1, 0.9, seg, 1)
  pav.rotateX(Math.PI)
  pav.translate(0, -0.64, 0)
  const both = [crown, pav]
  for (const geo of both) {
    if (kind === 'square') geo.rotateY(Math.PI / 4)
    geo.scale(w / 2 / (kind === 'square' ? 0.72 : 1), h, l / 2 / (kind === 'square' ? 0.72 : 1))
    if (kind === 'marquise' || kind === 'pear') {
      // pinch the ends into points
      const p = geo.attributes.position
      for (let i = 0; i < p.count; i++) {
        const z = p.getZ(i) / (l / 2)
        const pinch = kind === 'pear' ? (z < 0 ? 1 - 0.7 * z * z : 1) : 1 - 0.75 * z * z
        p.setX(i, p.getX(i) * Math.max(0.05, pinch))
      }
      geo.computeVertexNormals()
    }
    k.add(material, geo, place(at, Q(X, Math.PI / 2)))
  }
}

/** A gold rim along an outline, set with small white stones. */
export function halo(k, gold, stone, pts, { r = 0.055, rim = 0.035, gap = 1.0, z = 0 } = {}) {
  const c = loop(pts.map((p) => p.clone().setZ(z)))
  k.add(gold, new THREE.TubeGeometry(c, 96, rim, 5, true))
  const len = c.getLength()
  const n = Math.max(6, Math.floor(len / (r * 2 * gap + 0.02)))
  const geo = new THREE.SphereGeometry(r, 8, 5, 0, TAU, 0, Math.PI / 2)
  for (let i = 0; i < n; i++) {
    const p = c.getPointAt(i / n)
    k.add(stone, geo, place(p.clone().add(V(0, 0, rim * 0.6)), Q(X, Math.PI / 2), V(1, 0.75, 1)))
  }
}

/** A gold plate under a set of stones (gallery), for heads that need a solid back. */
export function plate(k, gold, pts, depth = 0.08, z = -0.12) {
  const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(p.x, p.y)))
  k.add(gold, extrude(s, depth, 0.02, 24), place(V(0, 0, z)))
}

/** A row of small white stones in a gold channel along a curve. */
export function stoneLine(k, gold, stone, curve, r = 0.05) {
  k.add(gold, new THREE.TubeGeometry(curve, 48, r * 1.15, 6, false), place(V(), undefined, V(1, 1, 1)))
  const len = curve.getLength()
  const n = Math.max(3, Math.floor(len / (r * 2.1)))
  const geo = new THREE.SphereGeometry(r * 0.95, 8, 5, 0, TAU, 0, Math.PI / 2)
  for (let i = 0; i < n; i++) {
    const p = curve.getPointAt((i + 0.5) / n)
    k.add(stone, geo, place(p.clone().add(V(0, 0, r * 0.75)), Q(X, Math.PI / 2), V(1, 0.7, 1)))
  }
}

// ── Leaves, petals, flowers, roses ──────────────────────────────────────────────────────
export function leafGeo(w = 0.35, l = 0.8, d = 0.05) {
  return extrude(teardropShape(w, l), d, 0.025, 12)
}
/** A leaf with a centre vein; point along +Y, face +Z. */
export function leaf(k, gold, at, rot = 0, s = 1, tilt = 0.25) {
  const q = Q(Z, rot).multiply(Q(X, -tilt))
  k.add(gold, leafGeo(0.36 * s, 0.82 * s), place(at, q))
  const vein = new THREE.CatmullRomCurve3([V(0, 0.36 * s, 0.05), V(0.02 * s, 0, 0.07), V(0, -0.34 * s, 0.05)])
  k.add(gold, new THREE.TubeGeometry(vein, 10, 0.018 * s, 4), place(at, q))
}
/** A flat flower: petals round a domed centre (or a stone). */
export function flower(k, gold, at, { petals = 5, r = 0.32, centre = null, cupped = 0.35 } = {}) {
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * TAU
    const q = Q(Z, a - Math.PI / 2).multiply(Q(X, -cupped))
    const p = at.clone().add(V(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, 0))
    k.add(gold, extrude(teardropShape(r * 0.95, r * 1.25), 0.05, 0.025, 10), place(p, q.multiply(Q(Z, Math.PI / 2 + Math.PI / 2))))
  }
  if (centre) gem(k, centre, { w: r * 0.6, l: r * 0.6, h: r * 0.35, at: at.clone().add(V(0, 0, 0.06)) })
  else k.add(gold, new THREE.SphereGeometry(r * 0.28, 10, 8), place(at.clone().add(V(0, 0, 0.05))))
}
/** A sculpted rose: a bud wrapped by two rings of cupped petals, opening outward. Faces +Z. */
export function rose(k, gold, at, r = 0.4) {
  const petal = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI, 0, Math.PI / 2)
  const rings = [[3, 0.22, 0.95, 0.55], [5, 0.5, 0.75, 0.42], [6, 0.82, 0.55, 0.3]]
  rings.forEach(([n, rr, hh, w], ri) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + ri * 0.6
      const out = V(Math.cos(a), Math.sin(a), 0)
      // each petal: a shell standing round the centre, leaning out more on the outer rings
      const q = frame(Z, out).multiply(Q(X, 0.25 + ri * 0.35))
      k.add(gold, petal, place(at.clone().add(out.clone().multiplyScalar(r * rr * 0.55)), q.multiply(Q(Y, Math.PI)), V(r * w, r * hh * 0.7, r * w * 0.45)))
    }
  })
  k.add(gold, new THREE.SphereGeometry(r * 0.22, 12, 8), place(at.clone().add(V(0, 0, r * 0.32)), undefined, V(1, 1, 1.25)))
}

// ── Ring bands ──────────────────────────────────────────────────────────────────────────
/** A tube round a circle whose thickness varies with the angle (thicker at the top). */
export function varBand(R, rFn, { sz = 1.6, segs = 120, radial = 12 } = {}) {
  const pos = [], idx = [], uv = []
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * TAU
    const c = V(Math.cos(a) * R, Math.sin(a) * R, 0)
    const out = V(Math.cos(a), Math.sin(a), 0)
    const r = rFn(a)
    for (let j = 0; j <= radial; j++) {
      const b = (j / radial) * TAU
      const p = c.clone().add(out.clone().multiplyScalar(Math.cos(b) * r)).add(V(0, 0, Math.sin(b) * r * sz))
      pos.push(p.x, p.y, p.z)
      uv.push(i / segs, j / radial)
    }
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < radial; j++) {
    const a = i * (radial + 1) + j, b = (i + 1) * (radial + 1) + j
    idx.push(a, b, a + 1, b, b + 1, a + 1)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}
const topAngle = (a) => Math.max(0, Math.cos(a - Math.PI / 2)) // 1 at the top of the ring, 0 below the sides

/**
 * The band of a ring, in the XY plane (finger along Z), top at +Y.
 * style: 'plain' | 'taper' | 'split' | 'twist' | 'wide' | 'flat'
 */
export function band(k, gold, { R = 0.88, r = 0.085, style = 'taper', sz = 1.7 } = {}) {
  if (style === 'plain') k.add(gold, varBand(R, () => r, { sz }))
  if (style === 'taper') k.add(gold, varBand(R, (a) => r * (0.8 + 0.5 * topAngle(a) ** 3), { sz }))
  if (style === 'flat') k.add(gold, varBand(R, () => r, { sz: 2.6 }))
  if (style === 'wide') {
    // a comfort-fit wedding band: rounded outside, 6 mm wide
    const prof = []
    const w = 0.6, t = 0.14
    for (let i = 0; i <= 16; i++) {
      const u = i / 16
      const zz = (u - 0.5) * w
      prof.push(new THREE.Vector2(R + t * 0.25 + t * 0.75 * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)), zz))
    }
    for (let i = 16; i >= 0; i--) prof.push(new THREE.Vector2(R - 0.01, (i / 16 - 0.5) * w * 0.96))
    k.add(gold, new THREE.LatheGeometry(prof, 120), place(V(), Q(X, Math.PI / 2)))
  }
  if (style === 'split') {
    // two wires that part either side of the head
    for (const s of [-1, 1]) {
      const pts = []
      for (let i = 0; i <= 96; i++) {
        const a = (i / 96) * TAU
        const spread = topAngle(a) ** 2
        pts.push(V(Math.cos(a) * R, Math.sin(a) * R, s * (0.035 + 0.17 * spread)))
      }
      k.add(gold, new THREE.TubeGeometry(loop(pts), 120, r * 0.62, 8, true))
    }
  }
  if (style === 'twist') {
    const c = loop(new THREE.EllipseCurve(0, 0, R, R).getPoints(160).slice(0, -1).map((p) => V(p.x, p.y, 0)))
    rope(k, gold, c, { r: r * 0.62, gap: r * 0.55, turns: 3.2 })
  }
}

/** Places a ring head drawn in the XY plane (facing +Z, +Y along the finger) on top of the band. */
export const onTop = (R, lift = 0.1) => place(V(0, R + lift, 0), Q(X, -Math.PI / 2))

/** Assembles a ring: band + head kit. `head(kit, gold)` draws the head in the XY plane. */
export function ring(slug, gold, { bandOpts = {}, head, lift = 0.1, R = 0.88 } = {}) {
  const k = new Kit()
  band(k, gold, { R, ...bandOpts })
  if (head) {
    const h = new Kit()
    head(h, gold)
    k.merge(h, onTop(R, lift))
  }
  return k.build(slug)
}

