import { Vector3 } from "three"
import { discharge, shockDamage, triggersChain } from "./lightning.js"
import { seed } from "../src/random.js"
import { Campaign } from "../src/campaign.js"
import { clamp, distance, lines, zAt } from "../src/lands.js"
import { spawn, STEP } from "../src/trial.js"
import { Storm, HASTE } from "../src/powers.js"
import { elevation, halfWidth, sections } from "./level.js"

export const rangedLimit = 3
export const guardHeight = 1.06
export const chargeRadius = 1.85
const range = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

export class CrossingStorm extends Storm {
  misses = 0

  chooseTarget(living, random) {
    if (this.misses === 2 || random() < 0.6) {
      return "player"
    }
    return living[Math.floor(random() * living.length)]
  }

  advance(dt, player, enemies, random) {
    const strike = super.advance(dt, player, enemies, random)
    // Count resolved strikes only. Parrying a player lock still consumes it.
    if (strike) {
      const targetedPlayer = strike.victim === "player" || strike.reflectedBy === "player"
      this.misses = targetedPlayer ? 0 : this.misses + 1
    }
    return strike
  }
}

// Keep the campaign contests within the same 6.1 m playing circle when the
// whole crowd enters the shrine. All participants retain their penalty index.
function arrangeCrowd(match) {
  if (match.rivals.length <= 5) {
    return
  }
  for (const [index, rival] of match.rivals.entries()) {
    const rank = Math.floor(index / 11)
    const row = Math.min(11, match.rivals.length - rank * 11)
    const x = ((index % 11) - (row - 1) / 2) * 0.86
    const z = match.kind === "statues" ? 2.5 - rank * 1.05 : -3.9 + rank * 1.15
    rival.p.set(x, 0, z)
  }
  if (match.kind === "rings") {
    match.rings.length = Math.min(match.rings.length, 7)
    const count = match.rings.length - 1
    match.rings[0].set(0, 0, 0)
    for (let i = 0; i < count; i++) {
      const a = (i * 2 * Math.PI) / count
      match.rings[i + 1].set(Math.cos(a) * 3.8, 0, Math.sin(a) * 3.8)
    }
  }
}

export class Crossing extends Campaign {
  guardMoveRate = 1

  constructor(capacity = 12, start = 0, chapter = 0, run) {
    super(chapter, run?.mode ?? "whitebox", start, run?.feedback, run?.seed, run?.showAll)
    this.roster = run?.roster
    // Placement must not consume the storm or shrine draws. The standalone
    // demonstration keeps the same take for side-by-side route comparisons.
    this.scatter = seed(run ? this.seed : 811)
    this.storm = new CrossingStorm()
    this.capacity = capacity
    this.peak = 0
    this.maxBurst = 0
    this.placeAtStart()
    this.openSection(start)
  }

  placeAtStart() {
    this.eye.set(this.section.x, this.height, zAt(this.section.start))
  }

  // The base campaign calls this during construction, before the first wave.
  enterBeat() {
    this.props = []
    if (this.mode === "whitebox") {
      this.line = 3
      this.limit = 4
    } else if (this.beat > 0) {
      this.line = 3
    }
    this.signature = true
  }

  get lever() {
    return null
  }

  get sections() {
    return sections
  }

  get section() {
    return this.sections[this.beat]
  }

  get nextSection() {
    return this.sections[this.beat + 1]
  }

  get crowdLimit() {
    return Math.min(this.capacity, this.section.cap)
  }

  get rangedAttackers() {
    return this.enemies.filter((enemy) => enemy.ranged && enemy.turn)
  }

  get recentBlast() {
    if (this.lastBlast && this.age - this.lastBlast.at < 1.6) {
      return this.lastBlast
    }
  }

  get nextGate() {
    if (this.intermission) {
      return this.nextSection?.start ?? this.section.exit
    }
    return this.section.gate
  }

  groundAt(d, x) {
    return elevation(d, x)
  }

  bound(p, enemy = false) {
    const min = this.section.start - 3
    const d = clamp(distance(p), min, enemy ? this.section.gate + 1 : this.nextGate)
    p.z = zAt(d)
    p.x = clamp(p.x, -halfWidth(d, -1) + 0.5, halfWidth(d, 1) - 0.5)
  }

  // The detour is entirely walkable. Neither stepping onto it nor coming off
  // it should launch the camera into the air.
  moveBody(p, velocity, height) {
    p.addScaledVector(velocity, STEP)
    this.bound(p)
    p.y = this.ground(p) + height
    velocity.y = 0
  }

  openSection(index) {
    this.beat = index
    this.checkpoint = index
    this.intermission = 0
    this.stageTime = 0
    this.enemies = []
    // Standalone layouts can assign different powers to successive rooms.
    // In the campaign the player keeps both the active and preselected worlds.
    if (this.mode === "whitebox" && this.section.power) {
      this.selected = this.section.power
    }
    this.sectionStartKills = this.kills
    this.wave = 0
    this.remaining = 0
    this.charges = 0
    this.lastBlast = null
    this.nextRanged = this.time + 0.55
    this.tryStartWave()
  }

  canStartWave(wave, living) {
    if (this.wave === 0) {
      return true
    }
    if (wave.afterCharge) {
      return this.charges > 0 || !this.boss
    }
    const wait = this.time - this.waveStart
    return wait >= wave.delay || (wait >= 1.2 && living <= 3)
  }

  tryStartWave() {
    const wave = this.section.waves[this.wave]
    if (!wave) {
      return
    }
    const living = this.living
    if (living >= this.crowdLimit || !this.canStartWave(wave, living)) {
      return
    }
    this.wave++
    this.remaining = wave.count
    this.waveStart = this.time
    this.soundFX.push("arrival")
    this.fillWave()
  }

  entryPoint(wave, index) {
    if (wave.boss) {
      return new Vector3(0, 2, zAt(wave.d))
    }
    if (this.section.power === 1) {
      return new Vector3(2.1 * (index - 2), guardHeight, zAt(wave.d + Math.abs(index - 2) * 0.6))
    }
    return this.entrySpace(() => {
      let d = wave.d + (this.scatter() - 0.5) * 5.8
      let x = (this.scatter() - 0.5) * 10
      if (wave.side) {
        x = wave.side * (halfWidth(d, wave.side) - 0.8 - this.scatter() * 3.5)
      }
      if (Math.hypot(x - this.eye.x, d - this.d) < 5) {
        const offset = 6 + this.scatter() * 4
        d = this.d > this.section.start + 10 ? this.d - offset : this.d + offset
      }
      const point = new Vector3(x, guardHeight, zAt(d))
      this.bound(point, true)
      return point
    })
  }

  // Prefer a clear patch inside the chosen entrance. A player camping a
  // narrow door cannot force a retry loop when every spot is occupied.
  entrySpace(sample) {
    let best
    let bestGap = -1
    for (let i = 0; i < 14; i++) {
      const point = sample()
      let gap = range(this.eye, point) - 3
      for (const enemy of this.enemies) {
        if (enemy.health) {
          gap = Math.min(gap, range(enemy.p, point) - enemy.radius - 0.64)
        }
      }
      if (gap >= 0.12) {
        return point
      }
      if (!best || gap > bestGap) {
        best = point
        bestGap = gap
      }
    }
    return best
  }

  guardProfile(wave, ranged, pace) {
    if (wave.boss) {
      return { role: this.roster?.boss ?? wave.role ?? "warden", high: 2, health: wave.health ?? 64 }
    }
    if (ranged) {
      return { role: this.roster?.ranged ?? "scribe", high: guardHeight, health: wave.health ?? 3 }
    }
    const guard = this.roster?.melee(pace)
    return {
      role: guard?.role ?? "lancer",
      high: guard?.high ?? guardHeight,
      health: wave.health ?? 2,
    }
  }

  fillWave(wave = this.section.waves[this.wave - 1]) {
    const space = this.crowdLimit - this.living
    let vacancies = Math.min(space, wave.group ?? wave.count)
    while (this.remaining && vacancies > 0) {
      const index = wave.count - this.remaining
      const p = this.entryPoint(wave, index)
      const ranged = this.remaining <= (wave.shooters ?? 0)
      const approach = this.scatter()
      const pace = 0.85 + this.scatter() * 0.4
      const { role, high, health } = this.guardProfile(wave, ranged, pace)
      const enemy = spawn(ranged ? "scribe" : "lancer", p.x, p.z, 0)
      if (!wave.boss) {
        // Preserve the foot position of tall and short guards on sloping ground.
        p.y += high - guardHeight
      }
      const flank = approach < 0.44 ? 0 : Math.sign(approach - 0.72) * (0.4 + this.scatter() * 0.35)
      const reaction = 0.06 + this.scatter() * 0.37
      Object.assign(enemy, {
        p,
        motion: 0,
        pace,
        flank,
        reaction,
        spacing: 3.6 + this.scatter() * 2.9,
        role,
        phase: wave.boss ? 2 : 0,
        wind: 1,
        cooldown: 1,
        health,
        max: health,
        ranged,
        boss: !!wave.boss,
        high,
        radius: wave.boss ? 1.48 : 0.54,
        id: ++this.serial,
        v: new Vector3(),
        charged: 0,
        stun: 0,
        burn: 0,
        burnTick: 0,
        born: this.time,
        lastTurn: -Infinity,
        ready: this.time + 0.18 + reaction * 1.4,
        exposedUntil: 0,
        turn: null,
      })
      this.enemies.push(enemy)
      this.remaining--
      vacancies--
      this.lastEntry = this.time
    }
    if (this.remaining) {
      this.entryDelay = wave.group ? 0.11 + this.scatter() * 0.12 : 0.38
    }
    this.peak = Math.max(this.peak, this.living)
  }

  get living() {
    let total = 0
    for (const enemy of this.enemies) {
      if (enemy.health > 0) {
        total++
      }
    }
    return total
  }

  get attackers() {
    return this.enemies.filter((enemy) => enemy.turn)
  }

  clearShot(from, to) {
    const direction = to.clone().sub(from)
    const length = direction.length()
    return this.trace(from, direction.normalize(), length).distance >= length - 0.001
  }

  inAttackRange(enemy, d) {
    if (enemy.ranged) {
      return d <= 20
    }
    return enemy.boss || d <= 9
  }

  // The pistol normally converges at seven metres. Distant targets on the
  // causeway and the upper garden can be several times farther away.
  correctParallax(shot) {
    const direction = this.aim
    let nearest
    let best = 0.999
    for (const enemy of this.enemies) {
      if (!enemy.health) {
        continue
      }
      const delta = enemy.p.clone().sub(this.eye)
      const alignment = delta.normalize().dot(direction)
      if (alignment > best) {
        best = alignment
        nearest = enemy
      }
    }
    if (nearest) {
      const speed = shot.velocity.length()
      shot.velocity.subVectors(nearest.p, shot.p).setLength(speed)
    }
  }

  startAttacks() {
    const canFire = this.time >= this.nextRanged && this.rangedAttackers.length < rangedLimit
    let shooter
    let bestDistance = Infinity
    for (const enemy of this.enemies) {
      if (!enemy.health || enemy.turn || enemy.stun || enemy.ready > this.time) {
        continue
      }
      if (enemy.ranged && !canFire) {
        continue
      }
      const d = range(enemy.p, this.eye)
      if (!this.inAttackRange(enemy, d)) {
        continue
      }
      // Each melee attacker closes independently, even when all shooters are busy.
      if (!enemy.ranged) {
        // Keep the same pursuit distance when a chapter slows its guards.
        enemy.turn = { phase: "approach", until: this.time + 2.2 / this.guardMoveRate }
        continue
      }
      if (
        !shooter ||
        enemy.lastTurn < shooter.lastTurn ||
        (enemy.lastTurn === shooter.lastTurn && d < bestDistance)
      ) {
        shooter = enemy
        bestDistance = d
      }
    }
    if (shooter) {
      shooter.lastTurn = this.time
      this.windUp(shooter)
      this.nextRanged = this.time + 0.52
    }
  }

  finishTurn(enemy, rest) {
    enemy.turn = null
    enemy.cooldown = enemy.wind
    enemy.ready = this.time + rest
  }

  walk(enemy, reach, speed, orbit, target = this.eye, lateralRoom = 1) {
    const p = enemy.p
    speed *= this.guardMoveRate
    orbit *= this.guardMoveRate
    const dx = target.x - p.x
    const dz = target.z - p.z
    const d = Math.max(0.01, Math.hypot(dx, dz))
    let flank = 0
    if (!enemy.boss && (!enemy.turn || enemy.turn.phase === "approach")) {
      speed *= enemy.pace
      // Flank on the approach, then straighten up before the telegraph.
      flank = enemy.flank * speed * clamp((d - reach - 1.5) / 6, 0, 1)
    }
    const forward = clamp((d - reach) * 3, -speed, speed)
    const lateral = flank + orbit * Math.sin(this.time * 1.32 * enemy.pace + enemy.id * 2.4)
    const side = lateral * lateralRoom * clamp((this.time - enemy.born) / 1.3, 0, 1)
    const v = enemy.v.set((dx * forward + dz * side) / d, 0, (dz * forward - dx * side) / d)
    for (const other of this.enemies) {
      if (other === enemy || !other.health) {
        continue
      }
      const gap = range(p, other.p)
      const room = enemy.radius + other.radius + 0.26
      if (gap < room && gap > 0) {
        const push = ((room - gap) * (enemy.turn ? 2.5 : 5.5)) / gap
        v.x += (p.x - other.p.x) * push
        v.z += (p.z - other.p.z) * push
      }
    }
    enemy.speed = Math.min(1, v.length() / 3)
    this.moveGuard(enemy, STEP * (enemy.charged ? HASTE : 1))
  }

  moveGuard(enemy, dt) {
    enemy.p.addScaledVector(enemy.v, dt)
    this.bound(enemy.p, true)
    enemy.p.y = this.ground(enemy.p) + enemy.high
  }

  windUp(enemy, chargeDuration = 1.48) {
    let duration = 0.74
    if (enemy.boss) {
      duration = chargeDuration
    } else if (enemy.ranged) {
      duration = 1.05
    }
    enemy.aim.copy(this.eye)
    enemy.wind = duration
    enemy.cooldown = duration
    this.beginAttack(enemy, this.eye)
    enemy.turn = { phase: "windup", until: this.time + duration }
    if (enemy.boss) {
      const direction = this.eye.clone().sub(enemy.p).setY(0).normalize()
      if (!direction.lengthSq()) {
        direction.z = 1
      }
      const length = clamp(range(enemy.p, this.eye) + 3, 6, 23)
      const end = enemy.p.clone().addScaledVector(direction, length)
      this.bound(end, true)
      enemy.turn.end = end
      enemy.aim.copy(end)
    }
    this.soundFX.push("warning")
  }

  commit(enemy) {
    const turn = enemy.turn
    enemy.cooldown = enemy.wind
    enemy.strike = 1
    if (enemy.boss) {
      turn.phase = "charge"
      return
    }
    if (enemy.ranged) {
      const velocity = enemy.attackAim.clone().sub(enemy.p).setLength(11)
      const shot = this.arm({ p: enemy.p.clone(), velocity, hostile: true }, "shell", enemy.id, enemy.role)
      shot.fuse = 2.15
      this.bullets.push(shot)
      enemy.turn = { phase: "flight", shot }
      this.sounds.push("cast")
      return
    }
    const facing = enemy.attackAim.clone().sub(enemy.p).setY(0).normalize()
    const toward = this.eye.clone().sub(enemy.p).setY(0)
    if (toward.length() <= 2.85 && toward.normalize().dot(facing) > 0.42) {
      this.meleeHit(enemy, 4)
    }
    enemy.turn = { phase: "recover", until: this.time + 0.32 }
  }

  rush(enemy, damage = 18) {
    const turn = enemy.turn
    const step = 19 * STEP
    const remaining = range(turn.end, enemy.p)
    enemy.p.lerp(turn.end, Math.min(1, step / Math.max(0.001, remaining)))
    if (!turn.hit && range(enemy.p, this.eye) <= chargeRadius) {
      turn.hit = true
      this.meleeHit(enemy, damage)
    }
    if (remaining <= step) {
      this.charges++
      enemy.exposedUntil = this.time + 3.2
      this.finishTurn(enemy, 3.8)
      this.soundFX.push("crash")
    }
  }

  attackAt(enemy) {
    this.status(enemy, enemy)
    enemy.hurt = Math.max(0, enemy.hurt - STEP * 4)
    enemy.strike = Math.max(0, enemy.strike - STEP * 3)
    enemy.speed = 0
    if (!enemy.health || enemy.stun || this.time - enemy.born < enemy.reaction || this.slow) {
      return
    }
    enemy.motion += STEP * enemy.pace
    const turn = enemy.turn
    if (!turn) {
      if (!enemy.boss) {
        const waitingDistance = enemy.ranged ? 10 : enemy.spacing
        this.walk(enemy, waitingDistance, 3.45, 1.25)
      }
      return
    }
    switch (turn.phase) {
      case "approach":
        if (enemy.boss || range(enemy.p, this.eye) < 2.34) {
          this.windUp(enemy)
        } else if (this.time >= turn.until) {
          this.finishTurn(enemy, 0.9)
        } else {
          this.walk(enemy, 1.8, 5.15, 0)
        }
        break
      case "windup":
        enemy.cooldown = Math.max(0, turn.until - this.time)
        if (this.time >= turn.until) {
          this.commit(enemy)
        }
        break
      case "charge":
        this.rush(enemy)
        break
      case "recover":
        if (this.time >= turn.until) {
          this.finishTurn(enemy, 1.25 + enemy.reaction)
        }
        break
    }
  }

  get canDischarge() {
    return this.thunder && this.player.charged > 0 && (!this.lightning || this.time - this.lightning.at >= 1)
  }

  get manualDischarge() {
    return this.canDischarge && this.storm.target !== "player" && !this.intermission
  }

  hurtActor(enemy, damage, direct = true) {
    const weaponHit = direct === true && enemy.health > 0 && damage > 0
    const electrified = weaponHit && this.canDischarge && triggersChain(this)
    if (electrified) {
      damage += shockDamage
    }
    if (enemy.role === "warden") {
      damage *= this.time < enemy.exposedUntil ? 1.8 : 0.22
    }
    super.hurtActor(enemy, damage, direct)
    if (electrified) {
      discharge(this, enemy)
    }
  }

  action() {
    if (this.manualDischarge && !this.timing.stopped && !this.finished && !this.leaving) {
      discharge(this)
      return
    }
    const kills = this.kills
    const previous = this.flames.wave
    super.action()
    const wave = this.flames.wave
    if (wave && wave !== previous) {
      this.lastBlast = this.resolveBlast(wave, this.kills - kills)
      this.maxBurst = Math.max(this.maxBurst, this.lastBlast.kills)
    }
  }

  resolveBlast(wave, kills) {
    return { name: wave.skill.name, at: this.age, kills, wave }
  }

  setWorld(power, source) {
    super.setWorld(power, source)
    if (this.shrine.match) {
      arrangeCrowd(this.shrine.match)
      this.contestStart = this.time
    } else if (this.contestStart !== undefined) {
      // The campaign clock also measures shrine time. Guard telegraphs and
      // reinforcement delays resume with the same time remaining.
      const paused = this.time - this.contestStart
      this.waveStart += paused
      this.nextRanged += paused
      this.lastEntry += paused
      for (const enemy of this.enemies) {
        enemy.born += paused
        enemy.ready += paused
        if (enemy.turn?.until !== undefined) {
          enemy.turn.until += paused
        }
      }
      this.contestStart = undefined
    }
  }

  finishChapter() {
    if (this.mode === "whitebox") {
      this.won = true
      return
    }
    if (this.active) {
      this.setWorld(0)
    }
    this.passed = true
    this.leaving = STEP
    if (this.chapter === 4) {
      this.say("我　明天，换你跑在前面吧。")
    }
  }

  advanceEncounter() {
    if (this.finished) {
      return
    }
    if (this.leaving) {
      this.leaving += STEP
      if (this.leaving >= (this.chapter === 4 ? 2.6 : 0.5)) {
        this.won = true
      }
      return
    }
    if (this.intermission) {
      if (this.d >= this.nextGate - 0.1) {
        if (this.nextSection) {
          if (this.mode === "tour" && this.beat === 0) {
            this.openSection(this.sections.length - 1)
            this.placeAtStart()
          } else {
            this.openSection(this.beat + 1)
          }
        } else {
          this.finishChapter()
        }
      }
      return
    }
    // A shot keeps its attacker's place even if the caster dies mid-flight.
    for (const enemy of this.enemies) {
      const turn = enemy.turn
      if (!turn) {
        continue
      }
      if (turn.phase === "flight") {
        if (turn.shot.spent || !turn.shot.hostile) {
          this.finishTurn(enemy, 1.8)
        }
      } else if (!enemy.health || enemy.stun) {
        this.finishTurn(enemy, 0.85)
      }
    }
    if (!this.slow) {
      this.startAttacks()
    }
    // Keep a large clear visible before filling the newly vacant places.
    const next = this.section.waves[this.wave]
    if ((this.remaining || next) && this.recentBlast?.kills >= 4) {
      return
    }
    if (this.remaining) {
      if (this.living < this.crowdLimit && this.time - this.lastEntry >= this.entryDelay) {
        this.fillWave()
      }
      return
    }
    if (next) {
      this.tryStartWave()
      return
    }
    if (!this.waveCleared) {
      return
    }
    this.soundFX.push("chime")
    if (!this.nextSection && this.mode !== "whitebox") {
      this.line = 3
      this.say(lines[this.chapter][3])
      this.passed = true
    }
    if (!this.nextSection && !this.section.exit) {
      this.finishChapter()
      return
    }
    // No pending lightning should strike the player in a cleared room.
    if (this.thunder) {
      this.storm.reset()
    }
    this.intermission = 1
    this.health = Math.min(this.max, this.health + 30)
  }
}
