import { Vector3, MathUtils } from "three"
export const names = ["逆潮天文台", "风暴管风琴", "倒生花园", "雪烧千寺", "镜外之海"]
export const laws = ["醒着", "时停世界", "雷霆世界", "反重力世界", "炎之世界", "神祀领域"]
export const colors = ["#ffd782", "#66e4ff", "#ffe345", "#b49aff", "#ff572d", "#fff4e2"]
export const lines = [
  [
    "我　今晚我想跑赢自己的影子。",
    "影子　行啊。日出前，镜子外见！",
    "我　别急。我能让整座海慢下来。",
    "影子　你看，连浪花都有影子。",
  ],
  [
    "影子　猜猜风从哪儿来？",
    "我　这座城在吹口哨。",
    "影子　雷来了。",
    "我　这下整座城都听见了。",
  ],
  [
    "我　树根怎么长在天上？",
    "影子　你站在花的背面。",
    "我　原来往下走也会恐高。",
    "影子　我在雪地等你。别摔着。",
  ],
  ["影子　脚印到这里就没了。", "我　好大的鹿角。", "影子　火烧到最白，就能看见墨。", "我　那道墨迹是你吧？"],
  [
    "我　我没抬手啊。",
    "影子　这次换我先响指。",
    "我　那就一起把天翻过来！",
    "影子　太阳出来啦。我们并列第一。",
  ],
]
export const castNames = [
  { lancer: "日晷卫士", scribe: "漂流星图", shield: "抱月鹦鹉螺", lens: "深空海葵", hammer: "沉钟须鲸" },
  { rifle: "潜钟铳手", dog: "飞轮骑手", winch: "吊桥司索", shield: "闸门铁卫" },
  { magnet: "捕梦荚", drone: "浮灯水母", rocket: "爆籽松果", lens: "竹箭兰", hammer: "红伞拳王" },
  { beast: "雪童子", hammer: "镇山力士", rocket: "提灯鬼", shield: "伞舞姬", lens: "墨弓使" },
  {
    winch: "垂钓者",
    shield: "合梦贝",
    drone: "折光燕",
    lens: "潮汐之眼",
    rocket: "逆流瓶",
    dog: "掠水鹿",
    hammer: "负岛人",
    rifle: "镜弦使",
  },
]
export const roles = Object.assign({}, ...castNames.slice().reverse(), {
  driver: "驭雷鳐",
  general: "白烬鹿",
  machine: "另一个我",
})
export const castName = (c, role) => castNames[c]?.[role] || roles[role]
export const routes = [
  [
    [0, "侧身让过第一轮潮弹", "scribe", "lancer"],
    [16, "穿过滴漏", "shield", "scribe", "lancer"],
    [32, "守住双层星廊", "lens", "lancer", "scribe", "shield"],
    [50, "穿过鲸群", "hammer", "lens", "scribe", "lancer"],
  ],
  [
    [0, "接住第一声雷", "rifle", "dog", "shield"],
    [17, "渡过电闸", "winch", "dog", "rifle"],
    [35, "唤醒低音管", "shield", "winch", "rifle", "dog"],
    [55, "瞄准胸前的线圈", "driver", "rifle"],
    [55, "弹反或击中导体", "driver", "dog"],
  ],
  [
    [0, "升到花萼上方", "magnet", "drone", "rocket"],
    [14, "越过根墙", "rocket", "magnet", "drone"],
    [31, "抢占树冠", "lens", "rocket", "drone", "magnet"],
    [48, "登上最高花台", "hammer", "magnet", "rocket", "drone"],
  ],
  [
    [0, "点亮山门", "beast", "hammer", "rocket"],
    [20, "截住雪童子", "hammer", "beast", "beast", "shield"],
    [36, "烧开墨障", "rocket", "hammer", "beast", "lens"],
    [53, "瞄准鹿颈的铃铛", "general", "rocket"],
    [53, "引它撞向石灯", "general", "beast"],
  ],
  [
    [0, "看清倒影的手", "winch", "shield", "drone"],
    [19, "绕过月门", "dog", "rifle", "winch", "lens"],
    [36, "沿白阶走向日蚀", "hammer", "drone", "shield", "rocket"],
    [56, "看准抬枪时机", "machine"],
    [56, "折返他的刀光", "machine"],
    [56, "抢回响指的时机", "machine"],
  ],
]
export const exits = ["踏入月门", "穿过风眼", "沿花脉登顶", "走到山门尽头", "与影子迎接日出"]
export const lengths = [72, 78, 71, 76, 79],
  clamp = MathUtils.clamp,
  distance = (p) => 6.6 - p.z,
  zAt = (d) => 6.6 - d
const ramp = (v, a, b) => clamp((v - a) / (b - a), 0, 1),
  peak = (d, m, w) => Math.max(0, 1 - Math.abs(d - m) / w)
const ease = (v, a, b) => {
  const t = ramp(v, a, b)
  return t * t * (3 - 2 * t)
}
const swell = (v, center, radius) => ease(Math.abs(v - center), radius, 0)

export function path(c, d) {
  if (c === 0) return -6.3 * ease(d, 14, 31) + 10.4 * ease(d, 34, 58) + 1.7 * swell(d, 11, 9)
  if (c === 1) return 9 * ease(d, 4, 21) - 16 * ease(d, 24, 44) + 7 * ease(d, 45, 61)
  if (c === 2) return 10 * Math.sin(Math.max(0, d - 8) * 0.093)
  if (c === 3) return -9 * ramp(d, 7, 21) + 13 * ramp(d, 29, 45)
  return -4.7 * ramp(d, 9, 19) + 10.1 * ramp(d, 23, 37) - 5.4 * ramp(d, 40, 53)
}
export function width(c, d) {
  if (c === 0) return 4.86 + 4.24 * swell(d, 10, 11) + 8.21 * swell(d, 35, 19) + 7.62 * swell(d, 57, 13)
  if (c === 1) return 5.1 + 8 * swell(d, 19, 15) + 6.26 * swell(d, 39, 14) + 11 * swell(d, 64, 18)
  if (c === 2) return 8 + 4 * Math.sin(d * 0.29 + 0.4) + 3 * ramp(d, 34, 54) + 2 * peak(d, 16, 6)
  if (c === 3) return 6 + 9 * peak(d, 23, 20) + 7 * peak(d, 61, 19) + 1.42 * peak(d, 39, 8)
  return 9 + 5 * peak(d, 22, 17) + 3.2 * peak(d, 38, 13) + 8 * peak(d, 64, 19)
}
export function floor(c, d, x) {
  let u = x - path(c, d)
  if (c === 0) {
    // Braided marble terraces. The shallows between the first pair of
    // causeways stay passable as the two banks curl back into each other.
    const tide = swell(d, 10, 9)
    const shelf = swell(d, 34, 15)
    const reef = swell(d, 57, 11)
    return (
      1.45 * ease(d, 19, 28) +
      0.39 * ease(d, 57, 68) +
      tide * (-0.73 + 1.22 * swell(u, -3.81, 3.24) + 1.94 * swell(u, 3.4, 3.71)) +
      shelf * (2.62 * swell(u, -6.24, 5.63) + 3.71 * swell(u, 6.83, 5.72) - 1.91 * swell(u, 0, 5.14)) +
      reef * (1.51 * swell(u, 5.55, 4.73) - 1.93 * swell(u, -5.2, 4.72))
    )
  }
  if (c === 1) {
    // Interleaving organ balconies above the lower spillway.
    const mill = swell(d, 19, 14),
      subway = swell(d, 38, 15),
      quay = swell(d, 62, 13)
    return (
      2.71 * ease(d, 6, 20) -
      3.17 * ease(d, 26, 45) +
      2.4 * ease(d, 50, 62) +
      mill * (2.29 * swell(u, -5.94, 5.41) - 1.21 * swell(u, 1.27, 4.16)) +
      subway * (3.51 * swell(u, -5.21, 4.42) + 1.67 * swell(u, 6.29, 4.14)) +
      quay * (1.9 * swell(u, 7.3, 5.12) - 1.48 * swell(u, 1, 6.3))
    )
  }
  if (c === 2)
    return (
      5 * ramp(d, 9, 22) +
      4 * ramp(d, 22, 37) +
      6 * ramp(d, 42, 56) +
      2 * ramp(u, 1, 6) * ramp(d, 8, 16) +
      1.41 * ramp(-u, 2, 4.4) * peak(d, 15, 9) -
      1.81 * ramp(-u, 2.7, 6.2) * (peak(d, 26, 13) + peak(d, 50, 13))
    )
  if (c === 3)
    return (
      -2 * ramp(d, 8, 20) +
      4 * ramp(d, 30, 42) +
      2.4 * ramp(d, 46, 55) +
      2 * ramp(-u, 4, 9) +
      1.63 * ramp(u, 3.9, 7.7) * peak(d, 22, 16) +
      1.31 * ramp(u, 3.2, 7.2) * peak(d, 61, 14) -
      1.14 * ramp(-u, 3.2, 6.5) * peak(d, 48, 9) +
      0.82 * ramp(Math.abs(u), 3, 5) * peak(d, 39, 7)
    )
  // Several islands interrupt the tidal flat. The shallows remain traversable
  // on either side of their raised shell ridges.
  const bank = (mid, span, offset, w, rise) =>
    rise * ramp(1 - ((d - mid) / span) ** 2 - ((u - offset) / w) ** 2, 0, 0.95)
  return (
    -0.064 +
    bank(19, 11, 4.7, 4.8, 2.31) +
    bank(37, 14, -3.1, 5.35, 3.12) +
    bank(41, 10, 6.8, 4.7, 1.98) +
    bank(61, 9, 7.4, 4.4, 2.2) +
    bank(66, 10, -7.9, 4.7, 2.7) +
    bank(29, 9, 8.4, 3.4, 1.95) +
    bank(49, 13, -6.4, 2.83, 2.42) +
    1.21 * ramp(d, 72, 79)
  )
}
// The underside is a second undulating surface. Low ribs alternate sides, so
// a player rising past one root can follow the grooves around the next one.
export function canopy(d, x) {
  const s = x - path(2, d)
  return floor(2, d, x) + 8.36 + 0.57 * Math.sin(d * 0.29 + 0.31 * s) - 0.41 * Math.cos(0.64 * s - d * 0.23)
}
// Three organ keys are also piston lifts. The rounded shoulder is part of
// the collision surface and follows the same cam as the moving floor mesh.
export const pistons = [
  [18, 7.2, 1.9],
  [39, 5.9, 2.4],
  [62, -8.2, 3.2],
]
export function deck(d, x, time) {
  const u = x - path(1, d)
  let y = floor(1, d, x)
  for (const [z, offset, height] of pistons) {
    if (Math.abs(z - d) > 3.5 || Math.abs(u - offset) > 2.8) continue
    const r = Math.max(Math.abs(z - d) / 3.5, Math.abs(u - offset) / 2.8)
    y += (0.18 + height * (0.5 + 0.5 * Math.sin(time * 1.72 + z))) * ramp(r, 1, 0.56)
  }
  return y
}
export function spot(c, d, offset = 0, h = 0) {
  const x = path(c, d) + offset
  return new Vector3(x, floor(c, d, x) + h, zAt(d))
}
export function cargo(c) {
  const list = []
  function add(d, u, w, h, l, kind) {
    const p = spot(c, d, u, h * 0.5)
    list.push({ p, home: p.clone(), w, h, l, kind, broken: false })
  }
  // Plan the cover in local cross-sections of each route. Pairs on
  // the shoulders define an elevated bypass and a sheltered inner route.
  const plans = [
    [
      [5, -5.6, 1.2],
      [11, 4.5, 1.35],
      [16, -2.8, 1.22, 1.75, "drum"],
      [24, 3.1, 2.31, 2.9],
      [27, 4.6, 1.32],
      [31, -3.62, 1.63, 2.52],
      [40, 3.15, 1.73],
      [43, -5.4, 1.47, 1.93, "drum"],
      [54, -2.6, 2.15, 2.3],
      [59, 5.7, 1.1],
      [62, -3.9, 1.88],
    ],
    [
      [7, -3.45, 1.22, 2.4],
      [14, 3.2, 2.21, 2.4],
      [16, 5.4, 1.54],
      [18, -5.7, 1.95, 1.4, "switch"],
      [22, 4.1, 1.15, 1.52, "drum"],
      [30, -3.14, 2.41],
      [37, 4.1, 1.42, 3.13],
      [39, -4.53, 1.41, 1.7, "switch"],
      [46, -2.89, 1.62, 1.96],
      [54, 4.3, 1.32],
      [60, -4.9, 1.9, 1.6, "switch"],
      [60, 5.72, 2.05],
      [65, 7.1, 1.54, 1.43, "drum"],
      [69, -4, 1.27, 2.72],
    ],
    [
      [5, -6.54, 1.31, 2.02],
      [18, 3.01, 1.13, 1.26, "drum"],
      [23, 4.26, 2.17, 2.53],
      [26, -6.15, 1.36],
      [34, 3.8, 1.72, 1.33],
      [41, -4.17, 2.02],
      [52, 3.5, 1.5, 1.33, "drum"],
      [57, 6.24, 1.84],
      [59, -4.62, 1.28, 2.39],
      [65, -6.2, 1.75],
    ],
    [
      [8, -7.1, 1.35],
      [8, 7.1, 1.35],
      [18, -4.44, 1.36, 1.29, "drum"],
      [25, 3.11, 2.15],
      [29, -5.6, 1.61],
      [37, -3.6, 1.64, 1.25, "drum"],
      [44, 4.3, 1.73],
      [54, -4.1, 1.81],
      [58, 5.16, 2.11],
      [64, -4.33, 1.42],
      [67, 4.89, 1.2, 1.24, "drum"],
    ],
    [
      [8, -5.88, 1.36, 2.1],
      [16, 3.21, 1.73, 2.71, "pipe"],
      [24, -4.12, 1.21, 1.29, "drum"],
      [31, -3.9, 1.93, 2.25, "pipe"],
      [37, 4.28, 1.42, 2.34],
      [45, -3.6, 1.72, 1.9],
      [47, 5.03, 1.45, 1.61, "drum"],
      [61, -6.21, 2.25, 2.12, "pipe"],
      [66, 5.24, 2.26, 2.5, "pipe"],
    ],
  ]
  for (const [d, u, h, w = 1.8, kind = "pier"] of plans[c]) add(d, u, w, h, w, kind)
  if (c === 2) for (const d of [11, 28, 46]) add(d, d === 11 ? 1.4 : 0, 4, 3.18, 2.3, "root")
  if (c === 3) for (const d of [17, 39, 61]) add(d, 2.4, 2.4, 2.3, 1.4, "screen")
  return list
}
