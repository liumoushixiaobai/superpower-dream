import { MathUtils } from "three"

// Distance along the road, left verge, right verge. The extra width on the
// right is an optional lookout. The entire 12 m centre stays at ground level.
export const road = [
  [-4, 6, 6],
  [15, 6, 6],
  [19, 6, 13],
  [41, 6, 13],
  [47, 12, 12],
  [64, 12, 12],
  [72, 6, 6],
  [80, 6, 6],
  [89, 15, 15],
  [108, 15, 15],
  [116, 6, 6],
  [124, 6, 6],
  [133, 14, 14],
  [158, 14, 14],
]

export function halfWidth(d, side) {
  const edge = side < 0 ? 1 : 2
  for (let i = 1; i < road.length; i++) {
    const a = road[i - 1]
    const b = road[i]
    if (d <= b[0]) {
      return MathUtils.lerp(a[edge], b[edge], (d - a[0]) / (b[0] - a[0]))
    }
  }
  return road[road.length - 1][edge]
}

export function elevation(d, x) {
  if (x <= 6 || d <= 18 || d >= 41) {
    return 0
  }
  const ramp = Math.min(1, (d - 18) / 8, (41 - d) / 8)
  return 4 * ramp * MathUtils.smoothstep(x, 6, 10)
}

export const sections = [
  {
    name: "风口长堤",
    x: 0,
    power: 1,
    start: 0,
    gate: 18,
    cap: 5,
    waves: [{ side: 0, d: 12, count: 5, health: 1 }],
  },
  {
    name: "引雷台",
    x: 0,
    power: 2,
    start: 44,
    gate: 64,
    cap: 10,
    waves: [
      { side: 0, d: 57, count: 6, shooters: 1 },
      { side: -1, d: 55, count: 4, delay: 4 },
    ],
  },
  {
    name: "双门广场",
    x: 0,
    power: 4,
    start: 86,
    gate: 108,
    cap: 16,
    waves: [
      { side: 0, d: 101, count: 10, shooters: 1 },
      { side: -1, d: 98, count: 6, delay: 2.6 },
      { side: 1, d: 100, count: 8, shooters: 1, delay: 3.6 },
    ],
  },
  {
    name: "鸣钟庭",
    x: 0,
    power: 4,
    start: 130,
    gate: 156,
    cap: 7,
    waves: [
      { side: 0, d: 147, count: 1, boss: true },
      { side: 0, d: 154, count: 6, shooters: 1, afterCharge: true },
    ],
  },
]
