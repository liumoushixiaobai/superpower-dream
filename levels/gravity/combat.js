import { Vector3 } from "three"
import { clamp, distance, zAt } from "../../src/lands.js"
import { contact as recordContact } from "../../src/contact.js"
import { STEP } from "../../src/trial.js"
import { Crossing, guardHeight } from "../combat.js"
import { gardens, bankAt, surfaceAt, floorAt } from "./level.js"

const contact = 1e-6
const stride = 0.12
const meleeHeight = 1.5

export function liftLimit(room, altitude) {
  return Math.min(room.ceiling, altitude + 10)
}

export class Garden extends Crossing {
  drops = 0
  activated = 0

  enterBeat() {
    super.enterBeat()
    // Route-specific reinforcements belong to this run only.
    this.rooms = gardens.map((room) => ({ ...room, waves: room.waves.slice() }))
  }

  get sections() {
    return this.rooms
  }

  openSection(index) {
    this.claimed = null
    this.response = null
    super.openSection(index)
  }

  get goals() {
    return this.claimed ? [] : this.section.goals
  }

  get ceiling() {
    return this.lift ? this.liftHeight : liftLimit(this.section, this.altitude)
  }

  get altitude() {
    return this.eye.y - this.height
  }

  get below() {
    return surfaceAt(this.eye.x, this.d)
  }

  get clearance() {
    return this.altitude - this.ground(this.eye)
  }

  get grounded() {
    return !this.lift && this.clearance <= contact
  }

  dropTargets() {
    return this.enemies.filter(
      (enemy) => enemy.health && !enemy.ranged && this.section.ceiling - this.ground(enemy.p) >= 6,
    )
  }

  get canDrop() {
    const targets = this.dropTargets()
    return targets.length > 0 && targets.every((enemy) => enemy.p.y - enemy.high - this.ground(enemy.p) >= 6)
  }

  get waveCleared() {
    return !!this.claimed && super.waveCleared
  }

  entryPoint(batch, index) {
    const [x, d] = batch.guards[index]
    return new Vector3(x, floorAt(x, d) + guardHeight, zAt(d))
  }

  canStartWave() {
    return true
  }

  groundAt(d, x) {
    return floorAt(x, d)
  }

  outsideLand(p) {
    return p.y < this.ground(p)
  }

  launch(shot, owner) {
    super.launch(shot, owner)
    if (!owner) {
      this.correctParallax(shot)
    }
  }

  visibleFromPlayer(enemy) {
    const direction = enemy.p.clone().sub(this.eye)
    const length = direction.length()
    return this.trace(this.eye, direction.normalize(), length).distance >= length
  }

  inAttackRange(enemy, d) {
    if (!super.inAttackRange(enemy, d)) {
      return false
    }
    if (enemy.ranged) {
      return this.visibleFromPlayer(enemy)
    }
    return !this.lift && !enemy.v.y && Math.abs(enemy.p.y - enemy.high - this.altitude) <= meleeHeight
  }

  action() {
    const descending = this.brakeAvailable()
    super.action()
    if (descending && this.brake > 0) {
      // One brake lasts until landing, even off the highest parapet.
      this.brake = Math.max(this.brake, this.altitude / 3.6 + 0.25)
    }
  }

  setWorld(power, source) {
    super.setWorld(power, source)
    if (this.lift) {
      this.brake = 0
      this.liftHeight = liftLimit(this.section, this.altitude)
    }
  }

  // Follow continuous inclines on foot. Resolve axes separately so a solid
  // retaining wall lets you slide along it without stepping through it.
  moveAcross(p, velocity, height, dt) {
    const feet = p.y - height
    const walking = !this.lift && feet <= this.ground(p) + contact
    const maxStep = feet + (walking ? stride : contact)
    const d = clamp(distance(p) - velocity.z * dt, this.section.start - 3, this.nextGate)
    if (floorAt(p.x, d) <= maxStep) {
      p.z = zAt(d)
    }
    const x = clamp(p.x + velocity.x * dt, bankAt(distance(p), -1) + 0.6, bankAt(distance(p), 1) - 0.6)
    if (floorAt(x, distance(p)) <= maxStep) {
      p.x = x
    }
    const floor = this.ground(p)
    if (walking && Math.abs(feet - floor) <= stride) {
      p.y = floor + height
    }
  }

  moveBody(p, velocity, height) {
    const walking = this.grounded
    this.moveAcross(p, velocity, height, STEP * (this.intermission ? 1.7 : 1))
    if (walking && !this.grounded) {
      this.safety = 1.4
    }
    this.verticalStep(p, velocity, height)
    if (this.health && this.grounded && this.goals.includes(this.below)) {
      this.claim(this.below)
    }
  }

  claim(ridge) {
    this.claimed = ridge
    this.activated++
    this.activatedAt = this.time
    this.response = this.section.responses?.find((response) => response.goal === ridge)
    if (this.response) {
      this.section.waves.push(this.response.wave)
    }
    this.soundFX.push("chime")
  }

  verticalStep(p, velocity, height, enemy) {
    const before = p.y - height
    const floor = this.ground(p)
    if (this.lift) {
      const rising = enemy ? Math.min(this.worldAge, this.time - enemy.born) : this.worldAge
      velocity.y = Math.min(11, 11 * rising)
    } else {
      velocity.y = Math.max(-22, velocity.y - 17 * STEP)
    }
    const after = before + velocity.y * STEP
    const limit = enemy ? this.section.ceiling : this.ceiling
    if (after >= limit) {
      p.y = limit + height
      velocity.y = 0
      return
    }
    if (after > floor) {
      p.y = after + height
      return
    }
    p.y = floor + height
    const impact = -velocity.y
    velocity.y = 0
    if (before > floor + contact) {
      this.land(impact, enemy)
    }
  }

  land(impact, enemy) {
    if (enemy) {
      if (impact > 12.4) {
        this.hurtActor(enemy, (impact - 12) * 1.35)
        recordContact(this, "land", enemy.p, "stone", enemy)
        if (!enemy.health) {
          this.drops++
          this.lastDrop = this.time
          this.soundFX.push("crash")
        }
      }
      return
    }
    if (impact > 12.4 && this.brake <= 0) {
      this.damage((impact - 12) * 4)
    }
    this.safety = 0
    this.brake = 0
  }

  moveGuard(enemy, dt) {
    this.moveAcross(enemy.p, enemy.v, enemy.high, dt)
  }

  walk(enemy, reach, speed, orbit) {
    // Sentries keep their assigned firing position when gravity flips.
    if (!enemy.ranged) {
      super.walk(enemy, reach, speed, orbit)
    }
  }

  attackAt(enemy) {
    if (!enemy.ranged) {
      this.verticalStep(enemy.p, enemy.v, enemy.high, enemy)
      if (!enemy.health) {
        return
      }
      const foot = enemy.p.y - enemy.high
      const airborne = this.lift || enemy.v.y !== 0
      const part = surfaceAt(enemy.p.x, distance(enemy.p))
      const climbing = part?.destination && part.destination === this.below
      if (airborne || climbing || Math.abs(foot - this.altitude) > meleeHeight) {
        this.status(enemy, enemy)
        enemy.speed = 0
        enemy.strike = 0
        if (enemy.turn) {
          this.finishTurn(enemy, 0.3)
        }
        // Take the last few metres of the slope before turning towards
        // the player. A diagonal chase here would run into the side wall.
        if (climbing && !airborne && !enemy.stun && this.time - enemy.born > 0.32) {
          const top = { x: enemy.p.x, z: zAt(part.crest + Math.sign(part.h1 - part.h0)) }
          super.walk(enemy, 0, 3.9, 0, top)
        }
        return
      }
    }
    super.attackAt(enemy)
  }
}
