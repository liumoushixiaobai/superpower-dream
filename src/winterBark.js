import * as T from "three"
import { piece, grid, seed, pi, tau, sin, cos } from "./workshop.js"

// Bark is drawn once, not per tree. Thin long fissures follow thick
// cambium plates. Broken pale lenticels catch the reflected snow light.
function grain() {
  const canvas = document.createElement("canvas")
  const width = (canvas.width = MOBILE ? 256 : 512),
    height = (canvas.height = width * 2)
  const rng = seed(35841)
  const ctx = canvas.getContext("2d")
  ctx.scale(width / 512, height / 1024)
  ctx.lineCap = ctx.lineJoin = "round"
  ctx.fillStyle = "#603a3b"
  ctx.fillRect(0, 0, 512, 1024)
  function stroke(x, y, size, len, a, color) {
    ctx.strokeStyle = color
    ctx.lineWidth = size
    ctx.beginPath()
    ctx.moveTo(x, y)
    for (let j = 1; j <= 12; j++) {
      const t = j / 12
      ctx.lineTo(x + t * a + size * 0.32 * sin(8 * t) + 0.8 * (rng() - 0.5), y + t * len)
    }
    ctx.stroke()
  }
  for (let i = 0; i < 990; i++) {
    const x = rng() * 512,
      y = rng() * 1024 - 199
    const size = 2 + 12 * rng(),
      l = 46 + rng() * 341,
      a = (rng() - 0.5) * 24
    stroke(x, y, size, l, a, i % 3 ? "#2c192221" : "#bc815e2f")
    if (i % 3 === 0) stroke(x - size * 0.47, y, 1.1, l * 0.814, a, "#dda4883a")
    if (i % 2 === 0) stroke(x + size * 0.41, y + 4, 1.7, l * 0.777, a, "#2e192954")
  }
  for (let i = 0; i < 3300; i++) {
    const x = rng() * 512,
      y = rng() * 1024
    ctx.fillStyle = i % 4 ? "#27151d62" : "#ffcb9261"
    ctx.fillRect(x, y, 1.31 + rng() * 6.57, 0.5 + 1.6 * rng())
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = MOBILE ? 1 : 4
  return map
}

export function winterBark() {
  const bark = new T.MeshStandardMaterial({
    map: grain(),
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.84,
  })
  // Use the colour map for restrained bump detail. Both slots share
  // storage and are released by the world's normal disposeTree pass.
  if (!MOBILE) {
    bark.bumpMap = bark.map
    bark.bumpScale = 0.044
  }
  return bark
}

// One batch per grove. Unlike a generic tube the radius is interpolated
// in knot space, so limb collars actually meet the width of their parent.
export function grove(material) {
  const position = [],
    uv = [],
    color = [],
    index = []
  const axis = new T.Vector3(),
    right = new T.Vector3(),
    normal = new T.Vector3(),
    center = new T.Vector3()
  function stem(points, k, phase) {
    const curve = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)))
    const n = k === 0 ? (MOBILE ? 10 : 17) : k === 1 ? (MOBILE ? 6 : 9) : 5
    const h = (points.length - 1) * (k === 0 ? (MOBILE ? 4 : 6) : k === 1 ? 3 : 2)
    const offset = position.length / 3
    let depth = 0
    for (let j = 0; j <= h; j++) {
      const t = j / h,
        q = t * (points.length - 1),
        row = Math.min(Math.floor(q), points.length - 2)
      const f = q - row,
        r = points[row][3] + (points[row + 1][3] - points[row][3]) * f
      curve.getTangent(t, axis)
      const oldX = center.x,
        oldY = center.y,
        oldZ = center.z
      curve.getPoint(t, center)
      if (j) depth += Math.hypot(oldX - center.x, oldY - center.y, oldZ - center.z)
      if (!j) right.set(0, 0, 1)
      if (Math.abs(right.dot(axis)) > 0.987) right.set(1, 0, 0)
      normal.crossVectors(axis, right).normalize()
      right.crossVectors(normal, axis).normalize()
      const sweep = 0.41 * sin(5 * t + phase) + 0.109 * cos(14 * t + phase)
      const dk = Math.min(1, t * 19)
      for (let i = 0; i <= n; i++) {
        const a = (tau * i) / n
        const ridge = cos(5 * a + 2 * t + phase) + 0.373 * cos(9 * a - 7 * t)
        const knot = 0.047 * cos(4 * a - 16 * t + phase)
        const thickness = r * (1 + 0.063 * ridge + knot) * (k === 0 ? 1.147 : k === 1 ? 1.106 : 1)
        const x = cos(a + sweep),
          z = sin(a + sweep)
        const yNormal = x * right.y + z * normal.y
        position.push(
          center.x + thickness * (x * right.x + z * normal.x),
          center.y + thickness * yNormal,
          center.z + thickness * (x * right.z + z * normal.z),
        )
        uv.push(
          i / n + 0.013 * sin(9 * a + 5 * t),
          depth * (k === 0 ? 0.309 : 0.622) + 0.071 * cos(a * 3 + phase) + phase,
        )
        const tint =
          (0.76 + 0.213 * ridge + 0.307 * Math.max(0, yNormal)) * (k === 0 ? 1.05 : 0.781 + 0.223 * dk)
        color.push(tint, tint * 0.921, tint * (1 + 0.092 * x))
        const v = offset + j * (n + 1) + i
        if (i && j) index.push(v - n - 2, v - n - 1, v, v - n - 2, v, v - 1)
      }
    }
    // Sample the upper side of the bough, yielding an uneven bank of
    // snow that stops short of the windy outermost shoots.
    if (k !== 1) return
    const cap = grid(MOBILE ? 4 : 7, MOBILE ? 9 : 15, (u, v) => {
      const t = 0.067 + 0.819 * v,
        q = t * (points.length - 1),
        row = Math.floor(q),
        f = q - row
      const r = (points[row][3] + (points[row + 1][3] - points[row][3]) * f) * 1.11
      curve.getTangent(t, axis)
      curve.getPoint(t, center)
      right.set(axis.z, 0, -axis.x).normalize()
      normal.crossVectors(axis, right).normalize()
      const width = Math.max(0, sin(pi * v)) ** 0.39
      const a = (u - 0.5) * 1.946 * width + 0.114 * sin(7 * v + phase)
      const d = r * (0.894 + width * (0.511 + 0.122 * sin(13 * v + phase)) * sin(u * pi) ** 0.648)
      const b = d * sin(a),
        c = d * cos(a)
      return [
        center.x + right.x * b + normal.x * c,
        center.y + right.y * b + normal.y * c,
        center.z + right.z * b + normal.z * c,
      ]
    })
    return cap
  }
  function add(parent) {
    const g = new T.BufferGeometry()
    g.setAttribute("position", new T.Float32BufferAttribute(position, 3))
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2))
    g.setAttribute("color", new T.Float32BufferAttribute(color, 3))
    g.setIndex(index)
    g.computeVertexNormals()
    const mesh = new T.Mesh(g, material)
    mesh.receiveShadow = true
    mesh.castShadow = true
    parent.add(mesh)
  }
  return { stem, add }
}

// A natural fork begins beneath the crown. It bends away from the
// bridge centre and doubles back towards the existing umbrella of leaves.
export function forkTree(batch, wood, trunk, s, station, h) {
  const [x, y, z, r] = trunk[2]
  const flip = station % 2 ? -1 : 1
  const phase = s * (station + 0.337)
  const limb = [
    [x, y - 0.689, z, r * 0.481],
    [x + 0.119 * s, y + 0.431, z + 0.384 * flip, r * 0.772],
    [x - 0.376 * s, y + 1.26 * h, z + 0.812 * flip, r * 0.556],
    [x - 0.951 * s, y + 1.834 * h, z + 1.491 * flip, r * 0.399],
    [x - 1.211 * s, y + 2.471 * h, z + 1.976 * flip, r * 0.207],
    [x - 1.65 * s, y + 3.228 * h, z + 2.446 * flip, 0.021],
  ]
  const snow = batch.stem(limb, 1, phase)
  piece(wood, snow, 0xe9e3e7, 0, 0, 0)
  for (let f of [-1, 1]) {
    const [a, b, c] = limb[f > 0 ? 2 : 3]
    const shoot = [
      [a, b, c, 0.149],
      [a + f * 0.664, b + 0.414, c + 0.249 * flip, 0.117],
      [a + f * 0.951, b + 1.117, c + 0.632 * flip, 0.071],
      [a + f * 0.711, b + 1.667, c + 0.931 * flip, 0.017],
    ]
    batch.stem(shoot, 2, phase + f)
    // Snow also settles in the fork, rather than floating on the bark.
    piece(wood, "bead", 0xe9dfe9, a + f * 0.073, b + 0.147, c, 0.427, 0.158, 0.389, 0.311, 0, 0.231 * f)
  }
  return limb[limb.length - 1]
}
