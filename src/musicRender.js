import { seed } from "./random.js"
import { arrangeBar, barCount } from "./score.js"

export const musicRate = 24000
const tau = 2 * Math.PI
const bank = new Map()

// A small sampler. The second partial in each pair is its relative level.
// Slightly detuned ranks, inharmonic tines and breath distinguish the leads.
const tones = {
  keys: {
    root: 69,
    attack: 0.004,
    decay: 0.81,
    partials: [
      [1, 1],
      [1.003, 0.42],
      [2, 0.48],
      [3.005, 0.24],
      [5.02, 0.16],
      [7.08, 0.14],
    ],
  },
  glass: {
    root: 72,
    attack: 0.012,
    decay: 0.63,
    partials: [
      [1, 0.7],
      [0.998, 0.38],
      [2.01, 0.22],
      [3.97, 0.15],
      [5.43, 0.1],
    ],
  },
  wood: {
    root: 60,
    attack: 0.002,
    decay: 0.21,
    partials: [
      [1, 1.5],
      [3.97, 0.76],
      [9.1, 0.33],
    ],
  },
  pluck: {
    root: 65,
    attack: 0.002,
    decay: 0.49,
    partials: [
      [1, 1.1],
      [2, 0.44],
      [2.999, 0.6],
      [4.01, 0.31],
      [5, 0.25],
      [7, 0.2],
      [9, 0.3],
      [11, 0.18],
    ],
  },
  strings: {
    root: 60,
    attack: 0.095,
    decay: 5,
    partials: [
      [1, 0.73],
      [1.008, 0.32],
      [0.994, 0.43],
      [2, 0.32],
      [1.99, 0.25],
      [3.01, 0.31],
      [4, 0.17],
      [5.02, 0.19],
      [5.98, 0.13],
      [7, 0.1],
      [9.05, 0.07],
    ],
  },
  pipes: {
    root: 65,
    attack: 0.026,
    decay: 6,
    partials: [
      [1, 0.79],
      [1.003, 0.18],
      [2, 0.42],
      [2.996, 0.22],
      [4, 0.19],
      [6, 0.08],
    ],
  },
  flute: {
    root: 76,
    attack: 0.04,
    decay: 2.6,
    partials: [
      [1, 0.87],
      [2, 0.26],
      [3, 0.08],
      [4, 0.036],
    ],
  },
  brass: {
    root: 60,
    attack: 0.065,
    decay: 2.7,
    partials: [
      [1, 0.9],
      [2, 0.49],
      [2.01, 0.29],
      [3, 0.39],
      [3.99, 0.32],
      [5, 0.18],
      [6.02, 0.11],
    ],
  },
  bass: {
    root: 38,
    attack: 0.009,
    decay: 1.75,
    partials: [
      [1, 1],
      [2, 0.46],
      [3, 0.21],
      [4, 0.17],
      [5, 0.1],
    ],
  },
}

function makeTone(name, tone) {
  const hz = 440 * 2 ** ((tone.root - 69) / 12)
  const samples = new Float32Array(Math.ceil(musicRate * Math.min(4, 6 * tone.decay)))
  const reed = name === "flute"
  const noise = seed(392)
  const vibrato = reed ? 0.4 : 0.075
  for (const [ratio, amplitude] of tone.partials) {
    const decay = Math.exp(-(1 + (ratio - 1) * 0.42) / (musicRate * tone.decay))
    const increment = (tau * hz * ratio) / musicRate
    let level = amplitude
    let phase = 0
    for (let i = 0; i < samples.length; i++) {
      samples[i] += level * Math.sin(phase)
      phase += increment
      level *= decay
    }
  }
  // Read backwards so the fractional pitch modulation uses the original waveform.
  let breath = 0
  for (let i = samples.length - 1; i >= 0; i--) {
    const t = i / musicRate
    const offset = vibrato * Math.sin(32 * t) * Math.min(t * 3, 1)
    const position = Math.max(0, i - ((vibrato + offset) * musicRate) / (tau * hz))
    const index = Math.floor(position)
    const next = samples[Math.min(index + 1, samples.length - 1)]
    const value = samples[index] + (next - samples[index]) * (position - index)
    const attack = Math.min(t / tone.attack, 1)
    breath = 0.74 * breath + (noise() - 0.5) * 0.26
    samples[i] = attack * (value + (reed ? 0.22 * breath : 0))
  }
  return samples
}

function makeDrum(name) {
  const noise = seed(741)
  const length = name === "swell" ? 1 : 0.85
  const samples = new Float32Array(musicRate * length)
  let low = 0
  let previous = 0
  for (let i = 0; i < samples.length; i++) {
    const t = i / musicRate
    const sample = noise() * 2 - 1
    low += 0.32 * (sample - low)
    const high = sample - previous
    previous = sample
    switch (name) {
      case "kick":
        samples[i] =
          1.62 * Math.tanh(1.6 * Math.sin(tau * (51 * t + 2.6 * (1 - Math.exp(-43 * t))))) * Math.exp(-9 * t) +
          0.48 * high * Math.exp(-340 * t)
        break
      case "drum":
        samples[i] =
          (Math.sin(tau * (92 * t - 0.93 * Math.exp(-26 * t))) +
            0.51 * Math.sin(tau * 143 * t) +
            0.53 * Math.sin(tau * 65 * t)) *
            Math.exp(-6 * t) +
          low * Math.exp(-37 * t)
        break
      case "snare":
        samples[i] =
          (1.5 * low + 0.3 * sample) * Math.exp(-15 * t) +
          Math.sin(tau * (172 * t - 0.5 * Math.exp(-55 * t))) * Math.exp(-23 * t)
        break
      case "hat":
        samples[i] = high * Math.exp(-39 * t)
        break
      case "swell":
        samples[i] = (sample - low) * t ** 2 * Math.min(1, (1 - t) * 18)
        break
    }
    samples[i] *= Math.min(1, t * 1000)
  }
  return samples
}

function instrument(name) {
  if (!bank.has(name)) {
    const tone = tones[name]
    bank.set(name, tone ? makeTone(name, tone) : makeDrum(name))
  }
  return bank.get(name)
}

function mixNote(left, right, start, duration, name, pitch, level, pan) {
  const sample = instrument(name)
  const rate = 2 ** ((pitch - (tones[name]?.root ?? 60)) / 12)
  const release = Math.floor(musicRate * (name === "bass" ? 0.045 : 0.22))
  const count = Math.min(duration + release, Math.floor((sample.length - 1) / rate))
  const gainLeft = level * Math.sqrt(1 - pan)
  const gainRight = level * Math.sqrt(1 + pan)
  let position = (start + left.length) % left.length
  for (let i = 0; i < count; i++) {
    const cursor = i * rate
    const index = Math.floor(cursor)
    const value = sample[index] + (sample[index + 1] - sample[index]) * (cursor - index)
    const fade = Math.min(1, (count - i) / release)
    left[position] += value * gainLeft * fade
    right[position] += value * gainRight * fade
    position++
    if (position === left.length) {
      position = 0
    }
  }
}

// Prime the feedback lines with the tail of the song so that the reverberation
// is already ringing on the first sample of the loop.
function ambience(dry, wet, delay, feedback, amount) {
  const line = new Float32Array(delay)
  let head = 0
  let damp = 0
  for (let i = -2 * musicRate; i < dry.length; i++) {
    const input = dry[i < 0 ? dry.length + i : i]
    damp += (line[head] - damp) * 0.53
    line[head] = input + damp * feedback
    if (i >= 0) {
      wet[i] += damp * amount
    }
    head++
    if (head === delay) {
      head = 0
    }
  }
}

// Yield between bars and delay passes to keep input responsive on phones.
// Only the finished stereo loop is played by the real-time audio graph.
export function* renderMusic(score, left, right) {
  const eighth = (30 * musicRate) / score.bpm
  const steps = score.arpeggio.length
  for (const name of new Set([score.pad, score.lead, score.pulse, "bass", "keys", "glass", "strings"])) {
    instrument(name)
    yield
  }
  for (let bar = 0; bar < barCount; bar++) {
    arrangeBar(score, bar, (name, pitch, offset, length, level, pan) => {
      const start = Math.round((bar * steps + offset) * eighth)
      mixNote(left, right, start, Math.round(length * eighth), name, pitch, level, pan)
    })
    yield
  }
  const wet = new Float32Array(left.length)
  for (const [channel, delays] of [
    [left, [743, 1093, 1367]],
    [right, [853, 997, 1523]],
  ]) {
    wet.fill(0)
    for (const delay of delays) {
      ambience(channel, wet, delay, 0.76, 0.105)
      yield
    }
    ambience(channel, wet, Math.round(eighth * 1.5), 0.37, 0.17)
    yield
    for (let i = 0; i < channel.length; i++) {
      channel[i] += wet[i]
    }
    yield
  }
  let power = 0
  for (let i = 0; i < left.length; i++) {
    power += left[i] ** 2 + right[i] ** 2
  }
  const gain = 0.095 / Math.sqrt(power / (2 * left.length))
  for (const channel of [left, right]) {
    yield
    for (let i = 0; i < channel.length; i++) {
      channel[i] *= gain
    }
  }
}

export function musicFrames(score) {
  return Math.round((30 * musicRate * barCount * score.arpeggio.length) / score.bpm)
}
