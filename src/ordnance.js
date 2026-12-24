import { locate } from "./forms.js"
// All shots use a local +Z axis. The silhouette is visible down the barrel
// as well as from the side, when the player walks around a suspended round.
import * as T from "three"
import {
  pi,
  tau,
  sin,
  cos,
  V,
  piece as p,
  rod,
  group,
  grid,
  profile,
  strip,
  fuse,
  sides,
} from "./workshop.js"
import { flights } from "./trails.js"
import { RELEASE_SPEED } from "./powers.js"

const white = 0xfffadc,
  brass = 0xffbf58,
  dark = 0x311931
// Shape, hot enamel, secondary light, radius in metres, spin, wake length.
function design(shape, body, edge, r, spin, wake) {
  return { shape, body, edge, r, spin, wake, a: new T.Color(body), b: new T.Color(edge) }
}
const lead = design("lead", 0xffb63a, 0xfff4c7, 0.034, 0, 1.85)
const arts = [
  {
    scribe: design("orbit", 0xff5330, 0xffe347, 0.223, 2.4, 1.5),
    lens: design("sun", 0xff6930, 0x7afaff, 0.172, 4.2, 3),
    hammer: design("tide", 0x16ccff, 0xffb64c, 0.28, 0, 1.36),
  },
  {
    rifle: design("slug", 0xff5726, 0xffdd65, 0.155, 7, 2.4),
    winch: design("barb", 0xff9621, 0x79fbff, 0.239, 1.2, 1.65),
    driver: design("volt", 0x41baff, 0xffef66, 0.222, 4.8, 2.3),
    fork: design("fork", 0x967dff, 0x57feff, 0.197, -4, 1.37),
  },
  {
    magnet: design("bud", 0xf72959, 0xf7ff57, 0.212, 2.1, 1.52),
    drone: design("pearl", 0xad50ff, 0x70fff3, 0.206, -3.1, 1.92),
    rocket: design("pod", 0xff5311, 0xffdf2c, 0.274, 2.6, 1.7),
    lens: design("reed", 0x27eaa0, 0xffff5e, 0.168, 4.9, 2.75),
    hammer: design("spore", 0xff4163, 0xfbf460, 0.28, 0, 1.6),
  },
  {
    rocket: design("lantern", 0xf6220f, 0xffaa26, 0.234, 0, 1.64),
    lens: design("brush", 0x542383, 0xff527d, 0.178, -4.6, 2.95),
    general: design("frost", 0x4cbeff, 0xba88ff, 0.285, -1.42, 2.05),
    hammer: design("fault", 0xff622b, 0xffd68e, 0.28, 0, 1.45),
  },
  {
    winch: design("spindle", 0xff2952, 0xffdc80, 0.218, -2, 1.8),
    drone: design("knot", 0xf3339e, 0x87ffff, 0.211, 3.5, 1.8),
    lens: design("prism", 0x92f8ff, 0xff71c5, 0.185, 5.2, 3.35),
    rocket: design("vial", 0x24b4ce, 0xff9265, 0.25, -1.5, 1.52),
    hammer: design("fan", 0xff5850, 0x62fff9, 0.28, 0, 1.22),
    rifle: design("string", 0xff453d, 0x70e1ff, 0.168, 5.6, 2.2),
    machine: design("echo", 0xff3f37, 0xffd887, 0.078, 9.6, 2.7),
  },
]
function type(c, role, ammo) {
  if (role === "driver" && ammo === "shell") role = "fork"
  return arts[c][role]
}
function sculpt({ shape: k, body: A, edge: B }, mat) {
  const base = new T.Group()
  function ring(radius, z, color, slope = 0, roll = 0, ratio = 1) {
    p(base, "rim", color, 0, 0, z, radius, radius * ratio, radius, slope, 0, roll, 1)
  }
  function axis(radius, length, z, color, kind = "gem") {
    p(base, kind, color, 0, 0, z, radius, radius, length, 0, 0, 0, 1)
  }
  function repeat(n, draw, angle = 0) {
    for (let j = 0; j < n; j++) {
      const u = group(base)
      u.rotation.z = (j * tau) / n + angle
      draw(u, j)
    }
  }
  function spark(r, z) {
    axis(r * 1.57, r * 1.64, z - 0.13, A)
    axis(r, r * 1.42, z, white, "bead")
  }
  if (k === "lead") {
    p(
      base,
      profile(
        [
          [0, -1.38],
          [0.421, -1.38],
          [0.56, -1.29],
          [0.53, -1.21],
          [0.477, -1.19],
          [0.503, -1.08],
          [0.514, 0.296],
          [0.48, 0.88],
          [0.29, 1.47],
          [0, 1.76],
        ],
        MOBILE ? 12 : 24,
      ),
      0xad5932,
      0,
      0,
      0,
      1,
      1,
      1,
      pi / 2,
    )
    for (const z of [-1.29, -0.92, 0.327]) ring(0.528, z, B)
    axis(0.51, 0.139, -1.387, white, "bead")
    axis(0.746, 1.234, 1.17, B, "bead")
    repeat(5, (u) => p(u, "gem", A, 0, 0.506, -0.21, 0.086, 0.067, 1.21, 0.016, -0.084, 0, 1))
  } else if (k === "echo") {
    // The rival's round shares the player's rifled ogive, with a copper cap.
    p(
      base,
      profile(
        [
          [0, -1.55],
          [0.48, -1.55],
          [0.56, -1.5],
          [0.55, -0.83],
          [0.51, -0.71],
          [0.51, 0.5],
          [0.39, 1.14],
          [0.25, 1.37],
          [0, 1.51],
        ],
        24,
      ),
      0x38283e,
      0,
      0,
      0,
      1,
      1,
      1,
      pi / 2,
    )
    repeat(5, (u) => p(u, "gem", A, 0, 0.513, -0.23, 0.15, 0.102, 1.34, 0.03, 0, 0, 1))
    for (const z of [-1.34, -0.92, 0.45]) ring(0.53, z, B)
    axis(0.94, 1.43, 0.89, A, "bead")
    spark(0.48, 1.25)
  } else if (k === "string") {
    // A small harp fired edge-on. Parallel strings meet two twisted glass arms.
    for (const s of sides) {
      const points = []
      for (let j = 0; j <= 16; j++) {
        const t = j / 16
        points.push([
          s * (0.14 + 0.79 * sin(pi * t) ** 0.79),
          s * 0.35 * cos(pi * t),
          1.61 - 3.2 * t,
          0.039 + 0.046 * sin(pi * t),
        ])
      }
      p(base, strip(points, 6), s === 1 ? brass : B, 0, 0, 0)
      p(base, "gem", s === 1 ? A : B, s * 0.83, 0, 0, 0.24, 0.28, 2.14, 0, -s * 0.13, 0, 1)
    }
    for (let j = -2; j <= 2; j++)
      rod(base, j === 0 ? A : white, [j * 0.32, j * 0.08, 0.85], [j * 0.32, -j * 0.08, -0.85], 0.023, 1)
    axis(0.45, 3.3, 0.18, white)
    ring(0.33, -1.22, brass)
    spark(0.4, 1.52)
  } else if (["orbit", "sun"].includes(k)) {
    const star = k === "orbit"
    repeat(star ? 8 : 3, (u, i) => {
      const l = star && i % 2 ? 0.59 : 1
      p(u, "gem", i % 2 ? brass : A, 0, l * 0.54, 0, 0.31, l * 1.25, star ? 0.33 : 1.33)
      p(u, "gem", white, 0, l * 0.38, 0.12, 0.124, l * 0.94, 0.29, 0, 0, 0, 1)
    })
    ring(0.68, 0, brass)
    if (star) ring(0.92, -0.16, B, 1.09, 0.72)
    else ring(0.84, -0.65, B)
    axis(0.55, star ? 1.38 : 4.48, 0.16, white)
    axis(0.74, 1.65, -0.32, A)
  } else if (["slug", "reed", "brush", "prism", "volt"].includes(k)) {
    const ink = k === "brush",
      metal = k === "slug",
      prism = k === "prism"
    const n = metal ? 4 : prism ? 3 : ink ? 2 : 3
    axis(metal ? 0.91 : 0.62, 4.65, -0.19, ink ? dark : A)
    axis(0.34, 3.8, 0.71, white)
    repeat(n, (u, i) => {
      const paint = prism ? [0xf65eb1, 0x56f3ff, 0xffda69][i] : ink ? dark : B
      p(
        u,
        metal || prism ? "gem" : ink ? "feather" : "blade",
        paint,
        0,
        metal ? 0.53 : 0.23,
        -0.46,
        metal ? 0.24 : 0.5,
        metal ? 0.72 : 1.86,
        0.78,
        metal ? 0 : -0.97,
        0,
        0.21,
      )
      p(u, "gem", A, 0, 0.33, 0.18, 0.24, 0.73, 1.83, -0.29)
      p(u, "gem", ink ? B : white, 0, 0.39, 0.4, 0.073, 0.79, 1.63, -0.31, 0, 0, 1)
    })
    if (!ink) ring(0.58, -0.32, prism ? brass : B)
    if (k === "volt") {
      repeat(3, (u) => {
        rod(u, B, [0, 0.1, 1.55], [0, 0.84, 0.39], 0.067, 1)
        rod(u, white, [0, 0.84, 0.39], [0, 0.53, 0.43], 0.056, 1)
        rod(u, B, [0, 0.53, 0.43], [0, 1.06, -0.65], 0.062, 1)
      })
    }
  } else if (k === "barb" || k === "spindle") {
    const silk = k === "spindle"
    repeat(
      silk ? 4 : 3,
      (u) => {
        const h = grid(4, 12, (a, t) => {
          const r = 0.12 + 0.88 * sin(t * 2.35),
            w = 0.227 * (0.09 + sin(t * pi) ** 0.7)
          return [w * cos(tau * a), r + w * sin(tau * a), 1.34 - 1.43 * t - 0.32 * sin(t * pi)]
        })
        p(u, h, silk ? A : 0x374879, 0, 0, 0)
        p(u, h, silk ? B : brass, 0, 0.05, 0.11, 0.58, 1, 1, 0, 0, 0, 1)
        p(u, "gem", A, 0, 0.49, -0.38, 0.23, 0.34, 1.47, -0.58)
      },
      silk ? pi / 4 : 0,
    )
    ring(0.47, -0.7, B)
    axis(0.58, 2.7, -0.27, brass)
    spark(0.51, 1.09)
  } else if (k === "lantern" || k === "vial") {
    if (k === "lantern") {
      // Gathered paper, narrow lacquer ribs, a hanging silk knot and a
      // pair of half-moon eyes, readable even at a grazing angle.
      const radius = (t) => 0.428 + 0.246 * sin(t * pi) ** 0.59 + 0.014 * sin(t * 32 * pi)
      p(
        base,
        grid(24, 48, (u, t) => [radius(t) * cos(tau * u), (t - 0.5) * 1.34, radius(t) * sin(tau * u)]),
        A,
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
      for (const s of sides) {
        p(base, "pole", dark, 0, s * 0.693, 0, 0.94, 0.164, 0.94)
        p(base, "pole", brass, 0, s * 0.64, 0, 1.04, 0.054, 1.04, 0, 0, 0, 1)
        p(base, "pole", brass, 0, s * 0.78, 0, 0.84, 0.036, 0.84)
        p(base, "gem", B, 0, s * 0.78, 0, 0.39, 0.19, 0.39)
        const face = group(base)
        face.rotation.y = s === 1 ? 0 : pi
        for (const i of sides) {
          p(face, "gem", dark, i * 0.205, 0.095, 0.65, 0.31, 0.24, 0.09, 0, i * 0.28, i * 0.32)
          p(face, "gem", white, i * 0.205, 0.095, 0.686, 0.189, 0.158, 0.074, 0, i * 0.28, i * 0.32, 1)
          p(face, "gem", B, i * 0.29, -0.083, 0.623, 0.145, 0.056, 0.057, 0, i * 0.26, i * 0.35, 1)
        }
        p(face, "arc", brass, 0, -0.065, 0.665, 0.226, 0.146, 0.35, 0.11, 0, pi, 1)
      }
      for (let i = 0; i < 6; i++) {
        const a = ((i + 0.5) * pi) / 3 + pi / 2
        p(
          base,
          grid(3, 14, (u, t) => {
            const h = a + (u - 0.5) * 0.062,
              r = radius(t) + 0.019
            return [r * cos(h), (t - 0.5) * 1.34, r * sin(h)]
          }),
          B,
          0,
          0,
          0,
        )
      }
      p(base, "arc", brass, 0, 0.776, 0, 0.236, 0.255, 0.41)
      p(base, "gem", B, 0, -0.89, 0, 0.189, 0.239, 0.189)
      for (let i = -2; i <= 2; i++)
        p(
          base,
          "spire",
          i % 2 ? 0xff511c : B,
          i * 0.055,
          -1.071,
          -0.098,
          0.071,
          0.332,
          0.071,
          0.46,
          0,
          i * 0.096,
        )
    } else {
      p(
        base,
        profile(
          [
            [0, -1.05],
            [0.24, -1.05],
            [0.26, -0.68],
            [0.36, -0.52],
            [0.62, -0.29],
            [0.7, 0.07],
            [0.64, 0.48],
            [0.52, 0.7],
            [0.22, 0.91],
            [0, 0.96],
          ],
          32,
        ),
        A,
        0,
        0,
        0,
        1,
        1,
        1,
        pi / 2,
      )
      ring(0.27, -0.95, brass)
      ring(0.31, -0.65, B)
      ring(0.62, 0.47, brass)
      axis(0.41, 0.48, -1.084, 0x6f3245, "bead")
      repeat(4, (u, j) => {
        const curve = []
        for (let i = 0; i <= 18; i++) {
          const t = i / 18,
            a = t * 1.92,
            r = 0.32 + 0.44 * sin(pi * t)
          curve.push([r * cos(a), r * sin(a), -1.12 + 1.85 * t, 0.018 + 0.028 * t])
        }
        p(u, strip(curve, 5), j % 2 ? white : brass, 0, 0, 0.16)
        p(u, "bead", B, 0, 0.75, 0.13, 0.145, 0.18, 0.145, 0, 0, 0, 1)
      })
      spark(0.45, 0.96)
    }
  } else if (k === "frost") {
    repeat(6, (u) => {
      p(u, "gem", A, 0, 0.54, -0.05, 0.21, 1.29, 0.39)
      for (const s of sides) {
        p(u, "gem", B, s * 0.155, 0.63, 0, 0.13, 0.55, 0.25, 0, 0, -s * 0.8, 1)
        p(u, "gem", white, s * 0.22, 0.79, 0.03, 0.055, 0.27, 0.16, 0, 0, -s * 0.8, 1)
      }
    })
    spark(0.64, 0.33)
    ring(0.5, -0.28, white)
  } else if (["tide", "spore", "fault", "fan"].includes(k)) {
    // The long edge follows the ground and never rolls around the travel axis.
    for (let i = 0; i < 3; i++) {
      p(
        base,
        grid(26, 4, (u, t) => {
          const x = u * 2 - 1,
            h = 1 - x * x
          return [
            x * 3.29,
            (0.37 - t) * h * (0.55 - i * 0.11) + 0.31 * x * x,
            (0.79 - 0.91 * i - t * 0.55) * h - 1.15 * x * x - i * 0.34,
          ]
        }),
        [white, A, B][i],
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
    for (let i = -4; i <= 4; i++) {
      const u = i / 4
      p(
        base,
        k === "tide" ? "blade" : k === "spore" ? "feather" : k === "fan" ? "blade" : "gem",
        i % 2 ? B : A,
        u * 2.51,
        0,
        -u * u,
        0.53,
        k === "fault" ? 1.45 + 0.58 * sin(i * 14) : k === "fan" ? 1.29 - 0.31 * u * u : 1.12 - 0.52 * u * u,
        0.4,
        -0.47,
        0,
        -u * 0.95,
      )
      if (k === "spore") {
        p(base, "bead", i % 2 ? white : brass, u * 2.8, 0.9 - 0.23 * u * u, -u * u - 0.47, 0.14)
      } else if (k === "fan") {
        rod(base, brass, [u * 2.51, 0, -u * u], [u * 3.21, 0.85 - 0.3 * u * u, -u * u - 0.59], 0.041, 1)
      } else if (k === "tide" && i % 2 === 0) {
        p(base, "arc", brass, u * 2.48, 0.15, -u * u, 0.57, 0.64, 0.67, -0.37)
      }
    }
  } else if (k === "knot" || k === "fork") {
    repeat(k === "knot" ? 4 : 2, (u, j) => {
      p(u, "rim", j % 2 ? B : A, 0, 0.55, 0, 0.235, 0.53, 0.67, 0.39, 0, 0.52, 1)
      p(u, "gem", brass, 0, 0.5, 0, 0.25, 0.94, 0.4, 0.38, 0, 0.52)
    })
    ring(0.56, 0.16, brass)
    axis(1.14, 1, 0, 0x1d155e, "bead")
    ring(0.37, 0.456, A)
    spark(0.36, 0.59)
  } else {
    const jelly = k === "pearl",
      pod = k === "pod"
    repeat(pod ? 8 : 5, (u, j) => {
      p(
        u,
        pod ? "blade" : "feather",
        jelly ? B : pod ? brass : A,
        0,
        0.18,
        0.1,
        0.62,
        1.05,
        0.9,
        -(pod ? 0.86 : 0.49),
        0,
        0.39,
      )
      p(u, "blade", jelly ? A : pod ? 0xaf2820 : 0xff93ad, 0, 0.22, 0.16, 0.42, 0.85, 1, -0.45, 0, 0.37)
      p(u, "bead", jelly ? white : B, -0.28, 0.79, -0.07, 0.145, 0.14, 0.144, 0, 0, 0, 1)
    })
    if (pod) repeat(6, (u) => p(u, "gem", A, 0, 0.38, 0.29, 0.46, 0.73, 1.39, -0.69))
    if (jelly) ring(0.88, -0.13, A, 0.67)
    axis(0.94, 1.36, 0.05, jelly ? A : B, "bead")
    spark(0.43, 0.67)
  }
  return fuse(base, mat, false).geometry
}

// One material across all the bodies, one instanced draw per occupied design.
export function ordnance(parent, c) {
  const root = group(parent)
  const mat = new T.ShaderMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    vertexShader: `
    varying vec3 dye;
    void main(){
      mat4 mv=modelViewMatrix*instanceMatrix;
      vec3 n=normalize(mat3(mv)*normal);
      float rim=1.-abs(n.z);
      float shine=pow(max(0.,dot(n,normalize(vec3(-.28,.54,.78)))),9.);
      dye=color*(.67+.36*n.y+.75*uv.x+.63*rim*rim)+vec3(1.,.83,.48)*shine*.59;
      gl_Position=projectionMatrix*mv*vec4(position,1.);
    }`,
    fragmentShader: `
    varying vec3 dye;
    void main(){
      gl_FragColor=vec4(dye,1.);
      #include <colorspace_fragment>
    }`,
  })
  const effects = flights(root)
  const pools = new Map(),
    pose = new T.Object3D(),
    dir = V(),
    forward = V(0, 0, 1),
    x = V(),
    y = V(),
    muzzle = V()
  // Prepare only this chapter's shapes before the first exchange of fire.
  for (const art of [lead, ...Object.values(arts[c])]) {
    const mesh = new T.InstancedMesh(sculpt(art, mat), mat, art === lead ? 128 : 24)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled = false
    mesh.count = 0
    root.add(mesh)
    pools.set(art, mesh)
  }
  return function (game, camera, reduced) {
    root.visible = !game.shrine.match
    if (!root.visible) return
    effects.start(camera, reduced)
    for (const mesh of pools.values()) mesh.count = 0
    for (const b of game.bullets) {
      const art = b.hostile || b.reflected ? type(c, b.role, b.ammo) || lead : lead
      let mesh = pools.get(art)
      if (!mesh) continue
      const held = game.slow || !!b.holdSteps
      const t = b.age || 0
      dir.copy(b.velocity).normalize()
      // Use a level frame for ground shock waves, even for a backwards attack.
      if (b.ammo === "wave") dir.setY(0).normalize()
      x.set(dir.z, 0, -dir.x)
      if (x.lengthSq() < 0.00001) x.set(1, 0, 0)
      x.normalize()
      y.crossVectors(dir, x)
      const r = art.r * Math.min(1, b.p.distanceTo(camera.position) / (b.hostile ? 1.39 : 0.35))
      pose.position.copy(b.p)
      pose.scale.setScalar(r)
      if (b.ammo === "wave" || art.shape === "lantern") pose.rotation.set(0, Math.atan2(dir.x, dir.z), 0)
      else pose.quaternion.setFromUnitVectors(forward, dir)
      pose.rotateZ(art.spin * (t * (reduced ? 0.25 : 1) + (b.id % 9) * 0.048))
      pose.updateMatrix()
      // A long freeze can retain several magazines. Never lose the body
      // of a live shot, even if the optional sparkle budget is exhausted.
      if (mesh.count === mesh.instanceMatrix.count) {
        const larger = new T.InstancedMesh(mesh.geometry, mat, mesh.count * 2)
        larger.instanceMatrix.array.set(mesh.instanceMatrix.array)
        larger.instanceMatrix.setUsage(T.DynamicDrawUsage)
        larger.frustumCulled = false
        larger.count = mesh.count
        root.remove(mesh)
        mesh.dispose()
        pools.set(art, larger)
        root.add(larger)
        mesh = larger
      }
      mesh.setMatrixAt(mesh.count++, pose.matrix)
      const owner = b.ammo === "hook" ? game.enemies.find((e) => e.id === b.owner && e.health) : null
      const anchor = owner && locate(owner, muzzle) ? muzzle : owner?.p
      effects.wake(b, art, r, t, x, y, dir, held, anchor, b.holdSteps === 0 ? RELEASE_SPEED : 1)
    }
    for (const mesh of pools.values()) {
      mesh.visible = mesh.count > 0
      if (mesh.visible) {
        mesh.instanceMatrix.clearUpdateRanges()
        mesh.instanceMatrix.addUpdateRange(0, mesh.count * 16)
        mesh.instanceMatrix.needsUpdate = true
      }
    }
    for (const e of game.enemies) {
      if (!e.health || e.stun || e.role === "hammer" || (e.role === "general" && e.phase === 2)) continue
      const art = type(c, e.role)
      if (!art) continue
      if (e.role === "machine") {
        if (e.intent === "shoot" && e.tell > 0.1) {
          dir.subVectors(e.aim, e.p).normalize()
          if (!locate(e, muzzle)) {
            muzzle.copy(e.p).addScaledVector(dir, 0.67)
            muzzle.y += 0.11
          }
          effects.sight(muzzle, e.aim, art, e.tell)
        }
        continue
      }
      const wind = 1 - Math.min(1, Math.max(0, e.cooldown / e.wind))
      if (wind > 0 || e.strike > 0) {
        dir.subVectors(e.strike ? e.attackAim : e.aim, e.p).normalize()
        if (!locate(e, muzzle)) muzzle.copy(e.p).addScaledVector(dir, e.boss ? 1.58 : e.fly ? 0.67 : 0.85)
        effects.charge(
          muzzle,
          art,
          e.boss ? 1.45 : 1,
          wind,
          e.strike || 0,
          game.classic ? game.time : e.motion,
        )
      }
    }
    for (const hit of game.attackHits) {
      if (hit.ammo === "melee") continue
      const art = type(hit.chapter, hit.role, hit.ammo)
      if (art) effects.collision(hit, art)
    }
    effects.finish()
  }
}
