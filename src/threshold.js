import { floweringArch } from "./upperGarden.js"
import { group, grid, piece as part, strip, fuse, rod, pi, cos, sin, sides } from "./workshop.js"
import { spot } from "./lands.js"

// A knotted root cage grows around the heart of a seed.
export function rootCage(b, tall) {
  const tau = 2 * pi
  const surface = (tint, cols, rows, sample, finish = 7) =>
    part(b, grid(cols, rows, sample), tint, 0, 0, 0, 1, 1, 1, 0, 0, 0, finish)

  // A closed fleshy heart keeps the rosette solid down to the floor.
  const profile = [
    [-0.525, 0.419],
    [-0.38, 0.402],
    [-0.23, 0.364],
    [-0.07, 0.302],
    [0.12, 0.249],
    [0.248, 0.173],
    [0.313, 0.108],
    [0.346, 0.001],
  ]
  surface(0x0e635b, 18, profile.length - 1, (u, v, i, j) => {
    const [y, r] = profile[j]
    return [sin(tau * u) * r, y, cos(tau * u) * r]
  })

  // Each whorl sits in the gaps of the tier below. The cross section
  // folds towards a raised central keel then curls back at the margins.
  const jade = [
    [0x119f96, 0x148c9f, 0x1fbba2],
    [0x23c398, 0x19b6ac, 0x37c5b3],
    [0x64d782, 0x2dc19a, 0x6acda7],
  ]
  const rows = MOBILE ? 5 : 8
  for (let tier = 0; tier < 3; tier++) {
    const count = 10 - 2 * tier
    for (let j = 0; j < count; j++) {
      const a = (tau * j) / count + tier * 1.13 + (tall ? 0.75 : 0.09)
      const start = -0.536 + 0.15 * tier
      const height = 0.465 + tier * 0.037 + 0.059 * cos(a * 3.47) + (tall ? 0.026 : 0)
      const spread = 0.557 - 0.098 * tier + 0.022 * sin(4.6 * a)
      const width = 0.209 - 0.019 * tier
      const root = 0.333 - tier * 0.069
      const turn = 0.188 + 0.088 * cos(5 * a)
      const leaf = (q, v, relief = 0) => {
        const arc = Math.max(0, sin(pi * v))
        const breadth = (arc ** 0.62 + 0.33 * (1 - v) ** 3) * (0.94 + 0.19 * v)
        const lateral = q * width * breadth
        const ridge = arc * (0.062 * (1 - Math.abs(q)) - 0.026 * q * q)
        const r = root + (spread - root) * v + 0.042 * sin(tau * v) + ridge + relief
        const theta = a + turn * v + 0.095 * sin(v * pi)
        const y = start + height * v + arc * (0.041 * q + 0.034 * q * q) + 0.021 * sin(4 * v + a)
        return [r * sin(theta) + lateral * cos(theta), y, r * cos(theta) - lateral * sin(theta)]
      }
      surface(jade[tier][j % 3], MOBILE ? 4 : 6, rows, (u, v) => leaf(2 * u - 1, v))
      // A separate reverse face gives each pointed leaf visible thickness
      // when the player looks down into the centre from the raised paths.
      surface(
        jade[tier][(j + 1) % 3],
        2,
        rows,
        (u, v) => {
          const q = 1 - 2 * u
          return leaf(q, v, -0.104 * sin(pi * v) * (1 - Math.abs(q)))
        },
        4,
      )
      surface(0xc7f67a, 1, rows, (u, v) => leaf((u - 0.5) * (0.082 - 0.054 * v), v, 0.005))
      for (const s of sides) {
        surface(j % 3 ? 0x9de66d : 0xbef687, 1, rows, (u, v) =>
          leaf(s * (1 - u * (0.019 + 0.612 * v ** 8)), v, 0.003),
        )
        if (!MOBILE) {
          for (let n = 0; n < 2; n++) {
            surface(0x86e7a4, 1, 4, (u, v) =>
              leaf(s * (0.018 + 0.867 * v), 0.287 + n * 0.224 + 0.234 * v ** 1.45 + 0.011 * u, 0.006),
            )
          }
        }
      }
    }
  }

  // The blossom opens outwards at its base. Inner petals stay furled
  // around a small cluster of saffron stamens.
  const petals = [0xff4574, 0xff7091, 0xff986d, 0xffb08a]
  for (let ring = 0; ring < 2; ring++) {
    const count = ring ? 7 : 10
    for (let j = 0; j < count; j++) {
      const phase = (j * tau) / count + ring * 0.43
      const bloom = (q, v, offset = 0) => {
        const arc = sin(pi * v)
        const fan = Math.max(0, sin(pi * v ** 1.48)) ** 0.58
        const radius = 0.071 + v * (ring ? 0.116 : 0.247) + arc * (0.058 - 0.051 * q * q) + offset
        const theta = phase + 0.47 * v + (ring ? 0.61 : 0.48) * q * fan
        const h = ring ? 0.289 : 0.192
        const y = 0.193 + h * v + 0.044 * arc + 0.019 * q * q * fan + 0.026 * v * cos(phase * 2.7)
        return [radius * sin(theta), y, radius * cos(theta)]
      }
      surface(petals[(j % 2) + ring * 2], MOBILE ? 3 : 6, rows, (u, v) => bloom(2 * u - 1, v), 8)
      for (const s of sides) surface(0xffd3a0, 1, rows, (u, v) => bloom(s * (1 - u * 0.105), v, 0.004))
    }
  }
  const pollen = grid(MOBILE ? 4 : 6, 3, (u, v) => [
    sin(pi * v) * sin(tau * u),
    -cos(pi * v),
    sin(pi * v) * cos(tau * u),
  ])
  for (let i = 0; i < (MOBILE ? 7 : 11); i++) {
    const a = i * 2.4
    const r = 0.029 + 0.082 * (i / 11) ** 0.5
    const x = sin(a) * r,
      z = cos(a) * r,
      h = 0.512 - 0.36 * r + 0.012 * cos(a)
    surface(
      0xffc46f,
      4,
      1,
      (u, v) => [
        x * (0.44 + 0.56 * v) + 0.006 * sin(u * tau),
        0.304 + v * (h - 0.304),
        z * (0.44 + 0.56 * v) + 0.006 * cos(u * tau),
      ],
      4,
    )
    part(b, pollen, 0xffae24, x, h, z, 0.019, 0.028, 0.016, 0, a, 0.3, i % 3 ? 14 : 2)
  }
}

export function threshold({ root, c, end, m, motions }) {
  const o = group(root),
    gold = 0xc49762,
    bronze = 0x503934
  o.position.copy(spot(c, end))
  if (c === 0) {
    for (let s of sides)
      for (let j = 0; j < 3; j++) {
        const x = s * (4 + j * 0.76)
        part(o, "pole", 0xf2dfbc, x, 3, -j * 0.7, 0.76, 8, 0.76)
        for (let h of [1, 1.4, 5.7, 6.3]) part(o, "disk", gold, x, h, -j * 0.7, 0.93, 0.17, 0.93, 0, 0, 0, 5)
      }
    for (let i = 0; i < 3; i++)
      part(
        o,
        "arc",
        i === 1 ? gold : 0xf6edca,
        0,
        6,
        0,
        4 + i * 0.39,
        4 + i * 0.39,
        4,
        0,
        0,
        0,
        i === 1 ? 1 : 0,
      )
  } else if (c === 1) {
    for (const s of sides)
      for (let j = 0; j < 5; j++) {
        const x = s * (3.9 + j * 0.93),
          top = 9 + 2 * sin(j * 1.45)
        part(o, "pole", j % 2 ? 0x24485b : 0xad6444, x, top * 0.5, -1, 0.84, top + 1, 0.86, 0, 0, 0, 5)
        for (let h of [1, 2.44, 4.82, top - 0.26])
          part(o, "pole", 0x8be6ff, x, h, -1, 0.88, 0.063, 0.88, 0, 0, 0, 2)
        rod(o, bronze, [x, top, -1], [x + s * 0.7, top + 1, 0], 0.13, 1)
      }
  } else if (c === 2) {
    floweringArch(o)
  } else if (c === 3) {
    for (const s of sides) {
      part(o, "pole", 0x992910, s * 4.85, 3, 0, 0.63, 11, 0.63, 0, 0, 0.054 * s, 3)
      for (let h of [0.76, 6, 6.36, 7.95])
        part(o, "pole", bronze, s * (4.98 - h * 0.047), h, 0, 0.78, 0.16, 0.78, 0, 0, 0, 5)
    }
    part(o, "cube", 0x9c2615, 0, 6.1, 0, 13, 0.47, 0.58, 0, 0, 0, 3)
    for (let i = 0; i < 3; i++)
      part(
        o,
        grid(40, 3, (u, v) => [(u - 0.5) * 16, 7.25 + 0.23 * i + 1.43 * (2 * u - 1) ** 6, v * 1.4 - 0.7]),
        [0xa53419, 0x222035, 0xe9def2][i],
        0,
        0,
        0,
      )
    for (let j = -14; j <= 14; j++)
      part(o, "feather", 0xffeadb, j * 0.31, 6, 0, 0.21, 0.47 + 0.38 * cos(j), 0.25, pi, 0, 0.19, 7)
  }
  fuse(o, m)
  // Airborne motes converge on the pad once it is safe to leave.
  const sign = group(root)
  sign.position.copy(spot(c, end, 0, 0.087))
  for (let i = 0; i < 3; i++)
    part(
      sign,
      "wire",
      [0xffbd62, 0x59dbff, 0xffcf91, 0xff8e56, 0xb3fff8][c],
      0,
      0.04 * i,
      0,
      2.25 + i * 0.23,
      2.25 + i * 0.23,
      0.82,
      pi / 2,
      0,
      0,
      2,
    )
  for (let i = 0; i < 24; i++)
    part(
      sign,
      "feather",
      gold,
      1.76 * cos((i * pi) / 12),
      0.036,
      1.76 * sin((i * pi) / 12),
      0.24,
      0.56,
      0.27,
      pi / 2,
      pi / 2 - (i * pi) / 12,
      0,
      1,
    )
  fuse(sign, m, false)
  motions.push((g) => {
    sign.visible = g.passed
    sign.rotation.y = g.sceneryTime * 0.3
    sign.scale.setScalar(1 + 0.3 * g.leaving)
  })
}
