import * as T from "three"
import { floorMesh } from "../architecture.js"
import { zAt } from "../../src/lands.js"
import { causeway, balcony, spanAt, lowPath, highPath, gallery, toMoon, ground } from "./level.js"

const teal = 0x127f83
const chalk = 0xf2f1e8
const bronze = 0xc67b26

// The cross-sections are shared with collision and the map. A repeated
// distance is a junction, where the raised path separates or rejoins.
function pavement(scene, rows, stone, raised, material) {
  const vertices = []
  const indices = []
  const grid = []
  const { block } = stone
  for (let i = 1; i < rows.length; i++) {
    const [from, left, right, h] = rows[i - 1]
    const [to, endLeft, endRight, endH] = rows[i]
    if (from === to) {
      continue
    }
    const start = vertices.length / 3
    vertices.push(left, h, zAt(from), right, h, zAt(from), endLeft, endH, zAt(to), endRight, endH, zAt(to))
    indices.push(start, start + 1, start + 2, start + 1, start + 3, start + 2)
    for (const [x1, x2] of [
      [left, endLeft],
      [right, endRight],
    ]) {
      const angle = Math.atan2(x1 - x2, to - from)
      const span = Math.hypot(to - from, x1 - x2)
      const slope = Math.atan2(endH - h, span)
      const x = (x1 + x2) / 2
      const d = (from + to) / 2
      const y = (h + endH) / 2
      const length = Math.hypot(span, endH - h)
      block(x, y - 4, d, 0.64, 8, length + 0.2, 0x78939e, angle, slope)
      block(x, y + 0.14, d, 0.56, 0.28, length + 0.12, chalk, angle, slope)
      block(x, y + 0.29, d, 0.2, 0.022, length, raised ? bronze : teal, angle, slope)
      const posts = Math.ceil(span / 5)
      for (let j = 0; j < posts; j++) {
        const u = j / posts
        const px = T.MathUtils.lerp(x1, x2, u)
        const pd = T.MathUtils.lerp(from, to, u)
        const py = T.MathUtils.lerp(h, endH, u)
        block(px, py + 0.37, pd, 0.58, 0.76, 0.58, 0x3b5e69, angle)
        block(px, py + 0.79, pd, 0.55, 0.1, 0.55, raised ? 0xffca63 : 0x78ffe5, angle)
      }
    }
    if (material) {
      continue
    }
    for (let d = from; d < to; d++) {
      const a = spanAt(rows, d + 0.00001)
      const b = spanAt(rows, d + 0.99999)
      if (d % 2 === 0) {
        grid.push(a.left, a.height + 0.009, zAt(d), a.right, a.height + 0.009, zAt(d))
      }
      const x0 = Math.ceil(Math.max(a.left, b.left) / 2) * 2
      for (let x = x0; x <= Math.min(a.right, b.right); x += 2) {
        grid.push(x, a.height + 0.009, zAt(d), x, b.height + 0.009, zAt(d + 1))
      }
    }
  }
  const slab = new T.BufferGeometry()
  slab.setAttribute("position", new T.Float32BufferAttribute(vertices, 3))
  slab.setIndex(indices)
  slab.computeVertexNormals()
  scene.add(floorMesh(slab, raised ? 0xe7c487 : 0xdde4e4, material))
  if (material) {
    return
  }
  const lines = new T.BufferGeometry()
  lines.setAttribute("position", new T.Float32BufferAttribute(grid, 3))
  scene.add(
    new T.LineSegments(lines, new T.LineBasicMaterial({ color: 0x42677c, transparent: true, opacity: 0.16 })),
  )
}

function waymarks(scene, path, color) {
  const positions = []
  const indices = []
  for (let j = 1; j < path.length; j++) {
    const [x, d] = path[j - 1]
    const [tx, td] = path[j]
    const length = Math.hypot(tx - x, td - d)
    const dx = (tx - x) / length
    const dd = (td - d) / length
    const count = Math.max(1, Math.round(length / 6))
    const point = (u, v) => {
      const px = x + dx * u + dd * v
      const pd = d + dd * u - dx * v
      positions.push(px, ground(pd, px) + 0.055, zAt(pd))
    }
    for (let i = 0; i < count; i++) {
      const u = ((i + 0.5) * length) / count
      for (const offset of [0, 0.56]) {
        for (const side of [-1, 1]) {
          const k = positions.length / 3
          point(u + offset, 0)
          point(u + offset - 0.51, side * 1.02)
          point(u + offset - 0.27, side * 1.02)
          point(u + offset + 0.24, 0)
          indices.push(k, k + 1, k + 2, k, k + 2, k + 3)
        }
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  scene.add(new T.Mesh(geometry, new T.MeshBasicMaterial({ color, side: T.DoubleSide })))
}

function dial(stone, x, d, radius) {
  const { block, place } = stone
  const band = new T.RingGeometry(0.975, 1, 96)
  for (const [size, color] of [
    [1, teal],
    [0.91, 0x879baf],
    [0.36, 0xc79a62],
  ]) {
    const r = radius * size
    place(band, x, 0.021, d, r, r, 1, color, 0, -Math.PI / 2)
  }
  for (let i = 0; i < 60; i++) {
    const theta = (Math.PI * i) / 30
    const major = i % 5 === 0
    const r = radius * (major ? 0.82 : 0.86)
    block(
      x + Math.sin(theta) * r,
      0.026,
      d + Math.cos(theta) * r,
      major ? 0.24 : 0.095,
      0.018,
      major ? radius * 0.14 : radius * 0.05,
      major ? teal : 0x899da7,
      -theta,
    )
  }
}

export function grounds(scene, stone, material) {
  pavement(scene, causeway, stone, false, material)
  pavement(scene, balcony, stone, true, material)
  dial(stone, 8, 16, 9.7)
  dial(stone, -21, 71, 13.2)
  dial(stone, 25, 135, 17.35)
  for (const path of [lowPath, gallery, toMoon]) {
    waymarks(scene, path, teal)
  }
  waymarks(scene, highPath.slice(1), bronze)
}
