import { chapterMusic, bossMusic } from "./score.js"
import { musicFrames, musicRate, renderMusic } from "./musicRender.js"

export function scoreFor(game) {
  // Between mirror phases the old opponent is gone for 1.1 seconds.
  let role = game.boss?.role
  if (!role && game.finale) {
    const next = game.section?.waves[game.wave]
    if (next?.boss) {
      role = next.role
    }
  }
  return bossMusic[role] ?? chapterMusic[game.chapter]
}

export class Music {
  constructor(context, output) {
    this.context = context
    this.dynamics = context.createGain()
    this.dynamics.connect(output)
    this.offset = 0
  }

  update(game, threats, hushed) {
    let level = 1 / (1 + threats * 0.09)
    if (hushed || game.shrine.match) {
      level = 0.32
    } else if (game.slow) {
      level *= 0.64
    }
    if (game.passed || game.leaving) {
      level *= 0.48
    }
    if (game.boss?.stag?.rebirth) {
      level = 0
    }
    this.dynamics.gain.setTargetAtTime(level, this.context.currentTime, hushed ? 0.025 : 0.14)

    const score = scoreFor(game)
    if (this.game === game && this.requested === score) {
      return
    }
    if (this.game !== game || this.score !== score) {
      this.offset = 0
    }
    this.game = game
    clearTimeout(this.timer)
    this.requested = score
    if (score === this.score) {
      this.play()
      return
    }
    this.prepare(score)
  }

  // Keep the previous cue audible until the new loop is ready. Dropping a
  // pending request on pause or retry prevents a late start behind the menu.
  prepare(score) {
    const buffer = this.context.createBuffer(2, musicFrames(score), musicRate)
    const render = renderMusic(score, buffer.getChannelData(0), buffer.getChannelData(1))
    const next = () => {
      const deadline = performance.now() + 4
      do {
        if (render.next().done) {
          this.buffer = buffer
          this.score = score
          this.play()
          return
        }
      } while (performance.now() < deadline)
      this.timer = setTimeout(next, 0)
    }
    this.timer = setTimeout(next, 0)
  }

  play() {
    const ctx = this.context
    const now = ctx.currentTime
    const fade = this.voice ? 0.68 : 0.12
    this.stop(fade)
    const source = ctx.createBufferSource()
    const out = ctx.createGain()
    source.buffer = this.buffer
    source.loop = true
    source.connect(out).connect(this.dynamics)
    out.gain.setValueAtTime(0, now)
    out.gain.linearRampToValueAtTime(1, now + fade)
    source.onended = () => {
      source.disconnect()
      out.disconnect()
    }
    source.start(now, this.offset)
    this.voice = { source, out, start: now - this.offset }
  }

  stop(fade) {
    if (!this.voice) {
      return
    }
    const { source, out } = this.voice
    const now = this.context.currentTime
    const level = out.gain.value
    out.gain.cancelScheduledValues(now)
    out.gain.setValueAtTime(level, now)
    out.gain.linearRampToValueAtTime(0, now + fade)
    source.stop(now + fade)
    this.voice = null
  }

  pause() {
    clearTimeout(this.timer)
    this.requested = null
    // Silence both sides if the pause lands inside a crossfade.
    this.dynamics.gain.setTargetAtTime(0, this.context.currentTime, 0.01)
    if (this.voice) {
      this.offset = (this.context.currentTime - this.voice.start) % this.buffer.duration
      this.stop(0.055)
    }
  }
}
