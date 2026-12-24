import { Vector3 } from "three"
import { clamp, distance, zAt } from "../../src/lands.js"
import { CAPACITY, STEP } from "../../src/trial.js"
import { Crossing, guardHeight } from "../combat.js"
import { courts, edgeAt, escortWave, formation, maxCrowd } from "./level.js"
import { breakCount, fireTime, range, rebirthReward, StagFight, trailLife } from "./stag.js"

export const rewardThreshold = 6
export const bellDamage = 2
const chainWindow = 4

export class FireCourt extends Crossing {
  chain = 0
  longest = 0
  lastKill = -Infinity

  constructor(start = 0, run) {
    super(maxCrowd, start, 3, run)
  }

  get sections() {
    return courts
  }

  openSection(index) {
    super.openSection(index)
    this.soundFX.push("templeBell")
    if (this.section.bossFight && !this.time) {
      this.setWorld(4)
      const delta = this.boss.p.clone().sub(this.eye)
      this.yaw = Math.atan2(-delta.x, -delta.z)
      this.pitch = Math.atan2(delta.y, Math.hypot(delta.x, delta.z))
    }
  }

  advanceEncounter() {
    super.advanceEncounter()
    if (this.intermission && this.nextSection?.bossFight) {
      // The last two encounters share the same floor. Keep the player's
      // position, heat and selected world while advancing the checkpoint.
      this.openSection(this.beat + 1)
    }
  }

  summonGuards() {
    const boss = this.boss
    const space = this.crowdLimit - this.living
    if (space < 6) {
      return
    }
    // Keep the boss in slot zero. Retire old bodies before calling the next batch.
    this.enemies = this.enemies.filter((enemy) => enemy.health || this.timing.now - enemy.hitAt < 0.4)
    this.remaining = Math.min(space, 6 + Math.floor(this.random() * 5))
    super.fillWave(escortWave(this.remaining))
    boss.stag.summons++
    this.soundFX.push("arrival")
  }

  fillWave() {
    super.fillWave()
    const boss = this.boss
    if (boss && !boss.stag) {
      boss.stag = new StagFight(boss, this)
    }
  }

  groundAt() {
    return 0
  }

  bound(p) {
    const d = clamp(distance(p), this.section.start - 3, this.nextGate)
    p.z = zAt(d)
    p.x = clamp(p.x, edgeAt(d, -1) + 0.55, edgeAt(d, 1) - 0.55)
  }

  moveBody(p, velocity, height) {
    if (this.intermission) {
      velocity.multiplyScalar(1.95)
    }
    super.moveBody(p, velocity, height)
  }

  entryPoint(batch, index) {
    if (batch.boss) {
      const { x, d } = formation(batch, index, this.scatter)
      const point = new Vector3(x, 2, zAt(d))
      if (range(point, this.eye) < 6) {
        point.z = zAt(92)
      }
      return point
    }
    return this.entrySpace(() => {
      const { x, d } = formation(batch, index, this.scatter)
      const point = new Vector3(x, guardHeight, zAt(d))
      this.bound(point)
      return point
    })
  }

  get duelHint() {
    const boss = this.boss
    return boss ? boss.stag.hint(this, boss) : ""
  }

  windUp(enemy) {
    if (!enemy.stag) {
      super.windUp(enemy)
      return
    }
    const kind = enemy.stag.choose(this, enemy)
    enemy.stag.lastAttack = kind
    if (kind === "charge") {
      this.startCharge(enemy, false)
    } else {
      enemy.stag.warn(this, enemy, kind, 0)
    }
  }

  startCharge(boss, repeat) {
    super.windUp(boss, repeat ? 1.05 : 1.48)
    boss.turn.kind = "charge"
    boss.turn.repeat = repeat
  }

  commit(enemy) {
    if (!enemy.stag) {
      super.commit(enemy)
      return
    }
    const turn = enemy.turn
    const stag = enemy.stag
    if (turn.kind === "charge") {
      super.commit(enemy)
      if (enemy.phase === 2) {
        const start = enemy.p.clone()
        const direction = turn.end.clone().sub(start).setY(0).normalize()
        turn.trail = { start, direction, length: 0, life: trailLife }
        stag.trails.push(turn.trail)
      }
      return
    }
    if (turn.kind === "stomp") {
      stag.shock = turn.shock
      this.soundFX.push("crash")
    } else if (turn.zone?.contains(this.eye)) {
      let damage = enemy.phase === 1 ? 10 : 12
      if (turn.kind === "ring") {
        damage = 25
      }
      this.damage(damage, enemy.p)
    }
    enemy.strike = 1
    enemy.cooldown = enemy.wind
    turn.phase = "recover"
    turn.until = this.time + fireTime
    this.soundFX.push("stagFire")
  }

  rush(enemy) {
    const turn = enemy.turn
    let damage = 18
    if (enemy.phase === 2) {
      damage = turn.repeat ? 16 : 22
    }
    super.rush(enemy, damage)
    if (turn.trail) {
      turn.trail.length = range(turn.trail.start, enemy.p)
      turn.trail.life = trailLife
    }
    if (enemy.turn || enemy.stun) {
      return
    }
    if (enemy.phase === 2 && !turn.repeat) {
      this.startCharge(enemy, true)
    } else {
      enemy.stag.expose(this, enemy, "charge")
    }
  }

  advanceGuard(guard, boss) {
    const stag = boss?.stag
    const offering = stag?.form === "core"
    const summoned = boss?.turn?.kind === "summon" && boss.turn.phase === "windup"
    if (!stag?.rebirth && !summoned) {
      super.attackAt(guard)
      return
    }
    guard.turn = null
    guard.speed = 0
    this.status(guard, guard)
    if (!guard.health || guard.stun || this.slow || stag.form === "ashes") {
      return
    }
    guard.motion += STEP * guard.pace
    // Ignore formation spacing as the pack converges on a single point.
    const speed = offering ? 3.5 : 3
    guard.v.subVectors(boss.p, guard.p).setY(0).setLength(speed)
    guard.speed = 1
    this.moveGuard(guard, STEP)
    const canAbsorb = offering || this.time >= boss.turn.until - 3.8
    if (canAbsorb && range(guard.p, boss.p) <= 1.35) {
      stag.absorb(this, boss, guard)
    }
  }

  inAttackRange(enemy, distance) {
    if (this.section.bossFight && !enemy.boss && this.boss?.turn?.kind === "summon") {
      return false
    }
    return super.inAttackRange(enemy, distance)
  }

  attackAt(enemy) {
    if (!this.section.bossFight) {
      super.attackAt(enemy)
      return
    }
    const stag = enemy.stag
    if (!stag) {
      this.advanceGuard(enemy, this.boss)
      return
    }
    if (stag.rebirth) {
      stag.advanceRebirth(this, enemy)
      return
    }
    const entering = !stag.summons && this.time - enemy.born >= 1.25
    const ignited = stag.transition > 0 && stag.transition <= STEP
    if (stag.form === "deer" && (entering || (ignited && this.living <= breakCount))) {
      this.summonGuards()
    }
    stag.transition = Math.max(0, stag.transition - STEP)
    stag.purple = Math.max(0, stag.purple - STEP)
    stag.advanceHazards(this)
    const turn = enemy.turn
    super.attackAt(enemy)
    if (!enemy.health || stag.rebirth) {
      return
    }
    if (turn?.phase === "recover" && !enemy.turn && !enemy.stun) {
      if (turn.kind === "blossoms" && turn.index < 2) {
        stag.warn(this, enemy, "blossoms", turn.index + 1)
      } else {
        stag.expose(this, enemy, turn.kind)
      }
    }
    if (!enemy.turn && !enemy.stun && !stag.transition && !this.slow && this.time - enemy.born > 0.32) {
      super.walk(enemy, 5.5, 4.1, 1.2)
    }
    if (enemy.turn?.phase === "charge") {
      enemy.speed = 1.6
    }
    stag.pose(enemy, this)
  }

  defeatActor(enemy) {
    if (enemy.stag?.form === "deer") {
      // Defer the kill, the score and chapter completion until the core
      // or the revived body is destroyed.
      enemy.stag.collapse(this, enemy)
      return
    }
    super.defeatActor(enemy)
    if (enemy.stag?.form === "core") {
      this.finale.coreHeal = this.restoreHealth(rebirthReward)
    }
    if (enemy.stag) {
      for (const guard of this.enemies) {
        if (!guard.boss) {
          guard.health = 0
          guard.turn = null
        }
      }
      enemy.turn = null
      this.soundFX.push("bellBreak")
    }
  }

  restoreHealth(points) {
    const restored = Math.min(this.max - this.health, points)
    if (this.health <= 0 || restored <= 0) {
      return 0
    }
    this.health += restored
    this.lastHeal = { at: this.age, amount: restored }
    return restored
  }

  get rebirthResult() {
    const healed = this.finale?.coreHeal
    if (healed === undefined) {
      return ""
    }
    return healed ? "打断重生　生命 +" + healed : "打断重生　生命已满"
  }

  get recentHeal() {
    if (this.lastHeal && this.age - this.lastHeal.at < 1.3) {
      return this.lastHeal.amount
    }
    return 0
  }

  get streak() {
    return this.time - this.lastKill <= chainWindow ? this.chain : 0
  }

  hurtActor(enemy, damage, direct = true) {
    const stag = enemy.stag
    if (!enemy.health || stag?.form === "ashes") {
      return
    }
    if (stag && this.fire && direct && this.flames.visualLevel === 1) {
      stag.purple = 4
    }
    super.hurtActor(enemy, damage, direct)
    if (stag?.form === "deer" && enemy.phase === 1 && enemy.health > 0 && enemy.health <= enemy.max / 2) {
      stag.ignite(this, enemy)
    }
    if (!enemy.health) {
      this.chain = this.streak + 1
      this.lastKill = this.time
      this.longest = Math.max(this.longest, this.chain)
      if (direct === "skill") {
        enemy.blastOrigin = this.flames.wave.center
      }
    }
  }

  get waveCleared() {
    return super.waveCleared && !this.recentBlast && this.time - this.lastKill > 0.45
  }

  resolveBlast(wave, kills) {
    const blast = super.resolveBlast(wave, kills)
    const boss = this.boss
    if (wave.skill.level === 2 && boss && !boss.stag.rebirth && wave.contains(boss.p)) {
      if (kills) {
        blast.bell = Math.min(boss.health, kills * bellDamage)
        this.hurtActor(boss, blast.bell, false)
        this.soundFX.push("templeBell")
      }
      if (!boss.health) {
        boss.blastOrigin = wave.center
        blast.kills++
      } else if (!boss.stag.rebirth && kills >= breakCount) {
        blast.broken = true
        boss.stag.expose(this, boss, "bell")
      } else if (boss.turn?.kind === "summon") {
        boss.stag.expose(this, boss, "interrupt")
      }
    }
    if (blast.kills >= rewardThreshold) {
      this.ammo = CAPACITY
      this.reload = 0
      if (!this.section.bossFight) {
        this.restoreHealth(Math.min(blast.kills, 12))
      }
      this.soundFX.push("inferno")
    }
    return blast
  }
}
