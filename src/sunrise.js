import { group, grid, piece as part, pi, tau, cos, sin, fuse, sides } from "./workshop.js"
import { spot, path, zAt, floor, clamp } from "./lands.js"

// The player's shadow travels as a paper swallow. The forked tail is still
// legible against the snow or the last sky when the wings fold on the upstroke.
export function sunrise({ root, m, c, end, motions }) {
  const swallow = group(root),
    body = group(swallow)
  const black = 0x130f33,
    gold = 0xffb643
  part(body, "bead", black, 0, 0, 0, 0.42, 0.38, 1.13)
  part(body, "bead", black, 0, 0.049, -0.4, 0.33, 0.34, 0.36)
  part(body, "spire", gold, 0, 0.03, -0.65, 0.12, 0.28, 0.12, -pi / 2, 0, 0, 2)
  for (const s of sides) {
    part(body, "feather", black, s * 0.03, 0, 0.17, 0.22, 1.1, 0.4, pi / 2, s * 0.35)
    part(body, "feather", gold, s * 0.09, 0, 0.31, 0.049, 1.43, 0.4, pi / 2, s * 0.34, 0, 2)
  }
  fuse(body, m)
  const wings = sides.map((s) => {
    const w = group(swallow)
    for (let j = 0; j < 7; j++) {
      const t = j / 6
      part(
        w,
        "feather",
        black,
        s * 0.09,
        0,
        -0.21 + 0.52 * t,
        0.29,
        1.52 - 0.95 * t,
        0.39,
        0,
        -s * (0.27 + t * 0.57),
        -s * 1.65,
      )
    }
    part(w, "feather", gold, s * 0.06, 0.022, -0.24, 0.08, 1.45, 0.47, 0, -s * 0.27, -s * 1.63, 2)
    fuse(w, m)
    return w
  })
  const twin = c === 4 ? swallow.clone() : null
  if (twin) {
    twin.visible = false
    root.add(twin)
  }
  const sun = group(root)
  sun.position.copy(spot(c, end + 5, 0, 1))
  const tint = [0xffcb5f, 0x69edff, 0xff7888, 0xff613a, 0xffbe69][c]
  part(sun, "bead", tint, 0, 0, 0, 4.4, 4.4, 1, 0, 0, 0, 2)
  const count = [24, 18, 13, 32, 39][c]
  for (let j = 0; j < count; j++) {
    const a = (tau * j) / count,
      r = 2.1
    part(
      sun,
      ["spire", "gem", "blade", "cube", "feather"][c],
      j % 2 ? tint : gold,
      -sin(a) * r,
      cos(a) * r,
      -0.26,
      [0.14, 0.56, 1.57, 0.082, 0.84][c],
      1.3 + (j % 3) * 0.57 + c * 0.43,
      0.51,
      0,
      0.21,
      a,
      2,
    )
    if (c === 4)
      part(sun, "bead", 0xe14172, -sin(a) * 4.24, cos(a) * 4.24, 0.21, 0.34, 0.84, 0.17, 0, 0, a, 2)
  }
  fuse(sun, m, false)
  const origin = spot(c, end, 0, 1)
  motions.push((g) => {
    const lit = g.passed,
      waiting = g.intermission > 0
    swallow.visible = !g.classic && (lit || waiting || (c !== 4 && g.sceneryTime < 3.15))
    if (twin) twin.visible = lit
    sun.visible = lit
    if (lit) {
      const t = 1 - Math.exp(-g.stageTime * 0.82)
      sun.position.y = origin.y + (0.7 + 3.76 * t) + (c === 4 ? 2 * g.leaving : 0)
      sun.rotation.z = g.stageTime * 0.11
      sun.scale.setScalar(t * (0.84 + g.leaving * 1.25))
    }
    if (!swallow.visible) return
    const u = lit ? g.leaving : g.sceneryTime
    const d = Math.min(g.targetD + (lit ? 1 : 0), g.d + (lit ? 5.75 : 6) + 2 * sin(u * 1.3))
    const z = g.sceneryTime < 3.15 && !lit && !waiting ? g.d + 5 + g.sceneryTime * 3.5 : d
    const x = path(c, z) + sin(g.sceneryTime * 1.9) * 1.3 + (g.sceneryTime < 3.15 ? 1.8 : 0)
    swallow.position.set(
      x,
      floor(c, z, x) +
        2.75 +
        0.28 * sin(g.sceneryTime * 5) +
        (g.sceneryTime < 3.15 ? g.sceneryTime ** 2 : 0) +
        u * (lit ? 1.3 : 0),
      zAt(z),
    )
    swallow.rotation.z = -cos(g.sceneryTime * 1.9) * 0.29
    swallow.rotation.y = -0.3 * cos(g.sceneryTime * 1.9)
    swallow.scale.setScalar(clamp(g.sceneryTime, 0, 1) * 0.78)
    wings.forEach((o, i) => (o.rotation.z = (i ? 1 : -1) * (0.23 + 0.55 * sin(g.sceneryTime * 12))))
    if (twin?.visible) {
      twin.position.copy(swallow.position)
      twin.position.x = 2 * path(c, z) - x
      twin.position.y += 0.4 * cos(g.sceneryTime * 2.07)
      twin.position.z -= 0.72
      twin.rotation.set(0, -swallow.rotation.y, -swallow.rotation.z)
      twin.scale.setScalar(0.74)
      wings.forEach(
        (wing, i) =>
          (twin.children[i + 1].rotation.z = (i ? 1 : -1) * (0.23 + 0.55 * sin(g.sceneryTime * 12 + 0.89))),
      )
    }
  })
}
