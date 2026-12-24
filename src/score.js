// Eight-bar phrases in MIDI pitches. Each row pairs a bass + three chord
// tones with the lead on an eighth-note grid. Zero lets the last note ring.
const tide = {
  bpm: 94, lead: "keys", pulse: "glass", pad: "strings", groove: "tide",
  arpeggio: [1, 3, 2, 4, 3, 2, 4, 3],
  bars: [
    [[38, 53, 60, 64], [74, 0, 81, 0, 79, 77, 0, 0]],
    [[34, 53, 57, 62], [72, 0, 0, 74, 0, 69, 0, 0]],
    [[41, 53, 57, 60], [0, 69, 72, 0, 77, 0, 76, 0]],
    [[36, 52, 55, 62], [74, 0, 0, 0, 0, 72, 76, 79]],
    [[43, 53, 58, 62], [81, 0, 82, 0, 81, 0, 77, 0]],
    [[38, 53, 57, 64], [76, 77, 0, 74, 0, 0, 0, 0]],
    [[34, 53, 60, 62], [0, 70, 74, 0, 77, 0, 72, 0]],
    [[36, 55, 60, 64], [67, 0, 0, 0, 72, 0, 76, 0]],
  ],
}

const organ = {
  bpm: 124, lead: "pipes", pulse: "pluck", pad: "pipes", groove: "current",
  arpeggio: [1, 2, 1, 4, 1, 2, 3, 2],
  bars: [
    [[40, 52, 59, 67], [71, 0, 0, 76, 0, 78, 79, 0]],
    [[40, 54, 59, 66], [78, 0, 0, 74, 76, 0, 71, 0]],
    [[36, 52, 59, 64], [67, 0, 0, 71, 0, 74, 0, 76]],
    [[38, 54, 57, 62], [69, 0, 0, 0, 0, 0, 66, 69]],
    [[33, 52, 57, 60], [72, 0, 0, 71, 0, 72, 76, 0]],
    [[36, 55, 59, 64], [79, 0, 0, 78, 0, 74, 71, 0]],
    [[38, 54, 57, 64], [69, 0, 74, 0, 78, 0, 81, 0]],
    [[35, 54, 59, 63], [78, 0, 0, 75, 0, 0, 0, 0]],
  ],
}

const canopy = {
  bpm: 148, lead: "flute", pulse: "wood", pad: "strings", groove: "leaves",
  arpeggio: [1, 2, 4, 3, 2, 4],
  bars: [
    [[36, 55, 59, 64], [76, 79, 83, 0, 81, 0]],
    [[43, 55, 59, 62], [79, 0, 0, 74, 0, 0]],
    [[38, 54, 57, 64], [0, 69, 74, 76, 0, 78]],
    [[40, 55, 59, 64], [79, 0, 0, 0, 0, 0]],
    [[33, 55, 60, 64], [81, 0, 84, 83, 81, 0]],
    [[35, 54, 59, 62], [79, 0, 0, 78, 0, 74]],
    [[36, 55, 60, 64], [76, 0, 79, 74, 0, 71]],
    [[38, 54, 57, 62], [69, 0, 0, 0, 71, 74]],
  ],
}

const temple = {
  bpm: 112, lead: "pluck", pulse: "wood", pad: "strings", groove: "snow",
  arpeggio: [1, 3, 2, 3, 4, 3, 2, 3],
  bars: [
    [[33, 52, 57, 64], [69, 0, 76, 0, 77, 76, 72, 0]],
    [[41, 53, 57, 60], [69, 0, 0, 65, 0, 0, 0, 0]],
    [[38, 53, 57, 62], [0, 69, 74, 0, 77, 0, 81, 0]],
    [[40, 52, 59, 65], [77, 76, 0, 71, 0, 0, 0, 0]],
    [[33, 52, 57, 60], [81, 0, 0, 84, 0, 83, 81, 0]],
    [[31, 55, 60, 64], [79, 0, 76, 0, 72, 0, 0, 0]],
    [[41, 53, 60, 64], [77, 0, 0, 76, 72, 69, 0, 0]],
    [[40, 52, 59, 68], [71, 0, 0, 0, 68, 0, 0, 0]],
  ],
}

const sea = {
  bpm: 88, lead: "glass", pulse: "keys", pad: "strings", groove: "mirror",
  arpeggio: [3, 2, 4, 2, 3, 1, 2, 3],
  bars: [
    [[34, 53, 57, 62], [77, 0, 79, 81, 0, 0, 74, 0]],
    [[36, 52, 55, 62], [76, 0, 0, 0, 72, 0, 67, 0]],
    [[38, 53, 57, 64], [69, 0, 0, 72, 74, 0, 0, 0]],
    [[33, 52, 57, 60], [0, 0, 0, 0, 0, 0, 76, 0]],
    [[31, 53, 58, 62], [79, 0, 82, 0, 81, 0, 77, 0]],
    [[34, 53, 60, 62], [74, 0, 0, 77, 0, 0, 0, 0]],
    [[41, 53, 57, 60], [72, 0, 0, 69, 0, 0, 65, 0]],
    [[36, 52, 55, 62], [67, 0, 0, 0, 0, 72, 74, 76]],
  ],
}

const ray = {
  bpm: 146, lead: "brass", pulse: "pipes", pad: "strings", groove: "storm",
  arpeggio: [1, 1, 3, 2, 1, 4, 3, 2],
  bars: [
    [[40, 52, 59, 64], [64, 0, 0, 71, 0, 72, 71, 0]],
    [[40, 53, 57, 60], [65, 0, 0, 0, 0, 69, 72, 0]],
    [[36, 52, 55, 59], [71, 0, 0, 67, 0, 64, 0, 0]],
    [[35, 51, 54, 59], [63, 0, 0, 0, 0, 0, 66, 0]],
    [[40, 52, 55, 59], [64, 0, 71, 0, 76, 0, 0, 0]],
    [[38, 54, 57, 62], [78, 0, 0, 74, 0, 69, 0, 0]],
    [[36, 52, 55, 60], [72, 0, 0, 76, 0, 79, 0, 0]],
    [[35, 51, 59, 66], [78, 0, 0, 75, 0, 0, 0, 0]],
  ],
}

const stag = {
  bpm: 156, lead: "flute", pulse: "pluck", pad: "brass", groove: "hunt",
  arpeggio: [1, 3, 2, 1, 4, 3],
  bars: [
    [[33, 52, 57, 60], [81, 0, 0, 76, 77, 76]],
    [[33, 53, 58, 62], [74, 0, 70, 0, 0, 0]],
    [[41, 53, 57, 60], [0, 69, 72, 77, 0, 76]],
    [[40, 52, 59, 68], [71, 0, 0, 0, 0, 0]],
    [[38, 53, 57, 62], [74, 0, 77, 81, 0, 84]],
    [[34, 53, 58, 62], [82, 0, 81, 77, 0, 0]],
    [[33, 52, 57, 60], [76, 0, 0, 72, 0, 69]],
    [[40, 52, 59, 68], [68, 0, 0, 0, 71, 76]],
  ],
}

// The rival answers the observatory's opening D–A–G–F in a minor march.
const duel = {
  bpm: 136, lead: "keys", pulse: "strings", pad: "brass", groove: "duel",
  arpeggio: [1, 3, 2, 1, 4, 2, 3, 2],
  bars: [
    [[38, 53, 57, 62], [74, 0, 81, 0, 79, 77, 0, 0]],
    [[33, 52, 57, 60], [76, 0, 0, 72, 0, 0, 69, 0]],
    [[34, 53, 57, 62], [70, 0, 77, 0, 76, 74, 0, 0]],
    [[31, 50, 55, 58], [67, 0, 0, 0, 0, 69, 70, 72]],
    [[38, 53, 57, 64], [74, 0, 0, 76, 77, 0, 81, 0]],
    [[41, 53, 57, 60], [84, 0, 0, 81, 0, 0, 77, 0]],
    [[40, 52, 55, 58], [82, 0, 0, 79, 0, 76, 0, 0]],
    [[33, 52, 57, 61], [73, 0, 0, 0, 0, 0, 69, 0]],
  ],
}

export const chapterMusic = [tide, organ, canopy, temple, sea]
export const bossMusic = { driver: ray, general: stag, machine: duel }

// Bass accents and drums use sixteenths, including the two 3/4 pieces.
const grooves = {
  tide:    { bass: [0, 10], kick: [0, 10], snare: [8], hat: [2, 6, 10, 13, 14] },
  current: { bass: [0, 3, 6, 8, 11, 14], kick: [0, 6, 8, 14], snare: [4, 12], hat: [2, 6, 10, 14, 15] },
  leaves:  { bass: [0, 6], kick: [0], drum: [6, 9], hat: [2, 4, 8, 10] },
  snow:    { bass: [0, 6, 12], kick: [0, 10], drum: [0, 3, 6, 12, 14], hat: [4, 7, 10, 12] },
  mirror:  { bass: [0, 12], kick: [0, 7, 12], snare: [8], hat: [2, 5, 6, 10, 14] },
  storm:   { bass: [0, 2, 3, 6, 8, 10, 11, 14], kick: [0, 3, 6, 10, 11], snare: [4, 12], hat: [2, 5, 6, 9, 14, 15] },
  hunt:    { bass: [0, 3, 6, 8, 10], kick: [0, 6, 10], drum: [0, 2, 3, 6, 8, 9, 11], hat: [4, 5, 10] },
  duel:    { bass: [0, 2, 5, 8, 10, 13, 14], kick: [0, 5, 8, 10, 14], snare: [4, 12], drum: [3, 6, 11], hat: [2, 6, 7, 10, 14] },
}
const bridge = [4, 5, 0, 1, 6, 3, 2, 7]

export const barCount = 24

// Durations and offsets are in eighths. The bridge trades the melody for
// a lower answer, then the reprise doubles it over a busier accompaniment.
export function arrangeBar(score, bar, note) {
  const index = bar % 8
  const middle = bar >= 8 && bar < 16
  const reprise = bar >= 16
  const [chord, melody] = score.bars[middle ? bridge[index] : index]
  const beats = melody.length
  const rhythm = grooves[score.groove]
  const stripped = middle && index < 4
  const fill = index === 7
  const heavy = score === ray || score === stag || score === duel
  const bass = chord[0]

  for (let i = 1; i <= 3; i++) {
    note(score.pad, chord[i], 0, beats, score.pad === "strings" ? 0.24 : 0.14, (i - 2) * 0.55)
  }
  for (const [i, tick] of rhythm.bass.entries()) {
    if (stripped && tick > 0) {
      continue
    }
    const octave = i > 0 && i % 3 === 2 && !middle ? 12 : 0
    const duration = stripped ? beats : ((rhythm.bass[i + 1] ?? beats * 2) - tick) * 0.41
    note("bass", bass + octave, tick / 2, duration, i ? 0.51 : 0.67, 0)
  }

  for (const [step, pitch] of melody.entries()) {
    if (!pitch) {
      continue
    }
    let length = 1
    while (step + length < beats && !melody[step + length]) {
      length++
    }
    if (middle) {
      note("keys", pitch - 12, step, length, 0.55, -0.22)
      if (step === 0 || length >= 3) {
        note("glass", pitch, step + 0.5, 2, 0.32, 0.4)
      }
    } else {
      const strength = length > 1 ? 0.56 : 0.45
      note(score.lead, pitch, step, length * 0.92, strength, 0.06)
      if (reprise) {
        note("strings", pitch - 12, step, length, 0.31, -0.24)
      }
    }
  }

  for (const [step, degree] of score.arpeggio.entries()) {
    if (!heavy && !reprise && step % 2 === 0) {
      continue
    }
    const pitch = degree === 4 ? chord[1] + 12 : chord[degree]
    const pan = step % 2 ? -0.43 : 0.47
    note(score.pulse, pitch, step, 0.62, heavy ? 0.34 : 0.28, pan)
    if ((heavy || reprise) && step % 2 === 1 && !stripped) {
      note(score.pulse, pitch + 12, step + 0.5, 0.42, 0.15, -pan)
    }
  }
  if (heavy && !stripped) {
    for (const tick of rhythm.kick) {
      note("brass", bass + 12, tick / 2, 0.7, 0.48, -0.16)
      note("drum", 55, tick / 2, 2.4, 0.42, 0.16)
    }
  }
  if (index === 0) {
    note("swell", 60, -3, 3.5, 0.32, -0.12)
  }
  if (stripped) {
    return
  }
  for (const tick of rhythm.kick) {
    note("kick", 60, tick / 2, 2, heavy ? 0.9 : 0.68, 0)
  }
  for (const tick of rhythm.snare ?? []) {
    note("snare", 60, tick / 2 + 0.025, 1.4, heavy ? 0.5 : 0.28, -0.1)
  }
  for (const tick of rhythm.drum ?? []) {
    const accent = tick % 3 === 0
    note("drum", accent ? 58 : 65, tick / 2, 2, accent ? 0.53 : 0.32, accent ? -0.24 : 0.32)
  }
  for (const tick of rhythm.hat) {
    note("hat", tick % 2 ? 62 : 60, tick / 2, 0.68, tick % 2 ? 0.11 : 0.19, 0.34)
  }
  if (fill || (heavy && index === 3)) {
    for (let i = 0; i < 4; i++) {
      note("drum", 66 - i * 3, beats - 2 + i / 2, 1.8, 0.22 + 0.07 * i, 0.45 - i * 0.3)
    }
  }
}
