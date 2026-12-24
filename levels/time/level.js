import { MathUtils } from "three"

// Each row is [forward distance, left edge, right edge, elevation] in metres.
// Both ends of the balcony share a seam with the level causeway.
export const causeway = [
  [-6, 0, 16, 0],
  [3, 0, 16, 0],
  [10, -8, 24, 0],
  [25, -8, 24, 0],
  [30, -2, 24, 0],
  [30, -2, 12, 0],
  [39, -15, 1, 0],
  [46, -26, -9, 0],
  [52, -37, -2, 0],
  [56, -43, 2, 0],
  [56, -43, 12, 0],
  [62, -43, 1, 0],
  [80, -43, 1, 0],
  [86, -34, 2, 0],
  [91, -22, 3, 0],
  [99, -10, 11, 0],
  [109, 3, 23, 0],
  [115, 4, 36, 0],
  [122, -3, 53, 0],
  [145, -3, 53, 0],
  [153, 6, 44, 0],
  [159, 16, 34, 0],
  [171, 16, 34, 0],
]
export const balcony = [
  [30, 12, 24, 0],
  [39, 18, 34, 4],
  [42, 18, 34, 5],
  [46, 13, 31, 5],
  [52, 5, 16, 2],
  [56, 2, 12, 0],
]

// Waypoints are [right, forward]. They drive both floor chevrons and the pilot.
export const lowPath = [
  [8, 0],
  [8, 17],
  [4, 30],
  [-7, 39],
  [-17, 46],
  [-21, 56],
  [-21, 60],
]
export const highPath = [
  [8, 0],
  [8, 14],
  [18, 30],
  [26, 40],
  [23, 46],
  [10, 52],
  [7, 56],
  [-2, 60],
]
export const gallery = [
  [-21, 60],
  [-21, 73],
  [-14, 84],
  [0, 99],
  [13, 109],
  [25, 118],
]
export const toMoon = [
  [25, 118],
  [25, 143],
  [25, 166],
]

export const fork = {
  entrance: 22,
  lookout: 42,
  arena: 60,
  right: [
    [-10, 64],
    [-4, 76],
  ],
  frontAndLeft: [
    [-21, 81],
    [-34, 74],
    [-39, 64],
  ],
}

export function onBalcony(x, d) {
  const ramp = spanAt(balcony, d)
  return !!ramp && x >= ramp.left && x <= ramp.right
}

function court(name, x, start, gate, targets, path) {
  return {
    name,
    x,
    start,
    gate,
    path,
    power: 1,
    cap: targets.length,
    waves: [{ count: targets.length, targets }],
  }
}

export const courts = [
  court(
    "风口长堤",
    8,
    0,
    fork.entrance,
    [
      [2.6, 13.5],
      [8, 18],
      [14, 20.4],
    ],
    lowPath,
  ),
  {
    name: "双翼台",
    x: 8,
    start: fork.entrance,
    gate: 85,
    path: gallery,
    power: 1,
    cap: fork.right.length + fork.frontAndLeft.length,
    fork,
    waves: [
      { count: fork.right.length, targets: fork.right },
      { count: fork.frontAndLeft.length, targets: fork.frontAndLeft },
    ],
  },
  {
    ...court(
      "星轨广场",
      25,
      118,
      153,
      [
        [7.5, 134],
        [13, 141],
        [21, 135],
        [25, 143],
        [30, 138],
        [39, 142],
        [44, 134],
      ],
      toMoon,
    ),
    exit: toMoon[toMoon.length - 1][1],
  },
]

export function spanAt(rows, d) {
  if (d < rows[0][0] || d > rows[rows.length - 1][0]) {
    return
  }
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1]
    const b = rows[i]
    if (a[0] === b[0] || d > b[0]) {
      continue
    }
    const t = (d - a[0]) / (b[0] - a[0])
    return {
      left: MathUtils.lerp(a[1], b[1], t),
      right: MathUtils.lerp(a[2], b[2], t),
      height: MathUtils.lerp(a[3], b[3], t),
    }
  }
}

export function ground(d, x) {
  const ramp = spanAt(balcony, d)
  if (ramp && x >= ramp.left && x <= ramp.right) {
    return ramp.height
  }
  return 0
}

export function walkableX(d, x) {
  const flat = spanAt(causeway, d)
  const near = MathUtils.clamp(x, flat.left + 0.52, flat.right - 0.52)
  const ramp = spanAt(balcony, d)
  if (!ramp) {
    return near
  }
  const high = MathUtils.clamp(x, ramp.left + 0.52, ramp.right - 0.52)
  return Math.abs(x - high) < Math.abs(x - near) ? high : near
}

export function pathX(path, d) {
  for (let i = 1; i < path.length; i++) {
    const [x, from] = path[i - 1]
    const [nextX, to] = path[i]
    if (d <= to) {
      return MathUtils.lerp(x, nextX, Math.max(0, (d - from) / (to - from)))
    }
  }
  return path[path.length - 1][0]
}
