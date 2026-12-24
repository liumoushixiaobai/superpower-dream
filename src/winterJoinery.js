import { grid, piece as p, group, pi, tau, sides, cos, sin, profile } from "./workshop.js"

const red = 0x81221e,
  amber = 0xcd8b44,
  oak = 0x652624,
  lacquer = 0x341f28,
  pewter = 0x36404f,
  bronze = 0x976132,
  snow = 0xfff8f4,
  ice = 0xb9cede
const field = (o, g, c, k = 3) => p(o, g, c, 0, 0, 0, 1, 1, 1, 0, 0, 0, k)
const block = (o, c, x, y, z, w, h, d, k = 3) => p(o, "cube", c, x, y, z, w, h, d, 0, 0, 0, k)

// Projecting supports tie the temple walls to the gables. The backlit
// paper screens are complete on the side walls too, visible at any yaw.
export function gallery(roof, w) {
  for (let s of sides) {
    const g = group(roof)
    g.rotation.y = s < 0 ? pi : 0
    block(g, lacquer, 0, -0.403, 2.274, 5.71, 0.257, 0.37)
    block(g, amber, 0, -0.549, 2.282, 5.49, 0.074, 0.347, 1)
    block(g, lacquer, 0, -1.406, 2.337, 4.957, 0.061, 0.063)
    for (let i = -2; i <= 2; i++) block(g, red, i, -1.338, 2.338, 0.073, 1.441, 0.087)
    const wall = group(g)
    wall.rotation.y = pi / 2
    block(wall, 0xff8738, 0, -1.347, 2.517, 3.611, 1.312, 0.047, 2)
    block(wall, lacquer, 0, -1.307, 2.563, 4.113, 0.074, 0.087)
    block(wall, oak, 0, -0.525, 2.584, 4.827, 0.251, 0.483)
    for (let i = -2; i <= 2; i++)
      block(wall, red, i * 0.896, -1.291, 2.568, i % 2 ? 0.289 : 0.181, 1.577, 0.086)
    for (let edge of sides) {
      block(g, red, edge * 2.423, -1.173, 2.249, 0.309, 2.062, 0.311)
      block(g, bronze, edge * 2.423, -0.416, 2.249, 0.451, 0.186, 0.486, 1)
      block(g, red, edge * 2.734, -1.793, 2.451, 0.114, 0.949, 0.109)
      block(wall, red, edge * 2.365, -1.783, 2.772, 0.114, 0.964, 0.108)
    }
    block(g, lacquer, 0, -2.211, 2.432, 5.998, 0.241, 0.648)
    block(wall, lacquer, 0, -2.211, 2.677, 4.697, 0.241, 0.624)
    block(g, red, 0, -1.791, 2.713, 5.697, 0.099, 0.124)
    block(wall, red, 0, -1.791, 2.814, 4.96, 0.099, 0.125)
    if (!MOBILE) {
      for (let i = -2; i <= 2; i++) block(g, red, i, -1.967, 2.717, 0.091, 0.52, 0.101)
      for (let i = -2; i <= 2; i++) block(wall, red, i * 0.857, -1.967, 2.814, 0.091, 0.52, 0.101)
    }
  }
  if (w < 4.89) {
    // Nine diminishing rings and a slender finial above the last tier.
    for (let j = 0; j < 9; j++) {
      const r = 1.676 - 0.134 * j
      p(roof, "pole", j % 2 ? bronze : lacquer, 0, 1.616 + j * 0.348, 0, r, 0.134, r, 0, 0, 0, 1)
    }
  }
}

// Gable cheeks close the space between the two slopes. All trim shares
// the actual eave curve, including its sweep around the corner.
export function cornice(side, pos, n, near, w) {
  const span = near ? n * 2 : n
  const edge = (d, b, height, depth, paint, finish) => {
    field(
      side,
      grid(span, 1, (u, t) => pos(u * 2 - 1, d + t * depth, b - height * t)),
      paint,
      finish,
    )
  }
  edge(0.962, -0.213, 0.174, 0.014, lacquer, 3)
  edge(0.976, -0.381, 0.04, 0.004, amber, 1)
  edge(0.977, -0.418, 0.018, -0.067, red, 3)
  // A return on the short sides of each roof prevents the underside
  // turning into a floating, single sheet when seen from below.
  for (let s of sides) {
    field(
      side,
      grid(1, 8, (u, t) => pos(s, t, 0.041 - 0.361 * u)),
      oak,
      3,
    )
    field(
      side,
      grid(1, 7, (u, t) => {
        const [x, y, z] = pos(s * 0.966, t)
        return [x - u * s * w * 0.321, y - 0.266 - u * (y + 0.058), z * (1 - 0.24 * u)]
      }),
      lacquer,
      3,
    )
    for (let j = 1; j < 6; j++) {
      const t = j / 6
      field(
        side,
        grid(1, 1, (q, u) => {
          const [x, y, z] = pos(s * 0.967, t + q * 0.026)
          return [x - u * s * w * 0.321, y - 0.298 - u * (y + 0.068), z * (1 - 0.24 * u)]
        }),
        oak,
        3,
      )
    }
    field(
      side,
      grid(1, 8, (u, t) => pos(s * 1.002, t, -0.173 - 0.053 * u)),
      bronze,
      1,
    )
    field(
      side,
      grid(1, 7, (u, t) => pos(s * (0.964 + 0.033 * u), t, -0.295)),
      pewter,
      4,
    )
  }
  if (!near) return
  // Two coursed purlins and a row of projecting end blocks.
  for (const d of [0.57, 0.842]) {
    const at = (t, u, Y = 0) => pos(t * 2 - 1, d + u, Y - 0.363)
    field(
      side,
      grid(n, 1, (t, u) => at(t, 0.027, -u * 0.146)),
      red,
    )
    field(
      side,
      grid(n, 1, (t, u) => at(t, 0.027 - 0.051 * u, -0.146)),
      lacquer,
    )
    field(
      side,
      grid(n, 1, (t, u) => at(t, 0.028, -0.091 - 0.027 * u)),
      bronze,
      1,
    )
  }
  for (let i = 1; i < n; i += 2) {
    const t = (2 * i) / n - 1
    const [x, y, z] = pos(t, 0.909, -0.367)
    block(side, i % 4 === 1 ? oak : red, x, y, z, 0.161, 0.164, 0.581)
    block(side, bronze, x, y, z + 0.253, 0.168, 0.173, 0.081, 1)
  }
  // Drifts of snow fill the lip above the gutter. The melting edge is
  // hand-scalloped to break up the repetition of the tiles.
  const front = (u, t) => {
    const x = 2 * u - 1
    const d = 0.941 + 0.066 * t + 0.017 * cos(x * 24)
    const amount = 0.081 + 0.043 * cos(x * 17) + 0.016 * sin(x * 49)
    return pos(x, d, 0.037 + amount * sin(pi * t) ** 0.7)
  }
  field(side, grid(n * 2, 4, front), snow, 0)
  for (let i = 0; i < (MOBILE ? 14 : 23); i++) {
    const t = (i + 0.5 + 0.286 * cos(i * 4.39)) / (MOBILE ? 14 : 23)
    const [x, y, z] = pos(t * 2 - 1, 1.006, 0.051)
    const l = 0.24 + 0.257 * (1 + cos(3.716 * i))
    const drop = profile(
      [
        [0, -l],
        [0.029, -l * 0.37],
        [0.046, 0],
        [0, 0.033],
      ],
      5,
    )
    p(side, drop, i % 3 ? snow : ice, x, y, z + 0.061, 1, 1, 1, 0, 0, 0.027 * sin(i), 4)
  }
}

export function keystone(bracket, s) {
  // Curved carved tongues beneath the timber ends; the framing is warm
  // in reflected light, while the deep recesses stay in shadow.
  for (let u of sides) {
    const point = (t, a, z = 0) => {
      const x = u * (0.095 + 0.714 * t)
      const y = 0.139 + 0.417 * t + 0.117 * sin(5 * t) + 0.112 * a * sin(pi * t)
      return [x, y, s * (1.594 + 0.124 * t + z)]
    }
    field(
      bracket,
      grid(11, 3, (t, a) => point(t, a)),
      red,
    )
    field(
      bracket,
      grid(11, 1, (t, a) => point(t, 0.113 + 0.157 * a, 0.007)),
      amber,
      1,
    )
    block(bracket, oak, u * 0.361, 0.446, s * 1.307, 0.236, 0.193, 0.694)
    block(bracket, bronze, u * 0.361, 0.446, s * 1.671, 0.212, 0.181, 0.063, 1)
    p(bracket, "gem", lacquer, u * 0.361, 0.446, s * 1.715, 0.086, 0.137, 0.049, 0, 0, 0, 1)
  }
  block(bracket, pewter, 0, 0.318, s * 1.586, 0.183, 0.249, 0.047, 4)
  block(bracket, bronze, 0, 0.318, s * 1.621, 0.104, 0.171, 0.039, 1)
}

export function portal(o) {
  // Three shallow recesses and a cast relief protect the face of the
  // main lintel. Avoid lettering here; repeated gates are not signs.
  for (let s of sides) {
    const side = group(o)
    side.rotation.y = s === 1 ? 0 : pi
    for (let y of [7.362, 7.807]) {
      block(side, lacquer, 0, y, 0.675, 15.869, 0.111, 0.081)
      block(side, amber, 0, y + 0.03, 0.721, 15.89, 0.019, 0.038, 1)
    }
    block(side, lacquer, 0, 7.269, 0.518, 15.953, 0.043, 0.12)
    block(side, bronze, 0, 7.248, 0.508, 15.927, 0.02, 0.038, 1)
    for (let i = -3; i <= 3; i++) {
      const x = i * 1.766
      block(side, oak, x, 7.587, 0.675, 1.521, 0.288, 0.053)
      for (let k of sides) {
        block(side, bronze, x + 0.754 * k, 7.593, 0.701, 0.021, 0.304, 0.051, 1)
        p(side, "gem", bronze, x + 0.442 * k, 7.585, 0.707, 0.436, 0.051, 0.024, 0, 0, 0, 1)
      }
      const seed = group(side, x, 7.586, 0.724)
      for (let j = 0; j < 5; j++) {
        const a = (j * tau) / 5
        p(seed, "gem", amber, -0.065 * sin(a), 0.065 * cos(a), 0, 0.064, 0.131, 0.051, 0, 0, a, 1)
      }
    }
    for (let t of sides) {
      block(side, lacquer, t * 7.891, 7.584, 0.011, 0.329, 0.688, 1.324)
      block(side, bronze, t * 7.868, 7.589, 0.027, 0.186, 0.699, 1.335, 1)
      block(side, oak, t * 7.906, 9.327, 0.018, 0.316, 0.693, 1.327)
      for (let j = 0; j < 4; j++) {
        const a = (j - 1.5) * 0.429
        const y = 1.336
        const x = t * (6 - 0.06 * y) + 0.523 * sin(a)
        p(side, "gem", bronze, x, y, 0.527 * cos(a), 0.13, 0.271, 0.077, 0, a, 0, 5)
      }
    }
  }
}

// The sooty edges of the mountains pick up lavender reflected light.
// The snow line is sampled on their actual ridged faces, so there are
// no detached caps, holes or hard horizontal cut across every peak.
export function distantCrag(o) {
  function edge(a, t) {
    const rib = 0.143 * cos(5 * a + 1.7 * t) + 0.102 * sin(9 * a - 2.3 * t) + 0.056 * cos(14 * a - 3 * t)
    const r = 0.51 * (1 + rib) * Math.max(0, 1 - t) ** 0.657
    return [
      r * cos(a) + 0.093 * t + 0.036 * sin(t * 5),
      t - 0.077 + 0.029 * sin(3 * a + t) * t * (1 - t),
      r * sin(a) + 0.061 * t * t,
    ]
  }
  const around = MOBILE ? 16 : 28
  const line = (a) => 0.688 + 0.098 * cos(a * 5) + 0.037 * sin(a * 12 + 2.476)
  for (let j = 0; j < 2; j++) {
    field(
      o,
      grid(around, j ? 4 : 6, (u, t) => {
        const a = tau * u,
          b = line(a)
        return edge(a, j ? b + (1 - b) * t : b * t)
      }),
      j ? 0xcec1cb : 0x5b4359,
      0,
    )
  }
  if (!MOBILE)
    for (let i = 0; i < 11; i++) {
      const a = (tau * i) / 11
      field(
        o,
        grid(1, 4, (u, t) => {
          const b = a + 0.08 * u * Math.max(0, sin(pi * t)) ** 0.5 + 0.082 * t
          const [x, y, z] = edge(b, line(b) - t * (0.239 + 0.139 * cos(i * 4.217)))
          return [x + 0.003 * cos(b), y + 0.001, z + 0.003 * sin(b)]
        }),
        i % 3 ? 0xae9ea9 : 0xdfcad1,
        0,
      )
    }
}
