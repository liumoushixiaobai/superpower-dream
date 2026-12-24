import { vane, patch, brush, braid, coil, flare } from "./actorSculpt.js"
// Living seed dispersal in the inverted canopy. The first three seed vessels
// signal their attacks by opening, compressing or ripening, respectively.
import { p, spine, oval, group, sides, pi, tau, sin, cos, grid, carve, rod } from "./actorStudio.js"
import { profile } from "./workshop.js"
const jade = 0x12533a,
  sprout = 0x7daa30,
  sap = 0xced83d,
  plum = 0x5a154b,
  coral = 0xf63344,
  pollen = 0xffcd57,
  peach = 0xff8944,
  vanilla = 0xffedac
const budget = (n) => (MOBILE ? Math.floor(0.6 * n) : n)
function frond(o, hue, x, y, z, w, h, tip, turn, a, twist = 0) {
  const f = group(o, x, y, z)
  f.rotation.set(a, turn, twist, "YXZ")
  const skin = grid(budget(6), budget(9), (u, t) => {
    const side = u - 0.5,
      l = sin(pi * t) ** 0.72
    return [side * w * l, t * h, tip * t * t + l * (0.086 + 0.033 * sin(16 * t)) * Math.abs(side) * 2]
  })
  p(f, skin, hue, 0, 0, 0, 1, 1, 1, 0, 0, 0, 7)
  spine(
    f,
    0xe8bd63,
    [
      [0, 0.031, 0.01, 0.015],
      [0, h * 0.49, tip * 0.24 + 0.011, 0.012],
      [0, h, tip, 0.001],
    ],
    0,
    4,
  )
}
// The trap opens both hinged leaves. The taper of each bristle points inward.
function trap({ joint, body, height }) {
  // Young traps unfurl at either side. When the parent inhales they
  // straighten their stems, extending the visual pull toward the player.
  for (let s of sides) {
    const tendril = joint(s * 0.39, -0.327, -0.261, (o, { w, t, h }) => {
      o.rotation.x = 0.077 * sin(t * 4) + 0.527 * w - 0.144 * h
      o.rotation.z = s * (0.176 * sin(t * 4.17) - 0.214 * w + 0.139 * h)
    })
    coil(
      tendril,
      jade,
      [
        [0, -0.386, 0, 0.089],
        [s * 0.282, 0.082, -0.097, 0.064],
        [s * 0.564, 0.466, 0.014, 0.044],
        [s * 0.436, 0.84, 0.218, 0.031],
        [s * 0.303, 0.754, 0.288, 0.009],
      ],
      7,
    )
    for (let i = 0; i < 7; i++) {
      const q = i / 7
      vane(
        tendril,
        i % 2 ? sap : sprout,
        (t, u, h) => [
          s * (0.168 + 0.421 * q + 0.162 * t + 0.093 * u),
          -0.213 + 0.669 * q + 0.284 * t,
          0.088 * h + 0.129 * t - 0.097 * sin(5 * q),
        ],
        8,
        jade,
      )
    }
    const mouth = group(tendril, s * 0.449, 0.833, 0.193)
    for (let j = 0; j < 6; j++) {
      const a = (tau * j) / 6
      const bud = group(mouth)
      bud.rotation.z = a
      vane(
        bud,
        j % 2 ? coral : 0xfb9051,
        (t, u, h) => [0.087 * u, 0.188 * t, 0.086 * h + 0.151 * t],
        8,
        pollen,
      )
    }
    oval(mouth, plum, 0, 0, 0.117, 0.206, 0.197, 0.121)
    flare(mouth, 0, 0, 0.183, 0.051, pollen)
  }
  spine(
    body,
    jade,
    [
      [0, -height, 0, 0.35],
      [-0.14, -0.81, -0.13, 0.2],
      [0.11, -0.49, -0.18, 0.163],
      [0, 0.04, -0.22, 0.224],
    ],
    3,
    11,
  )
  for (let i = 0; i < 10; i++) {
    const a = (tau * i) / 10
    frond(
      body,
      i % 2 ? sprout : jade,
      0.07 * sin(a),
      -height,
      0.07 * cos(a),
      0.45,
      0.94,
      -0.47,
      a,
      0.95 + 0.17 * cos(i * 3),
    )
  }
  oval(body, plum, 0, 0.02, -0.18, 1.03, 0.52, 0.63)
  for (let s of sides) {
    spine(
      body,
      sprout,
      [
        [s * 0.11, -0.52, -0.15, 0.074],
        [s * 0.33, -0.2, -0.23, 0.082],
        [s * 0.48, 0.02, -0.23, 0.08],
        [s * 0.65, 0.18, -0.17, 0.012],
      ],
      4,
      6,
    )
    oval(body, 0x9db834, s * 0.48, 0.02, -0.197, 0.26, 0.39, 0.3, 0, 7)
    const jaw = joint(0, 0.04, -0.22, (j, { t, w, h }) => {
      j.rotation.x = -s * (0.39 + 0.076 * sin(t * 3) + w * 0.36 - 0.54 * h)
      j.rotation.z = sin(t * 2.2) * 0.038
    })
    const pt = (u, r, inside) => {
      const a = pi * u
      return [
        0.825 * cos(a) * r,
        s * (0.13 + 0.21 * r * r + 0.026 * sin(a * 8) * r + inside),
        sin(a) * r * 0.95,
      ]
    }
    for (const side of [0, -0.073])
      p(
        jaw,
        grid(budget(40), budget(9), (u, v) => pt(u, v, side)),
        side ? 0xb8174d : 0x71ab31,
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
    const lip = []
    for (let i = 0; i <= 18; i++) {
      const a = i / 18,
        [x, y, z] = pt(a, 1, 0)
      lip.push([x, y, z, 0.041])
      if (i > 0 && i < 18) {
        const height = 0.22 + 0.09 * cos(3 * i)
        spine(
          jaw,
          vanilla,
          [
            [x, y, z, 0.038],
            [x * 1.055, y - s * 0.072, z * 1.06, 0.025],
            [x * 0.99, y - s * height, z * 1.16, 0.002],
          ],
          4,
          5,
        )
      }
      if (i % 2 === 0) {
        const lines = [0.16, 0.47, 0.83, 0.99].map((r) => [...pt(a, r, 0.016), 0.018 - r * 0.014])
        spine(jaw, sap, lines, 3, 4)
      }
      if (i % 3 === 0) oval(jaw, 0xffaa32, ...pt(a, 0.72, 0.02), 0.076, 0.065, 0.08)
    }
    spine(jaw, sap, lip, 4, budget(8))
  }
  const tongue = joint(0, -0.07, 0.04, (j, { t, w, h }) => {
    j.rotation.x = sin(t * 7) * 0.19
    j.scale.z = 1 + w + h
  })
  spine(
    tongue,
    coral,
    [
      [0, 0, 0, 0.063],
      [0.09, -0.08, 0.39, 0.056],
      [0, 0.09, 0.59, 0.046],
      [-0.051, 0.075, 0.72, 0.011],
    ],
    4,
  )
  oval(tongue, pollen, 0, 0.074, 0.61, 0.09, 0.099, 0.13, 0, 2)
}
// Floating umbels inflate their hand-scalloped bell when preparing a dive.
function jelly({ joint, body }) {
  const hood = joint(0, 0.05, 0, (j, { t, w, h }) => {
    const s = 1 + 0.09 * sin(t * 5) + 0.12 * w - 0.23 * h
    j.scale.set(s, 1.04 / s, s)
  })
  function rim(a, v) {
    const r = 0.67 * sin(v * pi * 0.56) * (1 + 0.078 * cos(10 * a))
    return [r * cos(a), 0.64 * cos(v * pi * 0.55) + 0.065 * sin(10 * a) * v, r * sin(a)]
  }
  const count = MOBILE ? 4 : 7
  for (let i = 0; i < 10; i++) {
    const petal = grid(count, budget(12), (u, v) => rim((tau * (i + u)) / 10, v))
    p(hood, petal, i % 2 ? 0xfa6c87 : 0xbb438b, 0, 0, 0, 1, 1, 1, 0, 0, 0, 6)
    const a = (i * tau) / 10
    spine(
      hood,
      vanilla,
      Array.from({ length: 6 }, (_, j) => [...rim(a, j * 0.2), 0.008 + (0.007 * j) / 5]),
      2,
      4,
    )
    for (let k = 0; k < 3; k++) {
      const u0 = 0.14 + 0.237 * k
      patch(
        hood,
        k === 1 ? 0xfccca8 : 0xeb8eab,
        2,
        13,
        (u, t) => {
          const [x, y, z] = rim(a + 0.628 * (u0 + 0.083 * u * sin(pi * t)), 0.271 + 0.671 * t)
          return [x * 1.018, y * 1.021, z * 1.018]
        },
        k === 1 ? 6 : 4,
      )
    }
    for (let j = 1; j <= 4; j++) {
      const [x, y, z] = rim(a + 0.314, 0.551 + j * 0.081)
      p(
        hood,
        "gem",
        j % 2 ? vanilla : pollen,
        x * 1.021,
        y * 1.021,
        z * 1.021,
        0.042,
        0.059,
        0.041,
        0.52,
        -a,
        0,
        2,
      )
    }
    const [x, y, z] = rim(a, 1)
    oval(hood, 0xffbf8b, x, y, z, 0.106, 0.12, 0.106, 0, 4)
    if (i % 2 === 1) frond(hood, 0xffe4b4, 0, 0.53, 0, 0.13, 0.4, -0.11, a, 0.78)
  }
  const gown = joint(0, -0.061, 0, (o, { w, t, h }) => {
    o.rotation.y = -t * 0.469
    o.scale.setScalar(0.969 + 0.211 * w + 0.083 * cos(t * 3.63) - 0.113 * h)
  })
  for (let j = 0; j < 12; j++) {
    const g = group(gown)
    g.rotation.y = (tau * j) / 12
    vane(
      g,
      j % 2 ? 0x903762 : 0xffab88,
      (t, u, h) => [0.118 * u + 0.049 * sin(t * 7), -0.693 * t, 0.187 + 0.101 * sin(pi * t) + 0.098 * h],
      8,
      pollen,
    )
    braid(
      g,
      vanilla,
      (t) => [0.067 * sin(7 * t), -1.058 * t, 0.239 + 0.163 * sin(4 * t + 3 * j), 0.009 * (1 - 0.56 * t)],
      MOBILE ? 7 : 11,
      6,
    )
  }
  oval(body, 0xff8058, 0, 0.018, 0, 0.78, 0.67, 0.78, 0, 2)
  const silk = joint(0, -0.06, 0, (j, { t, h, w }) => {
    j.rotation.y = t * 0.35
    j.rotation.z = 0.16 * sin(t * 3)
    j.rotation.x = 0.21 * cos(t * 2) - h * 0.86
    j.scale.y = 0.86 + 0.13 * sin(t * 4) + 0.32 * w
  })
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12,
      l = 0.68 + 0.46 * (i % 2) + 0.18 * sin(5 * i)
    const hair = grid(2, budget(16), (u, v) => {
      let r = 0.46 + 0.08 * sin(v * 6 + i * 0.1)
      return [
        r * sin(a + v * 0.92) + (u - 0.5) * 0.093 * (1 - v),
        -v * l,
        r * cos(a + v * 0.92) + 0.063 * sin(13 * v),
      ]
    })
    p(silk, hair, i % 2 ? 0xff787d : 0xffdbb8, 0, 0, 0, 1, 1, 1, 0, 0, 0, 6)
    const q = hair.attributes.position
    oval(silk, pollen, q.getX(q.count - 1), -l, q.getZ(q.count - 1), 0.037, 0.072, 0.037, 0, 2)
  }
}
// A segmented baobab cone throws seeds from its tubular flowers.
function mortar({ body, joint, height }) {
  const red = 0x973040
  carve(
    body,
    0x4a2530,
    [
      [-height, 0.4, 0.32],
      [-0.7, 0.36, 0.37],
      [-0.31, 0.41, 0.41],
      [0.08, 0.45, 0.45],
      [0.53, 0.21, 0.22],
      [0.66, 0.01, 0.01],
    ],
    3,
    0.16,
  )
  for (let k = 0; k < 4; k++)
    for (let j = 0; j < 8; j++) {
      const a = ((j + k * 0.5) * tau) / 8
      const r = 0.4 - 0.04 * k,
        y = -0.91 + k * 0.31
      const cup = group(body, r * sin(a), y, r * cos(a))
      cup.rotation.y = a
      p(cup, "feather", [red, 0xbc3b25, 0xe05822, peach][k], 0, 0, 0, 0.39, 0.69, 0.64, 0.52, 0, 0, 4)
      p(cup, "feather", pollen, 0.008, 0.052, 0.035, 0.11, 0.53, 0.58, 0.54, 0, 0, 4)
    }
  for (const s of sides) {
    spine(
      body,
      jade,
      [
        [s * 0.1, -0.45, 0.0, 0.114],
        [s * 0.52, -0.28, 0, 0.1],
        [s * 0.73, 0.25, -0.11, 0.055],
        [s * 0.46, 0.58, -0.22, 0.012],
      ],
      3,
      6,
    )
    frond(body, sprout, s * 0.56, -0.17, -0.07, 0.31, 0.8, 0.21, -0.33, 0.02, -s * 0.85)
  }
  for (let s of sides) {
    const bracts = joint(s * 0.384, -0.413, -0.158, (o, { t, w, h }) => {
      o.rotation.z = s * (0.183 * cos(t * 3) + 0.416 * w - 0.714 * h)
      o.rotation.y = 0.313 * s * sin(4 * t)
    })
    for (let i = 0; i < 7; i++) {
      const a = i / 7
      vane(
        bracts,
        i % 2 ? jade : sprout,
        (t, u, h) => [
          s * (0.581 * t + 0.158 * u),
          0.988 * t - 0.439 * a + 0.131 * u,
          0.119 * h - 0.296 * t + 0.316 * a,
        ],
        8,
        sap,
      )
      vane(
        bracts,
        i % 2 ? coral : 0xff6c44,
        (t, u, h) => [
          s * (0.411 * t + 0.121 * u),
          0.792 * t - 0.396 * a + 0.138 * u,
          0.126 * h + 0.157 * t + 0.189 * a,
        ],
        8,
        pollen,
      )
    }
  }
  const cannon = joint(0, 0.16, 0.27, (j, { t, w, h }) => {
    j.rotation.x = 1.19 + 0.06 * sin(t * 2) + w * 0.21 - 0.31 * h
    j.scale.y = 1 + w * 0.21 - h * 0.33
  })
  for (let i = 0; i < 17; i++) {
    const g = group(cannon)
    g.rotation.y = (tau * i) / 17
    vane(
      g,
      i % 2 ? coral : 0xef8246,
      (t, u, h) => [0.074 * u, 0.341 + 0.441 * t, 0.171 + 0.253 * t + 0.102 * h],
      8,
      pollen,
    )
    coil(
      g,
      vanilla,
      [
        [0, 0.476, 0.149, 0.013],
        [0, 0.57, 0.192, 0.013],
        [0, 0.701, 0.243, 0.007],
      ],
      7,
      4,
    )
    p(g, "gem", pollen, 0, 0.706, 0.245, 0.058, 0.067, 0.048, 0, 0, 0, 2)
  }
  p(
    cannon,
    profile(
      [
        [0.13, 0],
        [0.24, 0.14],
        [0.19, 0.41],
        [0.23, 0.54],
        [0.38, 0.65],
        [0.39, 0.69],
        [0.28, 0.72],
        [0.18, 0.58],
        [0.13, 0.38],
        [0, 0.31],
      ],
      budget(26),
    ),
    0xff7726,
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
  for (let i = 0; i < 9; i++) {
    const t = (tau * i) / 9
    p(
      cannon,
      "blade",
      i % 2 ? pollen : vanilla,
      0.28 * sin(t),
      0.67,
      0.28 * cos(t),
      0.17,
      0.28,
      0.31,
      1.92,
      t,
      0,
      7,
    )
  }
  oval(cannon, coral, 0, 0.51, 0, 0.28, 0.21, 0.28, 0, 2)
}
function reed({ joint, body, height }) {
  for (let k = -2; k <= 2; k++) {
    const h = 1.19 - 0.33 * Math.abs(k) + 0.09 * k
    const stalk = group(body, k * 0.255, -height + 0.03, 0)
    stalk.rotation.z = -k * 0.132
    const l = (height + h) / 5
    for (let j = 0; j < 5; j++) {
      const y = l * j
      p(stalk, "pole", j % 2 ? jade : 0x407642, 0, y + l * 0.5, 0, 0.18, l, 0.18, 0, 0, 0, 3)
      p(stalk, "pole", 0xd5d45a, 0, y, 0, 0.215, 0.058, 0.215, 0, 0, 0, 3)
      if (j !== 1) frond(stalk, sprout, 0, y, 0, 0.14, 0.63, 0.15, 1.24 * j + k, 0.92)
    }
  }
  for (let s of sides) {
    const branch = joint(0.354 * s, -0.396, -0.17, (o, { t, w, h }) => {
      o.rotation.z = s * (0.144 * cos(3 * t) + 0.346 * w - 0.416 * h)
    })
    coil(
      branch,
      jade,
      [
        [0, -0.633, 0, 0.053],
        [s * 0.113, 0.043, 0.026, 0.047],
        [s * 0.374, 0.347, 0.119, 0.027],
        [s * 0.494, 0.751, 0.054, 0.011],
      ],
      7,
    )
    for (let i = 0; i < 9; i++) {
      const q = i / 9
      vane(
        branch,
        i % 3 ? sprout : 0x7aba58,
        (t, u, h) => [
          s * (0.068 + 0.429 * q + 0.346 * t),
          -0.081 + q * 0.828 + 0.164 * t + 0.099 * u,
          0.087 * h + 0.159 * cos(i) * t,
        ],
        8,
        sap,
      )
      if (i % 2)
        oval(branch, 0xcd62b3, s * (0.139 + 0.419 * q), q * 0.777, 0.114, 0.087, 0.181, 0.083, -s * 0.413)
    }
  }
  const bud = joint(0, 0.05, 0.12, (j, { t, w, h }) => {
    j.rotation.z = t * 0.32
    j.scale.setScalar(1 - 0.28 * w + 0.24 * h)
  })
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12
    p(bud, "blade", i % 2 ? plum : 0xbf8cfa, 0, 0, 0, 0.31, 0.74, 1.15, 0.46, 0, a, 7)
  }
  for (let s of sides)
    spine(
      bud,
      pollen,
      [
        [0, 0, 0.01, 0.022],
        [s * 0.36, 0.17, 0.18, 0.022],
        [s * 0.68, 0.24, 0.42, 0.013],
        [s * 0.83, 0.3, 0.59, 0.003],
      ],
      4,
    )
  for (let j = 0; j < 19; j++) {
    const g = group(bud)
    g.rotation.z = (tau * j) / 19
    vane(
      g,
      j % 2 ? 0x9855ad : 0xdca6fb,
      (t, u, h) => [0.096 * u, 0.114 + 0.294 * t, 0.089 + 0.196 * t + 0.061 * h],
      8,
      vanilla,
    )
    const r = 0.176 + 0.054 * cos(j * 3.17)
    coil(
      g,
      vanilla,
      [
        [0, 0, 0, 0.017],
        [0, r, 0.164, 0.011],
        [0, r + 0.143, 0.331, 0.007],
      ],
      7,
      4,
    )
    p(g, "gem", pollen, 0, r + 0.143, 0.331, 0.048, 0.064, 0.051, 0, 0, 0, 2)
  }
  p(bud, "spire", vanilla, 0, 0, 0.38, 0.12, 0.89, 0.12, pi / 2, 0, 0, 2)
}
function mushroom({ body, joint, height }) {
  const stalk = 0xffdfb4
  carve(
    body,
    stalk,
    [
      [-1, 0.36, 0.33],
      [-0.69, 0.57, 0.49],
      [-0.23, 0.52, 0.45],
      [0.31, 0.34, 0.33],
      [0.57, 0.45, 0.43],
      [0.74, 0.21, 0.18],
    ],
    7,
    0.07,
    32,
  )
  const cap = joint(0, 0.28, 0, (j, { t, w, h }) => {
    j.rotation.x = -0.189 + 0.046 * sin(3 * t) - w * 0.176 + 0.249 * h
    j.rotation.z = sin(t * 4) * 0.061
  })
  function top(a, t) {
    const r = 1.18 * sin(t * pi * 0.53) * (1 + 0.042 * sin(a * 5))
    return [r * sin(a), 0.83 * cos(t * pi * 0.53) + 0.05 * sin(a * 7) * t, r * cos(a)]
  }
  p(
    cap,
    grid(budget(64), budget(16), (u, v) => top(u * tau, v)),
    0xb72720,
    0,
    0,
    0,
    1,
    1,
    1,
    0,
    0,
    0,
    4,
  )
  p(cap, "bead", stalk, 0, -0.09, 0, 2.3, 0.28, 2.3, 0, 7)
  for (let i = 0; i < 36; i++) {
    const a = (tau * i) / 36
    const [x, y, z] = top(a, 1)
    spine(
      cap,
      0x813536,
      [
        [x * 0.16, -0.19, z * 0.16, 0.054],
        [x * 0.55, -0.24, z * 0.55, 0.023],
        [x, y, z, 0.012],
      ],
      3,
      4,
    )
    const t = 0.13 + ((i * 0.214) % 1) * 0.78
    const [X, Y, Z] = top(a * 5, t)
    const size = 0.18 + 0.09 * cos(i * 11)
    oval(cap, 0xffbe85, X, Y, Z, size, size * 0.55, size)
  }
  // A ruffled annulus separates the gills from the mushroom stipe.
  for (let j = 0; j < 19; j++) {
    const g = group(body)
    g.rotation.y = (tau * j) / 19
    vane(
      g,
      j % 2 ? 0xefae63 : 0xffca77,
      (t, u, h) => [0.116 * u, -0.316 - 0.392 * t, 0.412 + 0.231 * t + 0.084 * h],
      8,
      0xffdc96,
    )
  }
  for (let s of sides) {
    brush(body, plum, (t) => [s * (0.067 + 0.212 * t), 0.022 + 0.049 * t, 0.468 - 0.039 * t * t], 0.038, 7)
    brush(body, 0xb2683f, (t) => [s * 0.109 * t, -0.199 + 0.033 * t, 0.478 - 0.018 * t * t], 0.021, 7)
    oval(body, 0x331328, 0.16 * s, 0.015, 0.411, 0.103, 0.19, 0.087, -s * 0.17)
    oval(body, vanilla, 0.17 * s, 0.048, 0.449, 0.044, 0.053, 0.028)
    const hand = joint(s * 0.39, -0.24, 0, (j, { t, w, h }) => {
      j.rotation.z = s * (-0.68 + 0.12 * cos(4 * t) + w * 1.66 - h * 0.79)
      j.rotation.y = -s * (0.44 + 0.92 * h)
    })
    spine(
      hand,
      stalk,
      [
        [0, 0, 0, 0.193],
        [s * 0.41, -0.064, 0, 0.164],
        [0.774 * s, 0, 0, 0.201],
      ],
      7,
    )
    oval(hand, 0xaf3628, s * 0.77, 0, 0, 0.84, 0.93, 0.81)
    for (let i = 0; i < 4; i++) oval(hand, 0xe05222, s * (0.53 + 0.16 * i), 0.22, 0.24, 0.22, 0.37, 0.29)
    const foot = joint(
      0.26 * s,
      -0.83,
      0.015,
      (j, { speed, t }) => (j.rotation.x = s * speed * 0.42 * sin(t * 11)),
    )
    coil(
      foot,
      stalk,
      [
        [0, 0.081, 0, 0.149],
        [0, -0.201, 0.063, 0.145],
        [0, -0.454, 0.106, 0.119],
      ],
      7,
    )
    for (let j = 0; j < 3; j++)
      p(
        foot,
        "pole",
        j === 1 ? 0xc98048 : 0xeeab63,
        0,
        -0.264 - j * 0.055,
        0.088,
        0.289,
        0.049,
        0.316,
        0,
        0,
        0.053 * s,
        7,
      )
    oval(foot, 0x815334, 0, -height + 0.99, 0.12, 0.55, 0.36, 0.86)
  }
}
export function groveCast(art) {
  ;({ magnet: trap, drone: jelly, rocket: mortar, lens: reed, hammer: mushroom })[art.role](art)
}
