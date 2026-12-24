// Character-local +Z points toward the toe. The boot shaft belongs to the
// shin, the creased instep to the foot. Their overlap lets the ankle roll.
import { Color, Mesh, BufferAttribute, DynamicDrawUsage, Vector3 } from "three"
import { grid, cast, p, carve, patch, coil, ease, clamp, sin, cos, tau, sides } from "./actorSculpt.js"

const fabric = 0x20212b,
  leather = 0x17161e,
  edge = 0x43404a
const sq = (x) => x * x
const bell = (x) => Math.exp(-x * x)
const power = (a, b) => Math.sign(a) * Math.abs(a) ** b

// Supply crease shading after the per-joint merge. Keep other pieces (e.g.
// holster and belt) untouched even if they have already been attached.
function finish(o, m) {
  let offset = 0
  const dye = []
  o.traverse(({ userData: { shape } }) => {
    if (!shape) return
    if (shape.userData.dye) dye.push([offset, shape.userData.dye])
    offset += shape.attributes.position.count
  })
  const colors = cast(o, m).geometry.attributes.color
  for (const [base, tint] of dye)
    for (let j = 0; j < tint.length; j += 3) colors.setXYZ(base + j / 3, tint[j], tint[j + 1], tint[j + 2])
}

// Seal the smooth normal at the back of each piece and bake soft occlusion
// into its recesses. No additional material, textures or passes.
function wrap(o, color, w, h, sample, material = 7) {
  const dye = []
  const g = grid(w, h, (u, t, i, j) => {
    const [x, y, z, lum = 1] = sample((u - 0.5) * tau, t, j)
    dye.push(lum)
    return [x, y, z]
  })
  const normal = g.attributes.normal
  for (let j = 0; j <= h; j++) {
    const a = j * (w + 1),
      b = a + w
    const x = normal.getX(a) + normal.getX(b),
      y = normal.getY(a) + normal.getY(b),
      z = normal.getZ(a) + normal.getZ(b)
    const n = Math.hypot(x, y, z) || 1
    for (const i of [a, b]) normal.setXYZ(i, x / n, y / n, z / n)
  }
  const c = new Color(color)
  const tints = new Float32Array(dye.length * 3)
  for (let i = 0; i < dye.length; i++) {
    tints[3 * i] = c.r * dye[i]
    tints[3 * i + 1] = c.g * dye[i]
    tints[3 * i + 2] = c.b * dye[i]
  }
  g.userData.dye = tints
  p(o, g, color, 0, 0, 0, 1, 1, 1, 0, 0, 0, material)
}

// Continuous cloth with two skinning zones. The two halves of the waistband
// meet at the fly and seat. Around the kneecap, the same fabric follows both
// bones so the folds remain continuous through a crouch or a lunge.
function drape(upper, lower, material, s) {
  const stage = upper.parent,
    chest = stage.children[0]
  const rows = MOBILE ? 31 : 55,
    cols = MOBILE ? 24 : 44
  const colors = [],
    pattern = [],
    cut = new Color(fabric)
  const g = grid(cols, rows, (u, v, i, j) => {
    const f = 1.016 - 1.132 * v
    const a = (u - 0.5) * tau
    const hip = ease(f, -0.116, 0.086)
    const hem = ease(f, 0.773, 0.986)
    const width = 0.127 + 0.005 * bell((f - 0.227) / 0.17) - 0.009 * bell((f - 0.584) / 0.098) - 0.062 * hem
    const x0 = s * 0.006 * bell((f - 0.23) / 0.23)
    const z0 = 0.007 * bell((f - 0.606) / 0.09) - 0.014 * bell((f - 0.768) / 0.13)
    const bias = s * a + 0.12 * sin(f * 6.47 + s * 0.14) + 0.24 * hem
    const crest = cos(5 * bias - 1.09 + f * 0.9)
    const fold =
      0.56 * crest + 0.31 * cos(8 * bias - 0.86 - f * 2.56) + 0.23 * cos(11 * bias + 0.37 - f * 1.8)
    const crease = bell((bias - 0.32) / 0.11) - 0.88 * bell((bias - 0.49) / 0.129)
    const b = f + 0.042 * sin(a * s + f * 8) + 0.027 * sin(a * 2 + f * 5)
    const tuck =
      (0.101 * sin(b * 67) + 0.054 * cos(b * 112)) * bell((f - 0.885) / 0.096) +
      0.076 * sin(42 * b + 1.8) * bell((f - 0.594) / 0.118)
    const panel = 0.122 * fold + 0.087 * crease
    const outer = s * sin(a),
      inner = clamp(-outer)
    const strap = s < 0 ? ease(outer, 0.54, 0.96) * bell((f - 0.236) / 0.193) : 0
    const r = 1 + panel * (1 - 0.85 * strap) + tuck
    const x = x0 + width * r * sin(a),
      y = -f,
      z = z0 + (width + 0.012) * r * cos(a)
    const seam = i === cols / 2 + 2 * s || i === cols / 2 + (cols / 4) * s
    const shade = 0.88 + 0.36 * fold + 0.22 * crease + 1.8 * tuck + 0.56 * ease(crest, 0.78, 0.985)
    const light = clamp(shade * (1 - 0.29 * inner) * (seam ? 1.55 : 1), 0.32, 2.6)
    colors.push(cut.r * light, cut.g * light, cut.b * light)
    // D-shaped top rings taper into a rounded crotch below the belt.
    const flat = clamp(outer)
    const extension = 0.008 * hip * sin(8 * a - 2 * f)
    const px = s * ((0.164 + 0.074 * hip + extension) * flat - 0.002 - 0.012 * inner)
    const py = -0.157 - f
    const pz =
      (0.122 + 0.031 * hip + extension - 0.011 * bell(flat / 0.15) * hip) * cos(a) * (1 + 0.24 * flat * flat)
    pattern.push([
      x,
      y,
      z,
      px,
      py,
      pz,
      ease(f, -0.046 + 0.145 * inner, 0.217 + 0.131 * inner),
      ease(f, 0.448, 0.783),
      1 - ease(f, -0.095, 0.11),
    ])
    return [x, y, z]
  })
  const pos = g.attributes.position
  pos.setUsage(DynamicDrawUsage)
  g.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3))
  for (let i = 0; i < pos.count; i++) g.attributes.uv.setXY(i, 17, 0.9)
  const mesh = new Mesh(g, material)
  mesh.castShadow = mesh.receiveShadow = true
  mesh.frustumCulled = false
  stage.add(mesh)
  const a = new Vector3(),
    b = new Vector3(),
    belt = new Vector3(),
    seat = new Vector3()
  return () => {
    for (let i = 0; i < pattern.length; i++) {
      const [x, y, z, px, py, pz, hip, knee, twist] = pattern[i]
      a.set(x, y, z).applyQuaternion(upper.quaternion).add(upper.position)
      if (knee) {
        b.set(x, y + 0.614, z)
          .applyQuaternion(lower.quaternion)
          .add(lower.position)
        a.lerp(b, knee)
      }
      if (hip < 1) {
        belt.set(px, py, pz).applyQuaternion(chest.quaternion).add(chest.position)
        seat.set(px, py + chest.position.y, pz + 0.012)
        a.lerp(seat.lerp(belt, twist), 1 - hip)
      }
      pos.setXYZ(i, a.x, a.y, a.z)
    }
    pos.needsUpdate = true
    g.computeVertexNormals()
  }
}

function eyelet(o, x, y, z, slope) {
  patch(
    o,
    0x9ba5b1,
    MOBILE ? 6 : 9,
    3,
    (u, v) => {
      const r = 0.0054 + 0.00157 * cos(v * tau)
      return [
        x + r * cos(u * tau),
        y + r * sin(u * tau),
        z + 0.00157 * sin(v * tau) - r * sin(u * tau) * slope,
      ]
    },
    1,
  )
}
function fastening(o, rows) {
  for (const [y, z, w, slope] of rows) for (const side of sides) eyelet(o, side * w, y, z, slope)
  for (let j = 1; j < rows.length; j++) {
    const [y0, z0, w0] = rows[j - 1],
      [y1, z1, w1] = rows[j]
    for (const side of sides) {
      const bow = side === 1 ? 0.012 : 0.007
      coil(
        o,
        side === 1 ? 0x47434e : 0x33303b,
        [
          [side * w0, y0, z0, 0.0023],
          [0, (y0 + y1) * 0.5, (z0 + z1) * 0.5 + bow, 0.0028],
          [-side * w1, y1, z1, 0.0022],
        ],
        5,
        MOBILE ? 3 : 5,
      )
    }
  }
}

export function trousers(upper, lower, m, s) {
  const animate = drape(upper, lower, m, s)
  // Soft gathered ankle disappears inside a narrow double-turned cuff.
  const shaft = [
    [-0.604, 0.056, 0.052],
    [-0.576, 0.069, 0.075],
    [-0.556, 0.067, 0.073],
    [-0.53, 0.071, 0.077],
    [-0.514, 0.065, 0.075],
    [-0.488, 0.068, 0.077],
    [-0.435, 0.074, 0.082],
    [-0.397, 0.078, 0.085],
    [-0.386, 0.077, 0.082],
  ]
  wrap(
    lower,
    leather,
    MOBILE ? 14 : 24,
    shaft.length - 1,
    (a, t, j) => {
      const [y, w, d] = shaft[j]
      const q = bell((y + 0.536) / 0.044) * (0.0033 * sin(130 * y + sin(a) * 2))
      return [(w + q) * sin(a), y, (d + q) * cos(a), 1.13 + q * 139 + 0.68 * sq(cos(a * 3 + 0.55))]
    },
    5,
  )
  carve(
    lower,
    0x27242d,
    [
      [-0.411, 0.079, 0.086],
      [-0.408, 0.08, 0.087],
      [-0.388, 0.081, 0.088],
      [-0.383, 0.079, 0.086],
      [-0.383, 0.068, 0.072],
    ],
    5,
    0,
    24,
  )
  carve(
    lower,
    0x54505b,
    [
      [-0.389, 0.0815, 0.0886],
      [-0.386, 0.0815, 0.0886],
    ],
    1,
    0,
    24,
  )
  for (const side of sides) {
    patch(
      lower,
      0x27232d,
      4,
      6,
      (u, v) => {
        const a = side * (0.204 + 0.45 * u),
          w = 0.07 + 0.009 * v
        return [w * sin(a), -0.559 + 0.166 * v, (w + 0.011) * cos(a) + 0.002]
      },
      5,
    )
    patch(lower, edge, 1, 4, (u, v) => [side * (0.016 + 0.003 * u), -0.558 + 0.168 * v, 0.082 + 0.008 * v], 5)
  }
  fastening(lower, [
    [-0.552, 0.079, 0.025, 0.1],
    [-0.514, 0.081, 0.026, 0.09],
    [-0.479, 0.084, 0.027, 0.073],
    [-0.443, 0.086, 0.028, 0.07],
    [-0.404, 0.088, 0.029, 0.06],
  ])
  if (upper.children.length) finish(upper, m)
  finish(lower, m)
  return animate
}

// Sectional boot last. A rounded toe curls clear of the floor, the waist
// narrows under the instep, and the block heel lands at the rig's -152 mm.
export function boots(foot, m, s) {
  const n = MOBILE ? 18 : 32
  function last(a, w, d, z) {
    if (!w) return [0, z]
    const t = cos(a)
    const width = 0.91 + 0.104 * t - 0.132 * bell((t + 0.29) / 0.257)
    return [w * power(sin(a), 0.767) * width - s * 0.011 * ease(t, 0.26, 1), z + d * power(t, 0.808)]
  }
  const sole = [
    [-0.152, 0, 0],
    [-0.152, 0.088, 0.178],
    [-0.149, 0.093, 0.184],
    [-0.141, 0.094, 0.184],
    [-0.134, 0.095, 0.186],
    [-0.13, 0.096, 0.187],
    [-0.125, 0.094, 0.185],
    [-0.122, 0.089, 0.181],
  ]
  wrap(
    foot,
    0x17171e,
    n,
    sole.length - 1,
    (a, t, j) => {
      const [y, w, d] = sole[j]
      const [x, z] = last(a, w, d, 0.069)
      const rise = 0.021 * ease(z, 0.19, 0.26) + 0.015 * bell((z - 0.039) / 0.034) * (1 - t)
      return [x, y + rise, z, [0.55, 0.58, 0.95, 1.43, 0.83, 3.42, 1.92, 0.86][j]]
    },
    5,
  )
  // Stacked heel and stitched welt shape the pinched arch.
  carve(
    foot,
    0x121118,
    [
      [-0.152, 0.058, 0.059, -0.042],
      [-0.15, 0.063, 0.063, -0.042],
      [-0.132, 0.065, 0.064, -0.042],
    ],
    5,
    0,
    18,
  )
  const lastRows = [
    [-0.128, 0.09, 0.18, 0.07],
    [-0.112, 0.091, 0.179, 0.07],
    [-0.094, 0.09, 0.178, 0.068],
    [-0.076, 0.086, 0.169, 0.061],
    [-0.065, 0.082, 0.144, 0.042],
    [-0.047, 0.079, 0.12, 0.023],
    [-0.018, 0.071, 0.097, 0.007],
    [0.009, 0.069, 0.078, 0.003],
    [0.031, 0.067, 0.071, 0.002],
    [0.05, 0.048, 0.052, 0],
  ]
  const at = (a, j) => {
    const [y, w, d, offset] = lastRows[j]
    const [x, z] = last(a, w, d, offset)
    const arch = bell((z - 0.034) / 0.052)
    const toe = ease(z, 0.128, 0.218)
    const bend = 0.015 * toe * (1 - ease(j, 0, 3))
    return [x, y + bend, z, 1.3 + 0.31 * cos(a * 4) - 0.51 * arch + 0.87 * toe + 0.61 * bell((j - 2) / 0.87)]
  }
  wrap(foot, leather, n, lastRows.length - 1, (a, t, j) => at(a, j), 5)
  // Cap seam across the toe and an inset tongue under crossed round laces.
  patch(
    foot,
    edge,
    1,
    8,
    (u, t) => {
      const side = t < 0.5 ? -1 : 1
      const row = 4 - Math.abs(t - 0.5) * 8
      const j = Math.min(4, Math.round(row))
      const [, , d, z] = lastRows[j]
      const a = side * Math.acos(power(clamp((0.193 - z) / d), 1 / 0.808))
      const q = at(a + side * (u - 0.5) * 0.033, j)
      q[1] += 0.0015
      q[0] += 0.0014 * sin(a)
      return q
    },
    5,
  )
  for (const side of sides) {
    patch(
      foot,
      0x302e38,
      3,
      5,
      (u, t) => {
        const j = 4 + Math.round(t * 5)
        const q = at(side * (0.153 + 0.37 * u), j)
        q[2] += 0.003
        return q
      },
      5,
    )
  }
  fastening(foot, [
    [-0.063, 0.177, 0.029, 1.47],
    [-0.045, 0.137, 0.027, 1.27],
    [-0.021, 0.105, 0.024, 0.91],
    [0.004, 0.082, 0.023, 0.49],
  ])
  finish(foot, m)
}
