---
name: photo-to-3d-model
description: Turn photos of objects into real 3D models by writing three.js code, with no paid image-to-3D service. Works for products, furniture, household items, packaging, jewellery and other mostly man-made objects. Exports a .glb per object, preview renders to check against the photo, and a clean product image. Use when someone wants a 3D model, a 360° view or renders made from photos.
---

# Photos → coded 3D models

You rebuild each object as **three.js code**: simple parametric parts (turned shapes, rounded
boxes, extruded outlines, tubes, repeated details, soft blobs) assembled to match the photo. Then
you export it as a `.glb` that websites, `<model-viewer>`, three.js, Blender, Unity, AR viewers and
3D printing tools can open.

The result is a clean, lightweight **3D impression** of the object, not a photogrammetry scan. Say
that once, plainly, at the start.

**Good fits:** products and packaging (bottles, jars, boxes, cans, cosmetics), kitchenware, furniture,
lamps, tools, electronics casings, toys with simple forms, signage, trophies, jewellery, and
architectural details.
**Poor fits** (say so and offer the closest simple version): realistic people, faces, animals,
detailed clothing on a body, food with complex surfaces, plants and landscapes.

## What's in this skill

| File | What it is |
|---|---|
| `scripts/lib.js` | Building blocks, in centimetres. **General:** materials (`paint`, `plastic`, `rubber`, `metal`, `ceramic`, `glass`, `wood`, `fabric`, `leather`, `printed`), `Kit` (merges geometry per material so files stay small), `place`/`frame`/`quatFromTo`, `lathe` + `smoothProfile` (turned shapes), `roundedBox`, `slab` + `roundedRect` (extruded outlines), `sweep` (tubes along points), `rod` (cylinder between two points), `ringOf`/`rowOf` (repeats), `blob` (soft organic shapes), `canvasTexture` + `woodGrain` (labels, prints, patterns). **Jewellery:** gold/silver/gems/pearl/enamel materials, chains, beads, necklace drapes, filigree medallions, faceted `gem`s, `halo`s, `stoneLine`s, leaves, flowers, roses, ring bands and `ring()`. |
| `scripts/build.mjs` | Builds every model in a models file: `.glb`, four preview angles, and a 4:5 poster. |
| `scripts/render.js` | The browser side of the build (studio light, cameras, glTF export). Normally left alone. |
| `examples/everyday.example.js` | A mug (hollow lathe + swept handle), a wooden chair (boxes, rods, wood-grain texture), a glass bottle with a printed label, a desk lamp, a cushion (a sphere reshaped vertex by vertex). |
| `examples/jewellery.example.js` | A marquise halo ring, a rose ring, a tilhari, a layered necklace. |
| `assets/viewer.html` | A standalone viewer for a finished `.glb`: drag to turn, pinch or scroll to zoom. |

## Setup (once per project)

In the folder where you'll work:

```bash
npm i three
npm i -D playwright && npx playwright install chromium
```

If Chromium can't be downloaded but Chrome is installed, set `CHROME_PATH=/path/to/chrome`. If
Playwright is installed elsewhere, set `PLAYWRIGHT_PATH=/path/to/playwright/index.mjs`. With no
way to install either, say so plainly, and still write the models file so the user can build it
later.

## Workflow

### 1. Study the photos
- Look at every photo closely. When one photo holds several objects (a shelf, a tray, a set),
  **crop and zoom** each one (e.g. with PIL) and count them carefully.
- For each object, write down its slug, a plain name, and:
  - its **real size** (ask if you can't judge it, or estimate from familiar objects in the photo);
  - its main **parts** and how each is best built (turned? boxy? flat cut-out? tube? soft?);
  - **materials and colours**;
  - **details** that make it recognisable.
- Note what the photo can't show (the back, the underside). Model a plain, believable version, and
  say so at the end.
- Don't recreate real brand logos, trademarks or artwork unless the user says they own them. Use a
  generic label or a plain area instead.

### 2. Write the models file
Create `models.js` in the work folder, importing from `./lib.js` (copy `scripts/lib.js` there, or
leave it out and the build uses the skill's copy). Export:

```js
export const MODELS = { 'coffee-mug': coffeeMug, ... } // slug → () => THREE.Group
export const ANGLES = { 'wooden-chair': [0.75, 0.22] }  // optional poster angle [azimuth, elevation]
```

How to build well:
- **Work in centimetres at real size, with Y up and the object resting on y = 0 or centred.** The exporter centres it and converts to metres.
- **Break the object into parts and pick the right tool for each:**
  - **Turned shapes** (bottles, cups, vases, knobs, lamp bases, wheels): use `lathe(smoothProfile([[r, y], ...]))`. Points must go bottom to top to face outward. For a hollow vessel, continue the profile back down the inside (see the mug).
  - **Boxy shapes** (furniture, devices, packaging): use `roundedBox(w, h, d, radius)`. Real objects almost never have sharp edges.
  - **Flat cut-outs** (chair backs, signs, phone outlines, brackets): use `slab(outline, depth, bevel, holes)`, with `roundedRect` for rounded rectangles.
  - **Tubes and frames** (handles, cables, pipes, straps): use `sweep(points, radius)`. Legs and rods use `rod(a, b, r)`.
  - **Repeats** (buttons, slats, spokes, bolts, knurling): use `rowOf` and `ringOf`.
  - **Soft forms** (cushions, fruit, pebbles, simple toy bodies): use `blob`, or reshape a sphere's vertices yourself (see the cushion).
  - **Printed surfaces** (labels, screens, patterns, wood grain): use `canvasTexture(draw)` with `mat.printed(texture)` or `mat.wood(..., map)`.
- **Reuse materials:** create each one once (`const steel = once(() => mat.metal('#d0d3d6'))`). Every new material instance becomes another mesh.
- **Keep files small:** under about 2 MB per object, ideally under 0.5 MB. Use low segment counts on small repeated parts. For textured surfaces, push the vertices of one grid instead of adding thousands of small parts.
- **Colours:** photos are darkened by room light, so pick slightly brighter base colours. For metals, let the material's shine do the work.

### 3. Build and compare with the photo
```bash
node path/to/skill/scripts/build.mjs models.js out              # every model
node path/to/skill/scripts/build.mjs models.js out coffee-mug   # just one
```
Each line prints the file size, triangle count and size in cm, and warns when a file is over 2 MB.

**Always look at the previews** (`out/previews/<slug>-0.png` front, `-1` three-quarter, `-2` back,
`-3` top). Put them next to the photo crop in a contact sheet, and fix:
- proportions;
- missing or extra parts;
- parts floating apart or buried inside each other;
- surfaces that show the wrong side (a lathe profile in the wrong order, or a thin shell that needs `side: THREE.DoubleSide`);
- jagged shapes, which you should rebuild from simpler ones.

Rebuild until each object reads as itself at a glance.

### 4. Check the posters
`out/posters/<slug>.webp` is a 720×900 transparent render for product cards or thumbnails. The
default is a three-quarter view from slightly above. Rings get a higher angle and necklaces face
the front. Override any of them in `ANGLES`.

### 5. Deliver
- Give the user `models/*.glb`, plus the posters if they're useful, and the models file so the
  objects can be changed later.
- For a quick look: put `assets/viewer.html` next to the `models` folder and open
  `viewer.html?src=models/<slug>.glb`, or drop a `.glb` onto the page. It loads three.js from a CDN.
- On a website, the viewer should:
  - scale the model to a fixed size;
  - let people **turn and zoom**;
  - stop the camera before it goes inside the object, and just short of straight up or down;
  - not re-fit the view on resize;
  - turn slowly by itself until touched.

  `assets/viewer.html` does all of this.
- Summarise briefly: what was built, sizes, and anything guessed because the photo didn't show it.

## Tips from real use
- Proportions matter more than detail. Get the silhouette right first, then add details.
- Big flat areas look fake. Add a small bevel or rounding (`roundedBox` radius, `slab` bevel).
- Glass needs something behind it. In a dark viewer, give glass a slight tint (`mat.glass(hex, 0.2)`) so it stays visible.
- If one builder throws, only that model fails, and the build prints which one. Fix it and rebuild just that slug.
