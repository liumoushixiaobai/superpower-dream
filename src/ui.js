import { rangedLimit } from "../levels/combat.js"
import { encounterPrompt, snapLabel } from "./guidance.js"
import { castName, laws, colors, roles, names } from "./lands.js"
import { chapters } from "./chapters.js"
import { guidePoint } from "./navigation.js"
import {
  FLAG_SECONDS,
  PENALTY,
  BOSS_FRACTION,
  hands,
  ENEMY_TIME,
  RELEASE_SPEED,
  contestNames,
  contestStatus,
  HEAT_LOSS,
  stormHint,
} from "./powers.js"
import { Soundscape } from "./soundscape.js"
import { RELOAD, CAPACITY } from "./trial.js"
const SAVE_KEY = "dream.sun.v3",
  Us = () => ({
    chapter: 0,
    beat: 0,
    cleared: !1,
  })
function readProgress() {
  try {
    const t = JSON.parse(localStorage.getItem(SAVE_KEY) || "null")
    if (
      t &&
      Number.isInteger(t.chapter) &&
      t.chapter >= 0 &&
      t.chapter < names.length &&
      Number.isInteger(t.beat) &&
      t.beat >= 0 &&
      t.beat < chapters[t.chapter].rooms.length &&
      typeof t.cleared == "boolean"
    )
      return t
  } catch {}
  return Us()
}
const save = readProgress()
function remember(t, A, S = !1) {
  Object.assign(save, {
    chapter: t,
    beat: A,
    cleared: save.cleared || S,
  })
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save))
  } catch {}
}
const touch = matchMedia("(pointer:coarse)").matches || navigator.maxTouchPoints > 0,
  element = (t) => document.getElementById(t),
  text = (t, A) => {
    const S = element(t)
    S.textContent !== A && (S.textContent = A)
  },
  defaults = {
    resolution: 100,
    master: 100,
    effects: 100,
    ambience: 75,
    music: 65,
    ui: 70,
    mouse: 100,
    finger: 100,
    invert: !1,
    mirror: !1,
    scale: 100,
    size: 6,
    weight: 2,
    gap: 5,
    dot: !0,
    outline: !0,
    dynamic: !0,
    tint: 0,
    opacity: 100,
    strength: 100,
    reduce: matchMedia("(prefers-reduced-motion: reduce)").matches,
    captions: !0,
    assist: !1,
    quiet: !1,
    swap: !1,
  },
  prefs = {
    ...defaults,
  },
  OPTIONS_KEY = "dream.chapter00.interface.v1",
  VK = ["#fff", "#7fffea", "#ffdc64", "#ff82be"]
function writeOptions() {
  try {
    const saved = touch
      ? { ...prefs, touchLayout: { mirror: prefs.mirror, invert: prefs.invert } }
      : { ...prefs }
    const old = loadOptions()
    if (touch) {
      saved.invert = old.invert ?? false
      delete saved.mirror
    } else saved.touchLayout = old.touchLayout
    localStorage.setItem(OPTIONS_KEY, JSON.stringify(saved))
    return true
  } catch {
    return !1
  }
}
function readOptions() {
  const raw = loadOptions()
  // The previous touch layout shared its inversion flags with desktop.
  return touch
    ? { ...raw, mirror: raw.touchLayout?.mirror === true, invert: raw.touchLayout?.invert === true }
    : raw
}
function loadOptions() {
  try {
    return JSON.parse(localStorage.getItem(OPTIONS_KEY) || "{}") || {}
  } catch {
    return {}
  }
}
function wU(t) {
  const A = document.createElementNS("http://www.w3.org/2000/svg", "svg")
  A.setAttribute("viewBox", "-32 -32 64 64")
  const S = document.createElementNS("http://www.w3.org/2000/svg", "path"),
    q = prefs.gap,
    V = q + prefs.size
  if (
    (S.setAttribute(
      "d",
      `M${q} 0H${V}M-${q} 0H-${V}M0 ${q}V${V}M0 -${q}V-${V}` + (prefs.dot ? "M-1 0H1" : ""),
    ),
    S.setAttribute("stroke", VK[prefs.tint]),
    S.setAttribute("stroke-width", String(prefs.weight)),
    prefs.outline)
  ) {
    const k = S.cloneNode()
    ;(k.setAttribute("stroke", "#061025"),
      k.setAttribute("stroke-width", String(prefs.weight + 2)),
      k.setAttribute("stroke-linecap", "square"),
      A.append(k))
  }
  ;(A.append(S), (A.style.opacity = String(prefs.opacity / 100)), replaceContents(t, A))
}
// Some embedded browsers lack Element.replaceChildren even with pointer input.
function replaceContents(node, ...children) {
  if (node.replaceChildren) node.replaceChildren(...children)
  else {
    node.textContent = ""
    node.append(...children)
  }
}
function applyOptions() {
  const t = document.body
  ;(t.classList.toggle("touch", touch),
    t.classList.toggle("mirror", touch && prefs.mirror),
    t.classList.toggle("reduce", prefs.reduce),
    t.style.setProperty("--hud", String(prefs.scale / 100)),
    t.style.setProperty("--strength", String(prefs.strength / 100)),
    wU(element("reticle")))
}
const _t = element("wheel"),
  pU = (2 * Math.PI) / (laws.length - 1),
  wheelOptions = laws.slice(1).map((t, A) => {
    const S = document.createElement("span")
    return (
      (S.textContent = (touch ? "" : A + 1 + " ") + t.slice(0, 2)),
      S.style.setProperty("--color", colors[A + 1]),
      (S.style.left = 50 + Math.sin(A * pU) * 38 + "%"),
      (S.style.top = 50 - Math.cos(A * pU) * 38 + "%"),
      _t.append(S),
      S
    )
  })
let wheelChoice = 0,
  cV = 0,
  FV = 0
const wheel = {
    get open() {
      return !_t.hidden
    },
    begin(t, A = innerWidth / 2, S = innerHeight / 2) {
      // Keep the whole ring within the safe viewport even when a thumb
      // starts on the lower edge of the snap button. Drag is still relative.
      if (touch) {
        const inset = Math.min(innerHeight * 0.21, 92) + 4
        A = Math.min(innerWidth - inset, Math.max(inset, A))
        S = Math.min(innerHeight - inset, Math.max(inset, S))
      }
      t.shrine.match ||
        ((cV = FV = wheelChoice = 0),
        (_t.hidden = !1),
        (_t.style.left = A + "px"),
        (_t.style.top = S + "px"),
        wheelOptions.forEach((q, V) => {
          const k = V === 4 && !t.shrine.canStart(t.enemies)
          q.className = V < t.limit && !k ? "" : "locked"
        }))
    },
    move(t, A, S = !1) {
      this.open &&
        ((cV = S ? t : cV + t),
        (FV = S ? A : FV + A),
        (wheelChoice = 0),
        Math.hypot(cV, FV) >= (touch ? 15 : 24) &&
          (wheelChoice = 1 + ((Math.round(Math.atan2(cV, -FV) / pU) + wheelOptions.length) % wheelOptions.length)),
        wheelOptions.forEach((q, V) => q.classList.toggle("over", wheelChoice === V + 1)))
    },
    end(t) {
      ;(t && this.open && wheelChoice && t.change(wheelChoice), (_t.hidden = !0), (wheelChoice = 0))
    },
  }
const audio = new Soundscape(prefs)
const adjustGain = () => audio.levels()
const enableSound = () => audio.unlock()
const mute = (suspended) => audio.mute(suspended)
const playEffects = (game) => audio.frame(game)
const menuCue = (cue) => audio.menu(cue)
function ss(t) {
  const A = []
  t.player.out ? A.push("你失去 " + PENALTY + " 点生命") : A.push("你安全过关")
  const S = t.penalties.filter((V) => V.boss).length,
    q = t.penalties.length - S
  return (
    q && A.push("淘汰 " + q + " 名敌人"),
    S && A.push("首领 −" + BOSS_FRACTION * 100 + "% 生命"),
    A.join("　·　")
  )
}
function Ws(t) {
  const A = contestNames[t.kind]
  return t.kind === "statues"
    ? A + "　" + t.round + " / 2"
    : t.showingResult
      ? t.kind === "dice"
        ? "骰面　" + t.face + " 点"
        : t.kind === "hands"
          ? t.hand
            ? "你出" + t.hand + "　对　神明出" + t.divineHand
            : "出拳超时"
          : A + "　结算"
      : A
}
function DV(t, A) {
  t.textContent !== A && (t.textContent = A)
}
function createShrinePanel(t) {
  const A = document.createElement("div")
  ;((A.id = "ritual"), (A.hidden = !0), A.append(element("shrineUI").content.cloneNode(true)))
  const S = document.createElement("div")
  ;((S.id = "ritual-cooldown"), (S.hidden = !0), t.append(A, S))
  const q = document.getElementById("hud"),
    V = A.querySelector("b"),
    k = A.querySelector("span"),
    p = A.querySelector("#ritual-guide div"),
    I = A.querySelector("#ritual-hands"),
    K = A.querySelector("#ritual-grab")
  let a
  for (const [J, g] of hands.entries()) {
    const l = document.createElement("button")
    ;((l.type = "button"),
      (l.textContent = J + 1 + "　" + g),
      l.addEventListener("pointerdown", (Q) => {
        ;(Q.stopPropagation(), a?.choose(g))
      }),
      I.append(l))
  }
  return (
    K.addEventListener("pointerdown", (J) => {
      ;(J.stopPropagation(), a?.grab())
    }),
    (J) => {
      const l = J.match
      element("stick").hidden = l?.kind === "dice" || l?.kind === "hands"
      if (
        ((a = l),
        (S.hidden = !J.cooldown),
        J.cooldown && DV(S, "神祀　" + (Math.ceil(J.cooldown * 10) / 10).toFixed(1) + " 秒"),
        (A.hidden = !l),
        q.classList.toggle("in-ritual", !!l),
        !l)
      )
        return
      ;(A.classList.toggle("warning", l.player.out || l.watching || l.threatened), DV(V, Ws(l)))
      let Q = l.secondsLeft.toFixed(1) + " 秒"
      ;(l.phase === "rules"
        ? (Q = Math.ceil(l.secondsLeft - 1e-9) + " 秒后开始")
        : l.showingResult
          ? (Q = l.player.out ? "落败" : "过关")
          : l.kind === "flag" &&
            (Q = "持旗 " + (Math.floor(l.held * 10 + 1e-9) / 10).toFixed(1) + " / " + FLAG_SECONDS + " 秒"),
        DV(k, Q))
      const status = l.showingResult ? ss(l) : contestStatus(l)
      DV(p, status)
      p.parentElement.hidden = !status
      I.hidden = !l.acceptingHand
      K.hidden = l.kind !== "flag" || l.phase !== "play" || !touch
      K.disabled = !l.canGrab
    }
  )
}
const Cs = createShrinePanel(element("combat")),
  hk = element("hud"),
  xs = element("gesture"),
  Dk = element("marker"),
  os = element("ammo"),
  $t = document.querySelector(".health"),
  lI = document.querySelector(".weapon"),
  lK = element("feed"),
  Gs = element("directions"),
  fk = Array.from(
    {
      length: 4,
    },
    () => {
      const t = document.createElement("i")
      return (
        Gs.append(t),
        {
          node: t,
          until: 0,
        }
      )
    },
  ),
  Ms = Array.from(
    {
      length: 10,
    },
    (t, A) => {
      const S = element("track").firstElementChild
      function q(V) {
        const k = document.createElementNS("http://www.w3.org/2000/svg", "rect")
        return (
          k.setAttribute("x", String(A * 21)),
          k.setAttribute("y", "0"),
          k.setAttribute("width", "18"),
          k.setAttribute("height", "16"),
          k.setAttribute("class", V),
          S.append(k),
          k
        )
      }
      return (
        q("slot"),
        {
          trail: q("trail"),
          fill: q("fill"),
        }
      )
    },
  )
function dV(t, A) {
  Ms.forEach((S, q) => {
    const V = Math.min(1, Math.max(0, (A - q * 10) / 10)) * 18
    S[t].width.baseVal.value !== V && S[t].setAttribute("width", String(V))
  })
}
function OV(t, A, S) {
  prefs.reduce ||
    (t.getAnimations().forEach((q) => {
      q.id === "kick" && q.cancel()
    }),
    t.animate(A, {
      duration: S,
      id: "kick",
      easing: "cubic-bezier(.16,.72,.24,1)",
    }))
}
let fq,
  Ys = 0,
  UU = 0
const vq = [],
  feedback = {
    damage(t, A) {
      const S = fk[Ys++ % fk.length]
      ;((S.node.style.transform = "rotate(" + t + "rad)"),
        S.node.classList.toggle("heavy", A >= 18),
        (S.until = performance.now() + 460))
    },
    hit(t, A) {
      if (t === "kill") {
        const S = element("entry").content.firstElementChild.cloneNode(!0)
        ;((S.lastElementChild.textContent =
          "击败　" + castName(TU?.chapter, TU?.lastVictim || A || "scribe")),
          lK.prepend(S),
          vq.push({
            node: S,
            until: performance.now() + 2100,
          }),
          vq.length > 3 && vq.shift().node.remove())
      }
      ;(!fq || t === "kill" || (t === "intercept" && fq !== "kill")) && (fq = t)
    },
  }
let TU,
  XS = 100,
  st = 100,
  Zk = 0,
  mV = 0,
  lU = 0,
  xq = !1,
  IU = 0,
  KU = !1
function resetHud(t) {
  ;((TU = t),
    (XS = st = t.health),
    (Zk = -1e3),
    (mV = UU = 0),
    dV("fill", XS),
    dV("trail", XS),
    text("hp", String(XS)),
    $t.classList.remove("hurt", "healed", "critical"))
  for (const A of fk) A.until = 0
  ;((vq.length = 0), replaceContents(lK), (fq = void 0), (lU = 0), (IU = 0), (KU = xq = !1))
}
function healthHud(t, A) {
  const gain = t.recentHeal
  text("hpGain", gain ? "+" + gain : "")
  if (XS !== t.health) {
    const S = XS > t.health
    ;((Zk = S ? A : -1e3),
      (st = S ? Math.max(XS, st) : t.health),
      (XS = t.health),
      text("hp", String(XS)),
      dV("fill", XS),
      dV("trail", st),
      $t.classList.toggle("critical", XS <= 30),
      $t.classList.toggle("hurt", S),
      $t.classList.toggle("healed", !S),
      (mV = A + (S ? 230 : 500)),
      OV(
        $t,
        [
          {
            translate: S ? "-.32em 0" : "0 .3em",
          },
          {
            translate: "0 0",
          },
        ],
        160,
      ))
  }
  if ((mV && A >= mV && ($t.classList.remove("hurt", "healed"), (mV = 0)), st > XS)) {
    const S = Math.max(0, 1 - Math.max(0, A - Zk - 80) / 310)
    ;(dV("trail", XS + (st - XS) * S * S), S || (st = XS))
  }
  for (const { node: S, until: q } of fk) S.style.opacity = String(Math.min(1, Math.max(0, (q - A) / 300)))
  element("wound").style.opacity = String(Math.max(0, 1 - (A - Zk) / 300) * (prefs.reduce ? 0.15 : 0.55))
}
function bladeHud(t) {
  const blade = t.weapon === "blade"
  element("combat").classList.toggle("armedBlade", blade)
  text("armTitle", touch ? (blade ? "换枪" : "换刀") : blade ? "梦刃" : "烬火")
  if (!blade) return
  const b = t.blade
  element("guard").classList.toggle("down", b.guard)
  element("guard").classList.toggle("recover", b.dashCooldown > 0)
  const action =
    b.flash > 0 && { hit: "斩中", block: "格挡", reflect: "弹回", parry: "弹反", clash: "交锋" }[b.last]
  text("ammo", action || (b.guard ? "格挡" : b.attacking ? (b.dash ? "突斩" : b.combo + " 连") : "就绪"))
  text("capacity", "")
  lI.classList.remove("empty", "loading")
  element("magTrack").firstElementChild.style.transform =
    "scaleX(" + Math.max(0, 1 - b.dashCooldown / 1.15) + ")"
  text("notice", b.dashCooldown > 0 ? "突斩 " + b.dashCooldown.toFixed(1) : "")
}
function ammoHud(t, now) {
  if (t.weapon !== "blade") {
    const unlimited = t.boss?.ray && t.overcharge > 0
    text("capacity", unlimited ? "" : "/ " + CAPACITY)
    text("ammo", unlimited ? "∞" : String(t.ammo).padStart(2, "0"))
    lI.classList.toggle("empty", !t.ammo)
    lI.classList.toggle("loading", t.reload > 0)
    const progress = t.reload ? 1 - t.reload / RELOAD : t.ammo / CAPACITY
    element("magTrack").firstElementChild.style.transform = "scaleX(" + progress + ")"
    let notice = ""
    if (t.reload > 0) {
      notice = "换弹 " + Math.floor(100 * progress) + "%"
    } else if (!t.ammo) {
      notice = "空弹匣"
    } else if (touch) {
      notice = "换弹"
    }
    text("notice", notice)
  }
  if (t.fired !== lU) {
    lU = t.fired
    OV(os, [{ translate: "0 -.07em", color: "#ffd47d" }, { translate: "0 0", color: "inherit" }], 115)
    if (prefs.dynamic) {
      OV(element("reticle").firstElementChild, [{ scale: 1.32 }, { scale: 1 }], 125)
    }
  }
  if (fq) {
    Dk.className = fq
    Dk.hidden = false
    UU = now + (fq === "kill" ? 185 : 130)
    OV(Dk.firstElementChild, [{ scale: 1.25 }, { scale: 1 }], 115)
    fq = undefined
  } else if (now >= UU) {
    Dk.hidden = true
  }
  while (vq.length && vq[0].until <= now) {
    vq.shift().node.remove()
  }
  for (const entry of vq) {
    entry.node.style.opacity = String(Math.min(1, (entry.until - now) / 250))
  }
}
function statusBar(t) {
  ;(xq !== t.slow &&
    ((xq = t.slow),
    OV(
      xs,
      [
        {
          rotate: "-26deg",
          scale: 0.88,
          filter: "brightness(1.7)",
        },
        {
          rotate: "4deg",
          scale: 1.08,
        },
        {
          rotate: "0deg",
          scale: 1,
          filter: "brightness(1)",
        },
      ],
      195,
    )),
    hk.classList.toggle("slow", xq),
    document.body.classList.toggle("slowing", xq),
    text("mode", xq ? "响指慢速" : "正常流速"),
    text("rate", xq ? "1/3×" : "1.0×"))
  let A = ""
  if (xq) {
    let I = 0
    for (const K of t.bullets) K.hostile && I++
    const percent = Number((t.slowRate * 100).toFixed(2))
    A = "敌速 " + ENEMY_TIME + "×　弹速 " + percent + "%　我方 " + (t.bullets.length - I) + "　敌方 " + I
  } else t.snapAge < 0.64 && t.released && (A = "齐射 " + t.released + " 发　·　弹速 " + RELEASE_SPEED + "×")
  const S = t.active || t.selected,
    q = t.selected !== t.active && t.active ? laws[t.selected] : "",
    V = element("gesture"),
    k = t.flames
  let p = colors[S]
  if (
    (t.fire && k.visualLevel && (p = k.visualLevel === 2 ? "#faf9f2" : "#d696ff"),
    hk.style.setProperty("--law", p),
    V.style.setProperty("--heat", String(S === 4 ? k.heat * 3.6 : 0) + "deg"),
    S !== 1)
  ) {
    text("rate", laws[S])
    let mode = "待命"
    A = ""
    if (t.active === 2) {
      mode = "等待落雷"
      if (t.storm.target) {
        mode = t.storm.target === "player" ? "锁定你" : "锁定敌人"
      }
      if (t.manualDischarge) {
        mode = "放电就绪"
      }
      if (t.player.charged > 0) {
        A = "移速 ×1.5　攻速 ×2　" + t.player.charged.toFixed(1) + "s"
      }
    } else if (t.active === 3) {
      mode = "离地 " + Math.max(0, t.eye.y - t.ground(t.eye) - t.height).toFixed(1)
    } else if (t.active === 4) {
      mode = k.stage + "　" + k.heat + (k.decaying ? " ↓" + HEAT_LOSS + "/秒" : "")
      A = "每秒 −1%"
      if (k.cooldown > 0) {
        if (k.wave) {
          A += "　" + k.wave.skill.name + " −" + k.wave.skill.heatCost
        }
        A += "　冷却 " + k.cooldown.toFixed(1) + " 秒"
      } else if (k.skill) {
        A += "　" + k.skill.name + " −" + k.skill.heatCost + " 炎气"
      }
    } else if (t.active === 5) {
      mode = "全员停战"
    }
    text("mode", mode)
  } else t.slow && text("mode", laws[1])
  let U = ""
  if (t.thunder && t.storm.target === "player") {
    U = "弹反"
  } else if (t.manualDischarge) {
    U = "放电"
  } else if (t.brakeAvailable()) {
    U = "缓降"
  } else if (t.active === 1) {
    U = "释放"
  } else if (t.fire && k.skill && !k.cooldown) {
    U = k.skill.name
  }
  hk.classList.toggle("parry", t.storm.canParry)
  element("secondary").hidden = !U || t.active === 1
  text("secondary", U)
  text("salvo", q ? "待切换　" + q : A)
  text("snapText", snapLabel(t))
}

function updatePrompt(game) {
  const prompt = encounterPrompt(game, { touch, swap: prefs.swap, wheelOpen: wheel.open, wheelChoice })
  const combat = element("combat")
  const control = prompt?.control ?? ""
  text("objectiveText", prompt?.text ?? "")
  if (combat.dataset.tutorial !== control) {
    combat.dataset.tutorial = control
  }
  if (control === "counter" || control === "counterAttack") {
    const boss = game.boss
    element("objectiveText").style.setProperty("--remaining", (100 * boss.cooldown) / boss.wind + "%")
  }
  combat.classList.toggle("focusSnap", !!prompt?.focusSnap)
  if (touch && prompt?.snapHint) {
    const snap = element("snap")
    if (snap.dataset.hint !== prompt.snapHint) {
      snap.dataset.hint = prompt.snapHint
    }
  } else if (prompt?.key) {
    text("snapKey", prompt.key)
  }
  if (wheel.open) {
    wheelOptions.forEach((option, index) => {
      option.classList.toggle("suggested", prompt?.wheelTarget === index + 1)
    })
  }
}

function mission(game) {
  const trial = game.classic
  const boss = game.boss
  const cleared = game.intermission > 0 || game.passed
  text("wave", trial ? "第 " + game.wave + " / 3 波" : game.section.name)
  document.querySelector(".mission span").textContent = "第 0" + (game.chapter + 1) + " 章"
  document.querySelector(".mission b").textContent = names[game.chapter]
  if (cleared && !KU) {
    menuCue("clear")
  }
  KU = cleared
  const marks = element("marks")
  const gauge = element("bossHealth")
  const mirror = boss?.role === "machine"
  gauge.hidden = !boss?.ray && !boss?.stag && !mirror
  if (trial) {
    if (IU !== game.wave || marks.children.length !== game.enemies.length) {
      IU = game.wave
      replaceContents(marks, ...game.enemies.map(() => document.createElement("i")))
    }
    game.enemies.forEach((enemy, index) => marks.children[index].classList.toggle("dead", !enemy.health))
  } else {
    let count = game.living ? "敌 " + game.living : ""
    if (game.enemies.some((enemy) => enemy.ranged && (enemy.health || enemy.turn))) {
      count += "　远程 " + game.rangedAttackers.length + "/" + rangedLimit
    }
    if (boss?.ray || boss?.stag || mirror) {
      if (boss.stag) {
        count = boss.stag.label(boss)
      } else {
        const phase = mirror ? boss.phase + "/3" : boss.phase + " 阶段"
        count = roles[boss.role] + "　" + phase + "　" + Math.ceil(boss.health) + " / " + boss.max
      }
      gauge.firstElementChild.style.width = (boss.health / boss.max) * 100 + "%"
      gauge.classList.toggle("second", boss.phase === 2)
      gauge.classList.toggle("stag", !!boss.stag)
      gauge.classList.toggle("core", !!boss.stag?.rebirth)
      gauge.classList.toggle("mirrorGauge", mirror)
      gauge.hidden = boss.stag?.form === "ashes"
    } else if (boss) {
      count = roles[boss.role] + "　" + Math.ceil(100 * boss.health / boss.max) + "%"
    }
    text("marks", count)
  }
  updatePrompt(game)
  const close = game.enemies.some((enemy) => enemy.health && enemy.cooldown <= 0.55 && enemy.p.distanceTo(game.eye) < 2.5)
  const warning = stormHint(game.storm)
  const hint = game.duelHint
  const danger = element("danger")
  danger.classList.toggle("duel", !!hint || !!boss?.ray || !!boss?.stag)
  const ray = boss?.ray
  const safe = ray && (ray.vulnerable || ray.grounded || (ray.lanes.length && !ray.threatens(game.eye)))
  const opening = boss?.intent === "interrupted" || safe || boss?.stag?.safe(game, boss)
  danger.classList.toggle("clear", warning ? game.storm.inCircle === false : !!opening)
  text("danger", warning || hint || (close ? "敌人靠近" : ""))
  text("subtitle", prefs.captions ? game.dialogue : "")

  const compass = element("compass")
  compass.hidden = true
  if (trial || game.leaving) {
    return
  }
  let target = guidePoint(game)
  const route = !!target && !game.scouting
  const trackStag = boss?.stag && !game.shrine.match
  compass.classList.toggle("stag", !!trackStag)
  if (trackStag) {
    target = boss.stag.open ? boss.stag.bell : boss.p
  } else if (!route) {
    let nearest = Infinity
    for (const enemy of game.enemies) {
      const distance = enemy.p.distanceToSquared(game.eye)
      if (enemy.health && distance < nearest) {
        nearest = distance
        target = enemy.p
      }
    }
  }
  if (!target) {
    return
  }
  const angle = game.yaw + Math.atan2(target.x - game.eye.x, game.eye.z - target.z)
  compass.hidden = !route && Math.cos(angle) > 0.68
  compass.style.transform = "rotate(" + angle + "rad)"
  compass.style.color = route || boss?.stag?.open ? "#ffe59b" : "#ff845d"
}
function updateHud(t) {
  TU !== t && resetHud(t)
  const A = performance.now()
  ;(healthHud(t, A), ammoHud(t, A), bladeHud(t), statusBar(t))
  Cs(t.shrine)
  mission(t)
}
const eU = {
    画面: [["resolution", "渲染比例", 60, 100, 5, "%"]],
    声音: [
      ["master", "主音量", 0, 100, 5, "%"],
      ["music", "音乐音量", 0, 100, 5, "%"],
      ["effects", "战斗音效", 0, 100, 5, "%"],
      ["ambience", "环境音效", 0, 100, 5, "%"],
      ["ui", "界面音效", 0, 100, 5, "%"],
    ],
    控制: [
      touch ? ["finger", "触控灵敏度", 30, 200, 5, "%"] : ["mouse", "鼠标灵敏度", 30, 200, 5, "%"],
      ["invert", "反转纵向瞄准"],
      ...(touch ? [] : [["swap", "交换响指与动作键"]]),
      ...(touch ? [["mirror", "左手攻击"]] : []),
    ],
    界面: [
      ["scale", "界面大小", 85, 115, 5, "%"],
      ["tint", "准星颜色", 0, 3],
      ["size", "准星长度", 1, 12],
      ["weight", "线条粗细", 1, 4],
      ["gap", "中心间距", 2, 12],
      ["opacity", "准星不透明度", 30, 100, 5, "%"],
      ["dot", "中心点"],
      ["outline", "深色轮廓"],
      ["dynamic", "开火扩张"],
    ],
    辅助功能: [
      ["strength", "受伤提示强度", 0, 100, 5, "%"],
      ["reduce", "减少界面动效"],
      ["captions", "对白字幕"],
      ["assist", "辅助瞄准"],
      ["quiet", "减少闪光"],
    ],
  },
  ws = readOptions()
for (const [t, , A, S, q = 1] of Object.values(eU).flat()) {
  const V = ws[t]
  ;(typeof defaults[t] == "boolean"
    ? typeof V == "boolean"
    : Number.isInteger(V) && V >= A && V <= S && V % q === 0) &&
    Object.assign(prefs, {
      [t]: V,
    })
}
applyOptions()
const aU = document.querySelector(".sheet"),
  Rq = document.querySelector(".fields"),
  nU = element("categories"),
  Ts = element("ask"),
  Vq = (t, A = "") => {
    const S = document.createElement(t)
    return ((S.textContent = A), S)
  }
let tp = "画面"
const vk = Vq("div")
vk.className = "preview"
function mk(t) {
  ;(applyOptions(),
    adjustGain(),
    (!t || t === "resolution") && window.dispatchEvent(new Event("resolution")),
    tp === "界面" && wU(vk),
    text("saved", writeOptions() ? "已保存" : "仅本次生效"),
    t !== "music" && menuCue("change"))
}
const II = {
  画面: "降低渲染比例可提高流畅度。70% 及以下关闭实时投影和辉光。",
  声音: "音乐音量控制章节和首领战的配乐。",
  get 控制() {
    if (!touch) {
      return ""
    }
    const layout = prefs.mirror ? "右手移动 · 左手瞄准" : "左手移动 · 右手瞄准"
    return layout + (prefs.invert ? " · 下滑抬头" : " · 上滑抬头")
  },
  辅助功能: "减少动效会关闭界面震动和闪动，保留命中、伤害方向和换弹提示。",
}
function RU() {
  element("scrollTip").hidden = Rq.scrollHeight - Rq.clientHeight - Rq.scrollTop < 3
}
Rq.onscroll = RU
window.addEventListener("resize", RU)
function fillSettings(t) {
  Rq.classList.toggle("sound-fields", t === "声音")
  ;((tp = t), replaceContents(Rq))
  for (const A of nU.children) A.setAttribute("aria-pressed", String(A.textContent === t))
  t === "界面" && (wU(vk), Rq.append(vk))
  for (const [A, S, q, V, k = 1, p = ""] of eU[t]) {
    const U = Vq("div"),
      I = Vq("label", S)
    if (((I.htmlFor = "opt-" + A), U.append(I), A === "tint")) {
      const K = Vq("div")
      K.className = "colors"
      const a = ["白", "青", "金", "粉"]
      ;(VK.forEach((J, g) => {
        const l = Vq("button", a[g])
        ;(l.setAttribute("aria-label", S + a[g]),
          l.style.setProperty("--color", J),
          l.setAttribute("aria-pressed", String(prefs.tint === g)),
          (l.onclick = () => {
            ;((prefs.tint = g), mk(A))
            for (const Q of K.children) Q.setAttribute("aria-pressed", String(Q === l))
          }),
          K.append(l))
      }),
        U.append(K))
    } else if (typeof prefs[A] == "boolean") {
      let K = function () {
        ;((a.textContent = prefs[A] ? "开启" : "关闭"), a.setAttribute("aria-checked", String(prefs[A])))
      }
      const a = Vq("button")
      ;((a.id = I.htmlFor),
        a.setAttribute("aria-label", S),
        a.setAttribute("role", "switch"),
        K(),
        (a.onclick = () => {
          ;(Object.assign(prefs, {
            [A]: !prefs[A],
          }),
            K(),
            mk(A))
          if (touch && t === "控制") Rq.querySelector("p").textContent = II[t]
        }),
        U.append(a))
    } else {
      let K = function () {
        ;((J.textContent = a.value + p),
          a.style.setProperty("--filled", ((+a.value - q) / (V - q)) * 100 + "%"))
      }
      const a = Vq("input"),
        J = Vq("output")
      ;((a.id = I.htmlFor),
        (a.type = "range"),
        (a.min = String(q)),
        (a.max = String(V)),
        (a.step = String(k)),
        (a.value = String(prefs[A])),
        (a.oninput = () => {
          ;(Object.assign(prefs, {
            [A]: +a.value,
          }),
            K(),
            mk(A))
        }),
        K(),
        U.append(a, J))
    }
    Rq.append(U)
  }
  ;(II[t] && Rq.append(Vq("p", II[t])), (Rq.scrollTop = 0), RU())
}
for (const t of Object.keys(eU)) {
  const A = Vq("button", t)
  ;((A.onclick = () => fillSettings(t)), nU.append(A))
}
element("manual").querySelector("span").textContent = touch ? "触控" : "按键"
function showBindings() {
  const bindings = touch
    ? [
        ["摇杆", "移动"],
        ["拖动视角", "瞄准"],
        ["攻击键", "连射或连斩"],
        ["武器图标", "切换武器"],
        ["格挡键", "弹回敌弹"],
        ["盾牌上滑", "向前突斩"],
        ["响指 / 长按", "切换 / 选梦"],
        ["弹量", "换弹"],
        ["暂停键", "暂停"],
      ]
    : [
        ["W A S D", "移动"],
        ["鼠标 / 方向键", "瞄准"],
        ["左键 / 空格", "连射或连斩"],
        ["V", "切换武器"],
        ["C / 鼠标中键", "格挡与弹回"],
        ["Shift", "突斩"],
        [prefs.swap ? "右键 / Q" : "右键 / E", "响指"],
        ["R", "换弹"],
        ["Esc / P", "暂停"],
        ["T", "重试本段"],
        ["1 至 5 / F", "切梦 / 上一个"],
        ["滚轮 / Tab", "选择 / 轮盘"],
        [prefs.swap ? "E" : "Q", "梦中动作"],
      ]
  const rows = bindings.map(([key, action]) => {
    const row = Vq("div")
    row.append(Vq("span", action), Vq("kbd", key))
    return row
  })
  const keys = element("keys")
  replaceContents(keys, ...rows)
  keys.scrollTop = 0
}
function ns(t) {
  if (!t) {
    showBindings()
  }
  ;(aU.classList.toggle("settings", t),
    showScreen(At),
    text("panelName", t ? "设置" : element("manual").textContent.trim()),
    (element("instructions").hidden = t),
    (element("preferences").hidden = !t),
    (element("defaults").parentElement.hidden = !t),
    text("saved", ""),
    t && fillSettings(tp),
    (t ? nU.querySelector("[aria-pressed=true]") : aU.querySelector(".back")).focus({
      preventScroll: !0,
    }))
}
function Vp(t) {
  ;(showScreen(t ? Ts : At),
    element(t ? "cancel" : "defaults").focus({
      preventScroll: !0,
    }))
}
element("defaults").onclick = () => Vp(!0)
element("cancel").onclick = () => Vp(!1)
element("yes").onclick = () => {
  ;(Object.assign(prefs, defaults), mk(), fillSettings(tp), Vp(!1))
}
const lV = element("intro"),
  At = element("drawer"),
  oq = element("hud"),
  startButton = element("start")
let IK = "manual",
  JU = "title"
// The settings sheet stays behind its confirmation, but only the top dialog takes input.
function showScreen(current) {
  for (const screen of [lV, At, Ts]) {
    const active = screen === current
    const beneath = screen === At && current === Ts
    screen.hidden = !active && !beneath
    screen.classList.toggle("active", active)
    screen.setAttribute("aria-hidden", String(!active))
    screen.inert = beneath
  }
  oq.classList.toggle("overlay", !!current)
}
function showChapters(open) {
  element("chapters").hidden = !open
  lV.classList.toggle("picking", open)
}
function menu(t, A) {
  audio.pause()
  JU = t
  const S = t === "result",
    q = t === "title"
  let eyebrow = q ? "" : names[A.chapter]
  if (S && A.won && A.rebirthResult) {
    eyebrow += "　·　" + A.rebirthResult
  }
  ;(showScreen(lV),
    showChapters(false),
    (element("tour").hidden = element("select").hidden = t === "pause"),
    (lV.dataset.mode = t),
    lV.classList.toggle("lost", S && !A.won),
    (element("restart").hidden = t !== "pause"),
    (element("manual").hidden = element("options").hidden = S),
    (element("home").hidden = q),
    (element("restart").lastElementChild.textContent = A.mode === "trial" ? "重新开始" : "重试本段"),
    text(
      "heading",
      q
        ? "超能力之梦"
        : S
          ? A.won
            ? A.mode === "trial"
              ? "试炼完成"
              : A.chapter === 4
                ? "超能力之梦"
                : "穿越成功"
            : A.mode === "trial"
              ? "试炼失败"
              : "再试一次"
          : "已暂停",
    ),
    (element("eyebrow").hidden = q),
    text("eyebrow", eyebrow),
    (startButton.lastElementChild.textContent = q
      ? MOBILE
        ? "开始"
        : "开始游戏"
      : S
        ? A.won
          ? "再来一局"
          : "重试本段"
        : "继续战斗"))
  const V = element("stats")
  if ((replaceContents(V), S)) {
    const k = [
      ["击败", A.kills],
      A.fired ? ["射击命中率", Math.round((100 * A.hits) / A.fired) + "%"] : ["挥刀", A.swings],
      A.swings ? ["刀击命中", A.cuts] : ["开火", A.fired],
      ["正常流速", A.normalSeconds.toFixed(1) + " 秒"],
      ["响指慢速", A.slowSeconds.toFixed(1) + " 秒"],
    ]
    for (const [p, U] of k) {
      const I = document.createElement("div"),
        K = document.createElement("strong")
      ;((K.textContent = String(U)), I.append(K, String(p)), V.append(I))
    }
    menuCue(A.won ? "win" : "loss")
  } else
    q ||
      (V.textContent =
        "生命 " +
        A.health +
        "　 /　弹量 " +
        A.ammo +
        "　 /　" +
        (A.slow ? "行动 1/3×　敌人 1/5×" : "正常流速  1.0×"))
  touch ||
    startButton.focus({
      preventScroll: !0,
    })
}
function closeMenu() {
  showScreen(null)
}
function closeSheet() {
  if (!element("ask").hidden) return Vp(!1)
  ;(showScreen(lV),
    element(IK).focus({
      preventScroll: !0,
    }))
}
function aI(t, A = !1) {
  const S = element("chapters").hidden
      ? At.hidden
        ? lV
        : element("ask").hidden
          ? At
          : element("ask")
      : element("chapters"),
    q = Array.from(S.querySelectorAll("button:enabled,input")).filter((p) => p.offsetWidth)
  if (!q.length) return
  const V = q.indexOf(document.activeElement),
    k = q[V < 0 ? 0 : (V + t + q.length) % q.length]
  ;(k.focus({
    preventScroll: !0,
  }),
    k.scrollIntoView({
      block: "nearest",
    }),
    A && k.classList.add("pad-focus"))
}
function bindMenu(t, A, S) {
  // Pointer hover should yield immediately to keyboard or gamepad focus.
  const nav = startButton.parentElement
  const endHover = () => nav.classList.remove("pointing")
  nav.addEventListener("pointermove", (event) => {
    nav.classList.toggle("pointing", event.pointerType === "mouse" && !!event.target.closest("button"))
  })
  nav.addEventListener("pointerleave", endHover)
  nav.addEventListener("focusin", endHover)
  ;((startButton.onclick = t), (element("restart").onclick = A), (element("home").onclick = S))
  for (const U of ["manual", "options"])
    element(U).onclick = () => {
      ;((IK = U), ns(U === "options"))
    }
  ;((At.querySelector(".back").onclick = closeSheet),
    oq.addEventListener(
      "pointerdown",
      () => {
        oq.classList.contains("overlay") && enableSound()
      },
      !0,
    ),
    oq.addEventListener(
      "click",
      (U) => {
        const I = U.target.closest("button")
        !I || I.closest("#touch,.fields") || menuCue(I.matches(".back,#cancel,#home") ? "back" : "accept")
      },
      !0,
    ),
    oq.addEventListener("focusout", (U) => U.target.classList.remove("pad-focus")))
  const q = () => {
    if (!element("chapters").hidden) {
      ;(showChapters(false), startButton.focus())
      return
    }
    At.hidden ? JU === "pause" && t() : (closeSheet(), menuCue("back"))
  }
  window.addEventListener("keydown", (U) => {
    if (oq.inert || !oq.classList.contains("overlay") || document.body.classList.contains("upright")) return
    if (
      (["Enter", "Space", "ArrowUp", "ArrowDown", "Tab"].includes(U.code) && enableSound(),
      U.code === "Escape")
    ) {
      ;(U.preventDefault(), U.repeat || q())
      return
    }
    if (U.code === "KeyT" && At.hidden && JU !== "title" && !U.repeat) {
      ;(U.preventDefault(), A())
      return
    }
    const I = U.code,
      K = document.activeElement instanceof HTMLInputElement
    ;(I === "Tab" || (I.startsWith("Arrow") && !(K && ["ArrowLeft", "ArrowRight"].includes(I)))) &&
      (U.preventDefault(), aI(U.shiftKey || I === "ArrowUp" || I === "ArrowLeft" ? -1 : 1))
  })
  let V = "",
    k = !1
  function p() {
    let U
    try {
      U = Array.from(navigator.getGamepads?.() || []).find((a) => a?.connected)
    } catch {
      // A WebView can deny gamepad access while keyboard and touch still work.
      k = false
      return
    }
    if (!U) {
      k = !1
      return
    }
    if (
      (requestAnimationFrame(p),
      oq.inert || !oq.classList.contains("overlay") || document.body.classList.contains("upright"))
    )
      return
    const I = (a) => U.buttons[a]?.pressed,
      K = I(0)
        ? "ok"
        : I(1)
          ? "back"
          : I(12) || U.axes[1] < -0.65
            ? "up"
            : I(13) || U.axes[1] > 0.65
              ? "down"
              : I(14) || U.axes[0] < -0.65
                ? "left"
                : I(15) || U.axes[0] > 0.65
                  ? "right"
                  : ""
    if (K && K !== V) {
      const a = document.activeElement
      K === "ok" && a instanceof HTMLButtonElement
        ? (enableSound(), a.click())
        : K === "back"
          ? q()
          : (K === "left" || K === "right") && a instanceof HTMLInputElement
            ? (K === "left" ? a.stepDown() : a.stepUp(), a.dispatchEvent(new Event("input")))
            : aI(K === "left" || K === "up" ? -1 : 1, !0)
    }
    V = K
  }
  window.addEventListener("gamepadconnected", () => {
    k || ((k = !0), p())
  })
}
function thumbs(t, A, S, q, V) {
  const k = new Map(),
    p = element("stick"),
    U = p.firstElementChild,
    I = (l, Q) => {
      const s = Math.hypot(l, Q),
        B = Math.min(1, 20 / (s || 1))
      U.style.transform = "translate(" + l * B + "px," + Q * B + "px)"
      const i = Math.max(5, s * 0.382683432365)
      for (const [Y, x] of [
        ["KeyW", -Q],
        ["KeyS", Q],
        ["KeyA", -l],
        ["KeyD", l],
      ])
        x > i ? t.add(Y) : t.delete(Y)
    }
  let K = 0
  const a = (l) => {
      if (l.pointerType === "mouse" || !A()) return
      l.preventDefault()
      const Q = l.target
      if (Q.closest("#subtitle")) {
        S().dialogue = ""
        return
      }
      if (Q.closest("#pause")) return V()
      if (Q.closest("#swapWeapon")) return S().switchWeapon()
      if (Q.closest(".weapon")) return S().weapon === "blade" ? S().switchWeapon() : S().load()
      const s = Q.closest("#guard")
        ? "guard"
        : Q.closest("#snap")
          ? "snap"
          : Q.closest("#secondary")
            ? "secondary"
            : Q.closest("#fire")
              ? "fire"
              : (prefs.mirror ? innerWidth - l.clientX : l.clientX) < innerWidth * 0.45
                ? "move"
                : "look"
      ;[...k.values()].some((B) => B.role === s) ||
        (k.set(l.pointerId, {
          role: s,
          started: performance.now(),
          downX: l.clientX,
          downY: l.clientY,
          x: l.clientX,
          y: l.clientY,
        }),
        Q.setPointerCapture(l.pointerId),
        s === "snap" && (K = window.setTimeout(() => wheel.begin(S(), l.clientX, l.clientY), 230)),
        s === "guard" && S().guard(true),
        s === "secondary" && S().action(),
        s === "fire" && (S().shoot(), element("fire").classList.add("down")),
        s === "move" &&
          (p.classList.add("drag"), (p.style.left = l.clientX + "px"), (p.style.top = l.clientY + "px")))
    },
    J = (l) => {
      const Q = k.get(l.pointerId)
      if (!Q || !A()) return
      const s = l.clientX - Q.x,
        B = l.clientY - Q.y
      if (Q.role === "snap") return wheel.move(s, B, !0)
      if (Q.role === "secondary" || Q.role === "dash") return
      if (Q.role === "guard" && performance.now() - Q.started <= 250 && !S().blade.dashCooldown) {
        const up = Q.downY - l.clientY
        if (up >= 23 && up > 1.15 * Math.abs(l.clientX - Q.downX)) {
          S().guard(false)
          S().dashSlash()
          Q.role = "dash"
          return
        }
        // Reserve the start of a vertical flick so wheelChoice doesn't also pitch the camera.
        if (up > Math.abs(l.clientX - Q.downX)) return
      }
      if (Q.role === "move") return I(s, B)
      const i = (2.55 / innerHeight) * (prefs.finger / 100)
      ;(q(s * i, B * i), (Q.x = l.clientX), (Q.y = l.clientY))
    },
    g = (l, Q = !1) => {
      const s = k.get(l)
      ;(s?.role === "snap" && (clearTimeout(K), wheel.open ? wheel.end(Q ? S() : void 0) : Q && S().snap()),
        s?.role === "move" && (I(0, 0), p.classList.remove("drag"), (p.style.left = p.style.top = "")),
        s?.role === "guard" && S().guard(false),
        s?.role === "fire" && element("fire").classList.remove("down"),
        k.delete(l))
    }
  ;(window.addEventListener("pointerdown", a), window.addEventListener("pointermove", J))
  for (const l of ["pointerup", "pointercancel", "lostpointercapture"])
    window.addEventListener(l, (Q) => g(Q.pointerId, l === "pointerup" && A()))
  return {
    clear() {
      for (const l of k.keys()) g(l)
    },
    fire() {
      for (const l of k.values()) if (l.role === "fire") return !0
      return !1
    },
  }
}
export {
  prefs,
  element,
  feedback,
  touch,
  thumbs,
  wheel,
  menu,
  save,
  enableSound,
  closeMenu,
  showChapters,
  text,
  updateHud,
  mute,
  bindMenu,
  startButton,
  remember,
  playEffects,
}
