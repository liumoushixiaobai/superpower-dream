import * as T from "three"
import { zAt } from "../../src/lands.js"
import { daylight, masonry, floorMesh } from "../architecture.js"
import { banks, gardens, bankAt, elevation } from "./level.js"

const chalk = 0xf4f1df
const jade = 0x327e78
const brass = 0xe7a342
const ring = new T.TorusGeometry(1, 0.014, 6, 64)
const petal = new T.SphereGeometry(1, 8, 6)

export function paving(scene, stone, room, pavement) {
  const edges = banks.filter(([d]) => d >= room.from && d <= room.to)
  const footprint = new T.Shape()
  footprint.moveTo(edges[0][1], edges[0][0])
  for (const [d, , east] of edges) {
    footprint.lineTo(east, d)
  }
  for (const [d, west] of edges.slice().reverse()) {
    footprint.lineTo(west, d)
  }
  const plinth = new T.Mesh(
    new T.ExtrudeGeometry(footprint, { depth: 1.9, bevelEnabled: false }),
    new T.MeshLambertMaterial({ color: 0x365364 }),
  )
  plinth.rotation.x = -Math.PI / 2
  plinth.position.set(0, -1.92, zAt(0))
  scene.add(plinth)
  const vertices = []
  const indices = []
  const grid = []
  for (let i = 1; i < edges.length; i++) {
    const [a, westA, eastA] = edges[i - 1]
    const [b, westB, eastB] = edges[i]
    const k = vertices.length / 3
    vertices.push(westA, 0, zAt(a), eastA, 0, zAt(a), westB, 0, zAt(b), eastB, 0, zAt(b))
    indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
    for (const [start, end] of [
      [westA, westB],
      [eastA, eastB],
    ]) {
      const x = (start + end) / 2
      const length = Math.hypot(end - start, b - a)
      const yaw = Math.atan2(start - end, b - a)
      stone.block(x, -0.95, (a + b) / 2, 0.65, 2.25, length + 0.16, 0x697f8a, yaw)
      stone.block(x, 0.18, (a + b) / 2, 0.82, 0.22, length + 0.14, chalk, yaw)
      stone.block(x, 0.3, (a + b) / 2, 0.21, 0.03, length + 0.09, jade, yaw)
    }
  }
  const floor = new T.BufferGeometry()
  floor.setAttribute("position", new T.Float32BufferAttribute(vertices, 3))
  floor.setIndex(indices)
  floor.computeVertexNormals()
  scene.add(floorMesh(floor, 0xe1e7db, pavement))
  if (!pavement) {
    for (let d = room.from; d < room.to; d += 2) {
      const next = Math.min(d + 2, room.to)
      const west = bankAt(d, -1)
      const east = bankAt(d, 1)
      grid.push(west, 0.009, zAt(d), east, 0.009, zAt(d))
      const left = Math.max(west, bankAt(next, -1))
      const right = Math.min(east, bankAt(next, 1))
      for (let x = Math.ceil(left / 2) * 2; x <= right; x += 2) {
        grid.push(x, 0.009, zAt(d), x, 0.009, zAt(next))
      }
    }
    const lines = new T.BufferGeometry()
    lines.setAttribute("position", new T.Float32BufferAttribute(grid, 3))
    scene.add(
      new T.LineSegments(lines, new T.LineBasicMaterial({ color: 0x527274, transparent: true, opacity: 0.22 })),
    )
  }
  for (const part of room.terrain) {
    buildRidge(scene, stone, part)
  }
  const { start, from } = room
  if (start > 0) {
    for (const side of [-1, 1]) {
      stone.block(side * 2.9, 0.025, (start + from) / 2, 0.14, 0.026, start - from, jade)
      stone.block(side * 3.2, 0.025, (start + from) / 2, 0.04, 0.026, start - from, brass)
    }
  }
  for (let d = start - 1; d < start + 5; d += 4) {
    for (const side of [-1, 1]) {
      stone.block(side * 0.5, 0.02, d, 1.18, 0.03, 0.27, jade, -0.45 * side)
    }
  }
}

function valley(stone) {
  const { place, block, rock, random } = stone
  block(0, -5, 50, 360, 1, 360, 0x5ba3a0)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 130; i++) {
      const d = random() * 210 - 46
      const r = random() * 7 + 3
      const x = side * (39 + random() * 54 + r)
      place(rock, x, -6, d, r, 5 + random() * 29, r * 1.6, i % 2 ? 0x94a9b5 : 0x6a8a99, i)
    }
    for (let i = 0; i < 62; i++) {
      const d = i * 2.35 - 17
      const x = bankAt(d, side) + side * (7 + random() * 6)
      const r = 1.8 + random() * 3.2
      place(rock, x, -3, d, r, random() * 7 + 3, r * 1.32, i % 3 ? 0x57928a : 0x91b99c, i)
      if (i % 3 !== 0) {
        continue
      }
      const height = 4 + random() * 12
      place(rock, x, height * 0.26 - 3, d, r * 1.15, height * 0.8, r, 0x68898a, i)
      block(x, height / 2, d, 0.57, height, 0.57, 0x3f6367)
      place(rock, x, height, d, r, r * 0.78, r, 0x88bf93, i)
      place(rock, x, height + r * 0.44, d, r * 0.64, r * 0.49, r * 0.69, 0xc3dd9f, i)
      for (let j = 0; j < 5; j++) {
        const a = j * ((Math.PI * 2) / 5)
        const tail = r * (0.6 + random())
        const dx = x + Math.sin(a) * r * 0.52
        const z = d + Math.cos(a) * r * 0.52
        block(dx, height - tail / 2, z, 0.09, tail, 0.09, 0x416861)
        place(rock, dx, height - tail, z, 0.19, 0.54, 0.19, j % 2 ? 0xffc963 : 0xe7f5e1, j)
      }
    }
  }
  for (const [x, d] of [
    [-11, 28],
    [11, 28],
    [-12, 69],
    [12, 69],
    [-22, 121],
    [9, 121],
  ]) {
    block(x, 5, d, 1.65, 14, 1.65, chalk)
    block(x, 6, d - 0.85, 0.62, 11, 0.09, jade)
    block(x, 12, d, 2.4, 0.48, 2.4, brass)
    place(rock, x, 13.4, d, 0.82, 1.55, 0.82, jade)
  }
  for (const r of [6, 7.1, 8.4]) {
    place(ring, -7, 17, 124, r, r, r, brass)
  }
}

function sign(ridge) {
  const canvas = document.createElement("canvas")
  canvas.width = 592
  canvas.height = 120
  const ctx = canvas.getContext("2d")
  ctx.fillStyle = "#0d2940ef"
  ctx.beginPath()
  ctx.roundRect(2, 2, 588, 114, 20)
  ctx.fill()
  ctx.fillStyle = "#" + new T.Color(ridge.color).getHexString()
  ctx.fillRect(22, 25, 11, 69)
  ctx.font = 'bold 54px "PingFang SC", sans-serif'
  ctx.fillStyle = "#ffffff"
  ctx.textBaseline = "middle"
  ctx.fillText(ridge.name, 58, 60)
  ctx.textAlign = "right"
  ctx.fillStyle = "#ffe290"
  ctx.fillText("+" + ridge.h + " m", 551, 60)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const icon = new T.Sprite(
    new T.SpriteMaterial({ map, sizeAttenuation: false, depthTest: false, depthWrite: false }),
  )
  icon.scale.set(0.26, 0.053, 1)
  icon.position.set(ridge.x, ridge.h + 2, zAt(ridge.d))
  icon.renderOrder = 5
  return icon
}

export function buildGarden(scene) {
  const { sky, sun } = daylight(scene)
  scene.fog.density = 0.016
  const update = gardenLayout(scene)
  return (game, camera, mode) => {
    scene.fog.density = mode === "first" ? 0.012 : 0.006
    sky.position.copy(camera.position)
    sun.position.set(-16, 36, game.eye.z + 8)
    sun.target.position.set(0, 0, game.eye.z - 10)
    update(game, camera, mode)
  }
}

export function gardenLayout(scene, pavement) {
  const stone = masonry()
  for (const room of gardens) {
    paving(scene, stone, room, pavement)
  }
  valley(stone)
  stone.addTo(scene)
  const labels = gardens.flatMap((room) => room.goals).map((ridge) => ({ ridge, tag: sign(ridge) }))
  for (const { tag } of labels) {
    scene.add(tag)
  }
  const marker = new T.Mesh(
    new T.RingGeometry(0.54, 0.76, 36),
    new T.MeshBasicMaterial({ color: 0x65ffe3, side: T.DoubleSide }),
  )
  marker.rotation.x = -Math.PI / 2
  scene.add(marker)
  const gate = new T.Mesh(new T.BoxGeometry(1, 0.16, 0.26), new T.MeshBasicMaterial({ color: 0xff9f44 }))
  scene.add(gate)
  return (game, camera, mode) => {
    marker.visible = mode !== "plan" && !game.grounded
    marker.position.set(game.eye.x, game.ground(game.eye) + 0.09, game.eye.z)
    const part = game.below
    marker.rotation.x = -Math.PI / 2 + (part ? incline(part) : 0)
    marker.material.color.setHex(part ? 0x00ffca : 0xff9e35)
    gate.visible = mode !== "plan" && !game.intermission
    const west = bankAt(game.section.gate, -1)
    const east = bankAt(game.section.gate, 1)
    gate.position.set((west + east) / 2, 0.09, zAt(game.section.gate))
    gate.scale.x = east - west
    for (const { ridge, tag } of labels) {
      tag.visible = mode !== "plan" && mode !== "title" && game.goals.includes(ridge) && part !== ridge
    }
  }
}

export function placeCamera(camera, game, mode) {
  const room = game.section
  if (mode === "title") {
    const shift = camera.aspect > 1.1 ? 7 : 0
    camera.position.set(4, 17, zAt(room.start - 9))
    camera.lookAt(-shift, 5, zAt(room.start + 14))
    return
  }
  const focus = game.intermission ? game.d + 4 : (room.start + room.gate) / 2
  const span = game.beat === 0 ? 37 : 53
  const radius = Math.max(game.beat === 2 ? 54 : 39, span / (camera.aspect * 1.06))
  const height = game.beat === 2 ? 7 : 4
  camera.position.set(0, height + radius * 0.72, zAt(focus - radius * 0.695))
  camera.lookAt(0, height, zAt(focus))
}

function incline(part) {
  return Math.atan2(part.h1 - part.h0, part.d1 - part.d0)
}

function buildRidge(scene, stone, part) {
  const { d0, d1, x0, x1, h0, h1, color } = part
  const w = x1 - x0
  const x = (x0 + x1) / 2
  const d = (d0 + d1) / 2
  const slope = incline(part)
  const length = Math.hypot(d1 - d0, h1 - h0)
  // Extrude the exact side profile down to the valley floor. Only the
  // leading and trailing edges join other profiles, including on the ramps.
  const profile = new T.Shape()
  profile.moveTo(d0, -0.02)
  profile.lineTo(d1, -0.02)
  profile.lineTo(d1, h1)
  profile.lineTo(d0, h0)
  profile.closePath()
  const cliff = new T.Mesh(
    new T.ExtrudeGeometry(profile, { depth: w, bevelEnabled: false }),
    new T.MeshLambertMaterial({ color: 0xb9c9c4 }),
  )
  cliff.rotation.y = Math.PI / 2
  cliff.position.set(x0, 0, zAt(0))
  cliff.castShadow = true
  cliff.receiveShadow = true
  scene.add(cliff)

  const centerY = elevation(part, d)
  const { block } = stone
  block(x, centerY - 0.06, d, w, 0.16, length, chalk, 0, slope)
  for (const edge of [x0, x1]) {
    const sign = Math.sign(x - edge)
    block(edge, centerY - 0.29, d, 0.1, 0.45, length, color, 0, slope)
    block(edge, centerY - 0.56, d, 0.11, 0.08, length, brass, 0, slope)
    block(edge + sign * 0.38, centerY + 0.056, d, 0.37, 0.03, length, color, 0, slope)
    block(edge + sign * 0.75, centerY + 0.056, d, 0.065, 0.03, length, jade, 0, slope)
    for (let t = d0 + 1; t < d1; t += 2.5) {
      const wall = elevation(part, t) - 0.54
      if (wall > 0) {
        block(edge, wall / 2, t, 0.24, wall, 0.45, chalk)
      }
    }
  }
  if (slope) {
    return
  }
  const h = part.h
  for (const edge of [d0, d1]) {
    block(x, h - 0.28, edge, w, 0.42, 0.11, color)
    block(x, h - 0.58, edge, w, 0.12, 0.12, brass)
    block(x, h + 0.035, edge + Math.sign(d - edge) * 0.38, w - 0.5, 0.025, 0.37, color)
    for (let t = x0 + 0.65; t < x1; t += 3) {
      block(t, (h - 0.7) / 2, edge, 0.62, h - 0.7, 0.22, chalk)
      block(t, h - 1.04, edge, 0.91, 0.48, 0.25, chalk)
      block(t, 0.36, edge, 1.08, 0.72, 0.26, 0x78979c)
      if (h >= 9) {
        block(t, h * 0.55, edge, 0.29, h * 0.46, 0.28, color)
        block(t, h * 0.35, edge, 0.62, 0.62, 0.29, color, 0, 0, Math.PI / 4)
      }
    }
  }
  for (let t = x0 + 2; t < x1; t += 2) {
    block(t, h + 0.027, d, 0.026, 0.01, d1 - d0 - 1.2, 0x9dbaa9)
  }
  for (let t = d0 + 2; t < d1; t += 2) {
    block(x, h + 0.027, t, w - 1.3, 0.01, 0.026, 0x9dbaa9)
  }
  const radius = Math.min(2.6, (d1 - d0) * 0.36)
  stone.place(ring, x, h + 0.065, d, radius, radius, radius, color, 0, Math.PI / 2)
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * i) / 4
    stone.place(
      petal,
      x + Math.sin(a) * radius * 0.5,
      h + 0.053,
      d - Math.cos(a) * radius * 0.5,
      radius * 0.14,
      0.018,
      radius * 0.38,
      i % 2 ? brass : color,
      a,
    )
  }
}
