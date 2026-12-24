import { vane, brush, coil, span } from "./actorSculpt.js"
// The winter procession. All clothes, tools and faces are modelled in
// the actors' local space. The animated pieces share the stage material.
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
  inlay,
  brass,
  porcelain,
  midnight,
  yellow,
  pearl,
} from "./actorStudio.js"
const soot = 0x1e1320,
  rust = 0x9a2021,
  red = 0xe42917,
  straw = 0xd6a55b,
  snow = 0xfffbef
const cord = (o, c, path, k = 7) => spine(o, c, path, k, MOBILE ? 4 : 7)
const panel = (o, c, w, h, point, k = 7) =>
  p(
    o,
    grid(w, h, (u, v) => point(u, v)),
    c,
    0,
    0,
    0,
    1,
    1,
    1,
    0,
    0,
    0,
    k,
  )
const band = (o, c, y, w, h, d = w, k = 1) => p(o, "pole", c, 0, y, 0, w * 2, h, d * 2, 0, 0, 0, k)

function ribbon(o, c, w, sweep, edge = brass) {
  const cloth = (u, v) => {
    const [x, y, z] = sweep(v)
    return [x, y + (u - 0.5) * w, z + 0.037 * sin(u * pi) + 0.063 * sin(v * tau) * u]
  }
  panel(o, c, 4, MOBILE ? 8 : 16, cloth)
  for (let s of [0.061, 0.91])
    panel(
      o,
      edge,
      1,
      10,
      (u, v) => {
        const [x, y, z] = cloth(s + u * 0.044, v)
        return [x, y, z + 0.006]
      },
      1,
    )
}

function blossom(o, x, y, z, r, c) {
  const b = group(o, x, y, z)
  b.scale.setScalar(r)
  for (let k = 0; k < 5; k++) {
    const g = group(b)
    g.rotation.z = (tau * k) / 5
    vane(g, c, (t, u, h) => [0.379 * u, 0.904 * t, 0.091 * h + 0.052 * t], 7, 0, MOBILE ? 4 : 6)
  }
  p(b, "gem", straw, 0, 0, 0.053, 0.281, 0.274, 0.17, 0, 0, 0.147, 1)
}
function snowChild({ body, joint }) {
  carve(
    body,
    snow,
    [
      [-0.68, 0.16, 0.134],
      [-0.57, 0.356, 0.306],
      [-0.369, 0.426, 0.392],
      [-0.144, 0.382, 0.337],
      [0.017, 0.243, 0.251],
      [0.059, 0.183, 0.166],
    ],
    0,
    0.032,
  )
  carve(
    body,
    red,
    [
      [-0.147, 0.319, 0.341],
      [-0.095, 0.417, 0.369],
      [0.034, 0.419, 0.383],
      [0.092, 0.356, 0.323],
    ],
    7,
    0.037,
  )
  for (let y of [-0.116, 0.042]) band(body, straw, y, 0.411, 0.019, 0.373)
  for (let i = 0; i < 3; i++) oval(body, soot, 0, -0.223 - i * 0.136, 0.381 - 0.023 * i, 0.067, 0.072, 0.051)
  const head = joint(0, 0.089, 0, (o, { t, w, h }) => {
    o.rotation.z = 0.114 * sin(4 * t) + 0.19 * w
    o.rotation.x = 0.083 * cos(t * 6) + 0.207 * w - 0.41 * h
  })
  carve(
    head,
    snow,
    [
      [-0.081, 0.19, 0.191],
      [-0.024, 0.306, 0.299],
      [0.052, 0.374, 0.338],
      [0.198, 0.407, 0.359],
      [0.361, 0.372, 0.322],
      [0.489, 0.288, 0.196],
      [0.55, 0.082, 0.052],
    ],
    0,
    0,
    28,
  )
  for (let s of sides) {
    cord(
      head,
      soot,
      [
        [s * 0.054, 0.178, 0.367, 0.006],
        [s * 0.143, 0.251, 0.346, 0.024],
        [s * 0.224, 0.192, 0.305, 0.009],
      ],
      4,
    )
    cord(
      head,
      soot,
      [
        [s * 0.081, 0.297, 0.351, 0.005],
        [s * 0.128, 0.328, 0.335, 0.019],
        [s * 0.209, 0.316, 0.293, 0.004],
      ],
      4,
    )
    oval(head, 0xf58870, s * 0.231, 0.124, 0.293, 0.124, 0.068, 0.04, s * 0.084, 7)
    oval(head, snow, s * 0.358, 0.134, -0.012, 0.133, 0.184, 0.171)
  }
  panel(head, 0x742024, 12, 5, (u, v) => {
    const q = u * 2 - 1
    return [
      0.154 * q,
      0.134 - 0.023 * (1 - q * q) - v * (1 - q * q) * 0.112,
      0.368 - 0.039 * q * q - 0.029 * v,
    ]
  })
  oval(head, 0xff8367, 0, 0.037, 0.347, 0.144, 0.049, 0.02)
  oval(head, 0xe6d9bf, 0, 0.156, 0.361, 0.066, 0.047, 0.044)
  const hat = group(head, 0, 0.391, 0)
  hat.rotation.set(-0.133, 0, 0.094)
  const sprig = group(hat, -0.304, 0.091, 0.227)
  cord(
    sprig,
    0x64291b,
    [
      [0.057, -0.047, 0, 0.017],
      [-0.083, 0.081, -0.031, 0.013],
      [-0.216, 0.153, -0.057, 0.009],
      [-0.249, 0.248, -0.091, 0.003],
    ],
    3,
  )
  for (let i = 0; i < 4; i++)
    blossom(
      sprig,
      -0.056 - 0.061 * i,
      0.06 + 0.042 * i + 0.016 * sin(i * 5),
      -0.017 * i,
      0.076 - i * 0.009,
      i % 2 ? red : 0xff8475,
    )
  for (let s of sides) {
    for (let j = 0; j < 3; j++) {
      brush(
        head,
        0xa35048,
        (t) => [s * (0.183 + 0.027 * j + 0.023 * t), 0.112 + 0.026 * t, 0.332 - 0.017 * j],
        0.006,
        7,
      )
    }
    const mitten = joint(s * 0.231, -0.061, 0.241, (o, { t, w, h }) => {
      o.rotation.z = s * (0.119 * sin(5 * t) - 0.037 * w + 0.26 * h)
      o.rotation.x = 0.042 * sin(4 * t)
    })
    cord(
      mitten,
      0x901d25,
      [
        [0, 0, 0, 0.031],
        [s * 0.061, -0.12, 0.059, 0.023],
        [s * 0.071, -0.219, 0.108, 0.013],
      ],
      7,
    )
    oval(mitten, snow, s * 0.073, -0.229, 0.117, 0.121, 0.133, 0.118, 0, 7)
  }
  blossom(body, 0.139, -0.061, 0.429, 0.077, snow)
  carve(
    hat,
    straw,
    [
      [-0.018, 0.639, 0.598],
      [0.024, 0.67, 0.633],
      [0.179, 0.37, 0.35],
      [0.394, 0.063, 0.053],
      [0.471, 0.002, 0.002],
    ],
    3,
    0.026,
    36,
  )
  band(hat, rust, 0.018, 0.668, 0.044, 0.633, 3)
  band(hat, red, 0.343, 0.139, 0.029, 0.124, 7)
  for (let i = 0; i < (MOBILE ? 14 : 29); i++) {
    const a = (i * tau) / (MOBILE ? 14 : 29)
    cord(
      hat,
      i % 3 ? 0x86522a : porcelain,
      [
        [0.661 * sin(a), 0.034, 0.632 * cos(a), 0.009],
        [0.379 * sin(a), 0.177, 0.362 * cos(a), 0.009],
        [0.074 * sin(a), 0.398, 0.062 * cos(a), 0.003],
      ],
      3,
    )
  }
  for (let s of sides) {
    for (let i = 0; i < 6; i++) {
      const x = s * (0.081 + 0.044 * i)
      const y = 0.271 + 0.141 * sin(i * 0.817)
      cord(
        hat,
        0x6a3f2c,
        [
          [x, 0.033, 0.632 - 0.353 * Math.abs(x), 0.012],
          [x, 0.136, 0.422, 0.009],
          [x * 0.5, y, 0.167, 0.004],
        ],
        3,
      )
    }
    cord(
      head,
      rust,
      [
        [s * 0.359, 0.391, 0.108, 0.019],
        [s * 0.401, 0.146, 0.162, 0.017],
        [s * 0.371, -0.047, 0.099, 0.01],
      ],
      7,
    )
    oval(head, straw, s * 0.371, -0.013, 0.103, 0.074, 0.089, 0.074, 0, 1)
    const scarf = joint(0.28 * s, 0, -0.123, (o, { t, w, h }) => {
      o.rotation.z = s * (0.21 + 0.146 * sin(5 * t + s) + 0.52 * h)
      o.rotation.y = s * (0.44 + 0.17 * cos(4 * t) - 0.26 * w)
    })
    ribbon(
      scarf,
      s > 0 ? red : rust,
      0.157,
      (v) => [s * (0.94 + 0.162 * s) * v, 0.121 * sin(6 * v + s) + 0.126 * v, -0.558 * v],
      porcelain,
    )
    const arm = joint(s * 0.269, -0.217, 0, (o, { t, h, w, speed }) => {
      o.rotation.x = -s * 0.97 * sin(12 * t) * speed - 1.39 * h
      o.rotation.z = s * (0.501 + w * 1.432)
    })
    cord(
      arm,
      snow,
      [
        [0, 0.08, 0, 0.106],
        [s * 0.139, -0.114, 0.052, 0.112],
        [s * 0.174, -0.364, 0.122, 0.103],
      ],
      0,
    )
    oval(arm, rust, s * 0.191, -0.423, 0.149, 0.253, 0.321, 0.291, s * 0.277, 7)
    oval(arm, red, s * 0.073, -0.406, 0.214, 0.139, 0.176, 0.159)
    const leg = joint(s * 0.171, -0.538, 0, (o, { t, speed, h }) => {
      const f = s * sin(t * 12) * speed
      o.rotation.x = 0.819 * f - 0.417 * h
      o.position.y = -0.538 + 0.132 * Math.max(0, f)
    })
    cord(
      leg,
      snow,
      [
        [0, 0.102, 0, 0.152],
        [0, -0.185, 0.097, 0.104],
        [0, -0.394, 0, 0.092],
      ],
      0,
    )
    oval(leg, snow, 0, -0.401, 0.084, 0.244, 0.171, 0.363)
    p(leg, "soft", 0x60362c, 0, -0.492, 0.058, 0.306, 0.079, 0.451, 0, 0, 0, 3)
    for (let f of sides) {
      p(leg, "cube", 0xa16c3d, 0, -0.552, 0.065 + f * 0.116, 0.251, 0.088, 0.075, 0, 0, 0, 3)
      cord(leg, red, [
        [0, -0.379, 0.237, 0.019],
        [f * 0.071, -0.342, 0.134, 0.027],
        [f * 0.141, -0.469, 0.029, 0.021],
      ])
    }
  }
}

function nio({ body, joint }) {
  const basalt = 0x343c55,
    granite = 0x62647a,
    moss = 0x364056
  carve(
    body,
    basalt,
    [
      [-0.753, 0.467, 0.369],
      [-0.327, 0.536, 0.405],
      [-0.231, 0.573, 0.449],
      [-0.126, 0.603, 0.474],
      [0.059, 0.612, 0.5],
      [0.306, 0.834, 0.522],
      [0.389, 0.866, 0.531],
      [0.616, 0.874, 0.397],
      [0.741, 0.387, 0.343],
      [0.931, 0.259, 0.243],
    ],
    0,
    0.051,
    24,
  )
  for (let s of sides) {
    oval(body, granite, 0.341 * s, 0.426, 0.331, 0.899, 0.486, 0.509, 0.139 * s, 0)
    oval(body, basalt, s * 0.711, 0.492, 0.16, 0.576, 0.584, 0.642, 0, 0)
    const leg = joint(s * 0.426, -0.614, 0, (o, { t, speed, w, h }) => {
      o.rotation.x = 0.34 * s * speed * sin(7 * t) + 0.131 * w
      o.rotation.z = s * 0.103 * h
    })
    cord(
      leg,
      basalt,
      [
        [0, 0.107, 0, 0.344],
        [s * 0.432, -0.287, 0.131, 0.31],
        [s * 0.329, -0.62, -0.043, 0.193],
        [s * 0.375, -0.843, 0.032, 0.173],
      ],
      0,
    )
    oval(leg, moss, s * 0.429, -0.332, 0.266, 0.524, 0.463, 0.356, 0, 5)
    oval(leg, granite, s * 0.384, -0.839, 0.13, 0.473, 0.238, 0.605, 0, 0)
    for (let i = 0; i < 4; i++)
      oval(leg, granite, s * (0.218 + i * 0.112), -0.879, 0.382, 0.117, 0.143, 0.209)
  }
  // Three intertwined lengths of straw form the wrestler's shimenawa.
  carve(
    body,
    rust,
    [
      [-0.799, 0.779, 0.41],
      [-0.59, 0.65, 0.474],
      [-0.387, 0.551, 0.39],
    ],
    7,
    0.116,
  )
  for (let j = 0; j < 3; j++) {
    const path = []
    const n = MOBILE ? 30 : 56
    for (let i = 0; i <= n; i++) {
      const a = (i * tau) / n,
        q = a * 11 + (j * tau) / 3
      path.push([
        (0.686 + 0.049 * sin(q)) * sin(a),
        -0.423 + 0.049 * cos(q) - 0.049 * cos(a),
        (0.486 + 0.049 * sin(q)) * cos(a),
        0.056,
      ])
    }
    spine(body, j === 1 ? 0xae6d35 : straw, path, 3, MOBILE ? 3 : 5)
  }
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.273
    panel(body, i % 2 ? porcelain : brass, 1, 6, (u, v) => [
      x + 0.081 * u + 0.043 * cos(pi * v * 6),
      -0.467 - 0.431 * v + 0.043 * Math.abs(i),
      0.552 - 0.014 * i * i + 0.068 * v,
    ])
  }
  const head = joint(0, 0.649, 0, (o, { t, w, h }) => {
    o.rotation.y = 0.131 * sin(3 * t)
    o.rotation.x = 0.41 * w - 0.31 * h
  })
  carve(
    head,
    granite,
    [
      [0.026, 0.141, 0.239, 0.21],
      [0.149, 0.264, 0.29, 0.186],
      [0.379, 0.354, 0.339, 0.118],
      [0.611, 0.367, 0.326],
      [0.755, 0.204, 0.216],
      [0.81, 0.039, 0.046],
    ],
    0,
    0.052,
    12,
  )
  band(head, basalt, 0.732, 0.341, 0.161, 0.269, 0)
  band(head, straw, 0.847, 0.172, 0.124, 0.158)
  band(head, basalt, 0.941, 0.216, 0.103, 0.227, 0)
  for (let s of sides) {
    cord(
      head,
      basalt,
      [
        [s * 0.015, 0.372, 0.481, 0.042],
        [s * 0.196, 0.506, 0.392, 0.087],
        [s * 0.404, 0.621, 0.219, 0.003],
      ],
      0,
    )
    inlay(head, s, 0.153, 0.344, 0.427, 0.226, 0.094, 0.047, 0, 0xffcb79, 2)
    cord(
      head,
      soot,
      [
        [0, 0.226, 0.506, 0.043],
        [s * 0.132, 0.254, 0.477, 0.056],
        [s * 0.287, 0.141, 0.394, 0.017],
      ],
      0,
    )
    cord(
      head,
      porcelain,
      [
        [s * 0.162, 0.123, 0.462, 0.039],
        [s * 0.19, 0.178, 0.49, 0.049],
        [s * 0.21, 0.291, 0.483, 0.002],
      ],
      0,
    )
  }
  oval(head, granite, 0, 0.329, 0.477, 0.167, 0.216, 0.186, 0, 0)
  for (let s of sides) {
    cord(
      head,
      basalt,
      [
        [s * 0.197, 0.643, 0.163, 0.104],
        [s * 0.277, 0.834, 0.152, 0.071],
        [s * 0.429, 0.979, 0.004, 0.042],
        [s * 0.382, 1.109, -0.077, 0.004],
      ],
      0,
    )
    const ear = group(head, s * 0.37, 0.256, 0.103)
    ear.rotation.y = s * 0.776
    p(ear, "rim", brass, 0, -0.142, 0.019, 0.082, 0.113, 0.49, 0, 0, 0, 5)
  }
  // Both hands follow a single club space. The shoulders remain attached
  // to the ribcage and the elbows arc outward as the club is lifted.
  const grip = joint(0.422, 0.629, 0.937, (o, { t, w, h }) => {
    o.position.set(0.411 + 0.23 * w - 0.364 * h, 0.599 + 0.441 * w - 0.498 * h, 0.923 + 0.212 * w + 0.511 * h)
    o.rotation.set(
      -0.89 * w + 1.186 * h,
      -0.169 * w - 0.283 * h,
      -0.797 + 0.318 * w + 0.061 * sin(t * 2) + 0.483 * h,
      "YXZ",
    )
  })
  for (const s of sides) {
    const y = -0.313 + s * 0.194
    const shoulder = (v) => v.set(s * 0.721, 0.485, 0.157)
    const elbow = (v, { t, w, h }) =>
      v.set(
        0.813 * s + 0.108 + 0.177 * w,
        0.068 + 0.45 * w - 0.157 * h + 0.073 * s + 0.031 * sin(4 * t),
        0.598 + 0.325 * h,
      )
    const wrist = (v) =>
      v
        .set(s * 0.092, y, -0.033)
        .applyQuaternion(grip.parent.quaternion)
        .add(grip.parent.position)
    const arm = span(joint, shoulder, elbow),
      forearm = span(joint, elbow, wrist)
    carve(
      arm,
      granite,
      [
        [-0.119, 0.106, 0.142],
        [0.074, 0.249, 0.256],
        [0.31, 0.269, 0.281],
        [0.68, 0.241, 0.233],
        [1, 0.186, 0.208],
      ],
      0,
      0.017,
      18,
    )
    carve(
      forearm,
      basalt,
      [
        [0, 0.193, 0.211],
        [0.249, 0.226, 0.231],
        [0.493, 0.202, 0.211],
        [0.877, 0.136, 0.147],
        [1, 0.133, 0.127],
      ],
      0,
      0.021,
      18,
    )
    band(forearm, brass, 0.792, 0.162, 0.073, 0.167, 5)
    oval(forearm, basalt, 0, 0, 0, 0.398, 0.402, 0.419, 0, 0)
    oval(grip, granite, s * 0.081, y, -0.029, 0.312, 0.324, 0.312, 0, 0)
    for (let i = 0; i < 4; i++)
      oval(grip, granite, s * 0.029, y + 0.112 - 0.073 * i, 0.11, 0.298, 0.087, 0.177, 0, 0)
  }
  const club = group(grip)
  for (let j = 0; j < 7; j++)
    p(
      club,
      "pole",
      j % 3 ? 0x753d33 : straw,
      0,
      -0.819 + j * 0.144,
      0,
      0.241,
      0.036,
      0.242,
      0.138,
      0,
      0.096,
      j % 3 ? 3 : 5,
    )
  band(club, 0x51261a, 0.256, 0.113, 2.261, 0.113, 3)
  carve(
    club,
    midnight,
    [
      [0.124, 0.137, 0.144],
      [0.31, 0.274, 0.281],
      [1.489, 0.349, 0.341],
      [1.683, 0.225, 0.221],
      [1.696, 0, 0],
    ],
    5,
    0.023,
    10,
  )
  for (let i = 0; i <= 4; i += 2) {
    const y = 0.342 + i * 0.306,
      r = 0.283 + i * 0.016
    band(club, i % 2 ? basalt : brass, y, r, 0.086)
    for (let j = 0; j < 8; j++) {
      const a = (j * tau) / 8 + i * 0.31
      rod(
        club,
        brass,
        [r * sin(a), y, r * cos(a)],
        [(r + 0.141) * sin(a), y + 0.04, (r + 0.141) * cos(a)],
        0.057,
        1,
        "spire",
      )
    }
  }
}

function chochin({ body, joint }) {
  const pink = 0xed3459
  const lantern = joint(0, 0, 0, (o, { t, w, h }) => {
    o.position.y = 0.121 * sin(3 * t) + 0.23 * w - 0.167 * h
    o.rotation.y = 0.31 * sin(2 * t)
    o.rotation.z = 0.12 * cos(t * 2) - 0.23 * w
    o.scale.set(1 + 0.144 * w, 1 + 0.081 * h, 1 + 0.144 * w)
  })
  const radius = (t) => 0.283 + 0.224 * sin(t * pi) ** 0.61
  const wall = (u, v, r = 0) => [(radius(v) + r) * sin(u), -0.56 + v * 1.337, (radius(v) + r) * cos(u)]
  panel(
    lantern,
    0xad1427,
    MOBILE ? 16 : 32,
    MOBILE ? 12 : 30,
    (u, v) => wall(u * tau, v, 0.016 * cos(v * 30 * pi)),
    2,
  )
  for (let i = 0; i <= 15; i++) {
    const f = i / 15
    panel(
      lantern,
      i % 4 ? 0x681c2f : rust,
      MOBILE ? 16 : 32,
      1,
      (u, v) => wall(u * tau, Math.min(1, Math.max(0, f + 0.011 * (v - 0.5))), 0.019),
      7,
    )
  }
  for (let i = 0; i < 7; i++) {
    const a = pi + 0.256 * pi * (i - 3)
    cord(
      lantern,
      straw,
      [0, 0.18, 0.42, 0.67, 0.87, 1].map((v) => [...wall(a, v, 0.027), 0.017]),
      3,
    )
  }
  for (let y of [-0.596, 0.792]) {
    const end = group(lantern, 0, y, 0)
    for (let j = 0; j < 21; j++) {
      const a = (tau * j) / 21
      const ornament = group(end, 0.353 * sin(a), 0, 0.353 * cos(a))
      ornament.rotation.y = a
      p(ornament, "gem", brass, 0, 0, 0.009, 0.037, 0.065, 0.023, 0, 0, 0, 1)
    }
    band(end, soot, 0, 0.347, 0.129, 0.347, 3)
    band(end, brass, -0.054, 0.36, 0.022)
    band(end, brass, 0.054, 0.356, 0.018)
  }
  cord(
    lantern,
    brass,
    [
      [-0.298, 0.811, 0, 0.028],
      [-0.271, 1.114, 0, 0.024],
      [0.147, 1.203, 0, 0.026],
      [0.321, 0.824, 0, 0.026],
    ],
    1,
  )
  // Ink follows the lantern's curvature so the grin reads from the side.
  panel(
    lantern,
    soot,
    22,
    6,
    (u, v) => {
      const x = u * 2 - 1
      return wall(x * 0.91, 0.416 + 0.086 * x * x - 0.171 * (1 - x * x) * v, 0.031)
    },
    0,
  )
  panel(
    lantern,
    pink,
    12,
    3,
    (u, v) => {
      const x = u * 2 - 1
      return wall(x * 0.461, 0.276 + 0.027 * x * x + 0.039 * (1 - x * x) * v, 0.047)
    },
    2,
  )
  for (let s of sides) {
    panel(
      lantern,
      soot,
      14,
      3,
      (u, v) =>
        wall(s * (0.18 + 0.618 * u), 0.56 + 0.068 * sin(pi * u) + v * 0.072 * sin(pi * u) ** 0.54, 0.039),
      0,
    )
    panel(
      lantern,
      soot,
      12,
      2,
      (u, v) => wall(s * (0.088 + 0.819 * u), 0.683 + 0.146 * u + v * 0.032 * sin(pi * u), 0.036),
      0,
    )
    for (let i = 0; i < 3; i++)
      panel(
        lantern,
        0xffce39,
        3,
        2,
        (u, v) =>
          wall(s * (0.083 + i * 0.22 + u * 0.169), 0.414 - 0.076 * v * sin(pi * u) + i * 0.014, 0.041),
        2,
      )
    for (let j = 0; j < 3; j++) {
      const x = 0.285 * s
      const plume = joint(x, 0.58 - j * 0.247, -0.116, (o, { t, w, h }) => {
        o.rotation.z = s * (0.16 * sin(3 * t + j) + w * 0.71 - 0.622 * h)
        o.rotation.y = s * (0.18 * sin(t * 4 + s + j) + 0.08)
      })
      ribbon(
        plume,
        j === 1 ? pink : porcelain,
        0.088 + 0.039 * j,
        (v) => [s * (0.824 + 0.124 * j) * v, 0.247 * sin(4 * v) - v * j * 0.145, -0.42 * v],
        j === 1 ? yellow : rust,
      )
    }
  }
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12
    const x = sin(a) * 0.322,
      z = cos(a) * 0.322
    cord(
      lantern,
      brass,
      [
        [x, -0.599, z, 0.023],
        [x * 1.081, -0.754, z * 1.081, 0.019],
        [x * 1.183, -0.903, z * 1.183, 0.002],
      ],
      1,
    )
    oval(lantern, i % 2 ? pink : yellow, x, -0.749, z, 0.059, 0.091, 0.061, 0, 2)
  }
  for (let s of sides) {
    for (let j = 0; j < 8; j++) {
      const a = s * (0.912 + 0.149 * j)
      panel(
        lantern,
        j % 2 ? rust : straw,
        3,
        13,
        (u, v) =>
          wall(a + 0.107 * sin(8 * v + 0.384 * j) + 0.048 * u * sin(pi * v), 0.133 + 0.772 * v, 0.034),
        7,
      )
    }
    const slip = group(lantern, s * 0.237, -0.629, 0.134)
    slip.rotation.z = s * 0.204
    for (let j = 0; j < 3; j++) {
      ribbon(
        slip,
        j % 2 ? rust : straw,
        0.044,
        (t) => [0.062 * j * s + 0.167 * s * t, -0.531 * t - 0.073 * j, 0.086 * sin(4 * t + j)],
        red,
      )
    }
    blossom(lantern, s * 0.322, -0.247, 0.332, 0.076, straw)
  }
  const tail = joint(0, -0.612, 0, (o, { t, h, w }) => {
    o.position.y = -0.612 + 0.121 * sin(3 * t) + 0.23 * w - 0.167 * h
    o.rotation.z = 0.168 * cos(t * 6)
    o.scale.y = 0.79 + 0.28 * w + 0.164 * sin(t * 10)
  })
  for (let j = -4; j <= 4; j++) {
    const x = 0.064 * j
    cord(
      tail,
      j % 3 ? pink : 0xff7c18,
      [
        [x, 0, 0, 0.085],
        [x * 1.09, -0.143, 0.044 * cos(j), 0.073],
        [x * 0.8 + 0.071, -0.311 + 0.091 * cos(j), 0.154, 0.046],
        [x - 0.096, -0.614 + 0.186 * sin(j), 0.214, 0.002],
      ],
      2,
    )
  }
  p(lantern, "rim", brass, 0, 0.937, -0.088, 0.167, 0.171, 0.422, 0, 0, 0, 1)
}

function parasol({ body, joint }) {
  const silk = 0x403566,
    plum = 0x201c37
  const skirt = joint(0, -0.211, 0, (o, { t, h, w }) => {
    o.rotation.y = 0.86 * sin(t * 1.8) + w * 1.24 + h * 1.61
    o.rotation.z = 0.072 * cos(t * 3)
  })
  const silkAt = (a, t, r = 0) => {
    const size = 0.244 + 0.389 * (1 - t) ** 1.42 + 0.047 * sin(9 * a + 2 * t) + r
    return [size * sin(a), -0.866 + 0.961 * t + 0.1 * sin(3 * a) * (1 - t), size * cos(a)]
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    panel(skirt, i % 3 ? silk : plum, 5, 7, (u, v) => silkAt(a + (u * tau) / 12, v))
    panel(skirt, straw, 5, 1, (u, v) => silkAt(a + (u * tau) / 12, 0.061 + 0.029 * v, 0.006), 1)
    if (i % 3 === 1)
      for (let j = 0; j < 3; j++)
        panel(skirt, porcelain, 6, 1, (u, v) =>
          silkAt(a + 0.219 + 0.187 * sin(3 * u + j), 0.214 + 0.16 * j + 0.151 * u + 0.028 * v, 0.014),
        )
  }
  carve(
    body,
    plum,
    [
      [-0.289, 0.336, 0.239],
      [-0.051, 0.24, 0.179],
      [0.319, 0.276, 0.224],
      [0.436, 0.341, 0.192],
      [0.506, 0.096, 0.103],
    ],
    7,
  )
  for (let s of sides) {
    cord(body, porcelain, [
      [s * 0.134, 0.524, 0.026, 0.044],
      [s * 0.189, 0.406, 0.183, 0.044],
      [-s * 0.057, 0.109, 0.206, 0.033],
      [-s * 0.203, 0.023, 0.13, 0.022],
    ])
    const sleeve = joint(s * 0.263, 0.39, 0, (o, { t, w, h }) => {
      o.rotation.z = s === 1 ? 0 : -(0.172 * cos(t * 3 + s) + 0.197 * w + 0.295 * h)
    })
    panel(sleeve, s === 1 ? silk : plum, 16, 12, (u, v) => {
      const a = tau * u
      return [
        s * (0.129 + v * 0.113 + (0.433 - 0.178 * v) * sin(a)),
        0.017 - v * 0.927 + 0.194 * sin(a) + 0.039 * cos(11 * v + a),
        0.109 * v + 0.142 * cos(a),
      ]
    })
    cord(sleeve, silk, [
      [0, 0, 0, 0.196],
      [s * 0.306, 0.095, 0.076, 0.158],
      [s * 0.56, 0.207, 0.124, 0.114],
    ])
    if (s < 0) oval(sleeve, porcelain, s * 0.582, 0.252, 0.136, 0.103, 0.196, 0.113)
    // Angular brush strokes on the long hanging sleeves.
    const strokes = [
      [-0.113, 0.076, 0.114, 0.142],
      [0, 0.21, 0, -0.266],
      [-0.056, 0.051, -0.182, -0.196],
      [0.057, 0.067, 0.194, -0.141],
      [-0.181, -0.061, 0.166, -0.027],
    ]
    for (let [x, y, X, Y] of strokes) {
      panel(
        sleeve,
        straw,
        2,
        7,
        (u, v) => [
          s * (0.194 + x + (X - x) * v),
          -0.332 + y + (Y - y) * v + 0.038 * u * (1 - v * v),
          0.219 - 0.011 * sin(pi * v),
        ],
        1,
      )
    }
  }
  band(body, straw, -0.027, 0.316, 0.188, 0.221, 7)
  band(body, red, -0.018, 0.325, 0.05, 0.229, 7)
  const head = joint(0, 0.566, 0.041, (o, { w, t, h }) => {
    o.rotation.y = 0.263 * sin(t * 2.63) + 0.217 * w - 0.516 * h
    o.rotation.z = 0.089 * cos(t * 3.11)
  })
  for (let s of sides) {
    for (let j = 0; j < 3; j++) {
      blossom(
        head,
        s * (0.149 + 0.038 * j),
        0.291 + 0.043 * j,
        0.044 - 0.037 * j,
        0.073,
        j === 1 ? red : porcelain,
      )
    }
    brush(
      head,
      soot,
      (t) => [s * (0.042 + 0.081 * t), 0.196 + 0.011 * sin(t * pi), 0.166 - 0.031 * t],
      0.009,
      7,
    )
    brush(
      head,
      0xf7aa9c,
      (t) => [s * (0.069 + 0.049 * t), 0.101 + 0.007 * sin(t * pi), 0.16 - 0.026 * t],
      0.014,
      7,
    )
  }
  blossom(body, 0.121, 0.031, 0.249, 0.089, porcelain)
  carve(
    head,
    porcelain,
    [
      [-0.071, 0.048, 0.049, 0.096],
      [0.063, 0.156, 0.121, 0.043],
      [0.216, 0.181, 0.158],
      [0.339, 0.124, 0.121],
      [0.38, 0.046, 0.051],
    ],
    4,
  )
  oval(head, soot, 0, 0.269, -0.081, 0.442, 0.421, 0.323)
  oval(head, soot, 0.063, 0.466, -0.141, 0.291, 0.194, 0.243)
  rod(head, brass, [-0.331, 0.323, -0.12], [0.317, 0.548, -0.121], 0.018, 1)
  oval(head, red, 0, 0.031, 0.167, 0.052, 0.022, 0.026)
  for (let s of sides) {
    inlay(head, s, 0.073, 0.139, 0.162, 0.122, 0.019, 0.019, -0.007, soot, 0)
    cord(head, soot, [
      [0, 0.346, 0.104, 0.052],
      [s * 0.168, 0.269, 0.084, 0.074],
      [s * 0.178, 0.074, 0.044, 0.027],
      [s * 0.193, -0.133, 0.019, 0.003],
    ])
  }
  // A lacquer paper umbrella tips from the shoulder into the shield pose.
  const umbrella = joint(0.846, 0.605, 0.154, (o, { t, w, h, stunned }) => {
    o.rotation.order = "YXZ"
    o.rotation.x = -0.167 + 0.091 * sin(t * 2) + w ** 2 * 1.563 + 0.349 * h
    o.rotation.y = 0.127 * sin(t * 1.5) - w * 0.46
    o.rotation.z = -0.083 + 0.089 * cos(t * 3) + (stunned ? -0.661 : 0.132 * w)
  })
  oval(umbrella, porcelain, 0, 0, 0, 0.144, 0.188, 0.166, 0, 0)
  rod(umbrella, soot, [0, -0.327, 0], [0, 1.351, 0], 0.036, 3)
  const canopy = group(umbrella, 0, 1.254, 0)
  const point = (a, v, pad = 0) => [
    1.344 * v * sin(a),
    -0.475 * v ** 1.36 + 0.019 * v * cos(a * 24) + pad,
    1.344 * v * cos(a),
  ]
  for (let i = 0; i < 24; i++) {
    const angle = (i * tau) / 24
    if (i % 6 === 1) {
      const bloom = group(canopy, ...point(angle + 0.126, 0.767, 0.026))
      bloom.rotation.set(-pi / 2 + 0.313, angle, 0, "YXZ")
      blossom(bloom, 0, 0, 0, 0.162, porcelain)
      blossom(bloom, 0.147, -0.104, 0.017, 0.089, straw)
      for (let j = 0; j < 3; j++)
        brush(
          bloom,
          straw,
          (t) => [0.036 + 0.276 * t, -0.037 - 0.091 * j + 0.066 * sin(pi * t), 0.011],
          0.027,
          7,
        )
    }
    panel(canopy, i % 6 === 0 ? porcelain : i % 2 ? red : rust, MOBILE ? 2 : 4, MOBILE ? 3 : 6, (u, v) =>
      point(angle + (u * tau) / 24, v),
    )
    cord(
      canopy,
      straw,
      [0.01, 0.55, 1].map((v) => [...point(angle, v, -0.026), 0.014]),
      3,
    )
    rod(canopy, soot, [0, -0.448, 0], point(angle, 0.537), 0.014, 3)
    for (let edge of [0.233, 0.794, 0.962])
      panel(
        canopy,
        edge > 0.95 ? soot : brass,
        4,
        1,
        (u, v) => point(angle + (u * tau) / 24, edge + 0.021 * v, 0.011),
        1,
      )
  }
  band(canopy, brass, 0, 0.121, 0.176)
  for (let i = 0; i < 8; i++) {
    const [x, y, z] = point((tau * i) / 8, 1)
    cord(
      canopy,
      rust,
      [
        [x, y, z, 0.016],
        [x, y - 0.173, z, 0.042],
        [x, y - 0.419, z, 0.008],
      ],
      7,
    )
    oval(canopy, straw, x, y - 0.111, z, 0.073, 0.078, 0.074, 0, 1)
  }
}

function archer({ body, joint }) {
  const ink = 0x17192f,
    indigo = 0x2a3856,
    jade = 0x35afad
  carve(
    body,
    ink,
    [
      [-0.291, 0.211, 0.171],
      [-0.102, 0.223, 0.185],
      [0.319, 0.311, 0.214],
      [0.456, 0.372, 0.177],
      [0.506, 0.19, 0.143],
      [0.586, 0.097, 0.094],
    ],
    7,
    0.047,
  )
  for (let i = 0; i < 14; i++) {
    const a = (i * tau) / 14
    panel(body, i % 2 ? indigo : ink, 4, 9, (u, v) => {
      const t = a + u * 0.577 + v * 1.17
      const r = 0.236 + 0.251 * v + 0.036 * sin(v * pi * 3)
      return [
        r * sin(t) + v * v * 0.338,
        -0.111 - v * (0.703 + 0.16 * cos(i * 4) + 0.076 * sin(pi * u)),
        -0.29 * v + r * cos(t),
      ]
    })
  }
  for (let s of sides) {
    cord(body, s === 1 ? jade : porcelain, [
      [s * 0.109, 0.554, 0.062, 0.042],
      [s * 0.134, 0.409, 0.183, 0.039],
      [-s * 0.056, 0.13, 0.206, 0.043],
      [-s * 0.121, -0.019, 0.164, 0.023],
    ])
    const trail = joint(s * 0.163, -0.195, -0.076, (o, { t, w }) => {
      o.rotation.z = s * (0.223 * sin(2 * t + s) + 0.343 * w)
    })
    for (let i = 0; i < 4; i++) {
      const x = s * (0.072 + i * 0.076)
      cord(
        trail,
        i === 1 ? jade : ink,
        [
          [0, 0, 0, 0.071],
          [x, -0.214, -0.162, 0.081],
          [x * 0.83, -0.477, -0.533, 0.063],
          [x * 1.92, -0.748 + 0.16 * cos(i), -0.822, 0.027],
          [x * 1.637, -0.713 + 0.191 * cos(i), -1.282, 0.002],
        ],
        7,
      )
    }
  }
  band(body, brass, -0.048, 0.266, 0.171, 0.222, 5)
  band(body, porcelain, -0.078, 0.278, 0.037, 0.233, 7)
  const mask = joint(0, 0.501, 0.02, (o, { t, w }) => {
    o.rotation.y = 0.173 * cos(t * 2) * (1 - w)
    o.rotation.x = 0.173 * w
  })
  carve(
    mask,
    soot,
    [
      [0.003, 0.051, 0.061, 0.117],
      [0.098, 0.134, 0.129, 0.07],
      [0.257, 0.172, 0.163],
      [0.384, 0.16, 0.141],
      [0.437, 0.081, 0.071],
    ],
    5,
  )
  for (let s of sides) {
    inlay(mask, s, 0.068, 0.176, 0.195, 0.114, 0.036, 0.022, 0.012, 0xb4fffb, 2)
    for (let j = 0; j < 6; j++) {
      const x = s * (0.093 + j * 0.025)
      cord(
        mask,
        j % 2 ? porcelain : 0x91abb4,
        [
          [0.031 * s, 0.381, 0.071, 0.046],
          [x, 0.318, 0.036 - 0.019 * j, 0.057],
          [x * 1.24, 0.038, -0.08 - 0.045 * j, 0.049],
          [x * 1.74, -0.181, -0.267 - 0.042 * j, 0.039],
          [x * 2.83, -0.423 + 0.077 * j, -0.709, 0.003],
        ],
        7,
      )
    }
  }
  carve(
    mask,
    ink,
    [
      [0.296, 0.203, 0.208],
      [0.511, 0.171, 0.163, -0.044],
      [0.714, 0.127, 0.133, -0.146],
      [0.838, 0.047, 0.081, -0.217],
      [0.854, 0.009, 0.003, -0.214],
    ],
    7,
  )
  band(mask, brass, 0.337, 0.214, 0.043, 0.221, 1)
  // The archer draws a real asymmetric yumi. Its string stretches about
  // the nocking points while the arrow moves with the drawing hand.
  const quiver = joint(-0.341, 0.208, -0.223, (o, { w, h, t }) =>
    o.rotation.set(0.077 * cos(t * 4), -0.241, 0.456 - 0.193 * w + 0.176 * h),
  )
  carve(
    quiver,
    indigo,
    [
      [-0.618, 0.121, 0.113],
      [0.294, 0.149, 0.143],
      [0.342, 0.159, 0.157],
    ],
    7,
    0.082,
    17,
  )
  for (let y of [-0.548, 0.249, 0.349]) band(quiver, brass, y, 0.159, 0.046)
  for (let j = 0; j < 6; j++) {
    const a = (j * tau) / 6
    const bolt = group(quiver, 0.092 * sin(a), 0.284, 0.09 * cos(a))
    bolt.rotation.z = 0.172 * sin(a)
    const length = 0.426 + 0.073 * cos(4 * j)
    band(bolt, straw, length * 0.5, 0.011, length)
    for (let s of sides)
      vane(
        bolt,
        s > 0 ? 0x609a9e : porcelain,
        (t, u, h) => [s * 0.026 * t + 0.023 * u, length - 0.136 + 0.134 * t, 0.026 * h],
        7,
      )
  }
  for (let s of sides) {
    for (let i = 0; i < 4; i++) {
      const a = 0.299 + i * 0.141
      brush(
        mask,
        i % 2 ? brass : 0x83c3bc,
        (t) => [s * (0.037 + 0.091 * t) * (1 - 0.19 * i), a + 0.173 * t, 0.229 - 0.037 * i - 0.049 * t],
        0.013,
        1,
      )
    }
    coil(
      mask,
      brass,
      [
        [s * 0.049, 0.163, 0.199, 0.007],
        [s * 0.12, 0.142, 0.14, 0.009],
        [s * 0.097, 0.059, 0.138, 0.003],
      ],
      5,
    )
  }
  const bow = joint(0.311, 0.183, 0.686, (o, { t, w, h }) => {
    o.rotation.z = -0.53 - 0.106 * sin(2 * t) + 0.182 * w - 0.41 * h
    o.rotation.y = -0.173 + 0.571 * w
  })
  cord(body, indigo, [
    [0.239, 0.383, 0.037, 0.194],
    [0.352, 0.183, 0.344, 0.128],
    [0.329, 0.172, 0.634, 0.094],
  ])
  oval(body, porcelain, 0.311, 0.191, 0.669, 0.157, 0.239, 0.192)
  const string = joint(0.311, 0.183, 0.686, (o, { t, w, h }) => {
    o.rotation.copy(bow.parent.rotation)
    o.scale.z = 1 + 0.811 * w - 0.611 * h
  })
  for (let s of sides) {
    const len = s === 1 ? 1.509 : 1.132
    cord(
      bow,
      0x673835,
      [
        [0, 0, 0, 0.051],
        [0, s * 0.311, 0.131, 0.057],
        [0, s * len * 0.626, 0.134, 0.044],
        [0, s * len * 0.91, -0.031, 0.036],
        [0, s * len, 0, 0.014],
      ],
      3,
    )
    cord(
      bow,
      brass,
      [
        [0, 0, 0.049, 0.011],
        [0, s * 0.311, 0.191, 0.018],
        [0, s * len * 0.626, 0.177, 0.017],
        [0, s * len * 0.91, 0.007, 0.012],
        [0, s * len, 0.027, 0.006],
      ],
      1,
    )
    rod(string, jade, [0, s * len, 0], [0, 0, -0.314], 0.009, 2)
    for (let i = 0; i < 5; i++)
      rod(bow, brass, [0, s * (0.246 + 0.042 * i), 0.105], [0, s * (0.266 + 0.042 * i), 0.118], 0.069, 1)
  }
  const arrow = joint(0.31, 0.18, 0.369, (o, { w, h }) => {
    o.position
      .set(-0.075, 0, -0.314 * string.parent.scale.z)
      .applyQuaternion(string.parent.quaternion)
      .add(string.parent.position)
    o.rotation.y = -0.11 + 0.107 * w
  })
  rod(arrow, straw, [0, 0, -0.169], [0, 0, 1.29], 0.017, 3)
  rod(arrow, jade, [0, 0, 0.983], [0, 0, 1.447], 0.073, 2, "spire")
  oval(arrow, porcelain, 0, 0, 0, 0.161, 0.131, 0.157)
  const forearm = span(
    joint,
    (v) => v.set(-0.382, 0.063, 0.219),
    (v) => v.copy(arrow.parent.position),
  )
  carve(
    forearm,
    indigo,
    [
      [-0.053, 0.096, 0.102],
      [0.113, 0.147, 0.151],
      [0.638, 0.116, 0.112],
      [0.937, 0.076, 0.072],
    ],
    7,
  )
  cord(body, ink, [
    [-0.191, 0.354, 0, 0.166],
    [-0.382, 0.198, -0.049, 0.168],
    [-0.382, 0.063, 0.219, 0.143],
  ])
}

const procession = { beast: snowChild, hammer: nio, rocket: chochin, shield: parasol, lens: archer }
export function snowCast(art) {
  procession[art.role](art)
}
