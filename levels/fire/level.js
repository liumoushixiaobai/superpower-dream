import { MathUtils } from "three"

// [forward distance, western edge, eastern edge] in metres.
export const walls = [
  [-4, -6, 6],
  [2, -11, 8],
  [16, -11, 8],
  [21, -6, 8],
  [25, -5, 5],
  [29, -5, 5],
  [36, -19, 14],
  [51, -19, 14],
  [56, -11, 12],
  [60, -5, 5],
  [63, -5, 5],
  [71, -15, 20],
  [87, -15, 20],
  [95, -9, 15],
  [100, -9, 15],
]

export function edgeAt(d, side) {
  const edge = side < 0 ? 1 : 2
  for (let i = 1; i < walls.length; i++) {
    const a = walls[i - 1]
    const b = walls[i]
    if (d <= b[0]) {
      const along = Math.max(0, (d - a[0]) / (b[0] - a[0]))
      return MathUtils.lerp(a[edge], b[edge], along)
    }
  }
  return walls[walls.length - 1][edge]
}

const mountain = { name: "山门", x: 0, d: 21, side: 0 }
const lantern = { name: "灯廊", x: -11, d: 10, side: -1 }
const cloister = { name: "西廊", x: -19, d: 42, side: -1 }
const drum = { name: "鼓楼", x: 14, d: 46, side: 1 }
const flags = { name: "幡门", x: 0, d: 55, side: 0 }
const bell = { name: "钟楼", x: -15, d: 81, side: -1 }
const sutra = { name: "经阁", x: 20, d: 76, side: 1 }
const temple = { name: "大殿", x: 3, d: 93, side: 0 }

function wave(count, delay, ...doors) {
  return { count, delay, doors, health: 1, group: 7 }
}

function court(section) {
  const doors = [...new Set(section.waves.flatMap((batch) => batch.doors))]
  const total = section.waves.reduce((sum, batch) => sum + batch.count, 0)
  return { ...section, doors, total, power: 4, x: 0 }
}

// Clearing the forecourt starts the duel in place. Both checkpoints
// share the same courtyard and entrances.
const sanctuary = {
  start: 66,
  gate: 97,
  focus: { x: 1.5, d: 75.5 },
  cap: 36,
}

export function escortWave(count) {
  return { ...wave(count, 0, temple, bell, sutra), group: count }
}

export const courts = [
  court({
    name: "雪灯参道",
    start: 0,
    gate: 25,
    focus: { x: 0, d: 8 },
    cap: 24,
    waves: [wave(14, 0, mountain), wave(10, 0.9, lantern)],
  }),
  court({
    name: "千幡庭",
    start: 32,
    gate: 60,
    focus: { x: -1.5, d: 40.5 },
    cap: 30,
    waves: [wave(12, 0, cloister), wave(12, 0.45, drum), wave(24, 5.4, flags, drum)],
  }),
  court({
    ...sanctuary,
    name: "鹿鸣前庭",
    waves: [wave(24, 0, temple, bell), wave(12, 0.55, sutra)],
  }),
  court({
    ...sanctuary,
    name: "鹿鸣殿",
    bossFight: true,
    waves: [{ ...wave(1, 0, temple, bell, sutra), boss: true, health: 200, role: "general" }],
  }),
]

export const maxCrowd = Math.max(...courts.map((court) => court.cap))

// Alternate doors even if only one place is free when a batch refills.
export function formation(batch, index, random) {
  const door = batch.doors[index % batch.doors.length]
  if (batch.boss) {
    return { x: door.x, d: door.d - 10 }
  }
  const across = (random() - 0.5) * 7.6
  const depth = 0.8 + random() * 4.9
  if (door.side) {
    return { x: door.x - door.side * depth, d: door.d + across }
  }
  return { x: door.x + across, d: door.d - depth }
}
