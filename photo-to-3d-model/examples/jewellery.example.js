// Jewellery examples, to copy from. Each builder returns a THREE.Group in centimetres.
// Build them with:  node ../scripts/build.mjs jewellery.example.js out
// Real projects: one builder per piece, named by slug, drawn from the shop's photo.

import * as THREE from 'three'
import {
  Kit, mat, V, TAU, place, quatFromTo, frame, drapeCurve, curveSlice, along, chain, wire, medallion,
  teardropShape, extrude, rope, Q, X, Y, Z, once, outline, gem, halo, plate, stoneLine, leaf, flower, rose, ring,
} from './lib.js'

const facing = (p) => quatFromTo(Z, V(p.x, 0, p.z).normalize())
const gold = once(() => mat.gold('#f3cc6e', 0.15)) // pale, bright 22K
const ruby = once(() => mat.gem('#b0122a'))
const white = once(() => mat.stone('#ffffff'))

// ── A ring: red marquise stone with a halo of white stones, on a tapered band ──────────
// Ring heads are drawn flat in the XY plane (facing +Z, +Y along the finger); ring() puts them on top.
function redMarquiseRing() {
  return ring('red-marquise-ring', gold(), {
    bandOpts: { style: 'taper', r: 0.085 },
    lift: 0.12,
    head: (h, g) => {
      gem(h, ruby(), { kind: 'marquise', w: 0.48, l: 1.05, h: 0.2, at: V(0, 0, 0.08) })
      halo(h, g, white(), outline('marquise', 0.78, 1.38, 64), { r: 0.052 })
      plate(h, g, outline('marquise', 0.8, 1.4), 0.06, -0.07)
    },
  })
}

// ── A ring: sculpted rose with two leaves ───────────────────────────────────────────────
function goldRoseRing() {
  return ring('gold-rose-ring', gold(), {
    head: (h, g) => {
      rose(h, g, V(0, 0.1, 0), 0.38)
      leaf(h, g, V(-0.36, -0.22, 0), 2.1, 0.75)
      leaf(h, g, V(0.34, -0.3, 0), -2.3, 0.7)
    },
  })
}

// ── Tilharis ────────────────────────────────────────────────────────────────────────────
/**
 * A gold tilhari (the barrel of a tilhari necklace), standing upright.
 * Tiers of spiked lotus beads alternate with embossed discs; the ends are domes or flared caps.
 */
function tilhari(slug, { tiers = 5, r = 0.62, tierH = 0.9, spikes = 8, ends = 'flare', slim = 1, bands = true } = {}) {
  const k = new Kit()
  const gold = mat.gold('#f2bd52', 0.17)
  const matte = mat.goldMatte('#f2bd52')
  const total = tiers * tierH
  const y0 = -total / 2
  // the core tube
  k.add(matte, new THREE.CylinderGeometry(r * 0.42, r * 0.42, total, 16), place(V()))
  const spike = new THREE.ConeGeometry(r * 0.16, r * 0.42, 6)
  for (let i = 0; i < tiers; i++) {
    const yc = y0 + (i + 0.5) * tierH
    // the lotus bead: a double cone with petals pressed into it
    const prof = []
    for (let j = 0; j <= 16; j++) {
      const t = j / 16
      const rr = r * slim * (0.45 + 0.55 * Math.sin(t * Math.PI) ** 0.7) * (1 + 0.04 * Math.cos(t * Math.PI * 8))
      prof.push(new THREE.Vector2(rr, yc - tierH * 0.42 + t * tierH * 0.84))
    }
    k.add(gold, new THREE.LatheGeometry(prof, 32))
    // spikes round the widest point, pointing out (alternate tiers turned half a step)
    for (let s = 0; s < spikes; s++) {
      const a = ((s + (i % 2) * 0.5) / spikes) * TAU
      const out = V(Math.cos(a), 0, Math.sin(a))
      k.add(gold, spike, place(out.clone().multiplyScalar(r * slim * 1.08).add(V(0, yc, 0)), quatFromTo(Y, out)))
      // embossed petal on the bead face between spikes
      const b = a + Math.PI / spikes
      const pOut = V(Math.cos(b), 0, Math.sin(b))
      k.add(gold, new THREE.SphereGeometry(r * 0.12, 8, 6), place(pOut.clone().multiplyScalar(r * slim * 0.9).add(V(0, yc + tierH * 0.18, 0)), quatFromTo(Y, pOut), V(1, 0.5, 1)))
      k.add(gold, new THREE.SphereGeometry(r * 0.12, 8, 6), place(pOut.clone().multiplyScalar(r * slim * 0.9).add(V(0, yc - tierH * 0.18, 0)), quatFromTo(Y, pOut), V(1, 0.5, 1)))
    }
    // a beaded band between tiers
    if (bands && i < tiers - 1) {
      const yb = y0 + (i + 1) * tierH
      k.add(gold, new THREE.TorusGeometry(r * 0.56, r * 0.07, 6, 28), place(V(0, yb, 0), Q(X, Math.PI / 2)))
    }
  }
  // ends
  for (const s of [-1, 1]) {
    const ye = s * total / 2
    if (ends === 'flare') {
      // a fluted cap that flares out like a bell
      const prof = []
      for (let j = 0; j <= 12; j++) {
        const t = j / 12
        prof.push(new THREE.Vector2(r * (0.5 + 0.75 * t ** 1.6), ye + s * (0.05 + 0.45 * (1 - t))))
      }
      const lathe = new THREE.LatheGeometry(prof, 36)
      k.add(gold, lathe)
      for (let f = 0; f < 18; f++) {
        const a = (f / 18) * TAU
        const out = V(Math.cos(a), 0, Math.sin(a))
        const c = new THREE.CatmullRomCurve3([out.clone().multiplyScalar(r * 0.55).add(V(0, ye + s * 0.45, 0)), out.clone().multiplyScalar(r * 1.25).add(V(0, ye + s * 0.06, 0))])
        k.add(gold, new THREE.TubeGeometry(c, 4, r * 0.035, 4))
      }
      k.add(gold, new THREE.TorusGeometry(r * 1.25, r * 0.06, 6, 36), place(V(0, ye + s * 0.05, 0), Q(X, Math.PI / 2)))
    } else if (ends === 'dome') {
      // a filigree ball
      const ball = new THREE.SphereGeometry(r * 1.0, 28, 16, 0, TAU, s > 0 ? 0 : Math.PI / 2, Math.PI / 2)
      k.add(gold, ball, place(V(0, ye, 0)))
      k.add(gold, new THREE.TorusGeometry(r * 1.0, r * 0.08, 6, 36), place(V(0, ye, 0), Q(X, Math.PI / 2)))
      for (let f = 0; f < 10; f++) {
        const a = (f / 10) * TAU
        const out = V(Math.cos(a), 0, Math.sin(a))
        const p = out.clone().multiplyScalar(r * 0.78).add(V(0, ye + s * r * 0.55, 0))
        k.add(gold, new THREE.TorusGeometry(r * 0.15, r * 0.03, 4, 10), place(p, quatFromTo(Z, p.clone().sub(V(0, ye, 0)).normalize())))
      }
      k.add(gold, new THREE.CylinderGeometry(r * 0.3, r * 0.3, r * 0.15, 14), place(V(0, ye + s * r * 0.98, 0)))
    } else {
      // a plain collar
      k.add(gold, new THREE.CylinderGeometry(r * 0.75, r * 0.75, 0.18, 28), place(V(0, ye + s * 0.09, 0)))
      k.add(gold, new THREE.TorusGeometry(r * 0.75, r * 0.06, 6, 28), place(V(0, ye + s * 0.18, 0), Q(X, Math.PI / 2)))
    }
  }
  return k.build(slug)
}

// ── Gold necklace with red stones ───────────────────────────────────────────────────────
function goldRedStoneNecklace() {
  const k = new Kit()
  const gold = mat.gold('#f2bd52', 0.17)
  const ruby = mat.gem('#b0122a')
  const base = drapeCurve({ neck: 5.8, front: 6.6, drop: 5.2, depth: 7.0, sharp: 1.5 })
  const front = curveSlice(base, 0.16, 0.84)
  // top rows: two lines of gold beads
  const bead = new THREE.SphereGeometry(0.2, 8, 6)
  for (const off of [0, 0.42]) {
    const c = curveSlice(drapeCurve({ neck: 5.8 + off * 0.3, front: 6.6 + off * 0.5, drop: 5.2 + off, depth: 7.0 + off * 0.4, sharp: 1.5 }), 0.17, 0.83)
    for (const { p } of along(c, 0.4)) k.add(gold, bead, place(p))
  }
  // a row of red rectangular stones in gold frames with granules
  const row = curveSlice(drapeCurve({ neck: 6.2, front: 7.4, drop: 6.4, depth: 7.6, sharp: 1.5 }), 0.22, 0.78)
  const frameGeo = new THREE.BoxGeometry(0.62, 0.78, 0.14)
  for (const { p } of along(row, 0.82)) {
    const q = facing(p)
    k.add(gold, frameGeo, place(p, q))
    const f = new Kit()
    gem(f, ruby, { kind: 'square', w: 0.44, l: 0.58, h: 0.12, at: V(0, 0, 0.1) })
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + Math.PI / 8
      f.add(gold, new THREE.SphereGeometry(0.04, 5, 3), place(V(Math.sign(Math.cos(a)) * Math.min(1, Math.abs(Math.cos(a)) * 1.6) * 0.3, Math.sign(Math.sin(a)) * Math.min(1, Math.abs(Math.sin(a)) * 1.6) * 0.38, 0.08)))
    }
    k.merge(f, place(p, q))
  }
  // lower rows: hanging oval gold beads and crescent loops, longest at the centre
  const drop = new THREE.SphereGeometry(0.17, 8, 5)
  const crescent = new THREE.TorusGeometry(0.22, 0.06, 4, 10, Math.PI)
  for (const [lvl, spacing] of [[0, 0.5], [1, 0.55], [2, 0.6]]) {
    const c = curveSlice(drapeCurve({ neck: 6.4 + lvl * 0.3, front: 7.9 + lvl * 0.45, drop: 7.4 + lvl * 0.9, depth: 7.9 + lvl * 0.35, sharp: 1.5 }), 0.2 + lvl * 0.02, 0.8 - lvl * 0.02)
    for (const { p } of along(c, spacing)) {
      const q = facing(p)
      k.add(gold, drop, place(p, q, V(0.8, 1.25, 0.7)))
      k.add(gold, crescent, place(p.clone().add(V(0, -0.38, 0)), q.clone().multiply(Q(Z, Math.PI))))
      k.add(gold, new THREE.CylinderGeometry(0.02, 0.02, 0.5, 4), place(p.clone().add(V(0, 0.38, -0.02))))
    }
  }
  // the round centre medallion with a red stone and a fringe of drops
  const mid = base.getPointAt(0.5)
  const mk = new Kit()
  medallion(mk, gold, { r: 1.25, loops: 16 })
  for (let ring_ = 0; ring_ < 2; ring_++) {
    const rr = 0.62 + ring_ * 0.32
    const cnt = 14 + ring_ * 6
    for (let i = 0; i < cnt; i++) {
      const a = (i / cnt) * TAU
      mk.add(gold, new THREE.SphereGeometry(0.075, 6, 4), place(V(Math.cos(a) * rr, Math.sin(a) * rr, 0.08)))
    }
  }
  gem(mk, ruby, { w: 0.42, l: 0.42, h: 0.2, at: V(0, 0, 0.32) })
  const dropShape = teardropShape(0.24, 0.44)
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + ((i - 4) / 8) * 1.9
    const p = V(Math.cos(a) * 1.45, Math.sin(a) * 1.45, 0)
    mk.add(gold, new THREE.CylinderGeometry(0.02, 0.02, 0.3, 4), place(p.clone().add(V(0, -0.1, 0))))
    mk.add(gold, extrude(dropShape, 0.08, 0.03), place(p.clone().add(V(0, -0.45, 0)), Q(Z, Math.PI)))
  }
  k.merge(mk, place(mid.clone().add(V(0, -3.2, 0.9)), facing(mid)))
  // chain round the back
  chain(k, gold, base, { link: 0.34, wire: 0.055, opt: { from: 0.84, to: 1.16 } })
  return k.build('gold-necklace-with-red-stones')
}


export const MODELS = {
  'red-marquise-ring': redMarquiseRing,
  'gold-rose-ring': goldRoseRing,
  'gold-tilhari': () => tilhari('gold-tilhari', { tiers: 6, r: 0.7, tierH: 0.85, spikes: 8, ends: 'flare' }),
  'gold-necklace-with-red-stones': goldRedStoneNecklace,
}

// Optional: poster camera per piece, [azimuth, elevation] in radians
export const ANGLES = {
  'gold-tilhari': [0.4, 0.12],
}
