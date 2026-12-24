import { patch, brush, flare, coil as line, vane, braid, keel } from "./actorSculpt.js"
import {
  group,
  p,
  grid,
  pi,
  tau,
  sin,
  cos,
  sides,
  spine,
  oval,
  shard,
  carve,
  rib,
  brass,
  porcelain,
  midnight,
  yellow,
  aqua,
  pearl,
} from "./actorStudio.js"

// A convex pair of vanes with forked shoulders. The outline and the small
// crest of gold follow the surface, including its bend away from the body.
function quill(parent, pos, width, finish, hue, trim = brass) {
  const patch = (u, v) => {
    const a = u * 2 - 1
    const w = Math.pow(sin(pi * v), 0.59) * (0.73 + 0.37 * v)
    return pos(a * w * width * 0.5, v, width * (0.22 - 0.138 * Math.abs(a)) * sin(pi * v))
  }
  p(parent, grid(MOBILE ? 2 : 4, MOBILE ? 4 : 7, patch), hue, 0, 0, 0, 1, 1, 1, 0, 0, 0, finish)
  if (!trim) return
  p(
    parent,
    grid(1, MOBILE ? 4 : 7, (u, v) => {
      const [x, y, z] = patch(0.5 + (u - 0.5) * (0.12 - 0.076 * v), 0.046 + 0.9 * v)
      return [x, y, z + 0.009]
    }),
    trim,
    0,
    0,
    0,
    1,
    1,
    1,
    0,
    0,
    0,
    1,
  )
}

// Separate upper and lower eyelids cup a lacquer iris. The foil around the
// cornea reads at range, the divided pupil and catchlight read close up.
function gaze(parent, s, center, r, turn, iris, lash) {
  const face = group(parent, ...center)
  face.rotation.y = turn * s
  face.rotation.z = s * 0.274
  face.scale.setScalar(r)
  const edge = (t, f) => [
    s * (t - 0.41) * 2.84,
    (f < 0 ? -0.49 : 0.63) * sin(pi * t),
    0.38 * sin(pi * t) - 0.17 * t,
  ]
  for (let k of sides) {
    const lid = grid(MOBILE ? 7 : 14, 3, (u, v) => {
      const [x, y, z] = edge(u, k)
      return [x, y * (1 + v * 0.78), z - 0.39 * v + 0.157 * sin(pi * v)]
    })
    p(face, lid, k === 1 ? lash : midnight, 0, 0, 0, 1, 1, 1, 0, 0, 0, 5)
    spine(
      face,
      k > 0 ? midnight : brass,
      [0, 0.23, 0.5, 0.77, 1].map((t) => [...edge(t, k), 0.019 + 0.058 * sin(pi * t)]),
      1,
      MOBILE ? 3 : 5,
    )
  }
  oval(face, midnight, 0, 0, 0.006, 1.97, 1.12, 0.59, 0, 4)
  oval(face, iris, 0, 0.023, 0.178, 0.946, 0.96, 0.46, 0, 2)
  oval(face, 0x1b1126, 0, 0.037, 0.344, 0.35, 0.873, 0.19, 0, 4)
  shard(face, pearl, -0.156, 0.194, 0.468, 0.173, 0.212, 0.051, 0, 2)
  if (!MOBILE)
    for (let j = 0; j < 4; j++)
      spine(
        face,
        lash,
        [
          [s * (0.61 + j * 0.19), 0.47 - j * 0.062, 0.119, 0.103],
          [s * (1.04 + j * 0.178), 0.68 - j * 0.08, 0.026, 0.06],
          [s * (1.49 + j * 0.193), 1.08 - j * 0.094, -0.18, 0.004],
        ],
        5,
        4,
      )
}

// The steel rays of a fin are laced with catenary wires. Each wire is
// modelled against the actual cambers of its two neighbouring panels.
function sailRigging(fin, s, point, enamel, dusk) {
  for (let bay = 0; bay < 8; bay++) {
    const u = bay / 8
    const leading = (t, offset) => {
      const [x, y, z] = point(u + t / 8, 0)
      return [x, y + offset, z + 0.083]
    }
    const [x, y, z] = leading(0, 0)
    const clasp = group(fin, x, y, z)
    clasp.rotation.z = s * (3.67 * u * u - 1.69 * cos(pi * u)) * 0.194
    p(clasp, "pole", dusk, 0, 0, -0.074, 0.212, 0.122, 0.216, 0, 0, pi / 2, 5)
    for (let k of sides) p(clasp, "pole", brass, k * 0.056, 0, -0.074, 0.223, 0.024, 0.224, 0, 0, pi / 2, 1)
    shard(clasp, aqua, 0, 0, 0.038, 0.068, 0.092, 0.032, 0, 2)
    for (let k = 0; k < (MOBILE ? 1 : 3); k++) {
      const cord = (t) => leading(t, -(0.149 + 0.074 * k) * sin(t * pi))
      spine(
        fin,
        k === 1 ? 0x56b7bc : brass,
        [0, 0.294, 0.632, 1].map((t) => [...cord(t), k === 0 ? 0.017 : 0.009]),
        k === 1 ? 6 : 1,
        MOBILE ? 3 : 4,
      )
    }
    if (!MOBILE) {
      // High contrast membrane tracery is visible from above and below.
      for (const f of sides)
        for (let i = 0; i < 3; i++) {
          const trace = grid(1, 12, (a, b) => {
            const v = 0.034 + 0.841 * b
            const spread = 0.013 + 0.111 * Math.pow(sin(pi * b), 1.25)
            const [x, y, z] = point(u + 0.0625 + (i - 1) * spread * 0.415 + 0.007 * (a - 0.5), v)
            return [x, y + f * 0.029, z]
          })
          p(fin, trace, i === 1 ? porcelain : brass, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1)
        }
      for (let j = 0; j < 4; j++) {
        const v = 0.216 + 0.124 * j
        const wire = grid(1, 8, (a, b) => {
          const [x, y, z] = point(u + b / 8, v + 0.136 * sin(pi * b) + 0.014 * a)
          return [x, y + 0.029, z]
        })
        p(fin, wire, j % 2 ? 0x458a9e : dusk, 0, 0, 0, 1, 1, 1, 0, 0, 0, 6)
      }
    }
    const [x1, y1, z1] = point(u + 0.044, 0.88)
    quill(
      fin,
      (a, b, h) => [x1 + s * (a + 0.319 * b), y1 + h + 0.11 * sin(pi * b), z1 - 1.16 * b],
      0.414,
      6,
      bay % 2 ? 0x5bb6ba : enamel,
    )
  }
  // The highly tapered membranes at the tip trail the fin like pennants.
  const [x, y, z] = point(0.98, 0.2)
  for (let j = 0; j < (MOBILE ? 2 : 5); j++) {
    const end = 1.32 - 0.15 * j
    spine(
      fin,
      j % 2 ? brass : 0x65b0bc,
      [
        [x, y, z, 0.062],
        [x + s * 0.258, y + 0.26, z - 0.294, 0.043],
        [x + s * (0.814 - 0.134 * j), y + 0.351 - 0.074 * j, z - 0.938, 0.022],
        [x + s * end, y + 0.672 - j * 0.227, z - 1.446 - 0.15 * j, 0.002],
      ],
      j % 2 ? 5 : 6,
      MOBILE ? 3 : 5,
    )
  }
}

function rayMask(body, joint, s, enamel, dusk) {
  gaze(body, s, [s * 0.826, 0.452, 1.443], 0.183, 0.612, aqua, 0x41818f)
  spine(
    body,
    brass,
    [
      [s * 0.241, -0.115, 1.823, 0.018],
      [s * 0.346, 0.212, 1.794, 0.034],
      [s * 0.479, 0.53, 1.617, 0.045],
      [s * 0.745, 0.783, 1.114, 0.023],
      [s * 0.93, 0.86, 0.715, 0.003],
    ],
    5,
    MOBILE ? 4 : 6,
  )
  for (let i = 0; i < (MOBILE ? 2 : 6); i++) {
    const t = i * 0.135
    quill(
      body,
      (u, v, h) => [
        s * (0.097 + t + u + v * 0.417),
        0.454 - 0.174 * t + v * (0.611 - 0.28 * t),
        1.642 - 0.348 * t + h - 0.81 * v,
      ],
      0.259,
      6,
      i % 2 ? enamel : dusk,
      i % 2 ? brass : 0,
    )
  }
  // Rolled cephalic lobes have a ridged enamel edge and brass helical
  // bindings. Keep a recessed line between mouth and the inner gill plate.
  for (let i = 0; i < (MOBILE ? 1 : 4); i++) {
    const t = i * 0.82 + 0.61
    const a = cos(t),
      b = sin(t)
    spine(
      body,
      i % 2 ? brass : 0x326477,
      [
        [s * (0.613 - 0.131 * a), -0.201 - 0.309 * a, 0.87 + 0.348 * b, 0.015],
        [s * (1.199 + 0.163 * a), -0.227 - 0.163 * a, 1.397 + 0.236 * b, 0.031],
        [s * (1.439 + 0.158 * a), 0.217, 1.732 + 0.139 * b, 0.028],
        [s * (1.366 + 0.089 * a), 0.552, 1.653 + 0.079 * b, 0.021],
        [s * 1.27, 0.924, 1.507, 0.003],
      ],
      i % 2 ? 5 : 6,
      MOBILE ? 3 : 5,
    )
  }
  for (let j = 0; j < (MOBILE ? 3 : 6); j++) {
    const t = 0.054 + j * (MOBILE ? 0.247 : 0.141)
    const band = grid(MOBILE ? 8 : 16, 2, (u, v) => {
      const f = t + 0.044 * v + 0.043 * sin(tau * u)
      const r = 0.177 - 0.133 * f
      return [
        s * (1.445 - 0.172 * f + r * sin(tau * u)),
        0.212 + 0.702 * f,
        1.736 - 0.23 * f + cos(tau * u) * r,
      ]
    })
    p(body, band, j % 2 ? dusk : brass, 0, 0, 0, 1, 1, 1, 0, 0, 0, 5)
  }
  for (let j = 0; j < 4; j++) {
    const y = -0.211 - 0.103 * j,
      z = 1.793 - 0.106 * j
    spine(
      body,
      j % 2 ? brass : dusk,
      [
        [0, y, z, 0.016],
        [s * 0.29, y + 0.064, z - 0.012, 0.037],
        [s * 0.527, y + 0.013, z - 0.048, 0.042],
        [s * 0.713, y + 0.044, z - 0.224, 0.006],
      ],
      j % 2 ? 1 : 5,
      MOBILE ? 3 : 5,
    )
  }
  for (let i = 0; i < (MOBILE ? 4 : 9); i++) {
    const f = i / (MOBILE ? 4 : 9)
    const x = 0.073 + f * 0.812
    quill(
      body,
      (u, v, h) => [
        s * (x + u + 0.216 * v),
        -0.478 + 0.291 * f - v * (0.37 + 0.128 * sin(pi * f)),
        1.479 - 0.104 * f + h - 0.507 * v,
      ],
      0.193,
      6,
      i % 2 ? enamel : 0x386d84,
    )
  }
  const beard = joint(s * 0.892, -0.303, 1.379, (o, { t, w, h }) => {
    o.rotation.z = s * (0.137 * sin(3 * t) + w * 0.347 - 0.155 * h)
    o.rotation.y = s * (0.243 * cos(2 * t) - 0.492 * w)
  })
  for (let i = 0; i < (MOBILE ? 2 : 4); i++) {
    const y = -0.18 - i * 0.095
    spine(
      beard,
      i % 2 ? enamel : brass,
      [
        [0, 0, 0, 0.062],
        [s * 0.326, y, 0.123, 0.057],
        [s * 0.72, y * 1.61, 0.033, 0.037],
        [s * 1.382, y - 0.17, -0.598, 0.022],
        [s * 1.697, -0.756 - 0.172 * i, -1.291, 0.003],
      ],
      i % 2 ? 6 : 5,
      MOBILE ? 3 : 5,
    )
  }
}

// The fin spans are sailcloth over articulated copper rays. The second
// thunder phase raises the leading edge, exposing the receiver in the chest.
export function stormRay({ body, joint }) {
  const enamel = 0x14648b,
    dusk = 0x151942
  carve(
    body,
    dusk,
    [
      [-0.66, 0.13, 0.77],
      [-0.52, 0.82, 1.18],
      [-0.24, 1.32, 1.63],
      [0.1, 1.56, 1.8],
      [0.36, 1.45, 1.62],
      [0.74, 1.05, 1.24],
      [0.91, 0.45, 0.86],
      [1, 0.01, 0.03],
    ],
    6,
    0.045,
    32,
  )
  for (let i = 0; i < 8; i++) {
    const z = 0.72 - 0.34 * i,
      y = 0.88 - 0.12 * Math.abs(z)
    spine(
      body,
      i % 2 ? enamel : brass,
      [
        [0, y - 0.25, z, 0.18],
        [0, y + 0.36, z - 0.19, 0.12],
        [0, y + 0.68 - i * 0.042, z - 0.41, 0.006],
      ],
      5,
    )
    for (const s of sides)
      spine(
        body,
        0x369290,
        [
          [0, y - 0.25, z, 0.17],
          [s * 0.38, y + 0.01, z - 0.23, 0.076],
          [s * 0.49, y + 0.19, z - 0.58, 0.01],
        ],
        6,
      )
  }
  for (const s of sides) {
    for (let j = 0; j < 6; j++) {
      const x = 0.43 + j * 0.149,
        z = 1.75 - j * 0.104
      for (let k = 0; k < 2; k++)
        spine(
          body,
          k ? 0x488f9f : 0x0a1328,
          [
            [s * x, -0.48, z - 0.32, 0.008],
            [s * (x + 0.14), -0.22, z - 0.04, 0.048 - k * 0.029],
            [s * (x + 0.17), 0.04, z + 0.036 + k * 0.038, 0.071 - k * 0.044],
            [s * (x + 0.07), 0.32, z - 0.016 + k * 0.039, 0.047 - k * 0.024],
            [s * (x - 0.18), 0.62, z - 0.43, 0.007],
          ],
          k ? 6 : 0,
        )
    }
    rayMask(body, joint, s, enamel, dusk)
    spine(
      body,
      brass,
      [
        [s * 0.19, 0.41, 1.7, 0.012],
        [s * 0.62, 0.68, 1.52, 0.091],
        [s * 1.11, 0.72, 1.17, 0.069],
        [s * 1.95, 1.15, 0.46, 0.002],
      ],
      5,
    )
    const fin = joint(s * 0.75, 0.19, 0, (o, { t, w, h, phase, stunned, ray }) => {
      o.rotation.z =
        s *
        ((phase === 2 ? 0.219 : 0.043) +
          0.227 * sin(2.63 * t) +
          w * 0.516 -
          h * 0.389 -
          (stunned ? 0.263 : 0))
      o.rotation.y = s * (0.127 * sin(t * 2.63 - 0.833) + w * 0.163)
      o.rotation.x = 0.097 * cos(2.63 * t) - 0.164 * w + 0.226 * h
      if (ray?.grounded) {
        const buckle = s < 0 ? ray.roll : 0
        o.rotation.z = -s * 0.19 + buckle * 0.75 + 0.035 * sin(t * 15)
        o.rotation.y = s * (0.17 + buckle * 0.48)
        o.rotation.x = 0.08
      } else if (ray) {
        o.rotation.z += (s * 1.38 - o.rotation.z) * ray.fold
        o.rotation.y += s * 0.67 * ray.fold
      }
    })
    const point = (u, v) => {
      const depth = 0.09 + 0.91 * (1 - u) ** 0.72
      return [
        s * (4.71 * u + sin(pi * v) * 0.24),
        sin(pi * v) * 0.45 + 0.72 * u ** 3 - 0.54 * sin(u * pi) + 0.12 * sin(u * 6 * pi) * v,
        depth * (1.2 - 3.1 * v) - 1.72 * u + sin(5 * u * pi) * 0.17,
      ]
    }
    sailRigging(fin, s, point, enamel, dusk)
    // Beneath the smooth upper sail a cut copper membrane catches the
    // light from below. The catenary wires terminate at resonating keys.
    patch(
      fin,
      0x124976,
      MOBILE ? 23 : 51,
      MOBILE ? 6 : 12,
      (u, v) => {
        const [x, y, z] = point(u, v)
        return [x, y - 0.041 - 0.252 * sin(pi * u) * sin(pi * v), z]
      },
      6,
    )
    for (let i = 0; i < 8; i++) {
      const start = i / 8,
        end = (i + 1) / 8
      const [X, Y, Z] = point((start + end) / 2, 0.068)
      const length = 0.221 + 0.274 * (1 - i / 8)
      const chime = group(fin, X, Y - 0.168, Z)
      chime.rotation.z = -s * 0.267
      carve(
        chime,
        brass,
        [
          [-length, 0.062, 0.067],
          [-length + 0.061, 0.048, 0.051],
          [-0.09, 0.044, 0.048],
          [0, 0.071, 0.074],
          [0.183, 0.016, 0.021],
        ],
        1,
        0,
        10,
      )
      p(chime, "pole", aqua, 0, -length + 0.082, 0, 0.102, 0.038, 0.101, 0, 0, 0, 2)
      for (let k = 0; k < 2; k++) {
        patch(
          fin,
          k ? 0xc17d49 : 0x344560,
          1,
          13,
          (u, t) => {
            const [x, y, z] = point(start + (end - start) * t, 0.09 + u * 0.046 + k * 0.036)
            return [x, y - (length - 0.092 * k) * sin(pi * t) ** 0.68, z + 0.023 * sin(pi * t)]
          },
          k ? 1 : 5,
        )
      }
    }
    // Swept canards at the wingtips.
    for (let j = 0; j < 4; j++) {
      const [x, y, z] = point(0.824 + 0.041 * j, 0.56)
      vane(
        fin,
        j % 2 ? dusk : enamel,
        (t, u, h) => [
          x + s * (t * (0.616 + 0.085 * j) + 0.143 * u),
          y + t * (0.617 - 0.131 * j) + 0.212 * u + 0.126 * h,
          z - 0.733 * t - 0.218 * j * t,
        ],
        6,
        brass,
        15,
      )
    }
    p(
      fin,
      grid(25, 9, (u, v) => point(u, v)),
      enamel,
      0,
      0,
      0,
      1,
      1,
      1,
      0,
      0,
      0,
      6,
    )
    for (let i = 0; i <= 8; i++) {
      const u = i / 8
      spine(
        fin,
        i % 2 ? brass : dusk,
        [0, 0.32, 0.61, 1].map((v) => [...point(u, v), 0.088 - v * 0.064]),
        1,
      )
    }
    for (let v of [0, 0.13, 0.91])
      spine(
        fin,
        v === 0 ? brass : aqua,
        Array.from({ length: 12 }, (_, j) => [...point(j / 11, v), v === 0 ? 0.082 : 0.015]),
        v === 0 ? 5 : 6,
      )
    for (let j = 0; j < 7; j++) {
      const [x, y, z] = point(0.15 + j * 0.113, 0.31)
      shard(fin, j % 2 ? pearl : aqua, x, y, z, 0.095, 0.165, 0.24, -s * 0.35, 2)
    }
    spine(
      body,
      brass,
      [
        [s * 0.57, -0.2, 0.72, 0.36],
        [s * 1.2, -0.25, 1.38, 0.24],
        [s * 1.44, 0.2, 1.73, 0.16],
        [s * 1.28, 0.92, 1.5, 0.029],
      ],
      1,
    )
    for (let i = 0; i < 9; i++) {
      const [x, y, z] = point(0.1 + i * 0.088, 0.84)
      spine(
        fin,
        i % 2 ? dusk : enamel,
        [
          [x, y, z, 0.135],
          [x + s * 0.21, y + 0.04, z - 0.33, 0.118],
          [x + s * 0.44, y + 0.17, z - 0.89, 0.003],
        ],
        6,
      )
    }
  }
  const tail = joint(0, 0, -1.27, (o, { t }) => {
    o.rotation.y = sin(t * 1.8) * 0.71
    o.rotation.x = cos(t * 3.6) * 0.23
  })
  spine(tail, dusk, [
    [0, 0, 0, 0.49],
    [0, 0.2, -1, 0.18],
    [0, 0.64, -2, 0.109],
    [0, 1.31, -3, 0.09],
    [0, 1.54, -4, 0.018],
  ])
  for (let i = 0; i < 3; i++) shard(tail, aqua, 0, 0.65 + 0.28 * i, -2 - 0.47 * i, 0.24, 0.34, 0.4, 0, 2)

  if (!MOBILE)
    for (let j = 0; j < 12; j++) {
      const t = j / 12
      for (const s of sides) {
        const z = -0.64 - 3.14 * t
        const y = 0.116 + 1.498 * t
        quill(
          tail,
          (u, v, h) => [s * (u + (0.472 - 0.39 * t) * v), y + h - 0.076 * v, z - v * (0.56 - 0.246 * t)],
          0.198,
          6,
          j % 2 ? enamel : aqua,
        )
      }
    }
  // Paired rows of breathing organ pipes. At full charge the keys rise
  // above the crest, then sink back into the case on discharge.
  for (let s of sides) {
    const reeds = joint(s * 0.429, 0.592, 0.103, (o, { w, t, h, phase }) => {
      o.rotation.z = s * (-0.316 - 0.328 * w + 0.203 * h + 0.031 * sin(3 * t))
      o.position.y = 0.594 + 0.24 * w - 0.229 * h
      o.scale.y = (phase === 2 ? 1.09 : 0.836) + 0.162 * w
    })
    for (let j = 0; j < 7; j++) {
      const g = group(reeds, s * (0.239 + 0.101 * j), 0.033, -0.16 - j * 0.116)
      const r = 0.073 + 0.016 * cos(1.231 * j)
      const h = 1.063 - 0.081 * j + 0.132 * cos(1.694 * j)
      carve(
        g,
        j % 2 ? 0x264660 : 0x996242,
        [
          [-0.503, r * 1.26, r * 1.28],
          [h - 0.263, r, r],
          [h - 0.156, r * 1.047, r * 1.047],
          [h - 0.061, r * 1.206, r * 1.206],
          [h, r * 1.129, r * 1.129],
        ],
        5,
        0.049,
        14,
      )
      for (let y of [h - 0.211, h - 0.104, h])
        p(
          g,
          "pole",
          y === h - 0.104 ? aqua : brass,
          0,
          y,
          0,
          r * 2.581,
          0.039,
          r * 2.581,
          0,
          0,
          0,
          y === h - 0.104 ? 2 : 1,
        )
      p(g, "pole", 0x16142b, 0, h + 0.019, 0, r * 1.868, 0.009, r * 1.868, 0, 0, 0, 0)
    }
    for (let j = 0; j < 3; j++) {
      vane(
        body,
        0x284d71,
        (t, u, h) => [
          s * (0.211 + 0.936 * t + 0.127 * u),
          0.752 - 0.083 * j + 0.151 * u + 0.077 * h,
          1.11 + 0.207 * j - 0.646 * t + 0.17 * h,
        ],
        5,
        brass,
      )
    }
  }
  const heart = joint(0, 0, 1.92, (o, { t, ray }) => {
    o.visible = !!ray?.vulnerable
    o.rotation.z = t * 1.7
    o.scale.setScalar(0.95 + 0.06 * sin(t * 11))
  })
  p(heart, "bead", yellow, 0, 0, 0.08, 1.1, 1.1, 0.86, 0, 0, 0, 2)
  p(heart, "bead", pearl, 0, 0, 0.36, 0.74, 0.74, 0.48, 0, 0, 0, 2)
  p(heart, "rim", yellow, 0, 0, 0.17, 1, 1, 1, 0, 0, 0, 2)
  for (let j = 0; j < 4; j++) {
    const a = j * pi / 2
    shard(heart, pearl, 0.85 * sin(a), 0.85 * cos(a), 0.18, 0.15, 0.4, 0.14, -a, 2)
  }
  const current = joint(0, 0.071, 1.875, (o, { t, w, h, phase }) => {
    o.rotation.y = t * (phase === 2 ? 11 : 5)
    o.scale.set(1 + w * 1.331, 1 + w * 0.414, 1 + w * 1.331)
    o.position.z = 1.875 + 0.147 * h
  })
  for (let i = 0; i < 3; i++)
    braid(
      current,
      i === 0 ? aqua : pearl,
      (f) => {
        const a = f * 11.32 + (tau * i) / 3,
          r = 0.036 + 0.106 * sin(pi * f)
        return [r * cos(a), -0.123 + f * 0.258, r * sin(a), 0.006 + 0.003 * sin(pi * f)]
      },
      13,
      2,
    )
  // Twin copper windings flank a short gap where the discharge forms.
  for (const s of sides) {
    const coil = joint(0, 0.104 + s * 0.216, 1.838, (o, { t, w, h, charged }) => {
      o.position.y = 0.104 + s * (0.216 + 0.084 * w - 0.071 * h)
      o.rotation.y = s * t * (charged ? 5 : 1.44)
    })
    p(coil, "pole", midnight, 0, 0, 0, 0.393, 0.295, 0.393, 0, 0, 0, 5)
    for (let i = -2; i <= 2; i++)
      p(
        coil,
        "rim",
        i === 0 ? aqua : brass,
        0,
        i * 0.054,
        0,
        0.209,
        0.209,
        0.481,
        pi / 2,
        0,
        0,
        i === 0 ? 2 : 1,
      )
    p(coil, "pole", aqua, 0, -s * 0.161, 0, 0.115, 0.099, 0.115, 0, 0, 0, 2)
  }
  spine(
    body,
    pearl,
    [
      [0, -0.113, 1.856, 0.013],
      [0.076, -0.032, 1.898, 0.024],
      [-0.032, 0.044, 1.907, 0.026],
      [0.056, 0.139, 1.88, 0.017],
      [0, 0.246, 1.85, 0.011],
    ],
    2,
  )
}

// Drape the saddle from centre to hem. Embroidery, cords and the hem
// sample the same curve so they sit on the cloth around the flank.
function ceremonialSaddle(body, joint, s, coals, ash) {
  const cloth = (u, v, pad = 0) => {
    const r = 1 - 0.127 * (2 * u - 1) ** 2
    const a = v * pi * 0.61
    return [
      s * (0.833 * r * sin(a) + pad),
      0.28 + 0.692 * r * cos(a) - 0.121 * v * v * (1 + cos(4 * pi * u)),
      -1.279 + 1.53 * u + 0.086 * sin(a),
    ]
  }
  p(
    body,
    grid(MOBILE ? 8 : 20, MOBILE ? 8 : 16, (u, v) => cloth(u, v)),
    0x761d35,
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
  for (let k = 0; k < (MOBILE ? 2 : 4); k++) {
    const v = 0.994 - 0.046 * k
    p(
      body,
      grid(MOBILE ? 8 : 20, 1, (u, t) => cloth(u, v - 0.023 * t, 0.009)),
      k % 2 ? coals : brass,
      0,
      0,
      0,
      1,
      1,
      1,
      0,
      0,
      0,
      5,
    )
  }
  for (let i = 0; i < 6; i++) {
    const u = 0.123 + i * 0.149
    const strap = grid(1, MOBILE ? 6 : 12, (t, v) =>
      cloth(u + (t - 0.5) * 0.024 + 0.061 * sin(v * pi * 3), v * 0.838 + 0.015, 0.024),
    )
    p(body, strap, i % 2 ? brass : ash, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1)
    const [x, y, z] = cloth(u, 0.796, 0.043)
    shard(body, brass, x, y, z, 0.053, 0.161, 0.141, 0, 1)
  }
  for (const u of MOBILE ? [0.67] : [0.18, 0.55, 0.84]) {
    const [x, y, z] = cloth(u, 0.94, 0.071)
    const pendant = joint(x, y, z, (o, { t, w, h }) => {
      o.rotation.x = 0.134 * sin(4 * t + 3 * u) + w * 0.29 + h * 0.67
      o.rotation.z = s * (0.141 + 0.124 * sin(3 * t + 4 * u))
    })
    carve(
      pendant,
      brass,
      [
        [-0.25, 0.114, 0.111],
        [-0.214, 0.104, 0.095],
        [-0.134, 0.06, 0.063],
        [-0.083, 0.072, 0.072],
        [0, 0.031, 0.031],
      ],
      5,
      0.061,
      MOBILE ? 7 : 11,
    )
    for (let j = -2; j <= 2; j++) {
      const x = j * 0.046
      spine(
        pendant,
        j % 2 ? coals : brass,
        [
          [x * 0.63, -0.216, 0, 0.019],
          [x, -0.534, 0.069, 0.025],
          [x * 1.12, -0.742 + 0.091 * sin(3 * j + u), -0.137, 0.002],
        ],
        j % 2 ? 7 : 1,
        MOBILE ? 3 : 4,
      )
    }
  }

  // The mantle is cut into overlapping ranks of curled tufts.
  for (let row = 0; row < (MOBILE ? 2 : 3); row++) {
    const count = MOBILE ? 7 : 12
    for (let i = 0; i < count; i++) {
      const k = i / (count - 1),
        start = 0.444 + 0.237 * row
      const x = 0.091 + k * 0.468,
        z = 1.292 - 0.42 * k * k
      const len = 0.669 - 0.137 * row + 0.086 * cos(3 * i + row)
      const sweep = 0.049 + 0.343 * k
      quill(
        body,
        (u, v, h) => [
          s * (x + u + sweep * v + 0.076 * sin(v * pi)),
          start - 0.269 * k - len * v + 0.051 * sin(2 * i + row),
          z + h + 0.106 * sin(v * pi) + row * 0.022 - 0.214 * v * v,
        ],
        0.178 + 0.078 * k,
        row === 1 ? 5 : 7,
        row === 1 ? (i % 2 ? coals : 0x982237) : i % 3 ? ash : 0xf8c593,
        i % 2 ? brass : 0,
      )
    }
  }
  for (let i = 0; i < 5; i++) {
    const t = 0.86 + 0.319 * i
    const x = 0.292 * sin(t),
      y = 0.199 + 0.563 * cos(t)
    shard(body, i % 2 ? coals : brass, s * x, y, 1.347, 0.098, 0.176, 0.108, -s * t, 5)
  }
  spine(
    body,
    brass,
    [
      [0, -0.476, 1.086, 0.016],
      [s * 0.261, -0.197, 1.33, 0.031],
      [s * 0.361, 0.221, 1.342, 0.049],
      [s * 0.284, 0.528, 1.256, 0.038],
      [s * 0.128, 0.811, 1.257, 0.008],
    ],
    5,
    5,
  )
  if (!MOBILE)
    for (let n = 0; n < 5; n++)
      spine(
        body,
        n % 2 ? brass : ash,
        [
          [s * 0.236, 0.841 - 0.095 * n, 1, 0.034],
          [s * 0.468, 0.756 - 0.122 * n, 0.671, 0.068],
          [s * 0.559, 0.924 - 0.106 * n, 0.423, 0.046],
          [s * 0.79, 1.23 - 0.098 * n, 0.054, 0.002],
        ],
        n % 2 ? 1 : 7,
        5,
      )
}

function hartMask(head, s, ash, velvet) {
  gaze(head, s, [s * 0.228, 0.309, 0.759], 0.102, 0.684, 0xff7841, brass)
  oval(head, 0x221126, s * 0.098, -0.228, 1.209, 0.091, 0.061, 0.048, s * 0.63, 4)
  spine(
    head,
    brass,
    [
      [s * 0.022, -0.26, 1.243, 0.004],
      [s * 0.11, -0.177, 1.212, 0.016],
      [s * 0.172, -0.208, 1.157, 0.006],
    ],
    1,
    4,
  )
  spine(
    head,
    velvet,
    [
      [s * 0.049, 0.187, 0.951, 0.004],
      [s * 0.121, 0.097, 0.956, 0.017],
      [s * 0.153, -0.071, 1.032, 0.014],
      [s * 0.127, -0.139, 1.123, 0.005],
    ],
    7,
    4,
  )
  for (let i = 0; i < 3; i++) {
    const a = 0.079 * i
    spine(
      head,
      i === 1 ? brass : ash,
      [
        [s * (0.012 + a), 0.354, 0.782 - a * 0.644, 0.006],
        [s * (0.12 + a), 0.537, 0.658 - a * 0.769, 0.031],
        [s * (0.128 + a), 0.697, 0.461 - a * 0.526, 0.026],
        [s * (0.089 + a), 0.911 + 0.062 * i, 0.27, 0.002],
      ],
      i === 1 ? 1 : 4,
      MOBILE ? 3 : 5,
    )
  }
  for (let i = 0; i < (MOBILE ? 3 : 7); i++) {
    const y = 0.055 * i
    quill(
      head,
      (u, v, h) => [
        s * (0.196 + u + v * (0.188 + 0.025 * i)),
        y + 0.012 - v * (0.47 - 0.023 * i),
        0.492 + h - 0.391 * v,
      ],
      0.156,
      7,
      i % 3 ? ash : 0xffc091,
      i % 2 ? brass : 0,
    )
  }
  for (let j = -1; j <= 1; j++)
    quill(
      head,
      (u, v, h) => [s * (0.296 + v * 0.712), 0.408 + u + (0.226 + 0.117 * j) * v, 0.134 + h - 0.386 * v],
      0.184,
      7,
      j === 0 ? velvet : ash,
    )
}

function livingTine(head, s, x, y, a, coals) {
  for (let j = 0; j < 2; j++) {
    const bx = j ? x - 0.52 : x + 0.07,
      by = y + (j ? 0.98 : 1) * a,
      bz = j ? 0.27 : -0.21
    for (let i = -1; i <= 1; i++) {
      const t = i * 0.842 + s * (j ? 0.46 : -0.441)
      const len = i === 0 ? 0.394 : 0.243
      quill(
        head,
        (u, v, h) => [
          s * bx + u * cos(t) - v * len * sin(t),
          by - 0.06 + v * len * cos(t) + u * sin(t),
          bz + h + 0.062 * sin(v * pi),
        ],
        0.126,
        i ? 7 : 2,
        i ? coals : 0xff9639,
        i ? brass : 0,
      )
    }
  }
  if (!MOBILE) {
    for (let i = 0; i < 4; i++) {
      const t = (i * pi) / 2
      spine(
        head,
        i % 2 ? coals : 0xffdb94,
        [
          [s * x, y, 0.09, 0.007],
          [s * (x - 0.21 + 0.081 * sin(t)), y + 0.33, 0.1 + 0.081 * cos(t), 0.017],
          [s * (x - 0.19 + 0.065 * cos(t)), y + a * 0.65, -0.1 + 0.065 * sin(t), 0.014],
          [s * (x + 0.07), y + a, -0.21, 0.003],
        ],
        1,
        4,
      )
    }
  }
}

// Swept antler branches, individual flaring embers, a hinged mask and four
// split hooves. The same masked animal paws, lowers its rack, then rushes.
export function snowStag({ body, joint }) {
  const velvet = 0x552140,
    ash = 0xffeedb,
    coals = 0xe34119
  carve(
    body,
    velvet,
    [
      [-0.69, 0.25, 0.81, -0.23],
      [-0.43, 0.58, 1.24, -0.24],
      [0.12, 0.76, 1.56, -0.28],
      [0.56, 0.71, 1.49, -0.31],
      [0.82, 0.43, 1.01, -0.42],
      [0.91, 0, 0, -0.39],
    ],
    7,
  )
  const tail = joint(0, 0.52, -1.47, (o, { t, w }) => {
    o.rotation.z = 0.26 * sin(4 * t)
    o.rotation.x = 0.37 * w
  })
  for (let i = -2; i <= 2; i++)
    spine(
      tail,
      i % 2 ? brass : ash,
      [
        [0, 0, 0, 0.13],
        [0.07 * i, 0.22, -0.56, 0.093],
        [0.17 * i, -0.38, -0.83, 0.058],
        [0.18 * i, -0.81, -1, 0.004],
      ],
      7,
    )
  spine(
    body,
    ash,
    [
      [0, 0, 0.39, 0.62],
      [0, 0.56, 0.71, 0.55],
      [0, 0.96, 1, 0.4],
      [0, 1.16, 1.12, 0.4],
    ],
    0,
    13,
  )
  const head = joint(0, 1.04, 0.94, (o, { t, w, h, phase, stunned }) => {
    o.rotation.y = 0.121 * sin(t * 2) * (1 - w)
    o.rotation.z = 0.049 * sin(2.41 * t) + 0.073 * h
    o.position.y = 1.04 + 0.047 * cos(3 * t) - 0.176 * h
    o.rotation.x = 0.08 * sin(t * 3) + (phase === 2 ? 0.74 : 0.25) * w + 0.96 * h + (stunned ? 0.62 : 0)
  })
  // Bone mask with a long bridge, recessed temples and open lower jaw.
  carve(
    head,
    ash,
    [
      [-0.29, 0.12, 0.21, 0.81],
      [-0.21, 0.218, 0.32, 0.83],
      [-0.01, 0.248, 0.48, 0.62],
      [0.14, 0.327, 0.54, 0.42],
      [0.31, 0.395, 0.51, 0.26],
      [0.53, 0.427, 0.48, 0.15],
      [0.71, 0.296, 0.33, 0.11],
      [0.79, 0.04, 0.06, 0.11],
    ],
    4,
    0.047,
  )
  carve(
    head,
    velvet,
    [
      [-0.32, 0.096, 0.07, 1.13],
      [-0.25, 0.18, 0.134, 1.1],
      [-0.14, 0.165, 0.09, 1.11],
      [-0.085, 0.02, 0.018, 1.08],
    ],
    5,
  )
  spine(
    head,
    brass,
    [
      [0, -0.1, 1.13, 0.01],
      [0, 0.12, 0.96, 0.039],
      [0, 0.45, 0.72, 0.047],
      [0, 0.88, 0.33, 0.008],
    ],
    5,
  )
  for (let s of sides) {
    spine(
      head,
      ash,
      [
        [s * 0.29, 0.15, 0.19, 0.131],
        [s * 0.246, -0.18, 0.33, 0.123],
        [s * 0.125, -0.392, 0.86, 0.086],
        [0, -0.374, 1.106, 0.05],
      ],
      4,
    )
    spine(
      head,
      velvet,
      [
        [s * 0.23, -0.12, 0.58, 0.067],
        [s * 0.157, -0.256, 0.78, 0.048],
        [s * 0.142, -0.305, 1.056, 0.016],
      ],
      3,
    )
    spine(
      head,
      midnight,
      [
        [s * 0.04, 0.19, 0.95, 0.006],
        [s * 0.237, 0.304, 0.707, 0.094],
        [s * 0.36, 0.42, 0.527, 0.057],
        [s * 0.69, 0.56, 0.052, 0.005],
      ],
      5,
    )
    hartMask(head, s, ash, velvet)
    // The flame colour travels up the outer tines. Trailing tips and
    // side branches leave open spaces between the antler and the face.
    for (let j = 0; j < 3; j++) {
      const x = 1.357 + 0.369 * j,
        y = 1.393 + 0.262 * j,
        z = -0.078 - 0.078 * j
      const endX = x + 0.767 - 0.228 * j,
        endY = y + 0.839 - 0.177 * j
      line(
        head,
        0x9c592d,
        [
          [x * s, y, z, 0.061],
          [(x + 0.361) * s, y + 0.227, z - 0.58, 0.054],
          [(endX - 0.184) * s, endY - 0.318, z - 0.893, 0.033],
          [s * endX, endY, z - 0.876, 0.003],
        ],
        5,
      )
      line(
        head,
        0xff8739,
        [
          [(x + 0.328) * s, y + 0.219, z - 0.542, 0.014],
          [(endX - 0.158) * s, endY - 0.325, z - 0.859, 0.017],
          [s * endX, endY, z - 0.853, 0.003],
        ],
        2,
        4,
      )
      vane(
        head,
        coals,
        (t, u, h) => [
          s * (endX + 0.061 * u + 0.142 * t),
          endY + 0.281 * t - 0.047 * u,
          z - 0.876 + 0.057 * h,
        ],
        7,
        yellow,
      )
    }
    // The warmer long hairs follow a different wind phase on each side.
    const tuft = joint(s * 0.212, 0.921, 1.064, (o, { t, w, h }) => {
      o.rotation.z = s * (0.023 + 0.087 * sin(t * 4.1 + s) + 0.243 * w - 0.224 * h)
      o.rotation.x = 0.081 * cos(t * 4.1) + 0.493 * h
    })
    for (let j = 0; j < (MOBILE ? 7 : 14); j++) {
      const f = j / (MOBILE ? 7 : 14)
      vane(
        tuft,
        j % 3 ? ash : 0xffc18a,
        (t, u, h) => [
          s * (0.022 + 0.159 * f + 0.439 * t + 0.077 * u),
          0.214 - 0.815 * f - t * (0.688 - 0.141 * f) + 0.057 * u,
          0.13 - 0.207 * f + 0.119 * h + 0.084 * sin(pi * t) - 0.437 * t * t,
        ],
        7,
        j % 4 ? 0 : brass,
      )
    }
    ceremonialSaddle(body, joint, s, coals, ash)
    spine(
      head,
      brass,
      [
        [s * 0.04, 0.31, 0.79, 0.016],
        [s * 0.237, 0.443, 0.656, 0.057],
        [s * 0.36, 0.52, 0.527, 0.038],
        [s * 0.69, 0.71, 0.052, 0.004],
      ],
      5,
    )
    for (let i = 0; i < 5; i++) {
      const y = 0.15 - i * 0.09
      spine(
        head,
        i % 2 ? velvet : brass,
        [
          [s * 0.27, y + 0.075, 0.65, 0.022],
          [s * 0.23, y, 0.61, 0.035],
          [s * (0.33 - 0.03 * i), y - 0.38, 0.19, 0.003],
        ],
        5,
      )
    }
    for (let j = 0; j < 2; j++) {
      const z = j === 0 ? -0.97 : 0.6
      const leg = joint(0.46 * s, -0.13, z, (o, { t, w, h, phase, stunned, speed, stag }) => {
        const wave = sin(t * 11.9 + (s * pi) / 2 + j * pi)
        o.rotation.x =
          phase === 2
            ? (0.384 * speed + h * 0.549) * wave + w * (j ? 0.183 : -0.084)
            : 0.037 * wave + 0.213 * speed * wave
        o.rotation.z = -s * 0.096
        o.position.y =
          -0.133 + (stunned ? 0.157 : 0) + speed * 0.156 * Math.max(0, wave) + (j && s < 0 ? 0.183 * w : 0)
        if (stag) {
          o.rotation.x += stag.drop * (j ? 1.6 : -1.28)
        }
      })
      spine(leg, ash, [
        [0, 0.42, 0, 0.32],
        [0, -0.28, 0.17, 0.21],
        [0, -0.69, -0.07, 0.154],
        [0, -1.34, 0, 0.119],
        [0, -1.54, 0.08, 0.15],
      ])
      for (const y of [-0.74, -0.89, -1.32])
        p(leg, "pole", brass, 0, y, -0.045, 0.338, 0.05, 0.36, 0, 0, 0, 1)
      carve(
        leg,
        velvet,
        [
          [-1.159, 0.114, 0.128, -0.021],
          [-0.941, 0.163, 0.172, -0.046],
          [-0.791, 0.171, 0.18, -0.054],
          [-0.674, 0.129, 0.163, -0.064],
        ],
        5,
        0.051,
        12,
      )
      for (const f of sides) {
        spine(
          leg,
          brass,
          [
            [0, -1.319, 0.136, 0.005],
            [f * 0.108, -1.118, 0.097, 0.022],
            [f * 0.084, -0.844, 0.134, 0.019],
            [0, -0.664, 0.105, 0.006],
          ],
          5,
          MOBILE ? 3 : 5,
        )
        if (!MOBILE)
          for (let k = 0; k < 4; k++) {
            quill(
              leg,
              (u, v, h) => [
                f * (0.112 + u + 0.075 * v),
                -0.224 - k * 0.068 - v * 0.423,
                0.319 + h - 0.46 * v,
              ],
              0.111,
              7,
              k % 2 ? ash : brass,
            )
          }
        shard(leg, brass, f * 0.167, -0.817, -0.046, 0.077, 0.245, 0.175, 0, 5)
        spine(
          leg,
          0x41243a,
          [
            [f * 0.111, -1.399, -0.051, 0.052],
            [f * 0.132, -1.494, -0.127, 0.042],
            [f * 0.132, -1.603, -0.175, 0.004],
          ],
          4,
          4,
        )
        carve(
          leg,
          velvet,
          [
            [-1.71, 0.084, 0.207, 0.16, f * 0.108],
            [-1.655, 0.101, 0.245, 0.174, f * 0.108],
            [-1.49, 0.085, 0.147, 0.085, f * 0.076],
            [-1.426, 0.042, 0.094, 0.037, f * 0.045],
          ],
          5,
        )
        spine(
          leg,
          brass,
          [
            [f * 0.11, -1.67, 0.415, 0.007],
            [f * 0.102, -1.54, 0.29, 0.026],
            [f * 0.073, -1.427, 0.141, 0.005],
          ],
          1,
        )
      }
    }
    rib(head, coals, s * 0.21, 0.38, 0.06, -s * 1.16, 0.813, ash)
    spine(
      head,
      brass,
      [
        [s * 0.23, 0.56, 0.04, 0.19],
        [s * 0.59, 1.14, 0.03, 0.14],
        [s * 1.47, 1.42, -0.04, 0.098],
        [s * 2.17, 1.96, -0.22, 0.067],
        [s * 2.22, 2.69, -0.39, 0.01],
      ],
      1,
    )
    for (let j = 0; j < 4; j++) {
      const x = 0.54 + j * 0.47,
        y = 1.02 + (j === 3 ? 0.71 : j * 0.18)
      const a = 0.679 + 0.231 * cos(j * 3.82) + 0.161 * j
      spine(
        head,
        brass,
        [
          [s * x, y, 0, 0.11],
          [s * (x - 0.21), y + 0.33, 0.1, 0.078],
          [s * (x - 0.19), y + a * 0.65, -0.1, 0.063],
          [s * (x + 0.07), y + a, -0.21, 0.01],
        ],
        1,
      )
      spine(
        head,
        brass,
        [
          [s * (x - 0.18), y + a * 0.52, 0.03, 0.057],
          [s * (x - 0.38), y + a * 0.73, 0.11, 0.038],
          [s * (x - 0.52), y + a * 0.98, 0.27, 0.003],
        ],
        5,
      )
      livingTine(head, s, x, y, a, coals)
      shard(head, yellow, s * (x + 0.07), y + a, -0.21, 0.11, 0.33, 0.11, -s * 0.18, 2)
      for (let k = 0; k < 2; k++)
        vane(
          head,
          k ? coals : 0xff7231,
          (t, u, h) => [
            s * (x - 0.172 + (0.249 - 0.372 * k) * t + 0.051 * u),
            y + 0.357 + 0.306 * t + 0.068 * u,
            0.122 + 0.041 * h - 0.061 * t,
          ],
          7,
          0,
        )
    }
    for (let j = 0; j < 11; j++) {
      const q = j / 11
      vane(
        body,
        j % 4 ? ash : 0xfa8153,
        (t, u, h) => [
          s * (0.346 + 0.361 * t + 0.194 * q + 0.109 * u),
          0.835 - 0.958 * q - 0.437 * t + 0.166 * u,
          0.913 - 0.326 * q + 0.174 * h - 0.563 * t,
        ],
        7,
        j % 4 ? 0 : brass,
      )
    }
  }
  const veil = joint(0, 0.767, -0.698, (o, { t, w, h }) => {
    o.rotation.z = 0.052 * sin(2 * t)
    o.rotation.x = -0.183 * w + 0.081 * cos(t * 2.6) + 0.177 * h
    o.scale.y = 0.843 + 0.21 * w + 0.132 * sin(3 * t)
  })
  for (let s of sides)
    for (let j = 0; j < 9; j++) {
      const phase = j * 0.493
      vane(
        veil,
        j % 3 ? 0xab352c : coals,
        (t, u, h) => [
          s * (0.125 * j + 0.161 * t + 0.121 * u + 0.109 * sin(6 * t + phase)),
          0.056 + 0.695 * t + 0.317 * sin(4 * t + phase) + 0.066 * u,
          -0.079 * j - 0.972 * t + 0.149 * h,
        ],
        7,
        j % 3 ? 0 : yellow,
      )
    }
  // The suspended bell is the target. Keep the reticle on its pivot
  // while the smaller clapper swings through the gold circle.
  const seal = joint(0, 0.22, 1.52, (o, { stag, t }) => {
    o.visible = !!stag?.open
    o.rotation.z = t * 1.35
  })
  p(seal, "rim", yellow, 0, 0, 0, 0.76, 0.76, 0.76, 0, 0, 0, 2)
  for (let i = 0; i < 8; i++) {
    const a = i * pi / 4
    shard(seal, pearl, 0.62 * sin(a), 0.62 * cos(a), 0, 0.09, 0.25, 0.08, -a, 2)
  }
  const cracks = joint(0, 0, 0, (o, { phase, stag }) => {
    o.visible = !!stag && phase === 2
  })
  for (const s of sides) {
    spine(
      cracks,
      0xff4218,
      [
        [s * 0.32, 0.83, 1.22, 0.009],
        [s * 0.48, 0.56, 1.04, 0.044],
        [s * 0.35, 0.34, 1.14, 0.028],
        [s * 0.5, 0.1, 1.03, 0.05],
        [s * 0.23, -0.27, 1.09, 0.007],
      ],
      2,
    )
  }
  const sun = joint(0, 1.6, -0.42, (o, { phase, t, w, stag }) => {
    o.visible = !!stag && phase === 2
    o.rotation.z = t * 0.24
    o.scale.setScalar(1 + w * 0.16)
  })
  p(sun, "rim", 0xff5520, 0, 0, 0, 1.92, 1.92, 0.6, 0, 0, 0, 2)
  p(sun, "rim", brass, 0, 0, 0, 1.74, 1.74, 0.6, 0, 0, 0, 5)
  for (let i = 0; i < 24; i++) {
    const a = i * pi / 12
    const length = i % 3 === 0 ? 0.92 : 0.42
    shard(sun, yellow, 2.04 * sin(a), 2.04 * cos(a), 0, 0.14, length, 0.08, -a, 2)
  }
  const bell = joint(0, 0.648, 1.455, (o, { t, w, h, stag }) => {
    o.rotation.z = 0.168 * sin(t * 4) + 0.494 * w - 0.691 * h
    o.rotation.x = -0.089 - 0.206 * w
    o.scale.setScalar(stag?.open ? 1.46 : 1)
  })
  for (let s of sides) {
    spine(
      body,
      0xbf421a,
      [
        [0, 0.671, 1.413, 0.042],
        [s * 0.316, 0.653, 1.173, 0.051],
        [s * 0.467, 0.781, 0.961, 0.046],
        [s * 0.305, 0.916, 0.618, 0.038],
      ],
      7,
    )
  }
  p(bell, "rim", brass, 0, -0.071, 0, 0.104, 0.118, 0.712, 0, 0, 0, 5)
  carve(
    bell,
    0xe0a04b,
    [
      [-0.569, 0.315, 0.315],
      [-0.518, 0.296, 0.296],
      [-0.433, 0.232, 0.232],
      [-0.243, 0.214, 0.214],
      [-0.166, 0.139, 0.139],
      [-0.131, 0.051, 0.051],
    ],
    5,
    0.046,
  )
  for (let y of [-0.315, -0.351, -0.407]) p(bell, "pole", 0x733b23, 0, y, 0, 0.471, 0.017, 0.471, 0, 0, 0, 5)
  p(bell, "pole", yellow, 0, -0.572, 0, 0.611, 0.036, 0.611, 0, 0, 0, 2)
  oval(bell, brass, 0, -0.638, 0, 0.164, 0.243, 0.164, 0, 1)
}
