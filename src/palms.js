// Hand-space dimensions in millimetres. Snap and trigger keep their original
// targets. Only the left glove has the extra fire-casting poses.
import * as T from "three"
const V = (...a) => new T.Vector3(...a)
const { sin, cos, PI, abs, pow } = Math
const { lerp, smoothstep } = T.MathUtils
const night = 0x141c2d,
  leather = 0x1c2a40,
  ink = 0x0d1623,
  slate = 0x313e56,
  pearl = 0xbfcbd4,
  gold = 0xcf9954
// A parallel-transport frame along the axis of each finger. Surface and
// protective scales share this frame, including in the flexed pose.
function pattern() {
  const positions = [],
    dye = [],
    index = [],
    finish = []
  function patch(rows, cols, close, sample, paint, hardness) {
    const start = positions.length / 3,
      stride = close ? cols : cols + 1
    const c = new T.Color(paint)
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i < stride; i++) {
        const [v, occlusion = 1, shine = hardness, signal = 0] = sample(j / rows, i / cols, j, i)
        positions.push(v.x, v.y, v.z)
        dye.push(c.r * occlusion, c.g * occlusion, c.b * occlusion)
        finish.push(shine, signal)
        if (j === rows || i === cols) continue
        const a = start + stride * j + i,
          b = start + stride * j + ((i + 1) % stride)
        index.push(a, a + stride, b, b, a + stride, b + stride)
      }
    }
  }
  function cut(points, facing, tint, spec = 0, sides = MOBILE ? 12 : 20, bias = 1) {
    const curve = new T.CatmullRomCurve3(
      points.map((p) => V(...p)),
      false,
      "catmullrom",
      0.4,
    )
    const end = points.length - 1,
      frames = []
    let n = V(...facing).normalize()
    const steps = end * (MOBILE ? 3 : 5)
    for (let j = 0; j <= steps; j++) {
      const t = j / steps,
        axis = curve.getTangent(t)
      const across = V().crossVectors(n, axis).normalize()
      n = V().crossVectors(axis, across)
      frames.push([n, across])
    }
    function surface(t, a, h = 0) {
      const u = t * end,
        i = Math.min(end - 1, Math.floor(u)),
        j = Math.min(steps - 1, Math.floor(t * steps))
      const value = (k) => lerp(points[i][k] ?? points[i][3], points[i + 1][k] ?? points[i + 1][3], u - i)
      const radius = (axis) =>
        frames[j][axis]
          .clone()
          .lerp(frames[j + 1][axis], t * steps - j)
          .normalize()
      const rounded = (s) => Math.sign(s) * pow(abs(s), bias)
      return curve
        .getPoint(t)
        .addScaledVector(radius(0), rounded(cos(a)) * (value(3) + h))
        .addScaledVector(radius(1), rounded(sin(a)) * (value(4) + h))
    }
    patch(
      steps,
      sides,
      true,
      (t, s) => {
        const k = t * end,
          i = Math.min(end - 1, Math.floor(k))
        return [surface(t, 2 * PI * s), lerp(points[i][5] ?? 1, points[i + 1][5] ?? 1, k - i)]
      },
      tint,
      spec,
    )
    // Edges turn into the underlying hide. The cap tapers in both
    // directions, with a convex crown, a cut corner and a rolled chamfer.
    return function scale(
      lo,
      hi,
      azimuth,
      width,
      depth,
      material,
      hard = 0.6,
      taper = 0.25,
      skew = 0,
      signal = 0,
    ) {
      const rows = Math.max(5, Math.ceil((hi - lo) * steps)),
        cols = width > 0.68 ? (MOBILE ? 8 : 14) : 6
      patch(
        rows,
        cols,
        false,
        (t, s) => {
          const x = 2 * s - 1,
            corner = pow(abs(x), 3)
          const a = azimuth + width * x * (1 - taper * pow(abs(t * 2 - 1), 3))
          const k = lerp(lo, hi, 0.08 * corner + (1 - 0.16 * corner) * t) + skew * x
          const bevel = Math.min(1, t * rows, (1 - t) * rows, s * cols, (1 - s) * cols)
          const rise = lerp(-0.55, depth * (1 - 0.24 * x * x), bevel)
          return [surface(Math.min(1, Math.max(0, k)), a, rise), 0.6 + 0.4 * bevel, hard, signal]
        },
        material,
        hard,
      )
    }
  }
  return {
    cut,
    finish() {
      const g = new T.BufferGeometry()
      g.setAttribute("position", new T.Float32BufferAttribute(positions, 3))
      g.setAttribute("color", new T.Float32BufferAttribute(dye, 3))
      g.setAttribute("varnish", new T.Float32BufferAttribute(finish, 2))
      g.setIndex(index)
      g.computeVertexNormals()
      return g
    },
  }
}
// The three links have a longer proximal pad and narrow flexion creases.
// Each profile has the same stations in the released and pressed hands.
function digit(cut, points, size, facing, angle = 0, bright = false) {
  const widths = [11.15, 11.74, 10.15, 9.51, 10.32, 9.55, 8.73, 9.02, 8.62, 7.38, 5.42, 0.18]
  const depth = [1, 1.08, 1.06, 0.96, 1.1, 1, 0.93, 1.03, 0.98, 0.86, 0.79, 1]
  const shade = [0.45, 0.86, 1, 0.64, 0.94, 1, 0.62, 0.94, 1, 1, 0.94, 0.89]
  const s = cut(
    points.map((p, i) => [...p, widths[i] * size * depth[i], widths[i] * size, shade[i]]),
    facing,
    leather,
    0,
    undefined,
    0.89,
  )
  s(0.035, 0.316, angle, 0.982, 1.08, ink, 0.15, 0.18)
  s(0.048, 0.294, angle, 0.843, 2.24, bright ? pearl : slate, 0.45, 0.18)
  s(0.286, 0.338, angle, 0.694, 1.35, gold, 1, 0.12)
  s(0.355, 0.592, angle, 1.08, 0.86, ink, 0.12)
  s(0.368, 0.571, angle, 0.955, 2.02, bright ? pearl : slate, 0.44)
  s(0.658, 0.875, angle, 0.97, 1.18, ink, 0.18)
  s(0.637, 0.685, angle, 0.963, 1.37, slate, 0.16, 0.08)
  s(0.074, 0.89, angle + 1.51, 0.076, 0.57, slate, 0.14)
  s(0.075, 0.89, angle - 1.51, 0.076, 0.57, slate, 0.14)
  s(0.402, 0.537, angle - 0.68, 0.076, 2.02, gold, 0.92, 0.15)
  if (bright) {
    s(0.093, 0.244, angle, 0.268, 2.83, night, 0.35, 0.54)
    s(0.125, 0.223, angle, 0.152, 3.2, pearl, 0.34, 0.57, 0, 1)
  }
}
// Extend the same three phalanges through a cupped pose before spreading
// the fingers. Each station stays attached to its original leather and plates.
function extendFinger(finger, open) {
  const length = [84, 92, 84, 70][finger]
  const spread = [0.205, 0.053, -0.076, -0.22][finger]
  const base = [26, 7, -13, -31][finger]
  const curl = (1 - open) * [0.22, 0.64, 1.16, 1.51][finger]
  return [0, 0.15, 0.31, 0.43, 0.5, 0.62, 0.7, 0.78, 0.87, 0.93, 0.97, 1].map((t) => {
    const angle = curl * (0.28 + t) - 0.08
    const axis = length * t * Math.cos(angle)
    return [
      axis * Math.cos(spread) - (finger === 3 ? 5 : 0),
      base + axis * Math.sin(spread) * open,
      -3 + length * t * Math.sin(angle) + 9 * t ** 3,
    ]
  })
}
function left(cut, drop, open) {
  const facing = [0, 0, 1]
  // Wrist, heel, hollow of the palm and metacarpal arch.
  const palm = cut(
    [
      [-284 - open * 161, -26, 109 - open * 60, 46, 54],
      [-166, -13, 51, 35, 43],
      [-91, -4, 22, 26, 32],
      [-64, -3, 9, 23, 33],
      [-42, -3, 2, 22, 36],
      [-21, -3, 0, 20, 41],
      [-6, -2, -2, 19, 42],
      [5, -2, -2, 17, 41],
      [12, -1, 0, 12, 36],
      [15, 0, 1, 2, 28],
    ],
    facing,
    night,
    0,
    28,
    0.81,
  )
  palm(0.397, 0.742, 0.05, 1.04, 2.14, leather, 0.09, 0.36, 0.054)
  palm(0.417, 0.586, -0.8, 0.48, 2.66, slate, 0.28, 0.8)
  const cuff = cut(
    [
      [-150, -10, 46, 37, 45],
      [-123, -8, 34, 36, 41],
      [-107, -6, 27, 34, 39],
      [-81, -4, 16, 30, 37],
      [-74, -3, 14, 29, 36],
      [-70, -3, 13, 26, 33],
    ],
    facing,
    ink,
    0.12,
    26,
    0.87,
  )
  cuff(0.04, 0.624, 0.15, 1.73, 2.86, pearl, 0.48, 0.05, -0.04)
  cuff(0.65, 0.803, 0.12, 1.94, 1.42, gold, 1, 0.08)
  cuff(0.16, 0.524, 0.41, 0.18, 3.43, night, 0.18, 0.57)
  const up = [0, 0.78, 0.63]
  digit(
    cut,
    open
      ? extendFinger(0, open)
      : [
          [0, 26, -4],
          [13, 29, -6],
          [27, 31, -7],
          [39, 30, -7],
          [46, 29, -6],
          [55, 26, -4],
          [62, 22, 0],
          [67, 19, 3],
          [72, 15, 7],
          [76, 11, 10],
          [78, 8, 12],
          [79, 6, 13],
        ],
    1,
    up,
    0.02,
    true,
  )
  digit(
    cut,
    open
      ? extendFinger(1, open)
      : drop
        ? [
            [1, 7, -2],
            [13, 9, 2],
            [25, 9, 10],
            [30, 7, 17],
            [32, 4, 23],
            [26, 0, 32],
            [19, -3, 36],
            [12, -5, 37],
            [7, -6, 36],
            [2, -7, 33],
            [0, -8, 30],
            [-2, -8, 27],
          ]
        : [
            [2, 7, -1],
            [15, 7, 0],
            [28, 5, 3],
            [38, 2, 7],
            [43, 0, 12],
            [48, -3, 19],
            [50, -6, 25],
            [51, -8, 30],
            [50, -10, 36],
            [48, -11, 40],
            [46, -12, 43],
            [44, -12, 45],
          ],
    1.01,
    [0, 0.6, -1],
    0.25,
    true,
  )
  for (let k = 0; k < 2; k++) {
    const y = -13 - 18 * k
    digit(
      cut,
      open
        ? extendFinger(k + 2, open)
        : [
            [0, y, 0],
            [12, y, 2],
            [23, y, 6],
            [30, y, 10],
            [34, y, 16],
            [34, y, 23],
            [31, y, 28],
            [27, y, 32],
            [21, y, 34],
            [17, y, 33],
            [14, y, 31],
            [12, y, 29],
          ].map(([x, y, z], j) => [
            x * (1 - k * 0.16) - k * 5 - j * drop * 0.37,
            y - j * 0.31,
            z * (1 - k * 0.105),
          ]),
      0.94 - 0.11 * k,
      [0, 0, -1],
      0.17,
    )
  }
  const saddle = cut(
    open === 1
      ? [
          [-55, 0, 5, 8, 17],
          [-39, 8, 12, 16, 26],
          [-30, 19, 16, 18, 25],
          [-24, 30, 19, 15, 20],
          [-18, 41, 21, 13, 16],
          [-12, 52, 22, 12, 13],
          [-7, 60, 22, 10, 12],
          [-1, 68, 21, 12, 12],
          [6, 75, 19, 11, 11],
          [11, 79, 17, 9, 10],
          [15, 82, 16, 5, 7],
          [18, 83, 15, 0.3, 0.5],
        ]
      : drop || open
        ? [
            [-55, 0, 5, 8, 17],
            [-35, 5, 19, 16, 26],
            [-19, 12, 26, 19, 25],
            [-7, 22, 34, 15, 20],
            [3, 33, 42, 13, 16],
            [12, 43, 46, 12, 13],
            [19, 51, 46, 10, 12],
            [27, 58, 45, 12, 12],
            [36, 65, 42, 11, 11],
            [42, 69, 40, 9, 10],
            [46, 71, 38, 5, 7],
            [48, 72, 37, 0.3, 0.5],
          ]
        : [
            [-55, 0, 5, 8, 17],
            [-36, 1, 19, 16, 25],
            [-21, 1, 26, 20, 26],
            [-9, 1, 40, 16, 23],
            [3, 0, 49, 15, 18],
            [13, -1, 55, 13, 14],
            [21, -3, 58, 11, 13],
            [28, -4, 59, 12, 13],
            [35, -6, 57, 11.4, 12],
            [41, -7, 55, 10, 10],
            [45, -9, 53, 7, 8],
            [48, -10, 50, 0.3, 0.5],
          ],
    facing,
    leather,
    0,
    undefined,
    0.86,
  )
  saddle(0.048, 0.5, 0.07, 1.09, 1.1, night, 0.09, 0.29, -0.025)
  saddle(0.081, 0.405, 0.05, 0.94, 1.66, slate, 0.22, 0.32, -0.036)
  saddle(0.212, 0.541, 0.01, 0.818, 2.32, ink, 0.16, 0.45, 0.019)
  saddle(0.251, 0.524, 0.01, 0.74, 3.18, pearl, 0.42, 0.52, 0.014)
  saddle(0.292, 0.477, 0.03, 0.211, 3.7, ink, 0.15, 0.78, 0.001)
  saddle(0.313, 0.462, 0.03, 0.106, 4.09, gold, 1, 0.82, 0.001)
  saddle(0.586, 0.901, 0.04, 0.99, 1.01, ink, 0.16, 0.22)
  saddle(0.51, 0.571, 0.06, 0.91, 1.6, gold, 0.98, 0.13)
  saddle(0.605, 0.88, 0.04, 0.91, 1.96, pearl, 0.41, 0.24)
  saddle(0.658, 0.835, 0.014, 0.31, 2.53, night, 0.26, 0.54)
  saddle(0.689, 0.793, 0.01, 0.166, 3.02, pearl, 0.4, 0.71, 0, 1)
}
function right(cut, press) {
  const back = [-1, 0, 0]
  const sleeve = cut(
    [
      [26, -1, 30, 20, 29],
      [28, -7, 61, 24, 33],
      [37, -16, 83, 27, 35],
      [61, -44, 130, 36, 42],
      [104, -88, 216, 41, 51],
      [196, -148, 424, 48, 60],
    ],
    back,
    night,
    0,
    22,
    0.91,
  )
  sleeve(0.19, 0.382, 0.07, 1.6, 3.5, slate, 0.4, 0.14)
  sleeve(0.366, 0.421, 0.07, 1.67, 4.29, gold, 1, 0.01)
  sleeve(0.448, 0.754, 0.1, 1.21, 3, pearl, 0.53, 0.65)
  cut(
    [
      [30, -6, 73, 21, 28],
      [19, -5, 50, 25, 34],
      [13, -4, 39, 26, 37],
      [19, -4, 23, 21, 41],
      [30, -4, 9, 16, 44],
      [31, -3, -7, 16, 42],
      [29, -3, -17, 13, 38],
      [24, -3, -24, 5, 28],
    ],
    [1, 0, 0],
    night,
    0,
    20,
    0.86,
  )
  // Keep the pad inside the trigger guard. The distal joint travels the
  // same six millimetres as the trigger on the rearward stroke.
  digit(
    cut,
    [
      [30, 19, 2],
      [31, 20, -12],
      [30, 20, -25],
      [28, 20, -37],
      [26, 19, -48],
      [22, 18, -56],
      [15, 18, -61],
      [8, 17, -62],
      [2, 17, -61],
      [-4, 17, -60],
      [-9, 17, -59],
      [-13, 17, -58],
    ].map(([x, y, z], i) => [x, y, z + (press ? 6 : 0) * smoothstep(i, 2, 8)]),
    0.952,
    [1, 0, 0],
    0,
    true,
  )
  for (let i = 0; i < 3; i++) {
    const y = -3 - 20 * i,
      h = i * 1.1
    digit(
      cut,
      [
        [34, y, 2],
        [31, y, -13],
        [26, y, -21],
        [18, y, -26],
        [10, y, -28],
        [1, y, -29],
        [-9, y, -28],
        [-18, y, -25],
        [-24, y, -19],
        [-26, y, -11],
        [-26, y, -6],
        [-25, y, -2],
      ].map(([x, y, z], k) => [
        x + (k > 6 ? i * 0.54 : 0),
        y - k * 0.22,
        z + h + Math.max(0, k - 7) * i * 0.33,
      ]),
      1 - i * 0.052,
      [1, 0, 0],
      -0.13,
      i === 0,
    )
  }
  const thumb = cut(
    [
      [22, -14, 55, 14, 19],
      [13, -4, 48, 19, 23],
      [3, 5, 42, 20, 22],
      [-9, 10, 35, 16, 18],
      [-19, 12, 28, 15, 14],
      [-25, 14, 20, 12.6, 13.8],
      [-29, 14, 12, 11.7, 12.3],
      [-31, 15, 5, 12.4, 12.5],
      [-31, 16, -4, 11.4, 12.2],
      [-29, 17, -12, 9.6, 10.47],
      [-26, 18, -17, 6, 8],
      [-23, 18, -21, 0.3, 0.4],
    ],
    [-1, 0.13, 1],
    leather,
    0,
    20,
    0.92,
  )
  thumb(0.052, 0.48, 0, 0.95, 2, slate, 0.21, 0.4)
  thumb(0.196, 0.491, 0.01, 0.76, 2.87, pearl, 0.47, 0.35)
  thumb(0.238, 0.451, 0.03, 0.179, 3.48, ink, 0.14, 0.82)
  thumb(0.255, 0.433, 0.03, 0.095, 3.9, gold, 1, 0.86)
  thumb(0.516, 0.575, 0, 1.12, 1.55, gold, 1, 0.07)
  thumb(0.592, 0.896, -0.07, 0.93, 2.07, pearl, 0.55, 0.31)
  thumb(0.656, 0.829, -0.07, 0.224, 2.56, ink, 0.25, 0.71)
}
// Keep the elbow below and to the left when the extended palm faces
// away. The cuff and the fabric follow the same pivot below the wrist.
function pushSleeve(source) {
  const position = source.attributes.position.clone()
  const normal = source.attributes.normal.clone()
  const pivot = V(-57, -3, 7)
  const rotation = new T.Quaternion().setFromUnitVectors(V(-1, 0, 0), V(-1, -0.49, -0.97).normalize())
  const turn = new T.Quaternion()
  const v = V()
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i)
    if (v.x >= -46) continue
    turn.identity().slerp(rotation, smoothstep(-v.x, 46, 95))
    v.sub(pivot).applyQuaternion(turn).add(pivot)
    position.setXYZ(i, v.x, v.y, v.z)
    v.fromBufferAttribute(normal, i).applyQuaternion(turn)
    normal.setXYZ(i, v.x, v.y, v.z)
  }
  return { attributes: { position, normal } }
}
export function palm(scene, isLeft) {
  const shape = (pressed, open = 0) => {
    const drafting = pattern()
    ;(isLeft ? left : right)(drafting.cut, pressed, open)
    return drafting.finish()
  }
  const geo = shape(false),
    poses = [shape(true)]
  if (isLeft) {
    const extended = shape(false, 1)
    poses.push(shape(false, 0.46), extended, pushSleeve(extended))
  }
  const magic = new T.Vector4(),
    beacon = V()
  for (const attr of ["position", "normal"])
    geo.morphAttributes[attr] = poses.map((pose) => pose.attributes[attr])
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.59 })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.magic = { value: magic }
    shader.uniforms.beacon = { value: beacon }
    const vars = "varying vec2 sheen; varying vec3 localMM,placed;\n"
    shader.vertexShader =
      vars +
      "attribute vec2 varnish;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `
       #include <project_vertex>
       sheen=varnish;
       localMM=position;
       placed=(modelMatrix*vec4(transformed,1.)).xyz;
    `,
      )
    shader.fragmentShader =
      vars +
      "uniform vec4 magic; uniform vec3 beacon;\n" +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
      #include <color_fragment>
      float ceramic=smoothstep(.17,.41,sheen.x);
      float metal=smoothstep(.71,.96,sheen.x);
      vec2 stitch=vec2(localMM.x+.71*localMM.z,localMM.y-.46*localMM.z);
      float weave=sin(3.71*stitch.x)*sin(3.48*stitch.y);
      float fine=(1.-smoothstep(.55,2.28,length(fwidth(stitch))))*weave;
      float grain=sin(dot(localMM,vec3(1.4,2.7,1.7)))*sin(dot(localMM,vec3(-1.13,.81,.31)));
      diffuseColor.rgb*=1.+(fine*.31+.098*grain)*(1.-ceramic);
      diffuseColor.rgb*=1.-.17*ceramic*(1.-metal);
      float dots=step(.55,cos(3.*stitch.y+1.28*stitch.x));
      diffuseColor.rgb+=.037*dots*(1.-smoothstep(.24,1.41,length(fwidth(stitch))))*(1.-ceramic);
    `,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          "float roughnessFactor=.62-.32*ceramic-.056*metal+.038*grain;",
        )
        .replace("#include <metalnessmap_fragment>", "float metalnessFactor=.15*ceramic+.55*metal;")
        .replace(
          "#include <emissivemap_fragment>",
          `
      vec3 eye=normalize(vViewPosition), r=reflect(-eye,normal);
      float rim=1.-clamp(dot(eye,normal),0.,1.);
      float softbox=pow(max(0.,1.-abs(r.y+.24*r.x-.41)),10.);
      float glow=1.-smoothstep(.004,.138,distance(placed,beacon));
      diffuseColor.rgb*=1.-sheen.y*.975;
      totalEmissiveRadiance=diffuseColor.rgb*(.078+.14*rim+.31*metal+.2*ceramic*softbox)
        +vec3(.16,.21,.3)*rim*rim*.21
        +magic.rgb*magic.w*(sheen.y*2.37+glow*(.07+.55*rim*rim+.28*glow));
    `,
        )
  }
  const root = new T.Mesh(geo, material)
  root.frustumCulled = false
  scene.add(root)
  const color = new T.Color()
  return {
    root,
    beacon,
    bend(t, tint = 0, power = 0, open = 0, push = false) {
      const weights = root.morphTargetInfluences
      weights[0] = t
      if (!isLeft) return
      const spread = smoothstep(open, 0.46, 1)
      const cup = smoothstep(open, 0, 0.46)
      weights[0] *= 1 - cup
      weights[1] = cup - spread
      weights[2] = push ? 0 : spread
      weights[3] = push ? spread : 0
      color.set(tint)
      magic.set(color.r, color.g, color.b, power)
      root.updateMatrixWorld(true)
      beacon.set(76 - 89 * open, 11 - 11 * open, 10 + 26 * open).applyMatrix4(root.matrixWorld)
    },
  }
}
