// Shared by the campaign and the reference trial. Times are in seconds. ImpactClock owns hit stops and the seven-frame snap.
import { Vector3 } from "three"
const SHRINE_COOLDOWN = 5,
  PENALTY = 10,
  BOSS_FRACTION = 0.3,
  RULE_SECONDS = 3,
  Pl = 2.2,
  FLAG_SECONDS = 5,
  Tk = 1.55,
  AU = 2.1,
  hands = ["石头", "剪刀", "布"],
  CONTESTS = ["flag", "rings", "dice", "statues", "hands"],
  cB = 1.85,
  FB = 6.1,
  ek = 2.4,
  SU = 0.7,
  DB = 1.6,
  Xl = ek + SU + DB,
  zl = 6,
  fl = 6
function bI(t) {
  return t.health > 0 && t.role !== "valve"
}
function dI(t) {
  return t === 1 || t === 6
}
class Contestant {
  index
  p
  facing = 0
  moving = !1
  out = !1
  reaction = 0
  constructor(A, S, q) {
    ;((this.index = A), (this.p = new Vector3(S, 0, q)))
  }
  move(A, S, q) {
    const V = Math.hypot(A, S)
    if (((this.moving = V > 0.001 && !this.out), !this.moving)) return
    this.facing = Math.atan2(A, S)
    const k = Math.min(1, q / V)
    ;((this.p.x += A * k), (this.p.z += S * k), this.p.clampLength(0, FB))
  }
  approach(A, S) {
    this.move(A.x - this.p.x, A.z - this.p.z, S)
  }
}
class Contest {
  kind
  player = new Contestant(-1, 0, 4)
  rivals = []
  rings = []
  penalties = []
  center = new Vector3()
  random
  enemies
  phase = "rules"
  elapsed = 0
  holder
  held = 0
  face = 0
  round = 1
  watching = !1
  turning = 0
  hand
  divineHand
  committedHand
  drawDelay = 0
  pick
  stealTime = 0
  constructor(A, S, q) {
    ;((this.kind = A), (this.random = q), (this.enemies = S))
    const V = S.map((k, p) => p).filter((k) => bI(S[k]))
    this.player.facing = Math.PI
    for (const [k, p] of V.entries()) {
      const U = (k - (V.length - 1) / 2) * 1.9,
        I = new Contestant(p, U, -3.5 + Math.abs(U) * 0.22)
      ;(A === "statues" && ((I.p.z = 2.1), (I.facing = Math.PI)), this.rivals.push(I))
    }
    if (A === "rings") {
      const k = Math.ceil(this.rivals.length / 2)
      for (let p = 0; p < k; p++) {
        const U = (p - (k - 1) / 2) * 4.1
        this.rings.push(new Vector3(U, 0, p % 2 ? -0.7 : 0.5))
      }
    }
  }
  get flag() {
    return this.holder?.p ?? this.center
  }
  get canGrab() {
    return (
      this.kind === "flag" &&
      this.phase === "play" &&
      this.holder !== this.player &&
      this.player.p.distanceTo(this.flag) <= cB
    )
  }
  grab() {
    this.canGrab && this.transfer(this.player)
  }
  transfer(A) {
    ;((this.holder = A), (this.held = 0), (this.stealTime = 0))
  }
  flagGame(A) {
    if (this.holder && ((this.held += A), this.held + 1e-9 >= FLAG_SECONDS)) {
      this.teamResult(this.holder !== this.player)
      return
    }
    let S,
      q = 1 / 0
    for (const V of this.rivals) {
      if (V === this.holder) {
        V.move(V.p.x - this.player.p.x, V.p.z - this.player.p.z, 2.3 * A)
        continue
      }
      const k = V.p.distanceTo(this.flag)
      ;(k > 1.05 ? V.approach(this.flag, 2.55 * A) : (V.moving = !1), k < q && ((q = k), (S = V)))
    }
    !this.holder && S && q <= 1.2
      ? this.transfer(S)
      : this.holder === this.player && S && q < 1.45
        ? ((this.stealTime += A), this.stealTime >= 0.65 && this.transfer(S))
        : (this.stealTime = 0)
  }
  get threatened() {
    return this.stealTime > 0
  }
  occupant(A) {
    let S = this.player,
      q = this.player.p.distanceTo(A)
    for (const V of this.rivals) {
      const k = V.p.distanceTo(A)
      k < q && ((S = V), (q = k))
    }
    return q <= Tk ? S : void 0
  }
  claimRings(A) {
    for (const [S, q] of this.rivals.entries()) {
      const V = this.rings[S % this.rings.length]
      q.p.distanceTo(V) > 0.63 + 0.1 * (S % 3) ? q.approach(V, 2.1 * A) : (q.moving = !1)
    }
    if (this.elapsed + 1e-9 >= fl) {
      const S = this.rings.map((q) => this.occupant(q))
      this.player.out = !S.includes(this.player)
      for (const q of this.rivals) q.out = !S.includes(q)
      this.finish()
    }
  }
  prepareWalk() {
    for (const A of this.rivals) A.reaction = ek + this.random() * 1.1
  }
  statues(A) {
    ;((this.turning = Math.min(1, Math.max(0, (this.elapsed - ek) / SU))),
      (this.watching = this.elapsed + 1e-9 >= ek + SU))
    for (const S of this.rivals)
      (this.elapsed < S.reaction ? S.move(0, -1, 1.12 * A) : (S.moving = !1),
        this.watching && S.moving && (S.out = !0))
    ;(this.watching && this.player.moving && (this.player.out = !0),
      this.elapsed + 1e-9 >= Xl &&
        (this.round === 2
          ? this.finish()
          : (this.round++, (this.elapsed = 0), (this.turning = 0), (this.watching = !1), this.prepareWalk())))
  }
  get acceptingHand() {
    return this.kind === "hands" && this.phase === "play" && !this.hand
  }
  choose(A) {
    this.acceptingHand && !this.pick && (this.pick = A)
  }
  commitHand() {
    if (this.kind === "hands" && this.enemies.some((e) => e.role === "machine" && e.health))
      this.committedHand = hands[Math.floor(this.random() * hands.length)]
  }
  hands(A) {
    if (this.drawDelay > 0) {
      ;((this.drawDelay -= A),
        this.drawDelay <= 0 &&
          ((this.hand = void 0), (this.divineHand = void 0), (this.elapsed = 0), this.commitHand()))
      return
    }
    if (!this.pick) {
      this.elapsed + 1e-9 >= zl && this.teamResult(!0)
      return
    }
    if (
      ((this.hand = this.pick),
      (this.pick = void 0),
      (this.divineHand = this.committedHand ?? hands[Math.floor(this.random() * hands.length)]),
      this.hand === this.divineHand)
    ) {
      this.drawDelay = 1
      return
    }
    const S = {
      石头: "剪刀",
      剪刀: "布",
      布: "石头",
    }
    this.teamResult(S[this.hand] !== this.divineHand)
  }
  teamResult(A) {
    this.player.out = A
    for (const S of this.rivals) S.out = !A
    this.finish()
  }
  finish() {
    ;((this.phase = "verdict"), (this.elapsed = 0), (this.player.moving = !1))
    for (const A of this.rivals)
      if (((A.moving = !1), A.out)) {
        const S = this.enemies[A.index],
          q = S.boss ? S.max * BOSS_FRACTION : S.health
        this.penalties.push({
          index: A.index,
          amount: q,
          boss: !!S.boss,
        })
      }
  }
  get showingResult() {
    return this.phase === "verdict"
  }
  get secondsLeft() {
    if (this.phase === "rules") return RULE_SECONDS - this.elapsed
    if (this.showingResult) return Pl - this.elapsed
    switch (this.kind) {
      case "flag":
        return FLAG_SECONDS - this.held
      case "rings":
        return fl - this.elapsed
      case "dice":
        return AU - this.elapsed
      case "statues":
        return Xl - this.elapsed
      case "hands":
        return zl - this.elapsed
    }
  }
  tick(A, S) {
    if (((this.elapsed += A), this.phase === "rules"))
      return this.elapsed + 1e-9 >= RULE_SECONDS
        ? ((this.phase = "play"),
          (this.elapsed = 0),
          this.commitHand(),
          this.kind === "statues"
            ? this.prepareWalk()
            : this.kind === "dice" && (this.face = 1 + Math.floor(this.random() * 6)),
          "start")
        : void 0
    if (this.phase === "verdict") return this.elapsed + 1e-9 >= Pl ? "end" : void 0
    if (this.kind !== "dice" && this.kind !== "hands") {
      const q = Number(S.has("KeyD")) - Number(S.has("KeyA")),
        V = Number(S.has("KeyS")) - Number(S.has("KeyW"))
      this.player.move(q, V, 5.4 * A)
    }
    switch (this.kind) {
      case "flag":
        this.flagGame(A)
        break
      case "rings":
        this.claimRings(A)
        break
      case "dice":
        this.elapsed + 1e-9 >= AU && this.teamResult(dI(this.face))
        break
      case "statues":
        this.statues(A)
        break
      case "hands":
        this.hands(A)
        break
    }
    if (this.showingResult) return "verdict"
  }
}
class Shrine {
  match
  cooldown = 0
  pool = []
  canStart(A) {
    return !this.match && this.cooldown === 0 && A.some(bI)
  }
  start(A, S) {
    if (!this.canStart(A)) return !1
    this.pool.length || (this.pool = [...CONTESTS])
    const q = Math.floor(S() * this.pool.length),
      [V] = this.pool.splice(q, 1)
    return ((this.match = new Contest(V, A, S)), !0)
  }
  elapse(A) {
    this.cooldown = this.cooldown <= A + 1e-9 ? 0 : this.cooldown - A
  }
  tick(A, S) {
    const q = this.match?.tick(A, S)
    return (q === "end" && ((this.match = void 0), (this.cooldown = SHRINE_COOLDOWN)), q)
  }
}
const Sp = 1 / 60,
  ANTICIPATION = 2 * Sp,
  COMMIT_AT = ANTICIPATION + 3 * Sp,
  SHIFT_LENGTH = COMMIT_AT + 2 * Sp,
  FADE = SHIFT_LENGTH + 0.16,
  RECOIL = 0.155,
  eB = {
    shot: {
      frames: 1,
      force: 0.42,
    },
    blade: {
      frames: 2,
      force: 0.84,
    },
    kill: {
      frames: 2,
      force: 0.76,
    },
    wound: {
      frames: 1,
      force: 0.58,
    },
    fan: {
      frames: 2,
      force: 0.85,
    },
    white: {
      frames: 3,
      force: 1.15,
    },
    lightning: {
      frames: 2,
      force: 0.91,
    },
    struck: {
      frames: 4,
      force: 1.32,
    },
    parry: {
      frames: 4,
      force: 1.48,
    },
  }
class ImpactClock {
  now = 0
  shift
  impact
  reactions = new WeakMap()
  resumeAt = 0
  buffered
  get stopped() {
    return this.now + 1e-10 < this.resumeAt
  }
  get switching() {
    return !!this.shift && this.shiftAge + 1e-10 < SHIFT_LENGTH
  }
  get shiftAge() {
    return this.shift ? this.now - this.shift.at : 1 / 0
  }
  get gestureAge() {
    const A = this.shiftAge
    return A < ANTICIPATION
      ? 0
      : A < COMMIT_AT
        ? A - ANTICIPATION
        : COMMIT_AT - ANTICIPATION + Math.max(0, A - SHIFT_LENGTH)
  }
  deferShift(A, S) {
    return this.stopped ? ((!this.switching || this.shift?.destination !== A) && this.buffer(S), !0) : !1
  }
  beginShift(A, S) {
    ;((this.shift = {
      at: this.now,
      destination: A,
      commit: S,
    }),
      (this.resumeAt = this.now + SHIFT_LENGTH))
  }
  strike(A, S) {
    const { frames: q, force: V } = eB[A]
    ;((this.resumeAt = Math.max(this.resumeAt, this.now + q * Sp)),
      S &&
        this.reactions.set(S, {
          at: this.now,
          force: V,
        }),
      (!this.impact || this.impact.at !== this.now || V >= this.impact.force) &&
        (this.impact = {
          kind: A,
          at: this.now,
          force: V,
        }))
  }
  lightning(A) {
    A.victim === "player"
      ? this.strike(A.reflected ? "parry" : "struck")
      : this.strike(A.reflected ? "parry" : "lightning", A.victim)
  }
  recoil(A) {
    const S = this.reactions.get(A)
    if (S && this.now - S.at < RECOIL) return S
  }
  buffer(A) {
    this.buffered = A
  }
  clearInput() {
    this.buffered = void 0
  }
  advance(A, S) {
    const q = this.now + A
    for (; this.now + 1e-10 < q; ) {
      if (this.stopped) {
        const k = this.shift
        if (k?.commit && q + 1e-10 >= k.at + COMMIT_AT) {
          this.now = k.at + COMMIT_AT
          const p = k.commit
          ;((k.commit = void 0), p())
          continue
        }
        if (((this.now = Math.min(q, this.resumeAt)), !this.stopped && this.buffered)) {
          const p = this.buffered
          ;((this.buffered = void 0), p())
        }
        continue
      }
      const V = Math.min(q - this.now, 1 / 120)
      ;((this.now += V), S(V))
    }
    ;(this.shiftAge >= FADE && (this.shift = void 0),
      this.impact && this.now - this.impact.at >= RECOIL && (this.impact = void 0))
  }
}
const RB = 4,
  FLARE = 0.58,
  HEAT_GRACE = 4,
  HEAT_LOSS = 5,
  PURPLE = 30,
  WHITE = 70,
  PI = {
    level: 1,
    stage: "紫炎",
    name: "焰扇",
    heatCost: 20,
    radius: 9,
    damage: 3,
    angle: Math.PI / 2,
  },
  XI = {
    level: 2,
    stage: "白炎",
    name: "焚天",
    heatCost: 40,
    radius: 5,
    damage: 8,
    angle: Math.PI * 2,
  },
  hB = 18,
  ZB = Math.cos(Math.PI / 6),
  zI = 0.5
function ignite(t) {
  ;(t.burn || (t.burnTick = zI), (t.burn = 2))
}
function burn(t, A, S) {
  return !t.burn || ((t.burn = t.burn <= A + 1e-9 ? 0 : t.burn - A), (t.burnTick -= A), t.burnTick > 1e-9)
    ? 0
    : ((t.burnTick += zI), S === "player" ? 2 : 0.2)
}
function LB({ eye: t, yaw: A, pitch: S, enemies: q }, V) {
  const k = V.clone().multiplyScalar(Math.cos(S))
  k.y = Math.sin(S)
  const p = new Vector3()
  let U = -1,
    I = 1 / 0,
    K
  for (const a of q) {
    if (a.health <= 0) continue
    p.subVectors(a.p, t)
    const J = p.length()
    if (!J || J > hB) continue
    const g = p.dot(k) / J
    if (g < ZB) continue
    ;(Math.abs(g - U) < 1e-9 ? J < I : g > U) && ((K = a.p), (U = g), (I = J))
  }
  return K
}
class Eruption {
  center
  yaw
  skill
  locked
  age = 0
  constructor(A, S) {
    if (((this.skill = A), (this.yaw = S.yaw), A === PI)) {
      ;((this.center = S.eye.clone()), (this.locked = !1))
      return
    }
    const q = new Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)),
      V = LB(S, q)
    ;((this.locked = !!V), (this.center = V ? V.clone() : S.eye.clone().addScaledVector(q, 8)))
  }
  contains(A) {
    const S = A.x - this.center.x,
      q = A.z - this.center.z,
      V = Math.hypot(S, q)
    return V > this.skill.radius + 1e-9
      ? !1
      : this.skill === XI
        ? !0
        : -S * Math.sin(this.yaw) - q * Math.cos(this.yaw) >= V * Math.cos(this.skill.angle / 2) - 1e-9
  }
}
// Count completed intervals, including when a step straddles the grace period.
function heatTicks(seconds) {
  return Math.floor(Math.max(0, seconds - HEAT_GRACE) * HEAT_LOSS + 1e-9)
}
class Flames {
  idleSeconds = 0
  heat = 0
  cooldown = 0
  wave
  exposure = 0
  get skill() {
    if (this.heat >= WHITE) return XI
    if (this.heat >= PURPLE) return PI
  }
  get level() {
    return this.skill?.level ?? 0
  }
  get visualLevel() {
    return this.wave?.skill.level ?? this.level
  }
  get visualHeat() {
    return this.wave ? this.wave.initialHeat : this.heat
  }
  get decaying() {
    return this.heat > 0 && this.idleSeconds + 1e-9 >= HEAT_GRACE
  }
  get stage() {
    return this.skill?.stage ?? "普通"
  }
  get damageScale() {
    return this.skill ? 1.5 : 1
  }
  gain(damage) {
    if (damage <= 0) return
    this.idleSeconds = 0
    this.heat = Math.min(100, this.heat + Math.round(damage * 10))
  }
  hitEnemy(damage, fire, skill = false) {
    if (damage <= 0) return
    if (fire && !skill) this.gain(damage)
    else this.idleSeconds = 0
  }
  decayHeat(dt) {
    if (!this.heat) return
    const before = this.idleSeconds
    this.idleSeconds += dt
    if (this.decaying) {
      this.heat = Math.max(0, this.heat - (heatTicks(this.idleSeconds) - heatTicks(before)))
    }
  }
  preview(A) {
    if (this.skill && !this.cooldown) return new Eruption(this.skill, A)
  }
  cast(A) {
    const S = this.preview(A)
    if (!S) return
    S.initialHeat = this.heat
    this.heat -= S.skill.heatCost
    this.cooldown = RB
    this.wave = S
    return S
  }
  advance(A, S, q) {
    this.decayHeat(A)
    return (
      (this.cooldown = this.cooldown <= A + 1e-9 ? 0 : this.cooldown - A),
      this.wave && ((this.wave.age += A), (!S || this.wave.age + 1e-9 >= FLARE) && (this.wave = void 0)),
      !S || ((this.exposure += A), this.exposure + 1e-9 < 1) ? 0 : ((this.exposure -= 1), q * 0.01)
    )
  }
}
const CHARGE = 4,
  uB = 0.35,
  HASTE = 1.5,
  RAPID = 2,
  bB = 1.25,
  dB = 0.1
class Storm {
  target
  at = new Vector3()
  eta = 0
  flash = 0
  wait = 0
  guarded = !1
  reflected = !1
  reflectedBy
  get canParry() {
    return this.canParryFor("player")
  }
  canParryFor(target) {
    return !!target && this.target === target && this.eta <= uB + 1e-9 && !this.guarded
  }
  parry(target = "player") {
    if (!this.canParryFor(target)) return false
    this.guarded = true
    return true
  }
  reset() {
    ;((this.target = void 0),
      (this.eta = 0),
      (this.flash = 0),
      (this.wait = 0),
      (this.guarded = !1),
      (this.reflected = !1),
      (this.reflectedBy = undefined))
  }
  chooseTarget(living, random) {
    const index = Math.floor(random() * (living.length + 1))
    return index === 0 ? "player" : living[index - 1]
  }
  advance(A, S, q, V) {
    const k = S.eye
    if (((this.flash = Math.max(0, this.flash - A)), this.wait > 0)) {
      this.wait = Math.max(0, this.wait - A)
      return
    }
    if (!this.target || (this.target !== "player" && !this.target.health)) {
      const K = q.filter((J) => J.health > 0)
      if (!K.length) {
        this.reset()
        return
      }
      this.target = this.chooseTarget(K, V)
      this.eta = bB
      this.guarded = false
    }
    if (
      (this.at.copy(this.target === "player" ? k : this.target.p),
      (this.eta = Math.max(0, this.eta - A)),
      this.eta > 1e-9)
    )
      return
    let p = this.target
    this.reflectedBy = this.guarded ? p : undefined
    this.reflected = this.guarded
    if (this.reflected && p !== "player") p = "player"
    else if (this.reflected) {
      let K = 1 / 0
      for (const a of q) {
        const J = a.p.distanceToSquared(k)
        a.health && J < K && ((p = a), (K = J))
      }
    }
    let I = (p === "player" ? S.max : p.max) * dB
    return (
      this.reflected && (I = p === "player" && this.reflectedBy === "player" ? 0 : I * 2),
      this.at.copy(p === "player" ? k : p.p),
      (this.target = void 0),
      (this.guarded = !1),
      (this.eta = 0),
      (this.wait = 1.45 + V() * 0.85),
      (this.flash = 0.45),
      {
        victim: p,
        damage: I,
        chargesPlayer: this.reflected || p === "player",
        reflected: this.reflected,
        reflectedBy: this.reflectedBy,
      }
    )
  }
}
export const contestNames = {
  flag: "夺旗",
  rings: "抢位置",
  dice: "投骰子",
  statues: "一二三木头人",
  hands: "猜拳",
}

export function contestStatus(match) {
  if (match.phase !== "play") {
    return ""
  }
  if (match.player.out) {
    return "已出局"
  }
  switch (match.kind) {
    case "flag":
      if (match.holder === match.player) {
        return match.threatened ? "敌人正在夺旗" : "你持有旗帜"
      }
      if (match.canGrab) {
        return "可夺旗"
      }
      return match.holder ? "敌人持旗" : ""
    case "rings":
      return match.rings.some((ring) => match.occupant(ring) === match.player) ? "已占圈" : ""
    case "statues":
      if (match.watching) {
        return "神明正在注视"
      }
      return match.turning > 0 ? "神明即将回头" : "神明背身"
    case "dice":
      return "投掷中"
    case "hands":
      return match.hand ? "平局" : ""
  }
}

function stormHint(storm) {
  if (storm.reflected && storm.flash > 0) {
    return storm.reflectedBy === "player" ? "弹反成功" : "影子弹反　·　雷击折返"
  }
  if (storm.target !== "player") {
    return ""
  }
  if (storm.guarded) {
    return "已架势"
  }
  if (storm.inCircle === false) {
    return "已离开雷圈"
  }
  return storm.canParry ? "可弹反" : "雷霆锁定　" + storm.eta.toFixed(1) + " 秒"
}
const ENEMY_TIME = 1 / 5,
  PLAYER_TIME = 1 / 3,
  BULLET_TIME = 0.005,
  SCENERY_TIME = 0.05,
  RELEASE_SPEED = 1.3,
  HOLD_STEPS = 3,
  fB = 0.31
function playerDelta(t, A) {
  return A ? t * (PLAYER_TIME / ENEMY_TIME) : t
}
function releaseRounds(t) {
  for (const A of t) A.holdSteps = HOLD_STEPS
  return t.length
}
function travelDelta(t, A) {
  return t.holdSteps === void 0 ? A : t.holdSteps > 0 ? (t.holdSteps--, 0) : A * RELEASE_SPEED
}
const UV = new Vector3(),
  qI = new Vector3()
function intersection(t, A) {
  const S = UV.lengthSq() - A * A
  if (S <= 0) return 0
  const q = UV.dot(t)
  if (q <= 0) return 1 / 0
  const V = q * q - t.lengthSq() * S
  return V < 0 ? 1 / 0 : S / (q + Math.sqrt(V))
}
class Flight {
  round
  delta
  held
  until = 1
  target
  constructor(A, S) {
    ;((this.round = A), (this.held = S === 0), (this.delta = A.velocity.clone().multiplyScalar(S)))
  }
  test(A, S, q, V = 0) {
    ;(UV.subVectors(S, this.round.p), (UV.y -= Math.min(V, Math.max(-V, UV.y))))
    const k = intersection(this.delta, q)
    k < this.until && ((this.until = k), (this.target = A))
  }
  move() {
    this.round.p.addScaledVector(this.delta, this.until)
  }
}
function intercept(t, A) {
  const S = t.filter((V) => V.round.hostile)
  if (!S.length || S.length === t.length) return
  const q = []
  for (const V of t)
    if (!V.round.hostile)
      for (const k of S) {
        if (V.held && k.held) continue
        ;(UV.subVectors(k.round.p, V.round.p), qI.subVectors(V.delta, k.delta))
        const p = intersection(qI, fB)
        p < V.until &&
          p < k.until &&
          q.push({
            at: p,
            shot: V,
            enemy: k.round,
          })
      }
  q.sort((V, k) => V.at - k.at)
  for (const { at: V, shot: k, enemy: p } of q)
    k.round.spent ||
      p.spent ||
      ((k.round.spent = !0), (p.spent = !0), k.round.p.addScaledVector(k.delta, V), A(k.round, p))
}
export {
  ENEMY_TIME,
  BULLET_TIME,
  SCENERY_TIME,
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
  FLAG_SECONDS,
  BOSS_FRACTION,
  hands,
  RELEASE_SPEED,
  WHITE,
  PURPLE,
  stormHint,
  RECOIL,
  ANTICIPATION,
  COMMIT_AT,
  SHIFT_LENGTH,
  FADE,
  dI,
  Tk,
  AU,
  FLARE,
  HEAT_LOSS,
}
