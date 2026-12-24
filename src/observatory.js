import {
  pi,
  tau,
  sin,
  cos,
  piece as part,
  profile,
  rod,
  group,
  strip,
  fuse,
  sides,
  repeat,
  grid,
} from "./workshop.js"
const stone = 0xb9c8e5,
  shadow = 0x42577e,
  cream = 0xf3e4cc,
  brass = 0xca9545,
  sea = 0x0a6269,
  dark = 0x163452
const shaft = profile(
  [
    [0, 0],
    [0.87, 0],
    [0.87, 0.18],
    [0.78, 0.22],
    [0.78, 0.32],
    [0.72, 0.36],
    [0.64, 0.41],
    [0.63, 0.56],
    [0.56, 0.68],
    [0.5, 0.73],
    [0.5, 0.92],
    [0.56, 1],
    [0.56, 1.12],
    [0.46, 1.16],
    [0.42, 5.6],
    [0.5, 5.62],
    [0.5, 5.8],
    [0.58, 5.86],
    [0.7, 6.11],
    [0.8, 6.16],
    [0.8, 6.33],
    [0, 6.33],
  ],
  16,
)
export function column(o, x, y, z, h = 1) {
  part(o, shaft, stone, x, y, z, 1, h, 1)
  for (let j of [0.46, 1.02, 5.68, 6.14])
    part(
      o,
      "pole",
      brass,
      x,
      y + j * h,
      z,
      j > 6 ? 1.66 : j < 1 ? 1.37 : 1.15,
      0.12 * h,
      j > 6 ? 1.66 : j < 1 ? 1.37 : 1.15,
      0,
      0,
      0,
      1,
    )
  for (let i = 0; i < 10; i++)
    part(
      o,
      "pole",
      cream,
      x + 0.444 * cos(i * 0.628),
      y + 3.34 * h,
      z + 0.444 * sin(i * 0.628),
      0.065,
      h * 4.2,
      0.065,
    )
}
function arcade(o) {
  column(o, 3, 0, 0)
  column(o, -3, 0, 0)
  part(o, "cube", stone, 0, 9.53, 0, 6.02, 0.78, 1.45)
  part(o, "cube", shadow, 0, 9.92, 0, 6.02, 0.16, 1.67)
  part(o, "cube", sea, 0, 10.17, 0, 6.01, 0.31, 1.6)
  part(o, "cube", cream, 0, 10.46, 0, 6.03, 0.26, 2)
  for (let i = 0; i < 23; i++) {
    const r = (pi * (i + 0.5)) / 23
    part(
      o,
      "cube",
      i % 2 ? stone : cream,
      3 * cos(r),
      6.28 + 3 * sin(r),
      0,
      0.42,
      0.85,
      1.29,
      0,
      0,
      r - pi / 2,
    )
  }
  for (const s of sides) {
    part(o, "arc", brass, 0, 6.27, s * 0.66, 2.69, 2.69, 1)
    part(o, "gem", sea, -2.35, 8.92, s * 0.74, 0.78, 1.19, 0.52)
    part(o, "arc", cream, 0, 6.3, s * 0.71, 3.42, 3.42, 1.23)
  }
  part(o, "soft", shadow, 0, 9.18, 0, 0.74, 1.35, 1.91)
}
function tower(o, far = false) {
  part(o, "pole", stone, 0, 0, 0, 9, 17, 9)
  part(o, "disk", shadow, 0, 8, 0, 10, 1, 10)
  for (const y of far ? [5.9, 8, 15] : [-1, 5.45, 5.9, 7, 8, 14, 15])
    part(o, "disk", cream, 0, y, 0, 10.5, 0.35, 10.5)
  for (let j = 0; j < 10; j++) {
    const r = (j * tau) / 10
    part(o, "pole", stone, 4 * cos(r), 11, 4 * sin(r), 1, 6, 1)
    const balcony = group(o, 4.37 * cos(r), 2, 4.37 * sin(r))
    balcony.rotation.y = pi / 2 - r
    part(balcony, far ? "cube" : "soft", dark, 0, 0, 0, 1.4, 6, 0.28)
    if (far) continue
    zodiacWindow(balcony)
    part(balcony, "arc", brass, 0, 3, 0, 0.73, 0.98, 0.92)
    for (let s of sides) part(balcony, "pole", cream, s * 0.7, 0, 0.15, 0.17, 6.2, 0.17)
    for (let t of [-2.7, 0, 2.7]) part(balcony, "cube", stone, 0, t, 0, 2.14, 0.16, 1.22)
  }
  cupola(o, far)
}
export function orrery(root, m, x, y, z, size) {
  const dial = group(root, x, y, z)
  dial.scale.setScalar(size)
  for (let k of [1, 0.95, 0.8, 0.68]) part(dial, "wire", brass, 0, 0, 0, k, k, 1.65, 0, 0, 0, 1)
  for (let i = 0; i < 60; i++) {
    const t = (tau * i) / 60,
      large = i % 5 === 0
    part(
      dial,
      large ? "gem" : "cube",
      large ? dark : brass,
      0.885 * cos(t),
      0.885 * sin(t),
      0,
      large ? 0.081 : 0.014,
      large ? 0.22 : 0.1,
      0.04,
      0,
      0,
      t - pi / 2,
      1,
    )
  }
  for (let i = 0; i < 12; i++) {
    const t = (i * pi) / 6,
      f = group(dial, 0.69 * cos(t), 0.69 * sin(t), 0.018)
    f.rotation.z = t - pi / 2
    for (const s of sides)
      part(f, "feather", i % 2 ? sea : dark, 0.047 * s, 0, 0, 0.084, 0.197, 0.139, 0.25, 0.2, s * 0.4, 6)
    part(f, "gem", cream, 0, 0.097, 0.033, 0.059, 0.077, 0.019, 0, 0, 0, 4)
    part(f, "gem", brass, 0, 0.26, 0.047, 0.097, 0.181, 0.059, 0, 0, 0, 5)
  }
  fuse(dial, m)
  const inner = group(root, x, y, z)
  inner.scale.setScalar(size)
  for (const i of sides) {
    part(inner, "rim", sea, 0, 0, 0, 0.69, 0.69, 0.52, 0.85, i * 0.72, 0, 1)
    part(inner, "bead", brass, i * 0.65, 0, 0, 0.11, 0.11, 0.11, 0, 0, 0, 1)
  }
  part(inner, "bead", 0xff790b, 0, 0, 0, 0.44, 0.44, 0.44, 0, 0, 0, 2)
  for (let j = 0; j < 16; j++)
    part(
      inner,
      "spire",
      brass,
      0.32 * cos((j * pi) / 8),
      0.32 * sin((j * pi) / 8),
      0,
      0.058,
      0.24,
      0.06,
      0,
      0,
      (j * pi) / 8 - pi / 2,
      1,
    )
  for (let i = 0; i < 3; i++) part(inner, "wire", brass, 0, 0, 0, 0.222, 0.222, 0.6, 0.52 + i * 0.75, 0, 0, 5)
  fuse(inner, m)
  return (g) => {
    dial.rotation.z = g.sceneryTime * 0.12 + g.sceneryTime * 0.014
    inner.rotation.y = g.sceneryTime * 0.48
    inner.rotation.z = g.sceneryTime * 0.32
    dial.rotation.x = (g.signature ? 1 : 0) * Math.min(1, g.sceneryTime * 0.33) * 0.72 + g.passed * 0.44
  }
}
export function coast({ root, m, rng, motions }) {
  // The eastern shore is an open gulf, the west is a stepped acropolis.
  // Short galleries follow the water instead of enclosing it in a corridor.
  const buildings = [
    [-47, -4, 23, 1.6, 1.18, 1.6],
    [-52, -3, -4, 1.8, 1.91, 1.8],
    [-37, -4, -27, 1.1, 1.03, 1.1],
    [-55, -1, -39, 2.8, 1.46, 2.8],
    [-49, 0, -65, 0.84, 0.69, 0.84],
    [-57, -6, -76, 1.44, 0.83, 1.44],
    [37, -2, -81, 1.42, 1.16, 1.42],
    [29, -2, -89, 0.64, 0.88, 0.64],
    [54, -4, -38, 1.87, 1.42, 1.87],
    [42, -5, -2, 0.84, 1.17, 0.84],
    [59, -4, 16, 1.32, 0.61, 1.32],
    [34, -3, 36, 1.26, 1.84, 1.26],
    [21, -3, 35, 0.64, 1.05, 0.64],
    [-29, -1, 44, 1.6, 0.91, 1.6],
    [-15, -5, 36, 0.79, 0.96, 0.79],
    [21, -1, -104, 0.74, 0.58, 0.74],
  ]
  const arches = []
  for (const [x, z, k, a, n] of [
    [36, -38, 1.14, -0.52, 4],
    [-38, -34, 1.16, 1.2, 5],
    [-7, 29, 1.14, 0.14, 5],
    [41, -81, 1.16, -0.447, 3],
    [-23, -80, 0.73, -0.7, 4],
  ]) {
    for (let i = 0; i < n; i++) {
      const t = (i - (n - 1) * 0.5) * 6 * k
      arches.push([x + t * cos(a), -0.6, z - t * sin(a), k, k, k, 0, a])
    }
  }
  const halls = [
    [-8.7, -0.4, 7, 1, 1, 1, 0, pi / 2],
    [8.7, -0.4, 7, 1, 1, 1, 0, pi / 2],
  ]
  repeat(root, m, buildings, (o) => tower(o, true), false)
  repeat(root, m, arches, arcade, false)
  repeat(root, m, halls, arcade)
  repeat(
    root,
    m,
    [
      [34, -3, -20, 1.46, 1.14, 1.46],
      [-28, -4, -46, 1.27, 1.06, 1.27],
      [24, -0.4, -60, 0.78, 0.93, 0.78],
    ],
    tower,
  )
  cliffs(root, m, rng)
  motions.push(orrery(root, m, 14.3, 15.4, -82, 12.4))
  const o = group(root)
  const cradle = profile(
    [
      [4.83, -3],
      [4.78, 0.08],
      [4.04, 0.31],
      [3.55, 1.12],
      [3.54, 2.43],
      [4.22, 2.73],
      [4.12, 3.28],
      [3.67, 3.38],
      [0, 3.38],
    ],
    32,
  )
  part(o, cradle, shadow, 14.3, 0, -82)
  for (const s of sides) column(o, 14.3 + s * 12.36, -0.92, -82, 2.54)
  for (const s of sides)
    for (let i = 0; i < 1; i++) {
      const x = s * 8.14,
        z = 3.95 - i * 6
      const cloth = grid(18, 14, (u, v) => [
        x - s * (sin(u * pi) * 0.55 + 0.14 * sin(u * 27 + v)),
        10.7 - v * (3.49 + 1.12 * sin(u * pi) + 0.28 * sin(u * 21)),
        z + 4.7 * (u - 0.5),
      ])
      part(o, cloth, i % 2 ? 0x35275e : 0x114c5e, 0, 0, 0, 1, 1, 1, 0, 0, 0, 7)
      for (let j = 0; j <= 20; j++) {
        const u = j / 20
        const X = x - s * (sin(u * pi) * 0.55 + 0.14 * sin(u * 27 + 1)),
          Y = 10.7 - (3.49 + 1.12 * sin(u * pi) + 0.28 * sin(u * 21)),
          Z = z + 4.7 * (u - 0.5)
        part(o, "spire", brass, X, Y - 0.14, Z, 0.075, 0.37, 0.075, pi, 0, 0, 1)
        if (j % 5 === 0) part(o, "gem", cream, X, Y - 0.4, Z, 0.11, 0.43, 0.11, 0, 0, 0, 4)
      }
      rod(o, brass, [x, 10.7, z - 2.58], [x, 10.7, z + 2.58], 0.087, 1)
    }

  fuse(o, m)
  const spray = repeat(
    root,
    m,
    Array.from({ length: 150 }, () => [0, 0, 0]),
    (q) => part(q, "bead", 0x88e2ed, 0, 0, 0, 0.14, 0.47, 0.14, 0, 0, 0, 4),
    false,
  )
  const drops = Array.from({ length: 150 }, (_, i) => [
    i % 2 ? 6 : -6,
    rng() * 13,
    -10 - rng() * 7,
    rng() * 0.8 + 0.37,
  ])
  const obj = group(root)
  motions.push((g) => {
    drops.forEach(([x, y, z, s], i) => {
      let t = 13 - ((y + g.sceneryTime * 6) % 13)
      obj.position.set(x * (1.23 + 0.32 * sin((pi * t) / 13)), 0.46 + 12.3 - t, z)
      obj.scale.setScalar(s)
      obj.rotation.z = x * 0.095 * cos(t * 0.24)
      obj.updateMatrix()
      spray.setMatrixAt(i, obj.matrix)
    })
    spray.instanceMatrix.needsUpdate = true
  })
}

function zodiacWindow(o) {
  const glow = 0xffb656,
    lapis = 0x292749
  // Irregular stained glass lancets occupy separate voussoirs. The arch
  // is echoed in the pierced quatrefoil right under every cornice.
  for (let j = -1; j <= 1; j++) {
    const w = 0.353 - 0.04 * Math.abs(j)
    const light = grid(6, 4, (u, v) => {
      const k = u * 2 - 1
      return [
        j * 0.413 + 0.46 * w * k,
        -2.53 + v * (3.89 + 0.63 * (1 - Math.abs(k)) - 0.47 * Math.abs(j)),
        0.213,
      ]
    })
    part(o, light, j === 0 ? 0x57a0bb : 0xd39764, 0, 0, 0, 1, 1, 1, 0, 0, 0, 4)
    part(o, "pole", glow, j * 0.413, -0.23, 0.22, 0.048, 3.33 - 0.65 * Math.abs(j), 0.047, 0, 0, 0, 2)
    for (let i = 0; i < 6; i++) {
      const y = -2.22 + i * 0.547
      part(o, "gem", i % 2 ? glow : lapis, j * 0.413, y, 0.239, 0.281, 0.491, 0.095, 0, 0, 0, i % 2 ? 2 : 1)
    }
  }
  for (const s of sides) {
    const rail = strip(
      [
        [0.711 * s, -2.72, 0.2, 0.065],
        [0.711 * s, 0.41, 0.2, 0.072],
        [0.68 * s, 1.37, 0.2, 0.077],
        [0.426 * s, 2.063, 0.2, 0.079],
        [0.022 * s, 2.44, 0.2, 0.033],
      ],
      5,
    )
    part(o, rail, brass, 0, 0, 0, 1, 1, 1, 0, 0, 0, 5)
    for (let h of [-2.49, -0.763, 1.04]) part(o, "cube", brass, 0, h, 0.274, 1.34, 0.058, 0.052, 0, 0, 0, 1)
  }
  for (let j = 0; j < 7; j++) {
    const a = (j * tau) / 7
    part(
      o,
      "blade",
      j % 2 ? sea : glow,
      0.05 * cos(a),
      2.124 + 0.05 * sin(a),
      0.28,
      0.147,
      0.34,
      0.25,
      0,
      0,
      a - pi / 2,
      j % 2 ? 6 : 2,
    )
  }
  part(o, "gem", cream, 0, 2.1, 0.32, 0.16, 0.26, 0.09, 0, 0, 0, 6)
}

function cupola(o, far) {
  // A double shell, swelling out over the drum before tapering to a
  // crescent finial. Longitudinal seams follow the same meridian.
  const shape = (u, t) => {
    const a = u * tau,
      w = sin(0.39 * pi + 0.61 * pi * t)
    const r = (4.91 * w ** 1.76 + 0.267 * (1 - t)) * (1 + 0.039 * cos(16 * a))
    return [r * cos(a), 15.11 + t * 6.57, r * sin(a)]
  }
  part(o, grid(far ? 28 : MOBILE ? 48 : 80, far ? 7 : 16, shape), 0x16527a, 0, 0, 0, 1, 1, 1, 0, 0, 0, 6)
  const seam = strip(
    Array.from({ length: 10 }, (_, j) => [...shape(0, j / 9), 0.093]),
    4,
  )
  for (let j = 0; j < (far ? 8 : 16); j++) {
    const a = ((far ? 2 : 1) * j * pi) / 8
    part(o, seam, brass, 0, 0, 0, 1, 1, 1, 0, a, 0, 1)
    if (far) continue
    part(o, "gem", sea, 5 * cos(a), 15.267, 5 * sin(a), 0.621, 1.12, 0.716, 0, -a, 0.07, 5)
    part(o, "gem", 0x8dfaff, 5.36 * cos(a), 15.23, 5.36 * sin(a), 0.291, 0.381, 0.28, 0, -a, 0.12, 2)
    const b = group(o, 4.1 * cos(a), 17.72, 4.1 * sin(a))
    b.rotation.y = pi / 2 - a
    part(b, "feather", 0xdeb964, 0, -1.2, 0.78, 0.578, 2.36, 1.26, -0.39, 0, 0, 1)
  }
  part(o, "spire", brass, 0, 22.14, 0, 0.59, 2.93, 0.58, 0, 0, 0, 1)
  if (!far) {
    part(o, "rim", brass, 0, 22.52, 0, 1.07, 1.07, 1.15, 0, 0.27, 0.19, 1)
    part(o, "rim", brass, 0, 22.52, 0, 0.837, 0.837, 1.17, -0.5, 0.68, 0.6, 1)
    part(o, "bead", 0xffcd76, 0, 22.57, 0, 0.52, 0.52, 0.52, 0, 0, 0, 2)
  }
}

// The horizon is a sequence of overlapping, fractured sea stacks.
// A taper and three independent ridges keep the silhouette irregular.
function cliffs(root, m, rng) {
  const rocks = []
  for (const s of sides) {
    for (let i = 0; i < 13; i++) {
      const z = 27 - 10 * i + 5 * rng()
      const x = s * (53 + 33 * rng())
      const k = 9 + rng() * 18
      const height = (5 + 25 * rng()) * (0.62 + 0.5 * cos(i * 0.77 + s))
      rocks.push([x, -2, z, k, height + 7, k * 1.52, 0, rng() * 5, 0.24 * sin(i)])
    }
    for (let j = 0; j < 4; j++) {
      rocks.push([s * (9 + j * 12), -2, -108 + rng() * 6, 10 + 4 * rng(), 5 + 11 * rng(), 12, 0, rng()])
      rocks.push([s * (9 + j * 14), -2, 53 + rng() * 12, 11 + 11 * rng(), 8 + 22 * rng(), 10, 0, rng()])
    }
  }
  repeat(
    root,
    m,
    rocks,
    (o) => {
      const shape = grid(22, 14, (u, v) => {
        const a = u * tau
        const x =
          0.92 + 0.081 * sin(12 * a + 3 * v) + 0.117 * cos(5 * a - 1.43 * v) + 0.12 * sin(3 * a + 5 * v)
        const r = x * (1 - v) ** 0.62 * (1 - 0.343 * sin(v * pi))
        return [
          r * cos(a) - v * 0.32,
          v * (0.66 + 0.21 * sin(a * 2 - 4 * v) * (1 - v) + 0.02 * sin(7 * a)),
          r * sin(a) + v * 0.33,
        ]
      })
      part(o, shape, 0x131d44, 0, 0, 0)
      part(o, shape, 0x103256, 0.21, 0.18, 0, 0.523, 0.57, 0.51, 0, 0.94, 0.36)
    },
    false,
  )
}
