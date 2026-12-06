# Image to 3D model: a Claude skill

Turn photos of objects into real 3D models (`.glb`) **by having Claude write three.js code**,
with no paid image-to-3D AI service.

Give Claude a photo of a mug, a chair, a bottle, a lamp or a tray of rings. It studies the photo,
rebuilds each object from simple parts in code, checks its renders against your photo, and gives
you:

- a **`.glb` 3D model** of each object, for websites, `<model-viewer>`, three.js, Blender, Unity, AR and 3D printing tools;
- **preview images** from four angles;
- a clean **product image** (transparent background) for cards and thumbnails;
- the **code** for each model, so you can ask Claude to change it later.

The models are clean 3D *impressions* built from shapes, not photogrammetry scans. They work best for
man-made objects: products, packaging, furniture, kitchenware, lamps, tools, jewellery. They don't
suit realistic people, animals or plants.

## Install

**In the Claude app (claude.ai, desktop, mobile):**
1. Download [`photo-to-3d-model.skill`](photo-to-3d-model.skill) from this repo.
2. In Claude, open **Settings** and find the **Skills** section. Upload the file there. Where this
   is depends on your app and plan, and some organizations limit who can add skills.

**In Claude Code:** copy the `photo-to-3d-model` folder into `~/.claude/skills/` (just for you)
or into `.claude/skills/` inside a project.

## Use

Attach your photos and ask, for example:

> Make 3D models of these.
> Turn this photo of my lamp into a 3D model I can put on my website.
> Each ring in this tray as its own 3D model, please.

To build the model files, Claude needs to run code: a computer environment with Node.js, and the
free `three` and `playwright` packages. The skill tells Claude how to install them. Without that,
Claude can still write the model code for you to build later.

## Build it yourself

```bash
npm i three
npm i -D playwright && npx playwright install chromium
node photo-to-3d-model/scripts/build.mjs photo-to-3d-model/examples/everyday.example.js out
```

This produces `out/models/*.glb`, `out/previews/*.png` and `out/posters/*.webp`. To look at a model,
put `photo-to-3d-model/assets/viewer.html` next to `out/models` and open
`viewer.html?src=models/coffee-mug.glb`, or drop a `.glb` onto the page.

## What's inside

```
photo-to-3d-model/
  SKILL.md                     instructions Claude follows
  scripts/lib.js               building blocks: materials, lathe, rounded boxes, outlines, tubes,
                               repeats, soft shapes, canvas textures, and a jewellery set
  scripts/build.mjs            builds .glb models, previews and posters
  scripts/render.js            the browser side of the build
  examples/everyday.example.js mug, chair, bottle with a label, desk lamp, cushion
  examples/jewellery.example.js rings, tilhari, necklace
  assets/viewer.html           drag-to-turn, pinch-to-zoom viewer for any .glb
```
