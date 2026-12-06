// Runs in the browser page that build.mjs opens: builds a model, renders previews and a
// poster under studio light, and exports a binary glTF in metres.
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'

let PIECES = {}, ANGLES = {}
try {
  const mod = await import('/work/models.js')
  PIECES = mod.MODELS ?? mod.PIECES ?? {}
  ANGLES = mod.ANGLES ?? {}
} catch (e) {
  window.loadError = e.message
}

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true })
renderer.setPixelRatio(1)
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.06
document.body.appendChild(renderer.domElement)
const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture

/** Camera position looking at the origin from an azimuth/elevation, far enough to fit `radius`. */
function aim(cam, radius, az, el, fov, margin) {
  const d = (radius / Math.sin((fov * Math.PI) / 360)) * margin
  cam.position.set(Math.sin(az) * Math.cos(el) * d, Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d)
  cam.lookAt(0, 0, 0)
}

/** Default poster angle, guessed from the model's name; set ANGLES in the models file to choose. */
function posterAngle(slug) {
  if (ANGLES[slug]) return ANGLES[slug]
  if (/ring|band/.test(slug)) return [0.45, 0.62] // from above, so the head shows
  if (/bangle|kada|chura|bracelet/.test(slug)) return [0.6, 0.33]
  if (/necklace|haar|choker|set|mala/.test(slug)) return [0.12, 0.22]
  if (/earring|jhumka|pendant|tilhari|locket/.test(slug)) return [0.3, 0.1]
  return [0.6, 0.3] // a classic product three-quarter view, slightly from above
}

window.listPieces = () => Object.keys(PIECES)

window.buildPiece = async (slug) => {
  const group = PIECES[slug]()
  const scene = new THREE.Scene()
  scene.environment = env
  scene.add(group)
  const box = new THREE.Box3().setFromObject(group)
  const size = box.getSize(new THREE.Vector3())
  group.position.sub(box.getCenter(new THREE.Vector3()))
  const radius = size.length() / 2

  // previews: front, three-quarter, back, top, on a dark background
  renderer.setSize(560, 560)
  scene.background = new THREE.Color('#0a0a0c')
  const cam = new THREE.PerspectiveCamera(30, 1, radius / 50, radius * 50)
  const shots = []
  for (const [az, el] of [[0, 0.12], [0.9, 0.35], [Math.PI, 0.1], [Math.PI / 2, 1.2]]) {
    aim(cam, radius, az, el, 30, 1.08)
    renderer.render(scene, cam)
    shots.push(renderer.domElement.toDataURL('image/png'))
  }

  // poster: 4:5, transparent
  renderer.setSize(720, 900)
  scene.background = null
  const pc = new THREE.PerspectiveCamera(26, 720 / 900, radius / 50, radius * 50)
  const [az, el] = posterAngle(slug)
  aim(pc, radius, az, el, 26, 1.14)
  renderer.render(scene, pc)
  const poster = renderer.domElement.toDataURL('image/webp', 0.92)

  // export in metres
  const root = new THREE.Group()
  root.name = slug
  group.scale.multiplyScalar(0.01)
  group.position.multiplyScalar(0.01)
  root.add(group)
  const bytes = new Uint8Array(await new GLTFExporter().parseAsync(root, { binary: true }))
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000))
  let tris = 0
  group.traverse((o) => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 })
  return { shots, poster, glb: btoa(bin), size: [size.x, size.y, size.z].map((v) => +v.toFixed(2)), tris: Math.round(tris), meshes: group.children.length }
}
if (!window.loadError) window.ready = true
