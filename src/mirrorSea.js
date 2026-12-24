// The last dream. Floating objects use metres, including the steps above
// the lagoon. The sea and the mirror render the same animated cast.
import * as T from "three"
import { path, cargo, width, floor, zAt, clamp, colors } from "./lands.js"
import { V, grid, profile, strip, piece as p, group, fuse, sin, cos, sides, pi, tau } from "./workshop.js"
import { mirrorSelf } from "./mirrorSelf.js"
import { lookingGlass } from "./lookingGlass.js"
import { prefs } from "./ui.js"
const gold = 0xd89341,
  white = 0xffedd1,
  moon = 0xffdb83,
  ink = 0x201b42
const smooth = (x) => {
  const u = clamp(x, 0, 1)
  return u * u * (3 - 2 * u)
}
function line(root, points, dye, finish = 1, n = 5) {
  p(root, strip(points, n), dye, 0, 0, 0, 1, 1, 1, 0, 0, 0, finish)
}
// All interactive cover is drawn inside the same box that stops a shot.
// The short pier and tall beacon belong to the ruins of the moon gates.
export function reliquary(o, kind) {
  const stone = 0x46505f,
    ash = 0x868582
  if (kind === "drum") {
    const jar = profile(
      [
        [0, -0.48],
        [0.23, -0.48],
        [0.25, -0.45],
        [0.27, -0.38],
        [0.399, -0.23],
        [0.457, -0.11],
        [0.46, 0.08],
        [0.39, 0.25],
        [0.23, 0.35],
        [0.21, 0.414],
        [0.23, 0.44],
        [0.23, 0.48],
        [0, 0.48],
      ],
      26,
    )
    p(o, jar, 0xa33b29, 0, 0, 0, 1, 1, 1, 0, 0, 0, 4)
    for (const h of [-0.092, -0.027, 0.065]) p(o, "rim", gold, 0, h, 0, 0.461, 0.461, 0.23, pi / 2, 0, 0, 1)
    p(o, "pole", moon, 0, 0.49, 0, 0.43, 0.031, 0.43, 0, 0, 0, 2)
    return
  }
  const tall = kind === "pipe"
  const ring = (width, y, h, c = stone, style = 0) =>
    p(o, "soft", c, 0, y, 0, width, h, width, 0, 0, 0, style)
  ring(1, -0.415, 0.17)
  ring(0.916, -0.279, 0.126, ash)
  ring(0.81, -0.15, 0.14)
  ring(0.79, -0.07, 0.023, gold, 1)
  ring(0.72, tall ? 0 : 0.142, tall ? 0.117 : 0.389)
  if (tall) {
    for (const x of sides)
      for (const z of sides) p(o, "cube", ink, 0.276 * x, 0.215, 0.276 * z, 0.071, 0.35, 0.071)
    p(o, "pole", 0xffbe70, 0, 0.201, 0, 0.37, 0.29, 0.37, 0, 0, 0, 2)
    ring(0.812, 0.37, 0.083)
  }
  ring(0.92, 0.448, 0.106, ash)
}
export function mirrorSea(options) {
  const portal = thresholdMirror(options)
  islands(options)
  eclipse(options)
  farShore(options)
  moonGates(options)
  saltMarsh(options)
  return lookingGlass({ ...options, portal })
}

// Inlaid ridges follow exactly the same heightfield used by player, rival
// and ballistic traces. The darker flats are submerged by six centimetres.
function islands({ root, m, pavement, end }) {
  const pathMesh = grid(MOBILE ? 68 : 128, 3 * (end + 6), (u, t) => {
    const d = t * (end + 6) - 4,
      x = path(4, d) + (u * 2 - 1) * width(4, d)
    return [x, floor(4, d, x), zAt(d), x / 5.4, d / 5.4]
  })
  const dye = [],
    verts = pathMesh.attributes.position
  for (let j = 0; j < verts.count; j++) {
    const h = verts.getY(j),
      a = verts.getX(j),
      b = verts.getZ(j)
    const narrow = smooth(Math.abs(1.5 * sin(0.79 * b) + 2.1 * sin(a * 0.89)) * 0.69)
    const t = 0.85 + 0.09 * narrow + 0.16 * cos(h * 19)
    dye.push(t, 0.84 * t, 0.76 * t)
  }
  pathMesh.setAttribute("color", new T.Float32BufferAttribute(dye, 3))
  const road = new T.Mesh(pathMesh, pavement)
  road.receiveShadow = true
  root.add(road)
  const shore = group(root)
  for (const s of sides) {
    const arc = []
    for (let d = -3; d <= end; d++) {
      const x = path(4, d) + s * width(4, d)
      arc.push([x, floor(4, d, x) + 0.081, zAt(d), 0.018])
    }
    line(shore, arc, 0xc49a66, 1, 4)
  }
  // Scribe each foundation to the actual slope. A lamp can rise under
  // inverted gravity, but the cut stone below the footing stays behind.
  for (const site of cargo(4)) {
    const { x, y, z } = site.home,
      base = y - site.h * 0.5
    if (site.kind === "drum") continue
    for (const s of sides)
      for (const vertical of [true, false]) {
        const side = grid(10, 1, (u, v) => {
          const px = x + site.w * 0.494 * (vertical ? s : 2 * u - 1)
          const pz = z + site.l * 0.494 * (vertical ? 2 * u - 1 : s)
          const h = Math.min(base - 0.15, floor(4, 6.6 - pz, px) - 0.14)
          return [px, h + v * (base + 0.077 - h), pz]
        })
        p(shore, side, 0x384355, 0, 0, 0)
      }
  }
  fuse(shore, m, false)
}

function eclipse({ root, m, motions, rng }) {
  const apse = group(root, 1, 20, -98),
    limb = group(apse),
    radius = 14.5
  const hue = new T.Color(),
    reveal = { value: 0 },
    opal = { value: new T.Color(0xffb266) }
  const sphere = new T.Mesh(
    new T.SphereGeometry(radius, 56, 36),
    new T.ShaderMaterial({
      uniforms: { reveal, opal },
      vertexShader: `varying vec3 n,v;void main(){ n=normalMatrix*normal;
       vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec3 n,v;uniform float reveal;uniform vec3 opal;
    void main(){ vec3 N=normalize(n);float edge=1.-max(0.,dot(N,normalize(v)));
      float limb=pow(edge,3.7);
      float mask=.5+.5*sin(6.*N.y+3.*N.x);
      float iris=atan(N.y,N.x);
      float contour=.5+.25*sin(41.*iris+4.*mask)+.25*sin(72.*iris+6.*mask);
      vec3 dark=vec3(.003,.008,.044)+vec3(.078,.053,.11)*mask*edge+vec3(.095,.018,.125)*edge;
      dark+=opal*(.012+.13*edge*edge)*contour;
      vec3 c=mix(dark,vec3(1.57,.86,.25),reveal)+opal*(limb*.8+3.*pow(edge,12.));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
    }),
  )
  apse.add(sphere)
  const halo = new T.Mesh(
    new T.PlaneGeometry(76, 76),
    new T.ShaderMaterial({
      uniforms: { reveal, opal },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 pt;void main(){pt=(uv-.5)*5.24;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 pt;uniform float reveal;uniform vec3 opal;
    void main(){float d=length(pt);float a=atan(pt.y,pt.x);
      float ray=.45+.13*sin(31.*a+.73*sin(6.*a))+.13*cos(71.*a)+.23*pow(abs(cos(a*16.)),10.);
      float f=exp(-max(0.,d-.95)*(4.3-2.7*ray))*.48+1.4*exp(-max(0.,d-1.)*18.);
      gl_FragColor=vec4(opal,f*(.68+.38*reveal)*(1.-smoothstep(1.67,2.44,d)));
      #include <colorspace_fragment>
    }`,
    }),
  )
  apse.add(halo)
  for (let i = 0; i < 5; i++) {
    const r = radius + 0.56 + 0.64 * i
    p(limb, "wire", i % 2 ? gold : moon, 0, 0, -0.48, r, r, i === 0 ? 9.4 : 3, 0, 0, 0, i % 2 ? 1 : 2)
  }
  for (let j = 0; j < 144; j++) {
    const a = (tau * j) / 144,
      r = 18.8
    const size = j % 12 ? (j % 3 ? 0.43 : 1.43) : 4.6
    p(
      limb,
      "gem",
      j % 3 ? white : moon,
      -sin(a) * (r + size * 0.42),
      cos(a) * (r + size * 0.42),
      0,
      0.093 + 0.051 * size,
      size,
      0.29,
      0,
      0,
      a,
      2,
    )
  }
  fuse(limb, m, false)
  let angle = 0,
    shift = 0
  motions.push((g) => {
    const dt = g.sceneryDelta,
      change = 1 - Math.exp(-dt * 3)
    angle += ((g.lift ? 1 : 0) - angle) * change
    shift += ((g.passed ? 1 : 0) - shift) * (1 - Math.exp(-dt * 1.1))
    reveal.value = shift
    hue.set(g.active ? colors[g.active] : 0xffb96c)
    opal.value.lerp(hue, change)
    limb.rotation.z = g.sceneryTime * 0.023 + angle * 0.68
    apse.position.y = 24 + shift * 7 + angle * 4
    apse.position.z = -98 - Math.max(0, g.d - 44) * 0.72
  })
}
// The lintel is a single circular opening at the first bend. Its
// reflection and the next, tilted portal align as the tide turns.
export function moonArch(gate, m, r) {
  const wall = group(gate)
  // Dress a cut-stone arch with fitted voussoirs. It is anchored outside the walkable lanes.
  const n = MOBILE ? 31 : 43
  for (let i = 0; i < n; i++) {
    const span = (pi * 1.24) / n,
      a = (i + 0.5) * span - 0.12 * pi
    const block = group(wall, r * cos(a), r * sin(a), 0)
    block.rotation.z = a - pi / 2
    const shape = new T.BoxGeometry(1, 1, 1, 2, 2, 1)
    const v = shape.attributes.position
    const keystone = i === (n - 1) / 2
    const h = keystone ? 2.24 : 1.26
    for (let j = 0; j < v.count; j++) v.setX(j, v.getX(j) * (r + h * v.getY(j)) * span * 0.991)
    p(
      block,
      shape,
      keystone ? 0x967447 : i % 5 === 1 ? 0xaca79b : 0x8e9192,
      0,
      0,
      0,
      1,
      h,
      keystone ? 2.12 : 1.62,
    )
    for (const z of sides) {
      p(block, "cube", 0x4a4c5a, 0, 0.13, 0.826 * z, r * span * 0.989, 0.79, 0.104)
      p(block, "cube", 0xcea470, 0, -0.315, 0.88 * z, r * span, 0.071, 0.072, 0, 0, 0, 1)
    }
  }
  for (const sign of sides) {
    const x = sign * r
    p(wall, "cube", 0x515868, x, -1.26, 0, 1.55, 3.6, 1.82)
    p(wall, "cube", 0xa39478, x, 0.37, 0, 1.86, 0.28, 2.13)
  }
  fuse(wall, m, false)
}

function moonGates({ root, m, motions }) {
  const frames = []
  for (const [d, s, r, offset] of [
    [28, 1, 17.8, 0.28],
    [51, -1, 16.8, 0.47],
    [-12, 1, 10.8, 0.4],
  ]) {
    const gate = group(root, path(4, d) + s * offset, 0, zAt(d))
    moonArch(gate, m, r)
    gate.rotation.order = "YXZ"
    frames.push({ gate, s, d })
  }
  let tilt = 0
  motions.push((g) => {
    tilt += ((g.lift ? 1 : 0) - tilt) * (1 - Math.exp(-g.sceneryDelta * 2.36))
    for (const { gate, s, d } of frames) {
      gate.rotation.y = d === 28 ? -0.31 : 0.25
      gate.position.y = -1.4 + tilt * 10
      gate.rotation.x = s * (0.12 + 0.42 * tilt)
    }
  })
}

// An upright aperture for the first encounter. Only the first gesture
// breaks the correspondence. Nothing here owns input or the simulation.
function thresholdMirror({ root, m, motions, clouds, rng }) {
  const rig = group(root, 0, 1.77, 1.59),
    border = group(rig),
    inside = group(rig)
  const actor = mirrorSelf(inside, m)
  const pane = new T.Mesh(
    new T.CircleGeometry(1, 80),
    new T.ShaderMaterial({
      uniforms: { map0: { value: clouds }, time: { value: 0 }, read: { value: 0 } },
      vertexShader: `varying vec2 uv0;void main(){uv0=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 uv0;uniform sampler2D map0;uniform float time,read;
    void main(){
      float f=texture2D(map0,uv0*.74+vec2(time*.04,.0)).g;
      float r=length(uv0);
      float a=atan(uv0.y,uv0.x);
      vec3 sky=mix(vec3(.08,.16,.21),vec3(.016,.012,.068),smoothstep(-.9,.48,uv0.y));
      float veil=cos(a*8.+time+.17*sin(5.*r+f));
      sky+=vec3(.02,.15,.13)*pow(r,4.)*(.7+.3*veil)+f*.061;
      sky+=vec3(.07,.12,.19)*pow(1.-abs(uv0.x),4.);
      sky+=vec3(.34,.16,.04)*pow(r,25.);
      sky+=read*read*vec3(.14,.094,.21)*(.5+.5*cos(8.*r-6.*time));
      gl_FragColor=vec4(sky,1.);
      #include <colorspace_fragment>
    }`,
    }),
  )
  pane.position.z = -0.43
  pane.scale.set(1.45, 1.87, 1)
  inside.add(pane)
  for (const j of [0, 1, 2]) {
    p(
      border,
      j < 2 ? "rim" : "wire",
      [ink, gold, moon, gold][j],
      0,
      0,
      -0.39,
      1.43 + 0.064 * j,
      1.87 + 0.06 * j,
      j === 0 ? 1.84 : 0.512,
      0,
      0,
      0,
      j === 2 ? 2 : 1,
    )
  }
  fuse(border, m, false)
  const splinters = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshStandardMaterial({
      color: 0xa6f9ef,
      roughness: 0.21,
      metalness: 0.34,
      emissive: 0x302c4b,
    }),
    MOBILE ? 43 : 82,
  )
  root.add(splinters)
  splinters.frustumCulled = false
  const pose = new T.Object3D(),
    shards = Array.from({ length: splinters.count }, () => [rng() * tau, rng(), rng(), rng()])
  const dummy = { p: V(), v: V(), health: 100, weapon: "pistol", high: 1.42, speed: 0 }
  let last,
    brokenAt = 0,
    x = 0
  motions.push((g) => {
    const mirror = g.reflection
    g.mirrorVisible = false
    if (!mirror || g.beat !== 0) {
      rig.visible = splinters.visible = false
      return
    }
    if (last !== g) {
      last = g
      brokenAt = 0
    }
    const t = mirror.age,
      wait = mirror.tell
    if (!brokenAt && (mirror.cancelled || mirror.done || g.fired || g.swings > 0 || g.d > 3.21))
      brokenAt = g.age || 0.001
    const u = brokenAt ? smooth((g.age - brokenAt) / 0.84) : 0
    rig.visible = u < 0.19
    rig.scale.setScalar(1 - smooth(u / 0.19))
    if (!brokenAt) {
      rig.position.z = Math.min(2.31, 1.59 - g.d * 0.58)
      rig.position.x = g.eye.x * 0.33
      if (t < 2.34) x = clamp(g.eye.x * 0.29, -0.61, 0.61)
    }
    g.mirrorVisible = rig.visible
    if (rig.visible) {
      dummy.intent = t >= 2.6 ? "snap" : "move"
      dummy.tell = wait
      dummy.motion = g.time
      dummy.snapAge = mirror.snapAge
      dummy.weapon = g.weapon
      dummy.speed = t < 2.34 ? Math.min(1, g.player.v.length() * 0.21) : 0
      dummy.p.copy(rig.position)
      actor.root.position.set(x, -0.086, -0.024)
      actor.root.scale.set(-1, 1, 1)
      actor.root.rotation.y = -g.yaw * (1 - smooth((t - 2.26) * 3.9))
      actor.update(g, dummy)
      pane.material.uniforms.time.value = t
      pane.material.uniforms.read.value = wait
    }
    splinters.visible = u > 0 && u < 1 && !prefs.reduce
    if (splinters.visible) {
      for (const [i, [a, b, c, h]] of shards.entries()) {
        pose.position.copy(rig.position)
        pose.position.x += cos(a) * (1.34 + b * 6 * u)
        pose.position.y += sin(a) * (1.81 + b * 3 * u) + u * (4 - 4.6 * u)
        pose.position.z += u * (c - 0.7) * 4
        pose.scale.set(0.034 + h * 0.12, 0.17 + c * 0.4, 0.026).multiplyScalar(1 - u)
        pose.rotation.set(a + u * 6, h * 7 + u * 8, a - 1.57)
        pose.updateMatrix()
        splinters.setMatrixAt(i, pose.matrix)
      }
      splinters.instanceMatrix.needsUpdate = true
    }
  })
  return { mask: actor.mask, root: rig }
}

// A continuous, folded piece of horizon. The far wall is pale, the near
// one breaks into three cusps, leaving the centre of the duel in silhouette.
export function farShore({ root, m, motions, clouds }) {
  const ridges = group(root),
    scrolls = []
  for (let layer = 0; layer < 2; layer++) {
    const r = layer ? 87 : 66
    const ridge = grid(MOBILE ? 256 : 512, 12, (u, t) => {
      const a = tau * u
      const fold = sin(a * 7.0 + 0.3) + 0.43 * sin(a * 25 + 0.61) + 0.14 * sin(a * 47)
      const sharp = sin(a * 5.0 + 2 * layer - 0.8) + 0.71 * sin(a * 13.0) + 0.23 * sin(a * 31)
      const lobe = Math.max(0, 0.49 + 0.29 * sharp + 0.091 * fold)
      const height = (layer ? 14 : 10) * lobe * lobe * (0.34 + 0.66 * Math.abs(sin(a))) + 0.58
      const R = r + (layer ? 6 : 4) * fold + 6 * t * t + 1.41 * sin(73 * a) * t
      return [sin(a) * R + (4.1 * t * t - 1.2 * t) * sharp, -1 + height * t, -36 - cos(a) * R]
    })
    p(ridges, ridge, layer ? 0xbbd1eb : 0x667fa0, 0, 0, 0)
  }
  // Wind-carved, hovering stone ribs and waterfalls at the sides of the lake.
  // Their height varies with the gravity of this shared world.
  for (const s of sides)
    for (const j of [0, 2]) {
      const leap = group(root, s * (47 + 4 * j), 0, 11 - 48 * j)
      const rock = group(leap)
      const curve = (u, t, offset = 0) => {
        const a = u * pi,
          x = Math.cos(a)
        const r = 1.08 * (0.66 + 0.38 * x) * Math.pow(sin(u * pi), 0.57)
        return [
          s * (4.2 * x + 3.17 * u + 3.2 * sin(tau * t) * r),
          -1.2 + (0.42 + cos(tau * t)) * 3.2 * r + sin(a) * (9.1 + 2.34 * j) + offset,
          16 * x,
        ]
      }
      p(
        rock,
        grid(56, 11, (u, t) => curve(u, t)),
        j === 1 ? 0x8ba5b7 : 0xacc7ce,
        0,
        0,
        0,
        1,
        1,
        1,
        0,
        0,
        0,
        6,
      )
      for (let v of [0.12, 0.33]) {
        const points = []
        for (let i = 0; i <= 53; i++) points.push([...curve(i / 53, v, 0.035), 0.055])
        line(rock, points, white, 1)
      }
      fuse(rock, m, false)
      leap.rotation.y = s * (j === 2 ? -1.09 : j === 1 ? 0.61 : 1.19)
      const falls = new T.Mesh(
        grid(22, 10, (u, t) => {
          const point = curve(0.12 + 0.46 * u, 0.55)
          return [point[0] - s * 1.38 * t * t, point[1] * (1 - t) - t, point[2] + 0.63 * t * sin(u * 11)]
        }),
        new T.ShaderMaterial({
          uniforms: { noiseMap: { value: clouds }, time: { value: 0 } },
          transparent: true,
          depthWrite: false,
          side: T.DoubleSide,
          forceSinglePass: true,
          vertexShader: `varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
          fragmentShader: `varying vec2 q;uniform sampler2D noiseMap;uniform float time;
      void main(){
        vec2 v=q+vec2(.007*sin(11.*q.y+time),-.36*time);
        float f=texture2D(noiseMap,v*vec2(2.6,.048)).r;
        float r=texture2D(noiseMap,v*vec2(.94,.17)).g;
        float edge=sin(3.14159*q.x)*smoothstep(.0,.19,q.y)*(1.-smoothstep(.45,.99,q.y));
        gl_FragColor=vec4(mix(vec3(.18,.58,.82),vec3(.91,1.,1.),r),edge*(.21+.65*smoothstep(.48,.75,f)+.18*r));
        #include <colorspace_fragment>
      }`,
        }),
      )
      leap.add(falls)
      scrolls.push({ leap, falls, s, j })
    }
  fuse(ridges, m, false)
  let wave = 0
  motions.push((g) => {
    wave += ((g.lift ? 1 : 0) - wave) * (1 - Math.exp(-g.sceneryDelta * 1.95))
    for (const { leap, falls, s, j } of scrolls) {
      leap.position.y = 0.39 * sin(g.sceneryTime * 0.47 + j) + wave * 8.1
      leap.rotation.z = s * wave * 1.37
      falls.material.uniforms.time.value = g.sceneryTime
    }
  })
}

// Cut rock, not a solid of revolution. Beds slip laterally as they rise,
// and the same cross-section carries both the pale cap and the fault line.
function reef(o, x, y, z, w, h, d, phase) {
  const stone = group(o, x, y, z)
  stone.rotation.y = phase * 0.52
  const silhouette = (a, t, swell = 0) => {
    const r =
      (1 - 0.14 * t - 0.26 * Math.pow(t, 9)) *
      (1 + 0.12 * sin(a * 3 + phase) + 0.13 * cos(a * 5 + phase) + 0.037 * cos(a * 11 + 0.7 * phase) + swell)
    return [
      w * (r * cos(a) + 0.24 * t),
      h * t * (0.93 + 0.068 * sin(3 * a + phase) + 0.064 * cos(a * 4 - 1.2 * phase)),
      d * (r * sin(a) + 0.13 * t),
    ]
  }
  const N = MOBILE ? 14 : 22
  function layer(from, to, dye, swell, segments = 2) {
    const g = grid(N, segments, (u, t) => {
      const a = tau * u
      return silhouette(a, from + (to - from) * t, swell + 0.044 * sin(pi * t))
    })
    p(stone, g, dye, 0, 0, 0)
  }
  layer(0, 0.64, 0x253750, 0, 5)
  layer(0.612, 0.652, 0x475365, 0.008)
  layer(0.63, 0.925, 0x39495b, 0.012, 4)
  layer(0.92, 0.964, 0x61737c, 0.01)
  layer(0.953, 1, 0x969497, 0.002)
  p(
    stone,
    grid(N, 2, (u, t) => {
      const a = tau * u,
        end = silhouette(a, 1)
      return [end[0] * (1 - t) + t * w * 0.24, end[1] * (1 - t) + h * t, end[2] * (1 - t) + t * d * 0.13]
    }),
    0xafa692,
    0,
    0,
    0,
  )
}

function saltMarsh({ root, m, rng, motions }) {
  const land = group(root)
  for (const [d, side, height, depth] of [
    [6, -1, 5.7, 4],
    [1, 1, 3.9, 5],
    [20, 1, 7, 4.4],
    [24, -1, 1.68, 3],
    [47, -1, 7.1, 6],
    [59, 1, 2.2, 5],
    [74, -1, 6.7, 5],
    [79, 1, 9.8, 9],
  ]) {
    const x = path(4, d) + side * (width(4, d) + depth)
    for (let i = 0; i < 9; i++) {
      const t = i / 9,
        a = t * 7.9
      reef(
        land,
        x + 2.03 * sin(a),
        -0.31,
        zAt(d) + t * 7 * cos(a),
        depth * (0.27 + 0.49 * rng()),
        height * (1.1 - t) * (0.63 + 0.51 * rng()) + 0.53,
        depth * (0.28 + 0.43 * rng()),
        rng() * 6,
      )
    }
  }
  // Wind-swept plumes on the break between illuminated water and blue stone.
  // Baked in a single mesh so there is no per-stalk scene traversal.
  const stalks = MOBILE ? 31 : 52
  for (let i = 0; i < 96; i++) {
    const d = rng() * 77 + 1
    const s = rng() < 0.5 ? -1 : 1,
      offset = (i < 39 ? width(4, d) * (0.93 + 0.19 * rng()) : 3 + rng() * 6) * s
    const x = path(4, d) + offset
    const hh = floor(4, d, x)
    if (i >= 39 && hh < 0.14) continue
    for (let j = 0; j < stalks; j++) {
      const a = rng() * tau,
        r = 1.38 * Math.sqrt(rng())
      const dx = x + r * cos(a),
        D = d + 1.71 * r * sin(a)
      const base = Math.max(floor(4, D, dx), -0.08) - 0.031
      const height = (0.29 + rng() * 0.76) * (i < 39 ? 1 : 0.62),
        k = 0.9 + rng() * 0.56
      const curl = (rng() - 0.52) * 0.7
      const hue = [0x61787a, 0x818780, 0xbd8757, 0xdec07a, 0x3a5758, 0xbc8451][j % 6]
      p(
        land,
        grid(1, 3, (u, t) => [
          (u - 0.5) * 0.068 * (1 - t * t) + height * t * t * k * 0.49,
          height * t,
          curl * t * t,
        ]),
        hue,
        dx,
        base,
        zAt(D),
        1,
        1,
        1,
        0,
        0,
        0,
        7,
      )
      if (j % 4 === 0) {
        p(
          land,
          grid(2, 4, (u, t) => {
            const v = t * 0.46 + 0.95
            return [
              (u - 0.5) * 0.089 * sin(t * pi) + height * (0.49 + 0.39 * t) * k,
              height * v,
              curl + 0.13 * t - 0.063 * sin(pi * u) * sin(pi * t),
            ]
          }),
          j % 8 ? 0xffde89 : 0xfff0bd,
          dx,
          base,
          zAt(D),
          1,
          1,
          1,
          0,
          0,
          0,
          7,
        )
      }
    }
  }
  fuse(land, m, false)
  // An alternative white stair follows the rising edge, every tread
  // sampled against the walkable surface used by the actual simulation.
  const steps = group(root)
  for (const [start, n, offset, dir] of [
    [9, 13, 4.53, 1],
    [25, 18, -3.9, -1],
    [42, 11, -6.54, -1],
    [54, 11, 7.34, 1],
    [59, 12, -7.6, -1],
  ]) {
    for (let i = 0; i < n; i++) {
      const from = start + i * 0.52
      const g = grid(6, 2, (u, t) => {
        const d = from + t * 0.48,
          x = path(4, d) + offset + dir * (1.21 * cos(0.13 * (d - start)) - 0.7) + (u - 0.5) * 1.87
        return [x, floor(4, d, x) + 0.038 + 0.021 * (1 - t), zAt(d)]
      })
      p(steps, g, i % 3 ? 0xd1c0ae : 0xb4a89f, 0, 0, 0)
    }
  }
  fuse(steps, m, false)
}
