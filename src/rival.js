// The reflection only sees *past* visible positions. No DOM, key state or future bullet paths.
// Decisions, projectile spawn, and dash direction use that observation until the next sample.
import { Vector3, Euler } from "three"
import { Blade, dashStep, sweep, switchWeapon } from "./blade.js"
import { CAPACITY, CYCLE, RELOAD, STEP, pistolRound } from "./trial.js"
import { HASTE, RAPID, Flames, ENEMY_TIME } from "./powers.js"
import { laws } from "./lands.js"

const sight = new Vector3(),
  aim = new Vector3(),
  rotation = new Euler(0, 0, 0, "YXZ")
const schedules = [[], [3, 1, 2, 4, 5], [2, 4, 1, 3, 5], [5, 1, 4, 3, 2]]
const snapWindup = [0, 1.4, 1.2, 1]
const counterSeconds = 1.6
const names = {
  guard: "架刀防守",
  dash: "突进斩",
  shoot: "举枪",
  slash: "挥刀",
  parry: "准备雷返",
  reload: "换弹",
  flame: "蓄炎",
}

export function rivalHint(game) {
  const b = game.boss
  if (game.shrine.match || game.finished) return ""
  if (game.reflection?.tell > 0 && !game.reflection.done && !game.reflection.cancelled)
    return "影子　这次我先响指。"
  if (b?.role !== "machine") return ""
  if (b.intent === "snap" || b.intent === "interrupted") {
    const seconds = (Math.ceil(b.cooldown * 10 - 1e-8) / 10).toFixed(1) + " 秒"
    if (b.intent === "interrupted") {
      return "响指已打断　·　反击 " + seconds
    }
    const target = b.destination ? laws[b.destination] : "解除梦境"
    return "影子　" + target + "　·　" + seconds
  }
  if (names[b.intent] && b.tell > 0) return "影子　" + names[b.intent]
  if (game.worldOwner === "rival" && game.active && game.worldAge < 2)
    return "影子开启" + laws[game.active]
  return ""
}

export function prepareRival(game, e) {
  Object.assign(e, {
    blade: new Blade(),
    flames: new Flames(),
    weapon: e.phase === 2 ? "blade" : "pistol",
    ammo: CAPACITY,
    reload: 0,
    safety: 0,
    brake: 0,
    snapAge: 99,
    destination: 0,
    intent: "move",
    tell: 0,
    cooldown: 2,
    brain: {
      target: game.eye.clone(),
      sightDelay: 0.19,
      visible: true,
      threat: false,
      lateral: game.random() < 0.5 ? 1 : -1,
      sidestep: 0.5 + game.random(),
      recover: 0.36,
      nextShift: e.phase === 3 ? 0.6 : 1.05,
      powerStep: 0,
      turns: 0,
      guardWait: 1.25,
      retreat: 0,
      watching: false,
      shots: 0,
      cadence: 0,
      worldSeen: game.worldEpoch,
      seenGuard: false,
      lastHp: e.health,
      pressure: 0,
    },
  })
}

function observe(g, e, dt) {
  const mind = e.brain
  if ((mind.sightDelay -= dt) > 0) return
  mind.sightDelay = 0.12 + g.random() * 0.11
  const dist = sight.subVectors(g.eye, e.p).length()
  mind.visible = !dist || g.trace(e.p, sight.normalize(), dist).distance >= dist - 0.02
  if (mind.visible) {
    mind.target.copy(g.eye)
    mind.seenGuard = g.weapon === "blade" && g.blade.guard
  }
  if (e.health < mind.lastHp) mind.pressure = 0.6
  mind.lastHp = e.health
  mind.threat = false
  if (g.slow) {
    const forward = aim.subVectors(mind.target, e.p).normalize()
    for (const bullet of g.bullets) {
      if (bullet.hostile || bullet.spent || e.p.distanceToSquared(bullet.p) > 13) continue
      if (sight.subVectors(bullet.p, e.p).normalize().dot(forward) <= 0.52) continue
      if (bullet.velocity.dot(sight) < 0) {
        mind.threat = true
        break
      }
    }
  }
}

function prepare(g, e, intent, seconds) {
  const mind = e.brain
  e.intent = intent
  e.tell = 0
  e.wind = e.cooldown = seconds
  e.aim.copy(mind.target)
  const weapon =
    intent === "shoot" || intent === "reload"
      ? "pistol"
      : ["guard", "slash", "dash"].includes(intent)
        ? "blade"
        : e.weapon
  switchWeapon(e, weapon)
  if (intent === "shoot") {
    // Small, persistent aiming errors. Burst rounds stay on the committed line.
    mind.offsetX = (g.random() - 0.5) * (0.9 - 0.1 * e.phase)
    mind.offsetY = (g.random() - 0.5) * 0.44
  }
  if (intent === "guard") {
    e.blade.raise(true)
    mind.guardWait = 2.5 + g.random() * 1.4
  }
}

function release(e, delay) {
  e.blade.raise(false)
  e.intent = "move"
  e.cooldown = e.wind + delay
  e.tell = 0
  e.brain.recover = delay
}

// Claim the gesture on the committed world change. A late tap buffered
// during the rival's own transition can change worlds, but cannot stagger it.
export function interruptRival(game) {
  const rival = game.boss
  if (rival?.intent !== "snap" || rival.stun > 0) {
    return
  }
  rival.intent = "interrupted"
  rival.tell = 0
  rival.wind = counterSeconds
  rival.cooldown = counterSeconds
  rival.brain.nextShift = 3.6
  rival.blade.reset()
  game.soundFX.push("rivalBreak")
}

function chooseWorld(g, e, range) {
  const mind = e.brain
  if (mind.nextShift > 0 || g.timing.stopped || g.shrine.match) return
  if (g.worldEpoch && g.worldOwner === "player" && g.worldAge < 3.25) return
  if (g.active) {
    // Commit to a useful world. Never counter the player's first few seconds of play.
    const benefit =
      (g.fire && e.flames.skill) ||
      (g.lift && e.weapon === "blade") ||
      (g.thunder && e.charged > 1) ||
      (g.slow && mind.threat)
    const minimum = g.worldOwner === "player" ? 4.25 : g.slow ? 2.25 : 3.4
    const inherited = e.phase > 1 && mind.powerStep === 0 && g.worldOwner === "rival"
    if (g.worldAge < minimum || (!inherited && benefit && g.worldAge < 6.2)) return
    if (g.slow || (g.fire && e.health < e.max * 0.4) || g.random() < 0.31) return 0
  }
  const cycle = schedules[e.phase]
  for (let attempt = 0; attempt < cycle.length; attempt++) {
    const next = cycle[mind.powerStep++ % cycle.length]
    if (next === g.active || (next === 5 && !g.shrine.canStart(g.enemies))) continue
    if (next === 3 && range < 2 && g.active === 4) continue
    return next
  }
}

function decide(g, e, range) {
  const mind = e.brain
  if (mind.threat && mind.guardWait <= 0 && mind.visible) return prepare(g, e, "guard", 0.53)
  const next = chooseWorld(g, e, range)
  if (next !== undefined) {
    e.destination = next
    prepare(g, e, "snap", snapWindup[e.phase])
    g.soundFX.push("rivalReady")
    return
  }
  if (
    g.fire &&
    e.flames.skill &&
    !e.flames.cooldown &&
    range < (e.flames.level === 2 ? 17 : 8.5) &&
    mind.visible
  ) {
    mind.worldSeen = g.worldEpoch
    return prepare(g, e, "flame", 0.73)
  }
  if (!mind.visible) return
  if (mind.guardWait <= 0 && mind.pressure > 0 && g.random() < 0.24 + e.phase * 0.13)
    return prepare(g, e, "guard", mind.threat ? 0.53 : 0.48 + g.random() * 0.31)
  if (e.phase === 2 && !mind.turns && range > 6.45) {
    mind.recover = 0.14
    return
  }
  mind.turns++
  const rush = e.phase > 1 || mind.turns % 3 === 0 || g.lift
  if (range < 2.97) return prepare(g, e, "slash", 0.41)
  if (rush && range <= 6.85 && !e.blade.dashCooldown) return prepare(g, e, "dash", 0.58)
  if (!e.ammo) {
    e.reload = RELOAD
    return prepare(g, e, "reload", RELOAD)
  }
  if (mind.seenGuard && range < 9 && mind.turns % 2 === 0) {
    mind.lateral *= -1
    mind.recover = 0.36
    return
  }
  prepare(g, e, "shoot", 0.68)
}

function shoot(g, e) {
  const mind = e.brain
  g.beginAttack(e, e.aim)
  e.strike = 1
  e.ammo--
  const dir = aim.subVectors(e.aim, e.p)
  rotation.set(Math.atan2(dir.y, Math.hypot(dir.x, dir.z)), Math.atan2(-dir.x, -dir.z), 0)
  const shot = pistolRound(e.p, rotation, g.slow, g.bullets, true)
  g.launch(shot, e)
  g.soundFX.push("creature:machine")
  mind.cadence = CYCLE
  mind.shots--
}

function commit(g, e) {
  const mind = e.brain
  switch (e.intent) {
    case "snap":
      if (g.change(e.destination, e)) {
        mind.nextShift = e.destination ? 3.1 : 2.7
      }
      break
    case "shoot":
      mind.shots = Math.min(e.ammo, e.phase === 3 && g.random() < 0.45 ? 3 : 2)
      shoot(g, e)
      break
    case "reload":
      e.ammo = CAPACITY
      e.reload = 0
      break
    case "slash":
    case "dash":
      if (e.blade.begin(aim.subVectors(e.aim, e.p), e.intent === "dash")) {
        g.beginAttack(e, e.aim)
        e.strike = 1
        g.soundFX.push("rivalSlash")
        if (e.intent === "slash" && mind.turns % 2 === 0) mind.retreat = 1.68
      }
      break
    case "flame": {
      const dir = aim.subVectors(e.aim, e.p)
      const wave = e.flames.cast({
        eye: e.p,
        enemies: [{ p: e.aim, health: 1 }],
        yaw: Math.atan2(-dir.x, -dir.z),
        pitch: Math.atan2(dir.y, Math.hypot(dir.x, dir.z)),
      })
      if (wave) {
        g.beginAttack(e, e.aim)
        e.strike = 1
        g.soundFX.push("boom")
        if (wave.contains(g.eye)) {
          g.attackHit(e, g.eye, "flame", "flame")
          const damage = wave.skill.level === 2 ? 17 : 11
          e.flames.hitEnemy(damage, g.fire, true)
          g.damage(damage, e.p)
        }
      }
      break
    }
  }
  release(e, 0.46 + g.random() * 0.38)
}

function think(g, e, dt, range) {
  const mind = e.brain
  mind.retreat -= dt
  mind.recover -= dt
  mind.guardWait -= dt
  mind.pressure -= dt
  // The two on-screen timers share the real-time clock used for world changes.
  const elapsed = g.slow ? STEP / ENEMY_TIME : STEP
  mind.nextShift -= elapsed
  if (e.intent === "interrupted") {
    e.cooldown = Math.max(0, e.cooldown - elapsed)
    if (e.cooldown <= 1e-8) {
      release(e, 0)
    }
    return
  }
  // The rival commits to a lightning parry on seeing the warning. A busy, stunned or
  // mistimed rival misses the window. The same storm state is used by both combatants.
  if (g.thunder && g.storm.target === e) {
    if (!mind.watching) {
      mind.watching = true
      mind.returnAt = g.random() < 0.39 + e.phase * 0.14 ? 0.13 + g.random() * 0.14 : -1
    }
    if (mind.returnAt > 0 && e.intent === "move" && g.storm.eta < 0.63 && !e.blade.attacking && !mind.shots)
      prepare(g, e, "parry", 0.64)
    if (e.intent === "parry" && g.storm.eta <= mind.returnAt && g.storm.parry(e)) {
      e.blade.feedback("parry")
      g.soundFX.push("reflect")
    }
  } else mind.watching = false
  if (mind.shots > 0) {
    if ((mind.cadence -= dt * (e.charged ? RAPID : 1)) <= 0) shoot(g, e)
    return
  }
  if (e.intent === "move") {
    if (!e.blade.attacking) e.aim.copy(mind.target)
    if (mind.recover <= 0 && !e.blade.attacking) decide(g, e, range)
    return
  }
  if (e.intent === "flame" && (!g.fire || mind.worldSeen !== g.worldEpoch)) return release(e, 0.43)
  const tick = e.intent === "snap" ? elapsed : dt
  e.cooldown = Math.max(0, e.cooldown - tick)
  if (e.intent === "reload") e.reload = e.cooldown
  e.tell = 1 - e.cooldown / e.wind
  if (e.cooldown > 0.22 && ["shoot", "dash", "slash", "flame", "guard"].includes(e.intent)) {
    e.aim.copy(mind.target)
    if (e.intent === "shoot") {
      e.aim.x += mind.offsetX
      e.aim.y += mind.offsetY
    }
  }
  if (e.cooldown <= 1e-8) commit(g, e)
}

function travel(g, e, dt, range) {
  const mind = e.brain
  if ((mind.sidestep -= dt) <= 0) {
    mind.lateral *= -1
    mind.sidestep = 0.77 + g.random() * 1.2
  }
  const rush = e.phase === 2 || (e.phase === 3 && mind.turns % 2 === 1) || g.lift || mind.seenGuard
  const wanted = rush ? 2.1 : 5.4
  const near = range < 1.7
  const forward =
    mind.retreat > 0 && range < 6.5 ? -4.1 : near ? -2.6 : range > wanted ? (rush ? 4.25 : 2.4) : -0.35
  const side = mind.lateral * (mind.visible ? 1.8 : 3.1)
  const free = e.intent === "move" && !mind.shots
  const immobile = e.stun > 0 || e.intent === "interrupted"
  const speed = immobile ? 0 : ((free ? 1 : 0.13) * (e.charged ? HASTE : 1) * dt) / STEP
  const dir = aim.subVectors(mind.target, e.p).setY(0).normalize()
  e.v.x = (dir.x * forward + dir.z * side) * speed
  e.v.z = (dir.z * forward - dir.x * side) * speed
  if (g.lift && g.worldAge > 1.1 && !immobile && e.p.y > mind.target.y + 1.1) e.v.y = Math.min(-3.6, e.v.y)
  if (!g.lift && e.safety > 0 && e.v.y < -5) {
    e.safety = 0
    e.brake = 1.4
    e.v.y = 0
  }
  if (e.brake > 0) e.v.y = Math.max(-3.6, e.v.y)
  dashStep(g, e, e.p, e.v, STEP)
  if (!e.blade.stride) e.speed = Math.min(1, Math.hypot(e.v.x, e.v.z) / 3)
  // Keep the models distinct even where opponents meet vertically at the ceiling.
  if (Math.abs(g.eye.y - e.p.y) < 1.18) {
    const overlap = sight.subVectors(e.p, g.eye).setY(0)
    const length = overlap.length()
    if (length > 1e-5 && length < 1.08) e.p.addScaledVector(overlap, (1.08 - length) / length)
  }
  g.moveBody(e.p, e.v, e.high, e)
}

export function advanceRival(g, e) {
  const dt = g.playerStep
  e.snapAge += dt
  e.safety -= STEP
  e.brake -= STEP
  e.motion += dt * (e.charged ? HASTE : 1)
  e.blade.step(dt, e.charged)
  const cost = e.flames.advance(STEP, g.fire, e.max)
  if (cost) g.hurtActor(e, cost, false)
  if (!e.health) return
  observe(g, e, dt)
  const range = e.brain.target.distanceTo(e.p)
  if (e.stun > 0) {
    e.blade.reset()
    e.brain.shots = 0
    if (e.intent !== "move") release(e, 0.45)
  } else think(g, e, dt, range)
  travel(g, e, dt, range)
  sweep(g, e)
}
