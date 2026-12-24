import { cornice, keystone, portal, gallery, distantCrag } from "./winterJoinery.js"
import * as T from "three"
import { path, width, zAt, floor, spot } from "./lands.js"
import {
  group,
  grid,
  seed,
  profile,
  piece as p,
  sides,
  rod,
  strip,
  repeat,
  cos,
  sin,
  pi,
  tau,
  fuse,
} from "./workshop.js"
import { prefs } from "./ui.js"

const ebony = 0x261926,
  indigo = 0x333651,
  carmine = 0xb4261b,
  scarlet = 0xfb4621,
  paper = 0xffcf94,
  snow = 0xffeff1,
  stone = 0x847686,
  gold = 0xd19748,
  iron = 0x453344

// A hip-and-gable roof. Each side rises twice: from the hip to the ridge
// and from the field of barrel tiles into the lifted corner brackets.
export function eave(o, w, y, z = 0, near = false) {
  const roof = group(o, 0, y, z)
  if (!near) gallery(roof, w)
  const pos = (x, d, h = 0) => [
    x * w * (0.71 + 0.29 * d),
    w * (0.25 * (1 - d) ** 2 + (0.053 + 0.116 * d ** 2) * x ** 6) + h,
    w * d * 0.491,
  ]
  for (const sign of sides) {
    const side = group(roof)
    side.rotation.y = sign < 0 ? pi : 0
    const n = near ? (MOBILE ? 24 : 40) : MOBILE ? 7 : 11
    cornice(side, pos, n, near, w)
    p(
      side,
      grid(near ? n * 2 : n, near ? 7 : 4, (u, v) => pos(2 * u - 1, v)),
      indigo,
      0,
      0,
      0,
    )
    p(
      side,
      grid(n * 2, 1, (u, v) => pos(2 * u - 1, 1, -0.241 * v)),
      iron,
      0,
      0,
      0,
    )
    p(
      side,
      grid(n, near ? 4 : 3, (u, v) => pos(2 * u - 1, v, -0.238)),
      carmine,
      0,
      0,
      0,
      1,
      1,
      1,
      0,
      0,
      0,
      3,
    )
    // Raised ridge tiles and the edge where snow starts to slide off them.
    p(
      side,
      grid(near ? n * 3 : n * 2, near ? 6 : 3, (u, v) => {
        const x = u * 2 - 1
        return pos(
          x,
          0.011 + v * (0.69 + 0.155 * cos(x * 7) + 0.056 * sin(x * 17)),
          0.097 + 0.029 * cos(u * n * tau),
        )
      }),
      snow,
      0,
      0,
      0,
    )
    for (const s of sides) {
      const turn = Array.from({ length: 7 }, (_, j) => [...pos(s, j / 6, 0.121 + 0.37 * (j / 6) ** 5), 0.124])
      p(side, strip(turn, 6), ebony, 0, 0, 0)
      if (near) {
        const [x, b, d] = turn[turn.length - 1]
        const horn = strip(
          [
            [x - 0.39 * s, b - 0.34, d - 0.48, 0.151],
            [x, b, d, 0.16],
            [x + 0.21 * s, b + 0.4, d + 0.15, 0.126],
            [x + 0.17 * s, b + 0.66, d + 0.17, 0.082],
            [x - 0.07 * s, b + 0.78, d + 0.1, 0.008],
          ],
          7,
        )
        p(side, horn, gold, 0, 0, 0, 1, 1, 1, 0, 0, 0, 5)
        p(side, "pole", ebony, x, b - 1.32, d, 0.042, 1.87, 0.042)
        p(side, "urn", gold, x, b - 2.04, d, 0.42, 0.5, 0.42, pi, 0, 0, 5)
        p(side, "gem", paper, x, b - 2.39, d, 0.171, 0.276, 0.17)
        p(side, "blade", scarlet, x, b - 2.43, d, 0.14, 0.81, 0.26, pi, 0.14, 0.21, 7)
      }
    }
    if (near) {
      for (let j = 0; j <= n; j++) {
        const x = (2 * j) / n - 1
        const tile = grid(MOBILE ? 3 : 4, 6, (u, t) => {
          const [a, b, c] = pos(x, t, 0.01)
          return [a + 0.078 * cos(pi * u), b + 0.099 * sin(pi * u), c]
        })
        p(side, tile, iron, 0, 0, 0, 1, 1, 1, 0, 0, 0, 4)
        if (j % 2 === 0) {
          const rafter = grid(3, 5, (u, t, i) => {
            const [a, b, c] = pos(x, t, -0.212)
            return [a + (i < 2 ? -0.076 : 0.076), b - (i === 0 || i === 3 ? 0 : 0.154), c]
          })
          p(side, rafter, j % 8 ? iron : ebony, 0, 0, 0, 1, 1, 1, 0, 0, 0, 3)
        }
        const [a, b, c] = pos(x, 1, -0.038)
        p(side, "pole", j % 4 ? indigo : gold, a, b, c + 0.063, 0.19, 0.162, 0.19, pi / 2, 0, 0, 1)
        if (!MOBILE) p(side, "gem", gold, a, b, c + 0.145, 0.089, 0.112, 0.042, 0.1, 0, 0.24, 1)
      }
    } else {
      p(
        side,
        grid(n * 2, 2, (u, t) => pos(2 * u - 1, 0.861 + 0.146 * t, 0.018 + 0.075 * cos(u * tau * n))),
        iron,
        0,
        0,
        0,
      )
    }
  }
  const ridge = Array.from({ length: 11 }, (_, i) => [...pos((i - 5) / 5, 0, 0.093), 0.189])
  p(roof, strip(ridge, near ? 8 : 4), ebony, 0, 0, 0)
  if (near) {
    for (const s of sides) {
      const b = group(roof, s * w * 0.698, w * 0.308, 0)
      for (let j = 0; j < 8; j++)
        p(
          b,
          "feather",
          j % 2 ? gold : iron,
          s * 0.038 * j,
          0.093 * j,
          0,
          0.23,
          0.8 + 0.24 * cos(j * 0.86),
          0.72,
          0,
          0,
          -s * (0.27 + j * 0.14),
          5,
        )
    }
  }
}
function lintel(o) {
  for (let i = -3; i <= 3; i++) {
    const x = i * 1.766,
      y = 7.7
    const bracket = group(o, x, y, 0)
    for (const s of sides) {
      keystone(bracket, s)
      for (let j = 0; j < 3; j++) {
        p(
          bracket,
          "cube",
          j === 1 ? carmine : iron,
          0,
          0.27 * j,
          s * (0.62 + 0.24 * j),
          0.46 + 0.37 * j,
          0.27,
          0.46,
        )
        p(
          bracket,
          "cube",
          j === 1 ? gold : carmine,
          0,
          0.16 + 0.264 * j,
          s * (0.69 + 0.24 * j),
          0.21,
          0.204,
          1.54,
          0,
          0,
          0,
          3,
        )
      }
      for (const t of sides) {
        p(bracket, "cube", gold, t * 0.47, 0.62, s * 1.44, 0.49, 0.11, 0.21, 0, 0, t * 0.34, 1)
        p(bracket, "cube", carmine, t * 0.43, 1.03, s * 1.55, 0.16, 0.88, 0.12, 0, 0, -t * 0.76, 3)
      }
      p(bracket, "gem", gold, 0, 0.84, s * 1.67, 0.228, 0.273, 0.21, 0, 0, 0, 1)
      p(bracket, "cube", ebony, 0, 0.34, s * 1.52, 0.24, 0.29, 0.114)
    }
  }
  for (const s of sides) {
    p(o, "cube", iron, 0, 9.021, s * 1.62, 13.21, 0.207, 0.37)
    p(o, "cube", gold, 0, 9.233, s * 1.62, 13.32, 0.093, 0.41, 0, 0, 0, 1)
    for (const dx of [-0.17, -0.07, 0.07, 0.17])
      p(o, "cube", gold, dx, 8.007, s * 1.743, 0.047, 1.1, 0.046, 0, 0, s * 0.68, 1)
  }
}
const facets = MOBILE ? 10 : 16
const lampSkin = profile(
  [
    [0.12, 0.54],
    [0.28, 0.51],
    [0.39, 0.4],
    [0.43, 0.29],
    [0.44, 0],
    [0.43, -0.28],
    [0.4, -0.4],
    [0.29, -0.51],
    [0.12, -0.54],
  ],
  facets,
)
function lantern(o) {
  p(o, lampSkin, 0xfe5421, 0, 0, 0, 1, 1, 1, 0, 0, 0, 2)
  for (const a of sides) {
    p(o, "pole", ebony, 0, a * 0.541, 0, 0.53, 0.137, 0.53, 0, 0, 0, 3)
    p(o, "pole", gold, 0, a * 0.49, 0, 0.61, 0.054, 0.61, 0, 0, 0, 1)
    for (let k = 1; k <= 4; k++) {
      const h = 0.095 * k
      const r = h < 0.29 ? 0.446 - 0.035 * h : 0.436 - (h - 0.29) * (a > 0 ? 0.366 : 0.244)
      p(
        o,
        profile(
          [
            [r, h - 0.006],
            [r, h + 0.006],
          ],
          facets,
        ),
        carmine,
        0,
        0,
        0,
        1,
        a,
        1,
      )
    }
  }
  p(o, "pole", gold, 0, -0.727, 0, 0.046, 0.43, 0.046)
  p(o, "gem", gold, 0, -0.931, 0, 0.142, 0.18, 0.142, 0, 0, 0, 1)
  for (let j = -2; j <= 2; j++) {
    const silk = grid(1, 5, (u, t) => [
      (u - 0.5) * 0.091 * sin(pi * t) ** 0.317,
      0.036 - 0.579 * t,
      0.041 * sin(4 * t),
    ])
    p(o, silk, carmine, j * 0.026, -0.932, 0, 1, 0.833 + 0.211 * cos(j), 1, 0, 0.12, 0.081 * j, 7)
  }
  // Hand-painted plum blossoms follow the curvature of the paper.
  for (const s of sides) {
    const paint = (a, r, h = 0) => {
      const x = r * sin(a),
        y = r * cos(a)
      return [x, y, s * (Math.sqrt(0.454 ** 2 - x * x) - 0.034 * Math.abs(y) + h)]
    }
    p(
      o,
      grid(20, 1, (u, t) => paint(tau * u, 0.269 + t * 0.019)),
      ebony,
      0,
      0,
      0,
    )
    for (let j = 0; j < 5; j++) {
      const a = (j * tau) / 5
      p(
        o,
        grid(6, 1, (u, t) => paint(a + 0.437 * sin(pi * u) * (2 * t - 1), 0.024 + 0.227 * u)),
        ebony,
        0,
        0,
        0,
      )
      const [x, y, z] = paint(a, 0.104, 0.009)
      p(o, "gem", paper, x, y, z, 0.027, 0.057, 0.023, 0, 0, -a, 2)
    }
  }
}
export function carvedGate(o) {
  for (const s of sides) {
    p(o, "pole", carmine, s * 5.7, 4.8, 0, 1, 10.8, 1, 0, 0, s * 0.06, 3)
    for (const h of [0.31, 0.59, 1.02, 7.44, 7.78, 9.51]) {
      const r = h < 0.44 ? 1.56 : h < 0.81 ? 1.37 : 1.17
      p(o, "pole", h < 0.83 ? stone : ebony, s * (6 - h * 0.06), h, 0, r, 0.35, r, 0, 0, 0, 3)
      p(o, "pole", gold, s * (6 - h * 0.06), h + 0.169, 0, r + 0.025, 0.08, r + 0.025, 0, 0, 0, 5)
    }
    const lamp = group(o, s * 3.69, 6.18, 0)
    lamp.scale.setScalar(1.19)
    lantern(lamp)
    p(o, "pole", iron, s * 3.69, 7.04, 0, 0.06, 0.72, 0.058)
  }
  for (const h of [7.6, 9.3]) p(o, "cube", carmine, 0, h, 0, 15.99, 0.66, 1.3, 0, 0, 0, 3)
  portal(o)
  lintel(o)
  eave(o, 8.86, 9.7, 0, true)
}
export function stoneLamp(b) {
  const shaft = profile(
    [
      [0, -0.5],
      [0.362, -0.5],
      [0.378, -0.445],
      [0.276, -0.421],
      [0.273, -0.371],
      [0.196, -0.342],
      [0.16, -0.298],
      [0.131, -0.18],
      [0.171, -0.147],
      [0.289, -0.096],
      [0.316, -0.041],
      [0, -0.041],
    ],
    MOBILE ? 8 : 12,
  )
  p(b, shaft, stone, 0, 0, 0)
  const base = profile(
    [
      [0.373, -0.416],
      [0.383, -0.429],
      [0.389, -0.452],
      [0.351, -0.464],
    ],
    8,
  )
  p(b, base, iron, 0, 0, 0)
  const finial = profile(
    [
      [0.139, 0],
      [0.116, 0.031],
      [0.107, 0.057],
      [0.077, 0.061],
      [0.069, 0.097],
      [0.076, 0.117],
      [0.041, 0.176],
      [0, 0.218],
    ],
    10,
  )
  p(b, finial, 0x614754, 0, 0.357, 0, 0.811, 0.699, 0.811, 0, 0, 0, 5)
  for (let j = 0; j < 8; j++) {
    const g = group(b)
    g.rotation.y = (tau * (j + 0.5)) / 8
    for (let i of sides) {
      p(g, "cube", iron, i * 0.047, 0.157, 0.215, 0.011, 0.117, 0.021, 0, 0, i * 0.741, 3)
      p(g, "cube", 0x782a1a, 0, 0.088 + i * 0.068, 0.219, 0.187, 0.013, 0.018, 0, 0, 0, 3)
    }
    p(g, "gem", gold, 0, 0.109, 0.222, 0.024, 0.056, 0.016, 0, 0, 0, 1)
  }
  p(b, "pole", 0xff8c2d, 0, 0.088, 0, 0.44, 0.251, 0.436, 0, 0, 0, 2)
  for (let j = 0; j < 8; j++) {
    const a = (j * pi) / 4
    p(b, "cube", iron, 0.237 * sin(a), 0.082, 0.237 * cos(a), 0.039, 0.293, 0.044, 0, a, 0, 3)
  }
  const cap = profile(
    [
      [0, -0.031],
      [0.429, -0.041],
      [0.47, 0],
      [0.32, 0.054],
      [0.188, 0.107],
      [0.13, 0.165],
      [0, 0.189],
    ],
    6,
  )
  p(b, cap, indigo, 0, 0.239, 0)
  p(b, cap, snow, 0, 0.263, 0, 0.92, 0.89, 0.92)
  p(b, "bead", snow, 0, 0.481, 0, 0.105, 0.062, 0.107)
  p(b, "pole", iron, 0, -0.133, 0, 0.353, 0.023, 0.351)
  p(b, "pole", 0x9b6552, 0, -0.104, 0, 0.517, 0.018, 0.517, 0, 0, 0, 5)
}
export function prayer(o) {
  for (const s of sides) {
    p(o, "pole", carmine, 0.45 * s, 0, 0, 0.071, 1.09, 0.088, 0, 0, 0, 3)
    p(o, "spire", gold, 0.45 * s, 0.548, 0, 0.073, 0.093, 0.078, 0, 0, 0, 1)
    for (let y of [-0.415, 0.41]) p(o, "cube", ebony, 0, y, s * 0.11, 0.98, 0.046, 0.047, 0, 0, 0, 3)
  }
  for (let i = -2; i <= 2; i++) {
    const leaf = group(o, 0.164 * i, 0, 0)
    leaf.rotation.y = i % 2 ? 0.56 : -0.56
    // A plum branch crosses the reverse of the folding screen where the
    // unpainted backs used to be visible on the climb to the temple.
    const point = (t, offset = 0) => [
      -0.091 + 0.182 * t,
      0.093 * i - 0.081 + 0.166 * t + 0.026 * sin((i + t) * 3.127) + offset,
      -0.025,
    ]
    p(
      leaf,
      grid(10, 1, (u, v) => point(u, 0.012 * v)),
      iron,
      0,
      0,
      0,
      1,
      1,
      1,
      0,
      0,
      0,
      7,
    )
    for (let j = 0; j < 3; j++) {
      const [x, y, z] = point(0.227 + 0.25 * j)
      const q = group(leaf, x, y + 0.057 * sin(4 * j + i), z - 0.003)
      rod(leaf, ebony, [x, y, z], q.position.toArray(), 0.003, 7, "cube")
      for (let k = 0; k < 5; k++) {
        const a = (tau * k) / 5 + 0.691 * j
        p(q, "gem", carmine, -0.012 * sin(a), 0.012 * cos(a), 0, 0.018, 0.026, 0.004, 0, 0, a, 7)
      }
    }
    p(leaf, "cube", paper, 0, 0, 0, 0.215, 0.79, 0.043, 0, 0, 0, 7)
    for (let j = 0; j < 11; j++) {
      const x = j / 10
      p(
        leaf,
        "cube",
        j % 2 ? iron : ebony,
        -0.034 + 0.032 * sin(j * 0.57 + i),
        x * 0.64 - 0.31,
        0.024,
        0.011 + 0.008 * sin(j + i),
        0.071,
        0.004,
        0,
        0,
        0.36 * cos(j * 0.59 + i),
      )
      if (j % 2 === 0)
        p(leaf, "blade", carmine, 0.041, 0.24 * sin(i * 1.7), 0.027, 0.038, 0.094, 0.008, 0, 0, 1.26 * j, 7)
    }
  }
}
function processions({ root, m, motions }) {
  const poses = Array.from({ length: MOBILE ? 29 : 48 }, () => [0, 0, 0])
  const o = group(new T.Group())
  lantern(o)
  const mesh = fuse(o, m, false)
  const lights = new T.InstancedMesh(mesh.geometry, m, poses.length)
  lights.frustumCulled = false
  root.add(lights)
  const helper = new T.Object3D()
  let climb = 0,
    previous = -1
  motions.push((g) => {
    if (g.sceneryTime < previous) climb = 0
    if (previous >= 0)
      climb = T.MathUtils.clamp(
        climb + (g.fire ? 0.49 : -0.22) * T.MathUtils.clamp(g.sceneryTime - previous, 0, 0.1),
        0,
        1,
      )
    previous = g.sceneryTime
    const time = prefs.reduce ? 0 : g.sceneryTime
    let n = 0
    for (let i = 0; i < lights.instanceMatrix.count; i++) {
      const s = i % 2 ? 1 : -1,
        d = ((i * 3.79) % 84) - 2
      if (Math.abs(d - g.d) > 39) continue
      const phase = time * 0.71 + i * 1.37
      const u = s * (width(3, d) + 0.69 - 2.62 * climb) + 0.39 * sin(phase + 2 * climb)
      const y = 1.91 + 0.32 * sin(phase) + climb * (3.11 + 2.53 * (1 + sin(phase * 0.86)))
      helper.position.set(path(3, d) + u, floor(3, d, path(3, d) + u) + y, zAt(d) + climb * 0.69 * sin(phase))
      helper.rotation.set(0.13 * cos(phase), phase * 0.42, 0.18 * sin(phase))
      helper.scale.setScalar(0.51 + 0.23 * sin(3.82 * i))
      helper.updateMatrix()
      lights.setMatrixAt(n++, helper.matrix)
    }
    lights.instanceMatrix.needsUpdate = true
    lights.count = n
  })
}
function parapets({ root, m }) {
  const rand = seed(3319),
    arms = group(root)
  const caps = []
  for (let s of sides) {
    const side = (d, h = 0) => spot(3, d, s * (width(3, d) - 0.09), h)
    for (let i = 0; i < 43; i++) {
      const d = 2 * i - 5
      caps.push([...side(d, -0.11).toArray(), 0.91, 0.82, 0.91])
      if (i === 42) continue
      for (const [h, w, c] of [
        [0.4, 0.072, iron],
        [0.79, 0.094, carmine],
        [0.86, 0.06, snow],
      ]) {
        const a = side(d, h),
          b = side(d + 2, h)
        rod(arms, c, a.toArray(), b.toArray(), w, c === snow ? 0 : 3, "cube")
      }
    }
    for (let j = 0; j < (MOBILE ? 70 : 125); j++) {
      const d = rand() * 79,
        u = s * (width(3, d) - rand() ** 2 * 1.77)
      const k = rand() * 0.66 + 0.42
      const x = path(3, d) + u,
        ph = rand() * tau,
        ht = 0.14 + 0.08 * rand()
      const drift = grid(MOBILE ? 7 : 10, 4, (a, t) => {
        const r = k * (0.724 + 0.093 * cos(a * 3 * tau + ph)) * t
        const dx = x + r * cos(a * tau),
          dd = d + r * sin(a * tau)
        return [dx, floor(3, dd, dx) + k * (ht - 0.31 * t * t), zAt(dd)]
      })
      p(arms, drift, snow, 0, 0, 0)
    }
  }
  fuse(arms, m, false)
  repeat(
    root,
    m,
    caps,
    (o) => {
      p(o, "cube", stone, 0, 0.091, 0, 0.381, 0.45, 0.38)
      p(o, "cube", carmine, 0, 0.64, 0, 0.224, 0.73, 0.225, 0, 0, 0, 3)
      p(o, "cube", iron, 0, 1.16, 0, 0.323, 0.277, 0.328)
      p(o, "pole", gold, 0, 1.221, 0, 0.371, 0.068, 0.37, 0, 0, 0, 1)
      const cap = profile(
        [
          [0.093, -0.179],
          [0.077, -0.119],
          [0.141, -0.033],
          [0.141, 0.017],
          [0.084, 0.104],
          [0.096, 0.163],
        ],
        8,
      )
      p(o, cap, iron, 0, 1.39, 0)
      p(
        o,
        profile(
          [
            [0.082, -0.022],
            [0.117, 0.016],
            [0.089, 0.043],
            [0, 0.066],
          ],
          8,
        ),
        snow,
        0,
        1.53,
        0,
      )
    },
    false,
  )
}
export const summits = distantCrag
export function snowSanctuary(opts) {
  processions(opts)
  parapets(opts)
}
