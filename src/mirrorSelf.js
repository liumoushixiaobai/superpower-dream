import { Vector3, Quaternion, Euler, MeshStandardMaterial, DoubleSide } from "three"
import {
  group,
  pi,
  tau,
  cos,
  sin,
  sides,
  carve,
  cast,
  vane,
  ink,
  wax,
  basalt,
  mint,
  clamp,
  ease,
} from "./actorSculpt.js"
import { snapGlove, weaponHand, pistol, sword, sheath, holster } from "./actorArms.js"
import { uniform, sleeve, lowerRobe } from "./actorMantle.js"
import { head } from "./actorMask.js"
import { trousers, boots } from "./tailoredBoots.js"

const V = (...v) => new Vector3(...v)
const down = V(0, -1, 0)
export const mirrorJoints = new WeakMap()

// Analytic two-bone solver. The wrist follows the animated hand target,
// while the elbow stays in the plane of that target and its pole.
function chain(stage, m, s, arm) {
  const upper = group(stage),
    lower = group(stage)
  const a = arm ? 0.382 : 0.614,
    b = arm ? 0.363 : 0.568
  const cloth = arm ? sleeve(stage, m, s) : null
  const pants = !arm ? trousers(upper, lower, m, s) : null
  if (arm) {
    carve(
      lower,
      ink,
      [
        [-0.383, 0.038, 0.039],
        [-0.329, 0.04, 0.041],
        [-0.188, 0.047, 0.049],
      ],
      7,
    )
    cast(lower, m)
  } else {
    if (s < 0) stage.userData.sidearm = holster(upper, m)
  }
  const direction = V(),
    bend = V(),
    angle = V()
  const axis = (o, start, end) => {
    o.position.copy(start)
    o.quaternion.setFromUnitVectors(down, angle.subVectors(end, start).normalize())
  }
  return (start, end, pole, t) => {
    direction.subVectors(end, start)
    const d = clamp(direction.length(), Math.abs(a - b) + 0.0001, a + b - 0.0001)
    direction.normalize()
    end.copy(start).addScaledVector(direction, d)
    const x = (a * a - b * b + d * d) / (2 * d)
    bend
      .copy(pole)
      .addScaledVector(direction, -pole.dot(direction))
      .normalize()
      .multiplyScalar(Math.sqrt(Math.max(0, a * a - x * x)))
      .addScaledVector(direction, x)
      .add(start)
    if (cloth) cloth(start, bend, end, t)
    else axis(upper, start, bend)
    axis(lower, bend, end)
    pants?.()
    return bend
  }
}

function feet(stage, m) {
  return sides.map((s) => {
    const foot = group(stage)
    boots(foot, m, s)
    return { foot, solve: chain(stage, m, s, false), side: s }
  })
}

export function mirrorSelf(parent, material) {
  const root = group(parent),
    stage = group(root)
  const linen = new MeshStandardMaterial({
    vertexColors: true,
    side: DoubleSide,
    roughness: 0.893,
    metalness: 0.008,
  })

  linen.onBeforeCompile = (s) => {
    const vars = "varying vec3 weave;varying float surface;\n"
    s.vertexShader =
      vars +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      weave=position*1000.;
      surface=mod(uv.x,10.);
    `,
      )
    s.fragmentShader =
      vars +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
    #include <color_fragment>
    if (surface>8.5&&!gl_FrontFacing){
     diffuseColor.rgb=vec3(.56,.008,.026)*(.78+8.*diffuseColor.r);
    }
    float metal=1.-step(.48,abs(surface-1.));
    float cloth=step(6.8,surface);
    vec2 xy=vec2(weave.x+.67*weave.z,weave.y-.4*weave.x+.15*weave.z);
    float grain=sin(xy.x*1.73+xy.y*.42)*sin(2.25*xy.y);
    float grainFilter=1.-smoothstep(.46,3.,length(fwidth(xy)));
    float wrinkle=sin(weave.x*.24+weave.z*.17+sin(weave.y*.08));
    diffuseColor.rgb*=1.+(.24*grain*grainFilter+.045*wrinkle)*cloth;
    `,
        )
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor=.56+.21*cloth-.31*metal;")
        .replace("#include <metalnessmap_fragment>", "float metalnessFactor=.56*metal;")
        .replace(
          "#include <emissivemap_fragment>",
          `
      vec3 sky=normalize(vViewPosition);
      float rim=pow(max(0.,1.-abs(dot(sky,normal))),2.9);
      float light=smoothstep(.2,.86,dot(normal,vec3(-.4,.7,.6)));
      totalEmissiveRadiance+=vec3(.11,.132,.18)*(.48*rim+.058*light)*(.86+.14*grain*grainFilter)
       +diffuseColor.rgb*(.24*metal+.081);
    `,
        )
  }
  const chest = uniform(stage, linen)
  const hilt = sheath(chest, linen)
  const portrait = linen.clone()
  portrait.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      "#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*.152+vec3(.046,.078,.123)*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);",
    )
  }
  const { skull, locks, change, mask } = head(stage, portrait)
  const robe = lowerRobe(stage, linen)
  const steps = feet(stage, linen)
  const left = chain(stage, linen, 1, true),
    right = chain(stage, linen, -1, true)
  const fingers = snapGlove(stage, linen),
    hand = weaponHand(stage, linen)
  const gun = pistol(hand, material),
    edge = sword(hand, material)
  fingers.hand.scale.setScalar(0.693)
  hand.scale.setScalar(0.766)
  edge.scale.setScalar(1.41)
  const sign = group(fingers.hand, 0.087, 0.215, 0.087)
  for (let j = 0; j < 11; j++) {
    const a = (j * tau) / 11
    const r = 0.168 + 0.041 * sin(j * 3.139)
    vane(
      sign,
      j % 2 ? mint : wax,
      (t, u, h) => [
        (r * t + 0.026) * sin(a) + 0.008 * u * cos(a),
        (r * t + 0.026) * cos(a) - 0.008 * u * sin(a),
        0.02 * h + 0.033 * cos(3 * a),
      ],
      2,
    )
  }
  cast(sign, material)
  const targetL = V(),
    targetR = V(),
    shoulder = V(),
    pole = V(),
    hip = V(),
    foot = V(),
    v = V()
  const rot = new Euler(),
    q = new Quaternion()
  const adjust = (obj, x, y, z, f) => {
    if (f > 0) obj.quaternion.slerp(q.setFromEuler(rot.set(x, y, z, "YXZ")), clamp(f))
  }
  let last = null,
    lastTick = 0,
    guardPose = 0,
    strafe = 0,
    travel = 1
  const wristL = V(),
    wristR = V(),
    priorL = new Quaternion(),
    priorR = new Quaternion(),
    anchors = { edge, hand, handL: fingers.hand, sign, mask, root }
  function update(game, actor = {}, wind = 0, index = 0, match = null) {
    const t = match ? game.time : (actor.motion ?? game.time ?? 0)
    const dt = t - lastTick,
      adjacent = last === actor && dt >= 0 && dt < 0.2
    const smooth = adjacent ? 1 - Math.exp(-dt * 38) : 1
    last = actor
    lastTick = t
    if (actor.role === "machine") mirrorJoints.set(actor, anchors)
    const intent = match ? "move" : actor.intent || "move",
      tell = clamp(actor.tell ?? wind)
    const blade = actor.blade ?? game.blade ?? {}
    const stowed = match || actor.weapon === "holster"
    const armed = !match && (actor.weapon ?? game.weapon) === "blade"
    const snapAge = match ? 10 : (actor.snapAge ?? 10)
    const press = intent === "snap" ? ease(0.36 + tell * 2) : 0
    const interrupted = intent === "interrupted"
    const stagger = interrupted ? ease(actor.cooldown, 0, 0.32) : 0
    const snap = Math.max(press, 1 - ease(snapAge, 0.107, 0.473))
    const click = snapAge < 0.471 ? 1 - ease(snapAge, 0.071, 0.373) : 0
    const guard = (guardPose += ((armed && blade.guard ? 1 : 0) - guardPose) * smooth)
    const u = armed && blade.attacking ? clamp(blade.progress ?? 0) : 0
    const swing = Math.max(0, sin(pi * u)),
      side = blade.side || 1,
      combo = blade.combo || 1
    const strike = clamp(actor.strike || 0)
    const prep = armed && (intent === "slash" || intent === "dash") ? tell : 0
    const lunge = swing * (blade.dash ? 1 : 0.57)
    const recoil = armed ? 0 : strike ** 4
    const reload = intent === "reload" ? sin(tell * pi) : 0
    const draw = clamp(blade.draw ?? 0)
    const stunned = actor.stun > 0 || interrupted,
      hurt = actor.hurt || 0
    const moving = match ? (match.moving ? 1 : 0) : clamp(actor.speed || 0)
    const breath = 0.011 * sin(t * 3.251),
      stride = t * 9.17
    const jumping = !match && Math.abs(actor.v?.y || 0) > 1.334
    const gait = jumping ? 0 : moving
    if (actor.v) {
      const horizontal = Math.hypot(actor.v.x, actor.v.z)
      const a = horizontal > 0.01 ? Math.atan2(actor.v.x, actor.v.z) - root.rotation.y : 0
      const blend = adjacent ? 1 - Math.exp(-dt * 11) : 1
      strafe += (sin(a) - strafe) * blend
      travel += (cos(a) - travel) * blend
    }
    const crouch =
      0.028 +
      0.123 * guard +
      0.163 * lunge +
      0.055 * prep +
      0.063 * gait * (0.5 + 0.5 * cos(2 * stride)) +
      (stunned ? 0.223 : 0)
    const bodyY = breath - crouch + 0.034
    const lean = 0.059 + 0.159 * moving + 0.289 * lunge + 0.147 * guard - 0.16 * hurt + 0.42 * stagger
    const twist =
      (stowed ? 0 : armed ? 0.343 : 0.32) +
      0.112 * cos(stride) * gait -
      0.527 * snap +
      0.23 * guard +
      side * (prep * 0.319 + 0.736 * sin(u * tau))
    const aim = actor.attackAim && strike > 0.06 ? actor.attackAim : (actor.aim ?? game.eye)
    let pitch = 0,
      yaw = 0
    if (aim && actor.p && game.eye && !match) {
      v.subVectors(aim, actor.p)
      pitch = clamp(Math.atan2(v.y - 0.475, Math.hypot(v.x, v.z)), -0.86, 0.932)
      yaw = clamp(
        Math.atan2(v.x, v.z) - Math.atan2(game.eye.x - actor.p.x, game.eye.z - actor.p.z),
        -1.2,
        1.2,
      )
      if (Math.abs(yaw) === 1.2) yaw = 0
    }
    const scale = match ? 0.691 : actor.role === "machine" ? 0.829 : 1
    stage.scale.setScalar(scale)
    stage.position.y = 1.42 * scale - (match ? 1.42 * scale : actor.high || 1.42)
    chest.position.set(0, bodyY, 0.018)
    chest.rotation.set(
      lean,
      twist,
      0.023 - 0.078 * sin(stride) * gait - 0.044 * snap + 0.12 * guard + 0.022 * cos(3 * t),
      "YXZ",
    )
    skull.position.set(0, 0.656, 0.018).applyQuaternion(chest.quaternion).add(chest.position)
    skull.rotation.set(
      0.066 - 0.371 * pitch + 0.089 * guard + 0.081 * prep + (stunned ? 0.463 : 0),
      yaw * 0.69 + twist * 0.177 + 0.053 * sin(2 * t),
      0.047 * snap - 0.036 * hurt + 0.021 * sin(2.744 * t) - 0.039,
      "YXZ",
    )
    change(t, Math.max(snap, tell))
    locks.rotation.set(0.042 * moving + 0.016 * cos(t * 3.5), -0.023 * twist, 0.017 * sin(t * 3))
    for (const leg of steps) {
      const s = leg.side
      const cycle = sin(stride) * s,
        lift = jumping ? (s > 0 ? 0.336 : 0.12) : gait * Math.max(0, cos(stride) * s)
      hip.set(0.133 * s, -0.098 + bodyY, 0)
      const step =
        -s * (0.044 + 0.126 * moving + 0.044 * armed + guard * 0.066) +
        travel * gait * 0.307 * cycle -
        lunge * s * 0.249
      foot.set(
        s * (0.156 + 0.077 * moving + 0.037 * armed + 0.134 * guard + 0.068 * lunge) +
          strafe * gait * 0.217 * cycle,
        -1.268 + lift * 0.199 + (jumping ? lift : 0),
        step - (jumping ? 0.232 : 0),
      )
      leg.knee = leg.solve(hip, foot, pole.set(s * 0.176 + 0.284 * twist, 0, 1))
      leg.foot.position.copy(foot)
      leg.foot.rotation.set(0.159 * lift - 0.089 * cycle * gait, s * 0.219 + twist * 0.318, 0)
    }
    robe(t, bodyY, moving, twist, lunge, guard, steps, snap)
    const getShoulder = (s) =>
      shoulder
        .set(s * 0.191, 0.366, 0.004)
        .applyQuaternion(chest.quaternion)
        .add(chest.position)
    // The unarmed hand rises on a separate beat before committing the
    // change. The thumb springs away when the middle finger strikes.
    const cast = intent === "flame" ? tell : 0
    targetL.set(0.363, -0.277 + 0.108 * gait * cos(stride), -0.246 * twist - 0.167 * cycleTime(stride, gait))
    if (guard) targetL.lerp(v.set(0.302, 0.241, 0.238), guard)
    if (swing) targetL.lerp(v.set(0.571, 0.394, -0.364), swing)
    if (reload) targetL.lerp(v.set(-0.103, 0.192, 0.389), reload)
    targetL.lerp(v.set(0.456, 0.529, 0.548), cast)
    targetL.lerp(
      v.set(0.43 + 0.059 * click, 0.39 + 0.26 * press + 0.036 * click, 0.343 + 0.041 * click),
      snap,
    )
    targetL.lerp(v.set(0.045, 0.174, 0.43), stagger)
    targetL.y += bodyY
    targetL.copy(wristL.lerp(targetL, smooth))
    left(getShoulder(1), targetL, pole.set(0.32 - 0.34 * snap, -1, -0.225 + snap * 0.11), t)
    const handL = fingers.hand
    handL.position.copy(targetL)
    handL.rotation.set(2.9 - 0.83 * guard, -0.463, 0.163 + 0.13 * sin(t * 4), "YXZ")
    adjust(handL, 0.153, -0.481, 0.441, 0.95 * guard)
    adjust(handL, 0.044, -0.51, -0.697, cast)
    adjust(handL, -0.42, -0.15, -0.227, 0.72 * swing)
    adjust(handL, 0.071 + click * 0.681, -1.23 + 0.69 * click, 0.243 - 0.36 * click, snap)
    handL.quaternion.copy(priorL.slerp(handL.quaternion, click ? 1 : smooth))
    fingers.set(Math.max(press, snap * (1 - click)), click)
    sign.visible = press > 0 || click > 0.016
    if (press > 0) {
      sign.scale.setScalar(1.6 + tell)
      sign.rotation.z = tell * pi
    } else {
      sign.scale.setScalar((0.13 + ease(snapAge, 0, 0.134) * 1.51) * (1 - ease(snapAge, 0.144, 0.323)))
      sign.rotation.z = snapAge * 3.1
    }
    const aimStrength =
      match || stunned
        ? 0
        : Math.max(
            armed ? 0 : actor.brain?.shots ? 1 : 0.42,
            intent === "shoot" ? tell : 0,
            strike,
            snap * 0.39,
          )
    targetR.set(-0.392, -0.114 + gait * 0.127 * sin(stride), 0.251 + gait * 0.095 * cos(stride))
    hand.rotation.set(-0.281, -0.162, 0.053, "YXZ")
    if (armed) {
      const overhead = combo === 3
      const drawBack = prep * (1 - swing)
      const slash = side * (2 * ease(u, 0.033, 0.843) - 1)
      targetR.set(-0.373 - 0.144 * drawBack, -0.215 + 0.696 * drawBack, 0.268 - 0.216 * drawBack)
      hand.rotation.set(0.181 - 0.644 * drawBack, -0.294, 2.664 - 1.93 * drawBack, "YXZ")
      if (guard > 0.05) {
        targetR.lerp(v.set(-0.457, 0.06, 0.622), guard)
        adjust(hand, 0.153, -0.061, -1.331, guard)
      } else if (u > 0) {
        targetR.lerp(
          v.set(
            overhead ? -0.171 : slash * 0.382,
            0.421 + (overhead ? 0.423 - 0.674 * u : 0.156 * side * cos(pi * u)),
            0.713,
          ),
          swing,
        )
        adjust(
          hand,
          overhead ? -0.38 + 2.79 * u : 1.44 + 0.284 * side * cos(pi * u),
          overhead ? 0.08 : slash * 1.555,
          -0.42 * side,
          Math.sqrt(swing),
        )
      }
      if (intent === "parry") {
        targetR.lerp(v.set(-0.249, 0.621, 0.548), tell)
        adjust(hand, 0.371, 0.268, -0.312, tell)
      }
      adjust(hand, 0.222, -0.113, 0.188, draw)
    } else {
      targetR.lerp(
        v.set(-0.174, 0.406 + 0.628 * sin(pitch) + 0.058 * recoil, 0.735 * cos(pitch) - 0.154 * recoil),
        aimStrength,
      )
      hand.rotation.set(
        0.97 * (1 - aimStrength) - pitch * aimStrength - 0.267 * recoil,
        yaw + 0.082,
        -0.046,
        "YXZ",
      )
      if (reload) {
        targetR.lerp(v.set(-0.189, 0.361, 0.316), reload)
        adjust(hand, -0.53, -0.277, 0.97, reload)
      }
    }
    if (stowed) {
      targetR.set(-0.369, -0.297, 0.034)
      hand.rotation.set(1.52, -0.208, 0.03)
    }
    targetR.y += bodyY - 0.355 * draw
    const follow = swing ? 1 - (1 - smooth) ** 2 : smooth
    targetR.copy(wristR.lerp(targetR, follow))
    hand.quaternion.copy(priorR.slerp(hand.quaternion, follow))
    right(getShoulder(-1), targetR, pole.set(-0.453, -1, -0.37), t)
    hand.position.copy(targetR)
    hilt.visible = !armed
    stage.userData.sidearm.visible = stowed || armed
    gun.grip.visible = !armed && !stowed
    edge.visible = armed
    gun.slide.position.z = -recoil * 0.053
    gun.flash.visible = !stowed && recoil > 0.41 && intent !== "snap"
    gun.flash.scale.setScalar(0.161 + recoil)
  }
  return { root, update, edge, hand, handL: fingers.hand, mask, hitLight: linen.emissive }
}

function cycleTime(stride, gait) {
  return gait * sin(stride)
}
