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
  ink,
  dusk,
  wax,
  mint,
  tide,
  gold,
  umber,
  moon,
  blue,
  rose,
} from "./actorSculpt.js"
const violet = 0x533b99,
  sea = 0x106a9b,
  coral = 0xe96b69,
  pink = 0xf7a091,
  glow = 0x7de8fd
const count = (n) => (MOBILE ? Math.ceil(n * 0.58) : n)

// Ink freckles follow the top of each fin, with paired catch lights in
// deep-set sockets. The coral lids follow a different angle to the socket.
function eye(o, x, y, z, s, r) {
  const g = group(o, s * x, y, z)
  g.rotation.set(0.012, s * 0.534, 0.181 * s)
  g.scale.setScalar(r)
  oval(g, ink, 0, 0, 0, 2.81, 1.63, 1.14)
  oval(g, mint, 0, 0, 0.29, 1.474, 1.465, 0.76, 0, 6)
  oval(g, ink, 0.071, 0.046, 0.524, 0.821, 1.09, 0.459)
  flare(g, 0.121, 0.29, 0.78, 0.202, wax)
  for (const j of sides)
    brush(
      g,
      j < 0 ? coral : gold,
      (t) => [1.763 * (t * 2 - 1), j * 0.824 * sin(pi * t) + 0.124 * t, 0.741 - 0.542 * (t * 2 - 1) ** 2],
      0.227,
    )
}

// The logarithmic shell broadens into an elliptical aperture. Radiating
// enamel marks are painted on the surface, not free-floating rings.
export function nautilus({ body, joint }) {
  const shell = joint(-0.104, 0.513, -0.177, (o, { w, t, h }) => {
    o.rotation.z = -2.876 + 0.139 * cos(t * 2.3) + 0.321 * w - 0.491 * h
    o.rotation.y = 0.341 + 0.231 * sin(1.752 * t)
    o.position.z = -0.177 + 0.228 * h
  })
  const at = (u, v, d = 0) => {
    const a = v * tau * 2.289 + 0.261
    const rise = Math.exp(3.157 * (v - 1))
    const r = 0.031 + rise * 0.636
    const thickness = 0.055 + 0.398 * rise
    const b = u * tau
    const rad = r + (thickness + d) * cos(b)
    return [rad * cos(a), rad * sin(a) + 0.264 * rise, (thickness * 1.4 + d) * sin(b) + 0.067]
  }
  patch(shell, wax, count(22), count(105), at, 6)
  patch(shell, sea, count(22), count(105), (u, v) => at(u, v, -0.024), 6)
  for (let i = 0; i < 43; i++) {
    const n = i / 43
    patch(
      shell,
      i % 5 ? (i % 2 ? sea : blue) : coral,
      count(13),
      2,
      (u, t) => at(u, n + 0.011 * t + 0.006 * sin(u * tau * 2 + n * 8), 0.005),
      i % 5 ? 6 : 4,
    )
  }
  for (let q of [0.031, 0.128, 0.243, 0.334])
    patch(shell, q > 0.26 ? gold : ink, 1, count(108), (u, v) => at(q + 0.009 * u, v, 0.009), 1)
  for (let q of [0.967, 0.987]) patch(shell, gold, count(28), 2, (u, v) => at(u, q + v * 0.012, 0.009), 1)
  for (let i = 0; i < 18; i++) {
    const [x, y, z] = at(0.237, 0.331 + 0.033 * i, 0.017)
    flare(shell, x, y, z, 0.021 + i * 0.0017, i % 4 ? moon : gold, i % 4 ? 1 : 2)
  }
  // Hood and swimming tentacles tuck behind the enamel shell during wind-up.
  const hood = joint(0.11, -0.277, 0.269, (o, { w, h, t }) => {
    o.rotation.x = 0.034 * sin(4 * t) - 0.379 * w + 0.501 * h
    o.position.z = 0.269 - 0.191 * w + 0.363 * h
  })
  carve(
    hood,
    moon,
    [
      [-0.378, 0.044, 0.073],
      [-0.303, 0.266, 0.264],
      [-0.189, 0.443, 0.343],
      [-0.086, 0.479, 0.399],
      [0.029, 0.427, 0.428],
      [0.142, 0.319, 0.319],
      [0.208, 0.153, 0.173],
      [0.251, 0.046, 0.036],
    ],
    6,
    0.042,
  )
  for (const s of sides) {
    eye(hood, 0.272, -0.103, 0.302, s, 0.089)
    for (let j = 0; j < 7; j++)
      brush(
        hood,
        j % 2 ? tide : gold,
        (t) => [
          s * (0.035 + j * 0.047) * (0.371 + 0.63 * t),
          0.207 - 0.188 * t,
          0.176 + 0.279 * t - 0.104 * (j / 6) ** 2,
        ],
        0.021,
      )
    const arms = joint(s * 0.176, -0.503, 0.445, (o, { w, t, h }) => {
      o.rotation.set(
        0.084 * cos(t * 3 + s) + 0.772 * w - 1.257 * h,
        0.214 * s * sin(4 * t),
        0.191 * s * sin(3 * t + s) - 0.561 * s * w + 0.36 * h * s,
      )
      o.position.z = 0.445 - 0.148 * w + 0.318 * h
    })
    for (let j = 0; j < 5; j++) {
      const k = j * 0.121
      const axis = (t) => [
        s * (0.061 * j + 0.156 * t + 0.373 * sin(3 * t + k) * t),
        -0.614 * t + 0.23 * sin(5 * t + j) * t + 0.189 * j * t,
        0.077 + 0.258 * t + 0.174 * cos(4 * t + k),
        0.053 * (1 - t) + 0.003,
      ]
      braid(arms, j % 2 ? coral : rose, axis, MOBILE ? 7 : 12, 4)
      if (j % 2 === 0)
        for (let i = 1; i <= 5; i++) {
          const [x, y, z] = axis(i / 6),
            r = 0.037 - i * 0.004
          p(arms, "gem", wax, x, y, z + r * 1.27, r, r, r, 0, 0, 0, 4)
        }
    }
  }
  oval(body, blue, 0.008, -0.181, 0.045, 0.655, 0.539, 0.632)
}

// Three frilled whorls form a radial lens as the anemone inhales. Notes
// of orange and blue break the silhouette at each tapered tip.
export function anemone({ body, joint, height }) {
  carve(
    body,
    tide,
    [
      [-height, 0.381, 0.337],
      [-0.947, 0.333, 0.278],
      [-0.846, 0.226, 0.243],
      [-0.608, 0.164, 0.156],
      [-0.363, 0.187, 0.213],
      [-0.198, 0.399, 0.296],
      [0.11, 0.435, 0.442],
      [0.47, 0.218, 0.16],
    ],
    6,
    0.237,
    41,
  )
  for (let i = 0; i < 11; i++) {
    const a = (tau * i) / 11
    const g = group(body)
    g.rotation.y = a
    coil(
      g,
      i % 2 ? blue : violet,
      [
        [0, -0.486, 0.088, 0.074],
        [0.068, -0.612, 0.289, 0.087],
        [0.148, -0.911, 0.344, 0.081],
        [0.031, -1.027, 0.583, 0.058],
        [-0.098, -1.066, 0.784, 0.003],
      ],
      6,
    )
    vane(g, i % 3 ? mint : moon, (t, u, h) => [0.096 * u, 0.254 * t - 0.77, 0.27 + 0.265 * t + 0.164 * h], 6)
  }
  for (let j = 0; j < 3; j++) {
    const bloom = joint(0, 0.171, 0.003 + j * 0.11, (o, { t, w, h }) => {
      o.rotation.z = t * (j === 1 ? -0.121 : 0.153) + j * 1.636 + (j === 1 ? -1 : 1) * w * 0.717
      const k = 1 + 0.066 * sin(4 * t + j) - w * (0.305 - j * 0.057) + 0.178 * h
      o.scale.set(k, k, 1 + 0.531 * w - 0.184 * h)
    })
    const n = [14, 11, 9][j]
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n
      const ray = group(bloom)
      ray.rotation.z = a
      const l = 0.823 - 0.185 * j + 0.073 * sin(19.21 * i)
      const shape = (u, t) => {
        const curl = 0.071 * sin(6 * t + 0.732 * i)
        const w = (0.114 + 0.044 * sin(7 * t + i)) * Math.max(0, sin(pi * t)) ** 0.379 + 0.01
        return [
          0.143 * t + (2 * u - 1) * w + 0.064 * sin(7 * t),
          0.179 + t * l + 0.024 * cos(2 * u * tau),
          0.053 + curl + (0.139 + 0.092 * j) * t + 0.121 * sin(pi * u) * sin(pi * t),
        ]
      }
      patch(
        ray,
        [violet, i % 3 ? tide : blue, j === 2 && i % 4 ? coral : rose][j],
        MOBILE ? 4 : 7,
        count(12),
        shape,
        6,
      )
      patch(
        ray,
        j === 1 ? glow : pink,
        1,
        count(12),
        (u, t) => {
          const [x, y, z] = shape(0.44 + u * 0.12, t)
          return [x, y, z + 0.007]
        },
        j === 1 && i % 3 === 0 ? 2 : 4,
      )
      const [x, y, z] = shape(0.5, 0.931)
      if (j === 0) p(ray, "gem", wax, x, y, z, 0.053, 0.12, 0.061, -0.214, 0, 0.12, 2)
    }
  }
  const opening = joint(0, 0.171, 0.579, (o, { t, w, h }) => {
    o.rotation.z = t * 0.374
    o.position.z = 0.579 + 0.134 * w - 0.222 * h
    o.scale.setScalar(1 + 0.169 * w - 0.297 * h)
  })
  oval(opening, dusk, 0, 0, -0.03, 0.492, 0.498, 0.433, 0, 6)
  for (let i = 0; i < 12; i++) {
    const g = group(opening)
    g.rotation.z = (tau * i) / 12
    vane(
      g,
      i % 2 ? moon : gold,
      (t, u, h) => [0.049 * u + 0.089 * t, 0.049 + 0.196 * t, 0.191 + 0.061 * h - 0.19 * t * t],
      4,
    )
  }
  flare(opening, 0, 0, 0.227, 0.146, 0xffd687)
}

// A bowhead calf. Its lower jaw carries fan-like baleen; the ridged
// throat inflates before the chin falls and sends out the shock wave.
export function whale({ body, joint }) {
  const back = [
    [-1.538, 0.088, 0.117, 0.054],
    [-1.294, 0.172, 0.176, 0.018],
    [-0.921, 0.342, 0.339, -0.033],
    [-0.664, 0.512, 0.508, 0.053],
    [-0.372, 0.629, 0.628, 0.056],
    [0, 0.701, 0.711, 0.089],
    [0.341, 0.752, 0.695, 0.118],
    [0.813, 0.709, 0.543, 0.116],
    [1.017, 0.541, 0.391, 0.11],
    [1.141, 0.311, 0.218, 0.068],
    [1.186, 0.019, 0.018, 0.023],
  ]
  keel(body, blue, back, 6, 33)
  const head = (u, v, d = 0) => {
    const a = (u - 0.5) * 3.671
    const t = v * (back.length - 1),
      j = Math.min(back.length - 2, Math.floor(t)),
      f = t - j
    const at = (k) => (1 - f) * back[j][k] + f * back[j + 1][k]
    return [(at(1) + d) * sin(a), at(3) + (at(2) + d) * cos(a), at(0)]
  }
  patch(body, 0x184376, count(26), 20, (u, v) => head(u, v, 0.011), 6)
  for (let i = 0; i < 67; i++) {
    const [x, y, z] = head((0.214 + i * 0.618) % 1, 0.248 + 0.645 * ((i * 0.123) % 1), 0.042)
    const r = 0.014 + 0.029 * (1 + cos(i * 3.4)) * 0.5
    p(body, "gem", i % 4 ? mint : moon, x, y, z, r, r * 1.467, r, 0, 0.189 * i, 0.23, i % 4 ? 6 : 2)
  }
  // Stars lie on a single great-circle track drawn over the brow.
  for (let s of sides) {
    const track = (t) => head(0.5 + s * (0.072 + 0.219 * t), 0.907 - 0.309 * t + 0.027 * sin(t * 9), 0.043)
    brush(body, gold, track, 0.024)
    for (let j = 0; j < 5; j++) {
      const [x, y, z] = track(j * 0.246)
      flare(body, x, y, z, j % 2 ? 0.038 : 0.073, j % 2 ? mint : wax)
    }
    eye(body, 0.599, 0.061, 0.874, s, 0.105)
    for (let j = 0; j < 3; j++)
      brush(
        body,
        j % 2 ? gold : mint,
        (t) => [
          s * (0.419 + 0.287 * t),
          0.147 + 0.047 * j + 0.161 * sin(pi * t),
          1.067 - 0.218 * t - 0.072 * j,
        ],
        0.021,
        1,
      )
    const fin = joint(s * 0.547, -0.183, -0.118, (o, { t, w, h }) => {
      o.rotation.z = s * (0.227 * sin(t * 2.73) + 0.845 * w - 1.052 * h)
      o.rotation.y = -s * (0.163 * sin(2 * t) + 0.331 * w - 0.689 * h)
    })
    const at = (u, t, d = 0) => {
      const k = Math.max(0, sin(pi * t))
      return [
        s * (0.997 * t + 0.087 * k),
        0.062 - 0.441 * t + 0.312 * t ** 3 + 0.186 * (2 * u - 1) * k + d,
        -0.127 - 0.563 * t + 0.324 * (2 * u - 1) * k - 0.129 * sin(u * pi) * k,
      ]
    }
    patch(fin, sea, count(12), count(20), at)
    for (let j = 0; j < 9; j++)
      patch(fin, j === 0 ? wax : j % 2 ? gold : mint, 1, 14, (u, t) => at(j * 0.109 + 0.031 * u, t, 0.014), 1)
    coil(
      fin,
      blue,
      [
        [0, 0, 0, 0.152],
        [s * 0.283, -0.109, -0.29, 0.116],
        [s * 0.606, -0.191, -0.48, 0.051],
        [s * 0.997, -0.077, -0.692, 0.003],
      ],
      6,
    )
  }
  const jaw = joint(0, -0.223, 0.007, (o, { t, w, h }) => {
    o.rotation.x = 0.026 * sin(4 * t) + 0.351 * w - 0.182 * h
    o.position.y = -0.223 + 0.076 * w - 0.374 * h
  })
  keel(
    jaw,
    wax,
    [
      [-0.736, 0.073, 0.089, 0.071],
      [-0.264, 0.576, 0.308, -0.139],
      [0.064, 0.653, 0.383, -0.174],
      [0.488, 0.727, 0.381, -0.197],
      [0.89, 0.661, 0.302, -0.147],
      [1.092, 0.465, 0.201, -0.114],
      [1.218, 0.223, 0.112, -0.041],
      [1.244, 0.018, 0.014, -0.027],
    ],
    4,
    32,
  )
  for (let i = -10; i <= 10; i++) {
    const f = i / 10,
      k = Math.sqrt(1 - 0.889 * f * f)
    coil(
      jaw,
      i % 2 ? gold : 0x7689a5,
      [
        [f * 0.399, -0.16 - 0.205 * k, -0.362, 0.008],
        [f * 0.623, -0.166 - 0.401 * k, 0.426, 0.019],
        [f * 0.541, -0.148 - 0.352 * k, 0.908, 0.011],
        [f * 0.236, -0.054 - 0.135 * k, 1.202, 0.004],
      ],
      1,
      4,
    )
    const z = 1.196 - 0.315 * f * f
    coil(
      jaw,
      i % 2 ? moon : wax,
      [
        [0.557 * f, -0.13, z - 0.048, 0.027],
        [0.582 * f, 0.027, z, 0.023],
        [0.573 * f, 0.161 - 0.043 * k, z - 0.057, 0.007],
      ],
      4,
      5,
    )
  }
  coil(
    jaw,
    ink,
    [
      [-0.702, 0.021, 0.521, 0.056],
      [-0.537, 0.036, 0.935, 0.069],
      [0, 0.033, 1.198, 0.074],
      [0.537, 0.036, 0.935, 0.069],
      [0.702, 0.021, 0.521, 0.056],
    ],
    4,
  )
  for (let s of sides) {
    for (let j = 0; j < 6; j++) {
      brush(
        body,
        j % 2 ? 0x48aebf : sea,
        (t) => {
          const x = 0.046 + t * (0.391 + 0.082 * sin(j * 0.49))
          return [s * x, 0.068 + 0.061 * j + 0.151 * t, 1.192 - 0.281 * x * x - 0.055 * t - 0.017 * j]
        },
        0.029,
        6,
      )
    }
  }
  const tail = joint(0, 0.029, -1.371, (o, { w, h, t }) => {
    o.rotation.x = 0.248 * sin(t * 3.46) + 0.561 * w - 0.453 * h
  })
  for (let s of sides) {
    vane(
      tail,
      sea,
      (t, u, h) => [
        s * (0.911 * t + 0.214 * h),
        0.169 * t + 0.117 * h,
        -0.291 * t - 0.659 * t * t + 0.334 * u,
      ],
      6,
      gold,
      17,
    )
    for (let j = 1; j <= 5; j++)
      coil(
        tail,
        moon,
        [
          [s * 0.034, 0, 0, 0.031],
          [s * 0.593, 0.143, -0.223 - j * 0.086, 0.011],
          [s * 0.897, 0.159, -0.789 - j * 0.031, 0.001],
        ],
        6,
        4,
      )
  }
  const music = joint(0, 0.674, 0.041, (o, { t, w, h }) => {
    o.rotation.y = t * 1.177
    o.scale.setScalar(0.741 + 0.142 * sin(t * 3) + 0.373 * w - 0.492 * h)
  })
  for (let i = 0; i < 8; i++) {
    const g = group(music)
    g.rotation.y = (tau * i) / 8
    const y = 0.528 + 0.139 * sin(i * 3.77)
    coil(
      g,
      i % 2 ? mint : moon,
      [
        [0, 0, 0, 0.046],
        [0, 0.313, 0.059, 0.029],
        [0.057, y, 0.224, 0.019],
        [0.084, y - 0.057, 0.303, 0.003],
      ],
      6,
    )
    flare(g, 0.082, y + 0.137, 0.213, 0.051, i % 2 ? glow : wax)
  }
}
