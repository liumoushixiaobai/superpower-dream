// The reference clips are keyed in fractions of the existing 0.58 s wave.
// Each sample carries wrist position, YXZ angles, then palm extension.
import { CubicInterpolant, Euler, MathUtils, Quaternion } from "three"
import { FLARE } from "./powers.js"

const rest = [-0.25, -0.152, -0.43, 0.625, -0.322, -0.713, 0]
function clip(keys) {
  return new CubicInterpolant(
    keys.map(([time]) => time),
    keys.flatMap(([, ...pose]) => pose),
    rest.length,
  )
}
const fan = clip([
  [0, ...rest],
  [0.12, -0.239, -0.133, -0.361, 0.99, 0.32, -0.32, 0.44],
  [0.27, -0.146, -0.039, -0.567, 1.43, 1.18, -0.17, 1],
  [0.4, -0.105, -0.032, -0.669, 1.54, 1.39, -0.22, 1],
  [0.59, -0.126, -0.056, -0.626, 1.44, 1.25, -0.16, 0.84],
  [0.8, -0.207, -0.137, -0.469, 0.88, 0.49, -0.46, 0.28],
  [1, ...rest],
])
const lift = clip([
  [0, ...rest],
  [0.1, -0.215, -0.2, -0.46, 0.31, -0.69, 0.56, 0.34],
  [0.21, -0.171, -0.09, -0.555, 0.34, -0.88, 1.14, 1],
  [0.36, -0.191, 0.065, -0.48, 0.93, -0.91, 0.63, 1],
  [0.51, -0.216, 0.085, -0.431, 1.16, -0.82, 0.39, 0.96],
  [0.72, -0.235, 0.008, -0.431, 0.98, -0.62, 0.31, 0.52],
  [1, ...rest],
])
const wrist = new Euler(0, 0, 0, "YXZ"),
  rotation = new Quaternion(),
  // Fingers run along +X on the current glove and -Z in the reference.
  basis = new Quaternion().setFromEuler(new Euler(0, Math.PI / 2, 0))

export function castPose(hand, wave, width) {
  const [x, y, z, rx, ry, rz, extension] = (wave.skill.level === 1 ? fan : lift).evaluate(wave.age / FLARE)
  const open = MathUtils.clamp(extension, 0, 1)
  hand.position.x += (x - rest[0]) * width
  hand.position.y += y - rest[1]
  hand.position.z += z - rest[2]
  rotation.setFromEuler(wrist.set(rx, ry, rz)).multiply(basis)
  hand.quaternion.slerp(rotation, MathUtils.smoothstep(open, 0, 0.84))
  return open
}
