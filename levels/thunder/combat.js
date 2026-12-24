import { Vector3 } from "three"
import { clamp, distance, zAt } from "../../src/lands.js"
import { CHARGE } from "../../src/powers.js"
import { CAPACITY, STEP } from "../../src/trial.js"
import { Crossing, CrossingStorm } from "../combat.js"
import { bayDepth, bayWidth, doorX, halls, passageWidth, warningTime } from "./level.js"
import { clearance, hallRoutes } from "./routes.js"
import { HallStorm, RayFight } from "./ray.js"

const maxGuardSpeed = 4.8

class OrganStorm extends CrossingStorm {
  advance(dt, player, enemies, random) {
    const strike = super.advance(dt, player, enemies, random)
    if (strike?.reflectedBy === "player") {
      player.recharge()
    }
    return strike
  }
}

export class WindOrgan extends Crossing {
  guardMoveRate = 0.75
  parries = 0
  chargedUntil = 0

  get sections() {
    return halls
  }

  openSection(index) {
    super.openSection(index)
    const boss = this.boss
    if (!boss) {
      if (!this.time) {
        this.storm = new OrganStorm()
      }
      return
    }
    boss.ray = new RayFight(boss)
    this.storm = new HallStorm(this)
    if (!this.time) {
      this.setWorld(2)
      this.pitch = Math.atan2(boss.p.y - this.eye.y, distance(boss.p) - this.d)
    }
  }

  damage(amount, source, projectile) {
    const ray = this.boss?.ray
    if (ray && (source || this.thunder) && this.stageTime - ray.lastHit < 0.6) {
      return
    }
    const before = this.health
    super.damage(amount, source, projectile)
    if (ray && this.health < before) {
      ray.lastHit = this.stageTime
    }
  }

  hurtActor(enemy, damage, direct = true) {
    super.hurtActor(enemy, damage, direct)
    if (enemy.ray && enemy.phase === 1 && enemy.health > 0 && enemy.health <= enemy.max / 2) {
      enemy.phase = 2
      this.soundFX.push("rayPhase")
    }
  }

  get duelHint() {
    const ray = this.boss?.ray
    if (!ray) {
      return ""
    }
    if (ray.vulnerable) {
      const remaining = ray.exposureTime - (this.stageTime - ray.started)
      return "瞄准胸口　" + Math.max(0, remaining).toFixed(1) + " 秒"
    }
    const danger = ray.threatens(this.eye)
    switch (ray.move) {
      case "fall":
        return "弹反成功　·　准备连射"
      case "dive":
        return danger ? "折翼俯击　·　向两侧跑" : "折翼俯击　·　已躲开"
      case "chord":
        return danger ? "风琴齐鸣　·　前后移动" : "风琴齐鸣　·　已离开电带"
      case "overload":
        return danger ? "雷霆过载　·　躲进电流间" : "雷霆过载　·　已在安全位置"
      default:
        return ""
    }
  }

  get exitWaypoint() {
    const room = this.section
    const d = this.d < room.gate - 1 ? room.gate : this.nextGate
    const exit = new Vector3(room.exitX, this.height, zAt(d))
    return hallRoutes[this.beat].waypoint(this.eye, exit)
  }

  get overcharge() {
    return Math.max(0, this.chargedUntil - this.time)
  }

  // A clean parry also rescues an empty pistol mid-reload. A missed parry
  // still grants the regular charged speed, but costs health and ammunition.
  recharge() {
    this.parries++
    this.extendCharge()
  }

  extendCharge() {
    this.player.charged = CHARGE
    this.chargedUntil = this.time + CHARGE
    this.ammo = CAPACITY
    this.reload = 0
  }

  launch(shot, owner) {
    super.launch(shot, owner)
    if (!owner && this.overcharge) {
      this.ammo = CAPACITY
    }
  }

  groundAt() {
    return 0
  }

  outsideLand(p) {
    if (p.y < 0 || p.y > this.section.ceiling) {
      return true
    }
    const room = this.section
    const d = distance(p)
    if (d >= room.gate) {
      return !this.intermission || Math.abs(p.x - room.exitX) > passageWidth / 2
    }
    if (p.x < room.left || p.x > room.right) {
      return !room.ports.some((door) => {
        const depth = (p.x - doorX(room, door)) * door.side
        return this.doorOpen(door) && depth >= 0 && depth <= bayDepth && Math.abs(d - door.d) < bayWidth / 2
      })
    }
    return d < room.back || hallRoutes[this.beat].solid.some((box) => box.containsPoint(p))
  }

  moveBody(p, velocity, height) {
    if (this.intermission) {
      velocity.multiplyScalar(1.6)
    }
    const before = distance(p)
    p.addScaledVector(velocity, STEP)
    const room = this.section
    const threshold = room.gate - clearance
    const half = passageWidth / 2 - clearance
    const aligned = Math.abs(p.x - room.exitX) <= half
    if (this.intermission && distance(p) > threshold && (aligned || before > threshold)) {
      p.x = clamp(p.x, room.exitX - half, room.exitX + half)
      p.z = zAt(Math.min(distance(p), this.nextGate))
    } else {
      this.bound(p)
    }
    p.y = height
    velocity.y = 0
  }

  bound(p) {
    const room = this.section
    p.x = clamp(p.x, room.left + clearance, room.right - clearance)
    p.z = zAt(clamp(distance(p), room.back + clearance, room.gate - clearance))
    hallRoutes[this.beat].slide(p)
  }

  inAttackRange(enemy, range) {
    if (enemy.boss) {
      return false
    }
    const { left, right } = this.section
    if (enemy.p.x < left + clearance || enemy.p.x > right - clearance) {
      return false
    }
    return super.inAttackRange(enemy, range) && this.clearShot(enemy.p, this.eye)
  }

  walk(enemy, reach, speed, orbit) {
    const routes = hallRoutes[this.beat]
    const target = routes.waypoint(enemy.p, this.eye)
    if (target === this.eye) {
      super.walk(enemy, reach, speed, orbit, target, routes.lateralRoom(enemy.p))
    } else {
      super.walk(enemy, 0, speed, 0, target, 0)
    }
  }

  moveGuard(enemy, dt) {
    // dt includes lightning haste. Cap the combined stride, including
    // strafing and crowd separation, below the player's normal run speed.
    enemy.v.clampLength(0, (maxGuardSpeed * STEP) / dt)
    super.moveGuard(enemy, dt)
  }

  // The door warning is tied to spawn time. If the hall is full the door
  // stays lit until a place opens, including partial waves.
  get incoming() {
    if (this.remaining) {
      const current = this.section.waves[this.wave - 1]
      return current.doors.some((door) => door.side) ? current : undefined
    }
    const next = this.section.waves[this.wave]
    if (next && this.time - this.lastEntry >= next.delay - warningTime) {
      return next
    }
  }

  canStartWave(batch) {
    return !this.wave || this.time - this.lastEntry >= batch.delay
  }

  doorOpen(door) {
    const current = this.section.waves[this.wave - 1]
    return current.doors.includes(door) && this.time - this.lastEntry < 1.4
  }

  entryPoint(batch, index) {
    if (batch.boss) {
      const [door] = batch.doors
      return new Vector3(door.x, 2, zAt(door.d))
    }
    // Alternate doors even when the last wave has only two vacant slots.
    const door = batch.doors[index % batch.doors.length]
    const room = this.section
    const x = doorX(room, door)
    return this.entrySpace(() => {
      if (!door.side) {
        const depth = door.d - 1.7 + this.scatter() * 5
        return new Vector3(x + (this.scatter() - 0.5) * door.width, 1.06, zAt(depth))
      }
      const offset = (this.scatter() - 0.5) * (bayWidth - 1.35)
      const depth = bayDepth - clearance - this.scatter() * 0.8
      return new Vector3(x + door.side * depth, 1.06, zAt(door.d + offset))
    })
  }

  // Reinforcements cross the recessed bay before they can take an attack
  // slot. Even a player standing at the threshold gets time to respond.
  attackAt(enemy) {
    if (enemy.ray) {
      this.status(enemy, enemy)
      if (enemy.health && !enemy.stun) {
        enemy.ray.update(this)
      }
      return
    }
    const room = this.section
    const insideX = clamp(enemy.p.x, room.left + clearance, room.right - clearance)
    const gap = insideX - enemy.p.x
    if (!gap) {
      super.attackAt(enemy)
      return
    }
    this.status(enemy, enemy)
    enemy.ready = this.time + 0.32
    enemy.speed = 1
    const step = STEP * Math.min(5.4 * this.guardMoveRate * enemy.pace, maxGuardSpeed)
    enemy.p.x += clamp(gap, -step, step)
  }
}
