// View-model coordinates, in metres. One dynamic draw for the player's two hands.
import { Color, Vector3, Euler, Quaternion } from "three"
import { batch } from "./trails.js"
import { colors } from "./lands.js"
import { ANTICIPATION, COMMIT_AT } from "./powers.js"
const palette = colors.map((c) => new Color(c)),
  amber = new Color(0xff9126),
  ice = new Color(0xbdf8ff),
  warm = new Color(0xffea97),
  flame = new Color(0xff6a27),
  purple = new Color(0xdd77ff),
  shadow = new Color(0x3a1374)
const { sin, cos, min, max } = Math
export function handParticles(parent) {
  const pass = batch(parent, 104),
    { flare, spark, strip } = pass
  const a = new Vector3(),
    b = new Vector3(),
    center = new Vector3(),
    dir = new Vector3(),
    socket = new Vector3(),
    rotation = new Quaternion(),
    euler = new Euler(0, 0, 0, "YXZ")
  let owner, serial
  return (g, camera, muzzle, shot, pistol, pinch, power, t, hush) => {
    pass.start(camera)
    if (!hush && !g.noCosmetics) {
      if (pistol && shot >= 0 && shot < 0.164) {
        // Store the muzzle in world space once. The gas can then separate from
        // the rising barrel, and a fast camera pan does not pull it along.
        euler.set(g.pitch, g.yaw, 0)
        rotation.setFromEuler(euler)
        if (owner !== g || serial !== g.fired) {
          owner = g
          serial = g.fired
          socket.copy(muzzle).applyQuaternion(rotation).add(g.eye)
        }
        center.copy(socket).sub(g.eye).applyQuaternion(rotation.invert())
        const u = shot / 0.164,
          k = (1 - u) ** 2,
          accent = g.fire
            ? g.flames.visualLevel === 2
              ? ice
              : g.flames.visualLevel === 1
                ? purple
                : flame
            : amber
        flare(muzzle, 0.093, accent, 1.22 * max(0, 1 - 18 * shot))
        for (let i = 0; i < (MOBILE ? 8 : 14); i++) {
          const angle = i * 2.4 + serial * 0.78,
            r = sin(serial + 18.125 * i)
          dir.set(cos(angle) * 0.86, sin(angle) * 0.68 + 0.19, -0.53 + 0.27 * r)
          if (dir.x < 0 && dir.y > 0) dir.x *= 0.42
          const dist = (0.025 + 0.13 * u) * (1 + r * 0.43)
          a.copy(center).addScaledVector(dir, dist)
          b.copy(a).addScaledVector(dir, -0.017 - 0.028 * k)
          a.y -= shot * shot * 0.78
          b.y -= shot * shot * 0.57
          spark(a, b, 0.0048 + 0.001 * r, 0.0002, i % 3 ? accent : warm, k * 1.16)
          if (i % 4 === 1) flare(a, 0.012, accent, k)
        }
      } else owner = null
      if (t >= 0 && t < 0.24 && !g.shrine.match) {
        const delta = t - (COMMIT_AT - ANTICIPATION)
        const u = delta < 0 ? -delta / 0.05 : delta / 0.19
        const col = palette[power],
          phase = Math.sqrt(min(1, u)),
          glow = 1 - u
        center.copy(pinch)
        center.z += 0.012
        flare(center, 0.059 * (1 + phase), col, 0.84 * glow, true)
        const count = power === 1 ? 8 : power === 2 ? 7 : power === 3 ? 9 : power === 4 ? 15 : 9
        for (let i = 0; i < count; i++) {
          const theta = 2.4 * i + power,
            r = 0.78 + 0.29 * sin(i * 17.36)
          const radius = (0.006 + phase * (delta < 0 ? 0.049 : 0.117)) * r
          dir.set(cos(theta), sin(theta), 0.23 * sin(i + 1.1))
          if (power === 1) dir.y *= 0.41
          if (power === 3 || power === 4) dir.y = 0.51 + Math.abs(dir.y)
          a.copy(center).addScaledVector(dir, radius)
          b.copy(a).lerp(center, 0.37)
          if (power === 2) {
            b.x += 0.012 * sin(theta)
            strip(center, b, 0.002, 0.003, col, glow)
          }
          if (power === 4) a.x += 0.013 * sin(14 * u + theta)
          if (power === 3) {
            b.x = a.x
            b.y = a.y - radius * 0.47
            strip(a, b, 0.008, 0.005, shadow, glow * 1.65, glow * 0.56, -2)
          }
          if (power === 1 && i < 2) {
            a.copy(center).addScaledVector(dir.set(0, 1, 0), 0.057 * phase)
            a.x += (i - 0.5) * 0.031 * phase
            b.copy(a)
            b.y -= 0.09 * phase
          }
          spark(
            a,
            b,
            power === 3 ? 0.005 : 0.006,
            0.0008,
            col,
            glow * 1.86,
            power === 1 || power === 2 ? glow : 0,
          )
          flare(a, 0.016 * r, col, glow, power === 5 || power === 3)
        }
      }
    }
    pass.finish()
  }
}
