import * as T from "three"
import { zAt } from "../../src/lands.js"
import { masonry, floorMesh } from "../architecture.js"
import { powerGrid } from "./current.js"
import { raySignals } from "./rayFX.js"
import { halls, ceiling, passageWidth, bayWidth, bayDepth, doorX } from "./level.js"

const iron = 0x1d3052
const recess = 0x081330
const ivory = 0xd3e7f3
const gold = 0xffb54c
const cobalt = 0x38539b
const cyan = 0x47eaff
const tube = new T.CylinderGeometry(1, 1, 1, 16)
const disk = new T.RingGeometry(0.956, 1, 64).rotateX(-Math.PI / 2)

function buildFloor(stone, room, nextRoom, scene, pavement) {
  const { center, width, left, right, back, gate, exitX } = room
  const depth = gate - back
  const mid = (back + gate) / 2
  const end = nextRoom?.back ?? room.exit
  const { block, place } = stone
  block(center, -0.33, mid, width, 0.54, depth, iron)
  if (pavement) {
    const floor = new T.PlaneGeometry(width, depth).rotateX(-Math.PI / 2)
    floor.translate(center, 0, zAt(mid))
    scene.add(floorMesh(floor, 0xffffff, pavement))
  } else {
    const rows = Math.round(depth / 2)
    const size = depth / rows
    for (let i = 0; i < rows; i++) {
      const d = back + size * (i + 0.5)
      for (let x = left + 1; x < right; x += 2) {
        block(x, -0.06, d, 1.96, 0.12, size - 0.033, i % 3 === 0 ? 0x91a8c3 : 0xa8beda)
      }
    }
  }
  for (const radius of [width * 0.28, width * 0.31]) {
    place(disk, center, 0.008, mid, radius, 1, radius, 0x526d99)
  }
  for (const side of [-1, 1]) {
    const x = center + side * (width / 2 - 0.36)
    block(x, 0.006, mid, 0.71, 0.023, depth, iron)
    block(x - side * 0.24, 0.021, mid, 0.063, 0.015, depth, gold)
    for (let d = back + 0.5; d < gate; d += 0.64) {
      block(x + side * 0.07, 0.021, d, 0.34, 0.018, 0.12, 0x6a8191)
    }
    block(exitX + side * (passageWidth / 2 - 0.28), 0.016, (gate + end) / 2, 0.18, 0.04, end - gate, cyan)
    block(exitX + side * (passageWidth / 2 + 0.24), 0.4, (gate + end) / 2, 0.48, 1, end - gate, iron)
  }
  block(exitX, -0.12, (gate + end) / 2, passageWidth, 0.24, end - gate, 0x91a6af)
  for (let d = gate - 3; d < end; d += 1.3) {
    for (const side of [-1, 1]) {
      block(exitX + side * 0.39, 0.024, d, 0.93, 0.028, 0.21, 0x13727c, side * -0.49)
    }
  }
}

// Keep the upright pipes inside the solid footprint. Only the plinth is
// visible in the overhead view, so both sides of the corner stay readable.
function pipeBank(base, high, { x, d, width, depth, height }) {
  base.block(x, 0.4, d, width, 0.8, depth, iron)
  base.block(x, 0.84, d, width, 0.08, depth, cyan)
  base.block(x, 0.9, d, width - 0.22, 0.08, depth - 0.22, recess)
  high.block(x, height / 2, d, width - 0.58, height - 0.2, depth - 0.58, recess)
  high.block(x, height - 0.13, d, width, 0.26, depth, ivory)
  high.block(x, height - 0.32, d, width, 0.1, depth, cyan)
  const rows = Math.floor(depth / 0.65)
  for (let i = 0; i < rows; i++) {
    const z = d + depth * ((i + 0.5) / rows - 0.5)
    base.block(x, 0.96, z, width - 0.5, 0.06, 0.24, 0x647d89)
    for (const side of [-1, 1]) {
      const px = x + side * (width / 2 - 0.27)
      high.place(tube, px, height / 2, z, 0.25, height - 0.32, 0.25, i % 3 === 0 ? cobalt : 0x809bbc)
      high.place(tube, px, 1.28, z, 0.27, 0.12, 0.27, cyan)
    }
  }
  for (const side of [-1, 1]) {
    const z = d + side * (depth / 2 - 0.1)
    high.block(x, height / 2, z, width - 0.74, height - 0.3, 0.2, iron)
    const px = x + side * (width / 2 - 0.18)
    high.block(px, height / 2, z, 0.36, height, 0.2, ivory)
    high.block(px, height / 2, 2 * d - z, 0.36, height, 0.2, ivory)
    base.block(x, 0.013, d + side * (depth / 2 + 0.28), width + 0.66, 0.02, 0.1, cobalt)
  }
}

// Vertical ranks of pipes and low collars give a visible scale to
// the walls. The firing lane stays clear all the way to the next bulkhead.
function pipes(stone, x, d, count, alongWall, wallHeight) {
  for (let i = 0; i < count; i++) {
    const px = x + (alongWall ? 0 : i * 0.68)
    const pd = d + (alongWall ? i * 0.68 : 0)
    const height = (4.5 + 1.6 * Math.abs(Math.cos(i * 0.63))) * (wallHeight / ceiling)
    stone.place(tube, px, height / 2, pd, 0.28, height, 0.28, i % 3 === 0 ? cobalt : 0x54759e)
    for (const y of [0.42, 1.6, height - 0.2]) {
      const trim = wallHeight > ceiling ? gold : cyan
      stone.place(tube, px, y, pd, 0.31, 0.1, 0.31, y < 1 ? iron : trim)
    }
    stone.place(tube, px, height + 0.01, pd, 0.23, 0.012, 0.23, recess)
    if (alongWall) {
      stone.block(px, 1.26, pd, 0.57, 0.23, 0.19, recess)
    } else {
      stone.block(px, 1.26, pd, 0.23, 0.23, 0.57, recess)
    }
  }
}

function buildWalls(base, high, room, nextRoom) {
  const { center, width, left, right, back, gate, exitX, ceiling } = room
  const mid = (gate + back) / 2
  const length = gate - back
  const end = nextRoom?.back ?? room.exit
  const half = passageWidth / 2
  for (const side of [-1, 1]) {
    const edge = side < 0 ? left : right
    const port = room.ports.find((door) => door.side === side)
    const spans = port
      ? [
          [back, port.d - bayWidth / 2],
          [port.d + bayWidth / 2, gate],
        ]
      : [[back, gate]]
    for (const [a, b] of spans) {
      base.block(edge + side * 0.55, 0.53, (a + b) / 2, 1.12, 1.1, b - a, iron)
      base.block(edge + side * 0.55, 1.1, (a + b) / 2, 1.12, 0.09, b - a, ivory)
      high.block(edge + side * 0.78, ceiling / 2, (a + b) / 2, 0.72, ceiling, b - a, iron)
      high.block(edge + side * 0.12, 0.42, (a + b) / 2, 0.42, 0.84, b - a, 0x9caeb6)
      const n = Math.floor((b - a - 0.5) / 0.68)
      pipes(high, edge + side * 0.24, a + 0.6, n, true, ceiling)
      high.block(edge + side * 0.07, 3.8, (a + b) / 2, 0.25, 0.19, b - a, ivory)
      high.block(edge + side * 0.07, 3.62, (a + b) / 2, 0.21, 0.08, b - a, cyan)
      for (const d of [a + 0.1, b - 0.1]) {
        high.block(edge, ceiling / 2, d, 0.52, ceiling, 0.4, ivory)
        high.block(edge - side * 0.26, 2.4, d, 0.02, 3.4, 0.15, cyan)
      }
    }
    const jamb = exitX + side * half
    const lengthToEdge = Math.abs(edge - jamb)
    const panelX = (edge + jamb) / 2
    base.block(panelX, 0.57, gate + 0.33, lengthToEdge, 1.14, 0.66, ivory)
    high.block(panelX, ceiling / 2, gate + 0.54, lengthToEdge, ceiling, 0.45, recess)
    pipes(high, Math.min(edge, jamb) + 0.38, gate + 0.07, Math.floor(lengthToEdge / 0.68), false, ceiling)
    high.block(jamb + side * 0.2, ceiling / 2, gate, 0.42, ceiling, 0.74, ivory)
    high.block(jamb + side * 0.19, 2.36, gate - 0.38, 0.14, 4.59, 0.05, cyan)
    high.block(jamb + side * 0.28, ceiling / 2, (gate + end) / 2, 0.56, ceiling, end - gate, iron)
    high.block(jamb + side * 0.1, 1.35, (gate + end) / 2, 0.3, 0.2, end - gate, cyan)
    const rearEdge = room.x + side * half
    const rearWidth = Math.abs(edge - rearEdge)
    base.block((edge + rearEdge) / 2, 0.55, back - 0.32, rearWidth, 1.1, 0.64, ivory)
    high.block((edge + rearEdge) / 2, ceiling / 2, back - 0.32, rearWidth, ceiling, 0.64, 0x879baa)
  }
  high.block(exitX, (ceiling + 4.3) / 2, gate, passageWidth, ceiling - 4.3, 0.76, iron)
  high.block(room.x, (ceiling + 4.3) / 2, back, passageWidth, ceiling - 4.3, 0.76, iron)
  high.block(center, ceiling + 0.24, (back + end) / 2, width, 0.45, end - back, recess)
  for (let d = back + 0.6; d < gate; d += 3.8) {
    high.block(center, ceiling - 0.31, d, width, 0.65, 0.49, iron)
    high.block(center, ceiling - 0.67, d, width * 0.82, 0.09, 0.26, 0x71b7ff)
    for (const side of [-1, 1]) {
      high.block(
        center + side * (width / 2 - 0.75),
        ceiling - 1.06,
        d,
        2.2,
        0.39,
        0.39,
        0x8da1aa,
        0,
        0,
        side * -0.82,
      )
    }
  }
  for (const side of [-1, 1]) {
    const rail = center + side * width * 0.26
    high.place(tube, rail, ceiling - 0.5, mid, 0.23, length, 0.23, cobalt, 0, Math.PI / 2)
  }
}

function shutterTexture(label) {
  const canvas = document.createElement("canvas")
  canvas.width = 768
  canvas.height = 512
  const ctx = canvas.getContext("2d")
  const side = label === "L" || label === "R"
  const color = side ? "#ffbd57" : "#5fecff"
  ctx.fillStyle = "#0b1732"
  ctx.fillRect(0, 0, 768, 512)
  for (let y = 0; y < 508; y += 32) {
    ctx.fillStyle = "#203452"
    ctx.fillRect(0, y, 768, 29)
    ctx.fillStyle = "#355077"
    ctx.fillRect(0, y, 768, 2)
  }
  for (const x of [22, 721]) {
    ctx.fillStyle = "#09152d"
    ctx.fillRect(x, 0, 25, 512)
    ctx.fillStyle = color
    for (let y = 32; y < 500; y += 43) {
      ctx.fillRect(x + 7, y, 11, 32)
    }
  }
  ctx.translate(384, 241)
  ctx.fillStyle = "#0b1933"
  ctx.fill(
    new Path2D(
      "M -320 -38 L -186 -38 L -90 -176 H 90 L 186 -38 H 320 V 38 H 186 L 90 176 H -90 L -186 38 H -320 Z",
    ),
  )
  ctx.strokeStyle = color
  ctx.lineWidth = 5
  ctx.shadowBlur = 14
  ctx.shadowColor = color
  for (const offset of [0, Math.PI]) {
    ctx.beginPath()
    ctx.arc(0, 0, 140, offset + 0.15, offset + Math.PI - 0.15)
    ctx.stroke()
    for (let i = 0; i < 3; i++) {
      const x = 193 + i * 46
      ctx.beginPath()
      ctx.moveTo(x + 22, -20)
      ctx.lineTo(x, 0)
      ctx.lineTo(x + 22, 20)
      ctx.stroke()
    }
    ctx.rotate(Math.PI)
  }
  ctx.beginPath()
  ctx.setLineDash([4, 10])
  ctx.arc(0, 0, 155, 0, Math.PI * 2)
  ctx.stroke()
  ctx.font = '900 138px "Helvetica Neue", sans-serif'
  ctx.fillStyle = "#effdff"
  ctx.textAlign = "center"
  ctx.fillText(label, 0, 49)
  ctx.fillStyle = color
  ctx.fillRect(-98, 208, 196, 7)
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  return texture
}

function shutter(scene, x, d, w, yaw, label) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(w, 4.3),
    new T.MeshBasicMaterial({ map: shutterTexture(label), side: T.DoubleSide }),
  )
  mesh.position.set(x, 2.15, zAt(d))
  mesh.rotation.y = yaw
  scene.add(mesh)
  return mesh
}

function airlock(scene, room, index) {
  const exit = shutter(scene, room.exitX, room.gate, passageWidth, 0, "0" + (index + 1))
  const entrance = shutter(scene, room.x, room.back, passageWidth, Math.PI, "×")
  return (game, first) => {
    const open = game.beat > index || (game.beat === index && game.intermission)
    entrance.visible = first && game.beat >= index
    exit.visible = !open
    exit.scale.y = first ? 1 : 0.21
    exit.position.y = 2.15 * exit.scale.y
  }
}

function sideBay(scene, base, high, room, port) {
  const { side, d } = port
  const edge = doorX(room, port)
  const rear = edge + side * bayDepth
  const x = (edge + rear) / 2
  base.block(x, -0.12, d, bayDepth, 0.24, bayWidth, 0x455665)
  base.block(rear, 0.55, d, 0.23, 1.1, bayWidth, iron)
  high.block(rear, ceiling / 2, d, 0.28, ceiling, bayWidth, recess)
  for (const end of [-1, 1]) {
    const z = d + (end * bayWidth) / 2
    base.block(x, 0.52, z, bayDepth, 1.06, 0.24, gold)
    high.block(x, ceiling / 2, z, bayDepth, ceiling, 0.25, iron)
    high.block(edge, 2.21, z, 0.29, 4.44, 0.32, gold)
    high.block(edge - side * 0.15, 2.22, z, 0.07, 3.9, 0.13, recess)
  }
  high.block(edge, 5.55, d, 0.65, 2.5, bayWidth, iron)
  for (let i = -4; i <= 4; i++) {
    base.block(edge - side * 0.59, 0.043, d + i * 0.72, 0.68, 0.022, 0.28, gold, 0.5)
    high.block(rear - side * 0.15, 2, d + i * 0.72, 0.09, 3.9, 0.08, 0xffbc53)
  }
  const panel = shutter(scene, edge, d, bayWidth, (-side * Math.PI) / 2, side < 0 ? "L" : "R")
  const lamp = new T.Mesh(new T.BoxGeometry(0.21, 0.17, bayWidth), new T.MeshBasicMaterial())
  lamp.position.set(edge - side * 0.21, 0.13, zAt(d))
  scene.add(lamp)
  return (game, first) => {
    const here = game.section === room
    const warning = here && game.incoming?.doors.includes(port)
    const open = here && game.doorOpen(port)
    panel.visible = first && !open
    lamp.material.color.setHex(0x779299)
    if (open) {
      lamp.material.color.setHex(0xff5938)
    } else if (warning) {
      lamp.material.color.setHex(Math.sin(game.time * 21) > 0 ? 0xffc333 : 0xff7721)
    }
    panel.material.color.setHex(warning ? 0xffbd68 : 0xffffff)
  }
}

export function buildOrgan(scene) {
  scene.background = new T.Color(0x122637)
  const sun = new T.DirectionalLight(0xfff0d7, 1.9)
  sun.castShadow = true
  sun.shadow.mapSize.set(1536, 1536)
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, far: 90, near: 0.1 })
  sun.shadow.normalBias = 0.018
  sun.shadow.bias = -0.0002
  const flash = new T.PointLight(0xffd24b, 0, 11)
  scene.add(sun, sun.target, flash, new T.HemisphereLight(0xe4f6ff, 0xa2b4c3, 1.95))
  const update = organLayout(scene)
  return (game, camera, mode, prefs) => {
    sun.position.set(game.eye.x - 13, 28, game.eye.z + 3)
    sun.target.position.set(game.eye.x, 0, game.eye.z - 6)
    flash.position.copy(game.storm.at)
    flash.position.y = 2.6
    flash.intensity = game.storm.flash * 165
    update(game, camera, mode, prefs)
  }
}

export function organLayout(scene, pavement) {
  const base = masonry()
  const high = masonry()
  const interior = new T.Group()
  const doors = []
  for (const [i, room] of halls.entries()) {
    buildFloor(base, room, halls[i + 1], scene, pavement)
    buildWalls(base, high, room, halls[i + 1])
    for (const bank of room.cover) {
      pipeBank(base, high, bank)
    }
    doors.push(airlock(scene, room, i))
    for (const port of room.ports) {
      doors.push(sideBay(scene, base, high, room, port))
    }
  }
  const energize = powerGrid(scene, interior, base, high)
  const signals = raySignals(scene)
  base.addTo(scene)
  high.addTo(interior)
  for (const piece of interior.children) {
    piece.castShadow = false
  }
  scene.add(interior)
  return (game, camera, mode, prefs) => {
    const first = mode === "first"
    signals(game, prefs.reduce || prefs.quiet)
    interior.visible = first
    if (first) {
      energize(game, prefs.reduce || prefs.quiet)
    }
    for (const update of doors) {
      update(game, first)
    }
  }
}

export function placeCamera(camera, game, mode) {
  const room = game.section
  if (mode === "title") {
    camera.position.set(room.center + 11, room.width * 0.45 + 12, zAt(room.start - 7))
    camera.lookAt(room.center - room.width * 0.23, 0, zAt(room.start + 8))
    return
  }
  const center = game.intermission ? game.eye.x : room.center
  const d = game.intermission ? game.d + 3 : (room.gate + room.back) / 2
  const height = Math.max(room.gate - room.back + 5, (room.width + 12) / camera.aspect)
  camera.position.set(center, height, zAt(d - 4.5))
  camera.lookAt(center, 0, zAt(d))
}
