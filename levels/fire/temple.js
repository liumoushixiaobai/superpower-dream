import * as T from "three"
import { zAt } from "../../src/lands.js"

const vermilion = 0xb93424
const lacquer = 0x681e21
const ink = 0x22334b
const jade = 0x286261
const gold = 0xe9aa4d
const stone = 0x697b8e
const snow = 0xf3f5ff
const lanternGold = 0xffc35d
const pillar = new T.CylinderGeometry(1, 1, 1, 12)
const globe = new T.SphereGeometry(1, 12, 9)
const point = new T.ConeGeometry(1, 1, 8)
const bell = new T.CylinderGeometry(0.6, 1, 1, 12)

// Sweep four curved tile surfaces from the upturned eaves to one ridge.
// Snow follows the same mesh from the second row up to keep the rim exposed.
function tiledRoof(firstRow) {
  const vertices = []
  const indices = []
  const corners = [
    [-1, 1],
    [1, 1],
    [1, -1],
    [-1, -1],
  ]
  const columns = 18
  const rows = 8
  for (const [i, start] of corners.entries()) {
    const end = corners[(i + 1) % 4]
    const base = vertices.length / 3
    for (let j = firstRow; j <= rows; j++) {
      const t = j / rows
      for (let k = 0; k <= columns; k++) {
        const u = k / columns
        const x = T.MathUtils.lerp(start[0], end[0], u)
        const z = T.MathUtils.lerp(start[1], end[1], u)
        const corner = Math.pow(2 * u - 1, 6)
        const y = t * (0.32 + t * 0.68) + corner * 0.31 * (1 - t) ** 2
        vertices.push(x * (1 - t * 0.51), y, z * (1 - t))
        if (j < rows && k < columns) {
          const a = base + (j - firstRow) * (columns + 1) + k
          const b = a + columns + 1
          indices.push(a, a + 1, b, b, a + 1, b + 1)
        }
      }
    }
  }
  const roof = new T.BufferGeometry()
  roof.setAttribute("position", new T.Float32BufferAttribute(vertices, 3))
  roof.setIndex(indices)
  roof.computeVertexNormals()
  return roof
}
const tiles = tiledRoof(0)
const roofSnow = tiledRoof(1)

function roof(m, x, y, d, width, depth, h, yaw = 0) {
  m.place(tiles, x, y, d, width / 2, h, depth / 2, ink, yaw)
  m.place(roofSnow, x, y + 0.105, d, width / 2, h, depth / 2, snow, yaw)
  m.block(x, y - 0.06, d, width * 0.84, 0.28, depth * 0.78, ink, yaw)
  m.block(x, y - 0.2, d, width * 0.8, 0.09, depth * 0.73, gold, yaw)
  m.block(x, y + h + 0.16, d, width * 0.54, 0.25, 0.35, ink, yaw)
  for (const sign of [-1, 1]) {
    const offset = sign * width * 0.269
    m.place(
      point,
      x + Math.cos(yaw) * offset,
      y + h + 0.5,
      d + Math.sin(yaw) * offset,
      0.21,
      0.76,
      0.21,
      gold,
    )
  }
}

function column(m, x, y, d, height, radius) {
  m.place(pillar, x, y + height / 2, d, radius, height, radius, vermilion)
  for (const [offset, scale, h, color] of [
    [0.23, 1.53, 0.46, stone],
    [0.54, 1.25, 0.14, gold],
    [height - 0.95, 1.08, 0.16, gold],
    [height - 0.32, 1.47, 0.54, jade],
  ]) {
    m.place(pillar, x, y + offset, d, radius * scale, h, radius * scale, color)
  }
}

export function lantern(m, x, y, d, size = 1) {
  m.place(globe, x, y, d, 0.39 * size, 0.52 * size, 0.39 * size, 0xfb5625)
  for (const sign of [-1, 1]) {
    m.place(pillar, x, y + sign * 0.44 * size, d, 0.26 * size, 0.12 * size, 0.26 * size, gold)
  }
  m.place(pillar, x, y - 0.74 * size, d, 0.046 * size, 0.58 * size, 0.046 * size, vermilion)
  m.place(pillar, x, y, d, 0.395 * size, 0.1 * size, 0.395 * size, lanternGold)
}

function tablet(scene, title, x, y, d, width, yaw) {
  const canvas = document.createElement("canvas")
  canvas.width = 768
  canvas.height = 256
  const pen = canvas.getContext("2d")
  pen.fillStyle = "#132939"
  pen.fillRect(0, 0, 768, 256)
  pen.strokeStyle = "#ffc968"
  pen.lineWidth = 12
  pen.strokeRect(8, 8, 752, 240)
  pen.lineWidth = 3
  pen.strokeRect(22, 22, 724, 212)
  pen.font = 'bold 151px "Songti SC", "STSong", serif'
  pen.fillStyle = "#ffd98b"
  pen.textBaseline = "middle"
  pen.textAlign = "center"
  pen.fillText([...title].join(" "), 384, 132)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const mesh = new T.Mesh(new T.PlaneGeometry(width, width / 3), new T.MeshBasicMaterial({ map }))
  mesh.rotation.y = yaw
  mesh.position.set(x, y, zAt(d))
  scene.add(mesh)
}

export function gate(scene, m, x, d, side, title) {
  const yaw = (-side * Math.PI) / 2
  const along = Math.cos(yaw)
  const across = Math.sin(yaw)
  const width = side ? 12 : 15
  const height = side ? 5.2 : 6.45
  for (const sign of [-1, 1]) {
    const offset = width * 0.34 * sign
    const px = x + offset * along
    const pd = d + offset * across
    column(m, px, 0, pd, height, 0.42)
    m.block(px, height - 0.91, pd, 1.74, 0.37, 1.55, vermilion, yaw)
    m.block(px, height - 0.55, pd, 2.45, 0.31, 1.95, jade, yaw)
    lantern(m, x + offset * 0.75 * along, height - 1.97, d + offset * 0.75 * across, 1.21)
  }
  m.block(x, height - 0.8, d, width * 0.91, 0.83, 0.87, lacquer, yaw)
  m.block(x, height - 1.26, d, width * 0.91, 0.15, 0.9, gold, yaw)
  m.block(x, height - 0.58, d, width * 0.93, 0.16, 0.9, vermilion, yaw)
  roof(m, x, height, d, width, 5.25, 2.1, yaw)
  tablet(scene, title, x + across * 0.51, height - 0.9, d - along * 0.51, 3.65, yaw)
}

export function pagoda(m, x, d, floors, width) {
  const step = 3.35
  for (let i = 0; i < floors; i++) {
    const w = width * (1 - i * 0.077)
    const y = i * step
    m.block(x, y + step / 2, d, w * 0.63, step, w * 0.63, lacquer)
    for (const sign of [-1, 1]) {
      m.block(x, y + 1.69, d + sign * w * 0.316, w * 0.58, 1.52, 0.08, lanternGold)
      m.block(x + sign * w * 0.316, y + 1.69, d, 0.08, 1.52, w * 0.58, lanternGold)
      for (let n = -2; n <= 2; n++) {
        m.block(x + n * w * 0.139, y + 1.6, d + sign * w * 0.32, 0.21, 2.7, 0.14, vermilion)
        m.block(x + sign * w * 0.32, y + 1.6, d + n * w * 0.139, 0.14, 2.7, 0.21, vermilion)
      }
    }
    roof(m, x, y + 2.8, d, w, w, 1.97)
  }
  const top = step * floors + 1.55
  m.place(point, x, top + 1.55, d, 0.43, 4.7, 0.43, gold)
  for (let i = 0; i < 4; i++) {
    const r = 0.69 - i * 0.1
    m.place(pillar, x, top + 0.65 * i, d, r, 0.15, r, ink)
  }
}

function incenseBurner(m, x, d) {
  const bronze = 0x375052
  m.block(x, 0.19, d, 2.94, 0.38, 2.94, stone)
  m.place(globe, x, 1.45, d, 1.39, 0.81, 1.39, bronze)
  m.place(pillar, x, 1.71, d, 1.43, 0.13, 1.43, gold)
  m.place(pillar, x, 2.05, d, 1.38, 0.23, 1.38, bronze)
  m.place(pillar, x, 2.17, d, 1.22, 0.06, 1.22, stone)
  for (const side of [-1, 1]) {
    for (const back of [-1, 1]) {
      m.place(pillar, x + side * 0.69, 0.86, d + back * 0.65, 0.16, 1.04, 0.16, bronze)
    }
    m.place(m.hoop, x + side * 1.35, 2, d, 0.52, 0.58, 1.8, gold)
  }
  for (const offset of [-0.22, 0, 0.22]) {
    m.place(pillar, x + offset, 2.93, d, 0.065, 1.52, 0.065, vermilion)
    m.place(globe, x + offset, 3.7, d, 0.08, 0.095, 0.08, lanternGold)
  }
}

export function greatHall(scene, m) {
  const x = 3
  for (let i = 0; i < 2; i++) {
    const y = i * 7.3
    const w = 34 - i * 8
    m.block(x, y + 3.51, 109, w - 5, 7.28, 12, lacquer)
    for (let n = -4; n <= 4; n++) {
      const px = x + (n * (w - 6)) / 8
      column(m, px, y, 100.9, 6.92, 0.51)
      if (n < 4) {
        const center = px + (w - 6) / 16
        m.block(center, y + 3.2, 102.88, (w - 6) / 8 - 0.32, 5.6, 0.23, ink)
        m.block(center, y + 3.63, 102.73, (w - 6) / 8 - 0.68, 3.8, 0.08, lanternGold)
        for (let j = -2; j <= 2; j++) {
          m.block(center + (j * (w - 6)) / 56, y + 3.63, 102.65, 0.083, 3.8, 0.12, lacquer)
        }
        m.block(center, y + 3.55, 102.61, 3, 0.13, 0.14, lacquer)
        lantern(m, center, y + 4.8, 100.8, 1.43)
      }
    }
    m.block(x, y + 6.6, 101, w - 2, 0.72, 1.2, vermilion)
    m.block(x, y + 6.06, 101, w - 1.8, 0.43, 1.3, jade)
    roof(m, x, y + 7.13, 106.7, w + 3, 18, 4.8)
  }
  incenseBurner(m, x - 8, 98.52)
  incenseBurner(m, x + 8, 98.52)
  tablet(scene, "鹿鸣殿", x, 6.03, 100.28, 5.6, 0)
}

export function templeBell(m, x, d) {
  for (const side of [-1, 1]) {
    column(m, x, 0, d + side * 2.7, 6, 0.31)
  }
  roof(m, x, 6.12, d, 9, 10, 2.2, Math.PI / 2)
  m.place(pillar, x, 5, d, 0.11, 2, 0.11, ink)
  m.place(bell, x, 3.1, d, 1.42, 2.69, 1.42, 0xba7b33)
  m.place(globe, x, 4.36, d, 0.89, 0.72, 0.89, gold)
  for (const y of [1.73, 2.13, 3.91]) {
    const r = 1.52 - (y - 1.73) * 0.25
    m.place(pillar, x, y, d, r, 0.14, r, gold)
  }
}
