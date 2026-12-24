// Plan coordinates are [x, forward distance] in metres.
export const passageWidth = 6
export const ceiling = 6.8
export const warningTime = 0.8
export const bayWidth = 7
export const bayDepth = 3

function wave(delay, count, doors, shooters = 0) {
  return { delay, count, doors, shooters, group: 2 }
}

function hall(room) {
  const { waves, center, width, start } = room
  const sideDoors = waves.flatMap((batch) => batch.doors).filter((door) => door.side)
  return {
    ceiling,
    back: start - 2.5,
    ...room,
    ports: [...new Set(sideDoors)],
    left: center - width / 2,
    right: center + width / 2,
    total: waves.reduce((sum, batch) => sum + batch.count, 0),
    power: 2,
  }
}

const organLeft = { side: -1, d: 75 }
const organRight = { side: 1, d: 64 }
export const halls = [
  hall({
    name: "引雷廊",
    x: 0,
    start: 0,
    center: 0,
    width: 18,
    gate: 20,
    exitX: 2,
    cap: 7,
    cover: [{ x: 4.5, d: 8, width: 2.6, depth: 4.5, height: 2.6 }],
    mainLane: [
      [0, 0],
      [-4.6, 4],
      [-4.6, 11],
      [2, 18.5],
    ],
    bypass: [
      [0, 0],
      [7.4, 4],
      [7.4, 12],
      [2, 18.5],
    ],
    waves: [wave(0, 5, [{ side: 0, x: 0, d: 14, width: 10 }]), wave(2.6, 4, [{ side: 1, d: 8 }])],
  }),
  hall({
    name: "错门厅",
    x: 2,
    start: 26,
    center: 6,
    width: 28,
    gate: 50,
    exitX: 0,
    cap: 10,
    cover: [
      { x: -2.2, d: 35, width: 3.4, depth: 3.5, height: 2.6 },
      { x: 9.8, d: 36.5, width: 3.6, depth: 9, height: 3.2 },
    ],
    mainLane: [
      [2, 26],
      [3.4, 31],
      [3.4, 39],
      [0, 46],
      [0, 48.5],
    ],
    bypass: [
      [2, 26],
      [8, 29],
      [15, 29],
      [15, 41],
      [11, 45],
      [0, 48.5],
    ],
    waves: [
      wave(0, 6, [{ side: 0, x: 2, d: 42, width: 10 }], 1),
      wave(2, 4, [{ side: -1, d: 42 }]),
      wave(1.9, 5, [{ side: 1, d: 33.5 }], 1),
    ],
  }),
  hall({
    name: "低音室",
    x: 0,
    start: 56,
    center: -4,
    width: 36,
    gate: 84,
    exitX: -6,
    cap: 12,
    cover: [
      { x: -4.5, d: 68, width: 5, depth: 7.5, height: 4.2 },
      { x: -14.5, d: 64.5, width: 4, depth: 5, height: 2.8 },
      { x: 6.75, d: 74, width: 4, depth: 4, height: 2.8 },
    ],
    mainLane: [
      [0, 56],
      [2.4, 62],
      [2.4, 74],
      [-6, 82.5],
    ],
    bypass: [
      [0, 56],
      [-9.5, 61],
      [-9.5, 72.5],
      [-6, 82.5],
    ],
    waves: [
      wave(
        0,
        7,
        [
          { side: 0, x: 1.2, d: 70, width: 4.8 },
          { side: 0, x: -11.2, d: 74, width: 5.6 },
        ],
        1,
      ),
      wave(1.9, 5, [organRight], 1),
      wave(1.8, 5, [organLeft], 1),
      wave(2.1, 6, [organLeft, organRight]),
    ],
  }),
  hall({
    name: "鸣雷厅",
    x: -6,
    start: 90,
    back: 88,
    center: -6,
    width: 44,
    ceiling: 16,
    gate: 120,
    exitX: -6,
    exit: 126,
    cap: 1,
    cover: [],
    waves: [
      { ...wave(0, 1, [{ side: 0, x: -6, d: 107 }]), boss: true, role: "driver", health: 220 },
    ],
  }),
]

export const rayHall = halls[halls.length - 1]

export function doorX(room, door) {
  if (door.side === 0) {
    return door.x
  }
  return door.side < 0 ? room.left : room.right
}

export function approachName(batch) {
  const side = batch.doors[0].side
  if (side === 0) {
    return batch.doors.length > 1 ? "前方两路" : "正面"
  }
  if (batch.doors.length > 1) {
    return "两侧"
  }
  return side < 0 ? "左门" : "右门"
}
