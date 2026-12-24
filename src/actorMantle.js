// A short, cross-fastened riding jacket. The moving parts share the
// clock and the solved elbow and hip positions of the duellist.
import { Vector3, Quaternion, Mesh, DynamicDrawUsage, Color, BufferAttribute } from "three"
import { group, p, pi, tau, cos, sin, sides, carve, cast, patch, grid, ease, clamp } from "./actorSculpt.js"

const cloth = 0x242531,
  coal = 0x13141d,
  lapel = 0x30303c,
  welt = 0x40404d,
  silver = 0xadb4be
const detail = (n) => (MOBILE ? Math.ceil(n * 0.637) : n)
const V = () => new Vector3()
const bell = (t) => Math.exp(-t * t)
const torsos = new WeakMap()

// Cubic Hermite through non-uniformly spaced tailoring measurements.
function sample(rows, v, k) {
  let j = 1
  while (j < rows.length - 1 && rows[j][0] < v) j++
  const a = rows[Math.max(0, j - 2)],
    b = rows[j - 1],
    c = rows[j],
    d = rows[Math.min(rows.length - 1, j + 1)]
  const span = c[0] - b[0],
    t = clamp((v - b[0]) / span),
    q = 1 - t
  return (
    (1 + 2 * t) * q * q * b[k] +
    (1 + 2 * q) * t * t * c[k] +
    t * q * span * ((q * (c[k] - a[k])) / (c[0] - a[0]) - (t * (d[k] - b[k])) / (d[0] - b[0]))
  )
}
const cut = [
  [-0.052, 0.153, 0.111],
  [0.039, 0.157, 0.118],
  [0.127, 0.169, 0.129],
  [0.228, 0.193, 0.146],
  [0.319, 0.228, 0.149],
  [0.376, 0.246, 0.133],
  [0.413, 0.245, 0.11],
  [0.441, 0.187, 0.099],
  [0.469, 0.112, 0.082],
  [0.482, 0.068, 0.061],
]

function body(a, y, d = 0) {
  const line = sin(7 * a + 2 * y) + 0.408 * sin(13 * a - 6 * y)
  const waist = 0.0041 * bell((y - 0.055) / 0.141) * sin(61 * y + sin(a * 5) + a * 2)
  const breast = 0.0047 * bell((y - 0.31) / 0.081) * sin(a * 3 - 26 * y)
  const q = (0.004 * bell(y / 0.173) + 0.0016) * line + waist + breast + d
  const w = sample(cut, y, 1),
    h = sample(cut, y, 2)
  return [(w + q) * sin(a), y, (h + q) * cos(a) * (1 + 0.196 * sin(a) ** 2)]
}

function standingCollar(chest) {
  const wall = (u, v, pad = 0) => {
    const a = (u * 2 - 1) * (pi - 0.014 - 0.147 * v)
    const r = 0.089 + 0.009 * v * v + 0.014 * (1 - v) ** 3 + pad
    return [r * sin(a), 0.426 + 0.121 * v + 0.009 * cos(a) * v, 0.914 * r * -cos(a) - 0.013]
  }
  patch(chest, lapel, detail(62), 13, (u, v) => wall(u, v), 7)
  patch(chest, coal, detail(46), 7, (u, v) => wall(u, v, -0.006), 7)
  patch(chest, silver, detail(62), 2, (u, v) => wall(u, 0.974 + 0.026 * v, 0.001), 1)
  patch(chest, welt, detail(62), 2, (u, v) => wall(u, 1, -0.006 * v), 7)
  for (let i of [0, 1]) {
    patch(chest, silver, 2, 14, (u, v) => wall(i + 0.005 * u * (1 - 2 * i), v, 0.0016), 1)
    patch(chest, welt, 2, 14, (u, v) => wall(i, v, -0.006 * u), 7)
  }
  // The throat picks up only a little peach bounce inside the collar.
  carve(
    chest,
    0x8d6663,
    [
      [0.437, 0.081, 0.072],
      [0.527, 0.064, 0.064, -0.006],
      [0.552, 0.065, 0.066, -0.007],
    ],
    0,
    0,
    32,
  )
  carve(
    chest,
    0xc8937f,
    [
      [0.551, 0.065, 0.066, -0.007],
      [0.589, 0.064, 0.063, -0.006],
      [0.652, 0.062, 0.064, -0.012],
    ],
    0,
    0,
    32,
  )
}

function jacket(chest) {
  patch(chest, cloth, detail(96), detail(63), (u, t) => body(tau * (u - 0.5), -0.044 + 0.526 * t), 7)
  // The peak at the left breast is one fold shared by the two pieces.
  // Fine piping follows that fold over the curved chest.
  const lap = (u, t, pad = 0) => {
    const corner = t < 0.493
    const q = corner ? t / 0.493 : (t - 0.493) / 0.507
    const a = corner ? -0.376 - 0.353 * q * q : -0.729 + 1.547 * q
    const y = corner ? 0.019 + 0.271 * q : 0.29 + 0.173 * q + 0.017 * sin(pi * q)
    const b = corner ? 1.546 : 1.546 - 0.614 * q
    const h = corner ? 0.049 + 0.218 * q : 0.267 + 0.184 * q
    const z = 0.011 + 0.004 * sin(pi * u) + 0.005 * sin(t * pi * 2 + u * 5) * sin(pi * u)
    return body(a + (b - a) * u, y + (h - y) * u, z + pad)
  }
  patch(chest, lapel, detail(38), detail(52), (u, v) => lap(u, v), 7)
  patch(chest, silver, 2, detail(72), (u, v) => lap(u * 0.016, v, 0.0024), 1)
  patch(chest, welt, 1, detail(72), (u, v) => lap(0, v, -0.015 * u), 7)
  patch(chest, silver, detail(27), 2, (u, v) => lap(u, 0.009 * v, 0.002), 1)
  // A diagonal return drops under the overlap. It casts a fine shadow
  // across the front without additional trim across the waist.
  const cross = (u, v, pad = 0) => {
    const a = -1.213 + 2.612 * u + 0.024 * v
    const y = 0.056 + 0.309 * u + 0.024 * sin(u * pi) + 0.008 * v
    return body(a, y, pad + 0.015 + 0.005 * v)
  }
  patch(chest, 0x191b23, detail(48), 4, (u, v) => cross(u, v), 7)
  patch(chest, welt, detail(48), 2, (u, v) => cross(u, 1, -v * 0.021), 7)
  for (const s of sides) {
    // Set-in sleeves, shoulder seam and a dart on each back panel.
    const yoke = (u, v, d = 0) => body(s * (0.655 + 0.786 * u), 0.291 + 0.073 * u + 0.004 * v, d)
    patch(chest, coal, 27, 2, (u, v) => yoke(u, v, 0.019), 7)
    patch(
      chest,
      welt,
      22,
      2,
      (u, v) => body(s * (pi - 0.831 - 0.161 * u + 0.018 * v), 0.017 + 0.364 * u, 0.0018),
      7,
    )
    patch(chest, coal, 16, 2, (u, v) => body(s * (pi - 0.011 * v), 0.033 + 0.41 * u, 0.002), 7)
    patch(
      chest,
      welt,
      28,
      2,
      (u, v) => body(s * (0.879 - 0.125 * sin(pi * u) + 0.014 * v), 0.032 + 0.269 * u, 0.002),
      7,
    )
  }
}

function clasp(chest) {
  const belt = (u, t, offset = 0) => {
    const a = u * tau,
      r = 0.171 + 0.002 * sin(t * pi) + offset
    return [r * sin(a), -0.058 + 0.05 * t, 0.75 * r * cos(a)]
  }
  patch(chest, 0x101018, 64, 8, (u, v) => belt(u, v), 7)
  for (const s of sides) {
    patch(chest, welt, 54, 3, (u, v) => belt(u, 0.5 + s * (0.469 + v * 0.031), 0.0011), 7)
    patch(chest, 0x191a24, 7, 4, (u, v) => belt(s * (0.103 + 0.017 * u), v * 1.08 - 0.04, 0.0032), 7)
  }
  const buckle = group(chest, 0, -0.034, 0.132)
  p(buckle, "cube", coal, 0, 0, 0, 0.107, 0.047, 0.011, 0, 0, 0, 7)
  for (let s of sides) {
    p(buckle, "cube", silver, 0, 0.022 * s, 0.006, 0.059, 0.005, 0.007, 0, 0, 0, 1)
    p(buckle, "cube", silver, 0.029 * s, 0, 0.006, 0.005, 0.045, 0.007, 0, 0, 0, 1)
  }
  p(buckle, "cube", silver, -0.022, 0, 0.011, 0.024, 0.004, 0.004, 0, 0, 0, 1)
}
export function uniform(parent, m) {
  const chest = group(parent)
  torsos.set(parent, chest)
  jacket(chest)
  standingCollar(chest)
  clasp(chest)
  cast(chest, m)
  return chest
}

// Match the material attributes of the static joint geometry. Dynamic
// tailoring reuses the same grid each frame, including the silver seam.
function fabric(parent, m, w, h, shade) {
  const g = grid(w, h, () => [0, 0, 0])
  const c = new Color(),
    position = g.attributes.position,
    uv = g.attributes.uv
  position.setUsage(DynamicDrawUsage)
  const tint = new Float32Array(3 * position.count)
  for (let j = 0; j <= h; j++) {
    for (let i = 0; i <= w; i++) {
      const k = j * (w + 1) + i
      const [dye, shadeLevel, material = 17] = shade(i / w, j / h, i, j)
      c.set(dye)
        .multiplyScalar(shadeLevel)
        .toArray(tint, 3 * k)
      uv.setXY(k, material, 0.91)
    }
  }
  g.setAttribute("color", new BufferAttribute(tint, 3))
  const mesh = new Mesh(g, m)
  mesh.frustumCulled = false
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  return {
    g,
    position,
    normal: g.attributes.normal,
    finish() {
      position.needsUpdate = true
      g.computeVertexNormals()
    },
  }
}

// A single continuous sleeve. Uneven spacing keeps a sharp cuff and
// one silver piping line without adding another draw per arm.
export function sleeve(parent, m, s) {
  const w = detail(37) + 4,
    h = detail(45) + 8
  const rows = Array.from({ length: h + 1 }, (_, j) =>
    j < h - 8
      ? (0.821 * j) / (h - 8)
      : [0.821, 0.833, 0.842, 0.846, 0.851, 0.967, 0.974, 0.979, 0.986][j - h + 8],
  )
  const angles = Array.from({ length: w + 1 }, (_, i) =>
    i < 3 ? [-0.059, -0.022, 0.022][i] : 0.059 + ((i - 3) * (tau - 0.118)) / (w - 3),
  )
  const ct = angles.map(cos),
    st = angles.map(sin)
  const { position, finish } = fabric(parent, m, w, h, (u, v, i, j) => {
    const t = rows[j]
    if (((i === 1 || i === 2) && t > 0.101 && t < 0.833) || j === h - 5 || j === h - 1)
      return [silver, 0.786, 11]
    if (t > 0.828) return [t < 0.841 ? coal : lapel, 0.842]
    const fold = 0.075 * sin(angles[i] * 6 + 7 * t) + 0.064 * cos(angles[i] * 3 - 14 * t)
    return [t < 0.113 ? lapel : cloth, 1.131 + fold - 0.341 * bell((t - 0.511) / 0.058)]
  })
  const arm = V(),
    forearm = V(),
    axis = V(),
    across = V(),
    side = V(),
    base = V()
  const down = V().set(0, -1, 0),
    rotation = new Quaternion()
  return (start, elbow, wrist, t) => {
    arm.subVectors(elbow, start)
    forearm.subVectors(wrist, elbow)
    for (let j = 0; j <= h; j++) {
      const v = rows[j],
        f = (v - 0.073) / 0.953
      const joint = ease(f, 0.36, 0.64),
        u = clamp(f, 0.36, 0.64)
      const a1 = f < 0.36 ? 2 * f : f > 0.64 ? 1 : 1 - (0.64 - u) ** 2 / 0.28
      const a2 = f < 0.36 ? 0 : f > 0.64 ? 2 * f - 1 : (u - 0.36) ** 2 / 0.28
      base.copy(start).addScaledVector(arm, a1).addScaledVector(forearm, a2)
      // Round the armhead into the sloped shoulder rather than leaving
      // a hard ridge at the sleeve cap when the hand rises overhead.
      const opening = 1 - ease(v, 0, 0.317)
      base.x -= s * 0.021 * opening
      base.y += 0.012 * (1 + axis.y) * opening
      base.z -= 0.014 * opening
      axis.copy(arm).lerp(forearm, joint).normalize()
      if (!j) {
        rotation.setFromUnitVectors(down, axis)
        across.set(0.716 * s, 0, 0.698).applyQuaternion(rotation)
      }
      side.crossVectors(axis, across).normalize()
      across.crossVectors(side, axis).normalize()
      const cap = Math.sqrt(ease(v, 0, 0.104))
      const r =
        0.003 +
        cap *
          (0.086 -
            0.026 * ease(v, 0.171, 0.452) +
            0.006 * bell((v - 0.66) / 0.11) -
            0.014 * ease(v, 0.66, 0.831))
      const tension = 0.011 * bell((v - 0.548) / 0.131) + 0.006 * bell((v - 0.798) / 0.041)
      for (let i = 0; i <= w; i++) {
        const k = st[i],
          l = ct[i],
          a = angles[i]
        const fold = 0.0041 * sin(5 * a + 4 * v) + 0.0027 * sin(8 * a - 5 * v)
        const tuck = 0.49 * sin(66 * v + 2.91 * l + 0.17 * sin(t * 3)) + 0.338 * sin(37 * v + 5 * k)
        const radius =
          v > 0.836
            ? 0.0551 + 0.004 * (v - 0.837) - 0.007 * ease(v, 0.978, 0.986)
            : r + cap * (fold + tension * tuck)
        position.setXYZ(
          j * (w + 1) + i,
          base.x + radius * (l * across.x + k * side.x),
          base.y + radius * (l * across.y + k * side.y) - 0.004 * joint,
          base.z + radius * (l * across.z + k * side.z),
        )
      }
    }
    finish()
  }
}

// The centreline is integrated from tangent angles. Interpolating
// positions would shrink the fabric to a knot between hang and flight.
// Each section below is length fraction, bend, half-width, axial twist.
const rest = [
  [0, 0.438, 0.147, 0.017],
  [0.15, 0.251, 0.164, 0.236],
  [0.33, 0.373, 0.197, 0.61],
  [0.484, 0.712, 0.222, 0.718],
  [0.594, 0.241, 0.207, -0.221],
  [0.788, -0.358, 0.131, -1.64],
  [0.933, 0.131, 0.071, -0.989],
  [1, -0.459, 0.003, -0.127],
]
const raised = [
  [0, 0.659, 0.151, 0.02],
  [0.168, 1.113, 0.196, -0.257],
  [0.289, 1.778, 0.211, -1.19],
  [0.43, 2.451, 0.178, -1.203],
  [0.594, 2.883, 0.175, -0.556],
  [0.754, 3.091, 0.159, 0.699],
  [0.874, 3.513, 0.133, 0.896],
  [0.951, 3.846, 0.093, -0.149],
  [1, 4.233, 0.005, -0.816],
]
export function lowerRobe(parent, m) {
  const w = detail(20),
    h = detail(62)
  const chest = torsos.get(parent)
  const front = fabric(parent, m, w, h, (u, v, i) => {
    const a = 1.154 + 0.21 * cos(4 * pi * u + 3 * v)
    // Material 19 uses a single two-sided sheet. Front and lining thus
    // share every fold, even at sub-pixel depth differences.
    return i === w ? [silver, 0.298, 19] : [lapel, a, 19]
  })
  const local = V(),
    anchor = V()
  const rows = Array.from({ length: h + 1 }, (_, j) => {
    const v = j / h
    return [1, 2, 3].map((k) => [sample(rest, v, k), sample(raised, v, k)])
  })
  let strength = 0,
    last = 0
  return (t, bodyY, moving, twist, lunge, guard, legs, snap = 0) => {
    const target = clamp(0.022 + 0.31 * moving + 0.667 * lunge + 0.151 * guard + snap)
    const dt = t - last
    strength += (target - strength) * (dt < 0 || dt > 0.23 ? 1 : 1 - Math.exp(-dt * 11))
    last = t
    const knee = legs[1].knee
    let x = 0.159,
      y = bodyY - 0.041,
      z = -0.043
    const ds = (1.247 + 0.419 * strength) / h
    for (let j = 0; j <= h; j++) {
      const v = j / h,
        step = ease(v, 0, 0.203)
      const row = rows[j]
      const bend = row[0][0] * (1 - strength) + row[0][1] * strength + 0.193 * v * sin(4.6 * t - 7 * v)
      const span = row[1][0] * (1 - strength) + row[1][1] * strength
      const roll = row[2][0] * (1 - strength) + row[2][1] * strength + 0.298 * v * sin(4.4 * t - 7 * v)
      const dx = sin(bend),
        dy = -cos(bend),
        a = sin(roll),
        b = cos(roll)
      if (j) {
        x += ds * dx
        y += ds * dy
        z -= ds * (0.272 + 0.137 * moving + 0.126 * sin(8 * v + 3.4 * t))
      }
      const wind = 0.062 * v * sin(3.3 * t - 7.641 * v)
      const kick = (Math.max(0, knee.x - 0.214) + 0.079) * bell((v - 0.332) / 0.271)
      for (let i = 0; i <= w; i++) {
        const u = i === w ? 1 : (0.986 * i) / (w - 1),
          q = u * 2 - 1,
          theta = pi - 0.039 - 2.62 * u
        anchor
          .set(0.167 * sin(theta), -0.031, 0.126 * cos(theta))
          .applyQuaternion(chest.quaternion)
          .add(chest.position)
        const corrugation =
          span *
          (0.209 * sin(2 * pi * q + 4 * v) +
            0.047 * sin(4 * pi * q - 6 * v) +
            0.296 * q * q * sin(10 * v - t * 1.32))
        const lateral = span * q * a + corrugation * b
        local.set(
          x + dy * lateral + kick + wind,
          y - dx * lateral + 0.019 * v * sin(3 * t - 6 * v),
          z + span * q * b - corrugation * a - 0.057 * twist * step,
        )
        local.lerp(anchor, 1 - step)
        front.position.setXYZ(j * (w + 1) + i, local.x, local.y, local.z)
      }
    }
    front.finish()
  }
}
