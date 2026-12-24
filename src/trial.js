import { actorContact, advanceContacts, contact } from "./contact.js"
// Recovered three-wave timing reference. Keep the base cadence and accumulated fixed-step simulation in sync with scripts/test.mjs.
import { Vector3, Line3, Euler, MathUtils } from "three"
import { ENEMY_TIME } from "./powers.js"
import { dashStep } from "./blade.js"
const STEP = 1 / 120,
  CAPACITY = 15,
  RELOAD = 1.05,
  CYCLE = 0.165,
  up = 9,
  Ss = 3,
  vertical = new Vector3(0, 1, 0),
  segment = new Line3(),
  projection = new Vector3()
function spawn(t, A, S, q) {
  const V = t === "lancer" ? 3 : 2
  return {
    kind: t,
    attackSerial: 0,
    aim: new Vector3(),
    attackAim: new Vector3(),
    p: new Vector3(A, t === "lancer" ? 1.28 : 2.5, S),
    health: V,
    max: V,
    cooldown: q,
    hurt: 0,
    strike: 0,
    speed: 0,
  }
}
function wave(t) {
  const A = t % 2 ? 1 : -1,
    S = [spawn("lancer", 0, -1, 1), spawn("scribe", -4.2 * A, -3, 1.2), spawn("scribe", 4.4 * A, -4.6, 2.35)]
  return (
    t >= 2 && S.push(spawn("lancer", 5 * A, 0.5, 1)),
    t === 3 && S.push(spawn("lancer", -5, 0.5, 1)),
    S.forEach((q, V) => {
      q.kind === "scribe" && orbit(q, V, 0)
    }),
    S
  )
}
function orbit(t, A, S) {
  const q = Math.sign(t.p.x)
  ;((t.p.y = 2.45 + Math.sin(S * 1.75 + A) * 0.48), (t.p.x = q * (4.3 + Math.sin(S + A) * 1.5)))
}
function bp(t, A, S = 0) {
  segment.closestPointToPoint(t, !0, projection)
  const q = Math.max(0, Math.abs(projection.y - t.y) - S)
  return (projection.x - t.x) ** 2 + q ** 2 + (projection.z - t.z) ** 2 <= A ** 2
}
export function pistolRound(eye, rotation, slow, bullets, hostile = false) {
  const A = new Vector3(0.147, -0.09, -0.95)
  if (slow) {
    const V = A.clone().applyEuler(rotation).add(eye)
    let k = 0
    for (const p of bullets) p.hostile === hostile && p.p.distanceToSquared(V) < 0.09 && k++
    ;((A.x += (k % 4) * 0.057), (A.y -= (Math.floor(k / 4) % 3) * 0.053), (A.z -= (k % 4) * 0.076))
  }
  const S = new Vector3(0, 0, -7).sub(A).normalize().applyEuler(rotation).multiplyScalar(58),
    q = A.applyEuler(rotation).add(eye)
  return { p: q, velocity: S, hostile }
}
class Trial {
  #A
  constructor(A) {
    this.#A = A
  }
  eye = new Vector3(0, 1.58, 6.6)
  yaw = 0
  pitch = 0
  get max() {
    return 100
  }
  health = this.max
  ammo = CAPACITY
  cooldown = 0
  reload = 0
  snapAge = 1
  released = 0
  hurt = 0
  confirm = 0
  gait = 0
  time = 0
  normalSeconds = 0
  slowSeconds = 0
  slow = !1
  kills = 0
  fired = 0
  hits = 0
  wave = 1
  intermission = 0
  won = !1
  enemies = wave(1)
  bullets = []
  sparks = []
  attackHits = []
  sounds = []
  waveStart = 0
  remainder = 0
  move = new Vector3()
  direction = new Vector3()
  rotation = new Euler(0, 0, 0, "YXZ")
  get finished() {
    return this.health <= 0 || this.won
  }
  snap() {
    ;((this.slow = !this.slow),
      (this.snapAge = 0),
      (this.released = this.slow ? 0 : this.bullets.length),
      this.sounds.push(this.slow ? "slow" : "fast"))
  }
  load() {
    this.reload || this.ammo === CAPACITY || ((this.reload = RELOAD), this.sounds.push("load"))
  }
  launch(A, S) {
    this.bullets.push(A)
  }
  shoot() {
    if (this.intermission > 0 || this.cooldown > 0 || this.reload > 0 || !this.ammo) return
    ;(this.ammo--, this.fired++, (this.cooldown = CYCLE), this.rotation.set(this.pitch, this.yaw, 0))
    ;(this.launch(pistolRound(this.eye, this.rotation, this.slow, this.bullets)), this.sounds.push("fire"))
  }
  advance(A, S, q) {
    if (!this.finished)
      for (
        this.slow ? (this.slowSeconds += A) : (this.normalSeconds += A),
          this.remainder += A * (this.slow ? ENEMY_TIME : 1);
        this.remainder + 1e-10 >= STEP && !this.finished;

      )
        ((this.remainder -= STEP), this.tick(S, q))
  }
  get playerStep() {
    return STEP
  }
  get waveCleared() {
    return this.enemies.every((A) => A.health === 0)
  }
  tick(A, S) {
    const q = this.playerStep
    ;((this.time += STEP),
      (this.snapAge += STEP),
      (this.hurt = Math.max(0, this.hurt - STEP * 2.6)),
      (this.confirm = Math.max(0, this.confirm - STEP)),
      (this.cooldown = Math.max(0, this.cooldown - q)),
      this.reload > 0
        ? ((this.reload = Math.max(0, this.reload - q)), this.reload || (this.ammo = CAPACITY))
        : !this.ammo && !this.cooldown && this.load(),
      S && this.shoot(true))
    const V = Number(A.has("KeyD")) - Number(A.has("KeyA")),
      k = Number(A.has("KeyW")) - Number(A.has("KeyS"))
    this.yaw += (Number(A.has("ArrowLeft")) - Number(A.has("ArrowRight"))) * 1.8 * q
    const p = Number(A.has("ArrowUp")) - Number(A.has("ArrowDown"))
    ;((this.pitch = MathUtils.clamp(this.pitch + p * q, -1.25, 1.25)),
      this.move.set(V, 0, -k).normalize().applyAxisAngle(vertical, this.yaw),
      this.eye.addScaledVector(this.move, q * 5.4),
      (this.gait += this.move.length() * q * 11))
    if (this.blade?.stride) {
      this.move.setScalar(0)
      dashStep(this, this, this.eye, this.move, STEP)
      this.eye.addScaledVector(this.move, STEP)
    }
    const U = Math.hypot(this.eye.x, this.eye.z)
    U > up && ((this.eye.x *= up / U), (this.eye.z *= up / U))
    advanceContacts(this, STEP)
    if (this.intermission > 0) {
      ;((this.intermission -= STEP),
        this.intermission <= 0 &&
          (this.wave++,
          (this.waveStart = this.time),
          (this.enemies = wave(this.wave)),
          this.eye.set(0, 1.58, 6.6),
          (this.pitch = this.yaw = 0),
          (this.ammo = CAPACITY),
          (this.reload = this.cooldown = 0),
          (this.health = Math.min(this.max, this.health + 20))))
      return
    }
    for (const [I, K] of this.enemies.entries()) K.health > 0 && this.attack(K, I)
    ;(this.updateBullets(),
      this.health > 0 &&
        this.waveCleared &&
        ((this.bullets.length = 0), this.wave === Ss ? (this.won = !0) : (this.intermission = 1)))
  }
  beginAttack(actor, target) {
    actor.attackSerial++
    actor.attackAim.copy(target)
  }
  attackHit(source, point, kind, ammo) {
    this.attackHits.push({
      p: point.clone(),
      role: source.role ?? source.kind,
      ammo: ammo ?? (typeof source.ammo === "string" ? source.ammo : "melee"),
      age: 0,
      chapter: source.chapter ?? this.chapter ?? 0,
      owner: source.owner ?? source.id,
      kind,
    })
  }
  meleeHit(actor, damage) {
    this.attackHit(actor, this.eye, "melee")
    this.damage(damage, actor.p)
  }
  attack(A, S) {
    A.aim.copy(this.eye)
    if (
      ((A.hurt = Math.max(0, A.hurt - STEP * 4)),
      (A.strike = Math.max(0, A.strike - STEP * 3)),
      A.kind === "scribe")
    ) {
      if ((orbit(A, S, this.time - this.waveStart), (A.cooldown -= STEP), A.cooldown <= 0)) {
        this.beginAttack(A, A.aim)
        const k = this.eye.clone().sub(A.p),
          p = Math.min(0.78, k.length() * 0.5)
        k.normalize()
        const U = A.p.clone().addScaledVector(k, p)
        ;(this.launch(
          {
            p: U,
            velocity: k.multiplyScalar(7 + this.wave),
            hostile: !0,
          },
          A,
        ),
          this.sounds.push("cast"),
          (A.cooldown = 3.3 - this.wave * 0.28),
          (A.strike = 1))
      }
      return
    }
    const q = this.direction.subVectors(this.eye, A.p)
    q.y = 0
    const V = q.length()
    ;((A.speed = 0),
      A.cooldown > 0.55 && V > 1.65
        ? ((A.speed = 0.8 + this.wave * 0.1),
          A.p.addScaledVector(q.normalize(), STEP * 2.55 * A.speed),
          (A.cooldown = Math.max(0.56, A.cooldown - STEP)))
        : ((A.cooldown -= STEP),
          A.cooldown <= 0 &&
            (this.beginAttack(A, A.aim),
            V < 2.35 && this.meleeHit(A, 18),
            (A.strike = 1),
            (A.cooldown = 1.65))))
    for (const k of this.enemies)
      k === A ||
        !k.health ||
        k.kind !== "lancer" ||
        (q.subVectors(A.p, k.p), q.lengthSq() < 1.15 && A.p.addScaledVector(q.normalize(), STEP * 2))
  }
  damage(A, S, q = !1) {
    if (
      ((this.health = Math.max(0, this.health - A)), (this.hurt = 1), this.sounds.push("wound"), S && this.#A)
    ) {
      const V = q ? -S.x : S.x - this.eye.x,
        k = q ? -S.z : S.z - this.eye.z
      this.#A.damage(Math.atan2(V, -k) + this.yaw, A)
    }
  }
  updateBullets() {
    for (let A = this.bullets.length - 1; A >= 0; A--) {
      const S = this.bullets[A]
      if (S.spent) continue
      if (
        (segment.start.copy(S.p),
        S.p.addScaledVector(S.velocity, STEP),
        segment.end.copy(S.p),
        S.p.y < 0 || S.p.y > 16 || S.p.lengthSq() > 225)
      ) {
        S.spent = !0
        continue
      }
      if (S.hostile) {
        bp(this.eye, 0.49, 0.7) && (this.damage(12, S.velocity, !0), (S.spent = !0))
        continue
      }
      const q = this.bullets.find((V) => V.hostile && !V.spent && bp(V.p, 0.31))
      if (q) {
        ;((S.spent = q.spent = !0),
          contact(this, "intercept", q.p, "mirror", S, q.velocity.clone().normalize()),
          this.confirmHit(q.p, !1),
          this.#A?.hit("intercept"))
        continue
      }
      for (const V of this.enemies) {
        if (!V.health) continue
        const k = V.kind === "lancer"
        if (bp(V.p, k ? 0.4 : 0.64, k ? 0.74 : 0)) {
          ;((S.spent = !0),
            V.health--,
            (V.hurt = 1),
            V.health || this.kills++,
            actorContact(this, V, projection, S, "shot"),
            this.confirmHit(projection, !V.health),
            this.#A?.hit(V.health ? "hit" : "kill", V.kind))
          break
        }
      }
    }
    for (let A = this.bullets.length - 1; A >= 0; A--) this.bullets[A].spent && this.bullets.splice(A, 1)
  }
  confirmHit(A, S, count = true) {
    ;(count && this.hits++, (this.confirm = 0.13), this.sounds.push(S ? "kill" : "hit"))
  }
}
export { Trial, STEP, wave, spawn, CAPACITY, RELOAD, CYCLE }
