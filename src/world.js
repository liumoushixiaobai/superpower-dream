import { expedition } from "./expedition.js"
import { inlays } from "./intarsia.js"
import { stoneLamp, prayer } from "./snowSanctuary.js"
import { rootCage, threshold } from "./threshold.js"
import { firmament } from "./firmament.js"
import { tidelight } from "./tidelight.js"
import { maples } from "./maples.js"
import { mirrorSea, reliquary } from "./mirrorSea.js"
import { sunrise } from "./sunrise.js"
import * as T from "three"
import { path, width, spot, lengths, floor, zAt, cargo } from "./lands.js"
import {
  sides,
  group,
  grid,
  piece as part,
  pi,
  tau,
  cos,
  sin,
  fuse,
  repeat,
  seed,
  profile,
} from "./workshop.js"
import { light } from "./light.js"
import { gauge } from "./carillon.js"
import { coast } from "./observatory.js"
import { disposeTree } from "./prop.js"
import { dynamo, garden, winter } from "./destinations.js"

function causeway({ root, m, c, end, pavement, motions }) {
  const length = end + 9
  const shape = grid(MOBILE ? 36 : 74, length * 3, (u, t) => {
    const d = t * length - 5,
      x = path(c, d) + (u * 2 - 1) * width(c, d)
    return [x, floor(c, d, x), zAt(d), x / 7, d / 7]
  })
  const tint = []
  const pos = shape.attributes.position
  for (let j = 0; j < pos.count; j++) {
    const d = 6.6 - pos.getZ(j),
      x = pos.getX(j),
      r = Math.abs(x - path(c, d)) / width(c, d)
    let light = 1 - 0.48 * r ** 6
    if (c === 2 || c === 3) light *= 0.84 + 0.16 * sin(d * 1.5 + x) * cos(x * 1.5)
    if (c === 2) {
      const trail = Math.max(0, 1 - Math.abs(x - path(c, d) - 1.25 * sin(d * 0.45)) / 3.3)
      tint.push(light * (0.83 + trail * 0.7), light * (0.91 + trail * 0.25), light * 0.84)
    } else tint.push(light, light, light)
  }
  shape.setAttribute("color", new T.Float32BufferAttribute(tint, 3))
  if (c < 4) inlays(c, pavement, shape, motions)
  const road = new T.Mesh(shape, pavement)
  road.receiveShadow = true
  root.add(road)
  const o = group(root),
    rails = []
  for (const side of sides) {
    const edge = (t, s = 0, h = 0) =>
      spot(c, t * length - 5, side * (width(c, t * length - 5) - s), h).toArray()
    part(
      o,
      grid(1, length * 2, (u, v) => edge(v, 0, -u * 5)),
      [0xd6a275, 0x354165, 0x382514, 0x483243, 0x532643][c],
      0,
      0,
      0,
    )
    for (const s of [0.08, 0.28])
      part(
        o,
        grid(1, length * 3, (u, v) => edge(v, s + u * (s > 0.2 ? 0.12 : 0.05), 0.032)),
        0xe4ae58,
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
    for (let j = 0; j < length; j += c < 2 ? 7.5 : 2.5) {
      let d = j - 4
      rails.push([
        ...spot(c, d, side * width(c, d)).toArray(),
        0.79,
        0.69,
        0.79,
        0,
        Math.atan2(path(c, d + 1) - path(c, d), 1),
      ])
    }
  }
  fuse(o, m, false)
  if (c === 3 || c === 2) return
  repeat(root, m, rails, (q) => {
    if (c === 0) {
      const pilaster = profile(
        [
          [0.28, -0.61],
          [0.28, 0.07],
          [0.165, 0.13],
          [0.134, 0.431],
          [0.264, 0.516],
          [0.291, 0.58],
          [0.21, 0.72],
          [0, 0.74],
        ],
        9,
      )
      part(q, pilaster, 0xadbfd1, 0, 0, 0)
      part(q, "bead", 0xffdb93, 0, 0.897, 0, 0.348, 0.53, 0.348, 0, 0, 0, 2)
      part(q, "wire", 0xcc8d38, 0, 0.891, 0, 0.355, 0.387, 1.17, 0, 0, 0, 1)
      return
    }
    if (c === 1) {
      const stem = profile(
        [
          [0.24, -0.4],
          [0.31, 0.083],
          [0.16, 0.13],
          [0.17, 0.87],
          [0.28, 0.93],
          [0.31, 0.99],
          [0.11, 1.08],
          [0.07, 1.31],
        ],
        8,
      )
      part(q, stem, 0x22384a, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1)
      part(q, "pole", 0x85edff, 0, 0.736, 0, 0.421, 0.132, 0.421, 0, 0, 0, 2)
      return
    }
    part(
      q,
      "pole",
      [0xe6cca6, 0x233447, 0x543124, 0x881f16, 0x7e314a][c],
      0,
      0.04,
      0,
      0.41,
      1.58,
      0.41,
      0,
      0,
      0,
      3,
    )
    part(q, "pole", 0xefad40, 0, 0.76, 0, 0.49, 0.12, 0.49, 0, 0, 0, 1)
    part(q, c === 2 ? "blade" : "gem", c === 1 ? 0x20ffff : 0xffb948, 0, 1, 0, 0.34, 0.44, 0.34, 0, 0, 0, 2)
  })
}
function water({ root, c, clouds, motions }) {
  const surface = new T.Mesh(
    new T.PlaneGeometry(285, 285),
    new T.ShaderMaterial({
      uniforms: {
        t: { value: 0 },
        map: { value: clouds },
        base: { value: new T.Color([0x088e98, 0x151f34, 0x257575, 0xd89b96, 0x31194c][c]) },
      },
      vertexShader: `
 varying vec3 p;
 void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec3 p;
 uniform float t;uniform sampler2D map;uniform vec3 base;
 void main(){
 vec3 eye=normalize(cameraPosition-p);
 vec2 st=p.xz*vec2(.045,.112);
 float waves=texture2D(map,st*.34+t*.018).r+texture2D(map,st*vec2(.23,.79)-t*.023).b*.33;
 vec3 color=mix(base,vec3(.57,.8,.76),.6*pow(1.-eye.y,4.))*waves;
 color+=smoothstep(.975,1.19,waves)*.6;
 color=mix(color,base+.105,smoothstep(16.,96.,length(cameraPosition-p)));
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
 }`,
    }),
  )
  surface.rotation.x = -pi / 2
  surface.position.set(0, c === 0 ? -0.58 : -3.65, -32)
  root.add(surface)
  motions.push((g) => (surface.material.uniforms.t.value = g.sceneryTime))
}
function mechanisms({ root, m, c, end, motions }) {
  const gold = 0xf3aa45,
    lit = 0xffcf5c
  const bodies = cargo(c).map((prop) => {
    const b = group(root)
    b.scale.set(prop.w, prop.h, prop.l)
    const base = [0x187482, 0x1e364e, 0x47783b, 0x972818, 0x6e2255][c]
    if (c === 4) reliquary(b, prop.kind)
    else if (prop.kind === "drum" && c === 2) {
      // A pressurised seedpod with a visible, volatile amber core.
      part(b, "bead", 0xd25c10, 0, 0.028, 0, 0.8, 0.87, 0.8, 0, 0, 0, 4)
      for (let i = 0; i < 9; i++) {
        const bud = group(b)
        bud.rotation.y = (tau * i) / 9
        part(
          bud,
          grid(9, 15, (u, v) => {
            const r = 0.46 * Math.pow(sin(v * pi * 0.87), 0.69)
            return [
              (u - 0.5) * 0.41 * sin(v * pi) ** 0.7,
              -0.5 + v * 0.95,
              r - 0.84 * (u - 0.5) ** 2 * sin(v * pi) * 0.38,
            ]
          }),
          i % 2 ? 0x7c9c28 : 0x597a17,
          0,
          0,
          0,
          1,
          1,
          1,
          0,
          0,
          0,
          8,
        )
        part(bud, "bead", 0xff7d16, 0, 0.28, 0.31, 0.089, 0.17, 0.091, 0, 0, 0, 2)
      }
      part(b, "bead", 0xffb429, 0, 0.4, 0, 0.38, 0.31, 0.38, 0, 0, 0, 2)
    } else if (prop.kind === "drum") {
      part(b, "urn", 0xb93314, 0, 0, 0, 1, 1, 1, 0, 0, 0, 4)
      for (let i = 0; i < 8; i++)
        part(
          b,
          "blade",
          gold,
          0.46 * cos((i * pi) / 4),
          -0.11,
          0.46 * sin((i * pi) / 4),
          0.18,
          0.2,
          0.2,
          0,
          (-i * pi) / 4,
          0,
          1,
        )
      part(b, "bead", 0xff4e10, 0, 0.49, 0, 0.39, 0.21, 0.39, 0, 0, 0, 2)
    } else if (c === 0) {
      const pedestal = profile([
        [0.39, -0.84],
        [0.39, -0.37],
        [0.363, -0.32],
        [0.26, -0.294],
        [0.207, -0.219],
        [0.149, -0.044],
        [0.19, 0.024],
        [0.37, 0.09],
        [0.47, 0.147],
        [0.48, 0.202],
        [0.41, 0.188],
        [0.34, 0.142],
        [0.19, 0.107],
        [0, 0.102],
      ])
      part(b, pedestal, 0xb9c7dc, 0, 0, 0)
      part(b, "disk", 0x186b93, 0, 0.169, 0, 0.805, 0.016, 0.805, 0, 0, 0, 6)
      part(b, "rim", 0xb97d38, 0, 0.171, 0, 0.477, 0.477, 0.57, pi / 2, 0, 0, 1)
      part(b, "pole", 0xae8c5c, 0, 0.241, 0, 0.098, 0.184, 0.098, 0, 0, 0, 5)
      for (let k = 0; k < 5; k++) {
        const jet = group(b)
        jet.rotation.y = (k * tau) / 5
        part(
          jet,
          grid(5, 14, (u, t) => [
            0.013 * sin(tau * u),
            0.321 + 0.533 * t - 0.682 * t * t,
            0.35 * t + 0.013 * cos(tau * u),
          ]),
          0x49c6df,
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
      }
    } else if (c === 1) {
      for (let j = -2; j <= 2; j++)
        for (let k of sides) {
          const h = 1 - 0.094 * Math.abs(j)
          part(
            b,
            "pole",
            j % 2 ? gold : base,
            0.19 * j,
            -0.5 + h * 0.5,
            0.22 * k,
            0.187,
            h,
            0.187,
            0,
            0,
            0,
            1,
          )
          part(
            b,
            "pole",
            c === 1 ? 0x45dfff : lit,
            0.19 * j,
            h - 0.57,
            0.22 * k,
            0.197,
            0.036,
            0.197,
            0,
            0,
            0,
            2,
          )
        }
      for (let y of [-0.38, 0.024, 0.24]) part(b, "soft", 0x302331, 0, y, 0, 1.02, 0.085, 0.86)
      if (prop.kind === "switch") gauge(b, prop.kind)
      else part(b, "cube", 0x243549, 0, -0.489, 0, 0.94, 0.32, 0.76, 0, 0, 0, 1)
    } else if (c === 2) {
      rootCage(b, prop.kind === "root")
    } else if (prop.kind === "screen") prayer(b)
    else stoneLamp(b)
    fuse(b, m)
    return b
  })
  const lever = group(root)
  part(lever, "rim", lit, 0, 0, 0, 0.59, 0.59, 1.4, 0, 0, 0, 2)
  part(lever, "gem", gold, 0, 0, 0, 0.55, 0.9, 0.52, 0, 0, 0, 1)
  fuse(lever, m)
  const arrow = group(root)
  for (let s of sides) part(arrow, "soft", lit, s * 0.23, 0, 0, 0.16, 0.075, 0.7, 0, -s * 0.77, 0, 2)
  fuse(arrow, m, false)
  motions.push((g) => {
    bodies.forEach((b, i) => {
      const prop = g.props[i]
      b.visible = !!prop && !prop.broken
      if (prop) b.position.copy(prop.p)
    })
    lever.position.copy(g.lever)
    lever.visible = !g.classic && !g.surge
    lever.rotation.y = 0.51 * sin(g.sceneryTime * 2)
    arrow.visible = g.passed || (!!g.intermission && !g.classic)
    if (arrow.visible) {
      const d = Math.min(g.targetD, g.d + 4)
      arrow.position.copy(spot(c, d, 0, 0.23 + 0.1 * sin(g.sceneryTime * 5)))
      arrow.rotation.y = -Math.atan2(arrow.position.x - g.eye.x, g.eye.z - arrow.position.z)
    }
  })
}
export function world(scene, c, renderer, mapped) {
  const root = group(scene),
    cast = group(root),
    lights = light(scene, c, renderer)
  const motions = [],
    opts = { ...lights, scene, root, c, m: lights.mat, rng: seed(c + 155), end: lengths[c], motions }
  let tide
  if (mapped) {
    if (c < 4) {
      firmament(opts)
    }
    if (c === 0 || c === 2) {
      water(opts)
    }
    tide = expedition(opts)
  } else {
    if (c < 4) causeway(opts)
    if (c < 4) firmament(opts)
    if (c === 0) tidelight(opts)
    else if (c < 4) water(opts)
    mechanisms(opts)
    sunrise(opts)
    if (c < 4) threshold(opts)
    tide = c === 4 ? mirrorSea(opts) : null
    if (c === 3) maples(opts)
    if (c < 4) [coast, dynamo, garden, winter][c](opts)
  }
  return {
    root,
    cast,
    m: opts.m,
    reflect: tide?.reflect,
    update(g, camera) {
      lights.advance(g)
      for (const f of motions) f(g, camera)
    },
    dispose() {
      tide?.dispose()
      disposeTree(root, opts.m)
      lights.dispose()
    },
  }
}
