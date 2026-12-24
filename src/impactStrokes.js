// Short confirmations use presentation time. Floating matter uses simulation time.
// All strokes share the existing depth-tested particle buffer.
import { Color, Vector3 } from "three"
const ember = new Color(0xff5315),
  yellow = new Color(0xffbb31),
  ivory = new Color(0xffefb1),
  aqua = new Color(0x16efd9),
  cyan = new Color(0x17bcff),
  frost = new Color(0xb0ffff),
  red = new Color(0xff3844)

const { sin, cos, exp, min, max } = Math
const sat = (n) => min(1, max(0, n))
const v = () => new Vector3()
const Y = new Vector3(0, 1, 0)
export function strikes({ right, up, eye, spark, strip, flare }) {
  const a = v(),
    b = v(),
    d = v(),
    e = v(),
    tip = v(),
    side = v(),
    lift = v(),
    axis = v(),
    dye = new Color()
  // Detached particles keep the original orientation when the camera turns.
  function basis(f) {
    if (!f.axes) f.axes = [right.clone(), up.clone()]
    side.copy(f.axes[0])
    lift.copy(f.axes[1])
  }
  function rake(p, dir, span, w, tint, alpha) {
    a.copy(p).addScaledVector(dir, span)
    spark(p, a, w, 0.001, tint, alpha)
  }
  // Scatter follows a glancing tangent. Long slivers lead and shorter fragments fall out behind.
  function fan(p, along, off, normal, clock, seed, size, count, spread, first, last, gravity) {
    for (let i = 0; i < count; i++) {
      const r = sin(i * 33.716 + seed),
        q = cos(i * 11.357 + seed * 0.61)
      const delay = i < 4 ? 0 : 0.014 * (1 + q)
      const t = clock - delay,
        u = t / (0.194 + 0.078 * r + (i % 4 === 0 ? 0.11 : 0))
      if (t < 0 || u >= 1) continue
      const angle = spread * (i === 0 ? 0 : i === 1 ? -0.29 : i === 2 ? 0.4 : q * (0.6 + 0.46 * r))
      d.copy(along)
        .multiplyScalar(cos(angle))
        .addScaledVector(off, sin(angle))
        .addScaledVector(normal, 0.36 + 0.29 * r)
      const distance = (i % 4 === 0 ? 1.47 : 0.81 + 0.42 * r) * size,
        head = distance * (1 - exp(-8.7 * (0.008 + t)))
      const tail = distance * (1 - exp(-8.7 * max(0, t - 0.039 - 0.018 * q)))
      a.copy(p).addScaledVector(d, head)
      b.copy(p).addScaledVector(d, tail)
      a.y -= gravity * t * t * size
      b.y -= gravity * max(0, t - 0.039) ** 2 * size
      const w = size * (i % 4 === 0 ? 0.027 : 0.015 + 0.005 * q) * (1 - 0.66 * u)
      dye.copy(first).lerp(last, sat(0.21 + 0.8 * u + 0.26 * q))
      spark(a, b, w, w * 0.09, dye, (1 - u * u) * 1.18, 0.02)
      if (i % 3 === 0) flare(a, w * 3.4, dye, (1 - u) * 0.87)
    }
  }
  function defense(f, time, quiet) {
    const { p, normal: n, kind: k, seed } = f
    const block = k === "block",
      clash = k === "clash",
      intercept = k === "intercept"
    if (!block && !clash && !intercept && k !== "parry" && k !== "reflect") return false
    if (time > 0.42) return true
    basis(f)
    const reach = min(1, p.distanceTo(eye) * 0.63) * (quiet ? 0.69 : 1),
      strength = quiet ? 0.71 : 1
    const t = time + 0.012,
      flash = strength * max(0, 1 - time / 0.145)
    if (intercept) {
      // Both colours are drawn on the approach side. Head-on shots would
      // project to a point, so show their opposite, collapsing bow waves.
      const u = sat(time / 0.208)
      if (u >= 1) return true
      for (let i = 0; i < 2; i++) {
        const sign = i ? -1 : 1,
          tint = i ? red : cyan,
          dir = i ? n : f.incoming
        if (!dir) continue
        const radius = (1 - u) ** 1.7 * reach
        tip.copy(p).addScaledVector(dir, -radius * 1.14)
        strip(tip, p, 0.013, 0.06 * reach, tint, 1 - u, 0.41 * (1 - u))
        axis
          .copy(side)
          .multiplyScalar(sign * 0.93)
          .addScaledVector(lift, 0.36 * sign)
        for (let j = 0; j <= 9; j++) {
          const h = j / 9
          b.copy(p)
            .lerp(tip, h)
            .addScaledVector(axis, h * radius * 0.79)
            .addScaledVector(lift, sign * sin(h * 3.14159) * radius * 0.28)
          if (j)
            spark(
              a,
              b,
              (1 - h + 0.11) * 0.051 * reach,
              (1 - h) * 0.05 * reach,
              tint,
              1 - u,
              (1 - u) * (1 - h * h),
            )
          a.copy(b)
        }
        for (let j = 0; j < (quiet ? 2 : 6); j++) {
          const w = (j + 1) * 0.16 * (1 - u),
            r = sin(j * 19 + seed)
          a.copy(p)
            .addScaledVector(axis, w)
            .addScaledVector(lift, r * w * 0.43)
          b.copy(a).lerp(p, 0.34)
          spark(b, a, 0.024, 0.003, tint, 1 - u)
        }
      }
      flare(p, 0.23 * reach, frost, flash)
      return true
    }
    if (block || clash) {
      // Follow the diagonal of the raised blade. A clash shears both ways.
      axis.copy(side).multiplyScalar(0.824).addScaledVector(lift, -0.566)
      e.copy(side).multiplyScalar(0.566).addScaledVector(lift, 0.824)
      rake(p, axis, 0.53 * reach, 0.034 * reach, ivory, flash)
      rake(p, axis, -0.38 * reach, 0.019 * reach, yellow, flash)
      fan(p, axis, e, n, t, seed, 0.72 * reach, quiet ? 5 : 19, 0.69, yellow, ember, 6)
      axis.negate()
      fan(
        p,
        axis,
        e,
        n,
        t,
        seed + 2,
        reach * (clash ? 0.75 : 0.28),
        quiet ? 2 : clash ? 17 : 6,
        0.69,
        clash ? frost : ivory,
        clash ? cyan : ember,
        4,
      )
      flare(p, 0.23 * reach, yellow, flash)
      return true
    }
    // Draw in two crescents, then send one narrow spear down the resolved trajectory.
    const u = sat(time / 0.115)
    for (const sign of [-1, 1]) {
      const hue = sign > 0 ? aqua : cyan
      if (u < 1) {
        for (let j = 0; j <= 14; j++) {
          const q = j / 14,
            r = reach * (0.54 * (1 - u) + q * 0.36),
            angle = 2.37 + u * 1.48 - q * 1.45
          a.copy(p)
            .addScaledVector(side, sign * r * cos(angle))
            .addScaledVector(lift, sign * 0.67 * r * sin(angle))
            .addScaledVector(n, q * r * 0.39)
          if (j)
            spark(
              b,
              a,
              (1 - q + 0.07) * 0.036 * reach,
              (1 - q) * 0.033 * reach,
              hue,
              (1 - q * q) * strength,
              (1 - q) * strength,
            )
          else flare(a, reach * 0.077, frost, 1 - u)
          b.copy(a)
        }
      }
      axis
        .copy(side)
        .multiplyScalar(sign * 0.95)
        .addScaledVector(lift, 0.29 * sign)
      rake(p, axis, reach * 0.87, 0.039 * reach, hue, flash * 1.12)
      if (t > 0.039)
        fan(p, axis, lift, n, t - 0.039, seed + sign, reach * 0.64, quiet ? 3 : 11, 0.89, frost, hue, 1.7)
    }
    if (f.outgoing) {
      const k = sat(time / 0.232)
      tip.copy(p).addScaledVector(f.outgoing, min(f.returnDistance ?? 1.8, 1.8, k * 3))
      strip(tip, p, 0.013, 0.073 * reach, aqua, 1 - k, 0.26 * (1 - k))
    }
    flare(p, 0.34 * reach, frost, flash, true)
    return true
  }
  function metal(f, x, y, size, quiet) {
    if (f.age > 0.42) return
    const { p, normal: n, incoming, seed, blade } = f
    const push = tip.copy(n)
    if (incoming) push.addScaledVector(incoming, -1.46).normalize()
    axis
      .copy(x)
      .multiplyScalar(blade ? f.side || 1 : cos(seed) > 0 ? 1 : -1)
      .addScaledVector(y, blade ? 0.45 : 0.28)
    if (incoming) axis.addScaledVector(incoming, 1.74).addScaledVector(n, -1.74 * incoming.dot(n))
    if (axis.lengthSq() < 0.01) axis.copy(x)
    if (f.target?.role === "rifle" && !blade) {
      // Eject away from the raised multi-barrel assembly.
      axis.crossVectors(Y, n).negate().addScaledVector(Y, 0.35)
    }
    axis.normalize()
    axis.addScaledVector(push, -axis.dot(push)).normalize()
    e.crossVectors(axis, push).normalize()
    const kick = 1 - sat(f.age / 0.127)
    if (kick > 0) {
      rake(p, axis, 0.58 * size, 0.046 * size, yellow, kick)
      rake(p, axis, -0.25 * size, 0.028 * size, ivory, kick)
    }
    const raised = side.copy(p).addScaledVector(push, Math.min(0.26, f.age * 4.5))
    fan(
      raised,
      axis,
      e,
      push,
      f.age + 0.009,
      seed,
      size,
      quiet ? 4 : 18,
      blade ? 0.49 : 1.16,
      yellow,
      ember,
      5,
    )
    axis.negate()
    fan(raised, axis, e, push, f.age + 0.009, seed + 5, size * 0.76, quiet ? 2 : 8, 0.82, yellow, ember, 6)
  }
  return { defense, metal }
}
