// Bounded batches shared by every impact in the scene.
import { fieldParticles } from "./powerParticles.js"
import { debris } from "./ejecta.js"
import { strikes } from "./impactStrokes.js"
import * as T from "three"
import { batch } from "./trails.js"
import { grid, V, sin, cos, group } from "./workshop.js"
import { surface, contact, waterY } from "./contact.js"
import { locate } from "./forms.js"
const C = (hex) => new T.Color(hex)
const library = {
  // flash, fragment, lifetime, spread, thickness
  metal: [0xffbd57, 0x9a653a, 0.42, 0.18, 0.42],
  shell: [0xffffea, 0xb1b7de, 0.58, 0.85, 0.35],
  wet: [0x8afaff, 0x3b91ac, 0.45, 0.44, 0.7],
  leaf: [0xffdf69, 0xc88338, 0.76, 0.78, 0.18],
  paper: [0xffe9a2, 0xefcca1, 0.76, 0.43, 0.06],
  silk: [0xfe879c, 0x95273c, 0.62, 0.28, 0.08],
  ink: [0x928ac7, 0x211631, 0.53, 0.46, 0.48],
  snow: [0xe3f9ff, 0xddecff, 0.78, 0.97, 0.65],
  coal: [0xff7332, 0x392d42, 0.67, 0.45, 0.47],
  mirror: [0x96fcff, 0x719bbe, 0.62, 0.63, 0.06],
  water: [0xacefff, 0x59bfdf, 0.46, 0.36, 0.51],
  stone: [0xf2d9b5, 0x877884, 0.53, 0.87, 0.79],
  wood: [0xffbf7a, 0x965332, 0.51, 0.23, 0.19],
}
for (const value of Object.values(library)) {
  value[0] = C(value[0])
  value[1] = C(value[1])
}
const gold = C(0xffdc82),
  cold = C(0x81edff),
  hot = C(0xff7727),
  white = C(0xfff7ee),
  purple = C(0xd674ff)
function hazeAtlas() {
  const size = MOBILE ? 48 : 96,
    data = new Uint8Array(size * size * 8)
  for (let i = 0; i < 8; i++)
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const u = (2 * x) / size - 1,
          v = (2 * y) / size - 1,
          f = i / 7
        const offset = 0.11 * sin(v * 8 + f * 4) + 0.05 * cos(17 * u - 5 * v)
        const d = Math.hypot(u + offset, v + 0.08 * cos(u * 12 - 4 * f))
        const fog = Math.max(0, 1 - d) ** 1.6 * (0.86 + 0.14 * sin(11 * v - 3 * u + sin(21 * u + f * 5)))
        data[i * size + x + y * size * 8] = Math.round(
          255 * fog * Math.min(1, 7 * (1 - Math.max(Math.abs(u), Math.abs(v)))),
        )
      }
  const map = new T.DataTexture(data, size * 8, size, T.RedFormat)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
function clouds(root) {
  const g = new T.PlaneGeometry(),
    data = new T.InstancedBufferAttribute(new Float32Array(96), 2)
  g.setAttribute("frame", data)
  const map = hazeAtlas()
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { mask: { value: map } },
    vertexShader: `attribute vec2 frame;varying vec3 cell;varying vec3 dye;
 void main(){cell=vec3((uv.x+frame.x)/8.,uv.y,frame.y);dye=instanceColor;
 gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform sampler2D mask; varying vec3 cell; varying vec3 dye;
 void main(){gl_FragColor=vec4(dye,cell.z*texture2D(mask,cell.xy).r);
 #include <colorspace_fragment>
 }`,
  })
  mat.addEventListener("dispose", () => map.dispose())
  const mesh = new T.InstancedMesh(g, mat, 48)
  mesh.frustumCulled = false
  root.add(mesh)
  return mesh
}
const direction = V(0, 1, 0)
function density(m, quiet, foot, dist, death) {
  if (quiet) return m === "metal" && !foot ? 1 : 3
  if (dist > 225) return 4
  if (foot) return 6
  if (m === "wet" || m === "ink") return MOBILE ? 11 : 17
  if (m === "metal") return death ? 9 : 4
  if (death) return MOBILE ? 12 : 19
  return MOBILE ? 7 : 11
}
export function matter(parent) {
  const root = group(parent),
    lines = batch(root),
    impact = strikes(lines),
    field = fieldParticles(lines),
    grains = debris(root, lines),
    mist = clouds(root),
    { strip, flare } = lines
  const geo = grid(4, 4, (u, v) => [
    (u - 0.5) * (0.91 - 0.69 * v),
    v - 0.45,
    0.26 * sin(u * 3.14) - 0.36 * cos(v * 4.5),
  ])
  const chips = new T.InstancedMesh(
    geo,
    new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.38, metalness: 0.18 }),
    MOBILE ? 80 : 160,
  )
  chips.frustumCulled = false
  root.add(chips)
  const a = V(),
    b = V(),
    d = V(),
    x = V(),
    y = V(),
    color = C(0),
    pose = new T.Object3D(),
    queue = [],
    paths = new WeakMap()
  function puff(camera, p, r, c, t, alpha) {
    if (t > 1 || mist.count >= 48) return
    const i = mist.count++
    pose.position.copy(p)
    pose.scale.set(r, r * 1.24, 1)
    pose.quaternion.copy(camera.quaternion)
    pose.rotateZ(t * 1.25)
    pose.updateMatrix()
    mist.setMatrixAt(i, pose.matrix)
    mist.setColorAt(i, c)
    mist.geometry.attributes.frame.setXY(i, Math.min(7, Math.floor(t * 8)), alpha * (1 - t) ** 1.6)
  }
  function movement(g, who) {
    const p = who.p || g.eye,
      height = who.high ?? g.height
    const foot = g.ground(p)
    let prev = paths.get(who)
    if (!prev) {
      prev = { pos: p.clone(), step: 0, attack: who.attackSerial, epoch: g.worldEpoch }
      paths.set(who, prev)
    }
    const span = prev.pos.distanceTo(p)
    prev.pos.copy(p)
    if (prev.epoch !== g.worldEpoch || span > 1.45) {
      prev.epoch = g.worldEpoch
      prev.step = 0
      return
    }
    if (who.strike && prev.attack !== who.attackSerial) {
      prev.attack = who.attackSerial
      if (g.chapter === 1 && who.role === "rifle") {
        for (const s of [-1, 1]) {
          a.set(s * 0.31, 0.55, -0.41)
            .applyAxisAngle(direction, Math.atan2(g.eye.x - p.x, g.eye.z - p.z))
            .add(p)
          contact(g, "vent", a, "metal", who)
        }
      }
      if (g.chapter === 0 && who.role === "hammer") {
        a.copy(p).sub(g.eye).setY(0).setLength(1.67).add(p)
        contact(g, "wake", a, "wet", who)
      }
    }
    if (who.fly || span < 0.001 || Math.abs(p.y - height - foot) > 0.12) return
    prev.step += span
    if (prev.step < (who.role === "dog" ? 0.61 : 1.57)) return
    prev.step = 0
    const mat = surface(g, p)
    if (!["snow", "water"].includes(mat) && who.role !== "dog" && who.role !== "hammer") return
    a.set(p.x, foot + 0.038, p.z)
    contact(g, "step", a, mat, who, direction, who.role === "hammer" ? 0.79 : 0.36)
  }
  return (g, camera, quiet) => {
    root.visible = !g.shrine.match && !g.noCosmetics
    if (!root.visible) return
    lines.start(camera)
    field(g, quiet)
    chips.count = mist.count = grains.drops.count = grains.grit.count = 0
    if (!quiet && !g.classic) {
      movement(g, g.player)
      for (const e of g.enemies) if (e.health) movement(g, e)
    }
    const storm = g.storm
    if (g.thunder && storm.reflected && storm.flash > 0.26) {
      const t = (0.45 - storm.flash) / 0.19
      const start = storm.reflectedBy === "player" ? g.eye : storm.reflectedBy?.p
      if (start) {
        a.copy(start).lerp(storm.at, Math.max(0, t * 1.41 - 0.4))
        b.copy(start).lerp(storm.at, Math.min(1, t * 1.41))
        strip(b, a, 0.118, 0.018, cold, 1, 0.2)
        flare(b, 0.32, white, 1, true)
      }
    }
    for (const e of g.enemies) {
      if (!e.health || e.stun) continue
      if (e.role === "rifle" && g.chapter === 1 && e.strike > 0.76 && locate(e, a)) {
        b.subVectors(e.attackAim, e.p).normalize().multiplyScalar(0.42).add(a)
        strip(a, b, 0.169, 0.002, gold, (e.strike - 0.76) * 4, 0)
      }
      if (e.role === "general" && !quiet && locate(e, a)) {
        const u = (e.motion * 1.13) % 1
        a.y += 0.116 * u
        a.z += 0.33 * u
        puff(camera, a, 0.18 + 0.62 * u, white, u, 0.53)
      }
      if (e.role === "driver" && e.phase === 2 && e.cooldown < e.wind) {
        const t = 1 - e.cooldown / e.wind
        for (const s of [-1, 1]) {
          a.set(s * (1.59 - t), 1.48 + (1 - t) * 0.31, -0.36)
            .applyAxisAngle(direction, Math.atan2(g.eye.x - e.p.x, g.eye.z - e.p.z))
            .add(e.p)
          for (let j = 1; j < 7; j++) {
            b.copy(a).lerp(e.p, 1 / (7 - j))
            b.x += 0.077 * sin(e.motion * 11 + j * 7)
            strip(a, b, 0.031, 0.009, cold, 0.44 * t)
            a.copy(b)
          }
        }
      }
    }
    // Fill the finite buffers with urgent cues first. Distant debris is expendable.
    for (let tier = 0; tier < 3; tier++)
      for (let i = g.sparks.length - 1; i >= 0; i--) {
        const fx = g.sparks[i]
        if ((fx.priority ? 0 : fx.p.distanceToSquared(g.eye) < 144 ? 1 : 2) === tier) queue.push(fx)
      }
    for (const f of queue) {
      const { kind: k, normal: n, p, material: m, strength: s, age: t } = f
      const [light, base, life, width, thickness] = library[m]
      const dist = p.distanceToSquared(g.eye)
      if (dist > 1100) continue
      const blink = Math.max(0, g.timing.now - f.at),
        death = k === "kill" || k === "blast" || k === "break"
      const foot = k === "dash" || k === "step" || k === "land" || k === "lift" || k === "wake"
      const power = death ? 1.45 : 1
      const scale = s * power * (quiet ? 0.63 : 1)
      const heat = k === "blast" || f.power === 4
      const hue =
        k === "fan"
          ? purple
          : k === "white"
            ? white
            : heat
              ? hot
              : k === "weak" || k === "switch"
                ? gold
                : k === "guard"
                  ? cold
                  : light
      const size = scale * (k === "weak" ? 0.48 : k === "guard" ? 0.19 : 0.29)
      x.crossVectors(n, direction)
      if (x.lengthSq() < 0.001) x.set(1, 0, 0)
      x.normalize()
      y.crossVectors(n, x).normalize()
      if (k === "vent") {
        a.copy(p)
        a.y += t * 0.84
        puff(camera, a, 0.151 + t * 0.89, white, t / 0.43, 0.68)
        continue
      }
      if (impact.defense(f, blink, quiet)) continue
      if (m === "metal" && !foot) impact.metal(f, x, y, Math.min(1.39, s * power) * (quiet ? 0.67 : 1), quiet)
      if (m === "water" && (foot || k === "scuff") && t < 0.5) {
        let connected = false
        for (let j = 0; j <= 20; j++) {
          const angle = 0.314159 * j,
            radius = (0.089 + 0.97 * t) * s
          b.set(p.x + cos(angle) * radius, 0, p.z + sin(angle) * radius)
          b.y = waterY(g, b) + 0.027
          if (g.ground(b) > b.y) {
            connected = false
            continue
          }
          if (connected) strip(a, b, 0.019, 0.014, cold, (1 - 2 * t) * 0.62)
          a.copy(b)
          connected = true
        }
      }
      if (!foot) {
        const u = Math.min(1, blink / 0.144)
        flare(p, size * (1.21 - u), hue, 1 - u, true)
        if (f.blade || k === "guard" || k === "weak" || death) {
          d.copy(x)
            .multiplyScalar(f.side || 1)
            .addScaledVector(y, f.blade ? 0.47 : 0.06)
            .normalize()
          const reach = size * (f.blade ? (k === "dashCut" ? 3.4 : 2.31) : 1.31)
          for (const side of [-1, 1]) {
            a.copy(p).addScaledVector(d, side * reach * (0.52 + u))
            strip(p, a, 0.042 * scale, 0.003, hue, 1 - u, 0)
            if (k === "weak") {
              a.copy(p).addScaledVector(y, side * reach * 0.88)
              strip(p, a, 0.035, 0.002, white, 1 - u, 0)
            }
          }
        }
      }
      if (t > life * power || (dist > 361 && foot)) continue
      if (dist < 361) grains.mist(f, x, y, scale, quiet, foot)
      if (
        !quiet &&
        dist < 260 &&
        (["stone", "snow", "leaf", "coal", "paper", "wood"].includes(m) || k === "blast")
      ) {
        a.copy(p).addScaledVector(n, 0.11 * scale)
        a.y += t * 0.44
        puff(
          camera,
          a,
          (0.42 + t * 1.7) * scale,
          k === "blast" ? hot : base,
          t / (power * life),
          foot ? 0.43 : 0.77,
        )
        if (t < 0.38 && dist < 140)
          for (let i = 0; i < (MOBILE ? 2 : 4); i++) {
            const angle = f.seed + i * 2.4,
              offset = (0.026 + 0.83 * t) * scale
            a.copy(p)
              .addScaledVector(n, offset * 0.83)
              .addScaledVector(x, cos(angle) * offset)
              .addScaledVector(y, sin(angle) * offset)
            a.y += t * (m === "snow" ? 0.19 : 0.71)
            puff(
              camera,
              a,
              (0.23 + t * (1.22 + 0.37 * cos(angle))) * scale,
              k === "blast" ? hot : base,
              t / 0.38,
              foot ? 0.23 : 0.39,
            )
          }
      }
      const count = density(m, quiet, foot, dist, death)
      for (let j = 0; j < count; j++) {
        const r = sin(f.seed + j * 48.712),
          q = cos(13.3 * j + f.seed),
          u = t / (life * power * (0.69 + 0.31 * r))
        if (u >= 1) continue
        const spark = m === "coal" || heat
        const liquid = m === "wet" || m === "water" || m === "ink"
        const lightFiber = m === "leaf" || m === "paper" || m === "silk"
        const speed = scale * (spark ? 4.9 : liquid ? 4.6 : lightFiber ? 3.93 : 3.38) * (0.79 + 0.26 * q)
        const theta = f.seed + j * 2.4
        d.copy(n)
          .multiplyScalar(0.8 + 0.27 * r)
          .addScaledVector(x, cos(theta) * 0.8)
          .addScaledVector(y, sin(theta) * 0.75)
        if (f.incoming && !foot) d.addScaledVector(f.incoming, -0.15)
        if (f.blade) d.addScaledVector(x, 0.73 * f.side)
        if (liquid) d.y += 0.19 + r * 0.092
        d.multiplyScalar(speed)
        a.copy(p).addScaledVector(d, (t + 0.007) / (1 + t * (lightFiber ? 2.55 : 1.67)))
        if (lightFiber) {
          a.x += 0.21 * t * sin(13 * t + theta)
          a.y += 0.23 * t * cos(9 * t + theta)
        }
        a.y += f.vertical + 0.31 * t + (k === "lift" ? 0.81 * t : 0)
        if (m === "water") a.y += Math.max(0, waterY(g, p) - p.y)
        if (foot && a.y < p.y) continue
        if (liquid) {
          grains.bead(a, d, f, scale, u, q)
        } else if ((m === "stone" || m === "snow" || m === "coal") && j % 3 !== 1) {
          grains.pebble(a, f, scale, u, r, q, theta, base)
        } else if (spark && j % 3 !== 1) {
          b.copy(a).addScaledVector(d, -0.045 * (1 - u))
          b.y -= 0.034 * f.vy
          lines.spark(a, b, scale * 0.019 * (1 - u), 0.002, hue, 1 - u, 0.09)
        } else if (chips.count < chips.instanceMatrix.count) {
          pose.position.copy(a)
          pose.rotation.set(q + t * (5 + 6 * r), r * 4 + t * (9 + 3 * q), theta + 4 * t)
          if (lightFiber) pose.rotation.z += sin(11 * t + q) * 0.52
          if (m === "mirror" && q > 0.32)
            flare(a, 0.091 * scale, hue, Math.max(0, cos(r * 8 + t * 26)) * (1 - u), true)
          const l = (0.126 + 0.059 * q) * scale * (1 - u * u)
          pose.scale.set(l * width, l, l * thickness)
          pose.updateMatrix()
          chips.setMatrixAt(chips.count, pose.matrix)
          chips.setColorAt(chips.count++, color.copy(base).lerp(hue, (1 - u) ** 3))
        }
      }
    }
    queue.length = 0
    for (const mesh of [chips, mist, grains.drops, grains.grit]) {
      mesh.visible = mesh.count > 0
      if (!mesh.visible) continue
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
    }
    mist.geometry.attributes.frame.needsUpdate = true
    lines.finish()
  }
}
