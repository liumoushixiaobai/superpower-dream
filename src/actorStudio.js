// All dimensions are metres. Rig +Z faces the target. Warm red slits telegraph
// an attack, gold rims alone do not. Rigid panels and all their trims share a draw.
import { MathUtils } from "three"
import { group, piece, strip, grid, rod, fuse, pi, tau, sin, cos, sides } from "./workshop.js"
export { group, piece as p, grid, rod, pi, tau, sin, cos, sides }
export const brass = 0xc29259,
  porcelain = 0xefdebe,
  midnight = 0x14152c,
  obsidian = 0x141025,
  crimson = 0xff4a2e,
  yellow = 0xffbc44,
  aqua = 0x6ce5ec,
  pearl = 0xfffece
export const spine = (parent, color, points, finish = 0, sections = 7) =>
  piece(parent, strip(points, sections), color, 0, 0, 0, 1, 1, 1, 0, 0, 0, finish)
export const oval = (parent, color, x, y, z, w, h, d, tilt = 0, finish = 4) =>
  piece(parent, "bead", color, x, y, z, w, h, d, 0, 0, tilt, finish)
export const shard = (parent, color, x, y, z, w, h, d, tilt = 0, finish = 1) =>
  piece(parent, "gem", color, x, y, z, w, h, d, 0, 0, tilt, finish)
export function plate(parent, color, pos, end, radius, width, finish = 0) {
  const [x, y, z] = pos,
    [X, Y, Z] = end
  return spine(
    parent,
    color,
    [
      [x, y, z, radius],
      [(x + X) * 0.5, (y + Y) * 0.5, (z + Z) * 0.5, width],
      [X, Y, Z, 0.008],
    ],
    finish,
  )
}
export function rib(parent, paint, x, y, z, angle, size, tint = brass) {
  const fan = group(parent, x, y, z)
  fan.rotation.z = angle
  piece(fan, "feather", paint, 0, 0, 0, 0.42 * size, size, 0.64 * size, 0, 0, 0, 6)
  piece(fan, "blade", tint, 0, 0.12 * size, 0.025 * size, 0.075 * size, 0.76 * size, 0.4 * size, 0, 0, 0, 1)
  return fan
}
// A hand-drawn stack of cross sections. Each section specifies elevation,
// two radii and the fore/aft and lateral offsets of the centre.
export function carve(o, color, levels, finish = 5, flutes = 0, facets = 20) {
  const shape = grid(MOBILE ? Math.ceil(facets * 0.7) : facets, levels.length - 1, (u, v, i, j) => {
    const [y, w, d, z = 0, x = 0] = levels[j],
      a = tau * u
    const r = 1 + flutes * cos(6 * a) * sin(v * pi)
    return [x + w * r * sin(a), y, z + d * r * cos(a)]
  })
  return piece(o, shape, color, 0, 0, 0, 1, 1, 1, 0, 0, 0, finish)
}
// Tapered inlays drawn over the cheek surface, following a swept brow.
export function inlay(o, s, x, y, z, span, tilt, thick, bow, hue, finish = 1) {
  const g = grid(8, 4, (u, v) => {
    const a = u - 0.5,
      arch = sin(pi * u),
      b = (v - 0.5) * arch
    return [
      s * (x + span * a),
      y + tilt * a + bow * arch + b * thick,
      z + arch * (0.012 + 0.018 * sin(pi * v)) - 0.095 * a - 0.14 * a * a,
    ]
  })
  piece(o, g, hue, 0, 0, 0, 1, 1, 1, 0, 0, 0, finish)
}
export function studio(parent, material, actor, chapter) {
  const root = group(parent),
    rig = group(root)
  const joints = []
  const ink = [0x164352, 0x223252, 0x294638, 0x741f22, 0x512244][chapter]
  const trim = [0xbd472d, 0x72c6d9, 0xb8c967, 0xe48645, 0xce759c][chapter]
  function joint(x, y, z, pose) {
    const pivot = group(rig, x, y, z),
      skin = group(pivot)
    joints.push({ pivot, skin, pose })
    return skin
  }
  const body = joint(0, 0, 0, (o, { t, w, h }) => {
    o.rotation.x = -w * 0.044 + h * 0.067
    o.position.y = sin(t * 3) * 0.016
  })
  function lamp(x, y, z, width = 0.12, height = 0.22, hue = crimson) {
    const glass = joint(x, y, z, (o, { t, w, h, burn, charged }) => {
      const flare = 1 + w * w * 0.95 + h * 0.4 + sin(t * 6) * 0.085
      o.scale.set(flare, 1 + w * 0.24, flare)
      o.rotation.z = charged ? t * 4 : burn ? 0.18 * sin(t * 15) : 0
    })
    const heart = group(glass)
    heart.scale.set(width, height, width)
    const split = actor.role === "driver" || actor.role === "winch"
    // Shuttered ember. A white-hot filament follows the living seam.
    for (const s of sides) {
      const d = split ? 0.38 : 0.15
      spine(
        heart,
        0x741814,
        [
          [0, -0.46, 0, 0.015],
          [s * d, -0.05, 0.08, 0.156],
          [s * d, 0.19, 0.06, 0.1],
          [0, 0.44, 0, 0.01],
        ],
        4,
      )
      spine(
        heart,
        hue,
        [
          [0, -0.41, 0.1, 0.01],
          [s * d, -0.04, 0.215, 0.08],
          [s * d, 0.18, 0.15, 0.047],
          [0, 0.41, 0.05, 0.006],
        ],
        2,
      )
      spine(
        heart,
        brass,
        [
          [0, -0.58, 0, 0.003],
          [s * (d + 0.23), -0.07, 0.07, 0.066],
          [s * (d + 0.24), 0.24, 0, 0.037],
          [0, 0.61, 0, 0.003],
        ],
        5,
      )
    }
    if (!split)
      spine(
        heart,
        pearl,
        [
          [0, -0.28, 0.25, 0.008],
          [0, 0, 0.32, 0.029],
          [0, 0.29, 0.17, 0.004],
        ],
        2,
      )
  }
  const params = {}
  function finish() {
    // Keep one emissive value per enemy while sharing the chapter shader and textures.
    const skinMaterial = material.clone()
    skinMaterial.onBeforeCompile = material.onBeforeCompile
    for (const { skin } of joints) fuse(skin, skinMaterial, true, true)
    return {
      root,
      hitLight: skinMaterial.emissive,
      update(game, enemy, wind, index, match) {
        const t = (match || !enemy.motion ? game.time : enemy.motion) + index * 1.33
        const stunned = enemy.stun > 0
        const gait = match ? (match.moving ? 1 : 0) : enemy.speed || 0
        const w = match || stunned ? 0 : wind,
          h = match ? 0 : enemy.strike || 0
        const lift = !match && game.lift && !enemy.fly && enemy.role !== "magnet"
        const hurt = match ? 0 : enemy.hurt
        Object.assign(params, {
          t,
          w,
          h,
          speed: gait,
          phase: enemy.phase,
          ray: match ? undefined : enemy.ray,
          stag: match ? undefined : enemy.stag,
          charged: enemy.charged > 0,
          burn: enemy.burn > 0,
          stunned,
          lift,
          hurt,
          match,
        })
        let scale = match && enemy.boss ? 0.47 : 1
        rig.position.y = (enemy.fly ? 0.076 : 0.014) * sin(t * 4) + gait * 0.023 * sin(t * 13) - w * w * 0.047
        rig.rotation.z =
          (stunned
            ? 0.2 * sin(10 * t)
            : enemy.fly
              ? 0.19 * sin(2 * t)
              : lift
                ? 0.22 * cos(t * 3)
                : 0.034 * sin(6 * t) * gait) +
          hurt * 0.11
        rig.rotation.x =
          (stunned ? 0.25 : 0) + hurt * 0.18 + (!enemy.health ? 0.94 : 0) + 0.09 * w * w - 0.11 * h
        if (params.ray) {
          rig.rotation.z = params.ray.roll + (params.ray.grounded ? 0 : rig.rotation.z * 0.56)
          rig.rotation.x *= 0.5
        }
        if (params.stag) {
          const stag = params.stag
          if (stag.form === "ashes") {
            scale = MathUtils.smoothstep(stag.remaining, 0.2, 1.7)
          }
          rig.rotation.z *= 0.2
          rig.rotation.x = 0.04 * hurt - 0.06 * h + stag.drop * 0.35
          if (enemy.turn?.kind === "stomp") {
            rig.rotation.x -= w * 0.45
            rig.position.y += w * 0.46
          } else if (enemy.turn?.kind === "summon") {
            rig.rotation.x -= 0.23
          }
          rig.position.y -= stag.drop + (1 - scale) * 1.15
        }
        rig.visible = params.stag?.form !== "core" && scale > 0.001
        rig.scale.set(scale, scale * (1 - 0.071 * w * w + 0.03 * h), scale)
        for (const { pivot, pose } of joints) pose(pivot, params)
      },
    }
  }
  return { root, rig, joint, body, trim, ink, lamp, finish, role: actor.role, height: actor.high }
}
