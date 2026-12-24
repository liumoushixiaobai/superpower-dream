import { Vector3 } from "three"
import { clamp, distance, zAt } from "../../src/lands.js"
import { STEP } from "../../src/trial.js"
import { RELEASE_SPEED } from "../../src/powers.js"
import { Crossing } from "../combat.js"
import { courts, fork, ground, onBalcony, walkableX } from "./level.js"

export class Observatory extends Crossing {
  // Suspended rounds stay exactly where they were placed until release.
  slowRate = 0
  bestVolley = 0
  volley = null

  get sections() {
    return courts
  }

  get approaching() {
    return !!this.section.fork && this.wave < this.section.waves.length
  }

  get scouting() {
    return this.approaching && this.wave > 0 && this.living > 0
  }

  canStartWave(wave, living) {
    if (!this.section.fork) {
      return super.canStartWave(wave, living)
    }
    // Both routes draw from the same five guards. Surviving scouts keep
    // their identity and position when the other three enter the fight.
    if (this.d >= fork.arena) {
      return true
    }
    return this.wave === 0 && this.d >= fork.lookout && onBalcony(this.eye.x, this.d)
  }

  groundAt(d, x) {
    return ground(d, x)
  }

  moveBody(p, velocity, height) {
    if ((this.intermission || (this.approaching && !this.scouting)) && !this.active) {
      velocity.multiplyScalar(1.8)
    }
    super.moveBody(p, velocity, height)
  }

  bound(p) {
    const start = this.section.fork && !this.approaching ? fork.arena : this.section.start
    const d = clamp(distance(p), start - 3, this.nextGate)
    p.z = zAt(d)
    p.x = walkableX(d, p.x)
  }

  entryPoint(wave, index) {
    const [x, d] = wave.targets[index]
    return new Vector3(x, 1.06, zAt(d))
  }

  startAttacks() {
    if (!this.approaching) {
      super.startAttacks()
    }
  }

  get marked() {
    const marked = new Set()
    if (!this.slow) {
      return marked
    }
    // A gold ring means the queued rounds can finish this guard. A wounded
    // guard may need only one more shot.
    const counts = new Map()
    for (const shot of this.bullets) {
      const target = shot.target
      if (!target?.health) {
        continue
      }
      const count = (counts.get(target) ?? 0) + 1
      counts.set(target, count)
      if (count >= target.health) {
        marked.add(target)
      }
    }
    return marked
  }

  launch(shot, owner) {
    super.launch(shot, owner)
    if (!this.slow || owner) {
      return
    }
    this.correctParallax(shot)
    shot.target = this.predictHit(shot)
  }

  predictHit(shot) {
    // At a downward angle the nearest point on a guard's body changes
    // along the ray. Use the same short segments as an actual release.
    const preview = { ...shot, p: shot.p.clone() }
    const dt = STEP * RELEASE_SPEED
    const steps = Math.ceil(50 / (shot.velocity.length() * dt))
    for (let i = 0; i < steps; i++) {
      const flight = this.planFlight(preview, dt)
      if (flight.target) {
        return flight.target.health ? flight.target : undefined
      }
      flight.move()
    }
  }

  setWorld(power, source) {
    const releasing = this.slow && power === 0
    super.setWorld(power, source)
    if (releasing && this.bullets.length) {
      this.volley = { at: this.age, kills: 0 }
      for (const shot of this.bullets) {
        shot.volley = this.volley
      }
    }
  }

  hitActor(shot, enemy) {
    super.hitActor(shot, enemy)
    if (!enemy.health && shot.volley) {
      shot.volley.kills++
      this.bestVolley = Math.max(this.bestVolley, shot.volley.kills)
    }
  }

  get resolvingVolley() {
    return !!this.volley && this.age - this.volley.at < 0.55
  }

  attackAt(enemy) {
    if (this.approaching) {
      return
    }
    // Keep the preview valid for the short flight from the muzzle to the arc.
    if (this.resolvingVolley) {
      return
    }
    super.attackAt(enemy)
  }
}
