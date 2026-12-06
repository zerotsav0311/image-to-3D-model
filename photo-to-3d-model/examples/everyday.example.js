// Everyday objects, to copy from. Each builder returns a THREE.Group in centimetres, at real size.
// Build them with:  node ../scripts/build.mjs everyday.example.js out
// Real projects: one builder per object, named by slug, drawn from the photo.

import * as THREE from 'three'
import {
  Kit, mat, V, TAU, place, once, Q, X, Y, Z,
  lathe, smoothProfile, roundedBox, slab, roundedRect, sweep, rod, ringOf, rowOf, blob, canvasTexture, woodGrain,
} from './lib.js'

// ── A coffee mug: a turned body with a hollow inside, and a swept handle ────────────────
function coffeeMug() {
  const k = new Kit()
  const glaze = mat.ceramic('#2f5d7c')
  const inside = mat.ceramic('#f4f1ea')
  // outside wall, from the foot up to the rim (radius, height in cm)
  const outer = smoothProfile([[3.6, 0], [4.0, 0.3], [4.1, 4], [4.2, 9.2], [4.15, 9.6]], 40)
  // inside wall, from the rim back down to the floor: one profile makes a hollow, open mug
  const inner = smoothProfile([[3.85, 9.6], [3.8, 5], [3.6, 0.9], [0, 0.8]], 30)
  k.add(glaze, lathe(outer, 64))
  k.add(inside, lathe(inner, 64))
  k.add(glaze, new THREE.TorusGeometry(4.0, 0.16, 8, 64), place(V(0, 9.6, 0), Q(X, Math.PI / 2))) // rounded rim
  k.add(glaze, new THREE.CircleGeometry(3.6, 48), place(V(0, 0.01, 0), Q(X, Math.PI / 2))) // base
  // handle: a tube from the upper wall out and back to the lower wall
  k.add(glaze, sweep([[3.9, 8, 0], [6.3, 7.8, 0], [7, 5.2, 0], [6, 2.8, 0], [3.9, 2.6, 0]], 0.5, { segments: 48 }), place(V(), undefined, V(1, 1, 1.5)))
  return k.build('coffee-mug')
}

// ── A wooden chair: rounded boxes for the seat and back, rods for legs and rails ────────
function woodenChair() {
  const k = new Kit()
  const wood = mat.wood('#a0703f', 0.55, canvasTexture(woodGrain('#b07a45', '#7d5129'), 512, 512))
  const seatH = 45, w = 42, d = 40
  k.add(wood, roundedBox(w, 3, d, 1.2), place(V(0, seatH, 0)))
  // legs: back legs continue up to hold the backrest, slightly raked
  for (const sx of [-1, 1]) {
    k.add(wood, rod([sx * (w / 2 - 3), 0, d / 2 - 3], [sx * (w / 2 - 3), seatH, d / 2 - 3], 1.6, 16, 1.9)) // front
    k.add(wood, rod([sx * (w / 2 - 3), 0, -d / 2 + 2], [sx * (w / 2 - 3), 92, -d / 2 - 2], 1.8)) // back
    k.add(wood, rod([sx * (w / 2 - 3), 14, d / 2 - 3], [sx * (w / 2 - 3), 14, -d / 2 + 2], 0.9)) // side rail
  }
  k.add(wood, rod([-(w / 2 - 3), 14, d / 2 - 3], [w / 2 - 3, 14, d / 2 - 3], 0.9)) // front rail
  // backrest: a curved top rail and three slats
  k.add(wood, roundedBox(w - 2, 9, 2.2, 0.9), place(V(0, 85, -d / 2 - 1.6), Q(X, -0.08)))
  rowOf(k, wood, roundedBox(4, 30, 1.5, 0.6), 3, [-10, 66, -d / 2 - 0.4], [10, 66, -d / 2 - 0.4])
  return k.build('wooden-chair')
}

// ── A glass bottle with a printed label and a metal cap ─────────────────────────────────
function labelledBottle() {
  const k = new Kit()
  const glass = mat.glass('#9fd3b0', 0.25)
  const cap = mat.metal('#c7a24a', 0.3)
  const body = smoothProfile([[0, 0], [3.3, 0.1], [3.5, 1], [3.5, 14], [3.2, 16.5], [1.6, 19.5], [1.35, 22], [1.4, 23]], 60)
  k.add(glass, lathe(body, 64))
  k.add(cap, new THREE.CylinderGeometry(1.5, 1.5, 1.2, 32), place(V(0, 23.4, 0)))
  ringOf(k, cap, new THREE.BoxGeometry(0.12, 1.0, 0.12), 36, 1.52, { y: 23.4 }) // knurled edge
  // a generic paper label (not a real brand), wrapped round the body
  const label = canvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#f3ead8'; ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#2d4a3a'; ctx.fillRect(0, h * 0.12, w, h * 0.06); ctx.fillRect(0, h * 0.82, w, h * 0.06)
    ctx.fillStyle = '#2d4a3a'; ctx.font = `bold ${h * 0.22}px Georgia`; ctx.textAlign = 'center'
    ctx.fillText('HERB TONIC', w / 4, h * 0.56); ctx.fillText('HERB TONIC', (w * 3) / 4, h * 0.56)
  }, 1024, 256)
  k.add(mat.printed(label, 0.6), new THREE.CylinderGeometry(3.53, 3.53, 6, 64, 1, true), place(V(0, 8, 0)))
  return k.build('labelled-bottle')
}

// ── A desk lamp: weighted base, two arms, a cone shade ──────────────────────────────────
function deskLamp() {
  const k = new Kit()
  const paint = mat.paint('#e2b33c', 0.35)
  const steel = mat.metal('#d0d3d6', 0.25)
  k.add(paint, lathe(smoothProfile([[0, 0], [7.5, 0], [7.8, 0.8], [6.5, 2.2], [1.2, 2.6], [0, 2.6]], 30), 64))
  const elbow = V(4, 22, 0), head = V(16, 34, 0)
  k.add(steel, rod([0, 2.5, 0], elbow.toArray(), 0.55))
  k.add(steel, rod(elbow.toArray(), head.toArray(), 0.55))
  for (const p of [V(0, 2.8, 0), elbow, head]) k.add(paint, new THREE.SphereGeometry(1.1, 16, 12), place(p))
  // shade: an open cone pointing down and forward, with a bulb inside
  const shade = lathe([[6.1, -7.3], [6, -7], [1.4, -0.5], [1.2, 0]], 48) // bottom to top, so it faces outward
  k.add(paint, shade, place(head, Q(Z, 0.6))) // tipped forward
  k.add(mat.paint('#fff6d8', 0.2), new THREE.SphereGeometry(1.6, 20, 14), place(head.clone().add(V(2.3, -3.3, 0)))) // bulb, inside the shade
  return k.build('desk-lamp')
}

// ── A cushion: a sphere reshaped into a square, puffed in the middle, thin at the seams ──
function cushion() {
  const k = new Kit()
  const fabric = mat.fabric('#b5523b')
  const g = blob(1, 1, 1, () => 1, 48)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    // round footprint → square: stretch towards the corners
    const r = Math.hypot(x, z)
    if (r > 1e-6) {
      const sq = Math.pow(Math.abs(x) ** 6 + Math.abs(z) ** 6, 1 / 6) / r
      x /= sq; z /= sq
    }
    const edge = Math.max(Math.abs(x), Math.abs(z)) // 0 centre .. 1 seam
    const corner = Math.min(Math.abs(x), Math.abs(z)) // pinched corners
    p.setXYZ(i, x * (22 - 1.5 * corner), y * 7.5 * Math.max(0.1, Math.sqrt(Math.max(0, 1 - edge ** 8))), z * (22 - 1.5 * corner))
  }
  g.computeVertexNormals()
  k.add(fabric, g)
  k.add(mat.fabric('#7e3524'), new THREE.SphereGeometry(0.9, 12, 8), place(V(0, 7.0, 0)), undefined) // centre button
  return k.build('cushion')
}

export const MODELS = {
  'coffee-mug': coffeeMug,
  'wooden-chair': woodenChair,
  'labelled-bottle': labelledBottle,
  'desk-lamp': deskLamp,
  cushion,
}

// Optional: poster camera per model, [azimuth, elevation] in radians
export const ANGLES = {
  'wooden-chair': [0.75, 0.22],
  cushion: [0.6, 0.45],
}
