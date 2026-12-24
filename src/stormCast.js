import { patch, brush, flare, vane, braid, coil, keel, span } from "./actorSculpt.js"
// The maintenance crew of the lightning organ. All pressure fittings face +Z.
import {
  group,
  p,
  grid,
  rod,
  pi,
  tau,
  sin,
  cos,
  sides,
  spine,
  oval,
  carve,
  porcelain,
} from "./actorStudio.js"
const cobalt = 0x174181,
  iron = 0x20233a,
  oil = 0x0d1528,
  copper = 0xc96732,
  edge = 0xefaf62,
  ice = 0x66ebff,
  ochre = 0xed901e
const shell = (o, c, x, y, z, a, b, d, r = 0) =>
  p(o, MOBILE ? "cube" : "soft", c, x, y, z, a, b, d, 0, 0, r, 5)
const barrel = (o, c, x, y, z, r, l, f = 5) =>
  p(o, MOBILE ? "pole" : "disk", c, x, y, z, r * 2, l, r * 2, pi / 2, 0, 0, f)
const pipe = (o, c, pts) => spine(o, c, pts, 1, MOBILE ? 4 : 8)
const ring = grid(MOBILE ? 16 : 34, MOBILE ? 5 : 8, (u, v) => {
  const r = 1 + 0.081 * cos(tau * v)
  return [r * cos(u * tau), r * sin(u * tau), 0.081 * sin(v * tau)]
})
const collar = (o, c, x, y, z, r) => p(o, ring, c, x, y, z, r, r, r, 0, 0, 0, 1)
function flange(o, x, y, z, r, n = 10) {
  collar(o, edge, x, y, z, r)
  for (let i = 0; i < n; i++) {
    let a = (tau * i) / n
    p(
      o,
      "pole",
      iron,
      x + r * cos(a),
      y + r * sin(a),
      z + 0.075 * r,
      0.098 * r,
      0.105 * r,
      0.098 * r,
      pi / 2,
      0,
      0,
      1,
    )
  }
}
// A brass contact gauge. The black index approaches the vermilion
// section before the corresponding valve opens.
function gauge(joint, b, x, y, z, r) {
  barrel(b, edge, x, y, z, r, 0.051, 1)
  barrel(b, porcelain, x, y, z + 0.031, r * 0.84, 0.012, 4)
  for (let j = 0; j < 21; j++) {
    const a = -2.174 + j * 0.2174
    p(
      b,
      "cube",
      j > 15 ? copper : iron,
      x + 0.638 * r * sin(a),
      y + 0.638 * r * cos(a),
      z + 0.043,
      0.007,
      (j % 4 ? 0.196 : 0.287) * r,
      0.008,
      0,
      0,
      -a,
      5,
    )
  }
  const index = joint(x, y, z + 0.051, (o, { t, w, h }) => {
    o.rotation.z = 1.077 - 2.88 * w + 0.217 * sin(t * 7) + 1.26 * h
  })
  p(index, "gem", oil, 0, 0.26 * r, 0, 0.103 * r, 1.169 * r, 0.023, 0, 0, 0, 5)
  barrel(index, copper, 0, 0, 0.012, 0.161 * r, 0.022, 1)
}
function diver({ joint, body: b }) {
  gauge(joint, b, -0.104, -0.059, 0.372, 0.157)
  for (let s of sides) {
    const tank = group(b, s * 0.243, 0.079, -0.293)
    carve(
      tank,
      iron,
      [
        [-0.412, 0.113, 0.112],
        [-0.334, 0.181, 0.181],
        [0.564, 0.182, 0.182],
        [0.653, 0.143, 0.143],
        [0.716, 0.086, 0.083],
      ],
      5,
      0.051,
    )
    for (let y of [-0.296, 0.149, 0.509, 0.673])
      p(tank, "pole", copper, 0, y, 0, 0.392, 0.049, 0.392, 0, 0, 0, 1)
    coil(
      b,
      oil,
      [
        [s * 0.259, 0.781, -0.243, 0.061],
        [s * 0.419, 0.867, -0.127, 0.058],
        [s * 0.487, 0.607, 0.073, 0.053],
        [s * 0.319, 0.487, 0.176, 0.052],
      ],
      4,
    )
    for (let i = 0; i < 6; i++) {
      p(
        b,
        "pole",
        i % 2 ? edge : iron,
        s * (0.419 + 0.054 * sin(i * 0.637)),
        0.824 - i * 0.046,
        -0.097 + 0.041 * i,
        0.126,
        0.029,
        0.122,
        -0.514,
        0,
        -s * 0.337,
        1,
      )
    }
    p(b, "pole", edge, s * 0.339, 0.619, 0.037, 0.257, 0.146, 0.256, 0, 0, (s * pi) / 2, 1)
    barrel(b, oil, 0.051 * s, 0.625, 0.489, 0.035, 0.016, 0)
    barrel(b, ice, 0.051 * s, 0.625, 0.506, 0.018, 0.015, 2)
  }
  carve(
    b,
    cobalt,
    [
      [-0.52, 0.22, 0.23],
      [-0.44, 0.42, 0.31],
      [-0.23, 0.37, 0.31],
      [0.21, 0.53, 0.36],
      [0.397, 0.46, 0.31],
      [0.47, 0.309, 0.26],
    ],
    5,
    0.048,
  )
  for (let i = 0; i < 4; i++)
    shell(b, i === 3 ? copper : iron, 0, -0.28 + i * 0.119, 0.31, 0.49 + i * 0.043, 0.091, 0.122)
  oval(b, porcelain, 0, 0.586, 0.054, 0.82, 0.81, 0.748)
  for (let j = 0; j < 3; j++)
    p(
      b,
      "disk",
      j === 1 ? oil : copper,
      0,
      0.361 + j * 0.047,
      0.024,
      0.89 - 0.041 * j,
      0.055,
      0.71,
      0,
      0,
      0,
      1,
    )
  barrel(b, iron, 0, 0.625, 0.33, 0.297, 0.139)
  oval(b, 0x086593, 0, 0.625, 0.389, 0.52, 0.515, 0.23, 0, 6)
  flange(b, 0, 0.625, 0.413, 0.279)
  for (let i = -1; i <= 1; i++) {
    rod(b, edge, [0.113 * i, 0.4, 0.487], [0.113 * i, 0.855, 0.487], 0.016, 1)
    if (i) rod(b, ice, [-0.207, 0.63 + 0.045 * i, 0.474], [0.207, 0.63 + 0.045 * i, 0.474], 0.008, 2)
  }
  for (const s of sides) {
    const foot = joint(s * 0.266, -0.36, 0, (o, { t, speed, lift }) => {
      o.rotation.x = s * 0.48 * sin(t * 9) * speed + (lift ? 0.4 : 0)
      o.position.y = -0.36 + 0.105 * Math.max(0, s * cos(t * 9)) * speed
    })
    shell(foot, oil, 0, -0.31, 0, 0.31, 0.59, 0.36)
    shell(foot, cobalt, 0, -0.61, 0.077, 0.413, 0.29, 0.68)
    shell(foot, copper, 0, -0.691, 0.085, 0.438, 0.08, 0.705)
    barrel(foot, copper, 0, -0.29, 0.18, 0.17, 0.12)
    barrel(foot, iron, 0, -0.29, 0.243, 0.114, 0.042)
    for (let i = -1; i <= 1; i++)
      rod(foot, edge, [i * 0.087, -0.64, 0.416], [i * 0.087, -0.494, 0.391], 0.015, 1)
    oval(b, copper, s * 0.498, 0.197, -0.04, 0.48, 0.54, 0.66)
    shell(b, cobalt, s * 0.588, -0.015, 0.031, 0.343, 0.571, 0.46, s * 0.19)
    pipe(b, copper, [
      [s * 0.293, 0.68, 0.058, 0.071],
      [s * 0.565, 0.536, -0.111, 0.058],
      [s * 0.52, 0.05, -0.34, 0.069],
    ])
  }
  const magazine = joint(-0.627, 0.286, -0.05, (o, { w, h }) => (o.rotation.x = -0.25 * (1 - w) + h * 0.4))
  shell(magazine, iron, 0, 0.14, 0, 0.498, 0.553, 0.58)
  for (const i of sides)
    for (const j of sides) {
      barrel(magazine, edge, 0.114 * i, 0.147 + j * 0.124, 0.274, 0.101, 0.16)
      barrel(magazine, oil, 0.114 * i, 0.147 + j * 0.124, 0.358, 0.071, 0.025)
    }
  const gun = joint(0.514, -0.053, 0.353, (o, { t, w, h }) => {
    o.rotation.z = t * 1.5 + w * 5
    o.position.z = 0.353 + 0.125 * w - 0.206 * h
  })
  barrel(gun, oil, 0, 0, 0.055, 0.309, 0.41)
  for (let i = 0; i < 6; i++) {
    const x = 0.193 * cos((i * pi) / 3),
      y = 0.193 * sin((i * pi) / 3)
    barrel(gun, cobalt, x, y, 0.608, 0.09, 0.79)
    barrel(gun, edge, x, y, 1, 0.087, 0.066)
    barrel(gun, oil, x, y, 1.04, 0.061, 0.031)
    for (let j = 0; j < 4; j++) barrel(gun, j % 2 ? iron : copper, x, y, 0.412 + 0.094 * j, 0.097, 0.019, 1)
    barrel(gun, 0x248793, x, y, 1.059, 0.038, 0.009, 6)
  }
  for (let z of [0.296, 0.761]) collar(gun, copper, 0, 0, z, 0.276)
  barrel(gun, ice, 0, 0, 0.524, 0.049, 0.901, 2)
}
function courier({ joint, body: b }) {
  const wheel = joint(0, -0.15, 0, (o, { t, w, speed }) => {
    o.rotation.order = "YXZ"
    o.rotation.y = 0.37 * sin(3 * t)
    o.rotation.x = t * (3 + speed * 3) + w * 3
  })
  p(wheel, "disk", oil, 0, 0, 0, 0.995, 0.367, 0.995, 0, 0, pi / 2, 5)
  for (let i = 0; i < 23; i++) {
    const a = (i * tau) / 23
    for (const s of sides)
      p(
        wheel,
        "cube",
        iron,
        s * 0.097,
        0.509 * cos(a),
        0.509 * sin(a),
        0.184,
        0.062,
        0.083,
        a,
        0.22 * s,
        0,
        5,
      )
  }
  for (let s of sides) {
    const hub = group(wheel, 0.195 * s)
    hub.rotation.y = (s * pi) / 2
    collar(hub, copper, 0, 0, 0, 0.388)
    barrel(hub, cobalt, 0, 0, 0.017, 0.18, 0.072)
    for (let i = 0; i < 8; i++)
      rod(hub, edge, [0, 0, 0], [0.392 * sin((i * pi) / 4), 0.392 * cos((i * pi) / 4), 0], 0.022, 1)
    rod(b, copper, [s * 0.253, -0.15, 0], [s * 0.276, 0.418, 0.302], 0.056, 1)
    pipe(b, iron, [
      [s * 0.263, 0.031, 0.19, 0.121],
      [s * 0.398, 0.15, -0.438, 0.099],
      [s * 0.463, 0.617, -0.678, 0.087],
    ])
    for (let i = 0; i < 4; i++)
      p(b, "pole", edge, 0.447 * s, 0.464 + i * 0.043, -0.624, 0.191, 0.021, 0.19, -0.24, 0, 0, 1)
    for (let i = 0; i < 5; i++) {
      const a = 0.15 + i * 0.22
      const fender = group(b, 0.188 * s, 0.427 * cos(a) - 0.083, 0.474 * sin(a))
      fender.rotation.x = a
      shell(fender, i % 2 ? copper : ochre, 0, 0, 0, 0.144, 0.107, 0.186)
    }
    oval(b, cobalt, s * 0.401, 0.269, -0.099, 0.264, 0.526, 0.521, -s * 0.43, 5)
    barrel(b, oil, s * 0.431, 0.228, 0.138, 0.105, 0.117)
    collar(b, edge, s * 0.431, 0.228, 0.198, 0.093)
    rod(b, copper, [s * 0.37, 0.221, 0.148], [s * 0.275, 0.37, 0.29], 0.038, 1)
  }
  const rider = joint(0, 0.295, -0.2, (o, { t, w, h }) => {
    o.rotation.z = 0.29 * sin(3 * t)
    o.rotation.x = 0.35 - 0.31 * w + 0.49 * h
  })
  // A pressure helmet and wind-whistle exhaust. The dorsal pennant
  // streams aft from the crown when the rider leans into a charge.
  for (let s of sides) {
    const earpiece = group(rider, 0.263 * s, 0.521, 0.369)
    earpiece.rotation.y = (pi * s) / 2
    barrel(earpiece, copper, 0, 0, 0, 0.139, 0.086, 1)
    barrel(earpiece, iron, 0, 0, 0.05, 0.103, 0.05, 5)
    for (let j = 0; j < 6; j++) {
      const a = (j * tau) / 6
      barrel(earpiece, j % 2 ? edge : ice, 0.061 * cos(a), 0.061 * sin(a), 0.086, 0.012, 0.021, j % 2 ? 1 : 2)
    }
    coil(
      rider,
      edge,
      [
        [s * 0.307, 0.516, 0.367, 0.033],
        [s * 0.231, 0.746, 0.367, 0.026],
        [s * 0.017, 0.804, 0.367, 0.023],
      ],
      5,
    )
    brush(rider, ice, (t) => [s * (0.023 + 0.168 * t), 0.507 + 0.047 * t, 0.692 - 0.051 * t * t], 0.021, 2)
    for (let j = 0; j < 3; j++) {
      const x = (0.148 + 0.086 * j) * s
      coil(
        b,
        j % 2 ? cobalt : iron,
        [
          [x, 0.036, -0.231, 0.049],
          [x, 0.116, -0.47, 0.073],
          [x, 0.444 + 0.089 * j, -0.69, 0.067],
        ],
        1,
      )
      p(b, "pole", copper, x, 0.44 + 0.089 * j, -0.687, 0.163, 0.066, 0.163, -0.512, 0, 0, 1)
      p(b, "pole", oil, x, 0.471 + 0.089 * j, -0.709, 0.107, 0.044, 0.107, -0.512, 0, 0, 0)
    }
    const boot = joint(s * 0.208, -0.133, 0.108, (o, { t, speed, w }) => {
      o.rotation.x = s * 0.426 * speed * sin(7 * t) - w * 0.234
    })
    coil(
      boot,
      cobalt,
      [
        [0, 0.617, -0.104, 0.098],
        [s * 0.047, 0.243, 0.173, 0.077],
        [s * 0.064, 0.013, 0.007, 0.089],
      ],
      5,
    )
    shell(boot, iron, s * 0.052, 0.017, 0.107, 0.142, 0.134, 0.296)
  }
  const pennant = group(rider, 0, 0.743, 0.293)
  for (let j = 0; j < 4; j++)
    vane(
      pennant,
      j % 2 ? ochre : copper,
      (t, u, h) => [
        0.08 * sin(5 * t) + 0.021 * j,
        0.132 * sin(4 * t) + 0.061 * u - 0.031 * j,
        -0.748 * t + 0.097 * h,
      ],
      7,
    )
  oval(rider, ochre, 0, 0.25, 0.137, 0.49, 0.67, 0.47)
  oval(rider, iron, 0, 0.52, 0.39, 0.555, 0.542, 0.573)
  oval(rider, ice, 0, 0.527, 0.594, 0.507, 0.151, 0.172, 0, 6)
  shell(rider, copper, 0, 0.637, 0.569, 0.579, 0.061, 0.314)
  for (let s of sides) {
    pipe(rider, cobalt, [
      [s * 0.158, 0.341, 0.151, 0.084],
      [s * 0.339, 0.247, 0.294, 0.072],
      [s * 0.36, 0.145, 0.562, 0.061],
    ])
    oval(rider, iron, 0.371 * s, 0.145, 0.565, 0.18, 0.201, 0.182)
  }
  rod(rider, copper, [-0.51, 0.154, 0.56], [0.51, 0.154, 0.56], 0.031, 1)
  shell(b, ochre, 0, 0.24, 0.373, 0.39, 0.226, 0.28)
  barrel(b, porcelain, 0, 0.242, 0.51, 0.101, 0.09, 2)
  flange(b, 0, 0.242, 0.554, 0.112, 6)
}
function hoist({ body: b, joint }) {
  gauge(joint, b, 0, 0.922, 0.016, 0.178)
  for (let s of sides) {
    const organ = joint(0.499 * s, 0.613, -0.116, (o, { t, w, h }) => {
      o.rotation.z = s * (0.21 - 0.324 * w - 0.216 * h + 0.06 * sin(t * 6))
      o.scale.y = 0.929 + 0.192 * w
    })
    for (let j = 0; j < 4; j++) {
      const y = 0.382 + 0.107 * j + 0.086 * cos(j * 3)
      const x = 0.122 * j * s
      carve(
        group(organ, x, 0, 0),
        j % 2 ? cobalt : iron,
        [
          [-0.203, 0.066, 0.066],
          [y - 0.139, 0.052, 0.052],
          [y, 0.071, 0.072],
        ],
        5,
        0.048,
        12,
      )
      for (let k = 0; k < 3; k++)
        p(
          organ,
          "pole",
          k === 1 ? ice : edge,
          x,
          y - 0.043 * k,
          0,
          0.149,
          0.022,
          0.149,
          0,
          0,
          0,
          k === 1 ? 2 : 1,
        )
      p(organ, "pole", oil, x, y + 0.011, 0, 0.086, 0.018, 0.086, 0, 0, 0, 5)
      p(organ, "pole", j % 2 ? cobalt : copper, x, y / 2 - 0.052, 0, 0.099, y + 0.106, 0.099, 0, 0, 0, 1)
    }
    const spool = joint(
      s * 0.632,
      0.149,
      0.456,
      (o, { w, t, h }) => (o.rotation.z = s * (t * 0.619 + 2.3 * w - h)),
    )
    barrel(spool, oil, 0, 0, 0, 0.194, 0.063)
    for (let i = 0; i < 9; i++) {
      const a = (i * tau) / 9
      shell(spool, copper, 0.169 * sin(a), 0.169 * cos(a), 0.041, 0.069, 0.111, 0.059, -a)
    }
    barrel(spool, edge, 0, 0, 0.074, 0.091, 0.064, 1)
  }
  shell(b, ochre, 0, 0.191, 0, 0.981, 0.827, 0.796)
  shell(b, 0x165175, 0, 0.275, 0.204, 0.95, 0.516, 0.513)
  for (let j = -2; j <= 2; j++) shell(b, copper, j * 0.202, 0.273, 0.47, 0.034, 0.54, 0.061)
  for (const s of sides) {
    rod(b, iron, [0.43 * s, 0.58, 0], [0.18 * s, 1.28, 0], 0.047, 1)
    shell(b, iron, 0.55 * s, 0.121, 0, 0.19, 0.78, 0.85)
    for (let i = 0; i < 5; i++)
      shell(b, i % 2 ? oil : ochre, s * 0.56, -0.146 + i * 0.106, 0.44, 0.148, 0.083, 0.059, 0.38)
  }
  shell(b, ochre, 0, 0.58, 0, 1.44, 0.136, 1.036)
  for (let s of sides) {
    const end = group(b, s * 0.657, 0.134, 0.014)
    end.rotation.y = (s * pi) / 2
    barrel(end, cobalt, 0, 0, 0, 0.326, 0.137)
    flange(end, 0, 0, 0.081, 0.281)
    barrel(end, edge, 0, 0, 0.124, 0.151, 0.101)
    for (let j = 0; j < 3; j++)
      oval(
        b,
        j === 1 ? ice : edge,
        s * (0.25 + j * 0.157),
        0.709,
        0.081,
        0.119,
        0.134,
        0.119,
        0,
        j === 1 ? 2 : 1,
      )
    pipe(b, copper, [
      [0.545 * s, 0.47, -0.16, 0.037],
      [s * 0.836, 0.398, -0.32, 0.039],
      [s * 0.773, 0.092, -0.477, 0.037],
      [s * 0.491, -0.137, -0.442, 0.039],
    ])
  }
  shell(b, iron, 0, -0.012, 0.427, 0.944, 0.094, 0.138)
  barrel(b, ice, 0, 0.341, 0.462, 0.122, 0.061, 2)
  collar(b, edge, 0, 0.341, 0.496, 0.127)
  barrel(b, oil, 0, 1.11, 0, 0.245, 0.36)
  flange(b, 0, 1.113, 0.191, 0.204)
  rod(b, copper, [0, 1.19, 0], [0, 3.81, -0.1], 0.022, 1)
  const drum = joint(0, -0.185, 0.236, (o, { w, h, t }) => (o.rotation.x = t + 4 * w - 3 * h))
  for (let i = -7; i <= 7; i++)
    p(
      drum,
      "pole",
      Math.abs(i) >= 6 ? copper : i % 2 ? iron : edge,
      0.062 * i,
      0,
      0,
      Math.abs(i) >= 6 ? 0.613 : 0.444,
      0.066,
      Math.abs(i) >= 6 ? 0.613 : 0.444,
      0,
      0,
      pi / 2,
      1,
    )
  const hook = joint(0, -0.417, 0.369, (o, { t, w, h }) => {
    o.rotation.x = -0.37 * sin(t * 3) - 1.19 * w
    o.position.y = -0.417 + 0.133 * w
    o.position.z = 0.369 + h * 0.86
  })
  const wire = span(
    joint,
    (v) => v.set(0, -0.161, 0.291),
    (v) => v.copy(hook.parent.position),
  )
  rod(wire, copper, [0, 0, 0], [0, 1, 0], 0.022, 1)
  braid(
    hook,
    edge,
    (t) => [0.052 * sin(43.6 * t), 0.204 - 0.669 * t, 0.052 * cos(43.6 * t), 0.014],
    MOBILE ? 22 : 43,
    1,
  )
  rod(hook, iron, [0, 0.21, 0], [0, -0.526, 0], 0.052, 1)
  collar(hook, copper, 0, -0.16, 0, 0.133)
  for (const s of sides) {
    pipe(hook, copper, [
      [0, -0.491, 0, 0.063],
      [s * 0.222, -0.504, 0.01, 0.062],
      [s * 0.391, -0.365, 0.04, 0.046],
      [s * 0.422, -0.215, 0.12, 0.003],
    ])
    p(hook, "spire", porcelain, 0.38 * s, -0.277, 0.046, 0.132, 0.246, 0.126, 0, 0, 0.41 * s, 1)
  }
}
function vault({ body: b, joint }) {
  barrel(b, cobalt, 0, -0.043, 0, 0.818, 0.54)
  for (let i = -4; i <= 4; i++) {
    shell(b, i % 2 ? cobalt : iron, 0.172 * i, -0.351, 0.216, 0.157, 1.12 - 0.016 * i * i, 0.206)
    shell(b, copper, 0.172 * i, -0.842 + 0.008 * i * i, 0.328, 0.151, 0.068, 0.031)
  }
  for (const s of sides) {
    const pad = joint(s * 0.49, -0.84, 0, (o, { t, speed }) => {
      o.position.z = 0.2 * s * sin(t * 7) * speed
      o.position.y = -0.84 + 0.18 * Math.max(0, s * cos(t * 7)) * speed
    })
    shell(pad, iron, 0, -0.12, 0, 0.529, 0.335, 0.864)
    for (let i = -1; i <= 1; i++) shell(pad, edge, i * 0.139, -0.13, 0.427, 0.072, 0.163, 0.052)
    shell(b, copper, s * 0.81, 0.064, 0, 0.173, 0.84, 0.52)
    for (let k = -1; k <= 1; k++) {
      shell(b, iron, 0.862 * s, 0.072 + 0.243 * k, 0.218, 0.222, 0.198, 0.177)
      barrel(b, edge, 0.86 * s, 0.072 + 0.243 * k, 0.304, 0.051, 0.049)
    }
  }
  const lock = joint(0, 0.018, 0.371, (o, { t, w, h }) => {
    o.rotation.z = t * 0.26 + w * 1.17
    o.position.z = 0.371 + 0.354 * h
  })
  barrel(lock, iron, 0, 0, 0, 0.75, 0.145)
  flange(lock, 0, 0, 0.076, 0.684, 16)
  collar(lock, copper, 0, 0, 0.115, 0.484)
  for (let i = 0; i < 8; i++) {
    let a = (tau * i) / 8
    const rail = group(lock)
    rail.rotation.z = a
    shell(rail, cobalt, 0, 0.418, 0.112, 0.197, 0.406, 0.092)
    shell(rail, ice, 0, 0.544, 0.163, 0.112, 0.026, 0.016)
    rod(rail, edge, [0, 0.097, 0.194], [0, 0.387, 0.194], 0.039, 1)
  }
  const bellows = joint(0, 0.018, 0.653, (o, { t, w, h }) => {
    o.position.z = 0.653 + 0.354 * h + 0.027 * sin(t * 9) + 0.137 * w
    o.rotation.z = -0.314 * t - 0.416 * w
  })
  keel(
    bellows,
    oil,
    [
      [-0.222, 0.339, 0.34],
      [-0.006, 0.362, 0.363],
      [0.067, 0.307, 0.306],
      [0.036, 0.247, 0.248],
      [-0.014, 0.117, 0.12],
      [0.031, 0.041, 0.041],
    ],
    4,
    27,
  )
  for (let j = 0; j < 23; j++) {
    const a = (tau * j) / 23
    brush(
      bellows,
      j % 3 ? edge : ice,
      (t) => [
        (0.147 + 0.164 * t) * sin(a + t * 0.271),
        (0.147 + 0.164 * t) * cos(a + t * 0.271),
        0.024 + 0.049 * t,
      ],
      0.013,
      j % 3 ? 1 : 2,
      7,
    )
  }
  collar(bellows, copper, 0, 0, 0.071, 0.342)
  barrel(bellows, ice, 0, 0, 0.021, 0.111, 0.054, 6)
  for (let s of sides) {
    const fin = joint(
      s * 0.817,
      0.081,
      -0.076,
      (o, { w, h, t }) => (o.rotation.z = s * (-0.023 - 0.278 * w + 0.164 * h + 0.034 * sin(t * 3))),
    )
    for (let j = 0; j < 4; j++) {
      const y = 0.319 - 0.213 * j
      const x = 0.149 + 0.138 * sin(j + 0.614)
      shell(fin, j % 2 ? cobalt : iron, s * 0.144, y, 0, x + 0.164, 0.167, 0.412, 0.189 * s)
      barrel(fin, edge, s * x, y, 0.215, 0.079, 0.061, 1)
      barrel(fin, oil, s * x, y, 0.259, 0.047, 0.043, 5)
    }
  }
  barrel(lock, copper, 0, 0, 0.151, 0.187, 0.207)
  collar(lock, edge, 0, 0, 0.22, 0.38)
}
export function stormCast(a) {
  ;({ rifle: diver, dog: courier, winch: hoist, shield: vault })[a.role](a)
}
