// All times in the sheet are in seconds on the unpadded PCM timeline.
import { packs } from "./audio.js"
import { Music } from "./music.js"
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const random = (lo, hi) => lo + Math.random() * (hi - lo)
const compact = typeof MOBILE !== "undefined" && MOBILE
const roomTime = [1.14, 1.52, 0.55, 0.38, 1.92]
const returns = [0.19, 0.23, 0.09, 0.065, 0.27]
const ramp = (param, to, now, tau = 0.018) => param.setTargetAtTime(to, now, tau)

// Finite stereo room responses. Only the sends from real samples excite these.
function impulse(ctx, chapter) {
  const sr = ctx.sampleRate
  const n = Math.round(sr * roomTime[chapter])
  const buf = ctx.createBuffer(2, n, sr)
  for (let ch = 0; ch < 2; ch++) {
    const a = buf.getChannelData(ch)
    let scatter = 0,
      seed = 61 + ch
    for (let i = Math.floor(sr * 0.032); i < n; i++) {
      seed = Math.imul(seed, 16807) >>> 0
      scatter = scatter * 0.69 + (seed / 2147483648 - 1) * 0.31
      a[i] = ((scatter * Math.exp((-6.9 * i) / n)) / Math.sqrt(n)) * 8
    }
    for (let k = 0; k < 5; k++) {
      const delay = 0.013 + 0.009 * k + 0.003 * ch + 0.003 * Math.sin(k + chapter * 3)
      a[Math.floor(sr * delay)] += (k % 2 ? -0.48 : 0.48) / (1 + k)
    }
  }
  return buf
}

const samples = new Map()
let preload
// Decode on the title screen, before the first gameplay tap. The silent
// offline decoder does not start the hardware or play anything on its own.
export function warmBank() {
  if (preload) return
  try {
    const decoder = new OfflineAudioContext(1, 1, compact ? 32000 : 48000)
    preload = packs.map((pack) => decode(decoder, pack).catch(() => false))
  } catch {
    /* A gesture can still unlock the live decoder. */
  }
}
async function decode(ctx, { data, sheet, duration, anchor }) {
  let bytes
  if (Uint8Array.fromBase64) bytes = Uint8Array.fromBase64(data)
  else {
    const text = atob(data)
    bytes = new Uint8Array(text.length)
    for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i)
  }
  const buffer = await new Promise((resolve, reject) => ctx.decodeAudioData(bytes.buffer, resolve, reject))
  // Safari and Chromium differ in whether they honour gapless MP3 delay.
  // A copy of a real click in the guard band is never played.
  const a = buffer.getChannelData(0)
  let peak = 0
  for (let i = 0; i < buffer.sampleRate * 0.095; i++) if (Math.abs(a[i]) > Math.abs(a[peak])) peak = i
  const offset = peak / buffer.sampleRate - anchor
  if (Math.abs(offset) > 0.05 || buffer.duration + 0.01 < duration + offset)
    throw Error("Invalid sample bank timing")
  for (const [name, cuts] of Object.entries(sheet)) {
    samples.set(
      name,
      cuts.map(([t, len]) => ({ buffer, start: t + offset, len })),
    )
  }
  return true
}

export class Mixer {
  constructor(ctx, prefs) {
    this.ctx = ctx
    this.prefs = prefs
    this.samples = samples
    this.voices = new Set()
    this.last = new Map()
    this.loops = new Map()
    this.capacity = compact ? 26 : 38
    this.bus = {}
    this.master = ctx.createGain()
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -9
    limiter.knee.value = 5
    limiter.ratio.value = 12
    limiter.attack.value = 0.002
    limiter.release.value = 0.14
    const ceiling = ctx.createWaveShaper()
    ceiling.curve = Float32Array.from({ length: 4097 }, (_, i) => {
      const x = i / 2048 - 1
      return 0.89 * Math.tanh(1.25 * x)
    })
    this.master.connect(limiter).connect(ceiling).connect(ctx.destination)
    this.roomGain = ctx.createGain()
    this.roomGain.connect(this.master)
    this.duck = ctx.createGain()
    this.duck.connect(this.master)
    for (const name of ["player", "enemy", "ambience", "ui", "music"]) {
      const bus = (this.bus[name] = ctx.createGain())
      bus.connect(name === "ambience" ? this.duck : this.master)
    }
    this.music = new Music(ctx, this.bus.music)
    this.levels(true)
    this.ready = Promise.all(
      packs.map(async (pack, i) => {
        if (!(await preload?.[i])) await decode(ctx, pack)
      }),
    )
  }
  get now() {
    return this.ctx.currentTime
  }
  levels(first = false) {
    const set = (node, gain) => {
      // The options sheet pauses combat. On idle browser audio buses a
      // target ramp may not advance until the next transient is audible.
      if (first) node.gain.value = gain
      else node.gain.setValueAtTime(gain, this.now)
    }
    const p = this.prefs
    set(this.master, p.master / 100)
    set(this.bus.player, p.effects / 100)
    set(this.bus.enemy, p.effects / 100)
    set(this.bus.ambience, p.ambience / 100)
    set(this.bus.ui, p.ui / 100)
    set(this.bus.music, p.music / 100)
  }
  scene(g) {
    this.game = g
    if (this.chapter !== g.chapter) this.resetRoom(g.chapter)
    this.nextSpace = 0
  }
  resetRoom(chapter) {
    this.chapter = chapter
    if (this.room) {
      this.bus.player.disconnect(this.room)
      this.bus.enemy.disconnect(this.room)
      this.room.disconnect()
    }
    this.room = this.ctx.createConvolver()
    this.room.normalize = false
    this.room.buffer = impulse(this.ctx, chapter)
    this.room.connect(this.roomGain)
    this.bus.player.connect(this.room)
    this.bus.enemy.connect(this.room)
    this.roomGain.gain.value = returns[chapter]
  }
  hush(seconds = 0.24) {
    this.until = this.now + seconds
    ramp(this.duck.gain, 0.07, this.now, 0.007)
  }
  stop(v, fade = 0.012) {
    if (!this.voices.delete(v)) return
    if (v.key && this.loops.get(v.key) === v) this.loops.delete(v.key)
    const t = this.now
    v.out.gain.cancelScheduledValues(t)
    ramp(v.out.gain, 0, t, fade * 0.22)
    v.source.stop(t + fade)
  }
  clear(fade) {
    for (const v of this.voices) if (v.bus !== "ui") this.stop(v, fade)
    ramp(this.roomGain.gain, 0, this.now, 0.005)
    this.until = 0
    this.duck.gain.setValueAtTime(1, this.now)
  }
  position(v, initial) {
    const g = this.game,
      d = v.point.clone().sub(g.eye)
    const r = d.length()
    if (r > 0.001) d.divideScalar(r)
    const pan = d.x * Math.cos(g.yaw) - d.z * Math.sin(g.yaw)
    const rear = Math.max(0, -d.dot(g.aim))
    const blocked = !g.classic && r > 2 && g.trace(g.eye, d, r).distance < r - 0.5
    const amplitude = ((blocked ? 0.52 : 1) * (1 - 0.19 * rear)) / (1 + Math.max(0, r - 2.8) * v.rolloff)
    const cutoff = Math.min(
      v.hz,
      blocked ? 1250 : 18500 / (1 + r * 0.025 + rear * 1.8 + Math.abs(d.y) * 0.46),
    )
    const set = (param, val) => {
      if (initial) param.value = val
      else ramp(param, val, this.now, 0.025)
    }
    if (v.pan) set(v.pan.pan, clamp(pan * 0.95, -1, 1))
    set(v.distance.gain, amplitude)
    set(v.filter.frequency, cutoff)
  }
  tick(g) {
    const t = this.now
    if (t < this.nextSpace) return
    this.nextSpace = t + (compact ? 0.064 : 0.042)
    let threats = 0
    for (const v of this.voices) {
      if (v.bus === "enemy" && v.priority >= 5) threats++
      if (v.point) this.position(v, false)
    }
    if (this.prefs.master && this.prefs.music) {
      this.music.update(g, threats, this.until > t)
    }
    if (!(this.until > t))
      ramp(this.duck.gain, g.shrine.match ? 0.6 : g.slow ? 0.085 : 1 / (1 + threats * 0.21), t, 0.11)
    const mix = g.shrine.match ? 0.29 : returns[g.chapter] * (0.86 + 0.19 * Math.cos(g.eye.z * 0.49))
    ramp(this.roomGain.gain, mix, t, 0.085)
  }
  play(name, level, options = {}) {
    const {
      bus = "player",
      point,
      priority = 5,
      delay = 0,
      rate = 1,
      pan = 0,
      endPan,
      key,
      hz = 20000,
      rolloff = 0.093,
      scatter = 0.048,
      span,
      fade = 0.24,
    } = options
    const cuts = this.samples.get(name)
    if (!cuts || !level) return
    const ctx = this.ctx,
      t = ctx.currentTime,
      when = t + delay
    if (!key && this.game?.slow && (bus === "ambience" || (bus === "enemy" && priority < 7))) level *= 0.23
    let same = 0,
      count = 0,
      weakest,
      oldest
    for (const v of this.voices) {
      if (v.key) continue
      if (v.name === name) {
        same++
        oldest ??= v
      }
      if (v.bus === bus) count++
      if (!weakest || v.priority < weakest.priority) weakest = v
    }
    if (!key) {
      if (same >= (priority >= 7 ? 4 : 3)) {
        if (oldest.priority > priority) return
        this.stop(oldest)
      } else if (bus === "enemy" && count >= (compact ? 10 : 16) && priority < 5) return
    }
    if (this.voices.size >= this.capacity) {
      if (!weakest || (!key && weakest.priority > priority)) return
      this.stop(weakest)
    }
    const prev = this.last.get(name)
    let take = Math.floor(Math.random() * cuts.length)
    if (take === prev) take = (take + 1 + Math.floor(Math.random() * (cuts.length - 1))) % cuts.length
    this.last.set(name, take)
    const { buffer, start, len } = cuts[take]
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = rate * random(1 - scatter, 1 + scatter)
    const out = ctx.createGain()
    const v = { name, source, out, bus, point, priority, key, hz, rolloff, take }
    let dest = source
    if (point || hz < 19000) {
      v.filter = ctx.createBiquadFilter()
      v.filter.frequency.value = Math.min(hz, ctx.sampleRate * 0.49)
      v.filter.Q.value = -3
      dest = dest.connect(v.filter)
    }
    if (point) dest = dest.connect((v.distance = ctx.createGain()))
    if (ctx.createStereoPanner && (point || pan || endPan != null)) {
      v.pan = ctx.createStereoPanner()
      if (!point) v.pan.pan.setValueAtTime(pan, when)
      if (endPan != null && !point)
        v.pan.pan.linearRampToValueAtTime(endPan, when + Math.min(0.23, len / rate))
      dest = dest.connect(v.pan)
    }
    if (point) this.position(v, true)
    dest.connect(out).connect(this.bus[bus])
    this.voices.add(v)
    source.onended = () => {
      this.voices.delete(v)
      source.disconnect()
      out.disconnect()
    }
    const gain = level * random(0.93, 1.035)
    if (key) {
      this.loops.set(key, v)
      source.loop = true
      source.loopStart = start
      source.loopEnd = start + len
      out.gain.value = 0
      ramp(out.gain, gain, t, fade * 0.25)
      source.start(when, start + random(0, len * 0.8))
    } else {
      const length = Math.min(span || len, len)
      out.gain.value = gain
      if (length < len) {
        const end = when + length / source.playbackRate.value
        out.gain.setValueAtTime(gain, end - Math.min(0.065, (end - when) * 0.3))
        out.gain.linearRampToValueAtTime(0, end)
      }
      source.start(when, start, length)
    }
    return v
  }
  bed(key, name, level, options = {}) {
    const old = this.loops.get(key)
    if (old && old.name !== name) this.stop(old, options.fade || 0.31)
    if (!name) return
    if (old?.name !== name) return this.play(name, level, { bus: "ambience", ...options, key, scatter: 0 })
    if (old.level !== level) {
      ramp(old.out.gain, level, this.now, 0.08)
      old.level = level
    }
    const rate = options.rate || 1
    if (old.rate !== rate) {
      ramp(old.source.playbackRate, rate, this.now, 0.09)
      old.rate = rate
    }
  }
}
