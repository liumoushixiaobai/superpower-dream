import { MathUtils, Vector3 } from "three"
import { STEP } from "../../src/trial.js"

export const breakCount = 3
export const rebirthReward = 30
export const fireTime = 0.42
export const coreHealth = 15
export const collapseTime = 2
export const trailLife = 3.2
export const trailRadius = 1.2
export const gapWidth = 3.6
export const shockRange = 22
export const range = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const bellRadius = 0.78

// Both the floor marks and the hit test use the cast's locked footprint.
function circle(center, outer, inner = 0) {
  return {
    center: center.clone(),
    outer,
    inner,
    contains(point) {
      const distance = range(center, point)
      return distance >= inner && distance <= outer
    },
  }
}

// Orient a walkable gap across the wave, on the side with room to strafe.
function stomp(game, boss) {
  const center = boss.p.clone()
  const side = game.eye.clone().sub(center).setY(0)
  side.set(side.z, 0, -side.x).normalize()
  if (!side.lengthSq()) {
    side.x = 1
  }
  if (game.random() < 0.5) {
    side.negate()
  }
  const offset = 3.4
  const target = game.eye.clone().addScaledVector(side, offset)
  game.bound(target)
  if (target.dot(side) - center.dot(side) < offset - 0.01) {
    side.negate()
  }
  return {
    center, side, offset, radius: 0, passed: false,
    damage: boss.phase === 1 ? 12 : 16,
    distanceToGap(point) {
      return point.dot(side) - center.dot(side) - offset
    },
    safe(point) {
      return Math.abs(this.distanceToGap(point)) <= gapWidth / 2 || range(point, center) > shockRange
    },
  }
}

export class StagFight {
  bell = new Vector3()
  facing = 0
  lastAttack = ""
  open = false
  kneeling = false
  drop = 0
  form = "deer"
  transition = 0
  purple = 0
  trails = []
  trailCooldown = 0
  summons = 0
  offerings = 0
  remaining = 0
  pulse = 0
  absorbed = 0

  constructor(boss, game) {
    boss.phase = 1
    boss.cooldown = 1
    this.schedule(game, boss)
    this.pose(boss, game)
  }

  get rebirth() {
    return this.form === "ashes" || this.form === "core"
  }

  testFlight(flight, boss) {
    if (this.open) {
      flight.test(boss, this.bell, bellRadius)
    }
  }

  weakHit(point) {
    return this.open && point.distanceTo(this.bell) <= bellRadius + 1e-6
  }

  pose(boss, game) {
    const target = boss.turn?.end ?? game.eye
    if (range(target, boss.p) > 0.01) {
      this.facing = Math.atan2(target.x - boss.p.x, target.z - boss.p.z)
    }
    this.open = !this.rebirth && boss.stun > 0
    this.kneeling = this.kneeling && this.open
    const bow = this.kneeling || this.transition > 0.55 || this.form === "ashes"
    this.drop = MathUtils.damp(this.drop, bow ? 0.57 : 0, 12, STEP)
    this.bell.set(Math.sin(this.facing) * 1.52, 0.22 - this.drop, Math.cos(this.facing) * 1.52)
    this.bell.add(boss.p)
  }

  schedule(game, boss) {
    const roll = game.random()
    let delay = 3 + roll * 2
    if (boss.phase === 2) {
      delay = 2 + roll * 1.5
      if (this.form === "revived") {
        delay /= 1.25
      }
    }
    boss.ready = game.time + delay
  }

  choose(game, boss) {
    if (!this.lastAttack) {
      return "charge"
    }
    const choices = ["charge", "blossoms", "stomp"]
    if (boss.phase === 2 && range(boss.p, game.eye) < 13) {
      choices.push("ring")
    }
    if (this.form === "deer") {
      // Teach absorption in the opening exchange, then mix it into the rotation.
      if (this.summons === 1 && this.lastAttack === "charge") {
        return "summon"
      }
      choices.push("summon")
    }
    const available = choices.filter((move) => move !== this.lastAttack)
    return available[Math.floor(game.random() * available.length)]
  }

  warn(game, boss, kind, index) {
    let duration = 1.25
    const turn = { kind, phase: "windup", index }
    if (kind === "ring") {
      duration = 1.7
      turn.zone = circle(boss.p, 10, 3.5)
    } else if (kind === "blossoms") {
      duration = index ? 0.85 : 1.12
      turn.zone = circle(game.eye, 2.65)
    } else if (kind === "stomp") {
      duration = 1.55
      turn.shock = stomp(game, boss)
    } else if (kind === "summon") {
      duration = 5
      game.summonGuards()
      this.absorbed = 0
      game.soundFX.push("templeBell")
    }
    boss.wind = duration
    boss.cooldown = duration
    boss.aim.copy(game.eye)
    turn.until = game.time + duration
    boss.turn = turn
    game.beginAttack(boss, boss.aim)
    game.soundFX.push("warning")
  }

  expose(game, boss, cause) {
    // A charge passes the player. Leave enough time to turn and aim.
    let duration = 1.45
    if (cause === "charge") {
      duration = 2.2
    } else if (cause === "bell") {
      duration = 3
    }
    this.kneeling = cause === "bell"
    game.finishTurn(boss, duration)
    boss.stun = duration
    this.schedule(game, boss)
    boss.ready = Math.max(boss.ready, game.time + duration)
    this.pose(boss, game)
    game.soundFX.push(this.kneeling ? "bellBreak" : "chime")
  }

  ignite(game, boss) {
    boss.phase = 2
    this.transition = 1.4
    game.finishTurn(boss, this.transition)
    this.schedule(game, boss)
    game.soundFX.push("templeBell", "stagFire")
  }

  collapse(game, boss) {
    this.form = "ashes"
    this.remaining = collapseTime
    this.transition = 0
    this.purple = 0
    this.trails.length = 0
    this.shock = null
    game.finishTurn(boss, Infinity)
    boss.stun = 0
    boss.strike = 0
    boss.burn = 0
    boss.speed = 0
    boss.health = coreHealth
    boss.max = coreHealth
    this.pose(boss, game)
    for (const guard of game.enemies) {
      if (!guard.boss && guard.health) {
        game.finishTurn(guard, Infinity)
        guard.speed = 0
      }
    }
    game.soundFX.push("templeBell")
  }

  advanceRebirth(game, boss) {
    boss.hurt = Math.max(0, boss.hurt - STEP * 4)
    this.pose(boss, game)
    if (this.form === "ashes") {
      this.remaining = Math.max(0, this.remaining - STEP)
      if (this.remaining < 1e-8) {
        this.form = "core"
        this.remaining = 8
        boss.radius = 1.05
        boss.high = 1.58
        boss.p.y = boss.high
      }
      return
    }
    this.advanceCountdown(game, boss, STEP)
    if (this.form === "revived") {
      return
    }
    this.pulse -= STEP
    if (this.pulse <= 0) {
      game.soundFX.push("heartbeat")
      this.pulse = 0.23 + this.remaining * 0.07
    }
  }

  // A sacrifice can exhaust the clock before projectiles resolve in the same tick.
  advanceCountdown(game, boss, seconds) {
    this.remaining = Math.max(0, this.remaining - seconds)
    if (this.remaining >= 1e-8) {
      return
    }
    this.form = "revived"
    this.transition = 1.15
    boss.max = game.section.waves[0].health
    boss.health = boss.max * 0.4
    boss.radius = 1.48
    boss.high = 2
    boss.p.y = boss.high
    boss.burn = 0
    boss.phase = 2
    for (const guard of game.enemies) {
      if (!guard.boss && guard.health) {
        game.finishTurn(guard, this.transition)
      }
    }
    this.schedule(game, boss)
    game.soundFX.push("inferno", "templeBell")
  }

  absorb(game, boss, guard) {
    guard.health = 0
    guard.turn = null
    if (this.form === "core") {
      if (this.offerings < 8) {
        this.advanceCountdown(game, boss, 0.5)
      }
      this.offerings++
    } else {
      const amount = boss.phase === 1 ? 3 : 4
      const before = boss.health
      boss.health = Math.min(boss.max, before + (this.purple ? amount / 2 : amount))
      this.absorbed += boss.health - before
    }
    game.soundFX.push("chime")
  }

  advanceHazards(game) {
    this.trailCooldown = Math.max(0, this.trailCooldown - STEP)
    for (const trail of this.trails) {
      trail.life -= STEP
      if (trail.life <= 0 || this.trailCooldown) {
        continue
      }
      const along = MathUtils.clamp(
        (game.eye.x - trail.start.x) * trail.direction.x + (game.eye.z - trail.start.z) * trail.direction.z,
        0, trail.length,
      )
      const x = trail.start.x + along * trail.direction.x
      const z = trail.start.z + along * trail.direction.z
      if (Math.hypot(game.eye.x - x, game.eye.z - z) <= trailRadius) {
        this.trailCooldown = 1
        game.damage(4)
      }
    }
    while (this.trails[0]?.life <= 0) {
      this.trails.shift()
    }
    const shock = this.shock
    if (shock) {
      shock.radius += STEP * 11
      if (!shock.passed && range(game.eye, shock.center) <= shock.radius) {
        shock.passed = true
        if (!shock.safe(game.eye)) {
          game.damage(shock.damage, shock.center)
        }
      }
      if (shock.radius >= shockRange) {
        this.shock = null
      }
    }
  }

  label(boss) {
    const health = "　" + Math.ceil(boss.health) + " / " + boss.max
    if (this.form === "ashes") {
      return "浴火重生"
    }
    if (this.form === "core") {
      return "火焰核心" + health
    }
    if (this.form === "revived") {
      return "白烬鹿 · 狂暴" + health
    }
    const phase = boss.phase === 1 ? "雪山神鹿" : "白烬降世"
    return "白烬鹿 · " + phase + health
  }

  safe(game, boss) {
    const shock = boss.turn?.shock ?? this.shock
    if (shock && !shock.passed) {
      return shock.safe(game.eye)
    }
    const zone = boss.turn?.zone
    return this.open || (!!zone && !zone.contains(game.eye))
  }

  hint(game, boss) {
    if (this.form === "ashes") {
      return "灰烬聚集　·　准备攻击核心"
    }
    if (this.form === "core") {
      return "复活倒计时 " + this.remaining.toFixed(1) + " 秒　·　献祭 " + this.offerings
    }
    const shock = boss.turn?.shock ?? this.shock
    if (shock && !shock.passed) {
      if (shock.safe(game.eye)) {
        return "踏地　·　已在安全区"
      }
      const right = shock.side.x * Math.cos(game.yaw) - shock.side.z * Math.sin(game.yaw)
      if (Math.abs(right) < 0.65) {
        return "神鹿踏地　·　移入青色带"
      }
      return right * shock.distanceToGap(game.eye) > 0 ? "神鹿踏地　·　向左进青色带" : "神鹿踏地　·　向右进青色带"
    }
    if (this.open) {
      const action = this.kneeling ? "白烬鹿低头　·　射击金铃" : "瞄准金铃　·　伤害翻倍"
      return action + "　" + boss.stun.toFixed(1) + " 秒"
    }
    if (this.transition) {
      return this.form === "revived" ? "浴火重生　·　最后一战" : "白烬降世　·　小心折返"
    }
    const turn = boss.turn
    if (!turn || turn.phase === "approach" || turn.phase === "recover") {
      return ""
    }
    switch (turn.kind) {
      case "charge":
        return turn.repeat ? "鹿角折返　·　再向两侧跑" : "鹿角冲撞　·　向两侧跑"
      case "ring":
        return "白烬领域　·　靠近白烬鹿或远离"
      case "summon":
        return this.purple ? "紫炎压制　·　回血减半" : "万兽朝拜　·　焚天打断回血"
      case "blossoms":
        return "天降三火　" + (turn.index + 1) + "/3　·　跑出红圈"
      default:
        return ""
    }
  }
}
