import { mirrorTrace } from "./mirrorTrace.js"
import {
  BufferGeometry,
  InterleavedBuffer,
  InterleavedBufferAttribute,
  DynamicDrawUsage,
  DoubleSide,
  Mesh,
  ShaderMaterial,
  Vector3,
} from "three"

// One transparent pass for the entire encounter, including floor etching,
// weapon trails and airborne flecks. Each segment has two coloured edges.
const { sin, cos, sqrt, PI } = Math,
  TAU = PI * 2
const saturate = (n) => Math.min(1, Math.max(0, n))
const sides = [-1, 1],
  amber = 0xffad45,
  frost = 0xabf6ff
const scores = [
  {
    lancer: ["trident", 0x18dbff, amber],
    shield: ["orbit", 0x56c6ff, 0xffcd70],
    hammer: ["whale", 0xffba43, 0x50ddec],
  },
  { dog: ["rotor", 0x37bfff, 0xa3fdff], shield: ["lock", 0x349fff, 0xff8041] },
  { drone: ["jelly", 0xff72ae, 0x43ffe0], hammer: ["spore", 0xff6148, 0xc7ff58] },
  {
    shield: ["parasol", 0xf84331, 0xffbf56],
    hammer: ["club", 0xff581d, 0xffc065],
    beast: ["scarf", 0xff3540, 0xbceaff],
    general: ["antler", 0xff6c20, 0xffe4b5],
  },
  {
    dog: ["doe", 0xffd28a, 0x64dfff],
    shield: ["scallop", 0x70e7fd, 0xffbf69],
    drone: ["swallow", 0x55f9df, 0xd8f2ff],
    hammer: ["island", 0x5aeeef, 0xffd570],
  },
]

function ribbons(scene) {
  const cap = 2560,
    data = new Float32Array(cap * 4 * 8),
    indices = new Uint16Array(cap * 6)
  for (let i = 0; i < cap; i++) {
    const k = i * 4
    indices.set([k, k + 1, k + 2, k + 2, k + 1, k + 3], i * 6)
  }
  const geometry = new BufferGeometry()
  const buf = new InterleavedBuffer(data, 8).setUsage(DynamicDrawUsage)
  geometry.setAttribute("position", new InterleavedBufferAttribute(buf, 3, 0))
  geometry.setAttribute("side", new InterleavedBufferAttribute(buf, 1, 3))
  geometry.setAttribute("tint", new InterleavedBufferAttribute(buf, 4, 4))
  geometry.setIndex(Array.from(indices))
  const mat = new ShaderMaterial({
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    toneMapped: false,
    premultipliedAlpha: true,
    vertexShader: `
      attribute float side;
      attribute vec4 tint;
      varying vec3 viewPoint;
      varying vec4 pigment;
      varying float across;
      void main(){
        viewPoint=(modelViewMatrix*vec4(position,1.)).xyz;
        pigment=tint;
        across=side;
        gl_Position=projectionMatrix*vec4(viewPoint,1.);
      }`,
    fragmentShader: `
      varying vec3 viewPoint;
      varying vec4 pigment;
      varying float across;
      void main(){
        float d=abs(across);
        float fringe=1.-smoothstep(.06,1.,d);
        float core=1.-smoothstep(.025,.255,d);
        float depth=-viewPoint.z;
        float aim=length(viewPoint.xy)/max(depth,.001);
        float falloff=smoothstep(.19,1.03,depth)*smoothstep(.023,.087,aim);
        float light=pigment.a*falloff*(.43*fringe*fringe+.57*core);
        vec3 c=mix(pigment.rgb,vec3(1.,.983,.86),.72*core*core);
        gl_FragColor=vec4(c*light,light*.718);
      }`,
  })
  mat.forceSinglePass = true
  const mesh = new Mesh(geometry, mat)
  mesh.name = "melee"
  mesh.renderOrder = 18
  mesh.frustumCulled = false
  mesh.visible = false
  scene.add(mesh)
  let cursor = 0,
    first = true,
    red = 0,
    green = 0,
    blue = 0,
    strength = 0
  function start(c, alpha) {
    first = true
    red = ((c >> 16) & 255) / 255
    green = ((c >> 8) & 255) / 255
    blue = (c & 255) / 255
    strength = alpha
  }
  function sample(x, y, z, dx, dy, dz, fade = 1) {
    if (cursor + (first || cursor % 32 ? 16 : 32) > data.length) return
    // Copy the end of the previous quad as the beginning of this one.
    if (!first && cursor % 32 === 0) {
      data.copyWithin(cursor, cursor - 16, cursor)
      cursor += 16
    }
    for (const s of sides) {
      data[cursor++] = x + dx * s
      data[cursor++] = y + dy * s
      data[cursor++] = z + dz * s
      data[cursor++] = s
      data[cursor++] = red
      data[cursor++] = green
      data[cursor++] = blue
      data[cursor++] = strength * fade
    }
    first = false
  }
  function finish() {
    mesh.visible = cursor > 0
    geometry.setDrawRange(0, (cursor / 32) * 6)
    if (cursor) {
      buf.clearUpdateRanges()
      buf.addUpdateRange(0, cursor)
      buf.needsUpdate = true
    }
    cursor = 0
  }
  return { start, sample, finish }
}

export function meleeFX(scene, chapter) {
  const ink = ribbons(scene),
    { start, sample } = ink
  const duel = chapter === 4 ? mirrorTrace(start, sample) : null
  const hits = new WeakMap(),
    history = new WeakMap(),
    palette = scores[chapter] ?? {}
  const probe = new Vector3(),
    right = new Vector3(),
    up = new Vector3()
  let origin, fx, fz, game, quiet, primary, accent, style, seed
  // +z is the selected strike direction. Beam edges are actual world-space
  // offsets so a sidestep reveals their depth, even during the 0.2x snap.
  function point(x, y, z, dx, dy, dz, fade = 1) {
    sample(
      origin.x + fz * x + fx * z,
      origin.y + y,
      origin.z + fz * z - fx * x,
      fz * dx + fx * dz,
      dy,
      fz * dz - fx * dx,
      fade,
    )
  }
  function floorY(x, z) {
    probe.set(origin.x + fz * x + fx * z, origin.y, origin.z + fz * z - fx * x)
    return game.ground(probe) - origin.y + 0.056
  }
  function spark(c, opacity, x, y, z, w, h, angle) {
    const X = origin.x + fz * x + fx * z,
      Z = origin.z + fz * z - fx * x
    const a = right.x * cos(angle) + up.x * sin(angle),
      b = right.y * cos(angle) + up.y * sin(angle),
      d = right.z * cos(angle) + up.z * sin(angle)
    const i = w * (up.x * cos(angle) - right.x * sin(angle)),
      j = w * (up.y * cos(angle) - right.y * sin(angle)),
      k = w * (up.z * cos(angle) - right.z * sin(angle))
    start(c, opacity)
    sample(X - h * a, origin.y + y - h * b, Z - h * d, 0, 0, 0, 0)
    sample(X, origin.y + y, Z, i, j, k)
    sample(X + h * a, origin.y + y + h * b, Z + h * d, 0, 0, 0, 0)
  }

  // The combat test uses distance in 3D. Project its spherical boundary
  // to the sloping floor at player height, rather than drawing a flat disc.
  function warning(enemy, w, reach) {
    const dash = !enemy.turn && (style === "antler" || enemy.role === "dog")
    const hot = w * w
    const grounded = Math.abs(floorY(0, 0) + enemy.high) < 0.54
    // A charging boss has a locked lane on the floor for its entire rush.
    if ((grounded || enemy.fly) && !enemy.turn?.end) {
      const count = MOBILE ? 34 : 56
      const headHeight = game.height || 1.58
      start(primary, 0.46 + 0.42 * hot)
      for (let i = 0; i <= count; i++) {
        const a = (TAU * i) / count,
          x = sin(a),
          z = cos(a)
        let r = reach
        for (let n = 0; n < 2; n++) {
          const dy = floorY(x * r, z * r) + headHeight - 0.056
          r = sqrt(Math.max(0.01, reach * reach - dy * dy))
        }
        const width = 0.073 + 0.056 * hot
        point(
          x * r,
          floorY(x * r, z * r),
          z * r,
          width * x,
          0.017,
          width * z,
          (0.51 + 0.49 * Math.max(0, z)) * saturate(r - 0.09) * saturate(10 * w),
        )
      }
      for (const s of sides) {
        start(accent, 0.59 + 0.35 * hot)
        for (let i = 0; i <= 16; i++) {
          const t = i / 16,
            a = s * (1 - w + t) * 1.202
          const r = reach * 0.89
          const x = r * sin(a),
            z = r * cos(a)
          point(x, floorY(x, z) + 0.016, z, 0.078 * sin(a), 0.035, 0.078 * cos(a), sin(PI * t))
        }
      }
      if (dash) {
        const length = style === "antler" ? 5.07 : 2.14
        const d = enemy.aim.distanceTo(enemy.p)
        const advance =
          length *
          Math.min(1, Math.hypot(enemy.aim.x - enemy.p.x, enemy.aim.z - enemy.p.z) / Math.max(0.01, d))
        for (const s of sides) {
          start(accent, 0.66 + 0.26 * hot)
          for (let i = 0; i <= 19; i++) {
            const t = i / 19,
              x = s * (style === "antler" ? 0.686 : 0.294) * (1 - 0.93 * t ** 5)
            const z = 0.24 + advance * t
            point(x, floorY(x, z) + 0.041, z, 0.059, 0.016, 0, saturate(2.7 * t + 0.2))
          }
        }
      }
    }
    // Motifs are attached to the implement, so an airborne attacker still
    // telegraphs even when the terrain is several metres below it.
    const rate = quiet ? 0 : w
    const energy = saturate(w * 4) * (0.52 + hot * 0.46)
    switch (style) {
      case "parasol": {
        // Align with the tilted paper canopy, not the dancer's torso.
        const angle = 0.412 + 1.112 * w + 0.129 * sin((enemy.motion + seed * 1.33) * 2)
        const y = 0.46 + 0.8 * cos(angle)
        const z = 0.17 + 0.83 * sin(angle)
        orbit(primary, energy, 0.44, y, z, 1.394, angle - PI / 2, 0.038, 0, TAU, 0.073, 0.021)
        for (let n = 0; n < 12; n++) {
          const t = (n * TAU) / 12
          spark(
            accent,
            energy,
            0.44 + 1.258 * sin(t),
            y + 1.258 * cos(t) * sin(angle),
            z - 1.258 * cos(t) * cos(angle),
            0.04,
            0.133,
            t + rate * PI,
          )
        }
        return
      }
      case "whale":
        for (let n = 0; n < 3; n++) {
          const height = -0.67 + n * 0.43 + rate * 0.46
          orbit(
            n === 1 ? accent : primary,
            energy * (1 - n * 0.161),
            0,
            height,
            0.165,
            1.08 - rate * 0.244,
            1.407,
            0.074,
            0,
            TAU,
            0.071,
          )
        }
        return
      case "spore":
      case "island":
        for (const s of sides) {
          const spore = style === "spore"
          const x = s * (spore ? 0.854 : 1.021)
          const y = spore ? -0.24 : 0.23
          orbit(
            s > 0 ? primary : accent,
            energy,
            x,
            y,
            0.479,
            0.563 - rate * 0.158,
            0.261 * s,
            0.096,
            3.38 * s * rate,
            5.749,
            0.091,
            spore ? 0.124 : 0,
          )
          spark(
            accent,
            energy,
            x + 0.559 * cos(3.38 * rate),
            y + 0.539 * s * sin(3.38 * rate),
            0.474,
            0.074,
            0.157,
            s * rate,
          )
        }
        return
      case "trident":
        for (let n = -1; n <= 1; n++) {
          const pitch = 0.26 + 0.04 * cos((enemy.motion + seed * 1.33) * 3) + w * 0.99
          start(n ? primary : accent, energy)
          for (let i = 0; i <= 10; i++) {
            const t = i / 10,
              d = 0.716 + t * 0.861
            const x = 0.49 + n * 0.18 + d * (0.196 - 0.241 * w)
            point(
              x,
              0.049 + d * cos(pitch),
              0.388 - 0.149 * w + d * sin(pitch),
              0.069 * sin(PI * t),
              0.026,
              0.014,
              sin(PI * t),
            )
          }
        }
        break
      case "scallop":
        for (let n = 0; n < 3; n++)
          orbit(
            n === 1 ? accent : primary,
            energy,
            0,
            -0.57 + 0.29 * n,
            0.156,
            0.927 - rate * 0.16,
            1.364,
            0.1,
            n * 2.1 + 3.1416 * rate,
            3.961,
            0.068,
            0.081,
          )
        return
      case "rotor":
      case "doe":
        for (let s of sides) {
          const wheel = style === "rotor"
          const x = s * (wheel ? 0.351 : 0.391),
            y = wheel ? -0.089 : 0.715
          orbit(
            s > 0 ? primary : accent,
            energy,
            x,
            y,
            0.22,
            wheel ? 0.543 : 0.27,
            0.283,
            0.144,
            rate * 4,
            4.48,
            0.058,
          )
          if (!quiet)
            for (let j = 0; j < 4; j++) {
              const a = rate * 4 + j * 1.57
              spark(accent, energy, x + 0.348 * cos(a), y + 0.348 * sin(a), 0.454, 0.043, 0.114, a + 0.69)
            }
        }
        return
    }
    const dial = style === "lock" || style === "orbit"
    const size = enemy.boss ? 1.64 : enemy.role === "hammer" ? 1.11 : dial ? 0.943 : 0.702
    const z0 = style === "lock" ? 0.96 : 0.136
    for (let s of sides) {
      start(primary, 0.43 + 0.55 * w)
      for (let i = 0; i <= 19; i++) {
        const t = i / 19,
          a = (t - 0.5) * (0.74 + 1.751 * w) + (dial ? rate * 1.46 : 0)
        const r = size * (1.27 - 0.163 * w + 0.023 * sin(8 * a + seed))
        const width = (0.056 + 0.069 * w) * sin(PI * t)
        const x = s * r * cos(a),
          y = s * r * sin(a)
        const z = z0 + 0.34 * sin(a + rate * 2)
        point(x, y, z, width * cos(a), width * sin(a), 0.024, sin(PI * t))
      }
      if (!quiet) {
        const n = style === "lock" ? 8 : 5
        for (let i = 0; i < n; i++) {
          const t = (i / n + w * 0.85) % 1,
            a = (t - 0.5) * 2.14 + (dial ? rate * 1.46 : 0)
          const r = size * (1.418 - 0.251 * t - 0.136 * w)
          spark(
            i % 2 ? primary : accent,
            sin(PI * t) * (0.46 + 0.42 * w),
            s * r * cos(a),
            s * r * sin(a),
            z0 + 0.26,
            0.042,
            0.095,
            a + 0.92,
          )
        }
      }
    }
  }

  // A swept edge has a thick advancing lip and a secondary filament.
  // Tilt rotates its plane about the attack direction.
  function cleave(u, opacity, c, tilt, x, y, z, radius, reach, hand = 1) {
    const ct = cos(tilt),
      st = sin(tilt)
    for (let pass = 0; pass < (quiet ? 1 : 2); pass++) {
      start(pass ? accent : c, opacity * (pass ? 0.64 : 1))
      for (let i = 0; i <= 22; i++) {
        const f = i / 22
        const a = hand * ((quiet ? 1.76 : 2.03) * f - 1.77 + 1.36 * u - 0.21 * pass)
        const side = sin(a) * radius
        const fade = sin(PI * f) ** 0.64
        const width = (pass ? 0.046 : 0.227) * fade * (0.57 + f)
        const off = 0.127 * sin(a * 2.6) + 0.196 * pass
        point(
          x + ct * side - st * off,
          y + st * side + ct * off,
          z + cos(a) * reach - 0.173 * pass,
          -st * width,
          ct * width,
          width * cos(PI * f + 0.132),
          fade,
        )
      }
    }
  }
  function orbit(c, opacity, x, y, z, size, pitch, twist, angle, arc, width, fold = 0) {
    start(c, opacity)
    const n = arc < 2 ? 12 : fold ? 60 : 40
    for (let i = 0; i <= n; i++) {
      const f = i / n,
        t = angle + arc * f
      const a = sin(t),
        b = cos(t),
        r = size * (1 + fold * sin(8 * t))
      const dx = a,
        dy = b * cos(pitch),
        dz = b * sin(pitch)
      const k = arc >= TAU ? 1 : sin(PI * f) ** 0.55
      point(
        x + r * dx,
        y + r * dy,
        z + r * dz + twist * sin(t * 2),
        dx * width * k,
        dy * width * k,
        dz * width * k,
        k,
      )
    }
  }
  function resonance(c, opacity, x, z, radius, age, amount) {
    start(c, opacity)
    for (let i = 0; i <= 40; i++) {
      const a = (TAU * i) / 40,
        s = sin(a),
        q = cos(a)
      const r = radius + 0.044 * sin(8 * a + age * 3)
      const X = x + s * r,
        Z = z + q * r
      point(X, floorY(X, Z) + 0.029 + 0.037 * sin(2 * a), Z, amount * s, 0.046, amount * q)
    }
  }
  function flecks(p, opacity, x, y, z, count, span) {
    if (quiet) return
    const soft = style === "spore" || style === "parasol" || style === "scallop"
    const shards = style === "swallow" || style === "doe" || style === "island"
    for (let i = 0; i < count; i++) {
      const a = seed + i * 2.4,
        b = 1 + 0.37 * cos(i * 13.31 + seed)
      const r = span * b * (0.19 + 0.9 * p)
      const X = x + cos(a) * r,
        Y = y + sin(a) * r + p * (1.32 - 1.55 * p),
        Z = z + 0.416 * cos(i * 4.86) * p
      const c = i % 3 ? primary : accent
      const k = opacity * (0.53 + 0.44 * b),
        width = soft ? 0.099 : shards ? 0.068 : 0.042
      const twist = shards ? i + 6 * p : a
      spark(c, k, X, Y, Z, width * b, (soft ? 0.129 : 0.179) * b, twist)
      if (soft || i % 4 === 1) spark(accent, k * 0.72, X, Y, Z, 0.043, 0.112, twist + 1.571)
    }
  }

  function release(enemy, age) {
    const p = quiet ? 0.48 : age
    const u = 1 - (1 - p) ** 3
    const fade = saturate((1 - age) * 1.72) * (quiet ? 0.49 : 1)
    const rotation = quiet ? 0 : p * TAU
    switch (style) {
      case "trident": {
        // Three converging water lances thrust from the guard's right.
        for (let n = -1; n <= 1; n++) {
          start(n === 0 ? accent : primary, fade)
          for (let i = 0; i <= 16; i++) {
            const t = i / 16,
              w = sin(t * PI) ** 0.65
            const a = t * 4.7 - rotation + n * 2.094
            const r = 0.064 + 0.263 * (1 - t)
            point(
              0.412 - 0.412 * t + sin(a) * r + n * 0.173,
              0.15 + t * 0.22 + cos(a) * r,
              0.293 + (2.41 - 0.244 * Math.abs(n)) * u * t,
              w * 0.093,
              w * 0.117 * cos(a),
              0,
              w,
            )
          }
        }
        orbit(primary, fade, 0.234, 0.22, 0.42 + u, 0.331 + 0.37 * u, 0.18, 0.144, -rotation, TAU, 0.061)
        cleave(u, fade, primary, 0.673, -0.066, 0.152, 0.32, 0.944, 1.355)
        break
      }
      case "orbit":
        for (let i = 0; i < 3; i++)
          orbit(
            i === 2 ? accent : primary,
            fade,
            0,
            0.05,
            0.43 + 0.51 * u,
            0.89 + 0.449 * u,
            i * 0.917 + 0.157,
            0.192,
            rotation + i * 2.14,
            4.95,
            0.089,
          )
        break
      case "whale":
        for (let i = 0; i < 3; i++) {
          const v = saturate(1.47 * p - i * 0.224)
          if (v > 0)
            orbit(
              i % 2 ? accent : primary,
              fade * (1 - v * 0.69),
              0,
              0.497 - i * 0.469 - 0.417 * v,
              0.22,
              0.627 + 1.85 * v,
              PI / 2 - 0.07 * i,
              0.067,
              0,
              TAU,
              0.093,
            )
        }
        resonance(primary, fade, 0, 0, 0.684 + 2.1 * u, u, 0.129)
        break
      case "lock":
      case "parasol": {
        const parasol = style === "parasol"
        const count = parasol ? 12 : 8,
          r = 0.686 + u * 0.714
        for (let j = 0; j < count; j++) {
          const a = (TAU * j) / count + rotation * (parasol ? 0.31 : -0.19)
          start(j % 2 ? primary : accent, fade)
          for (let i = 0; i <= 8; i++) {
            const t = i / 8,
              b = a + t * (parasol ? 0.692 : 0.246),
              v = t * r + 0.198
            const width = (parasol ? 0.119 : 0.097) * sin(PI * t)
            point(
              sin(b) * v,
              cos(b) * v + (parasol ? 0.26 : 0),
              0.648 + u * 0.802 - 0.451 * t,
              width * cos(b),
              -width * sin(b),
              0.024,
              sin(PI * t),
            )
          }
        }
        orbit(
          primary,
          fade,
          0,
          parasol ? 0.26 : 0,
          0.197 + u * 0.817,
          r + 0.194,
          0.067,
          0.11,
          rotation,
          TAU,
          0.101,
          parasol ? 0.049 : 0,
        )
        break
      }
      case "club":
        cleave(u, fade, primary, 1.27, 0.23, 0.414, 0.291, 1.74, 1.726, -1)
        cleave(u, fade, accent, 1.32, 0.116, 0.392, 0.354, 1.617, 1.64, -1)
        resonance(primary, fade, 0, 1.117, 0.286 + u * 1.16, u, 0.126)
        break
      case "island":
      case "spore": {
        const fruit = style === "spore"
        for (const s of sides) {
          const x = s * (1.02 - 0.66 * u)
          cleave(
            u,
            fade,
            s > 0 ? primary : accent,
            s * (fruit ? 0.493 : -0.393),
            x,
            0.134,
            0.36,
            0.912,
            1.301,
            -s,
          )
          orbit(
            primary,
            fade,
            x,
            0.114,
            0.474 + u,
            0.334 + p * 0.463,
            0.381 * s,
            0.152,
            rotation,
            TAU,
            0.07,
            fruit ? 0.193 : 0,
          )
          flecks(p, fade, x, 0.091, 1.069, 10, 0.643)
        }
        break
      }
      case "scarf":
        cleave(u, fade, primary, 0.423, 0, -0.141, 0.236, 1.172, 1.151)
        cleave(u, fade, frost, -0.441, 0, 0.127, 0.261, 0.957, 1.106, -1)
        for (let i = 0; i < 3; i++)
          orbit(
            frost,
            fade,
            0,
            0.306 - i * 0.241,
            0.061,
            0.449 + 0.83 * u,
            0.973,
            0.113,
            rotation + 2 * i,
            2.433,
            0.043,
          )
        break
      case "scallop":
        for (let i = 0; i < 4; i++)
          orbit(
            i % 2 ? accent : primary,
            fade,
            0,
            -0.488 + 0.218 * i,
            0.152,
            0.766 + u * (0.72 - 0.123 * i),
            1.242 + 0.209 * i,
            0.236,
            rotation + i * 0.53,
            4.71,
            0.109,
            0.069,
          )
        break
      case "antler":
        for (const s of sides) {
          cleave(u, fade, primary, s * 0.68, 0.897 * s, 0.426, 0.34, 1.434, 1.971, -s)
          for (let j = 0; j < 3; j++) {
            start(j % 2 ? accent : primary, fade)
            for (let i = 0; i <= 16; i++) {
              const t = i / 16
              point(
                s * (0.32 + 0.46 * j + 0.83 * t),
                0.862 + 0.429 * sin(t * PI) - 1.392 * t,
                1.31 - 4.46 * t * p,
                0.08,
                0.121,
                0,
                sin(t * PI) ** 0.49,
              )
            }
          }
        }
        break
      case "doe":
      case "rotor":
        for (const s of sides) {
          if (style === "doe") {
            cleave(u, fade, s > 0 ? primary : accent, s * 1.01, s * 0.464, 0.436, 0.11, 0.873, 1.239, -s)
            orbit(
              primary,
              fade,
              s * 0.569,
              0.649,
              0.328,
              0.384 + 0.321 * u,
              0.376 * s,
              0.122,
              rotation * s,
              4.48,
              0.084,
            )
          } else {
            start(primary, fade)
            for (let j = 0; j <= 24; j++) {
              const t = j / 24,
                a = t * 4.62 - rotation
              const r = 0.612 + 0.231 * p + 0.044 * sin(j * 4)
              point(
                s * (0.243 + 0.264 * t),
                0.037 + r * sin(a),
                r * cos(a) - 1.244 * t * p,
                0.138,
                0.047 * cos(a),
                0.078,
                sin(PI * t),
              )
            }
          }
          start(accent, fade)
          for (let i = 0; i <= 16; i++) {
            const t = i / 16
            point(
              s * (0.232 + 0.468 * t),
              -0.32 + 0.084 * sin(i * 3),
              0.334 - 2.05 * p * t,
              0.063,
              0.041,
              0,
              sin(t * PI),
            )
          }
        }
        break
    }
    if (!["spore", "island"].includes(style))
      flecks(p, fade, 0, style === "club" ? -0.819 : 0.159, 0.673, 14, enemy.boss ? 1.618 : 1.014)
  }

  function dive(enemy) {
    // The swoop has its own oscillator and contact window, independent
    // from the normal ranged shot the same character fires.
    const phase = enemy.motion * 1.7
    const approach = cos(phase) > 0,
      depth = Math.max(0, sin(phase)) ** 4
    if (depth < 0.021) return
    const jelly = style === "jelly"
    if (approach && depth < 0.72) warning(enemy, depth / 0.72, 1.66)
    const n = quiet ? 2 : jelly ? 6 : 4
    for (let j = 0; j < n; j++) {
      const a = (j * TAU) / n + (quiet ? 0 : phase * 1.35)
      start(j % 2 ? primary : accent, (quiet ? 0.31 : 0.74) * saturate(depth * 3))
      for (let i = 0; i <= 15; i++) {
        const t = i / 15
        const before = enemy.motion - t * 0.24
        const d = Math.max(0, sin(before * 1.7)) ** 4
        const angle = a + t * (jelly ? 1.432 : 2.714)
        const w = sin(t * PI) ** 0.45
        const radius = (jelly ? 0.653 : 0.728) + 0.243 * t
        const x = enemy.home.x + 1.9 * sin(before * 1.5 + seed) - origin.x
        const z = enemy.home.z + 0.8 * (game.eye.z - enemy.home.z) * d - origin.z
        const y = enemy.home.y + 0.7 * cos(before * 2 + seed) - 1.25 * d - origin.y
        sample(
          origin.x + x + cos(angle) * radius,
          origin.y + y + sin(angle) * radius,
          origin.z + z,
          0.116 * w * cos(angle),
          0.116 * w * sin(angle),
          0.055 * w,
          w,
        )
      }
    }
    if (depth >= 0.72) {
      const p = saturate(((phase % TAU) - 1.171) / 0.8)
      const k = (quiet ? 0.42 : 0.88) * sin(PI * p)
      if (jelly) orbit(primary, k, 0, -0.265, 0.182, 0.671 + p, 0.94, 0.111, 0, TAU, 0.103, 0.077)
      else for (const s of sides) cleave(p, k, primary, s * 0.821, 0, 0, 0, 1.088, 0.846, s)
      flecks(p, k, 0, -0.03, 0.384, 12, 0.69)
    }
  }
  function aim(x, z) {
    const d = Math.hypot(x, z)
    fx = d > 0.0001 ? x / d : 0
    fz = d > 0.0001 ? z / d : 1
  }
  function impact(hit) {
    const p = saturate(hit.age / 0.38),
      fade = (1 - p) ** 1.5 * (quiet ? 0.34 : 1)
    const prop = hit.kind === "prop"
    const r = prop ? 1.14 : 0.445
    // A player hit is recorded at eye position. Move the cut outward along
    // the attack line once, then leave it in the world as the player moves.
    let mark = hits.get(hit)
    if (!mark) {
      mark = hit.p.clone()
      const source = game.enemies.find((e) => e.id === hit.owner)
      if (!prop && source) {
        probe.subVectors(source.p, hit.p)
        mark.addScaledVector(probe, Math.min(0.84, 1.03 / Math.max(0.01, probe.length())))
      }
      hits.set(hit, mark)
    }
    origin = mark
    aim(game.eye.x - origin.x, game.eye.z - origin.z)
    flecks(p, fade, 0, 0, 0, prop ? 26 : 15, r)
    for (const s of sides) {
      const a = s * (0.389 + p * 0.461)
      start(s < 0 ? primary : accent, fade)
      for (let i = 0; i <= 12; i++) {
        const t = i / 6 - 1,
          u = t * r * (0.47 + p)
        const w = (1 - t * t) * 0.102
        point(u * cos(a), u * sin(a), t * t * 0.114, -w * sin(a), w * cos(a), 0, 1 - t * t)
      }
    }
  }

  return (world, camera, reducedMotionFlag) => {
    game = world
    if (!palette || game.shrine?.match) {
      ink.finish()
      return
    }
    quiet = !!reducedMotionFlag
    right.set(1, 0, 0).applyQuaternion(camera.quaternion)
    up.set(0, 1, 0).applyQuaternion(camera.quaternion)
    for (let i = 0; i < game.enemies.length; i++) {
      const enemy = game.enemies[i]
      if (enemy.role === "machine" && enemy.health && duel) {
        duel(enemy, quiet)
        continue
      }
      const settings = palette[enemy.role]
      if (!settings || !enemy.health || enemy.stun > 0 || enemy.stag || (enemy.role === "general" && enemy.phase !== 2))
        continue
      ;[style, primary, accent] = settings
      origin = enemy.p
      seed = i
      if (enemy.role === "drone") {
        aim(game.eye.x - origin.x, game.eye.z - origin.z)
        dive(enemy)
        continue
      }
      if (enemy.strike > 0) {
        let saved = history.get(enemy)
        if (
          !saved ||
          saved.serial !== enemy.attackSerial ||
          game.time < saved.time ||
          game.time - saved.time > 0.5
        ) {
          const target = enemy.attackAim || enemy.aim || game.eye
          aim(target.x - origin.x, target.z - origin.z)
          saved = { fx, fz, serial: enemy.attackSerial, time: game.time, origin: origin.clone() }
          history.set(enemy, saved)
        }
        fx = saved.fx
        fz = saved.fz
        if (enemy.role !== "dog" && enemy.role !== "general") origin = saved.origin
        release(enemy, 1 - enemy.strike)
      } else if (enemy.cooldown < enemy.wind) {
        const target = enemy.turn || enemy.role === "dog" || enemy.boss ? enemy.aim : game.eye
        aim(target.x - origin.x, target.z - origin.z)
        warning(enemy, saturate(1 - enemy.cooldown / enemy.wind), enemy.boss ? 4 : game.classic ? 2.35 : 2.85)
      }
    }
    for (const hit of game.attackHits || []) {
      const settings = palette[hit.role]
      if (!settings || hit.age >= 0.38 || (hit.ammo && hit.ammo !== "melee")) continue
      ;[style, primary, accent] = settings
      seed = Number(hit.owner) || 0
      impact(hit)
    }
    ink.finish()
  }
}
