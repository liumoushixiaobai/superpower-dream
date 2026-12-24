import { MathUtils } from "three"

// Each cross section gives the western and eastern bank independently.
export const banks = [
  [-4, -10, 8],
  [4, -15, 13],
  [12, -18, 19],
  [23, -18, 14],
  [30, -8, 8],
  [35, -11, 10],
  [42, -24, 19],
  [52, -23, 25],
  [59, -14, 25],
  [63, -10, 21],
  [69, -8, 10],
  [74, -12, 12],
  [82, -16, 25],
  [90, -25, 28],
  [103, -25, 25],
  [111, -24, 24],
  [118, -24, 9],
  [122, -18, 5],
]

export function bankAt(d, side) {
  const edge = side === -1 ? 1 : 2
  for (let i = 1; i < banks.length; i++) {
    const from = banks[i - 1]
    const to = banks[i]
    if (d <= to[0]) {
      const along = Math.max(0, (d - from[0]) / (to[0] - from[0]))
      return MathUtils.lerp(from[edge], to[edge], along)
    }
  }
  return banks[banks.length - 1][edge]
}

function wave(guards, shooters = 0) {
  return { guards, count: guards.length, shooters }
}

// Each footprint has one solid surface, shared by collision, sight lines,
// spawns and the 3D model. A ramp changes height along the garden path.
function ridge(name, x0, x1, d0, d1, height, color) {
  return {
    name,
    x0,
    x1,
    d0,
    d1,
    h0: height,
    h1: height,
    h: height,
    color,
    x: (x0 + x1) / 2,
    d: (d0 + d1) / 2,
  }
}

function ramp(x0, x1, approach, startHeight, destination) {
  const northbound = approach < destination.d0
  const crest = northbound ? destination.d0 : destination.d1
  return {
    x0,
    x1,
    destination,
    crest,
    color: destination.color,
    d0: Math.min(approach, crest),
    d1: Math.max(approach, crest),
    h0: northbound ? startHeight : destination.h,
    h1: northbound ? destination.h : startHeight,
  }
}

const jade = 0x2cab98
const gold = 0xe7a342
export const calyx = ridge("花萼坡顶", -15, -3, 10, 22, 4, jade)
export const left = ridge("西侧矮墙", -21, -7, 43, 55, 5, jade)
export const right = ridge("东侧山脊", 7, 22, 51, 61, 8, gold)
export const west = ridge("西侧回廊", -22, -8, 93, 102, 8, 0x648ec7)
export const east = ridge("东侧岬角", 6, 22, 84, 95, 6, jade)
export const crown = ridge("树冠城墙", -21, 7, 110, 118, 15, gold)

export const gardens = [
  {
    name: "花萼庭",
    from: -4,
    to: 30,
    start: 0,
    gate: 25,
    cap: 6,
    ceiling: 8,
    terrain: [ramp(-12, -3, 3, 0, calyx), calyx],
    goals: [calyx],
    waves: [
      wave(
        [
          [-1, 10],
          [10, 9],
          [4, 17],
          [-10, 17],
          [-3.8, 18],
          [11, 20],
        ],
        2,
      ),
    ],
  },
  {
    name: "双叶谷",
    from: 30,
    to: 69,
    start: 35,
    gate: 65,
    cap: 10,
    ceiling: 10,
    terrain: [ramp(-12, -7, 36, 0, left), left, ramp(9, 14, 39, 0, right), right],
    goals: [left, right],
    waves: [
      wave(
        [
          [-4, 45],
          [3, 46],
          [0, 52],
          [4, 59],
          [-7.8, 54],
          [7.8, 58],
        ],
        2,
      ),
    ],
    responses: [
      {
        goal: left,
        message: "两侧增援 2 名射手",
        wave: wave(
          [
            [-8, 46],
            [8, 52],
          ],
          2,
        ),
      },
      {
        goal: right,
        message: "谷底增援 5 名近卫",
        wave: wave([
          [-4, 43],
          [3, 45],
          [0, 52],
          [-4, 60],
          [4, 62],
        ]),
      },
    ],
  },
  {
    name: "树冠殿",
    from: 69,
    to: 122,
    start: 74,
    gate: 120,
    cap: 10,
    ceiling: 17,
    terrain: [
      ramp(-14, -8, 78, 0, west),
      west,
      ramp(-20, -12, 102, west.h, crown),
      crown,
      east,
      ramp(14, 22, 111, 0, east),
    ],
    goals: [crown],
    waves: [
      wave(
        [
          [-3, 82],
          [4, 84],
          [-2, 91],
          [4, 98],
          [-10, 85],
          [15, 92],
          [-8.7, 98],
          [6.7, 89],
          [0, 104],
          [4, 110.8],
        ],
        4,
      ),
    ],
    responses: [
      {
        goal: crown,
        message: "庭院两翼来敌",
        wave: wave(
          [
            [-3, 83],
            [3, 87],
            [-4, 96],
            [3, 99],
            [-15, 106],
            [5.5, 115],
            [-8.7, 100],
            [6.7, 94],
          ],
          2,
        ),
      },
    ],
  },
].map((room) => ({ ...room, power: 3, x: 0 }))

const surfaces = gardens.flatMap((room) => room.terrain)

export function surfaceAt(x, d) {
  return surfaces.find((part) => x >= part.x0 && x <= part.x1 && d >= part.d0 && d <= part.d1)
}

export function elevation(part, d) {
  if (!part) {
    return 0
  }
  return MathUtils.lerp(part.h0, part.h1, (d - part.d0) / (part.d1 - part.d0))
}

export function floorAt(x, d) {
  return elevation(surfaceAt(x, d), d)
}
