import { Vector3 } from "three"
import { STEP } from "../../src/trial.js"
import { hands } from "../../src/powers.js"
import { advanceRival, prepareRival } from "../../src/rival.js"
import { Crossing, guardHeight } from "../combat.js"
import { arena, bayDoors, floorAt, funnel, shoreEnd, zones } from "./level.js"
import { hitsGate, onShore, Pursuit, surface } from "./terrain.js"

const duelHealth = [22, 26, 30]
const formations = [
  {
    start: 0,
    gate: 31,
    spawn: [0, 0],
    cap: 14,
    waves: [
      { count: 9, health: 1, group: 3 },
      { count: 9, health: 2, group: 3, shooters: 2, delay: 4.5 },
    ],
  },
  { start: 30, gate: 61, spawn: [30, 0], cap: 14, waves: [] },
  {
    start: 61,
    gate: 95,
    spawn: [64, 9],
    cap: 32,
    waves: [
      { count: 18, group: 5, health: 1 },
      { count: 18, group: 5, health: 1, shooters: 3, delay: 4.5 },
      { count: 18, group: 5, health: 1, shooters: 3, delay: 7 },
    ],
  },
  {
    start: 98,
    gate: 134,
    exit: shoreEnd,
    spawn: [100, 0],
    cap: 1,
    waves: duelHealth.map((health) => ({ count: 1, health, boss: true, role: "machine" })),
  },
]
export const encounters = formations.map((room, i) => ({ ...room, name: zones[i].name }))
const safeStep = 0.14
const bodyRadius = 0.23

function point(x, z, height = guardHeight) {
  return new Vector3(x, floorAt(x, z) + height, z)
}

export class MirrorSea extends Crossing {
  pursuit = new Pursuit()
  constructor(start = 0, run) {
    super(32, start, 4, run)
    // Start a fresh duel with a tap that keeps both fighters in the arena.
    // Walking here from the bay preserves the player's selection.
    if (this.boss) {
      this.selected = 2
    }
  }

  enterBeat() {
    super.enterBeat()
    this.limit = 5
    // The duel itself owns the rival's gestures, with no prologue cutscene.
    this.reflection = undefined
    this.rooms = encounters.map((room) => ({ ...room, waves: room.waves.slice() }))
  }

  get sections() {
    return this.rooms
  }

  get d() {
    return this.eye.x
  }

  placeAtStart() {
    const [x, z] = this.section.spawn
    this.eye.copy(point(x, z, this.height))
    this.yaw = -Math.PI / 2
    this.pitch = -0.025
    if (this.beat === 2) {
      this.yaw = Math.atan2(x - funnel.x, z - funnel.z)
    }
  }

  choosePower(id) {
    const match = this.shrine.match
    if (match) {
      if (hands[id - 1]) {
        match.choose(hands[id - 1])
      }
      return
    }
    this.change(this.active === id ? 0 : id)
  }

  setWorld(power, source) {
    super.setWorld(power, source)
    if (this.lift) {
      this.brake = 0
    }
  }

  ground(p) {
    return surface(p.x, p.z)
  }

  outsideLand(p) {
    return p.y < this.ground(p) || hitsGate(p)
  }

  // Patrols can still be behind the player after the fork. Only constrain
  // the player's return to the checkpoint, so pursuers never warp forward.
  moveAcross(p, v, height, dt, enemy) {
    const feet = p.y - height
    const walking = !this.lift && feet <= surface(p.x, p.z, bodyRadius) + 0.001
    const limit = feet + (walking ? safeStep : 0.002)
    const start = enemy ? -3.8 : this.section.start - 4
    const end = enemy ? this.section.gate : this.nextGate
    const x = Math.max(start, Math.min(end, p.x + v.x * dt))
    const z = p.z + v.z * dt
    if (onShore(x, p.z) && surface(x, p.z, bodyRadius) <= limit) {
      p.x = x
    }
    if (onShore(p.x, z) && surface(p.x, z, bodyRadius) <= limit) {
      p.z = z
    }
    const floor = surface(p.x, p.z, bodyRadius)
    if (walking && Math.abs(floor - feet) <= safeStep) {
      p.y = floor + height
    } else if (walking && !enemy) {
      this.safety = 1.4
    }
  }

  verticalStep(p, v, height, enemy) {
    const ground = surface(p.x, p.z, bodyRadius)
    const rising = this.lift && (enemy || this.hookTime <= 0)
    v.y = Math.max(-22, Math.min(11, v.y + (rising ? 11 : -17) * STEP))
    p.y += v.y * STEP
    if (rising && p.y >= ground + height + 6.5) {
      p.y = ground + height + 6.5
      v.y = 0
    }
    if (p.y > ground + height) {
      return
    }
    const speed = -v.y
    p.y = ground + height
    v.y = 0
    if (!enemy) {
      this.safety = 0
      this.brake = 0
    }
    if (speed > 12.4) {
      if (enemy) {
        this.hurtActor(enemy, (speed - 12) * 1.35)
      } else {
        this.damage((speed - 12) * 4)
      }
      this.soundFX.push("crash")
    }
  }

  moveBody(p, v, height, enemy) {
    const dt = this.intermission && !enemy ? STEP * 1.55 : STEP
    this.moveAcross(p, v, height, dt, enemy)
    this.verticalStep(p, v, height, enemy)
  }

  moveGuard(enemy, dt) {
    this.moveAcross(enemy.p, enemy.v, enemy.high, dt, enemy)
  }

  entryPoint(wave, index) {
    if (!wave.boss) {
      return this.entrySpace(() => this.arrival(index))
    }
    const side = this.eye.x > arena.x ? -1 : 1
    return point(arena.x + side * 6, this.eye.z > 0 ? -2 : 2, 1.42)
  }

  arrival(index) {
    const offset = () => this.scatter() - 0.5
    if (this.beat === 0) {
      if (this.wave === 1) {
        return point(13 + offset() * 7, offset() * 8.4)
      }
      if (index % 3 === 0) {
        return point(23 + offset() * 5, -8.3 + offset() * 3.4)
      }
      return point(16 + offset() * 7, 8 + offset() * 3.2)
    }
    if (this.beat === 1) {
      if (this.branch === "high") {
        return point(56 + offset() * 7, -10.7 + offset() * 6.2)
      }
      return point(48 + offset() * 11, 12.6 + offset() * 6.1)
    }
    const door = index % bayDoors.length
    const [x, z] = bayDoors[door].origin
    if (door === 2) {
      return point(x - this.scatter() * 3.8, z - 1 + offset() * 4.6)
    }
    const depth = this.scatter() * 4.4
    return point(x + offset() * 6, z + (door === 0 ? depth : -depth))
  }

  fillWave() {
    super.fillWave()
    const rival = this.boss
    if (rival) {
      Object.assign(rival, { phase: this.wave, high: 1.42, radius: 0.67, motion: 0 })
      rival.aim.copy(this.eye)
      prepareRival(this, rival)
      this.say(["", "你会的，我也会。", "那就比比谁的刀更快。", "最后一局，我们一起醒。"][this.wave])
    }
  }

  canStartWave(wave, living) {
    if (wave.boss && this.wave) {
      return this.waveCleared && this.time - this.finale.time > 1.1
    }
    return super.canStartWave(wave, living)
  }

  get attackers() {
    const rival = this.boss
    if (!rival) {
      return super.attackers
    }
    const attacking =
      ["shoot", "slash", "dash", "flame"].includes(rival.intent) ||
      rival.brain.shots > 0 ||
      rival.blade.attacking ||
      this.bullets.some((round) => round.hostile)
    return attacking ? [rival] : []
  }

  canReachPlayer(enemy) {
    return enemy.ranged || (!this.lift && Math.abs(this.eye.y - enemy.p.y) <= 2)
  }

  inAttackRange(enemy, distance) {
    if (enemy.boss || !super.inAttackRange(enemy, distance)) {
      return false
    }
    return this.canReachPlayer(enemy) && this.clearShot(enemy.p, this.eye)
  }

  attackAt(enemy) {
    if (enemy.boss) {
      this.status(enemy, enemy)
      enemy.strike = Math.max(0, enemy.strike - STEP * 2.4)
      enemy.hurt = Math.max(0, enemy.hurt - STEP * 4)
      if (enemy.health) {
        advanceRival(this, enemy)
      }
      return
    }
    this.verticalStep(enemy.p, enemy.v, enemy.high, enemy)
    if (!enemy.health) {
      return
    }
    if (enemy.turn && !this.canReachPlayer(enemy)) {
      this.finishTurn(enemy, 0.45)
    }
    super.attackAt(enemy)
  }

  walk(enemy, reach, speed, orbit) {
    const vertical = enemy.v.y
    if (!this.lift && (!this.clearShot(enemy.p, this.eye) || Math.abs(this.eye.y - enemy.p.y) > 1.75)) {
      const waypoint = this.pursuit.waypoint(enemy.p, this.eye)
      super.walk(enemy, 0, speed, 0, waypoint)
    } else {
      super.walk(enemy, reach, speed, orbit)
    }
    enemy.v.y = vertical
  }

  hurtActor(enemy, damage, direct = true) {
    super.hurtActor(enemy, damage, direct)
    if (!enemy.health && direct === "skill") {
      enemy.blastOrigin = this.flames.wave.center
    }
  }

  resolveBlast(wave, kills) {
    if (kills >= 6) {
      this.health = Math.min(this.max, this.health + Math.min(12, kills))
      this.soundFX.push("inferno")
    }
    return super.resolveBlast(wave, kills)
  }

  advanceEncounter() {
    if (this.beat === 1 && !this.intermission) {
      if (!this.branch) {
        if (this.d < 35 || Math.abs(this.eye.z) < 3) {
          return
        }
        this.branch = this.eye.z < 0 ? "high" : "low"
        if (this.branch === "high") {
          this.section.waves.push({ count: 9, health: 2, group: 3, shooters: 3 })
        } else {
          this.section.waves.push({ count: 14, group: 4, health: 1 })
        }
      }
      if (this.d >= this.nextGate - 0.1) {
        // Let a running player lead the surviving patrol into the bay.
        const patrol = this.enemies
        this.openSection(2)
        this.enemies.unshift(...patrol)
        this.peak = Math.max(this.peak, this.living)
        return
      }
    }
    super.advanceEncounter()
  }
}
