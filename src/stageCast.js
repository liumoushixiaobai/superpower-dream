// The inhabitants of the mirror sea. Every shell has a dark opposite.
// The horizon is the join between the two halves of their bodies.
import {
  group,
  p,
  pi,
  tau,
  cos,
  sin,
  sides,
  oval,
  carve,
  coil,
  patch,
  vane,
  brush,
  flare,
  keel,
  braid,
  rim,
  ink,
  dusk,
  basalt,
  wax,
  mint,
  tide,
  gold,
  umber,
  moon,
  blue,
  rose,
} from "./actorSculpt.js"
const ivory = 0xfff5df,
  opal = 0xaab7de,
  glass = 0x0b3153,
  night = 0x131025,
  glow = 0x74edee
const n = (k) => (MOBILE ? Math.ceil(k * 0.57) : k)

function crescent(o, x, y, z, size, angle, c = gold) {
  const g = group(o, x, y, z)
  g.rotation.z = angle
  g.scale.setScalar(size)
  for (let s of sides)
    patch(
      g,
      c,
      4,
      n(29),
      (u, v) => {
        const a = (v - 0.5) * 5.231
        const b = sin(pi * v) ** 1.32
        return [(1 - 0.333 * b * u) * cos(a), (1 - 0.213 * b * u) * sin(a), s * 0.114 * b * sin(pi * u)]
      },
      1,
    )
  return g
}
function drop(o, c, x, y, z, r, tilt = 0, k = 6) {
  const g = group(o, x, y, z)
  g.rotation.z = tilt
  g.scale.setScalar(r)
  carve(
    g,
    c,
    [
      [-1, 0.003, 0.003],
      [-0.826, 0.315, 0.308],
      [-0.486, 0.447, 0.41],
      [-0.102, 0.392, 0.386],
      [0.454, 0.172, 0.193],
      [1, 0.009, 0.009],
    ],
    k,
    0,
    13,
  )
}
function ripple(o, r = 0.389, k = 2) {
  for (let j = 0; j < 3; j++) {
    const radius = r + j * 0.074
    const at = (u, v) => {
      const a = tau * u
      const d = radius + 0.018 * v + 0.017 * sin(4 * a + j)
      return [d * sin(a), 0.023 * sin(4 * a + 0.43 * j), d * cos(a)]
    }
    patch(o, j === 1 ? gold : mint, n(49), 1, at, j === 1 ? 1 : k)
  }
}

// A folding shell with a real hinge, two pleated interiors and a pearl
// in the mouth. The valves meet before the lunging clap.
function scallop({ body, joint }) {
  oval(body, glass, 0, -0.156, -0.268, 0.872, 0.612, 0.611, 0, 6)
  const pearl = joint(0, -0.044, 0.173, (o, { t, w, h }) => {
    o.position.y = -0.016 + 0.096 * sin(4 * t) - 0.063 * w
    o.position.z = 0.173 + 0.238 * w - 0.173 * h
    o.scale.setScalar(1 + 0.16 * w - 0.37 * h)
  })
  oval(pearl, ivory, 0, 0, 0, 0.577, 0.577, 0.577, 0, 6)
  crescent(pearl, 0, 0, 0.197, 0.261, 3.538)
  flare(pearl, 0.094, 0.093, 0.279, 0.086, gold)
  for (let s of sides) {
    const shell = joint(0, -0.158, -0.482, (o, { t, w, h }) => {
      o.rotation.x = -s * ((s > 0 ? 0.849 : 0.54) + 0.069 * sin(2 * t) + 0.52 * w - 0.55 * h)
      o.position.z = -0.482 + 0.428 * h
    })
    const at = (u, v, bias = 0) => {
      const a = (u - 0.5) * 2.224
      const r = 0.044 + v * (1.207 + 0.041 * cos(22 * pi * u) - 0.297 * (2 * u - 1) ** 2)
      const flute = 0.033 * cos(22 * pi * u) * v
      return [r * sin(a), s * (0.193 * sin(v * pi) ** 0.641 + 0.108 * v + flute + bias), r * cos(a)]
    }
    patch(shell, s < 0 ? night : ivory, n(88), n(13), at, 6)
    patch(shell, s < 0 ? moon : opal, n(88), n(13), (u, v) => at(u, v, -0.032), 4)
    for (let j = 0; j <= 11; j++) {
      const f = j / 11
      patch(shell, j % 2 ? gold : mint, 1, 11, (u, t) => at(f + 0.004 * u, t, 0.009), j % 2 ? 1 : 6)
      patch(shell, gold, 1, 11, (u, t) => at(f + 0.007 * u, t, -0.043), 1)
      if (j && j < 11) {
        const [x, y, z] = at(f, 0.884, 0.033)
        p(shell, "gem", j % 2 ? ivory : gold, x, y, z, 0.049, 0.052, 0.083, 0.198, 0, 0, 1)
      }
    }
    for (let d of [0.842, 0.967]) {
      patch(shell, d > 0.9 ? gold : glass, n(88), 1, (u, t) => at(u, d + 0.026 * t, 0.011), 1)
      patch(shell, d > 0.9 ? gold : mint, n(88), 1, (u, t) => at(u, d + 0.025 * t, -0.043), 1)
    }
    patch(shell, gold, n(88), 1, (u, t) => at(u, 1, -0.032 * t), 1)
    const silk = joint(0.413 * s, -0.18, -0.24, (o, { w, h, t }) =>
      o.rotation.set(0.195 * sin(t * 3 + s), 0.3 * w, 0.113 * s * cos(4 * t) + 0.44 * s * h),
    )
    for (let j = 0; j < 4; j++) {
      vane(
        silk,
        j % 2 ? moon : opal,
        (v, u, q) => [
          s * (0.248 * sin(4 * v) + 0.143 * v + j * 0.05 + 0.073 * u),
          -0.757 * v + 0.183 * u,
          0.019 + 0.107 * q - 0.411 * j * v + 0.142 * sin(6 * v + j),
        ],
        7,
        j % 2 ? 0 : gold,
      )
    }
  }
}

// The bird folds its inner and outer primaries together on the downbeat.
// Tail streamers sweep below the waterline, forming a second fork.
function swallow({ body, joint }) {
  keel(
    body,
    night,
    [
      [-0.949, 0.022, 0.024, 0.023],
      [-0.592, 0.104, 0.082, 0.012],
      [-0.267, 0.23, 0.179, -0.041],
      [0.094, 0.247, 0.231, -0.068],
      [0.336, 0.159, 0.167, 0.029],
      [0.462, 0.182, 0.176, 0.11],
      [0.59, 0.096, 0.129, 0.119],
      [0.646, 0.003, 0.007, 0.08],
    ],
    4,
    22,
  )
  keel(
    body,
    ivory,
    [
      [-0.514, 0.041, 0.037, -0.061],
      [-0.118, 0.199, 0.144, -0.137],
      [0.182, 0.227, 0.139, -0.123],
      [0.428, 0.157, 0.11, -0.009],
      [0.553, 0.063, 0.062, 0.057],
      [0.608, 0.006, 0.011, 0.066],
    ],
    6,
  )
  keel(
    body,
    gold,
    [
      [0.481, 0.097, 0.045, 0.073],
      [0.624, 0.081, 0.038, 0.065],
      [0.858, 0.002, 0.002, 0.039],
    ],
    1,
    12,
  )
  for (const s of sides) {
    brush(
      body,
      s > 0 ? glow : gold,
      (t) => [s * (0.051 + 0.136 * t), 0.141 + 0.049 * t, 0.622 - 0.161 * t ** 1.571],
      0.024,
      2,
    )
    for (let j = 0; j < 5; j++)
      vane(
        body,
        j % 2 ? glass : ink,
        (t, u, h) => [
          s * (0.107 + 0.034 * u + 0.014 * j),
          0.118 + 0.077 * u + 0.191 * t - 0.039 * j,
          0.497 - 0.419 * t + 0.032 * h,
        ],
        6,
        j % 3 ? 0 : gold,
      )
    const wing = joint(s * 0.143, 0.014, -0.077, (o, { w, h, t }) => {
      const beat = sin(8 * t + 0.051 * s)
      o.rotation.set(
        0.151 * cos(t * 8) + 0.36 * w,
        0.197 * s * cos(8 * t) + 0.44 * s * h,
        s * (0.102 + 0.629 * beat + 0.447 * w - 0.366 * h),
      )
    })
    const leading = s > 0 ? ivory : night
    coil(
      wing,
      leading,
      [
        [0, 0, 0, 0.133],
        [s * 0.443, 0.139, 0.071, 0.107],
        [s * 0.799, 0.237, 0.172, 0.078],
        [s * 1.463, 0.579, -0.481, 0.013],
      ],
      6,
    )
    for (let j = 0; j < 16; j++) {
      const q = j / 15
      const a = (t, u, h) => [
        s * (0.613 * q + 0.094 + (1.021 - 0.81 * (1 - q)) * t + 0.093 * u),
        0.344 * q * t + 0.217 * q + 0.047 * u + 0.082 * h + 0.082 * t ** 3,
        0.136 * q - 0.034 + (0.138 + 0.09 * q) * u - t * (0.816 - 0.119 * q) + 0.092 * h,
      ]
      vane(wing, j % 6 ? leading : s > 0 ? opal : glass, a, 6, j % 2 ? 0 : gold, 13)
      vane(
        wing,
        j % 3 ? mint : gold,
        (t, u, h) => a(0.724 + 0.222 * t, u * 0.263, h + 0.133),
        j % 3 ? 6 : 1,
        0,
        5,
      )
    }
    for (let j = 0; j < 8; j++) {
      const q = j * 0.124
      vane(
        wing,
        s > 0 ? moon : dusk,
        (t, u, h) => [
          s * (0.081 + 0.777 * q + 0.322 * t + 0.081 * u),
          0.029 + 0.249 * q + 0.139 * h,
          0.093 + 0.114 * q - 0.381 * t + 0.082 * u,
        ],
        6,
        gold,
      )
    }
    const tail = joint(s * 0.013, 0.031, -0.619, (o, { t, h, w }) =>
      o.rotation.set(0.21 * cos(4 * t) + 0.441 * w, s * (0.267 + sin(4 * t) * 0.11 + 0.51 * h), 0.124 * s),
    )
    for (let j = 0; j < 3; j++)
      vane(
        tail,
        j === 1 ? gold : leading,
        (t, u, h) => [
          s * (0.243 * t + 0.056 * j + 0.069 * u + 0.119 * sin(6 * t)),
          0.104 * h - 0.529 * t + 0.123 * u + 0.198 * sin(t * 7),
          -1.237 * t + 0.241 * j * t,
        ],
        6,
      )
  }
}

// The tide looks out through a lens of concentric shell crescents.
// Rather than scaling the whole eye, the eyelids close over a curved iris.
function eye({ body, joint }) {
  oval(body, ivory, 0, 0.132, 0, 1.332, 0.733, 0.708, 0, 6)
  for (let s of sides) {
    const lid = joint(0, 0.132, 0.016, (o, { w, t, h }) => {
      const blink = Math.max(0, sin(t * 2)) ** 48 * (1 - w)
      o.rotation.x = -s * (0.181 + 0.206 * w - 0.55 * blink - 0.42 * h)
    })
    const at = (u, v, d = 0) => {
      const a = u * 2 - 1
      const b = sin(pi * u)
      return [
        0.914 * a,
        s * (b * (0.292 + 0.168 * v) + 0.172 * a * a + 0.049 * v),
        0.217 + 0.139 * b + 0.063 * sin(v * pi) + d,
      ]
    }
    patch(lid, s > 0 ? night : glass, 28, 6, at, 6)
    patch(lid, gold, 28, 1, (u, v) => at(u, 0.103 * v, 0.011), 1)
    for (let j = 0; j < 17; j++) {
      const a = (j - 8) / 8
      const [x, y, z] = at(j / 16, 1)
      vane(
        lid,
        j % 2 ? ink : gold,
        (t, u, h) => [
          x + 0.163 * a * t + 0.049 * u,
          y + s * t * (0.113 + 0.219 * (1 - a * a)) + 0.063 * a * u,
          z + 0.063 * h - 0.279 * t,
        ],
        j % 2 ? 4 : 1,
      )
    }
    const orbit = joint(0, 0.151, -0.194, (o, { t, w, h }) => {
      o.rotation.z = s * (t * 0.38 + w * 1.11 + 0.21 * h)
      o.rotation.y = s * (0.123 + 0.347 * sin(2 * t))
    })
    crescent(orbit, 0, 0, 0, s > 0 ? 0.873 : 0.724, (pi * s) / 2, s > 0 ? moon : gold)
    for (let j = 0; j < 14; j++) {
      const a = (j - 6.5) * 0.227
      flare(
        orbit,
        0.868 * sin(a),
        0.868 * cos(a) * s,
        0.062,
        j % 3 ? 0.023 : 0.054,
        j % 3 ? mint : gold,
        j % 3 ? 1 : 2,
      )
    }
    const silver = joint(0.251 * s, -0.282, 0.087, (o, { t }) => (o.rotation.z = 0.127 * cos(3 * t + s)))
    drop(silver, opal, 0, -0.197, 0, 0.223)
    drop(silver, gold, -0.174 * s, -0.373, 0, 0.154)
  }
  const iris = joint(0, 0.133, 0.318, (o, { t, w, h }) => {
    o.position.x = 0.174 * sin(2 * t) * (1 - w)
    o.position.z = 0.318 - 0.137 * h
    o.scale.x = 1 - 0.43 * w + 0.199 * h
  })
  oval(iris, night, 0, 0, 0, 0.615, 0.616, 0.251)
  oval(iris, tide, 0, 0, 0.072, 0.551, 0.553, 0.152, 0, 6)
  for (let j = 0; j < 63; j++) {
    const a = (tau * j) / 63
    const g = group(iris)
    g.rotation.z = a
    vane(
      g,
      j % 4 ? glow : gold,
      (t, u, h) => [0.011 * u, 0.104 + 0.151 * t, 0.156 - 0.051 * t * t + 0.014 * h],
      j % 4 ? 6 : 1,
      0,
      5,
    )
  }
  oval(iris, ink, 0, 0, 0.146, 0.179, 0.511, 0.087)
  flare(iris, 0.053, 0.063, 0.199, 0.06, ivory)
  flare(iris, -0.067, 0.109, 0.201, 0.037, ivory)
}

// Water grows upwards into an inverted cruet. Twin streams are drawn
// through the neck as the stopper lifts and exposes the mouth.
function bottle({ body, joint }) {
  const flask = [
    [-0.672, 0.097, 0.096],
    [-0.53, 0.127, 0.131],
    [-0.383, 0.141, 0.153],
    [-0.288, 0.337, 0.323],
    [-0.117, 0.459, 0.431],
    [0.143, 0.491, 0.449],
    [0.329, 0.44, 0.414],
    [0.478, 0.337, 0.338],
    [0.62, 0.193, 0.183],
    [0.693, 0.047, 0.044],
  ]
  carve(body, dusk, flask, 6, 0.144, 42)
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12,
      g = group(body)
    g.rotation.y = a
    vane(
      g,
      i % 2 ? ivory : glass,
      (t, u, h) => [0.123 * u, -0.41 + 0.998 * t, 0.173 + 0.301 * sin(t * pi) ** 0.711 + 0.094 * h],
      6,
      gold,
      17,
    )
    const q = 0.318
    brush(g, tide, (t) => [q * sin(t * pi), 0.408 - 0.613 * t, 0.431 + 0.084 * sin(pi * t)], 0.021)
    drop(g, i % 2 ? gold : glow, 0, 0.119, 0.566, 0.101, 0, i % 2 ? 1 : 2)
  }
  for (const [y, r] of [
    [-0.624, 0.198],
    [-0.422, 0.171],
    [0.538, 0.327],
  ]) {
    p(body, "pole", gold, 0, y, 0, 2 * r, 0.052, 2 * r, 0, 0, 0, 1)
  }
  const lip = joint(0, 0.618, 0.002, (o, { t, w, h }) => {
    o.position.y = 0.618 + 0.05 * sin(t * 4) + 0.327 * w - 0.113 * h
    o.rotation.y = t * 2 + w * 3
  })
  carve(
    lip,
    gold,
    [
      [-0.054, 0.226, 0.222],
      [0, 0.258, 0.258],
      [0.077, 0.123, 0.128],
      [0.197, 0.116, 0.117],
      [0.251, 0.199, 0.197],
      [0.284, 0.183, 0.191],
    ],
    1,
    0.103,
  )
  drop(lip, moon, 0, 0.492, 0, 0.303)
  for (let i = 0; i < 5; i++) {
    const g = group(lip)
    g.rotation.y = (tau * i) / 5
    coil(
      g,
      mint,
      [
        [0, 0.181, 0.071, 0.022],
        [0, 0.317, 0.273, 0.043],
        [0, 0.521, 0.214, 0.021],
        [0, 0.73, 0.025, 0.004],
      ],
      6,
    )
  }
  for (let s of sides) {
    const surge = joint(0, -0.618, 0, (o, { t, w, h }) => {
      o.rotation.y = s * (0.7 * t + 2 * w)
      o.scale.setScalar(1 + 0.164 * w - 0.209 * h)
    })
    for (let j = 0; j < 4; j++) {
      const r = 0.659 + 0.079 * j
      const g = group(surge)
      g.rotation.y = j * 0.203
      vane(
        g,
        j % 2 ? mint : moon,
        (t, u, h) => [
          s * r * sin(t * pi) ** 0.71 + 0.109 * u,
          0.012 + 1.735 * t - 0.518 * sin(4 * t),
          0.379 * sin(8 * t) + 0.086 * h - 0.046 * j,
        ],
        6,
        j === 0 ? gold : 0,
        25,
      )
      for (let i = 1; i <= 3; i++) {
        const t = 0.124 + 0.177 * i + 0.032 * j
        drop(
          g,
          j % 2 ? mint : moon,
          s * (r + 0.14) * sin(t * pi) ** 0.71,
          0.012 + 1.735 * t - 0.518 * sin(4 * t),
          0.379 * sin(8 * t),
          0.029 + 0.021 * i,
          -s * 0.356,
        )
      }
    }
  }
  const floor = group(body, 0, -1.073, 0)
  ripple(floor)
}

// An origami doe on four articulated stilts. The arcs circling her face
// reverse on the charge, suggesting a reflection falling out of step.
function doe({ body, joint, height }) {
  keel(
    body,
    night,
    [
      [-0.718, 0.018, 0.043, 0.044],
      [-0.551, 0.159, 0.161, 0.034],
      [-0.37, 0.184, 0.188, 0.018],
      [-0.109, 0.191, 0.158, 0.047],
      [0.118, 0.222, 0.214, 0.041],
      [0.338, 0.144, 0.203, 0.084],
      [0.452, 0.049, 0.068, 0.121],
    ],
    6,
    12,
  )
  const head = joint(0, 0.146, 0.203, (o, { t, speed, w, h }) => {
    o.rotation.x = 0.092 * sin(5 * t) + 0.093 * speed + 0.381 * w + 0.629 * h
    o.rotation.z = 0.071 * sin(4 * t)
  })
  carve(
    head,
    ivory,
    [
      [-0.111, 0.124, 0.139, 0],
      [0.091, 0.147, 0.151, 0.037],
      [0.268, 0.098, 0.132, 0.115],
      [0.416, 0.106, 0.167, 0.147],
      [0.505, 0.091, 0.096, 0.143],
    ],
    6,
    0.031,
    12,
  )
  keel(
    head,
    glass,
    [
      [0.018, 0.077, 0.066, 0.523],
      [0.093, 0.138, 0.112, 0.515],
      [0.246, 0.127, 0.134, 0.496],
      [0.357, 0.083, 0.089, 0.448],
      [0.427, 0.046, 0.051, 0.437],
      [0.48, 0.029, 0.021, 0.428],
    ],
    6,
    11,
  )
  for (let s of sides) {
    vane(
      head,
      s > 0 ? moon : night,
      (t, u, h) => [
        s * (0.092 + 0.293 * t + 0.069 * u),
        0.566 + 0.116 * t + 0.095 * u,
        0.174 + 0.066 * h - 0.137 * t,
      ],
      6,
      gold,
    )
    brush(head, gold, (t) => [s * (0.044 + 0.095 * t), 0.507 + 0.047 * t, 0.355 - 0.165 * t], 0.025, 2)
    for (let j = 0; j < 4; j++) {
      const g = group(head, s * 0.102, 0.543, 0.095)
      g.rotation.z = -s * (0.314 + j * 0.211)
      const c = j % 2 ? ivory : gold
      coil(
        g,
        c,
        [
          [0, 0, 0, 0.036],
          [s * 0.048, 0.193, 0.019, 0.028],
          [-s * 0.149, 0.426, -0.187, 0.019],
          [s * 0.041, 0.631, -0.417, 0.001],
        ],
        j % 2 ? 6 : 1,
      )
      flare(g, s * 0.041, 0.631, -0.417, 0.029, c)
    }
    for (let j = 0; j < 8; j++)
      vane(
        body,
        j % 2 ? moon : opal,
        (t, u, h) => [
          s * (0.163 + 0.129 * h + 0.063 * u),
          0.112 - 0.229 * t + 0.082 * u,
          0.224 - 0.084 * j - 0.318 * t,
        ],
        6,
        j % 3 ? 0 : gold,
      )
    for (let f of sides) {
      const z = f * 0.314
      const leg = joint(s * 0.124, 0.038, z, (o, { t, w, h, speed }) => {
        const run = s * sin(11 * t + f * 1.294)
        o.rotation.x = run * 0.57 * speed - f * (0.295 * w + 0.611 * h)
        o.position.y = 0.038 + 0.089 * speed * Math.max(run, 0)
      })
      const bottom = -height - 0.029
      coil(
        leg,
        f === s ? ivory : night,
        [
          [0, 0.063, 0, 0.079],
          [0, -0.173, -f * 0.098, 0.082],
          [0.024 * s, -0.323, 0.109 * f, 0.043],
          [0, bottom + 0.114, 0.018 * f, 0.021],
          [0, bottom, 0.112, 0.011],
        ],
        6,
      )
      drop(leg, gold, 0.024 * s, -0.318, 0.112 * f, 0.068)
      coil(
        leg,
        ink,
        [
          [0, bottom + 0.076, 0.047, 0.038],
          [0, bottom + 0.021, 0.113, 0.041],
          [0, bottom + 0.014, 0.172, 0.011],
        ],
        1,
      )
    }
    const flags = joint(
      s * 0.029,
      0.086,
      -0.517,
      (o, { t, speed }) => (o.rotation.z = s * (0.287 + 0.25 * speed + 0.162 * sin(6 * t))),
    )
    for (let i = 0; i < 4; i++)
      vane(
        flags,
        i % 2 ? moon : mint,
        (t, u, h) => [
          s * 0.189 * t + 0.035 * u,
          0.35 * sin(t * pi) + 0.118 * u - 0.074 * i * t,
          -0.711 * t + 0.059 * h,
        ],
        7,
      )
  }
}

// A stranded colossus carries the stairs that once led to dry land.
function atlas({ body, joint, height }) {
  carve(
    body,
    night,
    [
      [-0.613, 0.334, 0.254],
      [-0.437, 0.367, 0.231],
      [-0.28, 0.231, 0.233],
      [-0.109, 0.329, 0.273],
      [0.125, 0.481, 0.314],
      [0.318, 0.624, 0.309],
      [0.452, 0.419, 0.241],
      [0.571, 0.219, 0.174],
    ],
    5,
    0.096,
    16,
  )
  const weight = joint(0, 0.354, -0.172, (o, { t, w, h }) => {
    o.rotation.z = 0.043 * sin(4 * t) - 0.171 * w + 0.134 * h
    o.position.y = 0.354 + 0.276 * w - 0.341 * h
  })
  for (let j = 0; j < 4; j++) {
    const k = 0.483 + j * 0.156
    carve(
      weight,
      j % 2 ? opal : ivory,
      [
        [j * 0.127 - 0.084, k - 0.221, 0.264],
        [j * 0.127, k, 0.448],
        [j * 0.127 + 0.086, k + 0.031, 0.523],
      ],
      6,
      0.32,
      15,
    )
  }
  for (let j = 0; j < 13; j++) {
    const a = j * 0.237
    p(
      weight,
      "cube",
      j % 4 ? ivory : gold,
      0.669 * cos(a),
      0.509 + 0.046 * j,
      -0.371 * sin(a),
      0.418,
      0.083,
      0.174,
      0.023,
      a,
      0,
      4,
    )
  }
  crescent(weight, 0, 0.979, -0.138, 0.476, 2.513)
  for (let j = 0; j < 13; j++) {
    const x = 0.764 * cos(j * 2.4)
    drop(weight, j % 2 ? gold : mint, x, 0.384 - 0.271 * sin(j), -0.396, 0.193, j * 0.166)
  }
  const mask = group(body, 0, 0.271, 0.364)
  carve(
    mask,
    ivory,
    [
      [-0.22, 0.038, 0.044, 0.121],
      [-0.163, 0.161, 0.127, 0.085],
      [-0.044, 0.197, 0.188, 0.024],
      [0.128, 0.218, 0.171],
      [0.209, 0.093, 0.076],
    ],
    4,
    0.019,
    12,
  )
  for (let s of sides) {
    brush(mask, night, (t) => [s * (0.014 + 0.161 * t), -0.048 + 0.073 * t, 0.223 - 0.063 * t * t], 0.057, 4)
    brush(mask, tide, (t) => [s * (0.014 + 0.161 * t), -0.048 + 0.073 * t, 0.237 - 0.063 * t * t], 0.016, 2)
    coil(
      mask,
      gold,
      [
        [s * 0.016, -0.173, 0.206, 0.006],
        [s * 0.087, -0.078, 0.211, 0.009],
        [s * 0.157, 0.068, 0.166, 0.011],
        [s * 0.297, 0.279, 0.117, 0.003],
      ],
      1,
    )
    for (let j = 0; j < 6; j++) {
      const y = 0.143 - j * 0.083
      vane(
        body,
        j % 2 ? glass : dusk,
        (t, u, h) => [
          s * (0.016 + 0.426 * t + 0.041 * u),
          y + 0.177 * t + 0.079 * u,
          0.334 - 0.158 * t * t + 0.046 * h,
        ],
        5,
        gold,
      )
    }
    const leg = joint(0.263 * s, -0.414, 0.041, (o, { t, speed, w, h }) => {
      o.rotation.x = s * (sin(6 * t) * 0.292 * speed + 0.11 * w)
      o.position.y = -0.414 + 0.157 * speed * Math.max(0, sin(6 * t) * s) - 0.087 * h
    })
    const ankle = 0.414 - height
    carve(
      leg,
      s > 0 ? glass : ivory,
      [
        [ankle, 0.198, 0.241, 0.061],
        [ankle + 0.136, 0.214, 0.278, 0.048],
        [ankle + 0.273, 0.112, 0.122],
        [-0.615, 0.143, 0.165],
        [-0.523, 0.16, 0.221],
        [-0.301, 0.214, 0.221],
        [0.126, 0.204, 0.231],
      ],
      5,
      0.12,
      13,
    )
    for (let j = 0; j < 5; j++)
      p(
        leg,
        "pole",
        gold,
        0,
        ankle + 0.212 + 0.067 * j,
        0,
        0.291 + 0.01 * j,
        0.016,
        0.311 + 0.009 * j,
        0,
        0,
        s * 0.16,
        1,
      )
    const arm = joint(0.507 * s, 0.19, 0.021, (o, { t, speed, w, h }) => {
      o.rotation.x = -0.194 - 0.201 * s * sin(6 * t) * speed - 1.331 * w + 0.62 * h
      o.rotation.z = s * (0.287 + 0.331 * w + 0.051 * sin(3 * t))
      o.position.z = 0.021 + 0.551 * h
    })
    carve(
      arm,
      glass,
      [
        [-1.014, 0.177, 0.193, 0.227],
        [-0.838, 0.223, 0.261, 0.107],
        [-0.62, 0.31, 0.298, 0.049],
        [-0.45, 0.152, 0.149, -0.044],
        [-0.183, 0.219, 0.214, -0.094],
        [0.094, 0.238, 0.239],
        [0.203, 0.126, 0.137],
      ],
      6,
      0.143,
      13,
    )
    for (let j = 0; j < 5; j++) {
      const y = -0.611 - j * 0.108,
        r = 0.311 - 0.019 * j
      carve(
        arm,
        j % 2 ? gold : ivory,
        [
          [y - 0.122, r - 0.039, r - 0.039, 0.149],
          [y - 0.031, r, r, 0.112],
          [y, r - 0.012, r - 0.012, 0.089],
        ],
        j % 2 ? 1 : 4,
        0.135,
        14,
      )
    }
    for (let j = 0; j < 4; j++) {
      const x = (j - 1.5) * 0.111
      coil(
        arm,
        night,
        [
          [x, -0.924, 0.238, 0.063],
          [x, -1.17, 0.342, 0.067],
          [x, -1.262, 0.25, 0.059],
          [x, -1.227, 0.177, 0.037],
        ],
        5,
      )
    }
  }
}

// A fishing skiff folded from dark glass. The line winds up to a pearl
// lure then bends sharply out towards the target.
function angler({ body, joint }) {
  const boat = group(body, 0, -0.632, -0.134)
  boat.rotation.y = 1.197
  keel(
    boat,
    glass,
    [
      [-1.173, 0.014, 0.047, 0.229],
      [-0.866, 0.157, 0.141, 0.049],
      [-0.513, 0.254, 0.196, -0.029],
      [0.131, 0.331, 0.184, -0.076],
      [0.693, 0.228, 0.142, 0.009],
      [0.969, 0.176, 0.127, 0.096],
      [1.267, 0.008, 0.017, 0.386],
    ],
    5,
    11,
  )
  for (let s of sides) {
    coil(
      boat,
      gold,
      [
        [0, 0.221, -1.184, 0.028],
        [0.254 * s, 0.097, -0.613, 0.018],
        [0.297 * s, 0.058, 0.161, 0.021],
        [0.191 * s, 0.142, 0.88, 0.027],
        [0, 0.406, 1.261, 0.004],
      ],
      1,
    )
    for (let i = 0; i < 9; i++) {
      const z = -0.824 + i * 0.193
      vane(
        boat,
        i % 2 ? moon : opal,
        (t, u, h) => [
          s * (0.318 - 0.118 * z * z + 0.082 * h),
          0.121 - 0.233 * t + 0.093 * z * z,
          z + 0.118 * u - 0.071 * t,
        ],
        6,
      )
    }
  }
  carve(
    body,
    night,
    [
      [-0.622, 0.253, 0.174],
      [-0.474, 0.341, 0.249],
      [-0.337, 0.214, 0.216],
      [-0.116, 0.181, 0.142],
      [0.088, 0.236, 0.206],
      [0.18, 0.337, 0.166],
      [0.267, 0.147, 0.107],
    ],
    7,
    0.139,
  )
  const hood = joint(0, 0.316, 0.063, (o, { w, t, h }) =>
    o.rotation.set(0.077 * cos(t * 4) + 0.17 * w - 0.22 * h, 0.278 * sin(2 * t) * (1 - w), 0.095),
  )
  oval(hood, ink, 0, 0.014, 0, 0.331, 0.366, 0.358)
  flare(hood, 0, 0.014, 0.179, 0.052, glow)
  carve(
    hood,
    ivory,
    [
      [0.046, 0.473, 0.465],
      [0.093, 0.476, 0.462],
      [0.136, 0.387, 0.388],
      [0.337, 0.119, 0.126],
      [0.378, 0.017, 0.034],
    ],
    6,
    0.178,
    26,
  )
  for (let j = 0; j < 20; j++) {
    const a = (tau * j) / 20
    coil(
      hood,
      gold,
      [
        [0.466 * sin(a), 0.048, 0.461 * cos(a), 0.011],
        [0.306 * sin(a), 0.194, 0.314 * cos(a), 0.009],
        [0, 0.368, 0, 0.004],
      ],
      1,
      4,
    )
    if (j % 2) drop(hood, j % 3 ? gold : moon, 0.468 * sin(a), -0.029, 0.474 * cos(a), 0.103)
  }
  for (let s of sides) {
    for (let j = 0; j < 7; j++) {
      const a = 0.217 + j * 0.421
      vane(
        body,
        j % 3 ? glass : opal,
        (t, u, h) => [
          s * ((0.227 + 0.178 * t + 0.049 * h) * sin(a) + 0.106 * u * cos(a)),
          0.183 - 0.661 * t + 0.067 * u,
          (0.217 + 0.115 * t) * cos(a) - 0.092 * u * sin(a),
        ],
        7,
        gold,
      )
    }
    coil(
      body,
      night,
      [
        [0.211 * s, 0.132, 0.084, 0.109],
        [0.34 * s, -0.121, 0.047, 0.107],
        [0.241 * s, -0.234, 0.248, 0.083],
        [0.091 * s, -0.134, 0.414, 0.074],
      ],
      7,
    )
  }
  const rod = joint(0, -0.127, 0.377, (o, { w, t, h }) => {
    o.rotation.set(-0.146 - 0.521 * w + 1.021 * h, 0.121 * cos(t * 3), -0.371 - 0.169 * w + 0.098 * h)
  })
  coil(
    rod,
    gold,
    [
      [0, -0.467, 0, 0.021],
      [0, 0, 0, 0.036],
      [0, 0.766, 0.041, 0.018],
      [0, 1.332, 0.296, 0.012],
      [0, 1.714, 0.817, 0.006],
    ],
    1,
  )
  for (let i = 0; i < 5; i++)
    p(
      rod,
      "pole",
      i % 2 ? night : gold,
      0,
      -0.194 + 0.077 * i,
      0,
      0.086,
      0.073,
      0.086,
      0,
      0,
      0,
      i % 2 ? 7 : 1,
    )
  const lure = joint(0.617, 1.473, 1.142, (o, { w, h, t }) => {
    o.rotation.set(0.191 * sin(5 * t) - 0.712 * h, 0, 0.142 * cos(t * 4))
    o.position.set(0, 1.714, 0.817).applyQuaternion(rod.parent.quaternion).add(rod.parent.position)
  })
  coil(
    lure,
    ivory,
    [
      [0, 0, 0, 0.004],
      [0.009, -0.463, 0.076, 0.005],
      [0.014, -0.828, 0.064, 0.006],
    ],
    2,
    4,
  )
  crescent(lure, 0.013, -0.948, 0.053, 0.148, -0.334)
  drop(lure, moon, 0, -0.731, 0.049, 0.149)
  ripple(group(body, 0, -1.057, 0), 0.689)
}

// A lyre with neither hands nor player. Each pair of strings bends under
// a ghostly plectrum. On release the whole frame rings in sympathy.
function lyre({ body, joint }) {
  carve(
    body,
    glass,
    [
      [-0.934, 0.033, 0.036],
      [-0.763, 0.194, 0.199],
      [-0.572, 0.311, 0.229],
      [-0.429, 0.241, 0.224],
      [-0.331, 0.122, 0.171],
    ],
    5,
    0.161,
  )
  crescent(body, 0, -0.381, 0.22, 0.281, (3 * pi) / 2)
  drop(body, moon, 0, -0.374, 0.274, 0.314)
  for (let s of sides) {
    const frame = joint(
      0.12 * s,
      -0.589,
      0,
      (o, { t, w, h }) => (o.rotation.z = s * (0.031 * sin(t * 4) + 0.114 * w - 0.056 * h)),
    )
    coil(
      frame,
      s > 0 ? moon : night,
      [
        [0, 0, 0, 0.184],
        [0.317 * s, 0.117, -0.019, 0.126],
        [0.507 * s, 0.567, -0.038, 0.071],
        [0.627 * s, 0.999, 0.023, 0.126],
        [0.427 * s, 1.266, 0.033, 0.174],
        [0.249 * s, 1.143, 0.031, 0.092],
        [0.317 * s, 0.989, 0.063, 0.017],
      ],
      6,
      13,
    )
    for (let j = 0; j < 11; j++) {
      const q = j / 11
      vane(
        frame,
        j % 2 ? ivory : gold,
        (t, u, h) => [
          s * (0.279 + 0.311 * q + 0.294 * t + 0.082 * u),
          0.167 + 0.936 * q + 0.441 * t + 0.062 * u,
          0.036 + 0.125 * h - 0.182 * t,
        ],
        j % 2 ? 6 : 1,
      )
    }
    crescent(frame, 0.417 * s, 1.153, 0.131, 0.124, -0.521)
    flare(frame, 0.434 * s, 1.184, 0.152, 0.081, glow)
  }
  coil(
    body,
    gold,
    [
      [-0.634, 0.464, 0, 0.046],
      [0, 0.427, 0, 0.039],
      [0.634, 0.464, 0, 0.046],
    ],
    1,
  )
  for (let j = 0; j < 3; j++) {
    const strings = joint(0, 0, 0, (o, { t, w, h }) => {
      o.position.z = -w * (0.136 + 0.057 * j) + 0.104 * h * sin(t * 43 + j)
      o.rotation.y = 0.054 * cos(t * 4 + j) + 0.124 * h
    })
    for (let i = -2; i <= 2; i++) {
      const x = (i * 3 + j - 1) * 0.067
      coil(
        strings,
        i % 2 ? mint : gold,
        [
          [x * 0.711, -0.527, 0.043, 0.009],
          [x, -0.106, 0.052, 0.005],
          [x, 0.467, 0, 0.009],
        ],
        i % 2 ? 2 : 1,
        4,
      )
      drop(strings, i % 2 ? moon : gold, x, 0.449, 0.021, 0.056)
    }
    const note = group(strings, (j - 1) * 0.293, 0.27 * sin(j * 7) - 0.129, 0.118)
    crescent(note, 0, 0, 0, 0.103, -j)
    flare(note, 0, 0, 0, 0.046)
  }
  for (let j = 0; j < 9; j++) {
    const x = (j - 4) * 0.081
    drop(body, j % 2 ? ivory : gold, x, -0.836 + 0.033 * Math.abs(j - 4), 0, 0.206, -x * 1.194)
  }
}

const reflections = {
  winch: angler,
  shield: scallop,
  drone: swallow,
  lens: eye,
  rocket: bottle,
  dog: doe,
  hammer: atlas,
  rifle: lyre,
}
export function stageCast(art) {
  reflections[art.role](art)
}
