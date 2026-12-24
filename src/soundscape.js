import { Mixer, warmBank } from "./mixer.js"
import { actors } from "./voices.js"
import { spot } from "./lands.js"
import { surface } from "./contact.js"
import { RELOAD } from "./trial.js"

function ambiencePoint(game, distance, offset, height) {
  if (!game.sections) {
    return spot(game.chapter, distance, offset, height)
  }
  const point = game.eye.clone()
  if (game.chapter === 4) {
    point.x = distance
    point.z += offset
  } else {
    point.z -= distance - game.d
    point.x += offset
  }
  point.y = game.ground(point) + height
  return point
}

const clamp = (v) => Math.max(-1, Math.min(1, v))
const floorSound = { stone: "step", metal: "steel", water: "wetstep", wood: "plank", snow: "snow" }
const materials = {
  metal: ["steel", "anvil"],
  stone: ["stone", "fall"],
  wood: ["wood", "creak"],
  glass: ["glass", "glass"],
  ceramic: ["pot", "pot"],
  shell: ["shell", "pot"],
  water: ["splash", "splash"],
  wet: ["wet", "flesh"],
  leaf: ["leaf", "wood"],
  paper: ["paper", "page"],
  silk: ["silk", "flag"],
  snow: ["snow", "ice"],
  mirror: ["glass", "mirror"],
  ink: ["wet", "splash"],
  coal: ["ember", "ash"],
}
const spaces = [
  ["waves", "depth", "drop", "whale", "servo", "bubbles"],
  ["wind", "vent", "pipe", "thunder", "hiss", "chain"],
  ["trees", "brook", "page", "frog", "leaf", "buzz"],
  ["wind", "coals", "creak", "bell", "ash", "ember"],
  ["reverseSea", "depth", "recede", "reverse", "drop", "bubbles"],
]

// The mixer owns the audio clock. This adapter reads simulation events only.
// It neither advances a clock in the game nor consumes its random sequence.
export class Soundscape {
  constructor(prefs) {
    this.prefs = prefs
    this.lastMenu = -1
    if (typeof window !== "undefined") warmBank()
  }
  unlock() {
    if (!this.mix) {
      try {
        const Context = window.AudioContext || window.webkitAudioContext
        this.mix = new Mixer(new Context({ latencyHint: "interactive" }), this.prefs)
        this.mix.ready.catch((err) => console.warn("Audio decode", err))
      } catch (err) {
        console.warn("Audio unavailable", err)
        return
      }
    }
    this.mute(false)
  }
  levels() {
    this.mix?.levels()
  }
  mute(yes) {
    const ctx = this.mix?.ctx
    if (ctx && ctx.state !== "closed") (yes ? ctx.suspend() : ctx.resume()).catch(() => {})
  }
  menu(cue) {
    const m = this.mix
    if (!m || !["change", "accept", "back"].includes(cue) || m.now - this.lastMenu < 0.105) return
    this.lastMenu = m.now
    m.play("button", cue === "change" ? 0.076 : 0.145, {
      bus: "ui",
      rate: cue === "back" ? 0.69 : 0.89,
      priority: 3,
      hz: 8900,
    })
  }
  pause() {
    this.mix?.music.pause()
    this.mix?.clear(0.066)
    this.paused = true
  }
  start(g) {
    const m = this.mix
    m.clear(0.07)
    m.scene(g)
    this.game = g
    this.memory = new WeakMap()
    this.seen = new WeakSet()
    this.crossings = new WeakMap()
    this.avatar = {}
    this.eventAt = {}
    this.weatherAt = m.now + 1.65
    this.weatherIndex = 0
    this.foot = g.gait + 0.43
    this.zone = null
    this.match = null
    this.stage = -1
    this.lastWorld = g.active
    this.target = null
    this.guarded = this.parryWindow = this.guard = false
    this.paused = false
  }
  once(id, sec) {
    const t = this.mix.now
    if (this.eventAt[id] > t) return false
    this.eventAt[id] = t + sec
    return true
  }
  shot(point) {
    const m = this.mix,
      g = this.game
    const hostile = !!point,
      rate = (g.slow ? 0.68 : 1) * (hostile ? 0.89 : 1)
    const a = { bus: hostile ? "enemy" : "player", point, rate, priority: 8, pan: 0.095, rolloff: 0.072 }
    m.play("shot", hostile ? 0.63 : 0.66, a)
    m.play("body", 0.39, { ...a, rate: rate * 0.8, priority: 6 })
    m.play("action", 0.3, { ...a, delay: 0.03 / rate, pan: 0.31, priority: 5 })
    const mat = surface(g, point || g.eye)
    m.play(mat === "water" ? "drop" : "case", mat === "snow" ? 0.076 : 0.206, {
      ...a,
      delay: 0.32 / rate,
      pan: 0.56,
      endPan: 0.72,
      priority: 2,
      hz: mat === "snow" ? 2200 : 15400,
      rate: (mat === "wood" ? 0.77 : 1) * rate,
    })
    if (hostile) m.play("reverse", 0.129, { ...a, rate: 1.5, delay: 0.024, priority: 3 })
    if (g.fire) m.play("ember", 0.16, { ...a, delay: 0.022, priority: 3 })
  }
  reload(who, old) {
    const point = who === this.game ? undefined : who.p
    const a = { point, bus: point ? "enemy" : "player", pan: 0.15, rate: point ? 0.87 : 1, priority: 5 }
    const before = old.reload || 0
    const left = who.reload || 0
    // Read magazine displacement on the same clock as the hand, including time dilation.
    if (left > before) this.mix.play("eject", 0.37, a)
    if (before && who.weapon === "pistol") {
      if (before > RELOAD * 0.57 && left <= RELOAD * 0.57) this.mix.play("fabric", 0.18, { ...a, pan: -0.31 })
      if (before > RELOAD * 0.19 && left <= RELOAD * 0.19) this.mix.play("insert", 0.41, a)
      if (!left) this.mix.play("bolt", 0.37, a)
    }
    old.reload = left
  }
  draw(weapon, point) {
    const a = { point, priority: 5, bus: point ? "enemy" : "player", rate: point ? 0.89 : 1 }
    this.mix.play("fabric", 0.16, a)
    if (weapon === "blade") this.mix.play("draw", 0.35, { ...a, pan: -0.44, endPan: 0.36 })
    else {
      this.mix.play("sheath", 0.31, { ...a, rate: 1.75, pan: 0.36, endPan: -0.42 })
      this.mix.play("action", 0.27, { ...a, delay: 0.105, pan: 0.27 })
    }
  }
  swing(edge, point) {
    const dash = edge.dash,
      n = dash ? 0 : edge.combo
    const speed = ([0.69, 1.15, 1.39, 0.83][n] || 1) * (this.game.slow ? 0.64 : 1)
    const side = edge.side * 0.66
    const a = { point, bus: point ? "enemy" : "player", priority: 6, rate: speed, pan: side, endPan: -side }
    this.mix.play(n === 2 ? "whip" : "swing", 0.49, a)
    this.mix.play(n === 3 ? "wing" : dash ? "gust" : "fabric", 0.21, { ...a, rate: speed * 1.28 })
    if (dash || n === 3) this.mix.play("bass", 0.27, { ...a, delay: 0.055 })
  }
  parry(point, kind) {
    const m = this.mix
    const a = { point, priority: 9, rolloff: 0.045 }
    m.play("clash", 0.57, a)
    m.play("anvil", 0.44, { ...a, rate: kind === "clash" ? 0.91 : 1.16, delay: 0.005 })
    m.play("bass", 0.51, { ...a, rate: 0.71, delay: 0.009 })
    m.play("ring", 0.245, { ...a, rate: 0.76, delay: 0.026 })
    m.hush(0.17)
  }
  collision(g, f) {
    const m = this.mix,
      { p, kind } = f
    if (kind === "step" || kind === "dash" || kind === "thunder") return
    const a = { point: p, priority: 4, rate: g.slow ? 0.62 : 1 }
    switch (kind) {
      case "parry":
      case "reflect":
      case "clash":
        if (this.once("perfect", 0.045)) this.parry(p, kind)
        return
      case "block":
        m.play("steel", 0.49, { ...a, priority: 7, rate: 0.77 })
        m.play("bass", 0.26, a)
        return
      case "intercept":
        m.play("burst", 0.34, { ...a, priority: 7, rate: 1.6 })
        m.play("ric", 0.36, { ...a, priority: 6 })
        return
      case "blast":
        m.play("blast", 0.6, { ...a, priority: 7, rolloff: 0.044, rate: 0.78 })
        m.play("bass", 0.51, { ...a, rate: 0.65 })
        m.play("fall", 0.27, { ...a, delay: 0.09 })
        return
      case "switch":
        m.play("servo", 0.31, { ...a, delay: 0.047 })
        m.play("chain", 0.185, a)
        return
      case "vent":
        if (this.once("vent", 0.12)) m.play("hiss", 0.24, a)
        return
      case "wake":
        m.play("splash", 0.24, a)
        return
      case "ash":
        m.play("ash", 0.28, a)
        return
      case "land":
      case "lift": {
        const landing = kind === "land"
        m.play(floorSound[f.material] || "step", landing ? 0.37 : 0.16, { ...a, rate: landing ? 0.77 : 1.16 })
        if (landing) m.play("bass", Math.min(0.55, 0.29 * f.strength), a)
        else m.play("fall", 0.097, { ...a, rate: 0.69, priority: 2 })
        return
      }
    }
    const broken = kind === "break" || kind === "kill"
    let mat = f.material
    if (kind === "scuff" || kind === "break") {
      if (g.chapter === 3 && mat === "stone") mat = "ceramic"
      if (g.chapter === 4 && mat === "stone" && p.y > g.ground(p) + 0.18) mat = "mirror"
    }
    if (f.target && g.chapter === 4 && f.target.role === "rocket") mat = "glass"
    const pair = materials[mat] || materials.stone
    m.play(pair[broken ? 1 : 0], broken ? 0.42 : 0.33, { ...a, span: broken ? 1.75 : 0.43 })
    if (f.blade) m.play("whip", 0.21, { ...a, rate: 1.62 })
    else if (kind === "scuff" && ["metal", "stone", "mirror"].includes(mat) && this.once("ric", 0.17))
      m.play("ric", 0.213, { ...a, delay: 0.022 })
    if (kind === "weak" || kind === "dashCut") m.play("bass", 0.36, { ...a, priority: 6 })
    if (kind === "guard") m.play("anvil", 0.316, a)
    if (f.target && g.fire) m.play("ember", 0.23, a)
  }
  projectiles(g) {
    for (const b of g.bullets) {
      if (!b.hostile && !g.slow) continue
      let path = this.crossings.get(b)
      if (!path) {
        path = { last: Infinity }
        this.crossings.set(b, path)
      }
      const r = b.p.distanceTo(g.eye)
      if (g.slow) {
        if (!path.hung && r < 9 && this.once("hung", 0.32)) {
          path.hung = true
          this.mix.play("chain", 0.119, { point: b.p, rate: 0.29, hz: 4800, priority: 3, span: 0.38 })
        }
      } else if (!path.passed && r < 3.25 && r >= path.last) {
        path.passed = true
        if (this.once("fly", 0.065)) {
          const pan = clamp(
            ((b.p.x - g.eye.x) * Math.cos(g.yaw) - (b.p.z - g.eye.z) * Math.sin(g.yaw)) * 0.72,
          )
          const a = { bus: "enemy", priority: 6, pan: pan * 0.38, endPan: pan }
          this.mix.play("fly", 0.33, a)
          this.mix.play("whip", 0.23, { ...a, rate: 1.41 })
        }
      }
      path.last = r
    }
  }
  environment(g) {
    const m = this.mix,
      c = g.chapter,
      set = spaces[c],
      slow = g.slow
    const zone = Math.floor((g.d + 4) / 16)
    if (zone !== this.zone) {
      this.zone = zone
      this.anchor = ambiencePoint(g, zone * 16 + 7, zone % 2 ? -5 : 5, c === 1 ? 3 : 0.85)
      // A fixed emitter on either bank of the route, updated only at section changes.
      const side = m.loops.get("side")
      if (side) side.point = this.anchor
    }
    const rate = slow ? 0.29 : 1
    const quiet = c === 4 && Math.cos(g.d * 0.38 + g.sceneryTime * 0.38) > 0.68
    const main = [0.122, 0.103, 0.108, 0.078, 0.063][c],
      alt = [0.112, 0.097, 0.117, 0.083, 0.048][c]
    m.bed("main", set[0], quiet ? 0.005 : main, {
      rate: rate * (c === 3 ? 0.91 : 0.98),
      pan: -0.19,
      fade: 0.73,
    })
    m.bed("side", set[1], quiet ? 0.005 : alt, { rate, point: this.anchor, rolloff: 0.05, fade: 0.63 })
    if (!slow && !quiet && m.now >= this.weatherAt && m.samples.has(set[2])) {
      const slot = this.weatherIndex++ % 4
      const point = ambiencePoint(
        g,
        Math.max(0, g.d + Math.random() * 14 - 3),
        slot % 2 ? -6 : 4.5,
        0.7 + Math.random() * 4,
      )
      const key = set[2 + slot]
      m.play(key, key === "bell" ? 0.083 : key === "thunder" ? 0.22 : 0.131, {
        bus: "ambience",
        point,
        priority: 1,
        rate: slot === 1 ? 0.71 : 0.94,
        hz: slot === 1 ? 3900 : 11500,
      })
      this.weatherAt = m.now + (c === 4 ? 6 : 2.8) + Math.random() * 3.3
    }
    if (!g.lift && g.gait >= this.foot) {
      const n = this.foot
      this.foot = g.gait + 3.21
      this.left = !this.left
      if (g.classic || Math.abs(g.eye.y - g.ground(g.eye) - g.height) < 0.16) {
        const mat = surface(g, g.eye)
        const pan = this.left ? -0.24 : 0.24
        m.play(floorSound[mat], mat === "metal" ? 0.142 : 0.239, {
          pan,
          priority: 3,
          rate: (mat === "metal" ? 0.57 : 1) * (slow ? 0.63 : 1),
        })
        if (mat === "metal") m.play("step", 0.157, { pan, priority: 3 })
        if (n > 1) m.play("fabric", 0.073, { pan: -pan, priority: 1 })
      }
    }
  }
  snap(g, accent) {
    const m = this.mix,
      rival = g.worldOwner === "rival" && g.active !== this.lastWorld
    const point = rival ? g.boss?.p || ambiencePoint(g, g.d + 3, 1, 1.5) : undefined
    const a = {
      bus: rival ? "enemy" : "player",
      priority: 10,
      point,
      pan: rival ? 0.45 : -0.18,
      rate: rival ? 0.91 : 1,
      scatter: 0.016,
      rolloff: 0.043,
    }
    // These start together on the committed world event, never on key-down.
    m.hush(0.255)
    m.play("snap", 0.96, a)
    m.play("knuckle", 0.64, { ...a, rate: rival ? 0.87 : 1.07 })
    m.play("bass", 0.147, { ...a, rate: 0.91, delay: 0.016 })
    if (rival) m.play("reverse", 0.192, { ...a, rate: 1.35 })
    const tail = ["", "recede", "current", "gust", "ignite", "bell"][accent]
    m.play(tail, accent === 5 ? 0.293 : 0.244, {
      ...a,
      priority: 7,
      delay: 0.034,
      rate: accent === 5 ? 0.79 : 0.94,
      pan: 0.21,
    })
    if (g.slow) {
      for (const v of m.voices) if (v.bus === "enemy" && v.priority < 9) m.stop(v, 0.16)
      m.play("reverse", 0.14, { rate: 0.57, pan: 0.56 })
    } else if (this.lastWorld === 1) {
      m.play("bass", 0.42, { rate: 0.59, priority: 8, delay: 0.055 })
      m.play("gust", 0.32, { rate: 1.43, priority: 7, delay: 0.049 })
      if (g.released) m.play("burst", 0.34, { rate: 0.84, priority: 7, delay: 0.066 })
      for (const b of g.bullets.slice(0, 3)) m.play("fly", 0.25, { point: b.p, priority: 6, delay: 0.058 })
    }
  }
  power(g) {
    const m = this.mix,
      s = g.storm,
      stage = g.fire ? g.flames.visualLevel : -1
    const speed = Math.abs(g.player.v.y)
    const air = g.lift || g.brake > 0 || speed > 4
    m.bed("rush", air ? "air" : null, Math.min(0.294, 0.092 + speed * 0.013), {
      bus: "player",
      rate: g.brake > 0 ? 0.56 : 0.78 + Math.min(speed, 14) * 0.041,
      fade: 0.17,
    })
    if (air && this.once("cloth", 1.36)) m.play("fabric", 0.164, { rate: 0.71, pan: 0.43 })
    m.bed("flames", g.fire ? "flame" : null, [0.095, 0.169, 0.12][stage], {
      bus: "player",
      rate: [1, 0.79, 0.6][stage],
      pan: -0.29,
    })
    m.bed("flameAir", stage === 1 ? "air" : stage === 2 ? "trees" : null, stage === 2 ? 0.16 : 0.134, {
      bus: "player",
      rate: stage === 2 ? 0.57 : 1.13,
      pan: 0.31,
    })
    m.bed("tempest", g.thunder ? "wind" : null, 0.127, { bus: "player", rate: 1.17, pan: 0.38 })
    if (stage !== this.stage && stage >= 0) {
      if (stage > 0) m.play(stage === 2 ? "page" : "burn", 0.258, { rate: stage === 2 ? 0.62 : 1.35 })
      if (stage === 2) m.play("silk", 0.253, { rate: 0.69, pan: 0.45, endPan: -0.36 })
      if (stage < this.stage) m.play("ember", 0.197, { rate: 0.72 })
    }
    this.stage = stage
    if (g.fire && this.once("embers", 0.93 + Math.random() * 1.6))
      m.play("ember", 0.135, { pan: Math.random() - 0.5 })
    for (const actor of [g, g.boss]) {
      const wave = actor?.flames?.wave
      if (!wave || this.seen.has(wave)) continue
      this.seen.add(wave)
      const white = wave.skill.level === 2
      const a = {
        priority: 8,
        point: actor === g ? undefined : actor.p,
        bus: actor === g ? "player" : "enemy",
      }
      m.hush(0.34)
      if (white) {
        m.play("page", 0.28, { ...a, rate: 0.77 })
        m.play("bass", 0.55, { ...a, rate: 0.63, delay: 0.027 })
        m.play("blast", 0.46, { ...a, point: wave.center, delay: 0.073, rate: 0.73, rolloff: 0.043 })
        m.play("burn", 0.52, { ...a, delay: 0.064, rate: 0.82 })
        m.play("silk", 0.26, { ...a, delay: 0.28, pan: 0.55, endPan: -0.29, rate: 0.67 })
      } else {
        m.play("wing", 0.34, { ...a, pan: -0.6, endPan: 0.51, rate: 1.34 })
        m.play("ignite", 0.52, { ...a, delay: 0.028, pan: -0.38, endPan: 0.46, rate: 1.24 })
        m.play("burst", 0.29, { ...a, delay: 0.045 })
      }
    }
    if (g.thunder && s.target && s.target !== this.target) {
      m.play("current", 0.37, { point: s.target.p, priority: 7, rate: 0.85 })
    }
    if (s.canParry && !this.parryWindow) m.play("arc", 0.52, { priority: 9, pan: -0.19 })
    if (s.guarded && !this.guarded) m.play("steel", 0.37, { priority: 8, point: s.target?.p })
    this.parryWindow = s.canParry
    this.guarded = s.guarded
    this.target = s.target
    if (g.soundFX.includes("discharge")) {
      m.play("arc", 0.36, { priority: 7, rate: 1.26 })
      m.play("current", 0.27, { point: g.lightning.points[0], delay: 0.05 })
    }
    if (g.soundFX.includes("thunder")) {
      const point = s.flash ? s.at.clone() : g.lever
      m.play("arc", 0.46, { point, priority: 8 })
      m.play("thunder", 0.63, { point, priority: 8, rolloff: 0.033 })
      if (s.flash && s.reflected) {
        this.parry(s.reflectedBy?.p, "reflect")
        m.play("current", 0.32, { point, delay: 0.09 })
      }
    }
  }
  ritual(match) {
    const m = this.mix
    let old = this.memory.get(match)
    if (!old) {
      old = { next: 0, occupied: new Set() }
      this.memory.set(match, old)
    }
    m.bed("shrine", "trees", 0.069, { rate: 0.56, fade: 0.4 })
    if (old.phase !== match.phase) {
      if (match.phase === "play") {
        m.play("rod", 0.4, { rate: 0.75 })
        if (match.kind === "dice") {
          m.play("dice", 0.55, { pan: -0.39, endPan: 0.3 })
          m.play("dice", 0.34, { pan: 0.35, delay: 0.39, rate: 0.81 })
        }
        if (match.kind === "flag") m.play("flag", 0.26)
        if (match.kind === "rings") m.play("plank", 0.28)
        if (match.kind === "hands") m.play("fabric", 0.21)
      }
      if (match.showingResult && match.kind === "rings") m.play("chime", 0.23, { rate: 0.68 })
      if (match.showingResult) m.play(match.player.out ? "plank" : "rod", 0.36, { rate: 0.67, delay: 0.112 })
      old.phase = match.phase
    }
    if (match.kind === "hands" && match.hand && !old.hand) {
      m.play("clap", 0.45, { pan: -0.18 })
      m.play("glove", 0.29, { pan: 0.22, delay: 0.031 })
    }
    old.hand = match.hand
    if (match.phase !== "play") return
    if (match.player.moving && m.now >= old.next) {
      m.play("plank", 0.22, { pan: match.player.p.x / 8 })
      old.next = m.now + 0.304
    }
    if (match.holder !== old.holder) {
      m.play("flag", 0.46, { pan: match.flag.x / 7 })
      m.play("wood", 0.26)
      old.holder = match.holder
    }
    if (match.kind === "rings")
      for (const ring of match.rings) {
        const who = match.occupant(ring)
        if (who && !old.occupied.has(ring))
          m.play("rod", 0.34, { pan: ring.x / 8, rate: who === match.player ? 0.95 : 1.28 })
        if (who) old.occupied.add(ring)
        else old.occupied.delete(ring)
      }
    if (match.turning && !old.turning) m.play("creak", 0.34, { rate: 1.24 })
    if (match.watching && !old.watching) m.play("wood", 0.43)
    old.turning = match.turning
    old.watching = match.watching
  }
  frame(g) {
    const m = this.mix
    if (!m) return
    if (g !== this.game) this.start(g)
    if (this.paused) {
      this.paused = false
      m.nextSpace = 0
    }
    const match = g.shrine.match
    if (match && match !== this.match) {
      m.clear(0.018)
      m.resetRoom(g.chapter)
    }
    if (!match && this.match) m.bed("shrine", null, 0)
    this.match = match
    m.tick(g)
    const fx = g.soundFX
    if (g.sounds.includes("slow") || g.sounds.includes("fast")) {
      const rival = fx.includes("rivalSnap")
      const hand = {
        bus: rival ? "enemy" : "player",
        point: rival ? g.boss?.p : undefined,
        pan: -0.41,
      }
      m.play("glove", 0.087, { ...hand, rate: 1.14, span: 0.08 })
      m.play("fabric", 0.136, { ...hand, rate: 1.53, span: 0.152 })
    }
    for (const tag of fx) if (tag.startsWith("snap")) this.snap(g, +tag.slice(4))
    this.lastWorld = g.active
    if (match) return this.ritual(match)
    for (const cue of g.sounds) {
      if (cue === "fire") this.shot()
      if (cue === "wound" && this.once("hurt", 0.062)) {
        m.play("flesh", 0.49, { priority: 8 })
        m.play("bass", 0.43, { priority: 8, rate: 0.67 })
      }
    }
    if (fx.includes("heartbeat")) {
      m.play("bass", 0.54, { rate: 0.77, priority: 8 })
      m.play("bass", 0.27, { rate: 0.94, priority: 8, delay: 0.11 })
    }
    if (fx.includes("rivalReady")) {
      m.play("reverse", 0.36, { bus: "enemy", point: g.boss?.p, rate: 1.15, priority: 7 })
      m.play("chime", 0.3, { rate: 0.85, priority: 7 })
    }
    if (fx.includes("rivalBreak")) {
      m.play("ice", 0.52, { priority: 8 })
      m.play("chime", 0.46, { delay: 0.08, rate: 1.45, priority: 8 })
    }
    if (fx.includes("templeBell")) {
      m.play("chime", 0.39, { rate: 0.56, priority: 7 })
      m.play("bass", 0.33, { rate: 0.7 })
    }
    if (fx.includes("stagFire")) {
      m.play("ignite", 0.44, { priority: 7, rate: 0.83 })
      m.play("burst", 0.3, { delay: 0.09 })
    }
    if (fx.includes("bellBreak")) {
      m.play("ice", 0.43, { priority: 7 })
      m.play("chime", 0.48, { delay: 0.13, rate: 1.28 })
    }
    if (fx.includes("rayCharge")) {
      m.play("servo", 0.41, { rate: 0.65 })
      m.play("current", 0.43, { delay: 0.45, rate: 0.74 })
    }
    if (fx.includes("rayChord")) {
      m.play("arc", 0.48, { rate: 0.8 })
      m.play("current", 0.37, { point: g.boss?.p, delay: 0.04 })
    }
    if (fx.includes("rayBurst") || (g.boss?.ray && fx.includes("crash"))) {
      m.play("blast", 0.44, { rate: 0.79 })
      m.play("bass", 0.51, { rate: 0.65, priority: 7 })
    }
    if (fx.includes("rayPhase")) {
      m.play("servo", 0.48, { rate: 0.78 })
      m.play("wing", 0.36, { delay: 0.22 })
    }
    if (fx.includes("static") && !g.storm.target) m.play("fly", 0.32, { priority: 7, hz: 6500 })
    if (fx.includes("empty")) m.play("dry", 0.41, { priority: 6 })
    if (fx.includes("drawBlade") || fx.includes("drawPistol")) this.draw(g.weapon)
    if (fx.some((tag) => tag.startsWith("slash") || tag === "dash")) this.swing(g.blade)
    if (g.blade.guard && !this.guard) m.play("steel", 0.24, { rate: 0.79 })
    this.guard = g.blade.guard
    this.reload(g, this.avatar)
    this.environment(g)
    this.power(g)
    this.projectiles(g)
    for (const f of g.sparks)
      if (!this.seen.has(f)) {
        this.seen.add(f)
        this.collision(g, f)
      }
    actors(this, g)
  }
}
