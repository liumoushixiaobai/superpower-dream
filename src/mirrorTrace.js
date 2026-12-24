import { Vector3 } from "three"
import { mirrorJoints } from "./mirrorSelf.js"
import { clamp, ease, pi, cos, sin, tau } from "./actorSculpt.js"
import { colors } from "./lands.js"

const laws = colors.map((c) => parseInt(c.slice(1), 16))
// Past edge positions are recorded in the rival's action clock. The fan
// stays in world space as either player strafes through the follow-through.
export function mirrorTrace(start, sample) {
  const v = () => new Vector3()
  const wrist = v(),
    tip = v(),
    center = v(),
    delta = v(),
    ray = v(),
    normal = v(),
    across = v()
  const n = MOBILE ? 12 : 24
  const tape = Array.from({ length: n }, () => ({ w: v(), d: v(), age: -1 }))
  let owner,
    serial = -1,
    head = -1,
    count = 0
  function record(blade) {
    if (serial !== blade.serial || head < 0 || blade.age < tape[head].age) {
      serial = blade.serial
      count = 0
      head = -1
    }
    if (head >= 0 && blade.age - tape[head].age < 0.004) return
    head = (head + 1) % n
    count = Math.min(count + 1, n)
    const key = tape[head]
    key.age = blade.age
    key.w.copy(wrist)
    key.d.subVectors(tip, wrist)
  }
  function arc(color, opacity, span, width, age, life) {
    start(color, opacity)
    for (let j = 0; j < count; j++) {
      const a = tape[(head - j + n) % n],
        b = tape[(head - j - 1 + n) % n]
      const pieces = j === count - 1 ? 1 : MOBILE ? 2 : 4
      for (let k = 0; k < pieces; k++) {
        const u = k / pieces
        const t = clamp((age - a.age + (a.age - b.age) * u) / life)
        ray.lerpVectors(a.d, b.d, u).normalize().multiplyScalar(a.d.length())
        center.lerpVectors(a.w, b.w, u).addScaledVector(ray, span + 0.031 * sin(t * 5) - t * 0.079)
        delta.copy(ray).multiplyScalar(width * (1 - 0.867 * t))
        sample(
          center.x,
          center.y,
          center.z,
          delta.x,
          delta.y,
          delta.z,
          (1 - t) ** 1.4 * clamp((count - j - u - 1) * 1.23),
        )
        if (t >= 1) return
      }
    }
  }
  function trace(blade, quiet) {
    const age = blade.age
    if (blade.attacking) record(blade)
    if (head < 0 || count < 2 || age - tape[head].age > 0.157) return
    const strength = ease(age, 0, 0.066) * (1 - ease(age - blade.duration, 0, 0.114)) * (quiet ? 0.411 : 1)
    arc(0x1ae0ed, strength * 0.524, 0.731, 0.306, age, 0.146)
    arc(0xffdfa6, strength, 0.942, 0.039, age, 0.123)
    arc(0xc5fcff, strength * 0.719, 0.619, 0.038, age, 0.099)
    if (!quiet) {
      arc(0x98faff, strength * 0.88, 0.827, 0.092, age, 0.106)
      arc(0x49dfff, strength * 0.46, 0.971, 0.097, age, 0.146)
    }
  }
  function urge(intent, tell, blade, matrix, quiet) {
    const dash = intent === "dash"
    const alert = dash || intent === "slash" || intent === "parry"
    const flash = blade.flash || 0
    const strength = Math.max(flash, alert ? tell : 0.403 * Number(blade.guard))
    if (!strength) return
    const alpha = (quiet ? 0.46 : 1) * strength
    const band = alert ? tell : flash || clamp(blade.guardAge * 2.6)
    const halo = dash ? 0xffbd68 : 0x78eafc
    for (let s of [-1, 1]) {
      start(s > 0 ? halo : 0xfffad1, alpha)
      for (let i = 0; i <= 23; i++) {
        const t = i / 23,
          scale = Math.max(0, 1 - t ** 13) ** 0.66
        const x = 0.029 * t * t + 0.004 * t ** 4 + s * scale * (0.01835 - 0.0054 * t)
        center.set(x, 0.131 + 0.822 * t, 0).applyMatrix4(matrix)
        const width = 0.046 + (0.086 + 0.027 * flash) * Math.exp(-((t - band) ** 2) * 42)
        delta.set(width, 0, 0).transformDirection(matrix).multiplyScalar(width)
        sample(center.x, center.y, center.z, delta.x, delta.y, delta.z, sin(t * pi) ** 0.45)
      }
    }
  }
  function snap(e, sign, quiet) {
    const broken = e.intent === "interrupted"
    const age = broken ? e.wind - e.cooldown : e.snapAge
    const charging = e.intent === "snap"
    if (!charging && !(age < 0.282)) return
    const progress = charging ? clamp(e.tell) : 1
    const u = charging ? 0 : clamp(age / 0.282)
    const strength = (quiet ? 0.4 : 0.95) * (1 - u) * ease(progress, 0, 0.25)
    const radius = charging ? 0.55 - 0.38 * progress : 0.17 + 0.57 * u
    const color = broken ? 0x60ffde : laws[e.destination]
    sign.updateWorldMatrix(true, false)
    normal.set(1, 0, 0).transformDirection(sign.matrixWorld)
    across.set(0, 1, 0).transformDirection(sign.matrixWorld)
    center.setFromMatrixPosition(sign.matrixWorld)
    for (let s of [-1, 1]) {
      start(s < 0 ? color : 0xffe3af, strength)
      for (let j = 0; j <= 24; j++) {
        const t = j / 24,
          a = t * tau * 0.391 + 6 * progress + (s < 0 ? pi : 0) + 1.741 * u
        const r = radius * (0.823 + 0.174 * t)
        ray.copy(normal).multiplyScalar(cos(a)).addScaledVector(across, sin(a))
        delta.copy(center).addScaledVector(ray, r)
        const w = (0.035 + 0.033 * u) * sin(pi * t) ** 0.49
        sample(delta.x, delta.y, delta.z, ray.x * w, ray.y * w, ray.z * w)
      }
    }
  }
  return (enemy, quiet) => {
    if (owner !== enemy) {
      owner = enemy
      count = 0
      serial = -1
      head = -1
    }
    const joints = mirrorJoints.get(enemy)
    if (!joints) return
    const { blade } = enemy
    snap(enemy, joints.sign, quiet)
    if (enemy.weapon !== "blade" || !blade) {
      count = 0
      return
    }
    joints.edge.updateWorldMatrix(true, false)
    const m = joints.edge.matrixWorld
    wrist.set(0, 0.131, 0).applyMatrix4(m)
    tip.set(0.033, 0.953, 0).applyMatrix4(m)
    trace(blade, quiet)
    urge(enemy.intent, enemy.tell, blade, m, quiet)
  }
}
