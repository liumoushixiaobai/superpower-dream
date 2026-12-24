import { contact, actorContact, propContact, surface, advanceContacts } from "./contact.js"
// A beat is one persistent encounter. nextGate limits forward motion only. Older rooms remain accessible during fights.
import { Vector3, Ray, Box3, Euler } from "three"
import { Trial, STEP, wave, spawn, CAPACITY } from "./trial.js"
import {
  spot,
  cargo,
  distance,
  routes,
  lengths,
  path,
  floor,
  clamp,
  width,
  zAt,
  lines,
  deck,
  canopy,
} from "./lands.js"
import { Blade, switchWeapon, defendMelee, dashStep, sweep, deflect } from "./blade.js"
import { prepareRival, advanceRival, interruptRival, rivalHint } from "./rival.js"
import {
  Flames,
  Storm,
  Shrine,
  ImpactClock,
  playerDelta,
  releaseRounds,
  PENALTY,
  CHARGE,
  ignite,
  burn,
  HASTE,
  RAPID,
  Flight,
  travelDelta,
  intercept,
  ENEMY_TIME,
  BULLET_TIME,
  SCENERY_TIME,
} from "./powers.js"
const body = () => ({
    charged: 0,
    motion: 0,
    burn: 0,
    burnTick: 0,
    v: new Vector3(),
    stun: 0,
  }),
  vitality = {
    lancer: 3,
    scribe: 2,
    rifle: 4,
    dog: 3,
    shield: 5,
    lens: 3,
    rocket: 5,
    drone: 3,
    magnet: 5,
    beast: 5,
    hammer: 7,
    winch: 4,
    general: 14,
    driver: 13,
    machine: 12,
    valve: 1,
  },
  melee = ["lancer", "dog", "beast", "hammer", "shield"],
  flat = (t, A) => Math.hypot(t.x - A.x, t.z - A.z),
  scratch = new Vector3(),
  ray = new Ray(),
  box = new Box3(),
  tracePoint = new Vector3()
class Campaign extends Trial {
  chapter
  mode
  beat
  limit
  seed
  weapon = "pistol"
  hasSwitchedWeapon = false
  blade = new Blade()
  swings = 0
  cuts = 0
  redirects = 0
  worldOwner = "player"
  worldEpoch = 0
  worldAge = 0
  reflection
  get duelHint() {
    return rivalHint(this)
  }
  selected = 1
  active = 0
  prior = 1
  accent = 1
  age = 0
  stageTime = 0
  sceneryTime = 0
  sceneryDelta = 0
  passed = !1
  leaving = 0

  signature = !1
  surge = 0

  lastRule = 0
  grip = 0
  // Each power keeps the world epoch of its first successful activation.
  played = new Map()
  // The gold mechanism is a physical projectile target, also accessible via the associated power.
  get lever() {
    return spot(this.chapter, [14, 24, 17, 27, 34][this.chapter], -2.6, 1.7)
  }
  get opportunity() {
    const lever = this.lever
    return !!lever && !this.passed && this.eye.distanceTo(lever) < 10
  }
  trigger() {
    const lever = this.lever
    if (this.surge > 0 || this.classic || !lever) {
      return
    }
    contact(this, "switch", lever, "metal")
    this.surge = 4
    this.signature = true
    this.soundFX.push(this.chapter === 1 ? "thunder" : "organ")
    for (const actor of this.enemies) {
      if (!actor.health) continue
      if (this.chapter === 1 || (this.opportunity && flat(actor.p, lever) < 14))
        actor.stun = actor.boss ? 1.8 : 2.5
      if (this.chapter === 0 && !actor.fly && this.opportunity) actor.v.y = 8
    }
    if (this.chapter === 2) {
      this.player.v.y = 10
      this.brake = 2
    }
    if (this.chapter === 3)
      for (const prop of this.props)
        if (prop.kind === "screen" && !prop.broken) {
          prop.broken = true
          contact(this, "break", prop.p, "paper")
        }
    if (this.chapter === 4 && this.played.has(5)) this.health = Math.min(this.max, this.health + 8)
  }
  flames = new Flames()
  player = body()
  safety = 0
  hookTime = 0
  brake = 0
  storm = new Storm()
  shrine = new Shrine()
  timing = new ImpactClock()
  props
  serial = 0
  lastVictim
  notes
  soundFX = []
  dialogue = ""
  lineUntil = 0
  line = 0

  lastSnap = -10
  blindWarning = -10
  checkpoint = 0
  showAll = !1
  constructor(A = 0, S = "story", q = 0, V, k = Date.now(), p = !1) {
    ;(super(V),
      (this.notes = V),
      (this.seed = k >>> 0),
      (this.chapter = A),
      (this.mode = S),
      (this.showAll = p),
      (this.props = cargo(A)))
    this.limit = p ? 5 : A + 1
    this.selected = A + 1
    this.beat = this.checkpoint = q
    this.enemies = []
    if (this.classic) this.props = []
    if (A === 4 && q === 0 && !this.classic)
      this.reflection = { age: 0, tell: 0, done: false, cancelled: false, snapAge: 99 }
    this.enterBeat(true)
  }
  get classic() {
    return this.mode === "trial"
  }
  get playerStep() {
    return playerDelta(STEP, this.slow)
  }
  get waveCleared() {
    return super.waveCleared && !this.bullets.some((A) => A.hostile)
  }
  get d() {
    return distance(this.eye)
  }
  get route() {
    return routes[this.chapter]
  }
  get current() {
    return this.route[this.beat]
  }
  get end() {
    return lengths[this.chapter]
  }
  get targetD() {
    return this.passed
      ? this.end
      : this.intermission
        ? (this.route[this.nextBeat()]?.[0] ?? this.end)
        : (this.current?.[0] ?? 0)
  }
  get nextGate() {
    return this.passed ? this.end : this.targetD + (this.intermission ? 1 : 10)
  }
  get thunder() {
    return this.active === 2
  }
  get lift() {
    return this.active === 3
  }
  get fire() {
    return this.active === 4
  }
  height = 1.58
  get finished() {
    return !this.shrine.match && super.finished
  }
  get boss() {
    return this.enemies.find((A) => A.boss && A.health > 0)
  }
  get tide() {
    return -10
  }
  get crest() {
    return 58 - ((this.sceneryTime * 3.6) % 33)
  }
  get reached() {
    return (
      this.passed && this.d >= this.end - 1.5 && Math.abs(this.eye.x - path(this.chapter, this.end)) < 3.8
    )
  }
  random() {
    return ((this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0), this.seed / 4294967296)
  }
  say(A) {
    ;((this.dialogue = A), (this.lineUntil = this.age + 3))
  }
  get aim() {
    return new Vector3(0, 0, -1).applyEuler(new Euler(this.pitch, this.yaw, 0, "YXZ"))
  }
  nextBeat() {
    return this.mode === "tour" && this.beat === 0 ? this.route.length - 1 : this.beat + 1
  }
  enterBeat(A = !1) {
    const [S, , ...q] = this.current,
      V = this.chapter
    if (
      ((this.wave = this.beat + 1),
      (this.stageTime = this.intermission = 0),
      (this.waveStart = this.time),
      A && this.eye.copy(spot(V, S, 0, 1.58)),
      this.classic)
    ) {
      ;(this.eye.set(0, 1.58, 6.6),
        (this.pitch = this.yaw = 0),
        (this.enemies = wave(this.wave)),
        this.hydrate())
      return
    }
    if (A && V === 2 && this.beat === 3) this.pitch = 0.38
    this.enemies = q.map((k, p) => {
      const U = k === "scribe" || k === "drone",
        I = ["general", "driver", "machine"].includes(k),
        K = I ? this.route.slice(0, this.beat + 1).filter((i) => i.includes(k)).length : 0,
        a = I ? 1.65 : k === "hammer" ? 1.4 : k === "dog" ? 0.62 : 1,
        J = U ? 2.8 : k === "valve" ? 1.4 : k === "driver" ? 1.65 : k === "machine" ? 1.42 : a * 1.13,
        g =
          k === "valve"
            ? (p - 1) * 3.3
            : p === 0
              ? 0
              : V === 1 && S === 0 && p === 1
                ? -5.36
                : V === 2 && S === 0
                  ? p === 1
                    ? -6
                    : 3.25
                  : (p % 2 ? -1 : 1) * (p > 2 ? 4 : 2.9),
        l = spot(V, S + (I ? 9 : k === "valve" ? 7 : p === 0 ? 7.6 : 9 + p * 0.95), g, J),
        Q = k === "rocket" ? 1 : 1.45 + p * 0.62,
        s = spawn(U ? "scribe" : "lancer", l.x, l.z, Q),
        B = k === "machine" ? [0, 22, 26, 30][K] : vitality[k]
      return {
        ...s,
        ...body(),
        p: l,
        home: l.clone(),
        id: ++this.serial,
        role: k,
        fly: U,
        boss: I,
        phase: K,
        high: J,
        health: B,
        max: B,
        radius: k === "machine" ? 0.67 : I ? 1.44 : Math.max(0.51, a * 0.56),
        aim: s.aim.copy(this.eye),
        wind: 0.78,
        burst: 0,
      }
    })
    if (this.boss?.role === "machine") {
      const lines = ["", "影子　你会的，我也会。", "我　那就比比谁的刀更快。", "影子　最后一局，我们一起醒。"]
      this.say(lines[this.boss.phase])
    }
    for (const enemy of this.enemies) {
      if (enemy.role === "machine" && flat(enemy.p, this.eye) < 5) {
        const side = this.eye.x > path(V, S) ? -1 : 1
        enemy.p.copy(spot(V, S + 2, side * 4.5, enemy.high))
      }
      this.bound(enemy.p, true)
      for (const prop of this.props) {
        if (flat(enemy.p, prop.p) < prop.w * 0.6 + 0.6)
          enemy.p.x += Math.sign(enemy.p.x - prop.p.x || 1) * (prop.w * 0.6 + 0.65)
      }
      this.bound(enemy.p, true)
      enemy.p.y = this.ground(enemy.p) + enemy.high
      enemy.home.copy(enemy.p)
      if (enemy.role === "machine") prepareRival(this, enemy)
      if (this.reflection && !this.beat) enemy.cooldown += 3.5
    }
  }
  hydrate() {
    for (const A of this.enemies)
      A.id ||
        Object.assign(A, body(), {
          id: ++this.serial,
          role: A.kind,
          home: A.p.clone(),
          phase: 0,
          boss: !1,
          fly: A.kind === "scribe",
          high: A.kind === "scribe" ? 2.5 : 1.28,
          radius: A.kind === "scribe" ? 0.64 : 0.4,
          aim: A.aim.copy(this.eye),
          burst: 0,
          wind: 0.55,
        })
  }
  launch(A, S) {
    if (S) {
      if (S.role === "machine") {
        const direction = A.p.clone().sub(S.p)
        const distance = direction.length()
        const walls = this.trace(S.p, direction.normalize(), distance)
        if (walls.distance < distance)
          A.p.copy(S.p).addScaledVector(direction, Math.max(0, walls.distance - 0.02))
      }
      this.bullets.push(this.arm(A, S.role === "machine" ? "lead" : "shell", S.id, S.role))
      return
    }
    this.bullets.push(this.arm(A, "lead"))
  }
  arm(A, S, q = 0, role) {
    return Object.assign(A, {
      id: ++this.serial,
      ammo: S,
      age: 0,
      fuse: 7,
      owner: q,
      chapter: this.chapter,
      role: A.hostile ? (role ?? this.enemies.find((enemy) => enemy.id === q)?.role) : undefined,
    })
  }
  snap() {
    // A tap during the other hand's seven-frame gesture applies to its result.
    if (this.timing.switching && this.timing.shift?.rival) {
      this.timing.buffer(() => this.snap())
      return
    }
    const cancel = this.active === this.selected || (this.worldOwner === "rival" && this.active)
    this.change(cancel ? 0 : this.selected)
  }
  change(A, source) {
    if (this.finished || this.leaving || this.shrine.match || A > this.limit || A < 0) return false
    if (source && this.timing.stopped) return false
    if (!source && this.timing.deferShift(A, () => this.change(A))) return false
    if (A === this.active || (A === 5 && !this.shrine.canStart(this.enemies))) return false
    if (!source && this.reflection && !this.reflection.done) this.reflection.cancelled = true
    this.sounds.push(A === 1 ? "slow" : "fast")
    this.timing.beginShift(A, () => this.setWorld(A, source))
    if (source) {
      this.timing.shift.rival = true
      this.soundFX.push("rivalSnap")
    }
    return true
  }
  setWorld(A, source) {
    if (A === 5 && !this.shrine.start(this.enemies, () => this.random())) return
    if (!source && this.reflection && !this.reflection.done) this.reflection.cancelled = true
    const S = this.active,
      q = this.lift
    if (S === 4 && A !== 4) {
      this.flames.wave = undefined
      if (this.boss?.flames) this.boss.flames.wave = undefined
    }
    this.worldEpoch++
    if (A === 5 || S === 5) {
      this.sparks.length = this.attackHits.length = 0
    }
    if (A === 3) {
      for (const who of [this.player, ...this.enemies]) {
        const p = (who.p || this.eye).clone()
        p.y = this.ground(p)
        contact(this, "lift", p, surface(this, p), source)
      }
    }
    this.worldOwner = source ? "rival" : "player"
    if (this.chapter === 4 && !source && S !== A) {
      interruptRival(this)
    }
    this.worldAge = 0
    if (source) source.snapAge = 0
    if (A === 5) {
      this.blade.reset()
      if (this.boss?.blade) this.boss.blade.reset()
    }
    if (q && A !== 3 && this.boss?.blade) this.boss.safety = 1.4
    if (A && !source) {
      const previous = S || this.lastRule || this.selected
      if (A !== previous) {
        this.prior = previous
      }
      this.selected = A
      this.lastRule = A
      if (!this.played.has(A)) {
        this.played.set(A, this.worldEpoch)
      }
    }
    ;((this.active = A),
      (this.snapAge = 0),
      (this.lastSnap = this.age),
      (this.accent = A || S || this.selected),
      (this.slow = A === 1),
      (this.released = S === 1 ? releaseRounds(this.bullets) : 0),
      this.soundFX.push("snap" + this.accent),
      q && !this.lift && (this.safety = 1.4),
      this.thunder || this.storm.reset())
    if (!source && A === this.chapter + 1 && !this.signature && this.chapter !== 1) this.trigger()
  }
  switchWeapon() {
    if (this.finished || this.leaving || this.shrine.match) return false
    switchWeapon(this, this.weapon === "pistol" ? "blade" : "pistol")
    this.hasSwitchedWeapon = true
    this.soundFX.push(this.weapon === "blade" ? "drawBlade" : "drawPistol")
    return true
  }
  guard(held) {
    if (!held) {
      this.blade.raise(false)
      return
    }
    if (this.weapon !== "blade" || this.finished || this.leaving || this.shrine.match) return
    this.blade.raise(true)
    if (this.thunder && this.storm.canParry && this.blade.parry) this.storm.parry()
  }
  dashSlash() {
    return this.slash(true)
  }
  slash(dash = false, tap = false) {
    if (
      this.weapon !== "blade" ||
      this.finished ||
      this.shrine.match ||
      this.leaving ||
      (this.intermission && this.classic)
    )
      return false
    if (this.timing.stopped) {
      if (tap || dash) this.timing.buffer(() => this.slash(dash, tap))
      return false
    }
    if (!this.blade.begin(this.aim, dash, tap)) return false
    this.swings++
    if (dash) {
      const p = this.eye.clone()
      p.y -= this.height - 0.08
      contact(this, "dash", p, surface(this, p), { velocity: this.aim })
    }
    this.soundFX.push(dash ? "dash" : "slash" + this.blade.combo)
    return true
  }
  load() {
    if (this.weapon === "blade") return
    if (this.timing.stopped) {
      this.timing.buffer(() => this.load())
      return
    }
    this.shrine.match || super.load()
  }
  shoot(held = false) {
    if (this.weapon === "blade") return this.slash(false, !held)
    if (this.timing.stopped) {
      this.timing.buffer(() => this.weapon === "pistol" && this.shoot())
      return
    }
    if (this.shrine.match) return
    if (!held && !this.ammo && !this.reload) this.soundFX.push("empty")
    const A = this.bullets.length,
      S = this.intermission
    if (
      (this.classic || (this.intermission = 0),
      super.shoot(),
      (this.intermission = S),
      A === this.bullets.length)
    )
      return
    this.shotAt = this.timing.now
    const q = this.bullets[A]
    if (!this.classic) {
      const V = q.p.clone().sub(this.eye),
        k = this.trace(this.eye, V.clone().normalize(), V.length())
      k.distance < V.length() &&
        q.p.copy(this.eye).addScaledVector(V.normalize(), Math.max(0, k.distance - 0.02))
    }
  }
  action() {
    if (this.timing.stopped) {
      this.timing.buffer(() => this.action())
      return
    }
    if (!(this.finished || this.leaving)) {
      if (this.shrine.match) {
        this.shrine.match.grab()
        return
      }
      if (this.thunder && this.storm.target === "player") {
        this.storm.parry()
        return
      }
      if (this.brakeAvailable()) {
        ;((this.safety = 0), (this.brake = 1.4), (this.player.v.y = 0), this.soundFX.push("snap3"))
        return
      }
      if (this.active === 1) return this.change(0)
      if (this.fire) {
        const A = this.flames.cast(this)
        if (!A) return
        ;(this.soundFX.push("boom"), (this.signature = !0))
        for (const S of this.enemies)
          S.health &&
            A.contains(S.p) &&
            (this.hurtActor(S, A.skill.damage, "skill"),
            this.timing.strike(A.skill.level === 2 ? "white" : "fan", S),
            actorContact(this, S, S.p, null, A.skill.level === 2 ? "white" : "fan"))
      }
    }
  }
  brakeAvailable() {
    return this.safety > 0 && !this.lift && this.player.v.y < 0
  }
  playShrine(A) {
    const S = this.shrine.match,
      q = this.shrine.tick(STEP, A)
    if (q === "start") this.soundFX.push("knock")
    else if (q === "verdict") {
      S.player.out && this.damage(PENALTY)
      for (const { index: V, amount: k } of S.penalties) this.hurtActor(this.enemies[V], k, !1)
      this.soundFX.push("chime")
    } else q === "end" && this.setWorld(0)
  }
  weather() {
    if (this.weapon === "blade" && this.blade.parry && this.storm.canParry) this.storm.parry()
    const target = this.storm.target
    if (target?.blade?.parry && this.storm.canParryFor(target)) this.storm.parry(target)
    const A = this.storm.target,
      S = this.storm.advance(STEP, this, this.enemies, () => this.random())
    if ((this.storm.target && this.storm.target !== A && this.soundFX.push("static"), !S)) return
    if (
      (S.reflected && this.chapter === 1 && this.trigger(),
      this.timing.lightning(S),
      this.soundFX.push("thunder"),
      S.chargesPlayer && (this.player.charged = CHARGE),
      S.victim === "player")
    ) {
      if (S.reflectedBy?.role === "machine") {
        S.reflectedBy.charged = CHARGE
        this.damage(S.damage)
      } else if (!S.reflected) this.damage(S.damage)
      return
    }
    const q = S.victim
    ;((q.charged = CHARGE),
      this.hurtActor(q, S.damage, !1),
      !S.reflected && actorContact(this, q, q.p, null, "lightning"),
      S.reflected && (this.soundFX.push("chime"), contact(this, "thunder", q.p, "metal", S.reflectedBy)),
      q.role === "driver" &&
        this.props.some((V) => V.kind === "switch" && flat(q.p, V.p) < 2.05) &&
        (q.stun = 3))
  }
  meleeHit(actor, amount) {
    if (!this.classic) {
      const dir = this.eye.clone().sub(actor.p)
      const range = dir.length()
      if (range > 0 && this.trace(actor.p, dir.normalize(), range).distance + 0.01 < range) return
    }
    const residual = defendMelee(this, this, actor, amount)
    if (residual > 0) {
      actor.flames?.hitEnemy(residual / 6, this.fire)
      if (actor.flames && this.fire) {
        amount = residual * actor.flames.damageScale
      } else amount = residual
      super.meleeHit(actor, amount)
    }
  }
  damage(A, S, q = !1) {
    {
      if (!this.classic && S) {
        this.fire && ignite(this.player)
        const k = (q ? S.clone().negate() : S.clone().sub(this.eye)).dot(this.aim) < 0,
          p = this.age - this.blindWarning
        k &&
          this.health <= A &&
          (p > 1.6 || p < 0.55) &&
          (p > 1.6 && (this.blindWarning = this.age),
          (A = Math.max(0, this.health - 1)),
          this.soundFX.push("static"))
      }
      A <= 0 || (super.damage(this.classic ? A : Math.ceil(A), S, q), S && this.timing.strike("wound"))
    }
  }
  hurtActor(A, S, q = !0) {
    if (!A.health) return
    if (q && A.role !== "valve" && S > 0) {
      this.flames.hitEnemy(Math.min(S, A.health), this.fire, q === "skill")
      if (this.fire) ignite(A)
    }
    A.hurt = 1
    A.hitAt = this.timing.now
    A.health = Math.max(0, A.health - S)
    if (!A.health) {
      this.defeatActor(A)
    }
  }
  defeatActor(enemy) {
    this.kills++
    if (enemy.boss) {
      this.finale = { time: this.time, point: enemy.p.clone(), phase: enemy.phase }
      this.soundFX.push("chime")
    }
  }
  status(A, S) {
    ;((A.charged = Math.max(0, A.charged - STEP)), (A.stun = Math.max(0, A.stun - STEP)))
    const q = burn(A, STEP, S ? "enemy" : "player")
    q && (S ? this.hurtActor(S, q, !1) : this.damage(q))
  }
  explode(A, S, q = !0) {
    ;(S && (S.broken = !0), this.soundFX.push("boom"), contact(this, "blast", A, "metal", S, undefined, 1.9))
    for (const V of this.enemies) V.p.distanceTo(A) < 4.6 && this.hurtActor(V, V.boss ? 5 : 3, !q)
    this.eye.distanceTo(A) < 3.25 && this.damage(14, A)
  }
  groundAt(d, x) {
    return this.chapter === 1 ? deck(d, x, this.sceneryTime) : floor(this.chapter, d, x)
  }
  ground(A) {
    return this.groundAt(distance(A), A.x)
  }
  outsideLand(A) {
    return A.y < this.ground(A) || (this.chapter === 2 && A.y > canopy(distance(A), A.x))
  }
  bound(A, S = !1) {
    const q = clamp(distance(A), -2, S ? this.end + 1 : this.nextGate),
      V = path(this.chapter, q),
      k = width(this.chapter, q) - 0.48
    ;((A.z = zAt(q)), (A.x = clamp(A.x, V - k, V + k)))
  }
  trace(A, S, q) {
    ray.set(A, S)
    let V
    for (const k of this.props)
      if (
        !k.broken &&
        (box.setFromCenterAndSize(k.p, scratch.set(k.w, k.h, k.l)),
        box.containsPoint(A) || ray.intersectBox(box, tracePoint))
      ) {
        const p = box.containsPoint(A) ? 0 : tracePoint.distanceTo(A)
        p < q && ((q = p), (V = k))
      }
    for (let k = Math.min(0.2, q); k <= q; k += 0.2)
      if (this.outsideLand(scratch.copy(A).addScaledVector(S, k))) {
        ;((q = k), (V = void 0))
        break
      }
    if (this.outsideLand(scratch.copy(A).addScaledVector(S, q)) && !V) q = Math.max(0, q - 0.00001)
    return {
      distance: q,
      object: V,
    }
  }
  moveBody(A, S, q, V) {
    const k = !V,
      p = this.ground(A),
      U = A.y,
      riding =
        this.chapter === 1 &&
        S.y <= 0 &&
        Math.abs(
          U -
            deck(distance(A), A.x, this.sceneryTime - STEP * (this.slow ? SCENERY_TIME / ENEMY_TIME : 1)) -
            q,
        ) < 0.012,
      overhead =
        this.chapter === 2 &&
        this.lift &&
        S.y >= 0 &&
        Math.abs(U - canopy(distance(A), A.x) + (k ? 0.78 : V.fly ? 0.7 : 0.94)) < 0.015,
      I = this.lift && !V?.fly && V?.role !== "magnet" && V?.role !== "valve"
    ;((S.y = clamp(S.y + (I && (!k || this.hookTime <= 0) ? 11 : -17) * STEP, -22, 11)),
      A.addScaledVector(S, STEP),
      this.bound(A, !k))
    let K = this.ground(A)
    const a = k ? 0.31 : 0.28
    for (const g of this.props) {
      if (g.broken || A.y + 0.33 < g.p.y - g.h / 2) continue
      const l = A.x - g.p.x,
        Q = A.z - g.p.z,
        s = g.w / 2 + a - Math.abs(l),
        B = g.l / 2 + a - Math.abs(Q)
      if (s <= 0 || B <= 0) continue
      const i = g.p.y + g.h / 2
      U - q >= i - 0.5
        ? (K = Math.max(K, i))
        : s < B
          ? (A.x += Math.sign(l || 1) * s)
          : (A.z += Math.sign(Q || 1) * B)
    }
    this.bound(A, !k)
    K = Math.max(K, this.ground(A))
    const J =
      this.chapter === 2
        ? Math.max(K + q, canopy(distance(A), A.x) - (k ? 0.78 : V.fly ? 0.7 : 0.94))
        : K + (V?.boss && !V?.blade ? 1.3 : 6.5) + q
    if (
      ((A.y >= J || (overhead && I && S.y >= 0)) && ((A.y = J), (S.y = Math.min(0, S.y))),
      A.y <= K + q || ((riding || U <= p + q + 0.012) && S.y <= 0 && p - K < 0.4))
    ) {
      const g = (this.groundAt(distance(A), A.x + 0.05) - this.groundAt(distance(A), A.x - 0.05)) * 10,
        l = (this.groundAt(distance(A) - 0.05, A.x) - this.groundAt(distance(A) + 0.05, A.x)) * 10,
        Q = -scratch.set(-g, 1, -l).normalize().dot(S)
      if (Q > 5 && !V?.fly) {
        const point = A.clone()
        point.y = K
        contact(this, "land", point, surface(this, point), V, scratch, Math.min(1.8, Q / 10))
      }
      ;(Q > 12.4 &&
        !V?.fly &&
        (V
          ? !(V.brake > 0) && this.hurtActor(V, (Q - 12) * 1.35)
          : this.brake <= 0 && this.chapter > 1 && this.damage((Q - 12) * 4)),
        (A.y = K + q),
        (S.y = 0))
    }
  }
  attackAt(A, S) {
    if ((this.status(A, A), !A.health || A.role === "valve")) return
    ;((A.hurt = Math.max(0, A.hurt - STEP * 4)), (A.strike = Math.max(0, A.strike - STEP * 2.4)))
    if (A.role === "machine") return advanceRival(this, A)
    // Let the face and hand in the first mirror read clearly. The moment the player
    // fires, moves past it or changes the world, the shoal can close in as usual.
    if (
      this.reflection &&
      this.beat === 0 &&
      A.cooldown > A.wind &&
      !this.reflection.done &&
      !this.reflection.cancelled &&
      !this.fired &&
      !this.swings &&
      this.d <= 3.21
    ) {
      A.motion += STEP
      A.cooldown -= STEP
      return
    }
    const q = A.charged ? HASTE : 1,
      V = A.charged ? RAPID : 1
    A.motion += STEP * q
    const k = A.role,
      p = this.eye,
      U = A.motion,
      I = p.clone().sub(A.p),
      K = I.length(),
      a = melee.includes(k) || (k === "general" && A.phase === 2),
      J = A.cooldown < A.wind,
      g = A.stun ? 0 : q
    if (k !== "magnet" && !A.boss && !A.fly && !this.lift && !A.stun) {
      let B = 0
      if (
        (K > (a ? 2.1 : 10) && ((B = a ? 2.15 : 1.4), k === "dog" && (B = 3.8)),
        A.strike < 0.68 || k !== "dog")
      ) {
        const i = A.v.y
        A.v
          .subVectors(p, A.p)
          .setY(0)
          .normalize()
          .multiplyScalar(J ? 0 : B * g)
          .setY(i)
      }
    }
    if (!A.stun && !this.lift && !A.fly && !A.boss && !J && A.strike < 0.14) {
      // Lateral skirmishers orbit between bursts. An obstacle in the strike line
      // selects a tangent, keeping hooves and shielding fins out of the cover.
      if (k === "beast" || k === "rifle" || k === "winch") {
        const drift = Math.sin(U * 1.72 + S) * g * (k === "beast" ? 3.35 : 1.62)
        A.v.x += (I.z / Math.max(1, K)) * drift
        A.v.z -= (I.x / Math.max(1, K)) * drift
      }
      if (k !== "magnet") {
        for (const obstacle of this.props) {
          if (obstacle.broken || obstacle.p.y - obstacle.h / 2 > A.p.y) continue
          const dx = obstacle.p.x - A.p.x,
            dz = obstacle.p.z - A.p.z
          if (
            Math.abs(dx) > obstacle.w / 2 + 0.81 ||
            Math.abs(dz) > obstacle.l / 2 + 0.81 ||
            dx * A.v.x + dz * A.v.z <= 0
          )
            continue
          if (Math.abs(dz) > obstacle.l / 2) {
            A.v.x = -Math.sign(dx || 1) * 2.34
            A.v.z *= 0.35
          } else {
            A.v.z = -Math.sign(dz || 1) * 2.34
            A.v.x *= 0.35
          }
        }
      }
    }
    if (A.fly && !A.stun) {
      if (
        ((A.p.x = A.home.x + 1.9 * Math.sin(U * 1.5 + S)),
        (A.p.y = A.home.y + 0.7 * Math.cos(U * 2 + S)),
        k === "drone")
      ) {
        const B = Math.pow(Math.max(0, Math.sin(U * 1.7)), 4)
        ;((A.p.z = A.home.z + (p.z - A.home.z) * B * 0.8), (A.p.y -= 1.25 * B))
        if (B > 0.72 && K < 1.66 && !A.dived) {
          A.dived = true
          this.beginAttack(A, p)
          this.meleeHit(A, 7)
        }
        if (B < 0.15) A.dived = false
      }
      this.bound(A.p, true)
      A.p.y = Math.max(this.ground(A.p) + 0.68, A.p.y)
      if (this.chapter === 2) A.p.y = Math.min(canopy(distance(A.p), A.p.x) - 0.7, A.p.y)
    } else {
      if (
        (k === "driver" &&
          !A.stun &&
          ((A.p.x = A.home.x + Math.sin(U * 0.91) * 3.05), (A.p.z = A.home.z + 2 * Math.cos(U * 1.7))),
        A.stun && (A.v.x = A.v.z = 0),
        this.moveBody(A.p, A.v, A.high, A),
        k === "driver" && A.phase === 2 && !this.lift)
      ) {
        const B = Math.max(0, -Math.sin(U * 1.3))
        ;((A.p.y = this.ground(A.p) + A.high + B * 2.86), (A.v.y = 0))
      }
      k === "general" && A.phase === 2 && A.strike < 0.13 && (A.v.x = A.v.z = 0)
    }
    if (
      ((A.speed = Math.min(1, Math.hypot(A.v.x, A.v.z) / 2)),
      k === "general" && A.phase === 2 && A.strike > 0.13)
    ) {
      const B = this.props.find((i) => !i.broken && flat(A.p, i.p) < 1.8)
      B
        ? (this.attackHit(A, B.p, "prop"),
          contact(this, "break", B.p, "stone", A, undefined, 1.79),
          contact(this, "ash", A.p, "coal", A),
          (B.broken = !0),
          (A.stun = 2),
          this.hurtActor(A, 3, !1),
          A.v.setScalar(0))
        : K < 2.2 && ((A.strike = 0), this.meleeHit(A, 10))
    }
    if (
      A.stun ||
      ((A.cooldown > A.wind || A.burst) && A.aim.copy(p),
      a && K > 3 && A.cooldown > A.wind && k !== "general" && k !== "hammer" && k !== "dog"
        ? (A.cooldown = Math.max(A.wind + 0.01, A.cooldown - STEP * V))
        : (A.cooldown -= STEP * V),
      A.cooldown > 0)
    )
      return
    this.beginAttack(A, A.aim)
    this.soundFX.push("creature:" + k)
    ;((A.strike = 1),
      (A.cooldown = (k === "lens" ? 3.7 : k === "dog" ? 1.9 : A.boss ? 2.3 : 2.75) + this.random() * 0.44))
    const Q = A.aim.clone().sub(A.p).normalize(),
      s = (B, i, Y = 0) => {
        const x = Q.clone()
            .applyAxisAngle(scratch.set(0, 1, 0), Y)
            .multiplyScalar(i),
          E = A.p.clone().addScaledVector(x, 0.42 / i)
        this.bullets.push(this.arm({ p: E, velocity: x, hostile: true }, B, A.id, A.role))
      }
    ;(a || (k === "general" && K < 4)
      ? (k === "hammer" && s("wave", 6),
        (k === "dog" || k === "general") &&
          (A.v
            .copy(Q)
            .setY(0)
            .multiplyScalar(k === "dog" ? 6 : 14),
          k === "dog" && (A.v.y = 3.1)),
        K < (A.boss ? 4 : 2.85) && this.meleeHit(A, A.boss ? 17 : 10))
      : k === "rifle"
        ? (s("shell", 12), ++A.burst < 3 ? (A.cooldown = 0.145) : (A.burst = 0))
        : k === "winch"
          ? s("hook", 10)
          : k === "general" || k === "rocket"
            ? s("rocket", 7.7)
            : k === "driver"
              ? (s("spear", 13), A.phase === 2 && (s("shell", 7, -0.24), s("shell", 7, 0.24)))
              : s("shell", k === "lens" ? 24 : 9),
      this.sounds.push("cast"))
  }
  planFlight(A, S) {
    if (A.ammo === "wave") A.p.y = this.ground(A.p) + 0.46
    const q = new Flight(A, S),
      V = q.delta.length()
    if (!this.classic && V > 0) {
      const k = this.trace(A.p, q.delta.clone().normalize(), V)
      k.distance < V && ((q.until = k.distance / V), (q.target = k.object ?? "ground"))
    }
    if (
      (A.hostile &&
        (this.classic
          ? q.test("player", this.eye, 0.49, 0.7)
          : q.test("player", this.eye, A.ammo === "wave" ? 1.1 : 0.48, 0.68)),
      !A.hostile)
    )
      for (const k of this.enemies) {
        if (!k.health) continue
        const p = this.classic ? 0.74 : k.high * 0.52
        q.test(k, k.p, k.radius, k.fly ? 0 : p)
        const fight = k.ray ?? k.stag
        if (fight) {
          fight.testFlight(q, k)
        }
      }
    if (!this.classic && !A.hostile && !this.surge) {
      const lever = this.lever
      if (lever) {
        q.test("lever", lever, 0.57)
      }
    }
    return q
  }
  hitActor(shot, enemy) {
    const role = enemy.role
    const fight = enemy.ray ?? enemy.stag
    const armored = !fight && !enemy.stun && !this.lift &&
      (role === "shield" || role === "magnet" || role === "general" || role === "driver")
    const exposed = fight
      ? fight.weakHit(shot.p)
      : shot.p.y > enemy.p.y + 0.22 || enemy.strike > 0.12 ||
        (role === "driver" && Math.abs(Math.sin(this.stageTime * 0.91)) > 0.7)
    let damage = 1
    let effect = "shot"
    if (exposed && enemy.boss) {
      damage = 2
      effect = "weak"
    } else if (armored && !exposed && !shot.reflected) {
      damage = 0.65
      effect = "guard"
    }
    if (shot.reflected) {
      damage = Math.max(damage, 2.5)
    }
    if (role === "shield" && exposed) {
      enemy.stun = 0.52
    }
    this.hurtActor(enemy, this.fire ? damage * this.flames.damageScale : damage)
    actorContact(this, enemy, shot.p, shot, effect)
    if (!shot.hostile) {
      this.timing.strike(enemy.health ? "shot" : "kill", enemy)
      this.lastVictim = role
      this.confirmHit(shot.p, !enemy.health, !shot.reflected)
      this.notes?.hit(enemy.health ? "hit" : "kill", enemy.kind)
    }
  }
  impact(A, S) {
    A.spent = !0
    if (A.hostile) this.attackHit(A, A.p, typeof S === "object" ? "prop" : (S ?? "fuse"))
    const q = A.ammo === "rocket"
    if (S === "lever") this.trigger()
    else if (S === "player" && !q) {
      const owner = A.role === "machine" && this.enemies.find((enemy) => enemy.id === A.owner)
      const V = this.classic ? 12 : owner ? 6 * (this.fire ? owner.flames.damageScale : 1) : 8
      if (owner) owner.flames.hitEnemy(V / 6, this.fire)
      ;(this.damage(A.ammo === "spear" ? 14 : V, A.velocity, !0),
        A.ammo === "hook" &&
          ((this.hookTime = 0.49), this.player.v.addScaledVector(A.velocity.clone().normalize(), -6)))
    } else
      typeof S == "object" && "role" in S
        ? S.health && this.hitActor(A, S)
        : (S === "ground" || typeof S == "object") &&
          (S !== "ground" &&
            (S.kind === "drum" || S.kind === "mine"
              ? this.explode(S.p, S)
              : S.kind === "switch" && this.boss
                ? (this.boss.stun = 2.5)
                : (A.ammo === "hook" || this.fire) && ((S.broken = !0), (this.signature = !0))),
          !q && S?.kind !== "drum" && S?.kind !== "mine" && propContact(this, S, A.p, A))
    q && this.explode(A.p, void 0, A.hostile)
  }
  slowRate = BULLET_TIME
  updateBullets() {
    if (this.weapon === "blade") sweep(this, this)
    if (!this.bullets.length) return
    const A = []
    const rival = this.chapter === 4 && this.boss
    for (const S of this.bullets) {
      if (deflect(this, S, S.hostile ? this : rival) && S.spent) continue
      // The world clock already runs at ENEMY_TIME. Convert once to elapsed projectile time.
      const q = this.slow ? (STEP * this.slowRate) / ENEMY_TIME : travelDelta(S, STEP)
      if (!q) {
        A.push(new Flight(S, 0))
        continue
      }
      ;((S.age += this.slow ? q : STEP), (S.fuse -= this.slow ? q : STEP), A.push(this.planFlight(S, q)))
    }
    intercept(A, (S, hostile) => {
      this.attackHit(hostile, S.p, "intercept")
      contact(this, "intercept", S.p, "mirror", S, hostile.velocity.clone().normalize())
      ;(this.confirmHit(S.p, !1, !S.reflected), this.notes?.hit("intercept"))
    })
    for (const S of A) {
      const q = S.round
      q.spent ||
        S.held ||
        (S.move(),
        (S.target || q.fuse <= 0) && this.impact(q, S.target),
        this.classic
          ? (q.spent = q.spent || q.p.y < 0 || q.p.y > 16 || q.p.lengthSq() > 225)
          : (q.p.distanceToSquared(this.eye) > 2500 || q.p.y < -6) && (q.spent = !0))
    }
    for (let S = this.bullets.length - 1; S >= 0; S--) this.bullets[S].spent && this.bullets.splice(S, 1)
  }
  advance(A, S, q) {
    this.sceneryDelta = 0
    this.finished ||
      ((this.age += A),
      this.age > this.lineUntil && (this.dialogue = ""),
      this.line < 3 &&
        this.age > 1 + this.line * 5 &&
        !this.dialogue &&
        this.say(lines[this.chapter][this.line++]),
      this.timing.advance(A, (V) => {
        // Use only the unstopped portion of the frame, without quantizing animation to world ticks.
        if (!this.shrine.match && !this.finished) {
          const elapsed = V * (this.slow ? SCENERY_TIME : 1)
          this.sceneryDelta += elapsed
          this.sceneryTime += elapsed
        }
        super.advance(V, S, q)
      }))
  }
  tick(A, S) {
    if (!this.shrine.match) {
      this.worldAge += this.slow ? STEP / ENEMY_TIME : STEP
      this.blade.step(this.playerStep, this.player.charged, this.yaw)
      if (this.blade.queued && !this.blade.attacking) this.slash()
      const mirror = this.reflection
      if (mirror) {
        mirror.snapAge += STEP
        if (!mirror.done && !mirror.cancelled) {
          mirror.age = Math.min(3.5, mirror.age + STEP)
          mirror.tell = clamp((mirror.age - 2.65) / 0.85, 0, 1)
          if (mirror.age + 1e-9 >= 3.5 && !this.timing.stopped) {
            mirror.done = true
            this.change(3, mirror)
          }
        }
      }
      for (const hit of this.attackHits) hit.age += STEP
      while (this.attackHits[0]?.age > 0.45) this.attackHits.shift()
    }
    if (this.classic) {
      ;(super.tick(A, S),
        this.hydrate(),
        (this.beat = this.wave - 1),
        this.mode === "story" && (this.checkpoint = this.beat),
        this.mode !== "trial" &&
          (this.won || (this.mode === "tour" && this.intermission > 0)) &&
          ((this.won = !1), this.clearRoom()))
      return
    }
    if (((this.time += STEP), this.shrine.elapse(this.slow ? STEP / ENEMY_TIME : STEP), this.shrine.match)) {
      this.playShrine(A)
      return
    }
    ;((this.stageTime += STEP),
      (this.snapAge += STEP),
      (this.hurt = Math.max(0, this.hurt - STEP * 2.6)),
      (this.confirm = Math.max(0, this.confirm - STEP)),
      this.status(this.player),
      (this.surge = Math.max(0, this.surge - STEP)),
      (this.grip = Math.max(0, this.grip - STEP)),
      this.lift && this.opportunity && !this.signature && this.trigger())
    const q = this.flames.advance(STEP, this.fire, this.max)
    if ((q && (this.health = Math.max(0, this.health - q)), this.finished)) return
    const V = this.playerStep,
      k = this.player.charged ? RAPID : 1
    ;((this.cooldown = Math.max(0, this.cooldown - V * k)),
      this.reload > 0
        ? ((this.reload = Math.max(0, this.reload - V)), this.reload || (this.ammo = CAPACITY))
        : !this.ammo && !this.cooldown && this.load(),
      S && this.shoot(true))
    const p = (g, l) => Number(A.has(g)) - Number(A.has(l))
    ;((this.yaw += p("ArrowLeft", "ArrowRight") * 1.8 * V),
      (this.pitch = clamp(this.pitch + p("ArrowUp", "ArrowDown") * V, -1.25, 1.25)))
    const U = p("KeyD", "KeyA"),
      I = p("KeyW", "KeyS")
    this.gait += U || I ? 11 * V : 0
    const K = this.player.v,
      a = K.y
    this.hookTime = Math.max(0, this.hookTime - STEP)
    this.safety -= STEP
    this.brake -= STEP
    const haste = this.player.charged ? HASTE : 1,
      footing = this.eye.y < this.tide + this.height ? 0.78 : 1
    K.set(U, 0, -I)
      .normalize()
      .applyAxisAngle(scratch.set(0, 1, 0), this.yaw)
      .multiplyScalar(5.4 * (V / STEP) * haste * footing)
      .setY(a)
    ;(this.lift && this.hookTime <= 0 && I > 0 && this.pitch < -0.1 && (K.y = Math.min(K.y, this.pitch * 7)),
      this.brake > 0 && (K.y = Math.max(K.y, -3.6)))
    dashStep(this, this, this.eye, K, STEP)
    this.moveBody(this.eye, K, this.height)
    const propStep = STEP * (this.slow ? SCENERY_TIME / ENEMY_TIME : 1)
    for (const g of this.props) {
      const l =
        this.lift && !["switch", "root"].includes(g.kind)
          ? 3.1 + 0.58 * Math.sin(this.sceneryTime + g.p.x)
          : 0
      ;((g.p.y += (g.home.y + l - g.p.y) * propStep * 2),
        !g.broken && g.kind === "mine" && g.p.distanceTo(this.eye) < 1.8 && this.explode(g.p, g))
    }
    this.thunder && this.weather()
    advanceContacts(this, STEP)
    if (!this.intermission && !this.passed)
      this.enemies.forEach((actor, i) => {
        if (actor.health) this.attackAt(actor, i)
      })
    this.updateBullets()
    this.advanceEncounter()
  }
  advanceEncounter() {
    if (this.passed) {
      if (this.reached || this.leaving) {
        if (!this.leaving && this.chapter === 4) this.say("我　明天，换你跑在前面吧。")
        this.leaving += STEP
        if (this.leaving >= (this.chapter === 4 ? 2.6 : 0.5)) this.won = true
      }
    } else if (this.intermission) {
      if (this.d >= this.targetD - 1.5 && this.stageTime > 0.95) {
        this.beat = this.checkpoint = this.nextBeat()
        this.enterBeat()
      }
    } else if (this.health > 0 && this.enemies.every((actor) => !actor.health)) {
      this.health = Math.min(this.max, this.health + 24)
      this.stageTime = 0
      if (this.nextBeat() === this.route.length) this.clearRoom()
      else this.intermission = 1
    }
  }
  clearRoom() {
    ;((this.passed = !0),
      (this.stageTime = 0),
      (this.intermission = 0),
      (this.line = 3),
      this.say(lines[this.chapter][3]),
      this.soundFX.push("chime"))
  }
}
export { Campaign }
