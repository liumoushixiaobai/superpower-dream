import * as T from "three"
import { zAt } from "../../src/lands.js"
import { daylight, masonry } from "../architecture.js"
import { causeway, balcony, fork, spanAt } from "./level.js"
import { grounds } from "./grounds.js"

const chalk = 0xeef0e9
const teal = 0x0b777b
const dark = 0x294956
const gold = 0xe7a64b

function islands(stone) {
  const { place, rock, pine, random, block } = stone
  block(4, -4.4, 78, 350, 0.8, 440, 0x4798a5)
  for (let i = 0; i < 720; i++) {
    block(random() * 186 - 85, -3.98, random() * 228 - 26, random() * 7 + 0.7, 0.02, random() * 0.4, 0x74b6c0)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 220; i++) {
      const d = random() * 265 - 51
      const r = 4 + random() * 13
      const x = side * (53 + random() * 76 + r)
      const h = (Math.abs(x) - 48) * 0.58 + random() * 21
      place(rock, x, -4, d, r, h, r * 1.2, i % 2 ? 0xabc1ce : 0x8aa6b5, i)
    }
    for (let i = 0; i < 90; i++) {
      const d = -4 + i * 1.92
      const main = spanAt(causeway, d)
      const extra = spanAt(balcony, d)
      const bank = side < 0 ? main.left : (extra?.right ?? main.right)
      const x = bank + side * (5 + random() * 12)
      const r = 2 + random() * 3
      place(rock, x, -3.3, d, r, 3 + random() * 2, r * 0.76, 0x95b0b8, i)
      if (i % 3 === 0) {
        continue
      }
      const height = 2 + random() * 6
      block(x, height * 0.18, d, 0.32, height * 0.64, 0.32, dark)
      for (const j of [0, 1]) {
        const size = height * (0.24 - j * 0.05)
        place(pine, x, height * (0.5 + 0.3 * j), d, size, height * 0.8, size, i % 2 ? 0x548888 : 0x3c686f, i)
      }
    }
  }
}

function instruments(stone) {
  const { block, place, rock, hoop } = stone
  const spire = new T.ConeGeometry(1, 1, 4)
  const arch = new T.TorusGeometry(1, 0.017, 8, 96)
  function tower(x, d, h) {
    block(x, h / 2 - 2.5, d, 3.1, h + 5, 3.1, chalk)
    block(x, h * 0.48, d - 1.58, 1.55, h * 0.93, 0.2, teal)
    block(x, h - 0.74, d, 3.36, 0.42, 3.36, gold)
    block(x, h - 0.16, d, 3.6, 0.65, 3.6, dark)
    place(spire, x, h + 1.6, d, 2.4, 3.2, 2.4, teal, Math.PI / 4)
    place(rock, x, h + 3.6, d, 0.4, 1, 0.4, gold)
  }
  for (const [x, d, h] of [
    [-11, 18, 7],
    [27, 18, 7],
    [-46, 68, 10],
    [5, 69, 10],
    [-6, 134, 13],
    [56, 134, 13],
    [13, 163, 16],
    [37, 163, 16],
  ]) {
    tower(x, d, h)
  }
  for (const [x, d, r] of [
    [-22, 27, 6],
    [42, 39, 7],
    [-43, 96, 10],
    [48, 91, 11],
    [25, 186, 19],
  ]) {
    block(x, 0, d, 4.2, 10, 4.2, chalk)
    block(x, 5, d, 5.1, 0.5, 5.1, dark)
    const y = r + 5.4
    place(hoop, x, y, d, r, r, r * 0.6, gold)
    place(arch, x, y, d, r * 1.23, r * 1.23, r, teal, 0.6, 0, 0.3)
    place(arch, x, y, d, r * 1.2, r * 1.2, r, gold, -0.5, 0.8)
    place(rock, x, y, d, r * 0.55, r * 0.55, r * 0.55, 0x319c9e)
    place(rock, x + r * 0.9, y + r * 0.5, d, r * 0.19, r * 0.19, r * 0.19, chalk)
  }
  for (const x of [16, 34]) {
    block(x, 2.8, 167, 2.5, 14, 3.4, dark)
    block(x, 10, 167, 3.3, 1.1, 4, gold)
  }
  for (const radius of [8.3, 9.7, 11.3]) {
    place(hoop, 25, 6.6, 167, radius, radius, radius, radius === 9.7 ? gold : chalk)
  }
  for (let i = 0; i < 24; i++) {
    const theta = (Math.PI * i) / 12
    block(25 + Math.cos(theta) * 8.5, 6.6 + Math.sin(theta) * 8.5, 166.4, 1.5, 0.32, 0.43, teal, 0, 0, theta)
  }
}

function forkSigns(scene) {
  const signs = new T.Group()
  scene.add(signs)
  function sign(x, d, height, text, accent) {
    const canvas = document.createElement("canvas")
    canvas.width = 640
    canvas.height = 134
    const ink = canvas.getContext("2d")
    ink.fillStyle = "#0e2e3c"
    ink.fillRect(0, 0, 640, 134)
    ink.fillStyle = accent
    ink.fillRect(0, 123, 640, 11)
    ink.font = 'bold 60px "PingFang SC",sans-serif'
    ink.textAlign = "center"
    ink.textBaseline = "middle"
    ink.fillText(text, 320, 64)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    const board = new T.Mesh(new T.PlaneGeometry(7.5, 1.57), new T.MeshBasicMaterial({ map }))
    board.position.set(x, height, zAt(d))
    signs.add(board)
  }
  sign(2, 34, 3, "↖  平桥", "#81f6dc")
  sign(21, 36, 5.3, "高台  ↗", "#ffda8d")
  const beacons = fork.right.map(([x, d]) => {
    const marker = new T.Mesh(
      new T.RingGeometry(1.3, 1.65, 40).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ color: 0x087773 }),
    )
    marker.position.set(x, 0.07, zAt(d))
    scene.add(marker)
    return marker
  })
  return (game) => {
    signs.visible = ((game.intermission && !!game.nextSection?.fork) || game.approaching) && game.d < 30
    for (const [i, beacon] of beacons.entries()) {
      beacon.visible = game.scouting && !!game.enemies[i]?.health
    }
  }
}

function targeting(scene) {
  const rings = []
  const outline = new T.TorusGeometry(0.95, 0.055, 6, 40)
  const material = new T.MeshBasicMaterial({ color: 0xffbf32 })
  const points = new Float32Array(15 * 6)
  const lines = new T.BufferGeometry()
  lines.setAttribute("position", new T.BufferAttribute(points, 3))
  const rays = new T.LineSegments(
    lines,
    new T.LineBasicMaterial({ color: 0xffbc19, opacity: 0.82, transparent: true }),
  )
  rays.frustumCulled = false
  scene.add(rays)
  return (game, camera) => {
    let count = 0
    for (const enemy of game.marked) {
      if (!rings[count]) {
        const ring = new T.Mesh(outline, material)
        rings.push(ring)
        scene.add(ring)
      }
      const marker = rings[count]
      marker.position.copy(enemy.p)
      marker.quaternion.copy(camera.quaternion)
      marker.visible = true
      count++
    }
    for (let i = count; i < rings.length; i++) {
      rings[i].visible = false
    }
    let n = 0
    if (game.slow) {
      for (const shot of game.bullets) {
        if (shot.target?.health && n < points.length) {
          shot.p.toArray(points, n)
          shot.target.p.toArray(points, n + 3)
          n += 6
        }
      }
    }
    lines.attributes.position.needsUpdate = true
    lines.setDrawRange(0, n / 3)
  }
}

export function buildObservatory(scene) {
  const { sky, sun } = daylight(scene)
  scene.fog.density = 0.013
  const update = observatoryLayout(scene)
  return (game, camera) => {
    sky.position.copy(camera.position)
    const focus = game.eye.z - 12
    sun.position.set(game.eye.x - 20, 36, focus + 17)
    sun.target.position.set(game.eye.x, 0, focus)
    update(game, camera)
  }
}

export function observatoryLayout(scene, pavement) {
  const stone = masonry()
  grounds(scene, stone, pavement)
  islands(stone)
  instruments(stone)
  stone.addTo(scene)
  const targets = targeting(scene)
  const signs = forkSigns(scene)
  const gate = new T.Mesh(new T.BoxGeometry(1, 0.08, 0.21), new T.MeshBasicMaterial({ color: 0xff9227 }))
  scene.add(gate)
  return (game, camera) => {
    gate.visible = !game.intermission
    const d = game.section.gate
    const edge = spanAt(causeway, d)
    gate.scale.x = edge.right - edge.left
    gate.position.set((edge.left + edge.right) / 2, 0.049, zAt(d))
    targets(game, camera)
    signs(game)
  }
}

export function placeCamera(camera, game, mode) {
  const x = game.eye.x
  const z = game.eye.z
  if (mode === "title") {
    const landscape = camera.aspect > 1.1
    const shift = landscape ? 8 : 0
    camera.position.set(x + 9, landscape ? 11 : 23, z + 9)
    camera.lookAt(x - shift, 1, z - 12)
    return
  }
  if (game.scouting) {
    const center = (x - 7) * 0.5
    const height = Math.max(43, (x + 23) / camera.aspect)
    camera.position.set(center, height, zAt(39))
    camera.lookAt(center, 0, zAt(56))
    return
  }
  const walking = game.intermission || game.approaching
  const offset = walking ? 0 : game.section.path[0][0] - x
  const focus = x + offset * 0.5
  const width = walking ? 30 : 34 + game.beat * 10 + Math.abs(offset)
  const height = Math.max(30, width / (1.08 * camera.aspect))
  camera.position.set(focus, game.eye.y + height, z + 5)
  camera.lookAt(focus, game.eye.y - game.height, z - 6.2)
}
