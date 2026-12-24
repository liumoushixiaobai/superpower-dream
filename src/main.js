// Browser event boundary. All gameplay input is released on pause, blur and orientation change.
import {
  element,
  feedback,
  prefs,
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
} from "./ui.js"
import { chapters, createChapter } from "./chapters.js"
import { createMouseLook } from "./mouse.js"
import { MathUtils } from "three"
import { names, roles } from "./lands.js"
import { hands } from "./powers.js"
import { createView } from "./view.js"
const canvas = element("arena")
const challenges = [
  { hash: "#thunder-boss", chapter: 1 },
  { hash: "#fire-boss", chapter: 3 },
  { hash: "#mirror-boss", chapter: 4 },
].map(({ hash, chapter }) => {
  const { rooms, boss } = chapters[chapter]
  const checkpoint = rooms.length - 1
  return { hash, chapter, checkpoint, room: rooms[checkpoint].name, name: roles[boss] }
})
let challenge = challenges.find((entry) => entry.hash === location.hash)
let game = challenge
  ? createChapter(challenge.chapter, "replay", challenge.checkpoint, feedback)
  : createChapter(0, "story", 0, feedback)
let active = false,
  portrait = !1,
  held = !1,
  lastFrame = 0
const keys = new Set(),
  playing = () => active && !portrait,
  look = (t, A) => {
    game.shrine.match ||
      ((game.yaw -= t), (game.pitch = MathUtils.clamp(game.pitch - (prefs.invert ? -A : A), -1.25, 1.25)))
  },
  controls = touch ? thumbs(keys, playing, () => game, look, pause) : void 0
const mouse = createMouseLook(canvas, {
  pause,
  wheel,
  turn(dx, dy) {
    const sensitivity = prefs.mouse / 100
    look(dx * sensitivity, dy * sensitivity)
  },
})
function releaseInputs() {
  ;(game.guard?.(false), game.timing.clearInput(), (held = !1), wheel.end(), keys.clear(), controls?.clear())
}
function pause() {
  active = false
  releaseInputs()
  mouse.leave()
  menu(game.finished ? "result" : "pause", game)
}
function begin() {
  if (!draw || restoringHeading != null || portrait) {
    return
  }
  if (element("intro").dataset.mode === "title" && !challenge) {
    game = save.cleared
      ? createChapter(0, "plus", 0, feedback, true)
      : createChapter(save.chapter, "story", save.beat, feedback)
  } else if (game.finished) {
    retry()
  }
  enableSound()
  closeMenu()
  updateHud(game)
  active = true
  lastFrame = performance.now()
  canvas.focus()
  if (!touch || matchMedia("(pointer:fine)").matches) {
    mouse.enter()
  }
}
function checkOrientation() {
  const t = touch && innerHeight > innerWidth
  t !== portrait &&
    ((portrait = t),
    document.body.classList.toggle("upright", portrait),
    releaseInputs(),
    mute(portrait),
    (lastFrame = performance.now()))
}
checkOrientation()
window.addEventListener("resize", checkOrientation)
function retry() {
  const t = game.won && !challenge ? 0 : game.checkpoint
  const replayStory = !challenge && game.chapter === 4 && game.won
  game = createChapter(
    replayStory ? 0 : game.chapter,
    replayStory ? "replay" : game.mode,
    t,
    feedback,
    game.showAll || replayStory,
  )
}
function restart() {
  ;(retry(), releaseInputs(), active ? updateHud(game) : begin())
}
function launch(chapter, mode, entry) {
  releaseInputs()
  challenge = entry
  game = createChapter(chapter, mode, entry?.checkpoint ?? 0, feedback, mode === "replay" && !entry)
  element("intro").dataset.mode = "pause"
  begin()
}
bindMenu(begin, restart, () => {
  challenge = undefined
  ;((active = !1),
    releaseInputs(),
    (game = createChapter(0, "story", 0, feedback)),
    updateHud(game),
    menu("title", game),
    redraw())
})
element("tour").onclick = () => launch(0, "tour")
element("select").onclick = () => {
  const t = element("chapters")
  showChapters(true)
  t.textContent = ""
  function addChoice(label, choose) {
    const button = document.createElement("button")
    button.textContent = label
    button.onclick = choose
    t.append(button)
  }
  for (const [index, name] of names.entries()) {
    addChoice("0" + (index + 1) + "　" + name, () => launch(index, "replay"))
  }
  addChoice("独立试炼", () => launch(0, "trial"))
  for (const entry of challenges) {
    addChoice(entry.room + "　·　" + entry.name, () => launch(entry.chapter, "replay", entry))
  }
  addChoice("返回", () => {
    showChapters(false)
    startButton.focus()
  })
  t.querySelector("button").focus()
}
document.addEventListener("visibilitychange", () => {
  document.hidden && playing() && pause()
})
window.addEventListener("wheel", (t) => {
  !playing() ||
    wheel.open ||
    game.shrine.match ||
    (game.selected = 1 + ((game.selected - 1 + Math.sign(t.deltaY) + game.limit) % game.limit))
})
window.addEventListener("blur", () => {
  playing() && pause()
})
window.addEventListener("keydown", (t) => {
  if (!(t.defaultPrevented || portrait || !playing())) {
    if (t.code === "Tab") {
      ;(t.repeat || wheel.begin(game), t.preventDefault())
      return
    }
    if (t.repeat) {
      t.code === "Space" && t.preventDefault()
      return
    }
    if (t.code === "KeyT") return restart()
    if (t.code === "KeyV" || t.code === "KeyX") return game.switchWeapon()
    if ((t.code === "ShiftLeft" || t.code === "ShiftRight") && game.weapon === "blade")
      return game.dashSlash()
    if (t.code === "KeyC") return game.guard(true)
    if (/^(Digit|Numpad)[1-5]$/.test(t.code)) {
      const A = Number(t.code.slice(-1))
      if (game.shrine.match) {
        const S = hands[A - 1]
        S && game.shrine.match.choose(S)
      } else game.change(A)
      return
    }
    if (t.code === "KeyF") return game.change(game.prior)
    if ((t.code === "Enter" && (game.dialogue = ""), t.code === (prefs.swap ? "KeyE" : "KeyQ")))
      return game.action()
    if (t.code === (prefs.swap ? "KeyQ" : "KeyE")) return game.snap()
    switch ((keys.add(t.code), t.code)) {
      case "Escape":
      case "KeyP":
        pause()
        break
      case "KeyR":
        game.load()
        break
      case "Space":
        ;(t.preventDefault(), game.shoot())
        break
    }
  }
})
window.addEventListener("keyup", (t) => {
  if (t.code === "KeyC") game.guard(false)
  ;(keys.delete(t.code), playing() && t.code === "Tab" && wheel.end(game))
})
canvas.addEventListener("contextmenu", (t) => t.preventDefault())
canvas.addEventListener("mousedown", (t) => {
  !playing() ||
    game.shrine.match ||
    (t.button === 1
      ? (t.preventDefault(), game.guard(true))
      : t.button === 0
        ? ((held = !0), game.shoot())
        : t.button === 2 && game.snap())
})
window.addEventListener("mouseup", (t) => {
  if (t.button === 1) game.guard(false)
  t.button || (held = !1)
})
let draw, restoringHeading
// Menu scenes only repaint on entry, viewport changes and context restoration.
function redraw() {
  if (!draw || restoringHeading != null) return
  const intro = element("intro")
  const title = !intro.hidden && intro.dataset.mode === "title" && element("chapters").hidden
  draw(game, { showViewmodel: !title })
}
try {
  let t = function (A) {
    if ((requestAnimationFrame(t), !playing())) return
    const S = MathUtils.clamp((A - lastFrame) * 0.001, 0, 0.1)
    mouse.advance(S)
    if (
      ((lastFrame = A),
      game.shrine.match && ((held = !1), keys.delete("Space")),
      game.weapon !== "blade" &&
        prefs.assist &&
        !game.shrine.match &&
        game.mode !== "trial" &&
        (held || controls?.fire() || keys.has("Space")))
    ) {
      const V = game.aim,
        k = game.enemies.find((p) => p.health && p.p.clone().sub(game.eye).normalize().dot(V) > 0.984)
      if (k) {
        let target = k.p
        if (k.ray?.vulnerable) {
          target = k.ray.core
        } else if (k.stag?.open) {
          target = k.stag.bell
        }
        const p = target.clone().sub(game.eye),
          U = Math.atan2(-p.x, -p.z) - game.yaw
        ;((game.yaw += Math.sin(U) * Math.min(0.48, S * 13)),
          (game.pitch += (Math.atan2(p.y, Math.hypot(p.x, p.z)) - game.pitch) * Math.min(0.48, S * 13)))
      }
    }
    const q = game.checkpoint
    ;(game.advance(S, keys, held || keys.has("Space") || !!controls?.fire()),
      game.mode === "story" && q !== game.checkpoint && remember(game.chapter, game.checkpoint),
      game.won &&
        game.chapter < 4 &&
        game.mode !== "trial" &&
        game.mode !== "replay" &&
        (releaseInputs(),
        (game = createChapter(game.chapter + 1, game.mode, 0, feedback, game.showAll)),
        game.mode === "story" && remember(game.chapter, 0),
        (lastFrame = performance.now())),
      game.chapter === 4 && game.won && game.mode === "story" && remember(0, 0, !0))
    ;(playEffects(game),
      (game.soundFX.length = 0),
      (game.sounds.length = 0),
      draw(game),
      updateHud(game),
      game.finished && pause())
  }
  ;(canvas.addEventListener("webglcontextlost", (A) => {
    A.preventDefault()
    if (!draw) return
    if (active) pause()
    restoringHeading = element("heading").textContent
    text("heading", "画面恢复中")
    element("hud").inert = true
  }),
    canvas.addEventListener("webglcontextrestored", () => {
      // Wait for the renderer to rebuild its GPU state before drawing a paused frame.
      requestAnimationFrame(() => {
        if (!draw) return
        if (restoringHeading != null) text("heading", restoringHeading)
        restoringHeading = null
        redraw()
        element("hud").inert = false
      })
    }),
    (draw = createView(canvas)),
    updateHud(game),
    (startButton.disabled = !1),
    menu("title", game),
    redraw(),
    window.addEventListener("resolution", redraw),
    window.addEventListener("resize", redraw),
    requestAnimationFrame(t))
  if (challenge) {
    text("heading", challenge.name)
    startButton.lastElementChild.textContent = "进入" + challenge.room
  }
  // The chapter picker and help/settings sheets retain their original backdrop.
  const sheets = new MutationObserver(() => {
    if (!active && element("intro").dataset.mode === "title") redraw()
  })
  for (const id of ["intro", "chapters"]) sheets.observe(element(id), { attributeFilter: ["hidden"] })
} catch (error) {
  console.error(error)
  draw = null
  startButton.disabled = true
  element("intro").dataset.mode = "error"
  startButton.parentElement.hidden = true
  text("heading", "场景加载失败")
  element("eyebrow").hidden = false
  text("eyebrow", "请使用开启硬件加速并支持三维渲染的浏览器。")
}
export {}
