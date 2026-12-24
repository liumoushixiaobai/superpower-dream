// Snap, recoil, shrine stage, ink wash and screen-space health overlays from the approved campaign.
import { fireWave } from "./fireWave.js"
import { shrineParticles } from "./powerParticles.js"
import { RECOIL, ANTICIPATION, COMMIT_AT, SHIFT_LENGTH, FADE, dI, Tk, AU, FLARE } from "./powers.js"
import {
  Scene,
  OrthographicCamera,
  Vector2,
  FramebufferTexture,
  Color,
  ShaderMaterial,
  Mesh,
  PlaneGeometry,
  MathUtils,
  Group,
  MeshStandardMaterial,
  MeshBasicMaterial,
  SphereGeometry,
  OctahedronGeometry,
  CatmullRomCurve3,
  Vector3,
  TubeGeometry,
  TorusGeometry,
  CylinderGeometry,
  InstancedMesh,
  Object3D,
  CircleGeometry,
  CanvasTexture,
  SRGBColorSpace,
  ConeGeometry,
  BoxGeometry,
  CapsuleGeometry,
  PerspectiveCamera,
  DirectionalLight,
  HemisphereLight,
  PointLight,
  WebGLRenderTarget,
  BufferGeometry,
  BufferAttribute,
  RingGeometry,
} from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"
const ms = [16768683, 8257527, 16768892, 13217791, 16741422, 8650700],
  Ls = `
varying vec2 vUv;
uniform sampler2D before;
uniform bool captured;
uniform float aspect;
uniform vec2 origin;
uniform float travel;
uniform float glow;
uniform vec3 tint;

void main() {
  vec2 d = (vUv - origin) * vec2(aspect,1.);
  float angle = atan(d.y,d.x);
  float radius = length(d);
  float farEdge = length(vec2(.73*aspect,.72));
  float wrinkle = sin(11.*angle+travel*8.)*.012 + sin(29.*angle-4.*travel)*.006;
  float edge = radius - travel*(farEdge+.17) + wrinkle;
  float crest = exp(-abs(edge)*42.);
  float mist = exp(-abs(edge)*7.);
  float strand = pow(max(0., cos(83.*angle+sin(angle*23.)*6.)), 18.);
  float trail = .57*crest + .31*mist + .21*strand*mist;
  float old = captured ? smoothstep(-.025,.025,edge) : 0.;
  vec2 refracted = vUv - d*vec2(1./aspect,1.)*mist*.056;
  vec3 scene = texture2D(before,refracted).rgb;
  vec3 light = mix(tint,vec3(1.),min(1.,crest*1.3));
  float sheen = glow * (.07 + trail);
  float alpha = old + (1.-old)*clamp(sheen,0.,1.);
  vec3 rgb = scene*old*(1.-sheen) + light*sheen;
  gl_FragColor = vec4(rgb/max(alpha,.001), alpha);
}
`
function placeEnemy(t, A, S, q, V) {
  t.position.copy(A.p)
  const k = A.ray?.facing ?? A.stag?.facing ?? Math.atan2(S.x - A.p.x, S.z - A.p.z)
  t.rotation.set(0, k, 0, "YXZ")
  const p = q.recoil(A)
  if (!p || V) return
  const U = (q.now - p.at) / RECOIL,
    I = p.force * (1 - U) ** 2,
    K = Math.sin(U * 24 + 0.8) * I
  ;(t.translateX(0.18 * K),
    t.translateZ(-0.24 * I),
    (t.position.y += 0.082 * I),
    (t.rotation.x = -0.27 * I),
    (t.rotation.z = -0.17 * K),
    A.health || ((t.position.y -= 1.7 * U * U), (t.rotation.x -= U * 0.95)))
}
function impactLayer(t) {
  const A = new Scene(),
    S = new OrthographicCamera(-1, 1, 1, -1, 0, 1),
    q = new Vector2()
  let V
  const k = {
      before: {
        value: new FramebufferTexture(1, 1),
      },
      captured: {
        value: !1,
      },
      aspect: {
        value: 1,
      },
      origin: { value: new Vector2() },
      travel: {
        value: 0,
      },
      tint: {
        value: new Color(),
      },
      glow: {
        value: 0,
      },
    },
    p = new ShaderMaterial({
      uniforms: k,
      depthTest: !1,
      depthWrite: !1,
      transparent: !0,
      vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy,0.,1.);
      }
    `,
      fragmentShader: Ls,
    })
  A.add(new Mesh(new PlaneGeometry(2, 2), p))
  function U(K, a, J) {
    let g = 1
    if (!J) {
      if (a.shift) {
        const Q = a.shiftAge,
          s = MathUtils.smoothstep(Q, ANTICIPATION, COMMIT_AT),
          B = MathUtils.smoothstep(Q, SHIFT_LENGTH, FADE)
        g += (0.047 - 0.084 * s) * (1 - B)
      }
      const l = a.impact
      if (l) {
        const Q = (a.now - l.at) / RECOIL,
          s = l.force * (1 - Q) ** 2,
          B = l.kind === "wound" || l.kind === "struck" ? -1 : 1
        ;(K.rotateX(0.018 * s * Math.cos(Q * 19) * B),
          K.rotateY(0.012 * s * Math.sin(Q * 28 + 0.7)),
          K.rotateZ(0.011 * s * Math.cos(Q * 17)),
          (g += 0.029 * s))
      }
    }
    K.zoom !== g && ((K.zoom = g), K.updateProjectionMatrix())
  }
  // Only a world shift needs a screen pass. Hits still drive camera recoil.
  function draw({ shift, shiftAge }, reduced) {
    if (!shift) {
      V = undefined
      return
    }
    t.getDrawingBufferSize(q)
    if (!reduced && shift.commit && V !== shift) {
      const texture = k.before.value
      if (texture.image.width !== q.x || texture.image.height !== q.y) {
        texture.dispose()
        k.before.value = new FramebufferTexture(q.x, q.y)
      }
      t.copyFramebufferToTexture(k.before.value)
      V = shift
    }
    k.origin.value.set(shift.rival ? 0.62 : 0.27, shift.rival ? 0.56 : 0.28)
    k.aspect.value = q.x / q.y
    k.captured.value = !reduced && shift === V && !shift.commit
    k.travel.value = MathUtils.smoothstep(shiftAge, ANTICIPATION, SHIFT_LENGTH + 0.09)
    k.tint.value.setHex(ms[shift.destination ?? 0]).convertLinearToSRGB()
    k.glow.value = (reduced ? 0.08 : 0.72) * (1 - MathUtils.smoothstep(shiftAge, SHIFT_LENGTH, FADE))
    t.render(A, S)
  }
  return {
    frameCamera: U,
    draw,
  }
}
const gI = Math.PI * 2
function us() {
  const t = new Group(),
    A = new MeshStandardMaterial({
      color: 16760410,
      roughness: 0.33,
      metalness: 0.38,
      emissive: 7944209,
    }),
    S = new MeshStandardMaterial({
      color: 16773060,
      roughness: 0.65,
      emissive: 6767155,
      flatShading: !0,
    }),
    q = new MeshStandardMaterial({
      color: 1582400,
      roughness: 0.45,
      emissive: 1051939,
    }),
    V = new MeshStandardMaterial({
      color: 11150146,
      roughness: 0.72,
      emissive: 4326932,
    }),
    k = new MeshBasicMaterial({
      color: 16768396,
      fog: !1,
    }),
    p = new MeshBasicMaterial({
      color: 6750177,
      fog: !1,
    }),
    U = new MeshBasicMaterial({
      color: 1510689,
    }),
    I = new Group()
  t.add(I)
  const K = new Map(),
    a = new Map()
  let J = K
  function g(E, M, C, c = 0) {
    M.rotateZ(c).translate(...C)
    const o = J.get(E) ?? []
    ;(o.push(M.index ? M.toNonIndexed() : M), J.set(E, o))
  }
  function l(E, M, C, c = 0) {
    g(E, new SphereGeometry(1, 20, 12).scale(...C), M, c)
  }
  function Q(E, M, C, c = 0) {
    g(E, new OctahedronGeometry(1).scale(...C), M, c)
  }
  function s(E, M, ...C) {
    const c = new CatmullRomCurve3(C.map((o) => new Vector3(...o)))
    g(E, new TubeGeometry(c, 24, M, 8, !1), [0, 0, 0])
  }
  function B(E, M, C, c) {
    g(E, new TorusGeometry(M, c, 8, 64).rotateX(Math.PI / 2), [0, C, 0])
  }
  for (let E = 0; E < 16; E++) {
    const M = (gI * E) / 16,
      C = new OctahedronGeometry(1).scale(0.53, 0.8, 0.24).rotateX(0.9).rotateY(M)
    g(E % 2 ? V : A, C, [1.63 * Math.sin(M), 1.03, 1.63 * Math.cos(M)])
  }
  ;(g(q, new CylinderGeometry(1.36, 1.93, 2.96, 32), [0, 2.72, 0]),
    B(k, 1.96, 1.16, 0.055),
    B(A, 1.87, 1.49, 0.11),
    B(p, 1.72, 2.28, 0.034),
    l(q, [0, 4, 0], [2.65, 1.7, 1.24]),
    l(V, [0, 5.03, 0], [1.72, 0.68, 1.19]),
    (J = a),
    l(q, [0, 6.5, -0.24], [1.33, 1.46, 1.13]),
    l(S, [0, 6.54, 0.32], [1.06, 1.26, 0.92]),
    Q(S, [0, 6.28, 0.91], [0.76, 0.95, 0.36]),
    Q(A, [0, 6.43, 1.268], [0.105, 0.275, 0.112]),
    s(V, 0.028, [-0.24, 5.99, 1.17], [0, 5.95, 1.2], [0.24, 5.99, 1.17]),
    Q(A, [0, 7.19, 1.22], [0.24, 0.46, 0.13]),
    Q(p, [0, 7.19, 1.36], [0.108, 0.255, 0.06]),
    l(q, [0, 7.87, -0.24], [0.71, 0.83, 0.67]),
    B(A, 1.29, 7.55, 0.095))
  for (let E = -4; E <= 4; E++) {
    const M = E * 0.335,
      C = 1.1 - 0.15 * Math.abs(E),
      c = 1.21 - 0.32 * M * M
    ;(Q(A, [M, 7.35 + C * 0.65, c], [0.29, C, 0.18], -M * 0.36),
      Q(E % 2 === 0 ? p : V, [M, 7.5 + C * 0.52, c + 0.185], [0.095, C * 0.45, 0.042], -M * 0.36))
  }
  for (const E of [-1, 1]) {
    ;((J = a),
      l(U, [E * 0.48, 6.61, 1.167], [0.41, 0.136, 0.056], E * 0.22),
      l(p, [E * 0.48, 6.61, 1.232], [0.306, 0.052, 0.028], E * 0.22),
      s(
        q,
        0.058,
        [0.13 * E, 6.83, 1.18],
        [E * 0.44, 6.92, 1.13],
        [E * 0.78, 6.91, 0.98],
        [E * 0.99, 7.04, 0.78],
      ),
      Q(V, [E * 0.65, 6.28, 1.061], [0.056, 0.21, 0.046], E * 0.28),
      s(A, 0.11, [E * 0.9, 7.49, 0.19], [E * 1.76, 7.77, 0.1], [E * 2.23, 8.32, 0.02]),
      Q(k, [E * 2.32, 8.48, 0], [0.095, 0.37, 0.095], -E * 0.32),
      l(A, [E * 1.12, 6.49, 0.32], [0.21, 0.32, 0.2]),
      g(k, new TorusGeometry(0.23, 0.04, 6, 26), [E * 1.21, 6.06, 0.39]))
    for (let M = 0; M < 5; M++) l(M % 2 ? p : A, [E * 1.21, 5.75 - M * 0.15, 0.48], [0.067, 0.09, 0.067])
    ;(Q(V, [E * 1.21, 4.75, 0.5], [0.12, 0.54, 0.08]),
      (J = K),
      s(V, 0.13, [E * 0.8, 5.01, 0.07], [E * 2.85, 6.29, -0.3], [E * 4.7, 5.42, 0], [E * 5.3, 6.53, 0.16]),
      s(k, 0.024, [E * 0.8, 5.19, 0.07], [E * 2.85, 6.47, -0.3], [E * 4.76, 5.59, 0], [E * 5.31, 6.65, 0.16]),
      s(
        A,
        0.075,
        [E * 1.34, 5.3, 0.88],
        [E * 1.16, 4.5, 1.18],
        [E * 0.53, 3.84, 1.34],
        [E * 0.31, 1.32, 1.96],
      ))
    for (let M = 0; M < 9; M++) {
      const C = M / 9
      l(
        M % 3 ? A : p,
        [E * (1.54 - 1.47 * C), 5.13 - 1.01 * Math.sin(C * 1.57), 1.28 + 0.1 * C],
        [0.115, 0.132, 0.115],
      )
    }
    l(q, [E * 2.42, 3.45, 0.32], [1.09, 1.92, 1.04], E * 0.35)
    for (let M = 0; M < 4; M++)
      Q(
        M % 2 ? V : A,
        [E * (2.2 + M * 0.28), 4.93 - M * 0.18, 0.61],
        [0.52, 1.12, 0.34],
        -E * (0.75 + M * 0.13),
      )
    s(V, 0.49, [E * 2.38, 3.51, 0.6], [E * 3.08, 2.64, 1.3], [E * 3.25, 3.16, 2.09])
    for (let M = 0; M < 3; M++)
      g(M === 1 ? p : A, new TorusGeometry(0.46, 0.065, 8, 36).rotateX(1.07), [
        E * 3.25,
        3.04 + M * 0.14,
        1.92 + M * 0.085,
      ])
    l(S, [E * 3.13, 3.71, 2.37], [0.53, 0.65, 0.26], -E * 0.25)
    for (let M = 0; M < 4; M++) {
      const C = 2.83 + M * 0.21,
        c = [4.86, 5.02, 4.88, 4.62][M]
      ;(s(
        S,
        0.093,
        [E * C, 3.99, 2.42],
        [E * (C + 0.035 * M), 4.31, 2.52],
        [E * (C - 0.18 + 0.08 * M), c, 2.66],
      ),
        l(A, [E * (C + 0.035 * M), 4.32, 2.52], [0.114, 0.075, 0.117]))
    }
    ;(s(S, 0.14, [E * 2.97, 3.57, 2.39], [E * 2.6, 3.7, 2.62], [E * 2.48, 4.03, 2.72]),
      Q(A, [E * 3.13, 3.83, 2.64], [0.28, 0.37, 0.054]),
      Q(p, [E * 3.13, 3.83, 2.71], [0.13, 0.19, 0.042]))
  }
  for (const [E, M] of [
    [t, K],
    [I, a],
  ])
    for (const [C, c] of M) E.add(new Mesh(mergeGeometries(c), C))
  const i = new Group()
  ;(i.position.set(0, 6.48, -1.58), t.add(i))
  for (const E of [1.82, 1.95, 2.71, 2.76, 3.15])
    i.add(new Mesh(new TorusGeometry(E, 0.024, 6, 112), E === 2.71 ? p : k))
  const Y = new InstancedMesh(new OctahedronGeometry(1), k, 64),
    x = new Object3D()
  for (let E = 0; E < Y.count; E++) {
    const M = (gI * E) / Y.count
    ;(x.position.set(3.13 * Math.sin(M), 3.13 * Math.cos(M), 0), (x.rotation.z = -M))
    const C = E % 4 === 0
    ;(x.scale.set(C ? 0.12 : 0.032, C ? 0.81 : 0.27, 0.045), x.updateMatrix(), Y.setMatrixAt(E, x.matrix))
  }
  return (
    i.add(Y),
    {
      figure: t,
      halo: i,
      head: I,
    }
  )
}
const KK = [
    [0, 0],
    [0, Math.PI / 2],
    [Math.PI / 2, 0],
    [-Math.PI / 2, 0],
    [0, -Math.PI / 2],
    [0, Math.PI],
  ],
  tV = 16730487,
  Pq = 5046210,
  Gt = 16768664
function bs() {
  const t = new Mesh(
      new RoundedBoxGeometry(1, 1, 1, 5, 0.12),
      new MeshStandardMaterial({
        color: 16772039,
        roughness: 0.34,
        metalness: 0.16,
      }),
    ),
    A = new MeshBasicMaterial({
      color: 1510694,
    }),
    S = new CircleGeometry(0.078, 24),
    q = new RoundedBoxGeometry(0.86, 0.86, 0.015, 3, 0.07)
  return (
    KK.forEach(([V, k], p) => {
      const U = new Group()
      U.rotation.set(-V, -k, 0)
      const I = new Mesh(q, A)
      ;((I.position.z = 0.5), U.add(I))
      const K = p + 1,
        a = new MeshBasicMaterial({
          color: dI(K) ? tV : Pq,
        })
      function J(g, l) {
        const Q = new Mesh(S, a)
        ;(Q.position.set(g * 0.252, l * 0.252, 0.51), K === 1 && Q.scale.setScalar(2), U.add(Q))
      }
      ;(K % 2 && J(0, 0),
        K >= 2 && (J(-1, -1), J(1, 1)),
        K >= 4 && (J(-1, 1), J(1, -1)),
        K === 6 && (J(-1, 0), J(1, 0)),
        t.add(U))
    }),
    t
  )
}
function ds() {
  const t = document.createElement("canvas")
  t.width = t.height = 2048
  const A = t.getContext("2d")
  ;(A.translate(1024, 1024),
    (A.fillStyle = "#15112b"),
    A.beginPath(),
    A.arc(0, 0, 1024, 0, Math.PI * 2),
    A.fill())
  const S = Math.PI / 3
  for (let k = 1; k <= 6; k++) {
    const p = k % 2 === 0,
      U = A.createRadialGradient(0, 0, 217, 0, 0, 985)
    ;(U.addColorStop(0, p ? "#50202f" : "#0c363f"),
      U.addColorStop(0.68, p ? "#2c1029" : "#0f1a32"),
      U.addColorStop(1, p ? "#932547" : "#176366"),
      (A.strokeStyle = p ? "#ff6a8e" : "#50dfc8"),
      (A.fillStyle = U),
      (A.lineWidth = 4),
      A.beginPath(),
      A.arc(0, 0, 953, -S * 0.48, S * 0.48),
      A.arc(0, 0, 261, S * 0.48, -S * 0.48, !0),
      A.closePath(),
      A.fill(),
      A.stroke(),
      (A.fillStyle = A.strokeStyle),
      A.save(),
      A.translate(633, 0),
      A.rotate(Math.PI / 2),
      (A.textAlign = "center"),
      (A.textBaseline = "middle"),
      (A.font = "120px serif"),
      A.beginPath(),
      A.moveTo(0, -62),
      A.lineTo(29, 10),
      A.lineTo(0, 62),
      A.lineTo(-29, 10),
      A.closePath(),
      A.fill())
    for (let I = 0; I < 2; I++)
      (A.rotate(Math.PI / 4), A.strokeRect(-100 - I * 10, -100 - I * 10, 200 + I * 20, 200 + I * 20))
    ;(A.restore(), A.rotate(S))
  }
  A.strokeStyle = "#ffcf75"
  for (const k of [59, 75, 139, 192, 214, 239, 325, 336, 893, 909, 978, 988, 1010])
    (A.beginPath(), A.arc(0, 0, k, 0, Math.PI * 2), A.stroke())
  for (let k = 0; k < 96; k++)
    ((A.fillStyle = "#ffd999"),
      A.fillRect(0, 346, 4, k % 4 ? 23 : 65),
      A.fillRect(0, 833, 4, 42),
      k % 12 === 0 && A.strokeRect(0, -186, 32, 92),
      A.rotate(Math.PI / 48))
  const q = new CanvasTexture(t)
  ;((q.colorSpace = SRGBColorSpace), (q.anisotropy = 8))
  const V = new Mesh(
    new PlaneGeometry(15.6, 15.6),
    new MeshBasicMaterial({
      map: q,
      transparent: !0,
      alphaTest: 0.5,
      fog: !1,
    }),
  )
  return ((V.rotation.x = -Math.PI / 2), (V.position.y = 0.023), V)
}
function Os() {
  const t = new Group(),
    A = [],
    S = new MeshStandardMaterial({
      color: 2234676,
      roughness: 0.24,
    }),
    q = new MeshBasicMaterial({
      color: 16368499,
    }),
    V = [tV, Pq].map(
      (I) =>
        new MeshBasicMaterial({
          color: I,
        }),
    ),
    k = new CylinderGeometry(0.24, 0.37, 5, 6),
    p = new CylinderGeometry(0.4, 0.4, 0.115, 6),
    U = new OctahedronGeometry(0.38)
  for (let I = 0; I < 12; I++) {
    const K = new Group(),
      a = ((I + 0.5) * Math.PI) / 6
    if (Math.cos(a) > 0.62) continue
    ;(K.position.set(7.9 * Math.sin(a), 0, 7.9 * Math.cos(a)), (K.rotation.y = a))
    const J = new Mesh(k, S)
    ;((J.position.y = 2.5), K.add(J))
    for (const l of [0.35, 4.45, 4.9]) {
      const Q = new Mesh(p, q)
      ;((Q.position.y = l), K.add(Q))
    }
    const g = new Mesh(U, V[I % 2])
    ;((g.position.y = 5.86), (g.scale.y = 1.92), A.push(g), K.add(g), t.add(K))
  }
  return {
    columns: t,
    lamps: A,
  }
}
function Ps() {
  const t = new Group(),
    A = new MeshStandardMaterial({
      color: 558466,
      emissive: 147521,
    }),
    S = new MeshBasicMaterial({
      color: Gt,
    }),
    q = new MeshBasicMaterial({
      color: Pq,
    }),
    V = new MeshStandardMaterial({
      color: 1185074,
    }),
    k = new Mesh(new CylinderGeometry(0.29, 0.49, 0.92, 10), A)
  k.position.y = 0.8
  const p = new Mesh(new CylinderGeometry(0.4, 0.42, 0.1, 10), S)
  p.position.y = 0.75
  const U = new Mesh(new SphereGeometry(0.39, 16, 12), V)
  U.position.y = 1.48
  const I = new Mesh(new ConeGeometry(0.72, 0.44, 16), S)
  I.position.y = 1.91
  const K = new Mesh(new TorusGeometry(0.35, 0.095, 6, 18), q)
  ;((K.rotation.x = Math.PI / 2), (K.position.y = 1.25))
  const a = new Mesh(new BoxGeometry(0.22, 0.065, 0.88), q)
  ;(a.position.set(0, 1.12, -0.69), (a.rotation.x = -0.33), t.add(k, p, U, I, K, a))
  const J = [-1, 1].map((g) => {
    const l = new Mesh(new SphereGeometry(0.052), q)
    l.position.set(0.13 * g, 1.49, 0.35)
    const Q = new Mesh(new CapsuleGeometry(0.13, 0.32), V)
    Q.position.set(g * 0.19, 0.32, 0)
    const s = new Mesh(new CapsuleGeometry(0.13, 0.44), A)
    return (
      s.position.set(g * 0.4, 1.04, 0),
      (s.rotation.z = g * 0.35),
      t.add(l, Q, s),
      {
        foot: Q,
        arm: s,
        side: g,
      }
    )
  })
  return {
    root: t,
    animate(g, l) {
      const Q = g.moving ? Math.sin(l * 13) : 0
      ;(t.position.copy(g.p),
        (t.position.y += 0.075 * Math.abs(Q)),
        (t.rotation.y = g.facing),
        (a.rotation.y = Math.sin(l * 9) * 0.23))
      for (const { foot: s, arm: B, side: i } of J)
        ((s.rotation.x = i * Q * 0.85), (B.rotation.x = -i * Q * 0.66))
    },
  }
}
function Xs() {
  const t = new Group(),
    A = new MeshBasicMaterial({
      color: Gt,
    }),
    S = new Mesh(new CylinderGeometry(0.042, 0.052, 2.6, 10), A)
  S.position.y = 1.3
  const q = new Mesh(new OctahedronGeometry(0.17), A)
  ;((q.position.y = 2.7), (q.scale.y = 1.7))
  const V = new PlaneGeometry(1.6, 0.95, 12, 6)
  V.translate(0.81, 2, 0)
  const k = new Mesh(
      V,
      new MeshBasicMaterial({
        color: 16760113,
        side: 2,
      }),
    ),
    p = new Mesh(
      new OctahedronGeometry(0.26),
      new MeshBasicMaterial({
        color: 9707572,
      }),
    )
  return (
    p.position.set(0.57, 2, 0.08),
    t.add(S, q, k, p),
    {
      root: t,
      flutter(U) {
        const I = V.attributes.position
        for (let K = 0; K < I.count; K++) {
          const a = I.getX(K)
          I.setZ(K, a * 0.16 * Math.sin(a * 4 - U * 6))
        }
        ;((I.needsUpdate = !0), (p.position.z = 0.085 + 0.08 * Math.sin(2.28 - U * 6)))
      },
    }
  )
}
function zs() {
  const t = new Group(),
    A = new MeshBasicMaterial({
      color: Gt,
      fog: !1,
    }),
    S = new MeshBasicMaterial({
      color: Gt,
      transparent: !0,
      opacity: 0.29,
      depthWrite: !1,
    }),
    q = new Mesh(new CircleGeometry(Tk, 64), S)
  ;((q.rotation.x = -Math.PI / 2), t.add(q))
  for (const V of [Tk, Tk - 0.15, 0.27]) {
    const k = new Mesh(new TorusGeometry(V, 0.05, 6, 64), A)
    ;((k.rotation.x = Math.PI / 2), t.add(k))
  }
  return {
    root: t,
    edge: A,
    glow: S,
  }
}
function contestStage() {
  const t = new Scene(),
    A = new PerspectiveCamera(),
    S = new Group(),
    q = new DirectionalLight(16768684, 1.8)
  ;(q.position.set(-6, 10, -5), t.add(S, q, new HemisphereLight(16771530, 3874889, 1.25)))
  const { figure: V, halo: k, head: p } = us(),
    U = ds(),
    { columns: I, lamps: K } = Os(),
    a = bs(),
    J = Xs(),
    g = Ps(),
    l = new Mesh(
      new TorusGeometry(0.74, 0.056, 6, 48),
      new MeshBasicMaterial({
        color: Pq,
        fog: !1,
      }),
    )
  l.rotation.x = Math.PI / 2
  const Q = new Mesh(new ConeGeometry(0.17, 0.34, 4), l.material)
  Q.rotation.z = Math.PI
  const s = [],
    B = new Mesh(
      new CylinderGeometry(7.72, 7.42, 0.65, 72),
      new MeshStandardMaterial({
        color: 3413803,
        metalness: 0.4,
      }),
    )
  B.position.y = -0.34
  const i = new Mesh(
    new TorusGeometry(6.15, 0.04, 6, 96),
    new MeshBasicMaterial({
      color: Gt,
    }),
  )
  ;((i.rotation.x = Math.PI / 2), (i.position.y = 0.06))
  const Y = new PointLight(16771260, 110, 22)
  Y.position.set(0, 7, -2)
  const reveal = [Pq, tV].map((c, i) => {
    const hand = new Group(),
      mat = new MeshStandardMaterial({ color: c, roughness: 0.42 })
    const palm = new Mesh(new SphereGeometry(0.69, 20, 12), mat)
    palm.scale.set(1, 0.95, 0.51)
    hand.add(palm)
    const digits = Array.from({ length: 5 }, (_, j) => {
      const finger = new Mesh(new CapsuleGeometry(0.156, j === 0 ? 0.33 : 0.75, 4, 9), mat)
      finger.position.set((j - 2) * 0.307, 0.59, 0.08)
      hand.add(finger)
      return finger
    })
    S.add(hand)
    hand.position.set(i ? 1.73 : -1.73, 3.23, 0.381)
    return (choice, age) => {
      hand.visible = !!choice
      if (!choice) return
      hand.scale.setScalar(0.91 + 0.15 * Math.sin(Math.min(1, age * 4) * Math.PI))
      hand.rotation.x = -0.28
      digits.forEach((f, j) => {
        const out = choice === "布" || (choice === "剪刀" && (j === 1 || j === 2))
        f.position.y = out ? 0.849 : 0.419
        f.position.z = out ? 0 : 0.23
        f.scale.y = out ? 1 : 0.41
        f.rotation.z = out ? (2 - j) * 0.215 : 0
      })
    }
  })
  const x = new PointLight(Pq, 48, 15)
  x.position.set(0, 3.8, 2)
  const E = new Group()
  ;(E.add(a), S.add(V, U, B, i, I, E, x, Y, J.root, g.root, l, Q))
  const shrineFX = shrineParticles(S)
  function M(o, r, W, j, quiet) {
    S.position.set(W.x, W.y + 1.6, W.z - 5)
    const L = o.phase === "rules" ? MathUtils.smoothstep(o.elapsed, 0, 0.82) : 1,
      b = o.kind === "dice" || o.kind === "hands" ? 0 : MathUtils.smoothstep(L, 0, 1)
    ;(r.position.copy(S.position),
      (r.position.y += 6.5 + b * 4.5),
      (r.position.z += 11.6 + b * 1.4),
      r.rotation.set(-0.3 - b * 0.26, 0, 0, "YXZ"),
      V.position.set(0, (L - 1) * 9.5 + Math.sin(j * 1.6) * 0.06, -7.7),
      (I.scale.y = Math.max(0.01, L * 0.77)),
      (k.rotation.z = j * 0.09),
      (p.rotation.y = 0),
      o.kind === "statues" &&
        o.phase === "play" &&
        (p.rotation.y = Math.PI * (1 - MathUtils.smoothstep(o.turning, 0, 1))))
    shrineFX(o, r, quiet)
    reveal[0](o.kind === "hands" && o.hand, o.elapsed)
    reveal[1](o.kind === "hands" && o.divineHand, o.elapsed)
    l.scale.setScalar(o.holder === o.player ? 1.34 : 1)
    const P = o.watching || (o.showingResult && o.player.out)
    ;(x.color.setHex(P ? tV : Pq), i.material.color.setHex(P ? tV : Gt))
    for (const AA of K) AA.rotation.y = j * 1.4
    const d = o.player
    for (
      g.animate(d, j),
        l.position.copy(d.p),
        l.position.y = 0.11,
        l.material.color.setHex(d.out ? tV : Pq),
        Q.position.copy(d.p),
        Q.position.y = 2.72 + 0.1 * Math.sin(j * 5),
        J.root.visible = o.kind === "flag",
        J.root.visible &&
          (J.root.position.copy(o.flag),
          o.holder && ((J.root.position.x += 0.52), (J.root.position.y = 1.05)),
          J.flutter(j));
      s.length < o.rings.length;

    ) {
      const AA = zs()
      ;(s.push(AA), S.add(AA.root))
    }
    if (
      (s.forEach((AA, F) => {
        const e = o.rings[F]
        if (((AA.root.visible = !!e), e)) {
          ;(AA.root.position.copy(e), (AA.root.position.y = 0.1))
          const m = o.occupant(e)
          let D = Gt
          ;(m && (D = m === d ? Pq : tV),
            AA.edge.color.setHex(D),
            AA.glow.color.setHex(D),
            (AA.glow.opacity = (m ? 0.53 : 0.18) + 0.08 * Math.sin(j * 6)))
        }
      }),
      (E.visible = o.kind === "dice"),
      E.visible)
    ) {
      const AA = o.showingResult ? 1 : Math.min(1, o.elapsed / AU),
        F = o.phase === "rules" ? 0 : AA,
        e = 1 - (1 - F) ** 2
      ;(E.position.set(-3.1 * (1 - e), 5.7 - 2.6 * e + 2.2 * Math.sin(F * Math.PI), -5 + 6 * e),
        E.lookAt(r.position))
      const [m, D] = KK[(o.face || 1) - 1]
      ;(a.rotation.set(
        MathUtils.lerp(0.51, m + Math.PI * 4, e),
        MathUtils.lerp(-0.67, D + Math.PI * 6, e),
        MathUtils.lerp(-0.22, Math.PI * 2, e),
      ),
        a.scale.setScalar(1.04 + 1.15 * e))
    }
  }
  function C(o, r, W) {
    ;(o.position.copy(S.position).add(r.p), (o.position.y += W), o.rotation.set(0, r.facing, 0, "YXZ"))
  }
  function c(o, r, W, j) {
    ;(A.copy(W, !1), (A.near = W.position.distanceTo(S.position)), A.updateProjectionMatrix())
    const L = j.parent
    t.add(j)
    try {
      ;(o.render(r, A), o.clearDepth(), o.render(t, W))
    } finally {
      L.add(j)
    }
  }
  return {
    update: M,
    warm(renderer) {
      if (U.material?.map) renderer.initTexture(U.material.map)
      renderer.compileAsync?.(t, A).catch(() => {})
    },
    placeRival: C,
    render: c,
  }
}
const vs = `
varying vec2 uvScreen;
uniform sampler2D image;
uniform vec2 pixel;
uniform float time;
uniform float burst;
uniform int stage;
uniform vec2 lockUV;

float hash(vec2 p) {
  vec3 p3 = fract(p.xyx * vec3(.1031, .1030, .0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = smoothstep(vec2(0.), vec2(1.), fract(p));
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float value(vec2 p) {
  return sqrt(dot(texture2D(image,p).rgb,vec3(.28,.55,.17)));
}
void main() {
  vec2 uv = uvScreen;
  vec2 st = uv * 2. - 1.;
  float grain = hash(gl_FragCoord.xy) - .5;
  float fiber = noise(uv*vec2(130.,450.)) - .5;
  float pool = noise(uv*vec2(23.,50.))-.5;
  vec2 brush = uv + (fiber+pool)*pixel*(stage==2 ? 2.8 : .55);
  vec2 dx = vec2(pixel.x*1.45,0.);
  vec2 dy = vec2(0.,pixel.y*1.45);
  float edge = length(vec2(value(brush+dx)-value(brush-dx), value(brush+dy)-value(brush-dy)));
  vec3 raw = sqrt(texture2D(image,brush).rgb);
  vec3 color;
  if (stage==2) {
    float stone = value(brush) + .11*pool + .08*fiber;
    float wash = smoothstep(.045,.56,stone);
    wash = mix(wash, smoothstep(.27,.46,stone), .31);
    float stroke = smoothstep(.10,.37,edge+.06*fiber);
    float ink = wash * (1.-.85*stroke);
    color = mix(vec3(.023,.018,.027),vec3(1.,.99,.955),ink);
    float hot=smoothstep(.42,.86,raw.r)*smoothstep(.26,.66,raw.r-max(raw.g,raw.b));
    color=mix(color,vec3(.91,.091,.028),hot);
    color += grain*.056 + fiber*.032;
  } else {
    float bands = stage == 1 ? 6. : 10.;
    vec3 pigment = floor(raw * bands + .55) / bands;
    color = mix(raw,pigment,.59) * (1.-.73*smoothstep(.11,.41,edge));
    color = (color-.36)*1.12+.36+grain*.032;
    if (stage==1) {
      float ember = smoothstep(.43,.92,raw.r) * smoothstep(.05,.35,raw.r-raw.b);
      color = mix(color * vec3(1.02,.89,1.16), vec3(.73,.24,1.), .82*ember);
    }
  }

  // Two tongues of fire rise from the glove and the muzzle. A cast pushes
  // their tips up the sides, leaving the crosshair and targets clear.
  vec2 flow = vec2(uv.x*18.,uv.y*4.-time*2.3);
  flow.x += 1.9*noise(flow*.7)+sin(uv.y*13.-time*4.)*.5;
  float tongues = .65*noise(flow)+.35*noise(flow*2.8);
  float height = .12+.86*abs(st.x)-uv.y*1.2+burst*.37;
  float fire = smoothstep(1.22,1.26,tongues+height);
  float core = smoothstep(1.36,1.40,tongues+height);
  vec3 hot = vec3(1.,.77,.16);
  vec3 rim = vec3(1.,.21,.035);
  if (stage==0 && st.x<0.) {
    hot = vec3(.58,1.,.93);
    rim = vec3(.015,.88,.72);
  }
  if(stage==1) {
    hot=vec3(.99,.83,1.);
    rim=vec3(.53,.06,1.);
  }
  if(stage==2) {
    hot=vec3(1.);
    rim=vec3(.02);
  }
  color = mix(color, mix(rim,hot,core), fire*.83);
  // Brush brackets stay visible on the chosen body even at melee range,
  // when the outer edge of the ground circle is outside the camera.
  if (lockUV.x >= 0.) {
    vec2 d = (uv - lockUV) * vec2(pixel.y / pixel.x, 1.);
    float edge = abs(length(d) - .081 - fiber*.0015);
    float taper = 1. - smoothstep(.008,.045,abs(d.y));
    float line = taper*.004;
    float aa = pixel.y;
    color = mix(color, vec3(.01), taper*(1.-smoothstep(line,line+aa,edge-.0025)));
    color = mix(color, vec3(1.), taper*(1.-smoothstep(line-aa,line+aa,edge)));
  }
  gl_FragColor = vec4(color,1.);
}
`
function ink(t) {
  const A = new Vector2(),
    S = new WebGLRenderTarget(1, 1),
    q = new Scene(),
    V = new OrthographicCamera(-1, 1, 1, -1, 0, 1),
    k = {
      image: {
        value: S.texture,
      },
      lockUV: {
        value: new Vector2(-1, -1),
      },
      pixel: {
        value: new Vector2(),
      },
      stage: {
        value: 0,
      },
      time: {
        value: 0,
      },
      burst: {
        value: 0,
      },
    },
    p = new ShaderMaterial({
      uniforms: k,
      depthTest: !1,
      depthWrite: !1,
      vertexShader: `varying vec2 uvScreen;
    void main() {
      uvScreen = uv;
      gl_Position = vec4(position.xy,0.,1.);
    }`,
      fragmentShader: vs,
    })
  q.add(new Mesh(new PlaneGeometry(2, 2), p))
  const U = new Group(),
    I = new MeshBasicMaterial({
      transparent: !0,
      depthWrite: !1,
      side: 2,
    }),
    K = new Mesh(new BufferGeometry(), I),
    a = 64,
    J = new BufferAttribute(new Float32Array((a + 3) * 2 * 3), 3),
    g = []
  for (let j = 0; j < a + 2; j++) {
    const L = j * 2
    g.push(L, L + 1, L + 2, L + 2, L + 1, L + 3)
  }
  ;(K.geometry.setIndex(g), K.geometry.setAttribute("position", J), (K.frustumCulled = !1))
  const l = new Group(),
    Q = new MeshBasicMaterial({
      color: 16777215,
      fog: !1,
      side: 2,
    }),
    s = new MeshBasicMaterial({
      color: 460042,
      fog: !1,
      side: 2,
    }),
    B = new Mesh(new RingGeometry(0.69, 1.02, 48), s),
    i = new Mesh(new RingGeometry(0.77, 0.94, 48), Q)
  ;((B.rotation.x = i.rotation.x = -Math.PI / 2), (i.position.y = 0.018), l.add(B, i))
  for (let j = 0; j < 4; j++) {
    const L = (j * Math.PI) / 2,
      Z = new Mesh(new OctahedronGeometry(0.16), Q)
    ;(Z.position.set(1.19 * Math.sin(L), 0.04, 1.19 * Math.cos(L)),
      (Z.rotation.y = L),
      (Z.scale.z = 1.8),
      l.add(Z))
  }
  const Y = new Vector3()
  let x = !1
  const fire = fireWave()
  let rivalFire
  const point = new Vector3()
  U.add(K, fire.root, l)
  function o(j, L, Z) {
    // Both actors share the world. Only the local cast drives the HUD,
    // aiming preview, ink pass and first-person hands.
    const incoming = L.boss?.flames?.wave
    if (incoming) {
      if (!rivalFire) {
        rivalFire = fireWave()
        U.add(rivalFire.root)
      }
      rivalFire.draw(incoming, L.eye, Z)
    }
    if (rivalFire) rivalFire.root.visible = !!incoming
    const b = j.wave,
      P = b ?? j.preview(L)
    if (
      ((K.visible = !!P),
      (fire.root.visible = !!b),
      (l.visible = P?.skill.level === 2),
      (x = !!P?.locked && !b),
      !P)
    )
      return
    const { angle: d, radius: AA } = P.skill,
      F = P.skill.level === 1,
      e = P.age / FLARE,
      { center: m, yaw: D } = P
    ;(x && Y.copy(m), l.visible && (l.position.set(m.x, Z(m) + 0.11, m.z), (l.rotation.y = D + e * Math.PI)))
    const h = F ? 0xd385ff : 16777215
    ;(I.color.setHex(h), (I.opacity = b ? 1 - e : 0.94))
    function O(n, z) {
      const tA = D + (n - 0.5) * d,
        f = point
      return ((f.x = m.x - z * Math.sin(tA)), (f.z = m.z - z * Math.cos(tA)), (f.y = Z(f) + 0.08), f)
    }
    for (let n = 0; n <= a + 2; n++) {
      const z = n === 0 || n === a + 2,
        tA = MathUtils.clamp((n - 1) / a, 0, 1),
        f = O(tA, z && F ? 0 : AA)
      ;(J.setXYZ(n * 2, f.x, f.y, f.z), F || O(tA, AA - 0.18), J.setXYZ(n * 2 + 1, f.x, f.y + 0.12, f.z))
    }
    J.needsUpdate = true
    if (b) fire.draw(b, L.eye, Z)
  }
  function r(j, L) {
    const { flames: Z, time: b } = j
    ;(o(Z, j, L),
      t.getDrawingBufferSize(A),
      S.setSize(A.x, A.y),
      t.setRenderTarget(S),
      k.pixel.value.set(1 / A.x, 1 / A.y),
      (k.stage.value = Z.visualLevel),
      (k.time.value = b),
      (k.burst.value = Z.wave ? 1 - Z.wave.age / FLARE : 0))
  }
  function W(j) {
    ;(x ? (Y.project(j), k.lockUV.value.set((Y.x + 1) / 2, (Y.y + 1) / 2)) : k.lockUV.value.set(-1, -1),
      t.setRenderTarget(null),
      t.render(q, V))
  }
  return {
    area: U,
    begin: r,
    finish: W,
  }
}
const barPlane = new PlaneGeometry(1, 1)
function healthBar() {
  const t = new ShaderMaterial({
    uniforms: {
      life: {
        value: 1,
      },
      segments: {
        value: 3,
      },
      alpha: {
        value: 1,
      },
      windup: {
        value: 0,
      },
    },
    vertexShader: `varying vec2 vUv;
 void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 vUv;
 uniform float life,segments,alpha,windup;
 void main(){
 vec2 p=vUv;
 p.x+=.033*(.5-p.y);
 if(p.x<.018||p.x>.982)discard;
 float u=(p.x-.037)/.926;
 vec3 ink=vec3(.11,.07,.13);
 vec3 red=mix(vec3(1.,.26,.32),vec3(1.,.81,.45),windup);
 bool on=u>0.&&u<1.&&p.y>.19&&p.y<.81&&fract(u*segments)>.04;
 gl_FragColor=vec4(on?(u<life?red:vec3(.38,.21,.25)):ink,alpha);
 }`,
    transparent: !0,
    depthWrite: !1,
    toneMapped: !1,
  })
  return {
    mesh: new Mesh(barPlane, t),
    screen: new Vector3(),
    width: 0,
    height: 0,
    windup: 0,
    priority: 0,
    last: 0,
  }
}
function layoutBars(t, A, reduce) {
  A.updateMatrixWorld()
  const S = innerWidth,
    q = innerHeight,
    V = (q * A.projectionMatrix.elements[5]) / 2
  for (const p of t) {
    const U = p.mesh
    if (!U.visible) continue
    const I = p.screen.copy(U.position).applyMatrix4(A.matrixWorldInverse),
      K = -I.z
    if (K <= 0.05) {
      U.visible = !1
      continue
    }
    const a = V / K,
      J = MathUtils.clamp(q / 820, 0.66, 1.8)
    ;((p.width = MathUtils.clamp(a * 1.08, 54 * J, 114 * J)),
      (p.height = Math.max(5, p.width * 0.087)),
      (p.priority = K - (p.windup > 0 ? 2 : 0)),
      U.scale.set(p.width / a, p.height / a, 1),
      I.applyMatrix4(A.projectionMatrix),
      (I.x *= S * 0.5),
      (I.y *= q * 0.5),
      (Math.abs(I.x) > S / 2 || Math.abs(I.y) > q / 2 - p.height * 0.5) && (U.visible = !1),
      Math.abs(I.x) < q * 0.21 && I.y > q * 0.375 && (U.visible = !1))
  }
  const k = performance.now()
  for (const p of t) {
    if (!p.mesh.visible) continue
    const U =
        Math.abs(p.screen.x) > S / 2 - p.width * 0.33 ||
        Math.abs(p.screen.y) > q / 2 - p.height ||
        t.some(
          (a) =>
            a !== p &&
            a.mesh.visible &&
            a.priority < p.priority &&
            Math.abs(a.screen.y - p.screen.y) < Math.max(p.height, a.height) * 1.4 &&
            Math.abs(a.screen.x - p.screen.x) < (p.width + a.width) * 0.53,
        ),
      I = p.mesh.material.uniforms,
      K = reduce ? 1 : Math.min(1, (k - p.last) / 100)
    ;((p.last = k), (I.alpha.value = MathUtils.clamp(I.alpha.value + (U ? -K : K), 0, 1)))
  }
}
export { impactLayer, ink, contestStage, healthBar, placeEnemy, layoutBars }
