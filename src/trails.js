// A single dynamic draw for lit cores, tapered streamers and sparks.
// alpha is premultiplied, with a small additive component for the halo.
// Local particle time follows the shot, including the 25 ms release hold.
import * as T from "three"
import { V, sin, cos, tau, sides } from "./workshop.js"
const hot = new T.Color(0xfff7ce)
export function batch(parent, limit = MOBILE ? 1600 : 3000) {
  const geometry = new T.BufferGeometry()
  const data = new Float32Array(limit * 4 * 10),
    idx = new Uint16Array(limit * 6)
  for (let i = 0; i < limit; i++) {
    const k = i * 4
    idx.set([k, k + 1, k + 2, k + 2, k + 1, k + 3], i * 6)
  }
  const buf = new T.InterleavedBuffer(data, 10).setUsage(T.DynamicDrawUsage)
  geometry.setIndex(new T.BufferAttribute(idx, 1))
  geometry.setAttribute("position", new T.InterleavedBufferAttribute(buf, 3, 0))
  geometry.setAttribute("tex", new T.InterleavedBufferAttribute(buf, 3, 3))
  geometry.setAttribute("tint", new T.InterleavedBufferAttribute(buf, 4, 6))
  const mesh = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader: `
      attribute vec3 tex;
      attribute vec4 tint;
      varying vec3 local;
      varying vec4 pigment;
      void main(){
        local=tex;
        vec4 p=modelViewMatrix*vec4(position,1.);
        pigment=vec4(tint.rgb,tint.a*smoothstep(.12,.66,-p.z));
        gl_Position=projectionMatrix*p;
      }`,
      fragmentShader: `
      varying vec3 local;
      varying vec4 pigment;
      void main(){
        float d=local.x*local.x;
        // Negative mode is a short, hot filament. Keep a coloured edge even at peak emission.
        if(local.z<-.5) {
          float falloff=max(0.,1.-d);
          float spine=exp2(-26.*d);
          float a=clamp(pigment.a*(spine*.72+falloff*falloff*.55),0.,1.);
          vec3 c=mix(pigment.rgb,vec3(1.,.978,.85),local.z< -1.5 ? 0. : .66*spine);
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
          gl_FragColor*=vec4(vec3(a),a*.81);
          return;
        }
        if(local.z>.5)d+=local.y*local.y;
        float life=max(0.,1.-d);
        float core=exp2(-32.*d);
        float glow=life*life*life;
        if(local.z>1.5){
          float crossRay=1.-min(abs(local.x),abs(local.y));
          core+=pow(crossRay,21.)*life;
        }
        float heat=clamp(core,0.,1.);
        float alpha=pigment.a*(glow*.41+.59*heat);
        vec3 dye=mix(pigment.rgb,vec3(1.,.933,.81),heat*.6);
        gl_FragColor=vec4(dye,1.);
        #include <colorspace_fragment>
        gl_FragColor*=vec4(vec3(alpha),alpha*.74);
      }`,
    }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = 5
  parent.add(mesh)
  let head = 0
  const right = V(),
    up = V(),
    across = V(),
    line = V(),
    ray = V(),
    eye = V()
  function vertex(p, s, w, u, v, mode, color, light, off = 0) {
    data[head++] = p.x + s.x * w + up.x * off
    data[head++] = p.y + s.y * w + up.y * off
    data[head++] = p.z + s.z * w + up.z * off
    data[head++] = u
    data[head++] = v
    data[head++] = mode
    data[head++] = color.r
    data[head++] = color.g
    data[head++] = color.b
    data[head++] = light
  }
  function flare(p, r, color, light, star = false) {
    if (head >= data.length || light < 0.008 || r < 0.001) return
    const mode = star ? 2 : 1
    vertex(p, right, -r, -1, -1, mode, color, light, -r)
    vertex(p, right, r, 1, -1, mode, color, light, -r)
    vertex(p, right, -r, -1, 1, mode, color, light, r)
    vertex(p, right, r, 1, 1, mode, color, light, r)
  }
  function strip(p, q, w, end, color, light, fade = light, mode = 0) {
    if (head >= data.length || light < 0.008) return
    across.crossVectors(line.subVectors(p, q), ray.subVectors(p, eye)).normalize()
    vertex(p, across, -w, -1, 0, mode, color, light)
    vertex(p, across, w, 1, 0, mode, color, light)
    vertex(q, across, -end, -1, 1, mode, color, fade)
    vertex(q, across, end, 1, 1, mode, color, fade)
  }
  return {
    right,
    up,
    eye,
    strip,
    spark: (p, q, w, end, c, alpha, tail = 0) => strip(p, q, w, end, c, alpha, tail, -1),
    flare,
    start(camera) {
      head = 0
      eye.copy(camera.position)
      right.set(1, 0, 0).applyQuaternion(camera.quaternion)
      up.set(0, 1, 0).applyQuaternion(camera.quaternion)
    },
    finish() {
      mesh.visible = head > 0
      if (!head) return
      geometry.setDrawRange(0, (head / 40) * 6)
      buf.clearUpdateRanges()
      buf.addUpdateRange(0, head)
      buf.needsUpdate = true
    },
  }
}

export function flights(parent) {
  const pass = batch(parent),
    { right, up, eye, strip, flare } = pass
  const a = V(),
    b = V(),
    q = V(),
    start = V(),
    radial = V()
  let simple = false
  function arc(p, x, y, r, phase, angle, w, color, alpha, n = 12, flareEnd = false) {
    for (let j = 0; j <= n; j++) {
      const u = j / n,
        t = phase + u * angle
      b.copy(p)
        .addScaledVector(x, r * cos(t))
        .addScaledVector(y, r * sin(t))
      if (j) strip(a, b, w * (1 - u * 0.75), w * (1 - u * 0.84), color, alpha * (1 - u * 0.75))
      else if (flareEnd) flare(b, w * 3.1, color, alpha, true)
      a.copy(b)
    }
  }
  function charge(p, art, scale, wind, strike, time) {
    const { a: A, b: B, shape } = art
    const burst = strike > 0,
      k = burst ? strike : wind
    const size = scale * (burst ? 1.23 - strike * 0.99 : 0.8 - wind * 0.49)
    const n =
      shape === "frost"
        ? 6
        : shape === "bud" || shape === "string"
          ? 5
          : shape === "slug" || shape === "brush"
            ? 2
            : 3
    const light = simple ? 0.54 : 0.95
    flare(p, scale * (0.15 + k * 0.63), A, k * light, true)
    for (let j = 0; j < n; j++) {
      const d = (j * tau) / n + time * (simple ? 0.3 : 2.4),
        color = j % 2 ? B : A
      if (burst) {
        a.copy(p)
          .addScaledVector(right, size * cos(d))
          .addScaledVector(up, size * sin(d))
        b.copy(p).lerp(a, 0.42)
        strip(b, a, 0.049, 0.004, color, k * light)
        flare(a, 0.115, B, k * light, true)
      } else {
        arc(p, right, up, size, d, (tau / n) * 0.68, 0.043 * scale, color, light * k, 8, true)
        if (!simple) {
          a.copy(p)
            .addScaledVector(right, (size + 0.07) * cos(d))
            .addScaledVector(up, (size + 0.07) * sin(d))
          b.copy(p).lerp(a, 1.46)
          strip(a, b, 0.036, 0.003, B, light * k, 0)
        }
      }
    }
  }
  const tracks = new WeakMap()
  function wake(round, art, r, t, x, y, dir, held, owner, boost) {
    const { a: A, b: B, shape: k } = art,
      { p, ammo } = round
    const light = simple ? 0.61 : 1,
      fly = round.velocity.length()
    const len = held
      ? Math.min(0.29, 2 * r)
      : Math.min(0.14 + (t - (round.turnAt || 0)) * fly, art.wake * boost)
    let path = tracks.get(round)
    if (!path) {
      path = { points: Array.from({ length: MOBILE ? 5 : 9 }, () => V()), count: 0 }
      tracks.set(round, path)
    }
    const sample = path.points[0]
    if (
      path.turn !== round.reflected ||
      path.time > t ||
      sample.distanceToSquared(p) > 16 ||
      held !== path.held
    ) {
      path.count = 0
      path.turn = round.reflected
      path.held = held
    }
    path.time = t
    if (!path.count || sample.distanceToSquared(p) > 0.016) {
      const point = path.points.pop()
      point.copy(p)
      path.points.unshift(point)
      path.count = Math.min(path.count + 1, path.points.length)
    }
    if (!held && fly > 0.02 && path.count > 1) {
      a.copy(p)
      for (let j = 0; j < path.count; j++) {
        b.copy(path.points[j])
        const f = 1 - b.distanceTo(p) / len
        if (f <= 0) break
        if (a.distanceToSquared(b) > 0.0001) strip(a, b, r * 0.16 * f, 0.004, A, 0.74 * f, 0.3 * f)
        a.copy(b)
      }
    }
    if (held && p.distanceToSquared(eye) < 36) {
      for (let i = 1; i < 5; i++) {
        b.copy(p)
          .addScaledVector(dir, -r * (1 + i * 0.41))
          .addScaledVector(x, r * 0.29 * sin(i * 2.4 + t))
        flare(b, r * (0.38 - i * 0.043), i % 2 ? A : B, 0.65)
      }
    }
    if (!round.hostile) {
      if (round.reflected) {
        b.copy(p).addScaledVector(dir, -len)
        strip(p, b, r * 0.32, 0.005, hot, light * 0.96, 0)
        arc(p, x, y, r * 1.27, t * 11, 4.4, 0.018, hot, light, 12, true)
        flare(p, r * 2.28, hot, 0.47)
        return
      }
      if (held) {
        if (p.distanceToSquared(eye) < 20) arc(p, x, y, r * 1.18, 0.1, 6.25, 0.005, B, 0.79, 16)
      } else {
        b.copy(p).addScaledVector(dir, -len)
        strip(p, b, 0.041, 0.008, A, light, 0)
      }
      flare(p, r * 2.69, A, 0.79)
      return
    }
    const wave = ammo === "wave"
    const electric = k === "volt" || k === "fork",
      silk = k === "spindle" || k === "knot" || k === "pearl"
    const heat = k === "lantern" || k === "pod",
      ink = k === "brush",
      straight = k === "slug" || k === "reed" || k === "string"
    const petals = k === "bud" || k === "spore"
    const phase = t * art.spin * 1.9 + (round.id % 7)
    if (owner) {
      // A live cable sags towards the floor. It vanishes with the caster.
      a.copy(p)
      for (let j = 1; j <= 12; j++) {
        b.copy(p).lerp(owner, j / 12)
        b.y -= Math.min(0.41, p.distanceTo(owner) * 0.065) * sin((j * Math.PI) / 12)
        strip(a, b, k === "barb" ? 0.035 : 0.019, 0.025, j % 2 || k === "spindle" ? A : B, 0.79)
        a.copy(b)
      }
    }
    q.copy(p).addScaledVector(dir, r * 0.54)
    flare(q, r * 2.08, A, light * (k === "lantern" ? 0.19 : 0.56))
    if (!wave && k !== "lantern") flare(q, r * 1.04, B, 0.65, true)
    if (held || fly < 0.02) return
    const n = wave ? 5 : straight ? 1 : k === "prism" || silk ? 3 : 2
    const m = simple ? 5 : straight ? 4 : 11
    for (let i = 0; i < n; i++) {
      const color = i % 2 ? B : A
      let last = 0
      for (let j = 0; j <= m; j++) {
        const u = j / m,
          f = 1 - u
        const s = phase + (i * tau) / n + u * (silk ? 3.3 : electric ? 18 : 6)
        const amp = wave
          ? 0
          : straight
            ? 0.21
            : electric
              ? 0.58 + 0.32 * sin(95 * s)
              : silk
                ? 0.54
                : heat
                  ? 0.48 * f
                  : ink
                    ? 0.34
                    : 0.77
        b.copy(p).addScaledVector(dir, -u * len)
        if (wave)
          b.addScaledVector(x, r * (i - 2) * 1.37 * (1 - 0.38 * u)).addScaledVector(
            y,
            r * sin(phase + i + u * 4) * u,
          )
        else b.addScaledVector(x, r * amp * cos(s)).addScaledVector(y, r * amp * sin(s))
        if (heat) b.y += u * u * 0.44
        const w = r * (heat ? 0.65 : ink ? 0.78 : silk ? 0.17 : wave ? 0.32 : 0.24) * (0.13 + f)
        if (j) strip(a, b, last, w, color, light * (1 - (j - 1) / m), light * f)
        if (j && j % 3 === i % 3 && !simple) {
          q.copy(b)
            .addScaledVector(y, r * (sin(s * 2.1) + 0.08))
            .addScaledVector(x, r * cos(s * 2.91))
          if (petals || ink) {
            start
              .copy(q)
              .addScaledVector(dir, -r * 0.71)
              .addScaledVector(y, r * 0.3)
            strip(q, start, r * 0.26, 0.001, i ? A : B, f)
          } else flare(q, r * (heat ? 0.55 : 0.37), i ? A : B, f, !heat)
        }
        a.copy(b)
        last = w
      }
    }
    if ((k === "vial" || k === "sun" || k === "orbit" || k === "frost") && !simple) {
      for (let i = 0; i < 2; i++) {
        q.copy(p).addScaledVector(dir, -len * (0.24 + 0.35 * i))
        arc(
          q,
          x,
          y,
          r * (1 + i * 0.23),
          phase + 3 * i,
          k === "vial" ? 6.22 : 3.85,
          0.017,
          B,
          0.74 - i * 0.17,
          14,
          true,
        )
      }
    }
  }
  function collision(hit, art) {
    const u = hit.age / 0.45
    if (u >= 1) return
    const { a: A, b: B, shape: k } = art
    const big = hit.ammo === "rocket",
      shell = hit.ammo === "shell"
    if (["reflect", "block", "intercept", "ground", "prop"].includes(hit.kind) || big) return
    const size = (big ? 1.47 : shell ? 0.73 : 1.02) * Math.min(1, eye.distanceTo(hit.p) * 0.68)
    const n = simple ? 6 : k === "frost" ? 18 : big ? 21 : shell ? 10 : 14
    const radius = size * (1 - (1 - u) ** 3)
    const fade = (1 - u) * (simple ? 0.59 : 1)
    const fire = k === "lantern" || k === "pod",
      flower = k === "bud" || k === "spore"
    const sharp = k === "volt" || k === "slug" || k === "reed" || k === "prism"
    flare(hit.p, size * (0.33 + u * 1.9), A, fade, true)
    if (!simple && (big || hit.kind === "intercept" || k === "pearl")) {
      arc(hit.p, right, up, radius * 0.87, 0, tau, size * 0.048, hit.kind === "intercept" ? hot : B, fade, 24)
    }
    for (let j = 0; j < n; j++) {
      const theta = (tau * j) / n + (hit.owner % 7) + u * (flower ? 1.4 : 0.25)
      const l = radius * (0.6 + 0.44 * sin(j * 29.23))
      radial.copy(right).multiplyScalar(cos(theta)).addScaledVector(up, sin(theta))
      radial.z += 0.44 * sin(j * 14)
      a.copy(hit.p).addScaledVector(radial, l)
      a.y += (fire ? 0.8 : -0.63) * u * u
      b.copy(a).addScaledVector(radial, -l * (sharp ? 0.62 : flower ? 0.39 : 0.22))
      strip(
        a,
        b,
        size * (flower ? 0.095 : 0.012),
        size * (sharp ? 0.063 : 0.025),
        j % 2 ? B : A,
        fade,
        fade * 0.4,
      )
      if (!simple) flare(a, size * (fire ? 0.17 : 0.085), j % 2 ? A : B, fade, !fire)
    }
  }
  return {
    start(camera, reduced) {
      pass.start(camera)
      simple = reduced
    },
    sight(origin, target, art, wind) {
      const glint = (wind - 0.1) / 0.9
      flare(origin, 0.12 + 0.28 * glint, art.a, glint * 0.96, true)
      if (wind < 0.66 || simple) return
      a.copy(origin).lerp(target, 0.88)
      strip(origin, a, 0.014, 0.007, art.a, 0.42, 0.01)
      arc(origin, right, up, 0.24 * (1.16 - wind), 0, tau, 0.01, hot, 0.83, 16)
    },
    finish: pass.finish,
    wake,
    charge,
    collision,
  }
}
