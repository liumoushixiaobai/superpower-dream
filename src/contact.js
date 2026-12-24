// Presentation events only. Neither seeds nor contact reconstruction touch a gameplay RNG.
import { Vector3 } from "three"
const defaults = [
  { scribe: "paper", lancer: "metal", shield: "shell", lens: "wet", hammer: "wet" },
  { rifle: "metal", dog: "metal", shield: "metal", winch: "metal", driver: "wet" },
  { magnet: "leaf", drone: "wet", rocket: "leaf", lens: "leaf", hammer: "leaf" },
  { beast: "snow", hammer: "stone", rocket: "paper", shield: "silk", lens: "ink", general: "snow" },
  {
    winch: "silk",
    shield: "shell",
    drone: "mirror",
    dog: "mirror",
    rifle: "mirror",
    lens: "wet",
    hammer: "stone",
    rocket: "mirror",
    machine: "silk",
  },
]
const up = new Vector3(0, 1, 0)
const weight = {
  metal: 6,
  shell: 5,
  wet: 4,
  leaf: 1.8,
  paper: 1.4,
  silk: 1.2,
  ink: 4,
  snow: 1.5,
  coal: -1.3,
  mirror: 2,
  water: 5,
  stone: 7,
  wood: 5,
}
const protectedKinds = new Set(["parry", "intercept", "reflect", "block", "clash", "weak", "thunder"])
export function contact(g, kind, point, material, source, normal = up, strength = 1, target) {
  if (g.noCosmetics || g.shrine?.match) return
  const event = {
    kind,
    priority: protectedKinds.has(kind),
    p: point.clone(),
    material,
    vertical: 0,
    vy: 0,
    age: 0,
    power: g.active,
    owner: source?.owner ?? source?.id ?? "player",
    incoming: source?.velocity?.clone().normalize(),
    normal: normal.clone(),
    strength,
    target,
    seed: (g.fxSequence = (g.fxSequence || 0) + 1) * 2.39996 + point.x * 0.513,
    at: g.timing?.now ?? g.time,
  }
  if (g.sparks.length >= 64) {
    const expendable = g.sparks.findIndex((e) => !e.priority)
    if (expendable === -1 && !event.priority) return
    g.sparks.splice(Math.max(0, expendable), 1)
  }
  g.sparks.push(event)
  return event
}
export function actorContact(g, e, point, source, kind, blade = false) {
  const c = g.chapter ?? 0,
    role = e.role ?? e.kind
  const incoming = source?.velocity?.clone().normalize() ?? e.p.clone().sub(g.eye).normalize()
  const p = point.clone()
  const radius = e.radius || (role === "lancer" ? 0.4 : 0.64)
  if (blade) {
    const aim = source.direction
    p.copy(g.eye).addScaledVector(aim, g.eye.distanceTo(e.p))
    p.y = Math.max(e.p.y - e.high * 0.45, Math.min(e.p.y + e.high * 0.48, p.y))
    p.x = e.p.x - incoming.x * radius
    p.z = e.p.z - incoming.z * radius
  }
  const normal = p.clone().sub(e.p)
  if (!e.fly) normal.y *= 0.37
  if (normal.lengthSq() < 0.001 || normal.dot(incoming) > 0) normal.copy(incoming).negate()
  normal.normalize()
  const dy = p.y - e.p.y
  let mat = defaults[c]?.[role] ?? "stone"
  if (c === 0 && role === "shield" && dy < -0.21) mat = "wet"
  if (role === "driver" && Math.abs(dy) < 0.48) mat = "metal"
  if (role === "general" && e.phase === 2) mat = "coal"
  if (role === "machine" && dy > 0.26) mat = "mirror"
  if (c === 4 && role === "hammer" && dy > 0.68) mat = "water"
  if (!e.health) kind = "kill"
  const ev = contact(g, kind, p, mat, source, normal, e.boss ? 1.3 : 1, e)
  if (ev) {
    ev.incoming = incoming
    ev.blade = blade
    ev.side = source?.side ?? 1
  }
}
export function waterY(g, p) {
  if (g.chapter === 4) return 0
  const t = g.sceneryTime
  return (
    -0.34 +
    0.067 * Math.sin(0.778 * p.x + 0.278 * p.z + 1.37 * t) +
    0.055 * Math.sin(1.62 * p.z - 0.76 * p.x + 1.89 * t)
  )
}
export function surface(g, p) {
  return g.chapter === 3
    ? "snow"
    : g.chapter === 1
      ? "metal"
      : g.chapter === 2
        ? "wood"
        : g.ground(p) < waterY(g, p)
          ? "water"
          : "stone"
}
export function propContact(g, prop, point, source, blade = false) {
  const n = source.velocity?.clone().normalize().negate() || g.eye.clone().sub(point).normalize()
  let mat
  if (prop === "ground") {
    mat = surface(g, point)
    if (Math.abs(point.y - g.ground(point)) < 0.2) {
      const q = point.clone(),
        height = (x, z) => g.ground(q.copy(point).add(new Vector3(x, 0, z)))
      n.set(height(-0.06, 0) - height(0.06, 0), 0.12, height(0, -0.06) - height(0, 0.06)).normalize()
    }
  } else {
    mat =
      { screen: "paper", root: "wood", switch: "metal", drum: "metal", mine: "metal", crate: "wood" }[
        prop.kind
      ] || "stone"
    const d = point.clone().sub(prop.p)
    const axis = ["x", "y", "z"].sort(
      (a, b) =>
        Math.abs(d[b] / (prop[{ x: "w", y: "h", z: "l" }[b]] || 1)) -
        Math.abs(d[a] / (prop[{ x: "w", y: "h", z: "l" }[a]] || 1)),
    )[0]
    n.setScalar(0)
    n[axis] = Math.sign(d[axis]) || 1
  }
  const ev = contact(
    g,
    prop.broken ? "break" : prop.kind === "switch" ? "switch" : "scuff",
    point,
    mat,
    source,
    n,
    prop.broken ? 1.5 : 0.69,
  )
  if (ev) ev.blade = blade
}
export function advanceContacts(game, step) {
  let n = 0
  for (const f of game.sparks) {
    if (f.round) {
      if (f.turn !== f.round.reflected) f.outgoing = null
      else f.returnDistance = f.p.distanceTo(f.round.p)
      if (f.round.spent || !f.outgoing) f.round = null
    }
    if (f.kind === "lift" && !game.lift) continue
    f.age += step
    f.vy += step * (game.lift ? 5 : -2 * weight[f.material])
    f.vertical += step * f.vy
    if (f.age < 0.91) game.sparks[n++] = f
  }
  game.sparks.length = n
}
