// The tangent of the sword grip is +Y. Dimensions are millimetres, in
// the same frame as the steel. A quarter turn around a bent finger
// always faces away from the hilt, including on the distal phalanx.
import * as T from "three"
import { group, grid, piece, V, fuse, sin, cos, pi, tau } from "./workshop.js"

const ink = 0x1e2c4a,
  leather = 0x263957,
  lining = 0x10192c,
  tip = 0x19263d,
  ivory = 0xe8e6dc,
  pearl = 0xc4d1db,
  brass = 0xb49361
const clamp = (n) => Math.max(0, Math.min(1, n))
const ease = (n) => {
  const t = clamp(n)
  return t * t * (3 - 2 * t)
}
const size = (n) => (MOBILE ? Math.ceil(n * 0.64) : n)
const squircle = (v, p) => Math.sign(v) * Math.abs(v) ** p

// Transport the dorsal axis along an elliptical section. A broad,
// almost flat contact patch on the compressed side closes the grip;
// a narrow crease remains between neighbouring fingers.
function sweep(points, p = 0.87) {
  const length = points.length - 1
  const curve = new T.CatmullRomCurve3(
    points.map(([x, y, z]) => V(x, y, z)),
    false,
    "catmullrom",
    0.425,
  )
  const at = V(),
    tangent = V(),
    across = V(),
    dorsal = V()
  let last = -1
  function sample(q, k) {
    const j = Math.min(length - 1, Math.floor(q)),
      f = q - j
    const get = (i) => points[i][k] ?? points[i][3]
    const a = get(Math.max(0, j - 1)),
      b = get(j),
      c = get(j + 1),
      d = get(Math.min(length, j + 2))
    return b + (c - b) * ease(f) + 0.416 * f * (1 - f) * ((1 - f) * (c - a) - f * (d - b))
  }
  let w, h
  function point(u, q, offset = 0) {
    if (q !== last) {
      const f = clamp(q / length)
      curve.getPoint(f, at)
      curve.getTangent(f, tangent)
      dorsal.set(-tangent.z, 0, tangent.x).normalize()
      across.crossVectors(dorsal, tangent)
      w = sample(q, 3)
      h = sample(q, 4)
      last = q
    }
    const a = (w + offset) * squircle(cos(tau * u), p)
    const b = (h + offset) * squircle(sin(tau * u), p)
    return [at.x + across.x * a + dorsal.x * b, at.y + across.y * a, at.z + across.z * a + dorsal.z * b]
  }
  point.lengthInKnots = length
  return point
}

function patch(o, w, h, fn, tint, finish = 0, closed = false) {
  const g = grid(w, h, fn)
  if (closed) {
    const n = g.attributes.normal,
      dir = V(),
      other = V()
    for (let j = 0; j <= h; j++) {
      const i = j * (w + 1)
      dir
        .fromBufferAttribute(n, i)
        .add(other.fromBufferAttribute(n, i + w))
        .normalize()
      n.setXYZ(i, dir.x, dir.y, dir.z)
      n.setXYZ(i + w, dir.x, dir.y, dir.z)
    }
  }
  piece(o, g, tint, 0, 0, 0, 1, 1, 1, 0, 0, 0, finish)
}

// The skin switches materials at actual creases. The finisher keeps
// these rings contiguous, so the handle cannot show through a joint.
function skin(o, fn, tint, finish = 0, from = 0, to = fn.lengthInKnots, pad = 0, n = 28) {
  patch(
    o,
    size(n),
    Math.max(3, Math.ceil((to - from) * (MOBILE ? 2.1 : 3.8))),
    (u, t) => fn(u, from + (to - from) * t, pad),
    tint,
    finish,
    true,
  )
}

// Raised guard following the underlying leather. The four sides return
// into the leather, with a tiny bevel cut into the enamel itself.
function guard(o, fn, q0, q1, axis, arc, depth, tint = ivory, cut = 0, lean = 0, plate = 2) {
  const at = (u, v, off = 0) => {
    const a = 2 * u - 1,
      t = v + (0.5 - v) * 0.151 * a ** 4
    const q = q0 + (q1 - q0) * (t + a * lean)
    const r = arc * (0.821 + 0.169 * sin(Math.PI * v)) * (1 + cut * (v - 0.529))
    const raised = depth * (1.081 - 0.293 * a ** 4 - 0.239 * (2 * v - 1) ** 6)
    return fn(axis + r * a, q, raised + off)
  }
  const s = size(15),
    h = size(Math.max(9, Math.ceil(5 * (q1 - q0))))
  patch(o, s, h, (u, v) => at(u, v), tint, plate)
  for (let i = 0; i <= 1; i++) {
    patch(
      o,
      s,
      2,
      (u, v) => at(u, i, -v * (depth + 0.69)),
      i === 1 && plate === 2 ? brass : plate === 2 ? pearl : tint,
      i === 1 && plate === 2 ? 3 : plate,
    )
    patch(o, 2, h, (u, v) => at(i, v, -u * (depth + 0.69)), plate === 2 ? pearl : tint, plate)
  }
  return at
}

// A single inset along the thumb and index repeats the cue from the
// free hand. Both strips conform to the curved guard below them.
function inset(o, at, w, h, shade, k, raise = 0.28, along = 0.5) {
  patch(
    o,
    size(7),
    size(19),
    (u, v) => {
      const t = 2 * v - 1
      return at(along + w * (2 * u - 1) * (1 - t ** 4) ** 0.273, 0.5 + h * t, raise)
    },
    shade,
    k,
  )
}

function fingers(o) {
  for (let i = 0; i < 4; i++) {
    // Each digit has a distinct length and resting angle. The finger
    // pads wrap onto the near face of the blade's oval binding.
    const y = [32.18, 10.36, -10.76, -30.43][i],
      k = [1, 1.031, 0.975, 0.86][i]
    const e = [1.3, -1.88, 1.11, 4.48][i]
    const curl = [-1.16, -0.36, 0.317, 1.61][i]
    const joints = [
      [33, 0, -10, 10.73, 11.8],
      [29, 0.02, -17, 11.46, 11.3],
      [21, 0.33, -22.73, 11.05, 10.9],
      [9, 0.21, -24.13, 10.74, 10.93],
      [-2, -0.32, -24.62, 10.32, 10.48],
      [-10, -0.83, -23.27, 11.01, 10.86],
      [-17, -1.56, -18.67, 10.49, 9.93],
      [-22.66, -2.19, -11.63, 10.48, 10.33],
      [-25.56, -2.61, -3.72, 10.06, 9.77],
      [-25.1, -2.96, 3.17, 10.41, 9.84],
      [-21.33 - 0.116 * e, -3.54, 9.82 - 0.13 * e, 10.26, 9.37],
      [-15.67 - 0.38 * e, -4.43, 15.85 - 0.279 * e, 10.14, 9.13],
      [-8.79 - e, -5.48, 19.13 - 0.511 * e, 9.32, 8.39],
      [-4.42 - e, -5.96, 20.17 - 0.652 * e, 8.41, 7.61],
      [-1.67 - e, -6.21, 20.67 - 0.761 * e, 5.81, 5.61],
      [-0.49 - e, -6.28, 20.91 - 0.778 * e, 0.12, 0.12],
    ]
    const fn = sweep(
      joints.map(([x, a, z, w, h], j) => [
        x + (1 - k) * (j < 3 ? -17 : 14),
        y + a + curl * ease(j / 9),
        z + (1 - k) * 4,
        w * k,
        h * k,
      ]),
      0.772,
    )
    skin(o, fn, leather, 0, 0, 3.83)
    skin(o, fn, lining, 1, 3.83, 5.32)
    skin(o, fn, ink, 0, 5.32, 8.14)
    skin(o, fn, lining, 1, 8.14, 9.23)
    skin(o, fn, tip, 4, 9.23)
    // Porcelain over the proximal phalanges; bare dark fingertips.
    const shell = guard(o, fn, 0.89, 3.78, 0.249, 0.171, 1.59, ivory, 0.179, 0.029)
    if (!i) {
      inset(o, shell, 0.142, 0.357, lining, 1)
      inset(o, shell, 0.047, 0.197, 0xb1f4fb, 5, 0.541)
    }
    guard(o, fn, 5.51, 8.08, 0.249, 0.16, 1.29, pearl, -0.247, 0.041)
    // The dark leather pads narrow as they meet the thumb.
    guard(o, fn, 9.51, 13.81, 0.249, 0.124, 0.801, leather, -0.29, 0.021, 0)
  }
}

function palm(o, arm) {
  const hand = sweep(
    [
      [30, 0, -24, 21, 2],
      [29, 0, -18, 41, 12],
      [30, 1, -10, 45, 15.6],
      [31, 0.6, 1, 46.11, 16.7],
      [29, -1, 15, 44.75, 17.82],
      [24, -3, 29, 41.9, 21.47],
      [18, -5, 42, 35.23, 24.87],
      [15, -6, 53, 33.7, 25],
      [15, -6, 66, 33.42, 25.06],
      [15, -6, 78, 33.24, 26.36],
      [15, -6, 89, 34.31, 27.9],
      [15, -6, 118, 37, 30.71],
      [15, -6, 158, 42.67, 35.73],
      [15, -6, 230, 51.93, 43.51],
      [15, -6, 306, 55.87, 46.14],
      [15, -6, 403, 57.43, 47],
      [15, -6, 640, 58, 47],
    ],
    0.842,
  )
  skin(arm, hand, ink, 0, 0, 8.841, 0, 44)
  skin(arm, hand, lining, 1, 8.841, 10.94, 0, 44)
  skin(arm, hand, ink, 0, 10.94, 16, 0, 44)
  // The metacarpal guard and thenar bolster are continuous broad forms.
  guard(arm, hand, 1.95, 6.887, 0.746, 0.189, 2.67, ivory, -0.301, -0.052)
  const pollex = sweep(
    [
      [19, -6, 36, 13.71, 14.11],
      [14, 8, 33.6, 21.81, 17.53],
      [7, 19, 31, 20.46, 17.96],
      [-2, 26, 27, 16.44, 14.86],
      [-14, 27.37, 26.83, 14.04, 13.51],
      [-24, 24.42, 23.19, 12.89, 12.46],
      [-32.11, 19.58, 18.04, 12.8, 11.87],
      [-38.59, 14.19, 10.78, 12.81, 11.69],
      [-41.83, 10.28, 3.09, 11.93, 10.73],
      [-42.12, 8.15, -3.37, 10.63, 9.49],
      [-41.76, 7.54, -6.73, 7.01, 6.97],
      [-41.42, 7.03, -8.23, 0.12, 0.14],
    ],
    0.847,
  )
  skin(o, pollex, ink, 0, 0, 4.793)
  skin(o, pollex, lining, 1, 4.793, 5.61)
  skin(o, pollex, leather, 0, 5.61, 7.93)
  skin(o, pollex, tip, 4, 7.93)
  const saddle = guard(o, pollex, 2.873, 4.718, 0.748, 0.138, 2.013, ivory, -0.221, -0.021)
  inset(o, saddle, 0.056, 0.299, brass, 3, 0.351)
  const thumb = guard(o, pollex, 5.612, 8.16, 0.751, 0.192, 1.56, ivory, -0.373, -0.057)
  inset(o, thumb, 0.134, 0.258, lining, 1, 0.33, 0.486)
  inset(o, thumb, 0.051, 0.121, 0xb1f4fb, 5, 0.636, 0.486)
  bracer(arm, hand)
}

// A continuous wrist. Both forearm indexing and the shader bend use
// the same curve as the palm, with no overlapping sleeve at the fold.
function bracer(o, hand) {
  const wrist = (u, q, b) => hand(u, q + 6, b)
  function lip(a, b, r, c, k) {
    for (const edge of [a, b]) {
      patch(o, size(40), 3, (u, t) => wrist(u, edge, -0.21 + (r + 0.21) * t), c, k, true)
    }
    patch(
      o,
      size(40),
      11,
      (u, v) => wrist(u, a + (b - a) * v, r * (0.726 + 0.31 * ease(Math.min(v, 1 - v) * 6.21))),
      c,
      k,
      true,
    )
  }
  lip(2.417, 4.231, 2.72, lining, 0)
  lip(2.51, 2.684, 3.18, brass, 3)
  lip(3.241, 4.112, 3.83, leather, 0)
  // One swept shell on each side of the forearm leaves clearance at
  // the palm and two open beds of dark cloth on the inner sleeve.
  const inner = guard(o, wrist, 4.289, 7.83, 0.215, 0.166, 3.22, ivory, -0.124, -0.058)
  inset(o, inner, 0.021, 0.394, brass, 3, 0.467, 0.332)
  const outer = guard(o, wrist, 4.283, 7.99, 0.814, 0.234, 4.06, ivory, 0.011, 0.083)
  inset(o, outer, 0.014, 0.422, brass, 3, 0.681, 0.614)
  guard(o, wrist, 4.461, 6.994, 0.491, 0.096, 2.021, leather, 0.211, 0.126, 0)
}

function textile(elbow) {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.51 })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.turn = { value: elbow }
    shader.vertexShader =
      "uniform vec4 turn; varying float finish; varying vec3 rest;\n" +
      shader.vertexShader
        .replace(
          "#include <beginnormal_vertex>",
          `
      #include <beginnormal_vertex>
      finish=mod(uv.x+.01,10.);
      rest=position;
      vec4 q=normalize(mix(vec4(0.,0.,0.,1.),turn,smoothstep(43.,84.,position.z)*step(9.,uv.x)));
      objectNormal+=2.*cross(q.xyz,cross(q.xyz,objectNormal)+q.w*objectNormal);`,
        )
        .replace(
          "#include <begin_vertex>",
          `
      #include <begin_vertex>
      vec3 lever=position-vec3(15.,-6.,54.);
      transformed+=2.*cross(q.xyz,cross(q.xyz,lever)+q.w*lever);`,
        )
    shader.fragmentShader =
      "varying float finish;varying vec3 rest;\n" +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
      #include <color_fragment>
      float enamel=1.-step(.4,abs(finish-2.));
      float gold=1.-step(.4,abs(finish-3.));
      float knit=1.-step(.4,abs(finish-1.));
      float leather=1.-enamel-gold-knit;
      vec2 p=vec2(rest.y+.42*rest.z,rest.x-.87*rest.z);
      float visible=1.-smoothstep(.27,1.47,length(fwidth(p)));
      float s=sin(dot(p,vec2(3.1,-3.3)))*sin(dot(p,vec2(2.9,3.1)));
      diffuseColor.rgb*=1.+visible*s*(.103*knit+.043*leather);
      `,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          "float roughnessFactor=.493*leather+.78*knit+.281*enamel+.407*gold;",
        )
        .replace("#include <metalnessmap_fragment>", "float metalnessFactor=.562*gold;")
        .replace(
          "#include <opaque_fragment>",
          `
      vec3 v=normalize(vViewPosition);
      vec3 r=reflect(-v,normal);
      float f=pow(clamp(1.-abs(dot(v,normal)),0.,1.),3.);
      float stripe=exp(-57.*pow(abs(r.y-.39*r.x-.57),2.));
      float sky=smoothstep(-.27,.7,r.y);
      vec3 reflection=mix(vec3(.18,.29,.43),vec3(.96,.98,1.),sky);
      outgoingLight*=1.-.437*enamel-.147*gold;
      outgoingLight+=diffuseColor.rgb*(.144-.069*enamel+.131*gold);
      outgoingLight+=reflection*((.066*enamel+.017*leather)*sky+(.24*enamel+.071*gold+.024*leather)*stripe+(.047+.113*enamel)*f);
      outgoingLight=mix(outgoingLight,vec3(.57,.926,1.03),step(4.5,finish));
      #include <opaque_fragment>
      `,
        )
  }
  return mat
}

export function grip(parent) {
  const glove = group(parent),
    sleeve = group(parent)
  fingers(glove)
  palm(glove, sleeve)
  const elbow = new T.Vector4(0, 0, 0, 1)
  const mat = textile(elbow)
  fuse(glove, mat, false)
  fuse(sleeve, mat, false, true)
  const pivot = V(),
    ray = V(),
    back = V(0, 0, 1),
    rotation = new T.Quaternion()
  return () => {
    pivot.set(15, -6, 54).applyMatrix4(parent.matrix)
    ray.set(0.44, -0.37, -0.09).sub(pivot).normalize()
    rotation.copy(parent.quaternion).invert()
    ray.applyQuaternion(rotation)
    rotation.setFromUnitVectors(back, ray)
    elbow.set(rotation.x, rotation.y, rotation.z, rotation.w)
  }
}
