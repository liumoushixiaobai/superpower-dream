import { Color, Vector3, MathUtils } from "three"
import { FLARE } from "./powers.js"
import { batch } from "./trails.js"
const { sin, cos, min, max } = Math
const cold = new Color(0x49dcff),
  white = new Color(0xe7feff),
  purple = new Color(0xcc79ff),
  amber = new Color(0xffbd32),
  rose = new Color(0xff4a61),
  gold = new Color(0xffda84),
  teal = new Color(0x54ffce)
export function fieldParticles({ spark, flare, strip }) {
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3()
  return (g, quiet) => {
    const s = g.storm
    if (g.thunder && s.target && s.target !== "player" && s.eta < 0.69) {
      const u = s.eta / 0.69
      for (let i = 0; i < (quiet ? 3 : 9); i++) {
        const theta = i * 2.4 + u * 3.9,
          r = 0.13 + u * (0.39 + 0.14 * sin(i))
        a.copy(s.at)
        a.y += 0.59
        a.x += cos(theta) * r
        a.z += sin(theta) * r
        b.copy(a)
        b.y += 0.14 + 0.34 * u
        spark(a, b, 0.026, 0.004, s.guarded ? cold : amber, 1 - u)
      }
    }
    if (g.thunder && s.flash > 0) {
      const t = 0.45 - s.flash,
        u = t / 0.45
      for (let i = 0; i < (quiet ? 5 : 21); i++) {
        const h = sin(14.3 * i + s.at.x),
          dir = i * 2.4,
          r = (0.31 + h * 0.14) * (1 + u)
        a.copy(s.at)
        a.x += r * cos(dir)
        a.z += r * sin(dir)
        a.y += (1 - u) * (1.86 + 0.99 * h) - 0.53 * u
        b.copy(a)
        b.y += 0.32 * (1 - u)
        b.x += 0.06 * sin(i * 48.1)
        const tone = s.reflected ? cold : i % 3 ? white : amber
        spark(a, b, 0.038, 0.002, tone, 1 - u)
        if (!quiet && i % 3 === 0) flare(a, 0.11, tone, 0.87 * (1 - u))
      }
    }
    if (g.lift && !quiet) {
      // These fragments belong to the active field, so handback clears them
      // immediately. The real landing creates its own, independently aged contact.
      const clock = g.worldAge
      for (const who of g.enemies) {
        if (!who.health || who.fly || who.p.distanceToSquared(g.eye) > 170) continue
        for (let j = 0; j < (MOBILE ? 3 : 6); j++) {
          const u = (clock * 0.61 + j * 0.173) % 1
          if (clock * 0.61 < u) continue
          const angle = j * 2.4 + who.id + u * 0.53
          a.copy(who.p)
          a.x += 0.57 * cos(angle)
          a.z += 0.57 * sin(angle)
          const y = g.ground(a)
          a.y = y + u * u * max(0.22, who.p.y - y - who.high + 0.12)
          b.copy(a)
          b.y = max(y + 0.013, b.y - u * 0.43)
          spark(a, b, 0.021, 0.001, purple, sin(u * 3.14159))
          flare(a, 0.078, white, 0.68 * sin(u * 3.14159))
        }
      }
    }
    const wave = g.flames.wave
    if (!g.fire || !wave) return
    const u = wave.age / FLARE,
      fan = wave.skill.level === 1,
      front = MathUtils.smoothstep(u, 0.09, 0.64),
      alpha = (1 - u * u) * MathUtils.smoothstep(u, 0, 0.105)
    const count = quiet ? 14 : MOBILE ? 43 : 78
    for (let i = 0; i < count; i++) {
      const q = sin(i * 17.82),
        a1 = wave.yaw + (((i * 0.618034) % 1) - 0.5) * wave.skill.angle
      const r = wave.skill.radius * (fan ? 0.57 + 0.34 * q : 0.77 + 0.2 * q)
      const d = r * (fan ? front : 0.89 + 0.11 * u)
      a.copy(wave.center)
      a.x -= d * sin(a1)
      a.z -= d * cos(a1)
      if (a.distanceToSquared(g.eye) < 2.6) continue
      const f = g.ground(a)
      a.y = f + 0.17 + u * (fan ? 2 : 3.86) * (0.94 + 0.47 * cos(i * 14.9))
      b.copy(a)
      b.y = max(f + 0.05, a.y - 0.29 - 0.18 * q)
      b.x += 0.11 * sin(14 * u + i)
      if (fan) {
        b.x += 0.36 * sin(a1)
        b.z += 0.36 * cos(a1)
      }
      spark(a, b, 0.035 + 0.017 * q, 0.003, fan ? purple : white, alpha)
      if (i % 4 === 0) {
        c.copy(b)
        c.y = max(f + 0.028, c.y - 0.47)
        strip(b, c, 0.025, 0.001, fan ? rose : cold, alpha * 0.68, 0)
        flare(a, 0.097, fan ? purple : white, alpha)
      }
    }
  }
}
// The truce has a separate scene and coordinate system. No combat batch is reused here.
export function shrineParticles(parent) {
  const pass = batch(parent, 128),
    { spark, flare } = pass,
    a = new Vector3(),
    b = new Vector3()
  function motes(center, dye, clock, radius, height, mode) {
    for (let i = 0; i < 10; i++) {
      const u = (clock * 1.43 + i * 0.1) % 1,
        angle = i * 2.4 + u
      a.copy(center)
      a.x += cos(angle) * radius
      a.z += sin(angle) * radius
      a.y += height * (mode ? 1 - u : u) + 0.06
      b.copy(a)
      b.y += mode ? 0.18 : -0.12
      const alpha = sin(u * 3.14159)
      spark(a, b, 0.044, 0.003, dye, alpha)
      if ((i & 1) === 0) flare(a, 0.157, dye, alpha * 0.93, true)
    }
  }
  const p = new Vector3()
  return (match, camera, quiet) => {
    pass.start(camera)
    const t = match.elapsed
    if (!quiet && match.phase !== "rules") {
      if (match.kind === "flag" && match.holder)
        motes(p.copy(match.flag).setY(0.86), match.holder === match.player ? teal : rose, t, 0.65, 1.61)
      if (match.kind === "rings")
        for (const ring of match.rings) {
          const holder = match.occupant(ring)
          if (holder) motes(ring, holder === match.player ? teal : rose, t, 1.09, 0.74)
        }
      if (match.kind === "statues" && match.watching) motes(p.set(0, 3.4, -7.7), rose, t, 2.3, 2.5, true)
      if (match.kind === "dice" && match.showingResult) motes(p.set(0, 1.9, 1), gold, t, 2.2, 2.64)
      if (match.kind === "hands" && match.hand)
        for (const side of [-1, 1])
          motes(p.set(1.73 * side, 2.31, 0.38), side < 0 ? teal : rose, t, 1.25, 1.93)
    }
    pass.finish()
  }
}
