// Per-anatomy recordings: stride, tell, attack, recovery, collapse, scale.
// A movement loop is deliberately avoided. Grounded steps follow distance,
// flight follows the wing/float cycle, and the attack serial is authoritative.
const cast = [
  {
    lancer: ["steel", "chain", "swing", "action", "anvil", 0.93],
    scribe: ["page", "paper", "whip", "silk", "paper", 1.15],
    shield: ["shell", "bubbles", "splash", "drop", "shell", 0.75],
    lens: ["bubbles", "frog", "wet", "recede", "splash", 1.21],
    hammer: ["splash", "whale", "rumble", "breath", "whale", 0.72],
  },
  {
    rifle: ["steel", "action", "burst", "hiss", "servo", 1.11],
    dog: ["servo", "growl", "chain", "bolt", "steel", 1.33],
    winch: ["chain", "creak", "fly", "servo", "chain", 0.86],
    shield: ["anvil", "servo", "rumble", "chain", "fall", 0.64],
  },
  {
    magnet: ["leaf", "creak", "wet", "buzz", "wood", 0.88],
    drone: ["buzz", "bubbles", "drop", "wing", "wet", 1.23],
    rocket: ["wood", "shell", "burst", "leaf", "fall", 1.34],
    lens: ["leaf", "frog", "fly", "silk", "leaf", 1.31],
    hammer: ["plank", "growl", "flesh", "breath", "rumble", 0.78],
  },
  {
    beast: ["snow", "breath", "growl", "bird", "ice", 1.19],
    hammer: ["stone", "roar", "rumble", "creak", "fall", 0.69],
    rocket: ["paper", "ember", "ignite", "page", "ash", 1.24],
    shield: ["silk", "page", "flag", "fabric", "wood", 0.88],
    lens: ["wetstep", "recede", "fly", "paper", "splash", 0.78],
  },
  {
    winch: ["chain", "recede", "fly", "drop", "silk", 0.71],
    shield: ["shell", "creak", "clap", "bubbles", "pot", 0.91],
    drone: ["bird", "reverse", "whip", "wing", "glass", 1.32],
    lens: ["drop", "whale", "splash", "recede", "bubbles", 1.29],
    rocket: ["glass", "bubbles", "recede", "wet", "glass", 0.76],
    dog: ["hoof", "breath", "wetstep", "chime", "ice", 1.21],
    hammer: ["rumble", "roar", "splash", "whale", "fall", 0.61],
    rifle: ["steel", "silk", "fly", "ring", "mirror", 1.28],
  },
]
const boss = {
  driver: [
    ["wing", "pipe", "arc", "servo", "blast", 0.72],
    ["wing", "servo", "current", "pipe", "fall", 0.53],
  ],
  general: [
    ["hoof", "breath", "wood", "stag", "rumble", 0.86],
    ["hoof", "stag", "ignite", "ash", "coals", 0.73],
  ],
  machine: [
    ["step", "action", "shot", "bolt", "reverse", 0.97],
    ["wetstep", "fabric", "swing", "steel", "mirror", 0.93],
    ["step", "reverse", "shot", "glove", "recede", 0.88],
  ],
}

export function identity(chapter, e) {
  return boss[e.role]?.[e.phase - 1] ?? cast[chapter]?.[e.role] ?? cast[0][e.kind]
}

export function actors(scene, g) {
  const m = scene.mix
  for (const e of g.enemies) {
    if (e.role === "valve") continue
    const id = identity(g.chapter, e)
    if (!id) continue
    const [step, warn, attack, recover, death, scale] = id
    const rival = e.role === "machine",
      ray = e.role === "driver",
      stag = e.role === "general"
    let old = scene.memory.get(e)
    if (!old) {
      old = {
        health: e.max,
        serial: 0,
        pos: e.p.clone(),
        stride: 0,
        next: g.time + 0.25 + Math.random() * 0.43,
      }
      scene.memory.set(e, old)
    }
    const voice = (name, level, priority, extra = {}) =>
      m.play(name, level * (e.boss ? 1.16 : 1), {
        bus: "enemy",
        point: e.p,
        priority,
        rate: scale * (g.slow ? 0.54 : 1),
        rolloff: e.boss ? 0.054 : 0.081,
        ...extra,
      })
    if (!e.health) {
      if (old.health) {
        voice(death, e.boss ? 0.47 : 0.34, 5, { span: e.boss ? 2.6 : 1.2 })
        voice(e.boss ? "bass" : step, e.boss ? 0.45 : 0.16, 4, {
          rate: scale * 0.79,
          delay: 0.068,
          span: 0.73,
        })
        if (stag) voice("chime", 0.16, 4, { delay: 0.25, rate: 0.67 })
        old.health = 0
      }
      continue
    }
    if (!old.started && e.boss) {
      voice(ray ? "pipe" : stag ? "stag" : "reverse", 0.33, 4, { rate: scale * 0.91 })
      voice(ray ? "servo" : stag ? "chime" : e.weapon === "blade" ? "draw" : "slide", 0.24, 4, {
        delay: 0.17,
      })
      old.started = true
    }
    const wind = rival ? e.tell > 0 && !!e.intent : e.cooldown <= e.wind && !e.stun
    if (wind && !old.wind && !e.burst) {
      voice(warn, e.boss ? 0.29 : 0.225, 5, { span: Math.max(0.27, e.wind) })
      if (ray) voice(e.phase === 2 ? "pipe" : "servo", 0.25, 5)
      if (stag) voice("wood", 0.21, 5, { delay: 0.08 })
    }
    if (old.health > e.health) voice(recover, 0.16, 3, { rate: scale * 1.17, span: 0.38 })
    if (rival) {
      if (old.weapon && e.weapon !== old.weapon) scene.draw(e.weapon, e.p)
      if (e.reload || old.reload) scene.reload(e, old)
      if (e.blade.guard && !old.guard) voice("steel", 0.25, 5)
      old.weapon = e.weapon
      old.guard = e.blade.guard
    }
    if (e.attackSerial !== old.serial) {
      if (rival) {
        if (g.soundFX.includes("rivalSlash")) scene.swing(e.blade, e.p)
        else if (g.soundFX.includes("creature:machine")) scene.shot(e.p)
      } else {
        voice(attack, 0.41, 6, { span: e.boss ? 1.5 : 0.83 })
        if (ray) {
          voice("wing", 0.35, 6, { rate: 0.43 })
          voice("pipe", 0.28, 5, { delay: 0.058, rate: e.phase === 1 ? 0.79 : 0.52 })
        } else if (stag) voice(e.phase === 2 ? "ash" : "hoof", 0.38, 5)
        else voice(e.fly ? "gust" : "bass", 0.19, 4, { span: 0.43 })
      }
      old.returning = true
    } else if (old.returning && e.strike <= 0.14) {
      voice(recover, 0.143, 2, { span: 0.67 })
      old.returning = false
    }
    old.stride += old.pos.distanceTo(e.p)
    old.pos.copy(e.p)
    if (
      !e.stun &&
      (e.fly || ray
        ? g.time >= old.next
        : old.stride > (stag ? 1.31 : e.role === "dog" ? 0.82 : 1.66) && !g.lift)
    ) {
      if (e.p.distanceToSquared(g.eye) < 400) {
        voice(step, e.boss ? 0.21 : 0.115, 2, { span: ray ? 1.6 : 0.54 })
        if (stag) {
          voice("snow", 0.23, 3, { rate: 0.75 })
          voice(e.phase === 2 ? "ember" : "chime", 0.106, 2, { delay: 0.045, rate: 1.24 })
        }
      }
      old.stride = 0
      old.next = g.time + (ray ? 1.37 : 0.8) + Math.random() * 0.58
    }
    old.health = e.health
    old.serial = e.attackSerial
    old.wind = wind
  }
}
