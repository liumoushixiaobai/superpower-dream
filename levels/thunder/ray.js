import { MathUtils, Vector3 } from "three"
import { distance, zAt } from "../../src/lands.js"
import { CHARGE } from "../../src/powers.js"
import { STEP } from "../../src/trial.js"
import { CrossingStorm } from "../combat.js"
import { rayHall } from "./level.js"

export const lockTime = 1.25
export const strikeRadius = 3
const hoverHeight = 4.3
const coreRadius = 1.05
const landingTime = 0.75
const waveDelay = 1.15
const pulseTime = 0.3
const flatDistance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

// The warning paint and the hit test use the very same finite strip.
function lane(origin, dx, dz, length, width) {
  return {
    origin, dx, dz, length, width,
    contains(point) {
      const x = point.x - origin.x
      const z = point.z - origin.z
      const along = x * dx + z * dz
      return along >= 0 && along <= length && Math.abs(x * dz - z * dx) <= width / 2
    },
  }
}

function wallDistance(p, dx, dz) {
  const x = dx > 0 ? rayHall.right : rayHall.left
  const z = zAt(dz > 0 ? rayHall.back : rayHall.gate)
  return Math.min(dx ? (x - p.x) / dx : Infinity, dz ? (z - p.z) / dz : Infinity)
}

function diveLane(origin, player) {
  const heading = Math.atan2(player.x - origin.x, player.z - origin.z)
  const dx = Math.sin(heading)
  const dz = Math.cos(heading)
  const length = Math.min(wallDistance(origin, dx, dz), flatDistance(origin, player) + 4)
  return lane(origin, dx, dz, length, 8)
}

function spokes(origin) {
  return Array.from({ length: 8 }, (_, index) => {
    const dx = Math.sin(index * Math.PI / 4)
    const dz = Math.cos(index * Math.PI / 4)
    return lane(origin, dx, dz, wallDistance(origin, dx, dz), 1.8)
  })
}

function chord(row) {
  const strips = []
  for (let d = rayHall.back + 2 + row * 4; d < rayHall.gate; d += 8) {
    strips.push(lane(new Vector3(rayHall.left, 0, zAt(d)), 1, 0, rayHall.width, 4))
  }
  return strips
}

// Thunder still chooses its victim with the chapter's two-miss guarantee.
// In the hall a player lock paints a fixed circle instead of following the player.
export class HallStorm extends CrossingStorm {
  constructor(game) {
    super()
    this.game = game
    this.schedule()
  }

  schedule() {
    const minimum = this.game.boss?.phase === 2 ? 5 : 6
    this.wait = minimum + this.game.random() * 3 - lockTime
  }

  reset() {
    super.reset()
    this.schedule()
  }

  get inCircle() {
    return flatDistance(this.game.eye, this.at) <= strikeRadius
  }

  canParryFor(target) {
    return target === "player" && super.canParryFor(target) && this.inCircle
  }

  advance(dt, game, enemies, random) {
    this.flash = Math.max(0, this.flash - dt)
    const boss = game.boss
    if (!boss) {
      this.target = undefined
      return
    }
    if (boss.ray.grounded) {
      return
    }
    if (this.wait > 0) {
      this.wait -= dt
      return
    }
    if (!this.target) {
      this.target = this.chooseTarget(enemies, random)
      this.eta = lockTime
      this.at.copy(game.eye)
    }
    if (this.target === boss) {
      this.at.copy(boss.p)
    }
    this.eta -= dt
    if (this.eta > 1e-9) {
      return
    }

    const playerLock = this.target === "player"
    this.misses = playerLock ? 0 : this.misses + 1
    this.reflected = this.guarded
    this.reflectedBy = this.guarded ? "player" : undefined
    this.target = undefined
    this.guarded = false
    this.eta = 0
    this.flash = 0.45
    this.schedule()

    if (this.reflected) {
      this.at.copy(boss.p)
      game.recharge()
      boss.ray.knockDown(game)
      return { victim: boss, damage: 12, reflected: true, reflectedBy: "player", chargesPlayer: true }
    }
    if (!playerLock) {
      boss.ray.overload(game)
      return { victim: boss, damage: 4, chargesPlayer: false }
    }
    if (!this.inCircle) {
      game.soundFX.push("thunder")
      boss.ray.expose(game)
      return
    }
    return { victim: "player", damage: 24, chargesPlayer: false }
  }
}

export class RayFight {
  move = "hover"
  lanes = []
  nextAttack = 2
  started = 0
  tell = 0
  lastHit = -Infinity
  previous = ""
  repeats = 0
  echo = false
  roll = 0
  fold = 0
  facing = 0
  core = new Vector3()
  wing = new Vector3()

  constructor(boss) {
    this.boss = boss
    boss.fly = true
    boss.radius = 1.52
    boss.phase = 1
    boss.p.y = hoverHeight
    boss.cooldown = 2
    this.core.copy(boss.p)
    this.core.z += 1.9
  }

  get grounded() {
    return this.move === "fall" || this.move === "down"
  }

  get vulnerable() {
    return this.move === "down" || this.move === "exposed"
  }

  get exposureTime() {
    return this.move === "down" ? CHARGE : 2
  }

  get interval() {
    return this.boss.phase === 1 ? 4 : 3
  }

  threatens(point) {
    return this.lanes.some((strip) => strip.contains(point))
  }

  weakHit(point) {
    return this.vulnerable && point.distanceTo(this.core) <= coreRadius + 1e-6
  }

  testFlight(flight) {
    flight.test(this.boss, this.core, this.vulnerable ? coreRadius : 0.64)
    const span = 1 - this.fold * 0.67
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const offset = (1.78 + i * 1.25) * side * span
        this.wing.set(Math.cos(this.facing) * offset, 0.14 + this.fold * 2, -Math.sin(this.facing) * offset)
        this.wing.add(this.boss.p)
        flight.test(this.boss, this.wing, 0.88 - i * 0.12)
      }
    }
  }

  begin(game, move, tell = 0) {
    this.move = move
    this.started = game.stageTime
    this.tell = tell
    this.released = false
    this.lanes = []
    this.echo = false
    this.boss.wind = tell || 1
    this.boss.cooldown = tell || 2
    if (tell) {
      this.boss.attackAim.copy(game.eye)
      game.soundFX.push("warning")
    }
  }

  attack(game) {
    let dive = game.random() < 0.5
    if (this.repeats >= 2) {
      dive = this.previous !== "dive"
    }
    const origin = this.boss.p.clone()
    if (dive && flatDistance(origin, game.eye) > 6) {
      this.begin(game, "dive", 1.4)
      this.lanes = [diveLane(origin, game.eye)]
    } else {
      this.begin(game, "chord", 1.3)
      this.row = Math.floor((distance(game.eye) - rayHall.back) / 4) % 2
      this.lanes = chord(this.row)
      this.echo = this.boss.phase === 2
    }
    this.repeats = this.previous === this.move ? this.repeats + 1 : 1
    this.previous = this.move
    this.nextAttack = this.started + this.interval
  }

  overload(game) {
    this.begin(game, "overload", 1.5)
    this.lanes = spokes(this.boss.p.clone())
    this.nextAttack = this.started + this.interval
    game.soundFX.push("rayCharge")
  }

  knockDown(game) {
    this.begin(game, "fall")
    this.takeoff = this.boss.p.clone()
    const slide = game.eye.clone().sub(this.takeoff).setY(0)
    // Leave the receiver above the gun and below the crosshair on landing.
    const length = Math.min(9, Math.max(0, slide.length() - 7.5))
    this.landing = this.takeoff.clone().add(slide.setLength(length))
    this.landing.y = 1.08
  }

  expose(game) {
    this.begin(game, "exposed")
  }

  release(game) {
    const boss = this.boss
    this.released = true
    boss.strike = 1
    boss.attackSerial++
    boss.cooldown = 2
    if (this.move === "dive") {
      this.travel = 0
      this.connected = false
      return
    }
    if (this.threatens(game.eye)) {
      game.damage(this.move === "overload" ? 16 : 12, boss.p)
    }
    game.soundFX.push(this.move === "overload" ? "rayBurst" : "rayChord")
  }

  rush(game) {
    const path = this.lanes[0]
    const p = this.boss.p
    this.travel = Math.min(path.length, this.travel + 31 * STEP)
    p.x = MathUtils.clamp(path.origin.x + path.dx * this.travel, rayHall.left + 1.6, rayHall.right - 1.6)
    p.z = MathUtils.clamp(path.origin.z + path.dz * this.travel, zAt(rayHall.gate - 1.6), zAt(rayHall.back + 1.6))
    p.y = MathUtils.lerp(path.origin.y, 1.68, Math.min(1, this.travel / 5))
    const along = (game.eye.x - path.origin.x) * path.dx + (game.eye.z - path.origin.z) * path.dz - this.travel
    if (!this.connected && Math.abs(along) < 1.5 && path.contains(game.eye)) {
      this.connected = true
      game.meleeHit(this.boss, 20)
    }
    if (this.travel >= path.length || this.boss.stun) {
      this.begin(game, "hover")
    }
  }

  hover(game) {
    const p = this.boss.p
    const t = game.stageTime
    const span = Math.min(1, t / 2)
    const x = rayHall.center + 12 * Math.sin(t * 0.58) * span
    const d = rayHall.start + 15 + Math.cos(t * 0.42) * 7
    p.x = MathUtils.damp(p.x, x, 0.86, STEP)
    p.z = MathUtils.damp(p.z, zAt(d), 0.95, STEP)
    p.y = MathUtils.damp(p.y, hoverHeight + Math.sin(t * 2) * 0.69, 2.9, STEP)
    if (t >= this.nextAttack && !game.slow && game.storm.target !== "player") {
      this.attack(game)
    }
  }

  update(game) {
    const boss = this.boss
    const age = game.stageTime - this.started
    const remaining = this.tell - age
    boss.aim.copy(game.eye)
    boss.motion += STEP
    boss.hurt = Math.max(0, boss.hurt - STEP * 4)
    boss.strike = Math.max(0, boss.strike - STEP * 3)
    if (this.move === "hover") {
      this.hover(game)
    } else if (this.move === "fall") {
      const t = Math.min(1, age / landingTime)
      boss.p.lerpVectors(this.takeoff, this.landing, 1 - (1 - t) ** 2)
      boss.p.y = MathUtils.lerp(this.takeoff.y, this.landing.y, t * t)
      this.roll = Math.sin(t * Math.PI) * 1.12 + t * 0.12
      if (t >= 1) {
        this.begin(game, "down")
        game.soundFX.push("crash")
        // Give the full firing window after the fall, including the last shot.
        game.extendCharge()
      }
    } else if (this.vulnerable) {
      if (age >= this.exposureTime) {
        this.nextAttack = game.stageTime + 0.85
        this.begin(game, "hover")
      }
    } else if (remaining > 1e-9) {
      boss.cooldown = remaining
    } else {
      if (!this.released) {
        this.release(game)
      }
      if (this.move === "dive") {
        this.rush(game)
      } else if (-remaining >= pulseTime) {
        if (this.echo) {
          this.begin(game, "chord", waveDelay - pulseTime)
          this.lanes = chord(1 - this.row)
        } else {
          this.begin(game, "hover")
        }
      }
    }
    const target = this.move === "dive" ? this.lanes[0] : null
    const face = target
      ? Math.atan2(target.dx, target.dz)
      : Math.atan2(game.eye.x - boss.p.x, game.eye.z - boss.p.z)
    this.facing += Math.atan2(Math.sin(face - this.facing), Math.cos(face - this.facing)) * STEP * 9
    if (!this.grounded) {
      this.roll = MathUtils.damp(this.roll, 0, 8, STEP)
    }
    let fold = 0
    if (this.move === "overload" && remaining > 0) {
      fold = Math.min(1, age * 3, remaining * 8)
    } else if (target) {
      fold = 0.48
    }
    this.fold = MathUtils.damp(this.fold, fold, 17, STEP)
    this.core.set(Math.sin(this.facing), 0, Math.cos(this.facing)).multiplyScalar(1.9).add(boss.p)
  }
}
