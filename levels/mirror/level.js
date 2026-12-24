// Metres. The first coordinate runs from the beach to sunrise. Negative z is north.
export const shoreEnd = 150
export const arena = { x: 116, z: 0, radius: 19.5, inner: 8 }
export const funnel = { x: 78, z: 1, radius: 5 }
export const divider = { x: 46, z: -8.6, width: 1.15, depth: 4, height: 2.4 }

export function arc(x, z, r, from, to, steps = 32) {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const angle = ((from + ((to - from) * i) / steps) * Math.PI) / 180
    return [x + Math.cos(angle) * r, z + Math.sin(angle) * r]
  })
}

export const coast = [
  [-4, -4],
  [6, -4],
  [11, -10],
  [19, -13],
  [29, -13],
  [35, -17],
  [48, -17],
  [52, -20],
  [61, -20],
  [66, -16],
  [67, -13],
  [76, -16],
  [84, -16],
  [91, -10],
  [94, -5],
  ...arc(arena.x, 0, arena.radius, -165, -15),
  [142, -5],
  [146, -7],
  [151, -7],
  [154, -4],
  [154, 4],
  [151, 7],
  [146, 7],
  [142, 5],
  ...arc(arena.x, 0, arena.radius, 15, 165),
  [94, 5],
  [91, 10],
  [85, 17],
  [76, 18],
  [67, 13],
  [60, 13],
  [56, 18],
  [45, 18],
  [37, 13],
  [30, 10],
  [22, 14],
  [12, 12],
  [7, 4],
  [-4, 4],
]
export const inlet = [
  [36, -2],
  [42, -6],
  [61, -6],
  [66, -2],
  [61, 5],
  [50, 8],
  [41, 6],
]

// Each ramp is solid down to the causeway. The outside half stays walkable.
export const terraces = [
  { start: 33, top: 49, end: 62, foot: 74, north: -14.5, south: -6.5, exitNorth: -12.5, h: 5 },
  { start: 102, top: 111, end: 120, foot: 127, north: -13.3, south: -10.4, exitNorth: -13.3, h: 3.5 },
]
export function floorAt(x, z) {
  for (const t of terraces) {
    if (x < t.start || x > t.foot || z > t.south) {
      continue
    }
    if (x < t.top && z >= t.north) {
      return ((x - t.start) * t.h) / (t.top - t.start)
    }
    if (x >= t.top && x <= t.end && z >= t.north) {
      return t.h
    }
    if (x > t.end && z >= t.exitNorth) {
      return ((t.foot - x) * t.h) / (t.foot - t.end)
    }
  }
  return 0
}

export const walls = [
  { x: 19, z: -5.7, width: 2.25, depth: 7, h: 2.65 },
  { x: 28, z: 6.1, width: 2.1, depth: 5.2, h: 1.45 },
  {
    x: divider.x,
    z: divider.z,
    width: divider.width,
    depth: divider.depth,
    h: floorAt(divider.x, divider.z) + divider.height,
  },
  { x: 72.5, z: -4, width: 2.3, depth: 5, h: 2.4 },
  { x: 85.6, z: 8.8, width: 2.45, depth: 5.5, h: 2.6 },
]
export const columns = [
  [8, -5, 2.4],
  [8, 4.3, 1.6],
  [28, -11.6, 3.6],
  [33, 10, 2.2],
  [54, -18, 3],
  [54, 16.4, 2.4],
  [77, -14.5, 4.5],
  [74, 15.3, 2.8],
  [89, -9.3, 1.5],
  [95, -4.3, 2.6],
  [95, 4.3, 2.6],
  [112, 17, 2],
  [120, 16.4, 3.7],
  [134, -5.4, 3],
  [134, 5.4, 3],
  [148, -5.8, 3.5],
  [148, 5.8, 3.5],
]

export const gates = [
  { x: 4, z: 0, radius: 4.25, angle: 0 },
  { x: 52, z: -10.5, radius: 4.1, angle: 0 },
  { x: 50, z: 12.5, radius: 5.06, angle: -0.04 },
  { x: shoreEnd, z: 0, radius: 6.15, angle: 0 },
]

export const crescents = [
  { r: 9.7, from: 210, to: 253, h: 2.6 },
  { r: 12.4, from: 24, to: 79, h: 2.1 },
  { r: 13.8, from: 123, to: 145, h: 1.3 },
]

// Polylines are broken at the exact start and end of each slope.
export const paths = [
  {
    kind: "main",
    nodes: [
      [0, 0],
      [10, 0],
      [15, 1.4],
      [22, 1.4],
      [29, 0],
      [32, 0],
    ],
  },
  {
    kind: "high",
    nodes: [
      [32, 0],
      [32, -7.6],
      [33, -11.7],
      [43, -12.6],
      [49, -12.6],
      [56, -10.5],
      [62, -10.5],
      [74, -10.5],
      [76, -6.4],
      [78, 1],
    ],
  },
  {
    kind: "low",
    nodes: [
      [32, 0],
      [37, 7.7],
      [44, 11.4],
      [52, 12.6],
      [62, 9],
      [69, 8.5],
      [78, 1],
    ],
  },
  {
    kind: "main",
    nodes: [
      [78, 1],
      [86, -0.6],
      [94, 0],
      [106, 0],
      [116, 0],
      [129, 0],
      [140, 0],
      [shoreEnd, 0],
    ],
  },
  {
    kind: "flank",
    nodes: [
      [101, 0],
      [101, -3.7],
      [101.8, -11.4],
      [102, -11.7],
      [111, -11.7],
      [120, -11.7],
      [127, -11.7],
      [130, -6.4],
      [130, 0],
    ],
  },
]
export const vault = {
  approach: [
    [33, -11.7],
    [39, divider.z],
    [42.5, divider.z],
  ],
  landing: [
    [50.4, divider.z],
    [56, -10.5],
  ],
}
export const bayDoors = [
  { name: "北口", origin: [81, -12], to: [80, -5.5] },
  { name: "南口", origin: [80, 15], to: [79, 7.5] },
  { name: "东口", origin: [92, 3.4], to: [84, 2.4] },
]
export const arrivals = [
  [
    [12, -8],
    [14, -3],
  ],
  [
    [24, -10],
    [23, -3],
  ],
  [
    [18, 11],
    [20, 5],
  ],
  [
    [58, -13.61],
    [57, -11.1],
  ],
  [
    [48, 16.1],
    [49.5, 13.7],
  ],
  [
    [63, 11.8],
    [61, 9.7],
  ],
  ...bayDoors.map(({ origin, to }) => [origin, to]),
]

export const zones = [
  {
    name: "回声浅滩",
    x: 17,
    z: 0,
    span: 48,
    anchor: [17, -11],
    summary: "神祀领域",
    detail: "中轴直道　·　南侧空地",
  },
  {
    name: "双月门",
    x: 50,
    z: -1,
    span: 55,
    anchor: [53, -19],
    summary: "北脊与南岸",
    detail: "北侧断墙　·　5 米高地　·　南侧水道",
  },
  {
    name: "回流湾",
    x: 78,
    z: 0,
    span: 46,
    anchor: [80, -14],
    summary: "三面来敌",
    detail: "双路交汇　·　湾心",
  },
  {
    name: "日蚀台",
    x: 116,
    z: 0,
    span: 54,
    anchor: [116, -17],
    summary: "影子决战",
    detail: "中轴　·　弧墙　·　内圈",
  },
]
