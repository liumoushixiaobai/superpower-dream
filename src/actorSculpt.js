// Small parametric patches are combined at the end of each joint.
// Heights/radii are in metres. +Z points towards the player.
import { group, p, grid, pi, tau, sin, cos, sides, spine, oval, carve } from "./actorStudio.js"
import { fuse } from "./workshop.js"
export { group, p, grid, pi, tau, sin, cos, sides, spine, oval, carve }
export const ink = 0x101629,
  blue = 0x174264,
  dusk = 0x253656,
  tyrian = 0x492764,
  basalt = 0x121119,
  shadow = 0x241e32,
  wax = 0xfff1d3,
  moon = 0xc6e4e6,
  mint = 0x51cfca,
  gold = 0xe9b55c,
  umber = 0x956039,
  tide = 0x1c828c,
  rose = 0xdb757e
export const coil = (parent, c, pts, k = 1, n = MOBILE ? 4 : 7) => spine(parent, c, pts, k, n)
export const patch = (parent, c, w, h, point, k = 6) =>
  p(
    parent,
    grid(w, h, (u, v) => point(u, v)),
    c,
    0,
    0,
    0,
    1,
    1,
    1,
    0,
    0,
    0,
    k,
  )
export const cast = (parent, m) => fuse(parent, m, true, true)
export const clamp = (n, a = 0, b = 1) => (n < a ? a : n > b ? b : n)
export const ease = (n, a = 0, b = 1) => {
  const f = clamp((n - a) / (b - a))
  return f * f * (3 - 2 * f)
}
export function braid(parent, c, fn, n = 12, k = 1) {
  return coil(
    parent,
    c,
    Array.from({ length: n + 1 }, (_, i) => fn(i / n)),
    k,
    MOBILE ? 3 : 5,
  )
}
// Sweep a changing elliptical cross section along +Z.
export function keel(parent, c, sections, k = 6, segments = 20) {
  return patch(
    parent,
    c,
    MOBILE ? Math.ceil(segments * 0.65) : segments,
    sections.length - 1,
    (u, v) => {
      const j = Math.round(v * (sections.length - 1))
      const [z, w, h, y = 0, x = 0] = sections[j]
      return [x + w * cos(tau * u), y + h * sin(tau * u), z]
    },
    k,
  )
}
export function rim(parent, c, x, y, z, w, h, r = 0.008, tilt = 0, finish = 1) {
  const g = group(parent, x, y, z)
  g.rotation.z = tilt
  p(g, "rim", c, 0, 0, 0, w, h, r / 0.055, 0, 0, 0, finish)
  return g
}
// A softly ridged pointed leaf, fin or lock of hair. Curve supplies
// centre, transverse vector and projection direction.
export function vane(parent, c, point, k = 6, trim = 0, steps = MOBILE ? 6 : 10) {
  const at = (u, t) => {
    const a = 2 * u - 1
    const arc = Math.max(0, sin(pi * t))
    return point(t, a * arc ** 0.69, (1 - a * a) * arc)
  }
  patch(parent, c, MOBILE ? 4 : 6, steps, at, k)
  if (trim)
    patch(
      parent,
      trim,
      1,
      steps,
      (u, t) => {
        const q = at(0.473 + 0.054 * u, 0.083 + t * 0.851)
        q[2] += 0.004
        return q
      },
      1,
    )
}
export function flare(parent, x, y, z, r = 0.093, c = 0xffdb93, k = 2) {
  const g = group(parent, x, y, z)
  patch(
    g,
    c,
    8,
    2,
    (u, v) => {
      const t = tau * u,
        d = Math.round(u * 8) % 2 ? 0.156 : 1
      return [r * d * sin(t) * v, r * d * cos(t) * v * 1.31, 0.144 * r * (1 - v)]
    },
    k,
  )
  return g
}
// Sweep a line with a tapered, softly rounded width in the frontal plane.
export function brush(o, c, path, width = 0.015, k = 1, n = MOBILE ? 6 : 12) {
  return patch(
    o,
    c,
    2,
    n,
    (u, t) => {
      const [x, y, z] = path(t),
        [X, Y] = path(Math.min(t + 0.001, 1)),
        [a, b] = path(Math.max(0, t - 0.001))
      const d = Math.hypot(X - a, Y - b) || 1
      const edge = ((u - 0.5) * width * (0.08 + 0.92 * Math.max(0, sin(pi * t)) ** 0.64)) / d
      return [x - (Y - b) * edge, y + (X - a) * edge, z + sin(u * pi) * 0.13 * width]
    },
    k,
  )
}

// Drive a shaped segment between two moving attachment points. Example
// endpoints include the bowman's draw hand and the spring of the winch.
import { Vector3 } from "three"
export function span(joint, start, end) {
  const axis = new Vector3(0, 1, 0),
    tip = new Vector3()
  return joint(0, 0, 0, (o, pose) => {
    start(o.position, pose)
    end(tip, pose)
    tip.sub(o.position)
    o.scale.y = Math.max(0.0001, tip.length())
    o.quaternion.setFromUnitVectors(axis, tip.normalize())
  })
}
