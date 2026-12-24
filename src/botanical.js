import { undergrowth, lanes } from "./gardenLanes.js"
import { upperGarden } from "./upperGarden.js"
// The inverted garden. Great orchids hang from the climbing roots by their
// calyx. Smaller racemes, stamens and fern fans share a few curved surfaces.
import { pi, tau, sin, cos, group, grid, strip, piece as p, repeat, fuse, sides, seed } from "./workshop.js"
import { spot, path, width, floor, zAt } from "./lands.js"

// Petals flare into pleated, almost translucent scallops. The curled lip
// appears only on the last third of the lamina, keeping the throat legible.
function lamina(high, phase = 0) {
  return grid(
    high ? (MOBILE ? 9 : 16) : MOBILE ? 5 : 9,
    high ? (MOBILE ? 13 : 20) : MOBILE ? 7 : 11,
    (u, t) => {
      const x = 2 * u - 1,
        edge = Math.abs(x)
      const rim = Math.pow(t, 3),
        w = sin(pi * t ** 1.11) ** 0.593
      const flute = sin(12.7 * x + phase + t * 3.4)
      const fold = 0.033 * sin(6.2 * x + t * 4.1) + 0.028 * flute
      return [
        0.52 * w * x * (1 + 0.058 * sin(t * 17 + phase) * edge) + 0.091 * t * t * sin(phase + 1.2),
        t + 0.027 * w * flute + rim * (0.093 * cos(8.3 * x + phase) - 0.09 * edge),
        w * (0.142 + 0.249 * x * x + 0.084 * x * sin(t * 6 + phase) + fold) -
          (0.21 + 0.039 * cos(phase)) * t ** 3 +
          rim * (0.036 * flute - 0.036 * edge),
      ]
    },
  )
}
const silk = lamina(false)
const largePetals = [lamina(true, 0), lamina(true, 1.8), lamina(true, 3.7)]
const pinna = grid(MOBILE ? 2 : 4, MOBILE ? 4 : 6, (u, v) => {
  const x = u - 0.5,
    w = sin(pi * v ** 1.23) ** 0.86
  return [x * w + 0.11 * v * v, v, w * (0.26 * Math.abs(x) + 0.12) - 0.45 * v ** 3]
})
const floret = grid(2, MOBILE ? 2 : 3, (u, v) => [
  (u - 0.5) * sin(pi * v ** 0.78) ** 0.54,
  v,
  0.35 * sin(pi * v) - 0.23 * v * v + 0.4 * Math.abs(u - 0.5) * v,
])
const vine = (o, color, points, r = 6, finish = 3) =>
  p(o, strip(points, MOBILE ? Math.max(3, r - 2) : r), color, 0, 0, 0, 1, 1, 1, 0, 0, 0, finish)
const pearl = (o, x, y, z, r) => p(o, "gem", 0xffedc5, x, y, z, r, r * 1.68, r, 0, 0, 0, 2)

// Overlapping, curling petals arranged in counter-rotating whorls. Each
// blossom faces along its local Y axis. The curved styles extend beyond it.
function orchid(o, large = false, blue = false) {
  const colors = blue ? [0x4073bd, 0x47c8ec, 0xb6eff3, 0xffdd82] : [0xca285d, 0xfa4561, 0xff9471, 0xffc176]
  const layers = large ? [10, 9, 7, 6] : [6, 5, 3]
  for (const [tier, n] of layers.entries()) {
    for (let j = 0; j < n; j++) {
      const a = (tau * j) / n + tier * 1.19,
        l = (1.55 - 0.28 * tier) * (1 + 0.12 * sin(j * 5.15))
      const tilt = 1.57 - 0.234 * tier + 0.15 * sin(a * 3)
      p(
        o,
        large ? largePetals[(tier + j) % 3] : pinna,
        colors[tier],
        0,
        0.06 * tier,
        0,
        l * (large ? 0.79 + tier * 0.064 : 0.54 + tier * 0.084),
        l,
        l * 0.72,
        tilt,
        a,
        0.18 + cos(a) * 0.11,
        8,
      )
      if (large && tier === 0) {
        const arm = group(o)
        arm.rotation.y = a
        vine(
          arm,
          0xd6a666,
          [
            [0, 0, 0, 0.018],
            [-0.08, 0.06, 0.58, 0.015],
            [0.05, 0.11, 1.31, 0.009],
            [0.24, -0.33, 1.75, 0.003],
          ],
          4,
          1,
        )
        pearl(arm, 0.24, -0.33, 1.75, 0.034)
      }
    }
  }
  const n = large ? 31 : 6
  for (let i = 0; i < n; i++) {
    const arm = group(o)
    arm.rotation.y = i * 2.4
    const y = (large ? 0.79 : 0.45) + 0.16 * sin(i * 1.7),
      z = 0.13 + 0.009 * i
    vine(
      arm,
      0xfec579,
      [
        [0, 0, 0, 0.017],
        [0, y * 0.73, z * 0.43, 0.013],
        [0.06, y, z, 0.007],
      ],
      4,
      1,
    )
    p(arm, large ? "bead" : "gem", i % 2 ? 0xffbc44 : 0xffd96b, 0.06, y, z, 0.057, 0.126, 0.063, 0.63, 0, 0, 4)
  }
  if (large) {
    for (let j = 0; j < 18; j++) {
      const a = j * 2.399963,
        r = 0.22 * Math.sqrt(j / 17)
      p(
        o,
        pinna,
        j % 2 ? 0xfab334 : 0xffdd7b,
        r * sin(a),
        0.37,
        r * cos(a),
        0.084,
        0.59 - 0.017 * j,
        0.16,
        0.12,
        a,
        0.08,
        8,
      )
    }
    for (let i = 0; i < 9; i++) {
      const a = (tau * i) / 9
      p(o, silk, 0x1a994f, 0, -0.02, 0, 0.36, 1.12, 0.84, 2.53 + 0.1 * sin(i), a, 0.3, 5)
    }
  }
}

// Pendant flowers use very small folded quads. The raceme tapers to a few
// long loose petals, then a thread of warm silver pollen.
function wisteria(o, variant) {
  const rand = seed(485 + variant)
  const blush = [0xc32872, 0xfe4987, 0xff8fbb, 0xffceb1, 0xffefad],
    lilac = [0x35276d, 0x6542bf, 0x9252d6, 0xcc99e2, 0xffcfee]
  for (let k = 0; k < (MOBILE ? 5 : 8); k++) {
    const x = sin(2.4 * k) * (0.3 + 0.14 * k),
      z = cos(2.4 * k) * (0.42 + 0.12 * k),
      h = 3 + rand() * 4
    const palette = variant === 1 ? blush : lilac
    vine(
      o,
      0x68b238,
      [
        [0, 0, 0, 0.054],
        [x, -0.8, z, 0.03],
        [x + 0.17, -0.64 * h, z, 0.022],
        [x, -h, z, 0.008],
      ],
      4,
      3,
    )
    const n = MOBILE ? 15 : 26
    for (let j = 0; j < n; j++) {
      const t = (j + 0.7) / n,
        a = 2.4 * j + k + rand() * 0.7,
        s = 0.193 + (0.292 + 0.202 * rand()) * (1 - t) ** 0.61
      const shade = palette[Math.min(4, Math.floor(3.65 * t + 1.32 * rand()))]
      p(
        o,
        floret,
        shade,
        x + 0.17 * sin(t * pi),
        -0.76 - (h - 0.76) * t,
        z,
        s * 0.85,
        s,
        s,
        2.33 + t * 0.63 + 0.38 * rand(),
        a,
        0.09,
        8,
      )
    }
    if (k % 2 === 0) {
      vine(
        o,
        0xc7dac3,
        [
          [x, -h, z, 0.012],
          [x - 0.07, -h - 0.63, z, 0.011],
          [x, -h - 1.43, z, 0.004],
        ],
        3,
        1,
      )
      for (let j = 0; j < 6; j++)
        pearl(o, x - 0.062 * sin((j * pi) / 5), -h - 0.12 - j * 0.261, z, 0.033 + rand() * 0.038)
    }
  }
}
export function arbor(o, variant, far = false) {
  const rand = seed(556 + variant * 1234)
  const spine = (t, a, r) => [
    1.48 * sin(7 * t + variant) + r * cos(a),
    -16 + t * 56,
    1.34 * cos(t * 10) + r * sin(a),
  ]
  const n = far ? 2 : MOBILE ? 4 : 6
  for (let i = 0; i < n; i++) {
    const points = []
    for (let j = 0; j <= 9; j++) {
      const t = j / 9,
        a = t * 8 + (i * tau) / n
      points.push([...spine(t, a, (1 - t) * 1.7), (0.4 + 1.65 * (1 - t)) * (i % 2 ? 0.73 : 1)])
    }
    vine(o, [0x154543, 0x456e47, 0x34464a, 0x175645][(i + variant) % 4], points, far ? 5 : 9)
  }
  for (let k = 0; k < (far ? 5 : 8); k++) {
    const t = 0.45 + 0.053 * k,
      a = k * 2.4 + variant
    const [x, y, z] = spine(t, 0, 0),
      dx = cos(a) * 8,
      dz = sin(a) * 8
    vine(
      o,
      0x294345,
      [
        [x, y - 1, z, 1.25],
        [x + 0.35 * dx, y + 3, z + 0.38 * dz, 0.88],
        [dx * 0.84, y + 3.55, dz * 0.8, 0.44],
        [dx, y + 5, dz, 0.09],
      ],
      far ? 5 : 8,
    )
    for (let j = 0; j < (far ? 4 : 7); j++) {
      const l = 3 + rand() * 4
      p(
        o,
        far ? floret : pinna,
        [0x075756, 0x11805a, 0x499837, 0x94cb43][j % 4],
        dx,
        y + 5,
        dz,
        l * 0.49,
        l,
        l,
        rand() * 1.11 + 0.64,
        j * 2.4,
        0.09,
        far ? 0 : 8,
      )
    }
  }
  if (far) return
  // A low branch bears the raceme cluster, aligned to the outer bank.
  vine(
    o,
    0x3f514b,
    [
      [0, 4, 0, 1.12],
      [1.6, 7, 1, 0.85],
      [4.4, 8.35, -0.4, 0.38],
      [6.3, 9, 0, 0.12],
      [7.5, 10.27, 0, 0.024],
    ],
    8,
  )
  for (let j = 0; j < 9; j++)
    p(
      o,
      pinna,
      j % 2 ? 0x78b439 : 0x007952,
      5.6,
      8.8,
      0,
      1.1,
      2.5 + rand(),
      2,
      1.2 + rand() * 0.5,
      j * 2.4,
      0,
      8,
    )
  for (let j = 0; j < 4; j++) {
    const points = []
    for (let i = 0; i <= 10; i++) {
      const t = i / 10,
        a = t * 14 + j * 1.55
      points.push([cos(a) * 2.67, 19 * t - 5, sin(a) * 2.2, 0.25 - 0.18 * t])
    }
    vine(o, j % 2 ? 0x76be40 : 0x349a67, points, 5, j % 2 ? 3 : 5)
  }
}
export function fan(o) {
  for (let j = 0; j < (MOBILE ? 5 : 8); j++) {
    const stem = group(o)
    stem.rotation.set(0.27 + j * 0.18, j * 2.4, 0.16, "YXZ")
    const l = 1 + 0.45 * sin(4.15 * j)
    p(stem, pinna, [0x056344, 0x128743, 0x88c82e, 0x16a472][j % 4], 0, 0, 0, 0.43 * l, l, l, 0, 0, 0, 8)
    if (j % 3) continue
    for (let i = 1; i <= 5; i++)
      for (const s of sides) {
        const t = i / 7
        p(
          stem,
          floret,
          0x93cd4e,
          0.1 * t * t * l,
          l * t,
          l * (0.12 * sin(pi * t) - 0.45 * t ** 3),
          0.105 * l,
          (0.47 - 0.21 * t) * l,
          0.16 * l,
          -0.4 * t,
          0.4 * s,
          0.87 * s,
          8,
        )
      }
  }
}
function spray(o) {
  vine(o, 0x377565, [
    [0, -0.8, 0, 0.116],
    [-0.22, 0.8, 0, 0.071],
    [0.18, 1.92, 0.28, 0.046],
    [0, 2.5, 0, 0.023],
  ])
  const cup = group(o, 0, 2.5, 0)
  cup.rotation.x = 0.98
  cup.scale.setScalar(0.67)
  orchid(cup)
  for (let j = 0; j < 6; j++)
    p(o, pinna, j % 2 ? 0x018c4f : 0x94df36, 0, 0.26 * j, 0, 0.5, 1.23, 1, 0.63 + j * 0.12, j * 2.4, 0, 8)
}

// Slender bankside lilies with a pair of half-open buds. They face inward
// over the verge, growing out of the side of the causeway.
export function lily(o) {
  vine(o, 0x28716a, [
    [0, -0.7, 0, 0.066],
    [0.18, 0.8, 0.1, 0.041],
    [-0.19, 1.87, 0.04, 0.027],
    [0, 2.4, 0.12, 0.016],
  ])
  for (const s of sides) {
    const y = 1.74 + 0.24 * s
    vine(
      o,
      0x54876a,
      [
        [0.14, 0.71, 0.08, 0.03],
        [s * 0.47, 1.31, 0.12, 0.019],
        [s * 0.61, y, 0.28, 0.012],
      ],
      5,
    )
    const bud = group(o, s * 0.61, y, 0.28)
    bud.rotation.z = -s * 0.43
    for (let i = 0; i < 5; i++)
      p(bud, pinna, i % 2 ? 0xffceb8 : 0xf38b92, 0, 0, 0, 0.19, 0.41, 0.43, 0.23, i * 1.26, 0, 8)
  }
  const cup = group(o, 0, 2.4, 0.12)
  cup.rotation.x = 0.76
  for (let j = 0; j < 12; j++) {
    const a = j * 2.4,
      l = 0.98 - j * 0.046
    p(
      cup,
      silk,
      j < 5 ? 0xff8e96 : j < 9 ? 0xffd2aa : 0xffefd1,
      0,
      0,
      0,
      l * 0.42,
      l,
      l * 0.95,
      1.5 - 0.095 * j,
      a,
      0.05,
      8,
    )
    if (j % 2) continue
    const stem = group(cup)
    stem.rotation.y = a
    vine(
      stem,
      0xffc45a,
      [
        [0, 0, 0, 0.014],
        [0, 0.32, 0.11, 0.009],
        [0, 0.49, 0.22, 0.006],
      ],
      4,
      1,
    )
    pearl(stem, 0, 0.49, 0.22, 0.045)
  }
  for (let j = 0; j < 10; j++)
    p(
      o,
      pinna,
      j % 2 ? 0x27ac50 : 0x89dc28,
      0.07,
      0.11 * j,
      0,
      0.26,
      1.32,
      1,
      0.54 + 0.37 * sin(j),
      j * 2.4,
      0,
      8,
    )
}

// Two loose drifts converge at the bends. Keep the central walking strip
// short and scatter flowers in colonies, with a few young shoots between.
function meadow(root, m) {
  const random = seed(514)
  const grass = [],
    drifts = [[], [], []]
  for (const side of sides) {
    const verge = (d) => width(2, d) * (0.66 + 0.105 * sin(0.67 * d + side) + 0.06 * cos(1.33 * d))
    for (let i = 0; i < (MOBILE ? 310 : 565); i++) {
      const d = random() * 78 - 4
      const u = random() ** 0.65
      const offset = side * u * width(2, d)
      if (lanes(d).some((x) => Math.abs(x - offset) < 1.22)) continue
      const position = spot(2, d, offset, -0.026)
      const h = (0.28 + 0.81 * random()) * (0.32 + u * u + 0.18 * cos(d))
      grass.push([...position.toArray(), h, h, h, 0, random() * tau])
    }
    for (let i = 0; i < 29; i++) {
      const d = -2.4 + 2.74 * i + random() * 0.8
      const radius = (0.76 + 0.68 * random()) * (i % 3 === 0 ? 1.08 : 0.72)
      const color = Math.floor(random() * 3)
      const center = verge(d) * (0.8 + 0.48 * random())
      for (let j = 0; j < (MOBILE ? 5 : 9); j++) {
        const depth = d + radius * (random() - 0.5) * 1.8
        const offset = Math.min(width(2, depth) - 0.12, center + radius * (random() - 0.5) * 2)
        if (lanes(depth).some((x) => Math.abs(x - side * offset) < 1.44)) continue
        const at = spot(2, depth, side * offset, -0.045)
        const size = radius * (0.51 + 0.78 * random())
        drifts[j === 1 ? (color + 1) % 3 : color].push([
          ...at.toArray(),
          size,
          size * (0.84 + 0.3 * random()),
          size,
          0,
          random() * tau,
          0.11,
        ])
      }
    }
  }
  const shoot = grid(1, 3, (u, v) => [(u - 0.5) * (1 - v * v), v, 0.64 * v * v])
  repeat(
    root,
    m,
    grass,
    (o) => {
      for (let j = 0; j < 7; j++) {
        const a = j * 2.4
        p(
          o,
          shoot,
          [0x319e35, 0x95d638, 0x5bbb2f, 0xbde746][j % 4],
          sin(a) * 0.081,
          0,
          cos(a) * 0.081,
          0.042,
          0.24 + 0.09 * cos(j * 5),
          0.19,
          0.054 + j * 0.085,
          a,
          0.18,
          8,
        )
      }
    },
    false,
  )
  drifts.forEach((poses, type) =>
    repeat(
      root,
      m,
      poses,
      (o) => {
        const height = [0.34, 0.48, 0.29][type]
        const color = [0xfff9e1, 0xf6a38f, 0xffcf6b][type]
        const petals = [8, 5, 6][type]
        p(o, "spire", 0x54ae25, 0, height * 0.5, 0, 0.018, height, 0.018)
        for (let j = 0; j < 3; j++)
          p(
            o,
            floret,
            j === 1 ? 0x37a83c : 0x77c52e,
            0,
            0.054,
            0,
            0.08,
            0.23,
            0.16,
            0.65 + j * 0.2,
            j * 2.4,
            0.1,
            8,
          )
        const head = group(o, 0, height, 0)
        head.rotation.x = 0.42
        for (let j = 0; j < petals; j++) {
          const a = (tau * j) / petals
          p(
            head,
            floret,
            color,
            sin(a) * 0.022,
            0,
            cos(a) * 0.022,
            type === 1 ? 0.131 : 0.073,
            type === 1 ? 0.126 : 0.098,
            0.09,
            1.29 + 0.21 * cos(j),
            a,
            0.12,
            8,
          )
        }
        p(head, "gem", type === 2 ? 0xe76c05 : 0xffb008, 0, 0.028, 0, 0.095, 0.085, 0.095, 0, 0, 0, 4)
      },
      false,
    ),
  )
}
export function garden(options) {
  const { root, m, motions, rng, clouds } = options
  undergrowth(options)
  upperGarden({ root, m, motions, clouds })
  meadow(root, m)
  const ferns = [],
    buds = [],
    lilies = [],
    forest = [],
    banks = [[], [], []],
    hang = [[], [], []]
  for (const s of sides) {
    for (const [i, d] of (s === -1 ? [21, 40.2, 51.2] : [22, 32, 61]).entries()) {
      const size = i === 0 ? 0.81 : 0.67 + 0.19 * sin(d)
      lilies.push([
        ...spot(2, d, s * (width(2, d) + 0.07), -0.14).toArray(),
        size,
        size,
        size,
        0,
        -s * 0.88,
        s * 0.09,
      ])
    }
    for (let i = 0; i < (MOBILE ? 6 : 9); i++) {
      const d = i * (MOBILE ? 17 : 11) - 4
      forest.push([s * (49 + 18 * rng()), -8, zAt(d), 2.7, 1.4 + 1.1 * rng(), 2.7, 0, rng() * tau])
    }
    for (let j = 0; j < 12; j++) {
      if (j === 2 || j === 7 || (s === 1 && j === 4)) continue
      const d = j * 7.25 - 5 + rng() * 2 + s * 1.55
      // Frame the hanging orchid across the first bend with a gap in the treeline.
      const recess =
        s === -1 && j === 3 ? 18 : (s === -1 && j === 4) || (s === 1 && (j === 6 || j === 8)) ? 12 : 0
      const [near, y, z] = spot(2, d, s * (width(2, d) + 8.76 + recess), 0).toArray()
      const x = s * Math.max(15.23, Math.abs(near)) + s * (j % 3 === 2 ? 2.1 : 0)
      const h = 0.88 + rng() * 0.38,
        idx = (j + (s + 1)) % 3
      banks[idx].push([x, y, z, 0.94, h, 0.93, 0, s === 1 ? pi : 0])
      if (s === -1 && (j === 3 || j === 4)) continue
      hang[idx].push([x - 5.9 * s, y + 9 * h, z, 0.94, 0.68 + rng() * 0.32, 0.94, 0, rng() * tau])
    }
    for (let i = 0; i < (MOBILE ? 41 : 60); i++) {
      const d = i * (MOBILE ? 1.94 : 1.35) - 4 + rng() * 0.66
      const at = spot(2, d, s * (width(2, d) + 0.28 * rng()), -0.22)
      ferns.push([...at.toArray(), 0.77, 0.39 + rng() * 0.73, 0.78, 0, rng() * tau, -s * 0.33])
      if (d > 15 && i % (MOBILE ? 6 : 8) === 2) {
        const h = 0.24 + rng() ** 2 * 0.67
        buds.push([
          ...spot(2, d, s * (width(2, d) + 0.63 * h), -0.1).toArray(),
          h,
          h,
          h,
          0,
          -s * (0.73 + 0.5 * rng()),
          0.16 * sin(d),
        ])
      }
    }
  }
  repeat(root, m, forest, (o) => arbor(o, 1, true), false)
  for (let i = 0; i < 3; i++) {
    repeat(root, m, banks[i], (o) => arbor(o, i), false)
    repeat(root, m, hang[i], (o) => wisteria(o, i), false)
  }
  repeat(root, m, ferns, fan, false)
  repeat(root, m, lilies, lily, false)
  repeat(root, m, buds, spray)
  // Floating flowers above the drop on the outside of each turn. Spiralling
  // roots rise into the sky, leaving the full flight corridor unobstructed.
  for (const [d, s, scale] of [
    [21, -1, 2.5],
    [46, 1, 3.21],
    [83, 0, 4.68],
  ]) {
    const x = d === 21 ? -16.04 : d === 46 ? 18.7 : path(2, d),
      y = floor(2, d, x) + (d === 21 ? 4.01 : d === 46 ? 4.24 : 6.1)
    const crown = group(root, x, y, zAt(d))
    const stem = group(crown),
      body = group(stem)
    orchid(body, true, d === 46)
    fuse(body, m, false)
    const nest = group(crown)
    for (let k = 0; k < 7; k++) {
      const pts = []
      for (let j = 0; j <= 10; j++) {
        const t = j / 10,
          a = k * 2.4 + 6 * t,
          r = 0.26 + 0.34 * sin(t * 9) ** 2 + t * t * (1 + k * 0.19)
        pts.push([r * cos(a), t * 10, r * sin(a) - 0.12, 0.088 * (1 - t) + 0.008])
      }
      vine(nest, k % 3 ? 0x3d7366 : 0xb58d65, pts, 6, k % 3 ? 3 : 5)
      for (let j = 1; j <= 4; j++) {
        const [a, b, c] = pts[j]
        p(nest, pinna, j % 2 ? 0x92de3e : 0x15865c, a, b, c, 0.31, 0.87, 0.6, 0.6, k * 2.4 + j, 0, 8)
      }
      // Air roots trail under the flower, separately from its spinning petals.
      const trail = []
      for (let j = 0; j <= 9; j++) {
        const t = j / 9,
          phase = k * 2.4 + 6 * t
        const x = sin(phase) * (0.39 + t * 0.32) + 0.24 * cos(t * 8)
        const y = -t * (3.43 + 1.26 * cos(k * 4.7))
        const z = cos(phase) * 0.49 - 0.56
        trail.push([x, y, z, 0.022 * (1 - t) + 0.003])
        if (j >= 4 && j % 2) pearl(nest, x, y, z, j === 9 ? 0.033 : 0.017)
        if (j === 6 || j === 8)
          p(nest, pinna, j === 6 ? 0x67ba32 : 0xc0eb55, x, y, z, 0.088, 0.32, 0.18, 2.67, phase, 0, 6)
      }
      vine(nest, k % 2 ? 0x6ea692 : 0xeac489, trail, 4, k % 2 ? 5 : 1)
    }
    fuse(nest, m, false)
    motions.push((g) => {
      const t = g.sceneryTime * 0.19 + d
      const rise = Math.min(1, Math.max(0, g.eye.y - g.ground(g.eye) - 1.6) / 5)
      crown.position.y = y + 0.37 * sin(t) + rise * 2.65
      stem.rotation.set(1.58 + 0.12 * sin(t), -s * 0.49, 0, "YXZ")
      crown.scale.setScalar(
        scale * (1 - Math.min(1, Math.max(0, (Math.abs(g.eye.z - crown.position.z) - 30) / 12))),
      )
      crown.visible = crown.scale.x > 0.008
      body.rotation.y = 0.95 + 0.34 * sin(t)
      nest.rotation.y = 0.17 * sin(t)
    })
  }
}
