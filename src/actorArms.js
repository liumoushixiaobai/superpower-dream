import { swordSteel } from "./dreamBlade.js"
import {
  group,
  p,
  pi,
  tau,
  cos,
  sin,
  sides,
  oval,
  coil,
  carve,
  cast,
  patch,
  vane,
  rim,
  brush,
  flare,
  ink,
  dusk,
  wax,
  basalt,
  mint,
  tide,
  gold,
  umber,
  moon,
} from "./actorSculpt.js"

import * as T from "three"
function digit(o, samples) {
  // One smooth centreline crosses the two folds. All the digits have
  // identical sampling in their three poses so that morphs stay attached.
  const path = new T.CatmullRomCurve3(
    samples.map(([x, y, z]) => new T.Vector3(x, y, z)),
    false,
    "catmullrom",
    0.46,
  )
  const n = MOBILE ? 12 : 21
  const transported = path.computeFrenetFrames(n, false)
  const point = (t, u, d = 0) => {
    const k = Math.min(2, Math.floor(t * 3))
    const j = Math.round(t * n)
    const r = T.MathUtils.lerp(samples[k][3], samples[k + 1][3], t * 3 - k)
    const taper = t > 0.858 ? Math.sqrt(1 - ((t - 0.858) / 0.142) ** 2) : 1
    const width = (r * (0.956 + 0.064 * cos(6 * pi * t)) + d) * (Number.isFinite(taper) ? taper : 0)
    return path
      .getPoint(t)
      .addScaledVector(transported.normals[j], width * cos(tau * u))
      .addScaledVector(transported.binormals[j], width * sin(tau * u))
      .toArray()
  }
  patch(o, 0x22222e, MOBILE ? 8 : 12, n, (u, v) => point(v, u), 4)
  patch(o, 0x702535, 1, n, (u, v) => point(v, 0.227 + 0.029 * u, 0.00093), 4)
}
function spark(hand) {
  const glow = new T.Mesh(
    new T.PlaneGeometry(0.47, 0.47),
    new T.ShaderMaterial({
      depthWrite: false,
      transparent: true,
      side: T.DoubleSide,
      forceSinglePass: true,
      blending: T.AdditiveBlending,
      uniforms: { power: { value: 0 } },
      vertexShader: `
      varying vec2 disc;
      void main(){
        vec4 q=modelViewMatrix*vec4(0.,0.,0.,1.);
        q.xy+=position.xy*.59;
        q.z+=.019;
        disc=uv*2.-1.;
        gl_Position=projectionMatrix*q;
      }`,
      fragmentShader: `
      varying vec2 disc; uniform float power;
      void main(){
        vec2 q=abs(disc);
        float dist=length(q);
        float ray=exp(-92.*min(q.x,q.y)-3.*dist)+.6*exp(-62.*abs(q.x-q.y)-4.*dist);
        float halo=exp(-dist*5.)+exp(-dist*19.);
        vec3 c=mix(vec3(1.,.006,.0004),vec3(1.,.89,.67),exp(-dist*16.));
        gl_FragColor=vec4(c,power*(.71*halo+ray)*smoothstep(.0,.43,1.-dist));
        #include <colorspace_fragment>
      }`,
    }),
  )
  glow.position.set(0.08, 0.215, 0.118)
  hand.add(glow)
  return (k) => {
    glow.visible = k > 0.01
    glow.material.uniforms.power.value = k
  }
}

function leftHand(o, pose) {
  // The pad of the middle finger meets the thumb before it slips down
  // into the palm. The index remains up; ring and little fingers brace.
  const contact = pose === 1,
    click = pose === 2
  carve(
    o,
    ink,
    [
      [0, 0.059, 0.048],
      [0.054, 0.079, 0.054],
      [0.127, 0.092, 0.044],
      [0.178, 0.072, 0.036],
      [0.187, 0.021, 0.018],
    ],
    7,
    0.013,
  )
  for (const s of sides)
    coil(
      o,
      dusk,
      [
        [0.039 * s, 0.036, -0.038, 0.008],
        [0.049 * s, 0.089, -0.044, 0.011],
        [0.027 * s, 0.168, -0.036, 0.006],
      ],
      4,
      5,
    )
  oval(o, basalt, 0.037, 0.074, 0.026, 0.089, 0.124, 0.074, 0.31, 7)
  const thumb = contact
    ? [
        [0.063, 0.066, 0.022, 0.034],
        [0.092, 0.107, 0.059, 0.029],
        [0.101, 0.157, 0.095, 0.025],
        [0.083, 0.198, 0.096, 0.022],
      ]
    : click
      ? [
          [0.063, 0.066, 0.022, 0.034],
          [0.096, 0.116, 0.04, 0.029],
          [0.146, 0.166, 0.045, 0.025],
          [0.172, 0.205, 0.027, 0.022],
        ]
      : [
          [0.063, 0.066, 0.022, 0.034],
          [0.106, 0.103, 0.056, 0.029],
          [0.142, 0.129, 0.076, 0.025],
          [0.152, 0.158, 0.08, 0.022],
        ]
  digit(o, thumb)
  for (let i = 0; i < 4; i++) {
    const x = 0.061 - 0.043 * i,
      y = [0.154, 0.172, 0.16, 0.139][i]
    const curled = (i > 1 && pose !== 0) || (i === 1 && click)
    const angle = (1.47 - i) * 0.146 + (click && i === 0 ? 0.231 : 0)
    const length = [0.164, 0.182, 0.159, 0.129][i],
      finger = [[x, y, 0, 0.024 - i * 0.001]]
    let X = x,
      Y = y,
      Z = 0
    for (let j = 0; j < 3; j++) {
      const curl = curled
        ? [0.59, 1.91, 2.83][j]
        : (contact ? [0.19, 0.59, 1.43] : [0.075, 0.32, 0.519])[j] - (click ? 0.31 : 0)
      const size = length * [0.441, 0.337, 0.222][j]
      X += sin(angle) * size * cos(curl)
      Y += cos(angle) * size * cos(curl)
      Z += sin(curl) * size
      finger.push([X, Y, Z, 0.023 - 0.0024 * j - 0.001 * i])
    }
    digit(
      o,
      i === 1 && contact
        ? [
            [x, y, 0, 0.023],
            [0.014, 0.238, 0.047, 0.022],
            [0.038, 0.249, 0.102, 0.02],
            [0.071, 0.221, 0.109, 0.017],
          ]
        : finger,
    )
  }
}

export function snapGlove(parent, m) {
  const hand = group(parent)
  const forms = [0, 1, 2].map((pose) => {
    const temp = group(hand)
    leftHand(temp, pose)
    const mesh = cast(temp, m)
    if (pose) temp.removeFromParent()
    return mesh
  })
  // Pose morphs are built from matching swept sections. Moving fingers,
  // stitched joints and knuckles therefore cost one draw call on mobile.
  const mesh = forms[0],
    geometry = mesh.geometry
  for (const key of ["position", "normal"])
    geometry.morphAttributes[key] = forms.slice(1).map((f) => f.geometry.attributes[key])
  mesh.updateMorphTargets()
  const light = spark(hand)
  return {
    hand,
    set(ready, release) {
      light(ready * ready + release * 0.68)
      mesh.morphTargetInfluences[0] = ready * (1 - release)
      mesh.morphTargetInfluences[1] = release
    },
  }
}

export function weaponHand(parent, m) {
  const hand = group(parent)
  carve(
    hand,
    ink,
    [
      [-0.098, 0.028, 0.033, -0.043, -0.012],
      [-0.058, 0.048, 0.061, -0.04, -0.019],
      [0.011, 0.052, 0.074, -0.041, -0.018],
      [0.074, 0.041, 0.056, -0.051, -0.018],
      [0.089, 0.027, 0.021, -0.043],
    ],
    7,
  )
  oval(hand, dusk, -0.052, 0.013, -0.016, 0.071, 0.136, 0.121, 0, 4)
  for (let i = 0; i < 4; i++) {
    const y = 0.064 - i * 0.039
    const z = i === 0 ? 0.036 : 0
    digit(hand, [
      [-0.057, y - 0.017, -0.016, 0.024],
      [-0.054, y, 0.042 + z, 0.024],
      [-0.013, y - 0.003, 0.059 + z, 0.022],
      [0.029, y - 0.011, 0.038 + z, 0.019],
    ])
  }
  digit(hand, [
    [0.015, 0.013, -0.068, 0.032],
    [0.044, 0.044, -0.026, 0.029],
    [0.067, 0.029, 0.021, 0.026],
    [0.048, 0.006, 0.048, 0.021],
  ])

  cast(hand, m)
  return hand
}

export function pistol(parent, m) {
  const grip = group(parent)
  // The proportions and ivory rail inlay match the first-person slide.
  p(grip, "soft", basalt, 0, -0.009, -0.011, 0.059, 0.219, 0.08, 0.172, 0, 0, 7)
  p(grip, "soft", gold, 0, -0.124, -0.023, 0.073, 0.023, 0.088, 0.096, 0, 0, 1)
  p(grip, "soft", dusk, 0, 0.079, 0.081, 0.078, 0.053, 0.314, 0, 0, 0, 5)
  p(grip, "soft", gold, 0, 0.054, 0.144, 0.06, 0.014, 0.142, 0, 0, 0, 1)
  coil(
    grip,
    ink,
    [
      [0, 0.062, 0.122, 0.009],
      [0, -0.003, 0.119, 0.008],
      [0, -0.013, 0.054, 0.009],
      [0, 0.018, 0.001, 0.01],
    ],
    1,
  )
  coil(
    grip,
    gold,
    [
      [0, 0.059, 0.059, 0.009],
      [0, 0.037, 0.054, 0.007],
      [0, 0.023, 0.064, 0.004],
    ],
    5,
  )
  cast(grip, m)
  const slide = group(grip)
  p(slide, "soft", 0x26364f, 0, 0.14, 0.128, 0.092, 0.102, 0.422, 0, 0, 0, 5)
  p(slide, "soft", basalt, 0, 0.197, 0.132, 0.041, 0.013, 0.393, 0, 0, 0, 7)
  p(slide, "soft", gold, 0, 0.143, 0.277, 0.099, 0.105, 0.016, 0, 0, 0, 1)
  for (const s of sides) {
    p(slide, "soft", wax, s * 0.046, 0.143, 0.144, 0.009, 0.053, 0.219, 0, 0, 0, 4)
    p(slide, "soft", gold, s * 0.046, 0.108, 0.142, 0.008, 0.006, 0.262, 0, 0, 0, 1)
    for (let j = 0; j < 8; j++) {
      if (j < 5)
        p(slide, "cube", basalt, s * 0.048, 0.143, -0.058 + 0.014 * j, 0.006, 0.059, 0.007, 0.328, 0, 0, 0)
      p(
        slide,
        "soft",
        j % 2 ? tide : gold,
        s * 0.05,
        0.142,
        0.066 + 0.023 * j,
        0.004,
        0.034,
        0.008,
        sin(j * 1.8),
        0,
        0,
        1,
      )
    }
    p(slide, "soft", gold, s * 0.023, 0.207, -0.041, 0.021, 0.029, 0.026, 0, 0, 0, 1)
    p(slide, "soft", mint, s * 0.022, 0.207, -0.056, 0.012, 0.01, 0.004, 0, 0, 0, 2)
  }
  for (let [r, z, c] of [
    [0.039, 0.344, ink],
    [0.038, 0.352, gold],
    [0.027, 0.361, basalt],
  ])
    p(slide, "pole", c, 0, 0.14, z, 2 * r, 0.012, 2 * r, pi / 2, 0, 0, 1)
  cast(slide, m)
  const flash = group(slide, 0, 0.14, 0.366)
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4
    vane(
      flash,
      i % 2 ? gold : wax,
      (t, w, h) => [
        0.104 * t * cos(a) + w * 0.022,
        0.104 * t * sin(a) + h * 0.014,
        t * (i % 2 ? 0.282 : 0.178),
      ],
      2,
    )
  }
  cast(flash, m)
  return { grip, slide, flash }
}

export function sword(parent, m) {
  const grip = group(parent)
  const steel = swordSteel(grip)
  steel.position.y = 0.046
  cast(grip, m)
  return grip
}

// The grip and the sidearm only appear on the costume while stowed.
export function sheath(chest, m) {
  const rig = group(chest, -0.188, 0.45, -0.176)
  rig.rotation.z = 0.4
  rig.rotation.x = 0.015
  const nickel = 0x9199a5,
    leather = 0x181820
  carve(
    rig,
    leather,
    [
      [-1.198, 0.002, 0.016],
      [-1.159, 0.017, 0.023],
      [-0.69, 0.024, 0.026],
      [-0.117, 0.027, 0.028],
      [-0.061, 0.027, 0.028],
    ],
    7,
  )
  for (const side of sides)
    coil(
      rig,
      nickel,
      [
        [0.001 * side, -1.196, 0, 0.001],
        [0.017 * side, -1.155, 0, 0.0016],
        [0.027 * side, -0.105, 0, 0.002],
      ],
      1,
    )
  carve(
    rig,
    nickel,
    [
      [-0.113, 0.028, 0.029],
      [-0.107, 0.031, 0.031],
      [-0.064, 0.031, 0.031],
      [-0.058, 0.027, 0.03],
    ],
    1,
  )
  cast(rig, m)
  const hilt = group(rig)
  carve(
    hilt,
    ink,
    [
      [-0.059, 0.027, 0.027],
      [-0.047, 0.023, 0.023],
      [0.203, 0.018, 0.021],
      [0.21, 0.016, 0.019],
    ],
    4,
  )
  carve(
    hilt,
    nickel,
    [
      [-0.072, 0.036, 0.038],
      [-0.068, 0.05, 0.052],
      [-0.061, 0.051, 0.053],
      [-0.058, 0.035, 0.039],
    ],
    1,
  )
  carve(
    hilt,
    nickel,
    [
      [0.186, 0.021, 0.024],
      [0.204, 0.021, 0.022],
      [0.209, 0.018, 0.021],
      [0.209, 0, 0],
    ],
    1,
  )
  for (let j = 0; j < 9; j++)
    for (const d of sides) {
      const y = -0.036 + j * 0.026
      patch(
        hilt,
        0x383642,
        14,
        2,
        (u, v) => {
          const a = tau * u,
            r = 0.024 - j * 0.00043
          return [sin(a) * r, y + 0.011 * d * cos(a) + v * 0.006, cos(a) * r]
        },
        4,
      )
    }
  cast(hilt, m)
  return hilt
}
export function holster(leg, m) {
  const base = group(leg, -0.153, -0.238, 0.008)
  base.rotation.x = 0.079
  p(base, "soft", basalt, 0, 0, 0, 0.062, 0.238, 0.102, 0.03, 0, 0, 7)
  p(base, "soft", ink, -0.018, -0.025, 0, 0.045, 0.157, 0.112, 0, 0, 0, 4)
  p(base, "soft", 0x69717f, -0.042, 0.048, 0, 0.005, 0.01, 0.047, 0, 0, 0, 1)
  carve(
    base,
    0x111018,
    [
      [-0.051, 0.151, 0.151, 0, 0.151],
      [-0.022, 0.15, 0.15, 0, 0.151],
    ],
    4,
  )
  cast(base, m)
  const grip = group(base)
  p(grip, "soft", 0x232332, 0, 0.126, -0.023, 0.052, 0.064, 0.111, 0, 0, 0, 7)
  p(grip, "soft", basalt, 0, 0.142, -0.075, 0.044, 0.056, 0.119, 0.17, 0, 0, 4)
  p(grip, "soft", 0x696879, 0, 0.151, -0.125, 0.045, 0.059, 0.016, 0.17, 0, 0, 1)
  cast(grip, m)
  return grip
}
