import { contact, actorContact, propContact } from "./contact.js"
// The same edge, time windows and line-of-sight tests apply on either side of the mirror.
// All timings belong to the wielder's action clock. A frame can carry several physics ticks.
import { Vector3 } from "three"
import { RAPID } from "./powers.js"

const reach = 2.86
const halfArc = Math.cos(0.94)
const guardCone = Math.cos(1.14)
const dashRange = 4.15
const relative = new Vector3()
const point = new Vector3()
const ray = new Vector3()

export class Blade {
  serial = 0
  combo = 0
  side = 1
  age = 10
  duration = 0.3
  draw = 0
  dash = false
  dashCooldown = 0
  guard = false
  guardAge = 1
  flash = 0
  last = ""
  direction = new Vector3(0, 0, -1)
  contacted = new Set()
  stride = 0
  turn = 0
  bearing = 0
  queued = false
  get progress() {
    return Math.min(1, this.age / this.duration)
  }
  get attacking() {
    return this.age < this.duration
  }
  get parry() {
    return (this.guard && this.guardAge < 0.19) || this.progress < 0.43
  }
  get activeEdge() {
    return this.progress >= (this.dash ? 0.1 : 0.18) && this.progress < 0.68
  }
  reset() {
    this.age = 10
    this.guard = this.dash = this.queued = false
    this.combo = this.stride = 0
    this.contacted.clear()
  }
  raise(held) {
    if (this.guard === held) return
    if (held) {
      this.reset()
      this.guardAge = 0
    }
    this.guard = held
  }
  begin(aim, dash, followup) {
    if (dash && this.dashCooldown > 0) return false
    if (this.attacking && (!dash || this.dash || this.progress < 0.45)) {
      // Taps late in the recovery carry into the next cut. Held fire uses the regular cadence.
      if (!dash && followup && this.progress > 0.63) this.queued = true
      return false
    }
    if (this.guard && !dash) return false
    this.guard = this.queued = false
    this.serial++
    this.dash = dash
    this.combo = dash || this.age > this.duration + 0.38 ? 1 : (this.combo % 3) + 1
    this.side = Math.abs(this.turn) > 0.085 ? -Math.sign(this.turn) : this.serial % 2 ? 1 : -1
    this.turn = 0
    this.age = 0
    this.duration = dash ? 0.42 : [0, 0.29, 0.27, 0.37][this.combo]
    if (dash) this.dashCooldown = 1.15
    this.direction.copy(aim).normalize()
    this.contacted.clear()
    return true
  }
  feedback(kind) {
    this.last = kind
    this.flash = 1
  }
  step(dt, charged, yaw) {
    if (yaw !== undefined) {
      this.turn = this.turn * Math.exp(-dt * 13) + yaw - this.bearing
      this.bearing = yaw
    }
    this.draw = Math.max(0, this.draw - dt * 6.2)
    this.flash = Math.max(0, this.flash - dt * 4.7)
    this.guardAge += dt
    const speed = charged ? RAPID : 1
    this.dashCooldown = Math.max(0, this.dashCooldown - dt * speed)
    const from = this.progress
    this.age += dt * speed
    const to = this.progress
    const distance = (t) => 1 - (1 - Math.min(1, t / 0.55)) ** 2
    this.stride = this.dash && from < 0.55 ? (distance(to) - distance(from)) * dashRange : 0
    if (!this.attacking) this.dash = false
  }
}

export function switchWeapon(fighter, weapon) {
  if (fighter.weapon === weapon) return
  fighter.blade.reset()
  fighter.blade.draw = 1
  fighter.weapon = weapon
}

function visible(game, origin, target) {
  if (game.classic) return true
  const d = ray.subVectors(target, origin).length()
  return !d || game.trace(origin, ray.normalize(), d).distance >= d - 1e-5
}

// Do not tunnel through the opponent at the end of a lunge. Props and the playable boundary
// are resolved next by the ordinary locomotion solver for both combatants.
export function dashStep(game, fighter, origin, velocity, dt) {
  const edge = fighter.blade
  if (!edge.stride) return
  let stride = edge.stride
  const stop = (target) => {
    relative.subVectors(target, origin)
    const along = relative.dot(edge.direction)
    if (along > 0 && relative.lengthSq() - along * along < 1.3)
      stride = Math.max(0, Math.min(stride, along - 1.13))
  }
  if (fighter === game) {
    for (const enemy of game.enemies) if (enemy.health) stop(enemy.p)
  } else stop(game.eye)
  const speed = stride / dt
  velocity.x = edge.direction.x * speed
  velocity.z = edge.direction.z * speed
  if (game.lift) velocity.y = edge.direction.y * Math.min(speed, 19)
}

// A blade sweeps a cone, testing the nearest height on each capsule, once per victim per swing.
function inArc(game, edge, origin, p, r, h) {
  point.copy(p)
  point.y += Math.max(-h, Math.min(h, origin.y - p.y))
  const d = relative.subVectors(point, origin).length()
  if (d > reach + r) return false
  const dot = relative.dot(edge.direction)
  return dot >= Math.max(-0.05, (edge.dash ? 0.76 : halfArc) * d - r) && visible(game, origin, point)
}

function facing(fighter, game, from, cos) {
  if (fighter.weapon !== "blade" || (!fighter.blade.guard && !fighter.blade.parry)) return false
  const player = fighter === game
  const origin = player ? game.eye : fighter.p
  const aim = player ? game.aim : ray.subVectors(fighter.aim, origin).normalize()
  return relative.subVectors(from, origin).normalize().dot(aim) >= cos
}

function flash(game, fighter, kind, p, target, round) {
  const edge = fighter.blade
  edge.feedback(kind)
  game.soundFX.push(kind === "parry" ? "reflect" : kind)
  game.timing.strike(kind === "block" ? "shot" : "parry", target)
  const normal = p
    .clone()
    .sub(fighter === game ? game.eye : fighter.p)
    .normalize()
  const ev = contact(game, kind, p, "metal", fighter === game ? null : fighter, normal)
  if (ev && round) {
    ev.outgoing = round.velocity.clone().normalize()
    ev.round = round
    ev.turn = round.reflected
    ev.returnDistance = 0
  }
}

// Returns residual damage. Guard absorbs the edge, timed guards stagger the attacker.
export function defendMelee(game, defender, attacker, damage) {
  const from = attacker === game ? game.eye : attacker.p
  if (!facing(defender, game, from, guardCone)) return damage
  const perfect = defender.blade.parry
  const clash = perfect && attacker.weapon === "blade"
  const position = point.copy(defender === game ? game.eye : defender.p).lerp(from, 0.45)
  flash(
    game,
    defender,
    clash ? "clash" : perfect ? "parry" : "block",
    position,
    attacker === game ? undefined : attacker,
  )
  if (!perfect) return damage * 0.18
  if (defender.blade.guard) defender.blade.guardAge = Math.max(0.19, defender.blade.guardAge)
  if (attacker.blade) {
    attacker.blade.reset()
    attacker.blade.feedback("clash")
  }
  if (attacker !== game) {
    attacker.stun = Math.max(attacker.stun, attacker.boss ? 0.4 : 0.68)
    attacker.v.x = attacker.v.z = 0
  }
  return 0
}

export function sweep(game, fighter) {
  const edge = fighter.blade
  if (!edge.activeEdge) return
  const strength = edge.dash ? 3.2 : edge.combo === 3 ? 2.85 : 1.95
  if (fighter !== game) {
    if (edge.contacted.has(game) || !inArc(game, edge, fighter.p, game.eye, 0.44, 0.67)) return
    edge.contacted.add(game)
    game.meleeHit(fighter, Math.round(strength * 4.2))
    return
  }
  for (const e of game.enemies) {
    if (!edge.activeEdge) break
    if (
      !e.health ||
      edge.contacted.has(e) ||
      !inArc(game, edge, game.eye, e.p, e.radius, e.fly ? 0 : e.high * 0.5)
    )
      continue
    edge.contacted.add(e)
    const damage = defendMelee(game, e, game, strength)
    if (!damage) continue
    game.hurtActor(e, damage * (game.fire ? game.flames.damageScale : 1))
    if (!e.boss && !game.classic) e.stun = Math.max(e.stun, edge.dash ? 0.35 : 0.13)
    edge.feedback("hit")
    game.cuts++
    game.lastVictim = e.role
    game.timing.strike(e.health ? "blade" : "kill", e)
    game.soundFX.push("cut")
    actorContact(game, e, e.p, edge, edge.dash ? "dashCut" : "cut", true)
    game.confirmHit(e.p, !e.health, false)
    game.notes?.hit(e.health ? "hit" : "kill", e.kind)
  }
  if (game.classic || !edge.activeEdge) return
  const lever = game.lever
  if (lever && !game.surge && !edge.contacted.has("lever") && inArc(game, edge, game.eye, lever, 0.57, 0)) {
    edge.contacted.add("lever")
    game.trigger()
    edge.feedback("hit")
  }
  for (const prop of game.props) {
    if (prop.broken || edge.contacted.has(prop)) continue
    const d = ray.subVectors(prop.p, game.eye).length()
    if (d > reach + Math.max(prop.w, prop.l, prop.h)) continue
    if (ray.normalize().dot(edge.direction) < halfArc) continue
    const contact = game.trace(game.eye, ray, d)
    if (contact.object !== prop || contact.distance > reach) continue
    edge.contacted.add(prop)
    if (prop.kind === "switch" && game.boss) game.boss.stun = 2.5
    else if (prop.kind === "drum" || prop.kind === "mine") game.explode(prop.p, prop)
    else if (game.fire) prop.broken = game.signature = true
    else continue
    if (prop.kind !== "drum" && prop.kind !== "mine")
      propContact(game, prop, game.eye.clone().addScaledVector(ray, contact.distance), edge, true)
    edge.feedback("hit")
    game.soundFX.push("cut")
  }
}

// Resolve the intercept before contact with the body. A reflected projectile remains a real
// projectile; in stopped time it must still drift, collide and obey the same release delay.
export function deflect(game, round, fighter) {
  if (!fighter || fighter.weapon !== "blade" || round.spent || game.time < round.clearBladeAt) return false
  const edge = fighter.blade
  const origin = fighter === game ? game.eye : fighter.p
  const radius = edge.parry ? 2.55 : 1.53
  if (round.p.distanceToSquared(origin) > radius * radius || !facing(fighter, game, round.p, guardCone))
    return false
  if (!visible(game, origin, round.p)) return false
  if (round.velocity.dot(relative) >= 0 && !game.slow) return false
  if (!edge.parry) {
    if (round.hostile) game.attackHit(round, round.p, "block")
    round.spent = true
    flash(game, fighter, "block", round.p)
    return true
  }
  if (round.hostile) game.attackHit(round, round.p, "reflect")
  const hero = fighter === game
  const direction = hero ? game.aim : ray.subVectors(fighter.aim, origin).normalize()
  // Redirect through the reticle, correcting for the offset between the blade and the camera.
  let target = null,
    alignment = 0.966
  if (hero) {
    for (const enemy of game.enemies) {
      if (!enemy.health) continue
      const dot = relative.subVectors(enemy.p, origin).normalize().dot(direction)
      if (dot > alignment) {
        target = enemy.p
        alignment = dot
      }
    }
  } else target = fighter.aim
  const speed = Math.max(15, Math.min(58, round.velocity.length()))
  if (target) round.velocity.subVectors(target, round.p)
  else round.velocity.copy(direction)
  if (!round.velocity.lengthSq()) round.velocity.copy(direction)
  round.velocity.setLength(speed)
  round.turnAt = round.age
  round.reflected = (round.reflected || 0) + 1
  round.clearBladeAt = game.time + 0.055
  round.hostile = !hero
  if (!hero) {
    round.owner = fighter.id
    round.role = fighter.role
  }
  if (round.ammo === "hook" || round.ammo === "wave") round.ammo = "shell"
  round.fuse = Math.max(0.85, round.fuse)
  flash(game, fighter, "reflect", round.p, undefined, round)
  if (hero) game.redirects++
  return true
}
