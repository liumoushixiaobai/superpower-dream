// The attendants of the meridian. All five carry the same mint, ivory and
// marine enamel, but telegraph their attacks with different instruments.
import {
  group,
  p,
  rod,
  pi,
  tau,
  sin,
  cos,
  sides,
  grid,
  carve,
  oval,
  shard,
  spine,
  inlay,
} from "./actorStudio.js"
const gold = 0xd7a152,
  bronze = 0x985529,
  sea = 0x0e676b,
  white = 0xffebc7,
  light = 0xffc75b,
  mint = 0x61e5d3,
  wood = 0x712e21,
  deep = 0x14243b,
  lapis = 0x10498a,
  paper = 0xedd396
const detail = (n) => (MOBILE ? Math.ceil(n * 0.58) : n)
const arc = (o, c, v, f = 1) => spine(o, c, v, f, MOBILE ? 4 : 7)
function ring(o, c, x, y, z, r, a = 0, b = 0, k = 0.025, f = 1) {
  const g = grid(MOBILE ? 4 : 7, detail(40), (u, v) => {
    const radius = r + k * cos(u * tau)
    return [radius * cos(v * tau), radius * sin(v * tau), k * sin(u * tau)]
  })
  return p(o, g, c, x, y, z, 1, 1, 1, a, b, 0, f)
}
function cap(o, c, y, r, h, x = 0, z = 0, f = 1) {
  p(o, "pole", c, x, y, z, 2 * r, h, 2 * r, 0, 0, 0, f)
}
function turned(o, c, profile, finish = 1, n = 24) {
  return carve(
    o,
    c,
    profile.map(([y, r, z = 0]) => [y, r, r, z]),
    finish,
    0.025,
    detail(n),
  )
}
function compass(o, r, points = 8) {
  ring(o, gold, 0, 0, 0, r, 0, 0, r * 0.058)
  for (let i = 0; i < points; i++) {
    const a = (tau * i) / points,
      l = i % 2 ? 0.39 : 0.61
    shard(
      o,
      i % 2 ? gold : light,
      -r * 0.47 * sin(a),
      r * 0.47 * cos(a),
      0.007,
      r * 0.21,
      r * l * 1.7,
      r * 0.14,
      a,
      i % 2 ? 1 : 2,
    )
  }
  oval(o, mint, 0, 0, 0.019, r * 0.41, r * 0.41, r * 0.28, 0, 6)
}

// The guard steps into a thrust. The trident turns around the wrist rather
// than scaling toward the target. The free hand braces the small buckler.
function guard({ body, joint, height }) {
  carve(
    body,
    sea,
    [
      [-0.34, 0.28, 0.17],
      [-0.19, 0.196, 0.146],
      [-0.06, 0.18, 0.16],
      [0.085, 0.268, 0.208],
      [0.249, 0.36, 0.19],
      [0.326, 0.31, 0.158],
      [0.38, 0.097, 0.094],
    ],
    5,
    0.029,
  )
  cap(body, bronze, -0.172, 0.222, 0.064)
  for (const s of sides) {
    const pauldron = group(body, 0.351 * s, 0.26, 0.024)
    pauldron.rotation.z = 0.552 * s
    for (let j = 0; j < 3; j++) {
      const y = -0.074 + j * 0.074,
        r = 0.186 - j * 0.011
      carve(
        pauldron,
        j === 2 ? white : sea,
        [
          [y - 0.071, r, r],
          [y + 0.011, r - 0.018, r - 0.014],
          [y + 0.085, r * 0.39, r * 0.38],
        ],
        j === 2 ? 4 : 5,
        0.058,
      )
      cap(pauldron, gold, y - 0.062, r + 0.006, 0.021)
    }
    for (let j = 0; j < 4; j++) {
      const plate = (u, v, bias = 0) => {
        const x = u * (0.32 - j * 0.026)
        return [
          s * (x + 0.011),
          0.279 - 0.061 * j + 0.112 * u + 0.098 * v,
          0.221 - 0.168 * u * u + 0.037 * sin(pi * u) + 0.015 * sin(v * pi) - 0.005 * j + bias,
        ]
      }
      patch(body, j % 2 ? 0x378588 : lapis, 10, 5, plate, 5)
      patch(body, gold, 11, 1, (u, v) => plate(u, v * 0.159, 0.008), 1)
    }
    for (let j = 0; j < 6; j++) {
      const q = 0.058 + j * 0.042
      shard(body, gold, s * q, 0.09 + 0.114 * q, 0.227 - 1.38 * q * q, 0.031, 0.083, 0.027, 0.372 * s)
    }
    const sash = joint(0.24 * s, 0.32, -0.133, (o, { speed, h, w, t }) => {
      o.rotation.set(
        0.14 + 0.237 * speed + 0.057 * sin(4 * t) + 0.431 * h,
        -0.29 * s * w,
        0.116 * s * cos(t * 3),
      )
    })
    const hem = (u, t, d = 0) => [
      s * (0.09 + 0.167 * t + (u - 0.5) * (0.186 + 0.157 * t) + 0.117 * sin(t * 4)),
      -1.243 * t + 0.169 * u * t,
      -0.447 * t + 0.053 * sin(t * 8 + u * 5) + d,
    ]
    patch(sash, sea, 9, 17, hem, 7)
    for (let u of [0.062, 0.126, 0.901])
      patch(sash, u < 0.08 ? mint : gold, 1, 17, (a, t) => hem(u + a * 0.026, t, 0.009), 1)
    for (let i = 0; i < 3; i++)
      oval(body, bronze, s * 0.066, 0.062 - 0.071 * i, 0.161, 0.143, 0.085, 0.073, s * 0.11, 5)
    arc(body, white, [
      [0, 0.09, 0.212, 0.014],
      [s * 0.186, 0.103, 0.202, 0.029],
      [s * 0.306, 0.167, 0.122, 0.013],
      [s * 0.325, 0.284, 0.03, 0.009],
    ])
    for (let i = 0; i < 4; i++) {
      const a = s * (0.17 + i * 0.41)
      p(
        body,
        "blade",
        i % 2 ? sea : white,
        0.218 * sin(a),
        -0.17,
        0.186 * cos(a),
        0.116,
        0.289,
        0.26,
        pi - 0.24,
        a,
        0,
        5,
      )
    }
    // Raised kneecaps and overlapping sabatons.
    const leg = joint(s * 0.132, -0.279, 0, (o, { t, h, w, speed }) => {
      const step = s * sin(t * 9) * speed
      o.rotation.x = 0.34 * step + s * (0.23 * w - 0.25 * h)
      o.position.y = -0.279 + 0.078 * Math.max(step, 0)
    })
    const ankle = 0.28 - height
    carve(
      leg,
      bronze,
      [
        [ankle + 0.072, 0.065, 0.064, -0.04],
        [ankle + 0.253, 0.093, 0.084, -0.012],
        [-0.42, 0.084, 0.103, 0.037],
        [-0.357, 0.106, 0.096, 0.021],
        [-0.161, 0.136, 0.132, -0.021],
        [0.09, 0.106, 0.11],
      ],
      5,
      0.057,
      16,
    )
    carve(
      leg,
      sea,
      [
        [ankle + 0.027, 0.074, 0.088, -0.022],
        [ankle + 0.089, 0.097, 0.099, -0.026],
        [-0.551, 0.115, 0.11, 0.011],
        [-0.417, 0.128, 0.124, 0.037],
        [-0.344, 0.084, 0.073, 0.05],
      ],
      6,
      0.096,
      16,
    )
    oval(leg, gold, 0, -0.395, 0.135, 0.183, 0.237, 0.099, 0, 5)
    arc(leg, white, [
      [0, -0.382, 0.178, 0.022],
      [0, -0.569, 0.126, 0.018],
      [0, ankle + 0.082, 0.076, 0.006],
    ])
    carve(
      leg,
      deep,
      [
        [ankle, 0.09, 0.167, 0.054],
        [ankle + 0.055, 0.107, 0.199, 0.06],
        [ankle + 0.1, 0.093, 0.141, 0.031],
        [ankle + 0.14, 0.069, 0.083, -0.016],
      ],
      5,
      0.026,
      15,
    )
    for (let j = 0; j < 3; j++) cap(leg, gold, ankle + 0.112 + j * 0.047, 0.098, 0.017, 0, -0.026)

    arc(
      body,
      bronze,
      [
        [s * 0.313, 0.266, 0, 0.114],
        [s * 0.47, 0.096, -0.048, 0.097],
        [s * 0.47, -0.064, 0.01, 0.069],
        [s * 0.477, 0.025, 0.301, 0.099],
        [s * 0.49, 0.049, 0.388, 0.071],
      ],
      5,
    )
    arc(
      body,
      sea,
      [
        [s * 0.478, -0.044, 0.09, 0.09],
        [s * 0.484, -0.009, 0.194, 0.112],
        [s * 0.49, 0.048, 0.338, 0.084],
      ],
      6,
    )
  }
  const plate = group(body, 0, 0.197, 0.281)
  compass(plate, 0.095)
  const buckler = group(body, -0.49, 0.052, 0.455)
  buckler.rotation.y = -0.33
  oval(buckler, sea, 0, 0, 0, 0.618, 0.637, 0.157, 0, 6)
  compass(group(buckler, 0, 0, 0.081), 0.234, 12)
  ring(buckler, gold, 0, 0, 0, 0.304)
  for (let i = 0; i < 32; i++) {
    const a = (i * tau) / 32
    shard(
      buckler,
      i % 4 ? white : mint,
      0.272 * cos(a),
      0.272 * sin(a),
      0.052,
      0.038,
      i % 4 ? 0.02 : 0.047,
      0.021,
      a,
      i % 4 ? 1 : 2,
    )
  }
  // Attic helm with a horsehair comb, solid face guard and deep T-shaped slit.
  cap(body, deep, 0.394, 0.11, 0.182)
  oval(body, deep, 0, 0.541, 0, 0.336, 0.373, 0.34)
  carve(
    body,
    gold,
    [
      [0.549, 0.192, 0.198],
      [0.593, 0.214, 0.201],
      [0.71, 0.174, 0.164],
      [0.779, 0.084, 0.108],
      [0.8, 0.012, 0.015],
    ],
    1,
    0.014,
  )
  for (const s of sides) {
    const temple = group(body, 0.154 * s, 0.587, 0.021)
    for (let j = 0; j < 4; j++) {
      vane(
        temple,
        j % 2 ? white : gold,
        (t, u, h) => [
          s * (0.124 * t + 0.054 * u),
          0.039 + 0.229 * t + 0.025 * u - 0.046 * j,
          -0.099 * t - 0.044 * j + 0.061 * h,
        ],
        j % 2 ? 4 : 1,
      )
    }
    for (let j = 0; j < 3; j++) {
      brush(
        body,
        j === 0 ? bronze : gold,
        (t) => [s * (0.006 + 0.171 * t), 0.613 + 0.078 * t + 0.029 * j, 0.212 - 0.093 * t * t - 0.023 * j],
        0.014,
      )
    }
    inlay(body, s, 0.097, 0.536, 0.183, 0.161, 0.047, 0.027, 0.008, mint, 2)
    inlay(body, s, 0.099, 0.579, 0.204, 0.216, 0.054, 0.066, 0.012, white, 1)
    arc(
      body,
      gold,
      [
        [s * 0.176, 0.583, 0.069, 0.044],
        [s * 0.132, 0.495, 0.123, 0.064],
        [s * 0.108, 0.383, 0.159, 0.029],
      ],
      1,
    )
  }
  flare(body, 0, 0.678, 0.203, 0.054, mint)
  shard(body, gold, 0, 0.512, 0.187, 0.063, 0.253, 0.09)
  const plume = joint(
    0,
    0.753,
    -0.023,
    (o, { w, h, t }) => (o.rotation.z = 0.071 * sin(t * 4) + w * 0.22 - h * 0.26),
  )
  for (let i = 0; i < 20; i++) {
    const a = i * 0.118 - 0.52
    arc(
      plume,
      i % 5 ? sea : mint,
      [
        [0, 0.023, -0.018, 0.034],
        [0, 0.151 * cos(a), -0.181 * sin(a), 0.043],
        [0, 0.306 * cos(a), -0.506 * sin(a), 0.012],
      ],
      i % 5 ? 7 : 6,
    )
  }
  const spear = joint(0.49, 0.049, 0.388, (o, { w, h, t }) => {
    o.rotation.x = 0.26 + 0.04 * cos(t * 3) + w * 0.99 + h * 1.28
    o.rotation.z = -0.196 + 0.241 * w
    o.position.z = 0.388 - 0.149 * w + 0.308 * h
  })
  for (let j = 0; j < 4; j++) {
    const y = 0.063 - 0.041 * j
    arc(
      spear,
      bronze,
      [
        [-0.033, y, -0.026, 0.024],
        [-0.045, y, 0.043, 0.023],
        [0.008, y, 0.069, 0.022],
        [0.058, y, 0.041, 0.014],
      ],
      5,
    )
  }
  cap(spear, wood, 0.196, 0.032, 2.24, 0, 0, 3)
  for (let i = -2; i < 3; i++) cap(spear, gold, 0.038 * i, 0.058, 0.023)
  for (const s of sides)
    arc(spear, gold, [
      [0, 0.802, 0, 0.061],
      [s * 0.146, 0.955, 0, 0.029],
      [s * 0.179, 1.109, 0, 0.048],
      [s * 0.156, 1.381, 0, 0.002],
    ])
  shard(spear, light, 0, 1.25, 0, 0.13, 0.55, 0.107, 0, 2)
  compass(group(spear, 0, 1.04, 0.017), 0.116)
}

// The folio is held upright to show the atlas to the player. Its parchment
// curls from the binding. Four distinct leaves turn on the spine.
function atlas({ body, joint }) {
  const bend = (t) => 0.091 * sin(pi * t) - 0.045 * t
  for (const s of sides) {
    const half = group(body)
    half.rotation.y = -0.18 * s
    p(half, "soft", sea, 0.448 * s, 0, -0.102, 0.924, 1.235, 0.107, 0, 0, 0, 5)
    for (let j = 0; j < 6; j++) {
      const sheet = grid(detail(14), detail(4), (u, v) => [
        s * u * (0.864 - j * 0.005),
        (v - 0.5) * (1.14 - j * 0.006),
        bend(u) + j * 0.014 - 0.048 + 0.01 * sin(v * pi),
      ])
      p(half, sheet, j % 2 ? white : paper, 0, 0, 0, 1, 1, 1, 0, 0, 0, 7)
    }
    for (const y of sides) {
      const x = s * 0.82
      p(half, "cube", gold, x, y * 0.557, -0.033, 0.134, 0.117, 0.07, 0, 0, 0, 1)
      arc(half, bronze, [
        [0, y * 0.498, 0.047, 0.006],
        [s * 0.41, y * 0.498, 0.131, 0.005],
        [x, y * 0.498, 0.008, 0.006],
      ])
      if (y === 1)
        for (let i = 0; i < 5; i++) {
          const v = -0.212 - 0.045 * i
          arc(
            half,
            lapis,
            [
              [s * 0.141, v, 0.083, 0.006],
              [s * 0.373, v, 0.123, 0.009],
              [s * (0.74 - 0.059 * (i % 3)), v, 0.087, 0.006],
            ],
            5,
          )
        }
    }
    const chart = group(half, s * 0.406, 0.144, 0.114)
    compass(chart, 0.235, 12)
    for (let k = 0; k < 7; k++) {
      const a = k * 2.4
      shard(chart, lapis, 0.311 * cos(a), 0.312 * sin(a), 0.018, 0.046, 0.079, 0.041, a, 0)
    }
    for (let i = 0; i < 2; i++) {
      const leaf = joint(0, 0, 0.04, (o, { t, h, w }) => {
        o.rotation.y = -s * (0.14 + (0.35 + 0.64 * i) * (0.5 + 0.47 * cos(t * (3 + i))) + w * 0.39 + h * 0.86)
      })
      const g = grid(detail(18), detail(7), (u, v) => [
        s * 0.81 * u,
        (v - 0.5) * 1.08,
        0.128 * sin(pi * u) + 0.022 * cos(v * 4) * u,
      ])
      p(leaf, g, i ? white : paper, 0, 0, -0.026 * i, 1, 1, 1, 0, 0, 0, 7)
      for (let j = 0; j < 3; j++) {
        const a = 0.161 + j * 0.085
        arc(
          leaf,
          bronze,
          [
            [s * 0.085, a, 0.058, 0.007],
            [s * 0.414, a, 0.141, 0.006],
            [s * 0.669, a, 0.077, 0.006],
          ],
          5,
        )
      }
      // Page ruling, broken words and a hand-engraved star chart. Ink
      // follows the same curling surface as each parchment leaf.
      const inkLine = (x, y, d = 0.003) => [
        s * 0.81 * x,
        y,
        0.128 * sin(pi * x) + 0.022 * cos((y / 1.08 + 0.5) * 4) * x - 0.026 * i + d,
      ]
      for (let j = 0; j < 2; j++) {
        const x = 0.074 + 0.027 * j,
          y = 0.47 - 0.023 * j
        for (let a of sides) {
          patch(leaf, j ? gold : sea, 12, 1, (t, v) => inkLine(x + (1 - 2 * x) * t, a * y + v * 0.007), 1)
          patch(
            leaf,
            j ? gold : sea,
            1,
            10,
            (t, v) => inkLine((a < 0 ? x : 1 - x) + t * 0.009, (v * 2 - 1) * y),
            1,
          )
          flare(leaf, ...inkLine(x, a * y, 0.008), 0.036, sea, 5)
          flare(leaf, ...inkLine(1 - x, a * y, 0.008), 0.036, sea, 5)
        }
      }
      for (let row = 0; row < 5; row++) {
        const y = 0.357 - row * 0.042
        for (let b = 0; b < 6; b++) {
          const l = 0.059 + 0.041 * cos(row * 1.856 + b)
          patch(
            leaf,
            row === 0 ? 0x8f2734 : deep,
            4,
            1,
            (u, v) => inkLine(0.176 + b * 0.113 + u * l, y + v * 0.012 + 0.002 * sin(u * 9)),
            5,
          )
        }
      }
      const span = s > 0 ? 0.267 : 0.241
      const at = (t, r = 1) =>
        inkLine(0.489 + r * span * cos(t * tau), -0.138 + r * span * 0.81 * sin(t * tau), 0.006)
      for (let j = 0; j < 3; j++)
        patch(leaf, j === 1 ? gold : lapis, 32, 1, (u, v) => at(u, 1 + 0.101 * j + 0.028 * v), 1)
      for (let j = 0; j < 12; j++) {
        const x = 0.489 + 0.292 * cos((j * tau) / 12),
          y = -0.138 + 0.234 * sin((j * tau) / 12)
        flare(leaf, ...inkLine(x, y, 0.013), j % 3 ? 0.012 : 0.034, j % 3 ? bronze : sea, 5)
      }
      if (s === 1) compass(group(leaf, s * 0.414, -0.131, 0.156 - 0.026 * i), 0.139, 12)
      else {
        const trace = [
          [-0.134, -0.034],
          [-0.073, 0.122],
          [0.063, 0.046],
          [0.17, 0.118],
          [0.06, -0.077],
          [-0.007, -0.147],
          [-0.134, -0.034],
        ]
        for (let j = 1; j < trace.length; j++) {
          const [a, b] = trace[j - 1],
            [x, y] = trace[j]
          patch(
            leaf,
            sea,
            5,
            1,
            (u, v) => inkLine(0.489 + a * (1 - u) + x * u + 0.008 * v, -0.138 + b * (1 - u) + y * u, 0.009),
            5,
          )
          flare(leaf, ...inkLine(0.489 + x, -0.138 + y, 0.013), 0.029, j % 2 ? gold : lapis, 1)
        }
      }
    }
  }
  cap(body, wood, 0, 0.076, 1.217)
  for (let j = -2; j <= 2; j++) cap(body, gold, j * 0.265, 0.084, 0.059)
  const quill = joint(0.626, 0.108, 0.326, (o, { w, t, h }) => {
    o.rotation.z = -0.585 + 0.17 * sin(t * 3) + w * 0.569
    o.position.x = 0.626 + sin(t * 5) * 0.112 - 0.43 * w
    o.position.y = 0.108 + 0.068 * cos(t * 8) - h * 0.244
  })
  arc(quill, gold, [
    [0, 0, 0, 0.003],
    [0, 0.178, 0, 0.031],
    [0.065, 0.716, -0.061, 0.02],
    [0, 1.246, -0.179, 0.003],
  ])
  for (const s of sides)
    for (let i = 0; i < 15; i++) {
      const a = i / 15,
        w = 0.206 * sin(pi * (0.097 + 0.9 * a)) ** 0.6
      arc(
        quill,
        i % 4 ? lapis : mint,
        [
          [0.054, 0.278 + a * 0.79, -a * 0.1, 0.025],
          [0.06 + s * 0.73 * w, 0.332 + a * 0.79, -a * 0.113, 0.042],
          [0.028 + s * w, 0.446 + a * 0.79, -a * 0.157, 0.006],
        ],
        6,
      )
    }
  const ribbon = joint(0, -0.55, 0, (o, { t }) => {
    o.rotation.y = 0.31 * cos(t * 2)
    o.rotation.z = 0.23 * sin(t * 3)
  })
  p(
    ribbon,
    grid(4, detail(38), (u, t) => [
      0.32 * sin(2 * pi * t) * t + 0.116 * (u - 0.5),
      -0.953 * t,
      0.17 * sin(9 * t) + 0.064 * u,
    ]),
    0xb43834,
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
  shard(ribbon, gold, 0, -0.961, 0.098, 0.148, 0.21, 0.041)
}

import { nautilus, anemone, whale } from "./oceanCast.js"
import { patch, brush, flare, vane } from "./actorSculpt.js"
export function orbitCast(art) {
  ;({ lancer: guard, scribe: atlas, shield: nautilus, lens: anemone, hammer: whale })[art.role](art)
}
