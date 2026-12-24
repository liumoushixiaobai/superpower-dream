// A set of moving organ manuals, their air supply and the lightning catenary.
import * as T from "three"
import { path, width, spot, zAt, floor, pistons, deck } from "./lands.js"
import {
  grid,
  group,
  strip,
  piece as p,
  fuse,
  rod,
  sin,
  cos,
  pi,
  tau,
  repeat,
  profile,
  sides,
} from "./workshop.js"
import { prefs } from "./ui.js"
const brass = 0xf2b465,
  wood = 0x542626,
  copper = 0xb34d2b,
  silver = 0xcfe5dc,
  iron = 0x19273e,
  black = 0x0a1219,
  blue = 0x6ddfff

function manuals({ root, m, motions }) {
  for (const [d, off, h] of pistons) {
    const n = 12
    const u = group(root)
    // Precompute raised and lowered vertices, preserving the pitch of the
    // causeway. No rigid-body simulation is necessary to keep footing exact.
    const geom = grid(14, 18, (v, t) => {
      const z = d + 7 * (t - 0.5),
        x = path(1, z) + off + 5.6 * (v - 0.5)
      return [x, floor(1, z, x) + 0.017, zAt(z)]
    })
    p(u, geom, iron, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1)
    for (let i = 0; i < n; i++) {
      const key = grid(2, 6, (v, t) => {
        const z = d + 3.74 * (t - 0.5),
          x = path(1, z) + off + (3.04 * (i + v * 0.94 - n / 2)) / n
        return [x, floor(1, z, x) + 0.044, zAt(z)]
      })
      p(u, key, i % 3 ? 0xe6d3b6 : 0x282639, 0, 0, 0, 1, 1, 1, 0, 0, 0, 4)
    }
    for (const s of sides) {
      const curve = grid(1, 12, (v, t) => {
        const z = d + 3.87 * (t - 0.5),
          x = path(1, z) + off + s * (1.53 + 0.04 * v)
        return [x, floor(1, z, x) + 0.067, zAt(z)]
      })
      p(u, curve, blue, 0, 0, 0, 1, 1, 1, 0, 0, 0, 2)
    }
    const piece = fuse(u, m, false),
      pos = piece.geometry.attributes.position
    const y0 = [],
      excursion = []
    for (let i = 0; i < pos.count; i++) {
      const d0 = 6.6 - pos.getZ(i),
        x = pos.getX(i)
      y0.push(pos.getY(i))
      excursion.push((deck(d0, x, 0) - floor(1, d0, x)) / (0.18 + h * (0.5 + 0.5 * sin(d))))
    }
    piece.frustumCulled = false
    motions.push((g) => {
      const raise = 0.18 + h * (0.5 + 0.5 * sin(g.sceneryTime * 1.72 + d))
      for (let j = 0; j < pos.count; j++) pos.setY(j, y0[j] + excursion[j] * raise)
      pos.needsUpdate = true
      piece.geometry.computeVertexNormals()
    })
  }
}

function flare(o) {
  // A rolled lip, a second, dark interior shell and a real throat.
  const bell = profile(
    [
      [0.21, -1.83],
      [0.23, -0.68],
      [0.32, -0.1],
      [0.46, 0.41],
      [0.71, 0.72],
      [1.05, 0.93],
      [1.56, 1.11],
      [1.68, 1.13],
      [1.68, 1.26],
      [1.49, 1.21],
      [1.19, 1.09],
      [0.81, 0.96],
      [0.54, 0.83],
      [0.35, 0.65],
      [0.19, 0.26],
      [0.168, -0.31],
      [0.167, -1.83],
    ],
    MOBILE ? 24 : 54,
  )
  p(o, bell, brass, 0, 0, 0, 1, 1, 1, 0, 0, 0, 5)
  p(o, "disk", black, 0, 0.142, 0, 0.45, 0.07, 0.45)
  p(o, "rim", copper, 0, 1.2, 0, 1.667, 1.667, 0.88, pi / 2, 0, 0, 1)
  for (const y of [-0.31, 0.11, 0.55, 0.91])
    p(
      o,
      "wire",
      blue,
      0,
      y,
      0,
      y < 0.24 ? 0.18 : y > 0.6 ? 0.68 : 0.27,
      y < 0.24 ? 0.18 : y > 0.6 ? 0.68 : 0.27,
      1.1,
      pi / 2,
      0,
      0,
      2,
    )
  for (let i = 0; i < 12; i++) {
    const a = (i * pi) / 6
    p(o, "gem", silver, 1.64 * cos(a), 1.25, 1.64 * sin(a), 0.102, 0.155, 0.102, 0, a, 0, 1)
  }
}
function horn(o) {
  const tube = (shape, tint = brass) =>
    p(o, strip(shape, MOBILE ? 7 : 12), tint, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1)
  const mouth = group(o, -0.72, 1.91, 1.73)
  mouth.rotation.set(1.211, -0.11, 0.14)
  flare(mouth)
  tube(
    [
      [-0.68, 1.23, 0.18, 0.21],
      [-1.81, 1.54, -0.14, 0.21],
      [-2.7, 0.37, -0.12, 0.24],
      [-2.55, -1.38, -0.16, 0.24],
      [-1.45, -2.08, -0.13, 0.27],
      [0.46, -2.04, -0.11, 0.29],
      [1.28, -1.34, -0.21, 0.32],
      [1.62, 0.57, -0.04, 0.41],
      [1.59, 3.3, 0.032, 0.39],
    ],
    copper,
  )
  for (let i = 0; i < 3; i++) {
    const r = 0.82 + 0.38 * i
    const pts = Array.from({ length: 15 }, (_, j) => {
      const a = -0.22 + j * 0.413
      return [-0.51 + r * cos(a), -0.21 + r * sin(a), 0.417 + 0.16 * cos(3 * a), 0.105]
    })
    tube(pts, i === 1 ? silver : brass)
    for (let t of [0, 4, 12])
      p(o, "rim", iron, ...pts[t].slice(0, 3), 0.125, 0.125, 0.7, pi / 2, 0, t * 0.413 - 0.22, 5)
  }
  for (let i = 0; i < 3; i++) {
    const x = -0.87 + i * 0.41
    p(o, "pole", iron, x, -0.16, 0.81, 0.311, 1.23, 0.31, 0, 0, 0, 1)
    for (const y of [-0.71, 0.44]) p(o, "pole", brass, x, y, 0.815, 0.39, 0.17, 0.38, 0, 0, 0, 5)
    p(o, "pole", silver, x, 0.83, 0.81, 0.076, 0.63, 0.074, 0, 0, 0, 1)
    p(o, "pole", brass, x, 1.13, 0.81, 0.282, 0.09, 0.3, 0, 0, 0, 1)
    p(o, "wire", blue, x, -0.06, 0.81, 0.158, 0.158, 1.8, pi / 2, 0, 0, 2)
  }
  p(o, "pole", iron, 1.6, -1.37, 0, 0.73, 8.3, 0.73, 0, 0, 0, 5)
  for (const y of [-3.52, -2.36, 2.63, 3.44]) p(o, "disk", brass, 1.6, y, 0, 0.937, 0.29, 0.94, 0, 0, 0, 1)
}

function horns({ root, m, motions }) {
  const voices = []
  for (const [d, s, k] of [
    [6, -1, 1.05],
    [21, 1, 1.52],

    [41, 1, 1.02],

    [62, 1, 1.42],
    [74, -1, 1.06],
  ]) {
    let at = spot(1, d, s * (width(1, d) + 2.85 * k), 4.13 * k)
    const yaw = -s * 0.61
    voices.push([...at.toArray(), k, k, k, 0, yaw])
  }
  repeat(root, m, voices, horn, false)
  const flashes = []
  for (const [x, y, z, w, h, k, rx, ry] of voices) {
    const lamp = group(root, x, y, z)
    lamp.scale.setScalar(w)
    lamp.rotation.y = ry
    const mouth = group(lamp, -0.72, 1.91, 1.73)
    mouth.rotation.set(1.211, -0.11, 0.14)
    const r = group(mouth)
    for (let j = 0; j < 2; j++)
      p(r, "wire", j ? blue : 0xffd779, 0, 0, j * 0.37, 1.62 - j * 0.14, 1.62 - j * 0.14, 0.66, 0, 0, 0, 2)
    fuse(r, m, false)
    r.rotation.x = -pi / 2
    flashes.push(r)
  }
  motions.push((g) => {
    flashes.forEach((r, i) => {
      const k = (g.sceneryTime * 1.72 + i * 0.263) % 1
      r.visible = (g.storm.flash > 0 || g.surge > 0 || g.player.charged > 0) && !prefs.reduce
      r.scale.setScalar(1 + 0.61 * k)
      r.position.y = 1.32 + 2 * k
    })
  })
}

function filaments({ root, motions, rng }) {
  const pts = [],
    jitter = []
  const put = (x, y, z, seed, w, t) => {
    pts.push(x, y, z)
    jitter.push(seed, w, t)
  }
  for (const [u, d] of [
    [-1, 7],
    [1, 21],
    [-1, 34],
    [1, 47],
    [-1, 62],
    [1, 77],
  ]) {
    const z = zAt(d),
      x = path(1, d) + u * width(1, d),
      h = floor(1, d, x)
    for (let i = 0; i < 3; i++) {
      const scale = i === 0 ? 1 : 0.72
      const base = i ? 3 + i : 0
      let last = [x, h + 5 + base, z]
      for (let j = 1; j < 33; j++) {
        const t = j / 32
        const pt = [
          x + u * (1 + 6 * t + (rng() - 0.5) * 2.33) * scale + i * 1.77 * t,
          h + 5 + base + 24 * t * scale,
          z - 6 * t + (rng() - 0.5) * 2.64,
        ]
        put(...last, j - 1, sin(((j - 1) * pi) / 32), d)
        put(...pt, j, sin(t * pi), d)
        last = pt
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3))
  geo.setAttribute("jitter", new T.Float32BufferAttribute(jitter, 3))
  const u = { tick: { value: 0 }, force: { value: 0 } }
  const arcs = new T.LineSegments(
    geo,
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      uniform float tick,force; attribute vec3 jitter; varying float weight;
      void main(){
        vec3 pt=position;
        pt.xz+=cos(floor(tick*16.)*2.71+vec2(4.6,8.7)*jitter.x)*1.45*jitter.y;
        weight=force*.94+(.026+.59*step(.94,sin(jitter.z+tick*2.8)));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pt,1.);
      }`,
      fragmentShader: `varying float weight; void main(){gl_FragColor=vec4(.39,.72,1.,weight);}`,
    }),
  )
  root.add(arcs)
  motions.push((g) => {
    arcs.visible = !prefs.reduce
    u.tick.value = g.sceneryTime
    u.force.value = g.storm.flash > 0 || g.surge > 0 ? 1 : 0
  })
}

// Vanes are twisted airfoils instead of flat paddles. Reinforced shear
// webs and a stationary intake give the moving wheel a sense of weight.
export function rotor(wheel, r) {
  const vane = grid(MOBILE ? 4 : 7, MOBILE ? 8 : 14, (u, t) => {
    const a = 0.226 * t + 0.08 * sin(pi * t) + (u - 0.5) * (0.235 + 0.059 * t),
      k = 0.204 + 0.714 * t
    return [
      k * sin(a),
      k * cos(a),
      0.195 * (u - 0.45) * (0.36 + t) + 0.054 * sin(pi * u) + 0.037 * cos(4 * t),
    ]
  })
  for (let i = 0; i < 18; i++) {
    const a = (i * tau) / 18
    p(wheel, vane, i % 2 ? 0xa25d3e : 0x608496, 0, 0, 0, 1, 1, 1, 0, 0, a, 5)
    if (i % 2 === 0) {
      const brace = group(wheel)
      brace.rotation.z = a
      rod(brace, brass, [0, 0.22, 0.23], [-0.119, 0.94, 0.11], 0.013, 1)
      p(brace, "gem", silver, -0.119, 0.94, 0.11, 0.037, 0.053, 0.022, 0, 0, 0, 1)
    }
    for (let j = 0; j < 3; j++) {
      const b = a + (j * tau) / 54
      p(
        wheel,
        "cube",
        i % 3 ? iron : brass,
        -0.983 * sin(b),
        0.983 * cos(b),
        0,
        0.058,
        0.074,
        0.128,
        0,
        0,
        b,
        1,
      )
    }
  }
  for (let i of [0.305, 0.843, 0.963]) p(wheel, "wire", brass, 0, 0, 0.114, i, i, 1.11, 0, 0, 0, 1)
}
export function carillon(opts) {
  manuals(opts)
  horns(opts)
  filaments(opts)
  steamworks(opts)
  convoy(opts)
}

// Side galleries: portholes, manometers and dovetailed collars at hand
// height, where the player sees the joinery of the organ from inches away.
function pump(o) {
  const lathe = profile(
    [
      [1.13, -0.023],
      [1.43, 0.04],
      [1.46, 0.35],
      [1.38, 0.409],
      [1.29, 0.49],
      [1.132, 0.57],
      [1.132, 3.92],
      [1.31, 4.05],
      [1.31, 4.24],
      [1.2, 4.329],
    ],
    MOBILE ? 18 : 32,
  )
  p(o, lathe, iron, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1)
  const boiler = group(o, 0, 2.21, 1.17)
  for (const [r, z, c] of [
    [1.03, -0.08, iron],
    [0.96, 0.04, copper],
    [0.88, 0.16, brass],
    [0.79, 0.237, black],
    [0.744, 0.267, 0xd5d7bf],
  ]) {
    p(boiler, "disk", c, 0, 0, z, r * 1.39, 0.136, r * 1.39, pi / 2, 0, 0, c === 0xd5d7bf ? 4 : 1)
  }
  for (let i = -11; i <= 11; i++) {
    const a = i * 0.181
    p(
      boiler,
      "cube",
      i > 7 ? 0xa3210e : iron,
      -0.422 * sin(a),
      0.422 * cos(a),
      0.342,
      0.016,
      i % 3 ? 0.047 : 0.104,
      0.013,
      0,
      0,
      a,
    )
    if (i % 3 === 0)
      p(boiler, "pole", silver, -0.639 * sin(a), 0.639 * cos(a), 0.243, 0.084, 0.063, 0.086, pi / 2, 0, 0, 1)
  }
  p(boiler, "spire", 0xc51c10, 0.166, 0.095, 0.367, 0.076, 0.62, 0.026, 0, 0, -1.03, 1)
  p(boiler, "bead", iron, 0, 0, 0.381, 0.16, 0.16, 0.09, 0, 0, 0, 1)
  for (const a of sides) {
    const pipe = strip(
      [
        [a * 0.93, 0.33, 0.842, 0.087],
        [a * 0.932, 1.061, 0.842, 0.088],
        [a * 0.822, 1.326, 0.84, 0.085],
        [a * 0.49, 1.571, 0.814, 0.083],
        [a * 0.454, 2.16, 0.84, 0.092],
      ],
      6,
    )
    p(o, pipe, brass, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1)
  }
  for (let j = 0; j < 16; j++) {
    const a = (tau * j) / 16
    const fin = group(o, 1.133 * sin(a), 2.17, 1.133 * cos(a))
    fin.rotation.y = a
    p(fin, "cube", j % 2 ? 0x722e21 : 0x873c2b, 0, 0, 0, 0.411, 3.226, 0.081, 0, 0, 0, 5)
    p(fin, "pole", brass, -0.187, 0, 0.037, 0.033, 3.211, 0.034, 0, 0, 0, 1)
    for (const y of [-1.48, 1.48]) p(fin, "pole", silver, 0, y, 0.041, 0.112, 0.097, 0.109, pi / 2, 0, 0, 1)
  }
  for (let y of [0.35, 0.48, 1.041, 3.71, 4.033])
    p(o, "pole", y < 0.4 ? blue : brass, 0, y, 0, 2.54, 0.083, 2.54, 0, 0, 0, y < 0.4 ? 2 : 1)
}
function steamworks({ root, m, motions, clouds }) {
  const machines = [],
    jets = []
  const truss = group(root)
  for (const d of [-2, 45, 74]) {
    const x = path(1, d),
      w = width(1, d) + 1.5,
      z = zAt(d)
    for (let s of sides) {
      const X = x + s * w,
        y = floor(1, d, X) - 0.19
      machines.push([X, y, z, 1, 1, 1, 0, -s * 1.06])
      jets.push([X + s * 1.34, 8.34, z, s], [X - 0.67 * s, 4.6 + y, z - 0.67, s])
      const arc = Array.from({ length: 11 }, (_, i) => {
        const t = i / 10
        return [x + s * w * cos((t * pi) / 2), 8.99 + 9.61 * sin((t * pi) / 2), z, 0.267]
      })
      p(truss, strip(arc, 8), iron, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1)
      p(
        truss,
        strip(
          arc.map(([x, y, z, r]) => [x, y, z + 0.051, 0.083]),
          5,
        ),
        brass,
        0,
        -0.41,
        0,
        1,
        1,
        1,
        0,
        0,
        0,
        5,
      )
      for (let i = 1; i < 10; i++) {
        const [a, b, c] = arc[i]
        const [j, k] = [x + s * w * (1 - i * 0.1), 6 + 1.2 * i]
        rod(truss, i % 2 ? iron : copper, [a, b, c], [j, k, z], 0.087, 1)
        if (i % 3 === 1) p(truss, "gem", brass, a, b, z + 0.299, 0.372, 0.477, 0.217, 0, 0, 0, 5)
      }
      for (let i = 0; i < 7; i++) {
        const a = s * (0.08 + 0.167 * i)
        const y = 17 - 0.54 * i - 0.049 * i * i
        p(
          truss,
          "pole",
          i % 2 ? copper : brass,
          x + a,
          y,
          z - 0.214,
          0.142,
          2.56 - 0.129 * i,
          0.142,
          0,
          0,
          0,
          1,
        )
        p(
          truss,
          "pole",
          i % 2 ? blue : brass,
          x + a,
          y - 1 + 0.063 * i,
          z - 0.214,
          0.157,
          0.063,
          0.157,
          0,
          0,
          0,
          2,
        )
      }
    }
  }
  repeat(root, m, machines, pump, false)
  fuse(truss, m, false)
  const geom = grid(1, 1, (u, v) => [u - 0.5, v - 0.5, 0])
  const clock = { value: 0 },
    torch = { value: 0 }
  const steam = new T.ShaderMaterial({
    uniforms: { clock, torch, field: { value: clouds } },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
      uniform float clock,torch;
      varying vec2 st;
      varying float alpha;
      void main(){
        float start=instanceMatrix[0].x;
        vec3 source=instanceMatrix[3].xyz;
        float age=fract(start+.263*clock);
        vec3 jet=source+vec3(sin(4.*age+start)*.95,age*6.2,sin(age*1.77+start));
        vec4 view=modelViewMatrix*vec4(jet,1.);
        st=uv;
        view.xy+=position.xy*vec2(3.83,5.08)*(.18+.83*age);
        gl_Position=projectionMatrix*view;
        alpha=sin(age*3.141593)*(.209+.216*torch)*(1.-smoothstep(16.,43.,-view.z))*smoothstep(.7,4.,-view.z);
      }`,
    fragmentShader: `
      uniform sampler2D field;
      uniform float clock,torch;
      varying float alpha;
      varying vec2 st;
      void main(){
        float k=texture2D(field,st*.26-vec2(0.,clock*.043)).r;
        float edge=length(st-.5)+.29*(.5-k);
        vec3 tint=mix(vec3(.84,.79,.69),vec3(.52,.773,.899),torch);
        gl_FragColor=vec4(tint,alpha*(1.-smoothstep(.0,.5,edge)));
      }`,
  })
  steam.forceSinglePass = true
  const n = MOBILE ? 3 : 6
  const air = new T.InstancedMesh(geom, steam, jets.length * n)
  air.frustumCulled = false
  jets.forEach(([x, y, z], j) => {
    for (let i = 0; i < n; i++) {
      const a = new T.Matrix4().makeTranslation(x, y, z)
      a.elements[0] = i / n + j * 0.31
      air.setMatrixAt(j * n + i, a)
    }
  })
  root.add(air)
  motions.push((g) => {
    clock.value = g.sceneryTime
    torch.value = g.player.charged > 0 || g.surge > 0 || g.storm.flash > 0 ? 0.84 : g.thunder ? 0.31 : 0
    air.visible = !prefs.reduce
  })
}

function airship(o) {
  const balloon = (u, t) => {
    const a = u * tau,
      r = 2.39 * Math.pow(sin(pi * t), 0.61) * (1 + 0.022 * cos(16 * a))
    return [13.9 * (0.5 - t), r * cos(a), r * sin(a)]
  }
  for (let j = 0; j < 16; j++) {
    p(
      o,
      grid(4, MOBILE ? 13 : 24, (u, t) => balloon((u + j) / 16, t)),
      j % 4 === 1 ? 0x8d4b35 : 0x695659,
      0,
      0,
      0,
      1,
      1,
      1,
      0,
      0,
      0,
      7,
    )
    const seam = Array.from({ length: 10 }, (_, i) => [...balloon(j / 16, i / 9), 0.032])
    p(o, strip(seam, 4), brass, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1)
  }
  for (let h of [0.21, 0.41, 0.61, 0.81]) {
    const [x, r] = balloon(0, h)
    p(o, "wire", brass, x, 0, 0, r, r, 1.22, 0, pi / 2, 0, 1)
    for (let s of sides) rod(o, iron, [x, -r * 0.83, r * 0.51 * s], [x * 0.62, -3.411, 0.596 * s], 0.032)
  }
  p(o, "soft", iron, 0.27, -3.09, 0, 5.21, 1.12, 1.439, 0, 0, 0, 1)
  p(o, "soft", copper, 0.24, -3.49, 0, 4.66, 0.71, 1.33, 0, 0, 0, 5)
  for (let j = -3; j <= 3; j++)
    for (let s of sides)
      p(o, "cube", 0xffc073, 0.28 + j * 0.61, -3.012, 0.72 * s, 0.41, 0.436, 0.082, 0, 0, 0, 2)
  for (const s of sides) {
    p(o, "feather", 0x7d2f22, -5.16, 0, 0, 1.56, 3.4, 2.49, 0, 0, s * 0.54 + (s < 0 ? pi : 0), 7)
    p(o, "blade", iron, -5.19, 0, 0, 1.61, 3.58, 2, s * 1.57, 0, -0.48, 5)
  }
  p(o, "spire", brass, 6.34, 0, 0, 1, 2.71, 1, 0, 0, -pi / 2, 1)
}
function convoy({ root, m, motions }) {
  const poses = [
    [-5.3, 16.41, -39, 1.14],
    [3, 18, -77, 1.49],
    [-9, 16, 24, 1.99],
  ]
  const air = repeat(root, m, poses, airship, false)
  const helper = new T.Object3D()
  air.frustumCulled = false
  motions.push((g) => {
    const t = g.sceneryTime
    poses.forEach(([x, y, z, k], i) => {
      const a = t * 0.057 + i * 1.31
      helper.position.set(x + 11 * sin(a), y + 0.66 * sin(a * 3.2), z + 8 * cos(a))
      helper.scale.setScalar(k)
      helper.rotation.set(0.044 * cos(a * 2), a, 0.051 * sin(a * 2), "YXZ")
      helper.updateMatrix()
      air.setMatrixAt(i, helper.matrix)
    })
    air.instanceMatrix.needsUpdate = true
  })
}

export function gauge(b, kind) {
  // Ceramic faces, barometer scales and recessed housing for the dampers.
  p(b, "cube", iron, 0, -0.483, 0, 0.89, 0.47, 0.719, 0, 0, 0, 3)
  for (const s of sides) {
    const dial = group(b, 0, -0.062, 0.436 * s)
    dial.rotation.y = s < 0 ? pi : 0
    p(dial, "disk", iron, 0, 0, 0, 0.478, 0.144, 0.478, pi / 2, 0, 0, 1)
    p(
      dial,
      "disk",
      kind === "switch" ? 0x84e8ff : 0xdabf8a,
      0,
      0,
      0.082,
      0.393,
      0.028,
      0.393,
      pi / 2,
      0,
      0,
      kind === "switch" ? 2 : 4,
    )
    p(dial, "rim", brass, 0, 0, 0.091, 0.208, 0.208, 0.31, 0, 0, 0, 5)
    for (let j = -6; j <= 6; j++) {
      const a = j * 0.345
      p(
        dial,
        "cube",
        j > 4 ? 0x8b2915 : black,
        0.166 * sin(a),
        0.166 * cos(a),
        0.1,
        0.009,
        j % 3 ? 0.027 : 0.046,
        0.012,
        0,
        0,
        -a,
      )
    }
    p(dial, "cube", 0x7e1f14, 0.038, 0.029, 0.109, 0.014, 0.174, 0.011, 0, 0, -0.91)
    p(dial, "bead", black, 0, 0, 0.106, 0.052, 0.052, 0.028)
  }
}
