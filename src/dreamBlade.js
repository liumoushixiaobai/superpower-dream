// A single-edge steel in a laminated obsidian spine. Dimensions in the
// glove rig are millimetres. The guard, edge and trail share one pivot.
import * as T from "three"
import { V, grid, profile, piece as p, group, fuse, sin, cos, sides, pi, tau } from "./workshop.js"
import { grip } from "./grasp.js"
import { colors } from "./lands.js"
const jade = 0xacf6ff
const clamp = (x) => Math.max(0, Math.min(1, x)),
  ease = (x) => {
    let u = clamp(x)
    return u * u * (3 - 2 * u)
  }
// The two fighters share one forged blade, built in millimetres.
// A thin spine, slightly concave bevel and asymmetric tapered point.
const sweep = (t) => 16 * t * t + 11 * t ** 5,
  height = (t) => 76 + 844 * t
export function swordSteel(parent) {
  const steel = group(parent)
  steel.scale.setScalar(0.001)
  const N = MOBILE ? 36 : 72
  const foot = (t) => clamp((1 - t) / 0.084) ** 0.79
  for (const side of sides) {
    // The last few centimetres of the cutting edge lift into the spine.
    function band(a, b, za, zb, color, finish = 1, from = 0, to = 1) {
      const shape = grid(1, N, (u, v) => {
        const t = from + (to - from) * v
        const q = a + (b - a) * u,
          width = 20.35 - 4.2 * t
        return [
          sweep(t) + width * (1 - (1 - q) * foot(t)),
          height(t),
          side * (za + (zb - za) * u) * (1 - 0.47 * t) * foot(t),
        ]
      })
      p(steel, shape, color, 0, 0, 0, 1, 1, 1, 0, 0, 0, finish)
    }
    band(-1, -0.93, 0.06, 0.56, 0xf8fffe, 2)
    band(-0.93, -0.61, 0.56, 2.43, 0x96bfc7)
    band(-0.61, -0.413, 2.43, 2.56, 0x4afeab, 2)
    band(-0.413, 0.53, 2.56, 4.2, 0x3a4d65)
    band(0.53, 0.77, 4.2, 3.9, 0xc7d2d2)
    band(0.77, 1, 3.9, 3.7, 0x33424d)
    band(1, 1, 3.7, 0, 0x141f28)
    // Recessed ion channels taper into a single uninterrupted spine.
    band(0.03, 0.19, 3.52, 3.7, 0x0e151d, 1, 0.024, 0.85)
    band(0.082, 0.144, 3.62, 3.71, 0x60ffc2, 2, 0.039, 0.63)
    for (let j = 0; j < 4; j++) {
      p(
        steel,
        grid(1, 1, (u, t) => [-6 + u * 13, 112 + 8 * u + 5 * t + 12 * j, side * (2.95 + u * 0.99)]),
        0x080f18,
        0,
        0,
        0,
        1,
        1,
        1,
        0,
        0,
        0,
        1,
      )
    }
  }
  const dark = 0x111923
  const turn = (pts, dye, ratio = 1, style = 1) =>
    p(steel, profile(pts, 32), dye, 0, 0, 0, 1, 1, ratio, 0, 0, 0, style)
  // Split folded guard. Two chamfered planes cradle the hand.
  turn(
    [
      [0, 49],
      [19, 49],
      [24, 53],
      [23, 73],
      [19, 86],
      [0, 86],
    ],
    dark,
    0.69,
  )
  turn(
    [
      [19, 54],
      [24, 56],
      [24, 58],
      [22, 59],
    ],
    0x22ffd2,
    0.72,
    2,
  )
  turn(
    [
      [19, 62],
      [24, 63],
      [25, 69],
      [24, 72],
      [20, 75],
    ],
    0xadbeca,
    0.71,
  )
  for (const s of sides) {
    const wing = (t, u, offset) => {
      const w = s > 0 ? 47 : 32,
        z = 7.9 * (1 - 0.64 * t)
      return [
        s * (15 + w * t),
        64 + offset + (s > 0 ? 18 : -9) * t + 13 * t ** 4 + sin(tau * u) * (12 - 10 * t),
        cos(tau * u) * z,
      ]
    }
    p(
      steel,
      grid(12, 20, (u, t) => wing(t, u, 0)),
      0x24313f,
      0,
      0,
      0,
      1,
      1,
      1,
      0,
      0,
      0,
      1,
    )
    p(
      steel,
      grid(12, 20, (u, t) => wing(t, u, 4)),
      0xa2b6c2,
      0,
      0,
      0,
      1,
      1,
      1,
      0,
      0,
      0,
      1,
    )
    p(
      steel,
      grid(12, 1, (u, t) => wing(1 - 0.03 * t, u, 2)),
      0x30edb6,
      0,
      0,
      0,
      1,
      1,
      1,
      0,
      0,
      0,
      2,
    )
  }
  turn(
    [
      [0, -155],
      [15, -154],
      [18, -144],
      [15, -34],
      [18, 50],
      [19, 56],
      [0, 57],
    ],
    dark,
    0.798,
    0,
  )
  for (let j = 0; j < 16; j++) {
    p(
      steel,
      grid(32, 3, (u, t) => {
        const a = u * tau,
          y = -145 + j * 12.2 + t * 12 + 4 * sin(a)
        const r = 16.65 + 1.75 * Math.cos(((y + 145) / 200) * tau) + 0.56 * sin(t * pi)
        return [r * cos(a), y, r * 0.815 * sin(a)]
      }),
      0x202b37,
      0,
      0,
      0,
    )
  }
  turn(
    [
      [0, -161],
      [14, -159],
      [18, -156],
      [19, -154],
      [19, -143],
      [18, -142],
    ],
    0x6c8490,
    0.885,
  )
  turn(
    [
      [18, 48],
      [19, 49],
      [19, 54],
      [18, 55],
    ],
    0x909daa,
    0.87,
  )
  return steel
}
function model(palm, m) {
  const hilt = group(palm)
  const blade = swordSteel(hilt)
  blade.scale.setScalar(1)
  blade.rotation.y = -0.21
  blade.position.z = 0
  fuse(hilt, m, false)
  return hilt
}

function temper() {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    uniforms: {
      lightHue: { value: new T.Color(jade) },
      spark: { value: 0 },
      tick: { value: 0 },
      fire: { value: 0 },
    },
    vertexShader: `
      varying vec3 enamel,N,V,p;
      varying float metal;
      void main(){
        vec4 q=modelViewMatrix*vec4(position,1.);
        p=position;
        N=normalMatrix*normal; V=-q.xyz; metal=uv.x; enamel=color;
        gl_Position=projectionMatrix*q;
      }`,
    fragmentShader: `
      varying vec3 enamel,N,V,p; varying float metal;
      uniform vec3 lightHue;
      uniform float spark,tick,fire;
      void main(){
        vec3 n=normalize(N),v=normalize(V);
        n*=sign(dot(n,v));
        vec3 r=reflect(-v,n);
        float f=pow(1.-max(dot(v,n),0.),3.);
        float key=.18+.8*max(0.,dot(n,normalize(vec3(-.44,.83,.4))));
        float sky=smoothstep(-.27,.54,r.y);
        // A single moving softbox reflected across the differently polished faces.
        float reflected=r.y-.41*r.x+.00395*p.y;
        float reflection=exp(-8.*pow(abs(reflected-1.9),2.))+.67*exp(-12.*pow(abs(reflected-3.48),2.));
        float hamon=sin(.078*p.y+.62*sin(.052*p.y))+.31*sin(.254*p.y+.23*p.x);
        float w=20.35-4.2*clamp((p.y-76.)/844.,0.,1.);
        float forge=dot(p.xz,vec2(.943,.334))-16.*pow(max(0.,(p.y-76.)/844.),2.);
        float temper=1.-smoothstep(-1.3,1.4,forge+.63*w-hamon);
        float frost=sin(.46*p.y+.87*sin(p.y*.15));
        vec3 env=mix(vec3(.13,.17,.23),vec3(.96,.993,1.),sky);
        vec3 dye=enamel*key;
        if(metal>.5){
          float edge=step(1.5,metal);
          dye=enamel*(.21+env*.35+1.1*reflection+.014*frost);
          dye+=f*(.065+.19*reflection)*vec3(.83,.93,1.);
          if(p.y>91.) {
            dye+=.17*smoothstep(.2,.75,enamel.g)*vec3(.77,.91,1.);
            dye*=.83+.17*temper+.035*hamon+.085*reflection;
            dye+=.064*vec3(.8,.89,1.)*cos(.3*forge+.011*p.y);
          }
          dye=mix(dye,mix(lightHue*(1.19+.18*sin(tick*8.-.013*p.y)),vec3(1.13,1.18,1.23),enamel.r*.67),edge);
          dye+=(.65*f+.4*edge+.15)*spark*lightHue;
          dye+=vec3(.9,.19,.03)*fire*(edge*.66+.12*reflection);
        }
        gl_FragColor=vec4(dye,1.);
        #include <colorspace_fragment>
      }`,
  })
}

// Curves run off the same action clock as the edge collider. The hand can
// sweep across the view, but the hilt stays in the bottom third at contact.
function animation() {
  const axis = V(),
    tip = V(),
    idle = V(),
    hand = V(),
    temp = V(),
    rest = V(),
    lateral = V(),
    back = V(),
    basis = new T.Matrix4()
  return (o, b, aspect, bob, u, guard) => {
    const reach = Math.min(1, aspect / 1.32),
      width = Math.min(1.2, aspect * 0.64)
    idle.set(0.247 * width, -0.183 + bob, -0.49)
    rest.set(0.017 + 0.014 * sin(bob * 90), 0.91, -0.66)
    let twist = -0.38
    if (b.attacking) {
      const heavy = b.combo === 3
      const bite = ease((u - 0.116) / 0.378),
        prep = ease(u / 0.156),
        back = ease((u - 0.51) / 0.49)
      const swing = prep * (1 - back)
      const arc = b.side * (1 - bite * 2),
        mid = sin(bite * pi)
      if (b.dash) {
        const lunge = ease(u / 0.31) * (1 - ease((u - 0.42) / 0.38))
        hand.set(0.23 - 0.125 * lunge, -0.247 + 0.095 * lunge, -0.345 - 0.38 * lunge)
        tip.set(-0.16 - 0.5 * bite, 0.175 - 0.49 * bite, -0.85)
        twist = -0.38 + 0.62 * swing
      } else if (heavy) {
        hand.set(0.203 * arc, -0.078 - 0.202 * bite, -0.428 - 0.21 * mid)
        tip.set(0.31 * arc, arc * b.side * 1.16 + 0.35, -0.82)
        twist = (-0.2 + 0.33 * bite) * swing - 0.38 * (1 - swing)
      } else {
        hand.set(0.244 * arc + 0.04, -0.171 - 0.053 * bite + 0.029 * mid, -0.439 - 0.163 * mid)
        tip.set(1.2 * arc, 0.49 * arc + 0.42, -0.84)
        twist = (-0.16 * arc + b.side * 0.11) * swing - 0.38 * (1 - swing)
      }
      idle.lerp(hand, swing)
      rest.lerp(tip, swing)
    } else if (guard > 0) {
      idle.lerp(hand.set(0.281, -0.102 - 0.03 * b.flash, -0.503 - 0.04 * b.flash), guard)
      rest.lerp(tip.set(-1, 0.606, -0.21), guard)
      twist = -0.38 + 0.38 * guard
    }
    idle.y -= b.draw * 0.237
    idle.x += b.draw * 0.091
    rest.x += b.draw * 1.15
    rest.y -= b.draw * 0.82
    axis.copy(rest).normalize()
    o.position.copy(idle)
    // Solve the hand frame from grip axis and elbow every frame. The
    // dorsal side stays outside the arc, including a cross-body parry.
    back.set(0.44, -0.37, -0.09).sub(idle).normalize()
    back.addScaledVector(axis, -back.dot(axis))
    if (back.lengthSq() < 0.015) back.set(0.42, -0.36, 1)
    lateral.crossVectors(axis, back).normalize()
    back.crossVectors(lateral, axis).normalize()
    o.quaternion.setFromRotationMatrix(basis.makeBasis(lateral, axis, back))
    o.rotateY(twist)
    o.scale.setScalar(0.00118 * reach)
    // Offset the pivot to the wrist for a restrained recoil on contact.
    o.position.add(temp.set(0, -0.019 * b.flash, 0.036 * b.flash).applyQuaternion(o.quaternion))
    o.updateMatrix()
  }
}
function streak(scene, uniforms) {
  const segments = MOBILE ? 12 : 24
  const geo = grid(1, segments, () => [0, 0, 0])
  const buf = geo.attributes.position
  buf.setUsage(T.DynamicDrawUsage)
  const fade = { value: 1 }
  const ribbon = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: { ...uniforms, fade },
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      forceSinglePass: true,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 v;
      void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v; uniform vec3 lightHue; uniform float fade,fire,tick;
      void main(){
        float t=v.y, h=v.x, edge=smoothstep(.95,1.,h), ember=sin(h*29.+6.1*t+12.*tick);
        float a=(.047+.26*pow(h,2.)+.63*edge+.13*fire*ember)*smoothstep(0.,.46,h)*t*t*fade;
        vec3 c=mix(lightHue,vec3(1.,.98,.85),.69*edge);
        gl_FragColor=vec4(c,a);
        #include <colorspace_fragment>
      }`,
    }),
  )
  ribbon.frustumCulled = false
  scene.add(ribbon)
  const p = V(),
    base = V(),
    tip = V()
  const track = Array.from({ length: segments + 1 }, () => ({ a: V(), b: V(), age: 0 }))
  let serial,
    previous,
    count = 0
  return (b, root, reduced) => {
    const t = b.progress
    if (!b.attacking || serial !== b.serial || previous !== b || t < 0.08 || t > 0.81) {
      ribbon.visible = false
      count = 0
      serial = b.serial
      previous = b
      if (!b.attacking || t < 0.08 || t > 0.81) return
    }
    function sample(v, out) {
      return out.set(0.978 * sweep(v) - 18, height(v), 0.209 * sweep(v) - 12).applyMatrix4(root.matrix)
    }
    sample(0.086, base)
    sample(0.999, tip)
    const head = track[0],
      span = head.b.distanceTo(tip)
    if (span > 1.21 || head.age > t) count = 0
    if ((!count || span > 0.012) && t <= 0.68) {
      const q = track.pop()
      track.unshift(q)
      q.a.copy(base)
      q.b.copy(tip)
      q.age = t
      count = Math.min(track.length, count + 1)
    }
    while (count && t - track[count - 1].age > 0.21) count--
    ribbon.visible = count > 1
    if (!ribbon.visible) return
    fade.value =
      (b.dash ? 1.09 : b.contacted.size ? 0.82 : 0.49) * (reduced ? 0.27 : 1) * (1 - ease((t - 0.58) / 0.23))
    for (let j = 0; j <= segments; j++) {
      const f = (1 - j / segments) * (count - 1),
        k = Math.floor(f)
      for (let side = 0; side < 2; side++) {
        const key = side ? "b" : "a"
        p.copy(track[k][key]).lerp(track[Math.min(count - 1, k + 1)][key], f - k)
        if (!side) p.lerp(track[k].b, 0.33 * (1 - j / segments))
        buf.setXYZ(j * 2 + side, p.x, p.y, p.z)
      }
    }
    buf.needsUpdate = true
  }
}

export function dreamBlade(scene, hand, gun) {
  const mat = temper(),
    root = group(scene),
    hilt = model(root, mat),
    fit = grip(root),
    pose = animation(),
    trail = streak(scene, mat.uniforms)
  const uni = mat.uniforms
  let guard = 0,
    last = 0,
    prev
  return (game, aspect, bob, reduced) => {
    const b = game.blade
    const active = !!b && game.weapon === "blade"
    gun.visible = !active
    hand.root.visible = !active
    root.visible = active
    if (!active) {
      if (b) hand.root.position.y -= b.draw * 0.26
      guard = 0
      trail({ attacking: false }, root, reduced)
      return
    }
    const dt = prev === game ? clamp(game.age - last) : 0
    last = game.age
    prev = game
    guard += ((b.guard ? 1 : 0) - guard) * (1 - Math.exp(-dt * 37))
    const flame = game.fire && game.flames.visualLevel
    uni.lightHue.value.set(
      flame ? (flame === 2 ? 0xfffdf6 : 0xd68aff) : game.active ? colors[game.active] : 0x41ff9a,
    )
    uni.tick.value = game.sceneryTime
    uni.spark.value = (b.flash + (game.player.charged ? 0.15 : 0)) * (reduced ? 0.27 : 1)
    uni.fire.value = game.fire ? 0.34 + (0.65 * game.flames.visualHeat) / 100 : 0
    pose(root, b, aspect, bob, b.progress, guard)
    fit()
    trail(b, root, reduced)
  }
}
