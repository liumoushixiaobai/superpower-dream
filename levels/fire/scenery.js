import * as T from "three"
import { seed } from "../../src/random.js"
import { zAt } from "../../src/lands.js"
import { daylight, masonry } from "../architecture.js"
import { courts, edgeAt, walls } from "./level.js"
import { gate, greatHall, lantern, pagoda, templeBell } from "./temple.js"
import { flameEffects } from "./effects.js"
import { stagEffects } from "./stagFX.js"

const snow = 0xf3f6ff
const slate = 0x455975
const ochre = 0xd79c50
const scarlet = 0xad3025
const hut = new T.ConeGeometry(1, 1, 4)
const pole = new T.CylinderGeometry(1, 1, 1, 8)
const courtyards = courts.filter((court) => !court.bossFight)
const entrances = courtyards.flatMap((court) => court.doors)

const pagodas = [
  [17, 19, 4, 10],
  [-24, 26, 6, 12],
  [-28, 53, 4, 13],
  [25, 51, 5, 12],
  [30, 88, 6, 14],
  [-22, 103, 7, 14],
  [16, 121, 5, 12],
]

function lotus(pen, radius) {
  pen.fillStyle = "#b9c9d0"
  pen.beginPath()
  pen.arc(0, 0, radius, 0, Math.PI * 2)
  pen.fill()
  for (const [ratio, thickness, color] of [
    [1, 0.12, "#735556"],
    [0.958, 0.22, "#c08c4b"],
    [0.88, 0.04, "#845755"],
    [0.47, 0.075, "#a56043"],
    [0.38, 0.03, "#fff4c9"],
  ]) {
    pen.beginPath()
    pen.strokeStyle = color
    pen.lineWidth = thickness
    pen.arc(0, 0, radius * ratio, 0, Math.PI * 2)
    pen.stroke()
  }
  for (const scale of [1, 0.45]) {
    pen.save()
    pen.scale(radius * scale, radius * scale)
    for (let i = 0; i < 12; i++) {
      pen.rotate(Math.PI / 6)
      pen.beginPath()
      pen.moveTo(0, 0.48)
      pen.bezierCurveTo(-0.2, 0.57, -0.09, 0.72, 0, 0.85)
      pen.bezierCurveTo(0.09, 0.72, 0.2, 0.57, 0, 0.48)
      pen.fillStyle = i % 2 ? "#f5ead5" : "#c79052"
      pen.fill()
      pen.lineWidth = 0.012
      pen.strokeStyle = "#934a36"
      pen.stroke()
    }
    pen.restore()
  }
}

function courtyardFloor(scene) {
  const shape = new T.Shape()
  shape.moveTo(walls[0][1], walls[0][0])
  for (const [d, , x] of walls) {
    shape.lineTo(x, d)
  }
  for (const [d, x] of walls.slice().reverse()) {
    shape.lineTo(x, d)
  }
  const plinth = new T.Mesh(
    new T.ExtrudeGeometry(shape, { depth: 2.6, bevelEnabled: false }),
    new T.MeshLambertMaterial({ color: slate }),
  )
  plinth.rotation.x = -Math.PI / 2
  plinth.position.set(0, -2.62, zAt(0))
  scene.add(plinth)
  const canvas = document.createElement("canvas")
  canvas.width = 1536
  canvas.height = 3328
  const pen = canvas.getContext("2d")
  pen.setTransform(32, 0, 0, -32, 768, 3200)
  pen.fillStyle = "#899caf"
  pen.fillRect(-24, -4, 48, 104)
  for (let d = -4; d < 100; d += 2) {
    for (let x = -25; x < 23; x += 2) {
      pen.fillStyle = ["#e5e9e9", "#dae2e5", "#e2e8eb", "#eef1ed"][
        Math.abs((x * 13 + d * 7 + Math.floor(d / 4)) % 4)
      ]
      pen.fillRect(x + 0.013, d + 0.013, 1.976, 1.976)
    }
  }
  for (const side of [-1, 1]) {
    pen.fillStyle = "#9f5247"
    pen.fillRect(side * 3.58, -4, 0.12, 104)
    pen.fillStyle = "#c49c64"
    pen.fillRect(side * 3.86, -4, 0.076, 104)
  }
  for (const court of courtyards) {
    pen.save()
    pen.translate(court.focus.x, court.focus.d)
    lotus(pen, 4.35)
    pen.restore()
    for (const door of court.doors) {
      if (!door.side) {
        continue
      }
      pen.save()
      pen.translate(door.x, door.d)
      pen.rotate((-Math.PI / 2) * door.side)
      pen.fillStyle = "#9b4134"
      pen.fillRect(-3.2, -4.75, 6.4, 4.75)
      pen.fillStyle = "#f1bc72"
      for (const side of [-1, 1]) {
        pen.fillRect(side * 2.9, -4.75, 0.075, 4.75)
      }
      pen.restore()
    }
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const geo = new T.ShapeGeometry(shape)
  const uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (uv.getX(i) + 24) / 48, (uv.getY(i) + 4) / 104)
  }
  const path = new T.Mesh(geo, new T.MeshLambertMaterial({ map }))
  path.rotation.x = -Math.PI / 2
  path.position.z = zAt(0)
  path.receiveShadow = true
  scene.add(path)
  return path.material
}

function stoneLight(m, x, d) {
  m.block(x, 0.17, d, 1, 0.35, 1, slate)
  m.block(x, 0.76, d, 0.46, 0.96, 0.46, 0x8491a2)
  m.block(x, 1.17, d, 0.92, 0.2, 0.92, slate)
  m.block(x, 1.6, d, 0.62, 0.73, 0.62, 0xffbc47)
  for (const a of [-0.32, 0.32]) {
    for (const b of [-0.32, 0.32]) {
      m.block(x + a, 1.63, d + b, 0.075, 0.86, 0.075, slate)
    }
  }
  m.place(hut, x, 2.25, d, 0.91, 0.65, 0.91, slate, Math.PI / 4)
  m.place(hut, x, 2.39, d, 0.88, 0.61, 0.88, snow, Math.PI / 4)
  m.place(m.rock, x, 2.68, d, 0.18, 0.29, 0.18, ochre)
}

function banner(m, x, d, h, side) {
  m.place(pole, x, h / 2, d, 0.08, h, 0.08, slate)
  m.place(m.rock, x, h + 0.2, d, 0.17, 0.37, 0.17, ochre)
  m.block(x + side * 0.68, h - 0.18, d, 1.95, 0.105, 0.105, ochre)
  const center = x + side * 0.75
  m.block(center, h - 2.53, d, 1.18, 4.62, 0.062, scarlet)
  for (const offset of [-0.48, 0.48]) {
    m.block(center + offset, h - 2.53, d, 0.044, 4.46, 0.07, ochre)
  }
  m.block(center, h - 1.6, d, 0.53, 0.53, 0.087, ochre, 0, 0, Math.PI / 4)
  m.block(center, h - 1.6, d, 0.32, 0.32, 0.096, scarlet, 0, 0, Math.PI / 4)
  m.block(center, h - 3.1, d, 0.08, 1.66, 0.08, ochre)
}

function parapets(m) {
  for (const side of [-1, 1]) {
    for (let i = 1; i < walls.length; i++) {
      const a = walls[i - 1][0]
      const b = walls[i][0]
      const door = entrances.find((entry) => entry.side === side && entry.d > a && entry.d < b)
      const spans = door
        ? [
            [a, door.d - 4],
            [door.d + 4, b],
          ]
        : [[a, b]]
      for (const [start, end] of spans) {
        const left = edgeAt(start, side)
        const right = edgeAt(end, side)
        const length = Math.hypot(right - left, end - start)
        const yaw = Math.atan2(left - right, end - start)
        const x = (left + right) / 2
        const d = (start + end) / 2
        m.block(x, -0.53, d, 0.62, 2.66, length + 0.16, slate, yaw)
        m.block(x, 0.86, d, 0.75, 0.17, length + 0.21, snow, yaw)
        m.block(x, 0.53, d, 0.66, 0.13, length + 0.17, scarlet, yaw)
      }
    }
  }
  for (const [side, ds] of [
    [-1, [1, 5, 15, 20, 32, 37, 48, 52, 68, 73, 87, 94]],
    [1, [2, 7, 12, 17, 22, 32, 38, 51, 55, 68, 82, 86, 92]],
  ]) {
    for (const d of ds) {
      stoneLight(m, edgeAt(d, side) + side * 0.25, d)
    }
  }
  for (const d of [33, 36, 49, 52, 55, 58, 68, 71, 88, 92]) {
    for (const side of [-1, 1]) {
      banner(m, edgeAt(d, side) + side * 0.54, d, 6.4 + 1.5 * m.random(), side)
    }
  }
}

function mountains(m) {
  const { random, place, rock, pine } = m
  m.block(0, -3, 50, 320, 1, 340, 0xa0bdd0)
  for (let i = 0; i < 145; i++) {
    const angle = random() * Math.PI * 2
    const radius = 60 + random() * 50
    const x = Math.cos(angle) * radius
    const d = 50 + Math.sin(angle) * (radius + 35)
    const w = 5 + random() * 17
    const h = 12 + random() * 44
    place(rock, x, -6, d, w, h, w * 1.1, 0x7990ab, angle)
    place(rock, x, 0.38 * h - 6, d, w * 0.66, h * 0.66, w * 0.77, 0xc0d0e3, angle)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 120; i++) {
      const d = -10 + random() * 130
      const x = edgeAt(d, side) + side * (6 + random() * 29)
      const h = 3 + random() * 9
      const touchesPagoda = pagodas.some(
        ([cx, cd, , width]) => Math.max(Math.abs(x - cx), Math.abs(d - cd)) < width / 2 + h * 0.16,
      )
      if (touchesPagoda || (d > 96 && Math.abs(x - 3) < 20)) {
        continue
      }
      m.block(x, h / 2 - 2, d, 0.38, h, 0.38, 0x443746)
      for (let n = 0; n < 3; n++) {
        const r = h * (0.24 - 0.036 * n)
        const y = h * (0.21 + 0.22 * n)
        place(pine, x, y, d, r, h * 0.56, r, 0x23505b, i)
        place(pine, x, y + h * 0.06, d, r * 0.91, h * 0.5, r * 0.91, snow, i)
      }
    }
  }
}

function snowfall(scene, random) {
  const points = []
  for (let i = 0; i < 2000; i++) {
    points.push(random() * 60 - 30, random() * 21, random() * 128 - 110)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3))
  const flakes = new T.Points(
    geo,
    new T.PointsMaterial({
      color: 0xffffff,
      size: 0.095,
      opacity: 0.76,
      transparent: true,
      depthWrite: false,
    }),
  )
  scene.add(flakes)
  return (time, opacity) => {
    flakes.visible = opacity > 0
    flakes.material.opacity = opacity
    if (!flakes.visible) {
      return
    }
    const positions = geo.attributes.position
    for (let i = 0; i < positions.count; i++) {
      positions.setY(i, T.MathUtils.euclideanModulo(points[i * 3 + 1] - time * (0.95 + (i % 5) * 0.19), 21))
    }
    positions.needsUpdate = true
    flakes.position.x = Math.sin(time * 0.6)
  }
}

function processionGates(scene) {
  const groups = []
  for (const room of courtyards.slice(0, -1)) {
    const arch = new T.Group()
    const m = masonry()
    gate(arch, m, 0, room.gate + 1.8, 0, room.doors.find((door) => door.side === 0).name)
    m.addTo(arch)
    scene.add(arch)
    groups.push({ arch, room })
  }
  return (game, mode) => {
    for (const { arch, room } of groups) {
      arch.visible = mode === "first" || mode === "plan" || game.d < room.gate - 4
    }
  }
}

function hangingLanterns(scene) {
  const strand = new T.Group()
  const m = masonry()
  for (const d of [36, 54]) {
    const west = edgeAt(d, -1) - 0.35
    const east = edgeAt(d, 1) + 0.35
    for (const x of [west, east]) {
      m.place(pole, x, 4.8, d, 0.14, 9.6, 0.14, scarlet)
      m.place(m.rock, x, 9.84, d, 0.32, 0.52, 0.32, ochre)
    }
    const sections = Math.round((east - west) / 1.2)
    const width = (east - west) / sections
    for (let i = 0; i < sections; i++) {
      const x = west + (i + 0.5) * width
      const along = ((i + 0.5) * 2) / sections - 1
      const y = 7.8 + 1.52 * along ** 2
      const tilt = Math.atan((6.08 * along) / (east - west))
      m.block(x, y, d, width + 0.04, 0.052, 0.08, slate, 0, 0, tilt)
      if (i % 4 === 0) {
        lantern(m, x, y - 0.54, d, 1)
      } else {
        m.block(x, y - 0.57, d, 0.7, 1.12, 0.04, i % 2 ? scarlet : ochre)
      }
    }
  }
  m.addTo(strand)
  scene.add(strand)
  return strand
}

export function buildTemple(scene) {
  const { sky, sun } = daylight(scene)
  scene.fog.color.setHex(0xf0e2d6)
  const update = templeLayout(scene)
  const effects = flameEffects(scene)
  return (game, camera, mode, prefs) => {
    scene.fog.density = mode === "first" ? 0.016 : 0.0065
    sky.position.copy(camera.position)
    sun.position.set(-18, 37, game.eye.z + 3)
    sun.target.position.set(0, 0, game.eye.z - 11)
    update(game, camera, mode, prefs)
    effects(game, mode)
  }
}

export function templeLayout(scene) {
  const m = masonry()
  const snow = courtyardFloor(scene)
  const snowing = snowfall(scene, seed(12))
  mountains(m)
  parapets(m)
  for (const door of entrances) {
    if (door.side) {
      gate(scene, m, door.x + door.side * 1.55, door.d, door.side, door.name)
    }
  }
  templeBell(m, -22.7, 81)
  for (const [x, d, floors, width] of pagodas) {
    pagoda(m, x, d, floors, width)
  }
  greatHall(scene, m)
  m.addTo(scene)
  const showGates = processionGates(scene)
  const strands = hangingLanterns(scene)
  const updateStag = stagEffects(scene)
  return (game, camera, mode, prefs) => {
    const boss = game.boss
    const thaw = boss?.phase === 2 ? 1 - Math.min(1, boss.stag.transition / 1.4) : 0
    snow.color.setRGB(1, 1 - 0.32 * thaw, 1 - 0.42 * thaw)
    const opacity = boss ? 0.13 : 0.76
    snowing(game.sceneryTime, mode === "plan" ? 0 : opacity)
    updateStag(game, prefs?.reduce || prefs?.quiet)
    showGates(game, mode)
    strands.visible = mode === "first" || mode === "title"
  }
}

export function placeCamera(camera, game, mode) {
  const room = game.section
  if (mode === "title") {
    const shift = camera.aspect > 1.1 ? 6 : 0
    camera.position.set(4, 8, zAt(room.start - 7))
    camera.lookAt(room.focus.x - shift, 3.25, zAt(room.start + 13))
    return
  }
  const offset = T.MathUtils.clamp((room.focus.d - game.d) * 0.5, -5, 5)
  const focus = game.d + (game.intermission ? 5 : offset)
  const courtyard = courtyards.findIndex((court) => court.start === room.start)
  const span = [25, 39, 42][courtyard]
  const radius = Math.max(26 + courtyard * 4, span / (camera.aspect * 1.04))
  camera.position.set(0, 0.8 * radius, zAt(focus - radius * 0.6))
  camera.lookAt(room.focus.x, 0, zAt(focus))
}
