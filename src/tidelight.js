import * as T from "three"
import {
  pi,
  tau,
  cos,
  sin,
  piece as p,
  strip,
  rod,
  fuse,
  grid,
  group,
  repeat,
  sides,
  profile,
} from "./workshop.js"
import { width, spot } from "./lands.js"

// The midnight sea reflects a distant colonnade and a path of broken
// moonlight. The two water surfaces share a moving capillary wave field.
function tide({ root, clouds, motions, m, rng }) {
  const u = { t: { value: 0 }, field: { value: clouds }, reversal: { value: 0 } }
  const surface = new T.Mesh(
    new T.PlaneGeometry(260, 240, MOBILE ? 48 : 112, MOBILE ? 36 : 96),
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader: `
      varying vec3 q; uniform float t; void main(){
        q=(modelMatrix*vec4(position,1.)).xyz;
        q.y+=.067*sin(.778*q.x+.278*q.z+1.37*t)+.055*sin(1.62*q.z-.76*q.x+1.89*t);
        gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
      }`,
      fragmentShader: `
      varying vec3 q; uniform float t; uniform sampler2D field;
      void main(){
        vec3 eye=normalize(cameraPosition-q);
        vec2 pt=q.xz*vec2(.024,.089);
        vec3 a=texture2D(field,pt+vec2(.026,.054)*t).rgb-.5;
        vec3 b=texture2D(field,pt*2.16-vec2(.028,.044)*t+.13*a.xy).rgb-.5;
        vec3 n=normalize(vec3(.61*a.x+.32*b.x,1.,.65*a.y+1.22*b.y));
        vec3 sky=reflect(-eye,n);
        float v=clamp(dot(n,eye),0.,1.);
        float f=.19+.81*pow(1.-v,4.);
        vec3 horizon=mix(vec3(.034,.153,.289),vec3(.008,.012,.151),smoothstep(.067,.73,sky.y));
        float pillars=smoothstep(.72,.93,cos(atan(sky.x,sky.z)*47.));
        horizon*=1.-.82*pillars*(1.-smoothstep(.04,.33,sky.y));
        vec3 col=mix(vec3(.002,.049,.143)+vec3(.001,.374,.362)*max(.0,a.r+b.b),horizon,f);
        float reflection=distance(sky,normalize(vec3(-.169,.302,-1.)));
        col+=vec3(.23,.586,.67)*exp(-7.*reflection)+vec3(.49,.62,.78)*(1.-smoothstep(.035,.172,reflection));
        float foam=smoothstep(.31,.577,a.r+b.r+.084*cos(q.x*3.+t));
        col+=vec3(.25,.71,.69)*foam;
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  surface.rotation.x = -pi / 2
  surface.position.set(0, -0.34, -33)
  root.add(surface)
  const veils = new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    uniforms: u,
    vertexShader: `
      varying vec2 coord;varying vec3 q;uniform float t, reversal;
      void main(){
        coord=uv; vec3 pt=position;
        pt.x+=.11*sin(8.*uv.y-1.33*t+2.*uv.x);
        pt.z+=.064*sin(25.*uv.x+5.*uv.y-.49*t);
        q=(modelMatrix*vec4(pt,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
      }`,
    fragmentShader: `
      uniform sampler2D field;uniform float t,reversal;
      varying vec2 coord; varying vec3 q;
      void main(){
        vec2 uv=vec2(coord.x,coord.y-.42*t);
        float warp=texture2D(field,uv*vec2(.62,1.6)).r-.5;
        float mist=texture2D(field,uv*vec2(1.322,.63)+warp*.16).r;
        float sheet=texture2D(field,uv*vec2(2.41,1.71)+vec2(.28*mist,0.)).g;
        float foam=pow(1.-smoothstep(.01,.22,coord.y),2.);
        float thread=pow(sheet,4.)*1.73;
        float feather=sin(3.14159*coord.x);
        float a=smoothstep(.08,.62,mist+sheet*.33)*smoothstep(0.,.23,feather);
        vec3 col=mix(vec3(.004,.154,.399),vec3(.083,.792,.858),mist*mist+reversal*.13+thread);
        col+=vec3(.34,.834,1.)*(foam+thread+smoothstep(.677,.74,mist));
        gl_FragColor=vec4(col,a*(.43+.45*mist)*(1.-smoothstep(18.,52.,distance(cameraPosition,q))));
        #include <colorspace_fragment>
      }`,
  })
  veils.forceSinglePass = true
  const waters = [
    [1, 10.5, -6.86, 9.27, 1.47],
    [-1, 11.73, -8.26, 7.47, 1.41],
    [1, 18.89, -41.71, 13.3, 2.14],
    [-1, 24.68, -59.86, 10.71, 2.18],
  ]
  const basins = [],
    foot = []
  const shoulders = group(root)
  const teal = 0x0c858b,
    gold = 0xe4a347
  const flow = (s, b, z, h, w, v, side = 0) => {
    const d = w * (0.64 + 0.71 * cos(v * pi * 1.24) - 0.66 * v - 0.49 * sin(v * pi * 1.86))
    const r = 1.52 * v + 1.28 * sin(v * pi)
    return [
      s * (b + d + 0.76 * side * sin(r)),
      h * v - 0.56,
      z + 0.682 * w * sin(v * tau - 0.46) + side * cos(r),
    ]
  }
  for (const a of waters) {
    const [s, b, z, h, w] = a
    const [x, y, Z] = flow(...a, 1)
    basins.push([x, y, Z, w, w, w])
    const [X, _, zz] = flow(...a, 0)
    foot.push([X, -0.294, zz, 1.28 * w, 1, 1.56 * w])
    // Two helices run from a broad turbulent base to a narrow collector.
    // The alternating chambers leave gaps through which the stars are visible.
    for (let k = 0; k < 2; k++) {
      const g = grid(MOBILE ? 9 : 17, MOBILE ? 26 : 55, (u, v) => {
        const r = w * (0.93 - 0.5 * v + 0.42 * (1 - v) ** 6 + 0.187 * sin(9 * v + 3 * u))
        const angle = k * pi + s * (v * 5.4 + sin(v * pi) * 0.64) + (u - 0.5) * (1.86 + 1.24 * (1 - v))
        const [x, y, Z] = flow(...a, v)
        return [x + r * cos(angle), y, Z + r * sin(angle)]
      })
      root.add(new T.Mesh(g, veils))
    }
    // A corbel and fluted shaft carry each collector above the tide.
    const offset = 2.34 * w * s
    p(shoulders, "pole", 0x8199b9, x + offset, y * 0.5 - 0.9, Z, 1.07 * w, y + 1.8, 1.07 * w)
    p(shoulders, "pole", 0xab8752, x + offset, y - 0.76 * w, Z, 1.24 * w, 0.19 * w, 1.24 * w, 0, 0, 0, 1)
    const arch = strip(
      [
        [x + offset, y - 2.71 * w, Z, 0.42 * w],
        [x + 0.96 * offset, y - 1.81 * w, Z, 0.32 * w],
        [x + 0.72 * offset, y - 0.79 * w, Z, 0.288 * w],
        [x + 0.39 * offset, y - 0.113 * w, Z, 0.22 * w],
      ],
      8,
    )
    p(shoulders, arch, 0xa1a6ca, 0, 0, 0)
  }
  fuse(shoulders, m, false)
  repeat(
    root,
    m,
    basins,
    (o) => {
      p(
        o,
        profile(
          [
            [0.27, -0.53],
            [0.36, -0.53],
            [0.48, -0.34],
            [0.71, -0.17],
            [1.28, -0.02],
            [1.37, 0.11],
            [1.32, 0.23],
            [1.11, 0.28],
            [1.04, 0.17],
            [0.81, 0.072],
            [0.44, 0.08],
            [0.33, -0.03],
            [0.21, -0.11],
          ],
          MOBILE ? 21 : 36,
        ),
        teal,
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
      for (const [h, r] of [
        [0.23, 1.32],
        [-0.032, 1.16],
        [-0.42, 0.43],
      ]) {
        p(o, "rim", gold, 0, h, 0, r, r, 0.72, pi / 2, 0, 0, 1)
      }
      p(o, "bead", 0x46fffb, 0, 0.128, 0, 2.17, 0.174, 2.14, 0, 0, 0, 6)
    },
    false,
  )
  const patch = grid(1, 1, (u, v) => [(u - 0.5) * 6, 0, (v - 0.5) * 6])
  const residue = new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
      varying vec2 pt;
      void main(){pt=6.*(uv-.5);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader: `
      varying vec2 pt;uniform float t;uniform sampler2D field;
      void main(){
        float n=texture2D(field,pt*.23+t*.032).r;
        float radius=length(pt)+.29*n;
        float feather=1.-smoothstep(1.,2.6,radius);
        float rim=.5+.5*cos(radius*16.-t*4.43);
        float foam=smoothstep(.45,.67,n)*feather;
        float opacity=foam+.41*pow(rim,6.)*feather;
        gl_FragColor=vec4(vec3(.49,.82,.984)+foam*.28,opacity);
        #include <colorspace_fragment>
      }`,
  })
  const mist = new T.InstancedMesh(patch, residue, foot.length)
  const obj = new T.Object3D()
  foot.forEach(([x, y, z, w, h, l], i) => {
    obj.position.set(x, y, z)
    obj.scale.set(w, h, l)
    obj.updateMatrix()
    mist.setMatrixAt(i, obj.matrix)
  })
  root.add(mist)
  const spray = new T.InstancedMesh(
    new T.SphereGeometry(1, 5, 4),
    new T.MeshBasicMaterial({ color: 0xbbfcff }),
    MOBILE ? 267 : 634,
  )
  spray.frustumCulled = false
  root.add(spray)
  const count = spray.instanceMatrix.count
  const beads = Array.from({ length: count }, (_, i) => [
    waters[i % waters.length],
    rng(),
    rng(),
    rng() * 0.063 + 0.019,
  ])
  motions.push((g) => {
    const t = g.sceneryTime
    u.t.value = t
    u.reversal.value = g.slow ? 1 : 0
    let n = 0
    beads.forEach(([a, phase, path, r], i) => {
      const [s, b, z, h, w] = a
      if (Math.abs(z - g.eye.z) > 42) return
      const k = (phase + t * (0.47 + 0.22 * path)) % 1
      const film = i % 5 === 1
      const f = film ? k : 0.277 * sin(k * pi)
      const [x, y, Z] = flow(...a, f)
      const angle = path * 6.283 + s * f * 7.16
      const d = w * (film ? 1 + 0.48 * sin(8 * k) : 1.1 + 0.83 * k)
      const scale = r * (0.51 + 0.56 * sin(k * pi))
      obj.position.set(x + d * cos(angle), y, Z + d * sin(angle))
      obj.scale.set(scale, scale * (film ? 2.67 : 1.47), scale)
      obj.updateMatrix()
      spray.setMatrixAt(n++, obj.matrix)
    })
    spray.count = n
    spray.instanceMatrix.needsUpdate = true
  })
}
function prisms({ root, m, motions, rng }) {
  // Bevel and taper every crystal face. Smooth internal pigment shades
  // into bright, polished facets at a grazing angle.
  const bed = group(root),
    glass = group(root)
  const cuts = grid(6, 5, (u, v, i, j) => {
    const r = [0.21, 0.45, 0.47, 0.434, 0.401, 0.001][j]
    return [r * cos(u * tau), [0, 0.17, 0.57, 0.77, 0.82, 1][j] + r * 0.05 * cos(u * tau), r * sin(u * tau)]
  }).toNonIndexed()
  cuts.computeVertexNormals()
  for (const side of sides)
    for (let j = 0; j < 15; j++) {
      const d = 4.2 + 5 * j + 2.5 * sin(1.24 * j + side)
      const base = spot(0, d, side * (width(0, d) + 0.49 + 1.44 * (1 + sin(1.93 * j))), -0.54)
      const size = (0.37 + rng() * 0.81) * (j % 4 === 1 ? 1.21 : 1)
      for (let k = -2; k <= 2; k++) {
        const height = size * (2.3 - Math.abs(k) * 0.64)
        const x = base.x + side * 0.5 * rng(),
          y = base.y,
          z = base.z + 0.32 * k
        p(
          glass,
          cuts,
          k % 2 ? 0x72b8ff : 0x34f8f4,
          x,
          y,
          z,
          0.62 * size,
          height,
          0.74 * size,
          k * 0.23,
          1.5 * rng(),
          -0.27 * side,
          6,
        )
        p(
          bed,
          cuts,
          k % 2 ? 0x2251b5 : 0x158fa4,
          x,
          y,
          z,
          0.41 * size,
          0.82 * height,
          0.41 * size,
          k * 0.23,
          1.5 * rng(),
          -0.27 * side,
          6,
        )
      }
      p(bed, "rim", 0xe2ae63, base.x, base.y + 0.64, base.z, 0.67, 0.81, 0.5, pi / 2, 0, 0.2, 1)
    }
  fuse(bed, m, false)
  const crystal = new T.MeshPhongMaterial({
    vertexColors: true,
    specular: 0xccffff,
    shininess: 85,
    transparent: true,
    opacity: 0.63,
    side: T.DoubleSide,
    depthWrite: false,
  })
  crystal.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
      float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.1);
      float sparkle=smoothstep(.58,.72,abs(dot(normal,normalize(vec3(.36,.25,.95)))));
      outgoingLight+=diffuseColor.rgb*(edge*1.38+.105)+vec3(.38,.19,.45)*sparkle;
      diffuseColor.a+=edge*.36;
      #include <opaque_fragment>
    `,
    )
  }
  fuse(glass, crystal, false)
}

function cetacean({ root, m, motions, rng }) {
  const whale = group(root)
  // Humpback profile. The back and pleated throat share a cross section
  // at the jaw. Positions double as the skin weights for the tail beat.
  const hull = group(whale)
  const blue = 0x15528c,
    opal = 0x98fff6,
    belly = 0xb8f1ef
  function sample(t, a, scale = 1) {
    const h = Math.pow(Math.max(0, sin(t * pi)), 0.487) * (1.47 - 1.17 * t)
    const r = h * (0.7 + 0.31 * cos(3.6 * t)) * scale
    return [6.57 - 13.2 * t, 0.17 * sin(5.7 * t) + 1.75 * r * sin(a) + 0.48 * t * t, 1.79 * r * cos(a)]
  }
  for (const [k, r, c] of [
    [0, 1, blue],
    [1, 1, belly],
  ]) {
    const g = grid(MOBILE ? 16 : 30, MOBILE ? 31 : 62, (u, v) => {
      const a = (u + k) * pi - 0.233
      return sample(v, a, r * (k ? 1 + 0.018 * cos(tau * u * 18) : 1))
    })
    p(hull, g, c, 0, 0, 0, 1, 1, 1, 0, 0, 0, k ? 8 : 6)
  }
  for (let j = 0; j < 13; j++) {
    const pts = []
    for (let i = 0; i < 13; i++) {
      const t = 0.014 + (0.49 * i) / 12
      pts.push([...sample(t, pi - 0.23 + (pi * (j + 0.5)) / 13, 1.019), 0.021 * (1 - t)])
    }
    p(hull, strip(pts, 4), 0x3781a4, 0, 0, 0)
  }
  for (const s of sides) {
    const lip = []
    for (let j = 0; j < 14; j++) {
      const t = 0.002 + j * 0.022,
        [x, y, z] = sample(t, -0.16, 1.015)
      lip.push([x, y - 0.116 * cos(t * 14), s * z, 0.039])
    }
    p(hull, strip(lip, 6), 0x192e56, 0, 0, 0)
    const eye = sample(0.256, -0.019, 1.027)
    for (const [c, r, d, f] of [
      [0xfcc563, 0.254, 0, 1],
      [0x10203d, 0.197, 0.044, 4],
      [opal, 0.1, 0.123, 2],
    ]) {
      p(hull, "bead", c, eye[0] + d * 0.39, eye[1] + d * 0.29, s * (eye[2] + d), r, r, 0.71 * r, 0, 0, 0, f)
    }
    const flipper = (u, v) => {
      const a = v * tau,
        r = Math.pow(sin(u * pi), 0.62)
      return [
        2.13 - 3.43 * u + r * 0.64 * cos(a) * (1 + 0.06 * cos(32 * u)),
        0.04 - 1.44 * sin(2.6 * u) + r * 0.14 * sin(a),
        s * (0.93 + u * 4.7),
      ]
    }
    p(hull, grid(29, 12, flipper), 0x65bde6, 0, 0, 0, 1, 1, 1, 0, 0, 0, 6)
    const fluke = grid(21, 14, (t, v) => {
      const a = v * tau,
        r = Math.pow(sin(t * pi), 0.63)
      return [
        -6.13 - 1.45 * t - 0.32 * t * t + 0.84 * r * cos(a),
        0.46 + 0.45 * t + r * 0.17 * sin(a),
        s * 3.22 * t,
      ]
    })
    p(hull, fluke, blue, 0, 0, 0, 1, 1, 1, 0, 0, 0, 6)
    for (let k = 0; k < 2; k++) {
      const seam = Array.from({ length: 13 }, (_, j) => {
        const [x, y, z] = k ? flipper(j / 12, 0) : sample(0.2 + 0.059 * j, 0.165 + 0.1 * cos(j), 1.025)
        return [x, y, k ? z : z * s, 0.026]
      })
      p(hull, strip(seam, 4), opal, 0, 0, 0, 1, 1, 1, 0, 0, 0, 2)
    }
    for (let j = 0; j < (MOBILE ? 49 : 118); j++) {
      const [x, y, z] = sample(0.077 + 0.76 * rng(), 1.21 * rng(), 1.01)
      const r = 0.034 + 0.077 * rng() ** 2
      p(hull, "gem", j % 3 ? opal : 0xffda82, x, y, s * z, r, r, r, 0, 0, 0, 2)
    }
  }
  p(hull, "feather", blue, -2.32, 1.02, 0, 0.57, 0.76, 1.1, 0, 0.12, 0.74, 6)
  const skin = m.clone()
  const beat = { value: 0 }
  skin.onBeforeCompile = (s, ...rest) => {
    m.onBeforeCompile(s, ...rest)
    s.uniforms.beat = beat
    s.vertexShader =
      "uniform float beat;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      float tail=smoothstep(.32,7.3,-position.x);
      float fin=smoothstep(1.27,5.68,abs(position.z))*(1.-tail);
      transformed.y+=tail*2.*sin(beat+position.x*.46)+fin*sin(beat*.76);
      transformed.z+=tail*.65*cos(beat*.67+position.x*.38);
    `,
      )
  }
  skin.customProgramCacheKey = () => "humpback"
  fuse(hull, skin, false)
  whale.rotation.set(0.018, -0.23, 0.038)
  whale.scale.setScalar(0.739)
  const trail = group(root)
  const stars = []
  for (let i = 0; i < 26; i++) {
    const a = i * 2.399,
      t = i / 26
    const pt = [-1.3 - i * 0.43, 1.82 + 1.62 * sin(t * 6.4) + 0.48 * cos(a), 0.89 * sin(a)]
    stars.push(pt)
    const r = i % 5 ? 0.095 : 0.211
    p(trail, "gem", i % 4 ? opal : 0xffbe65, ...pt, r, r * 1.6, r, 0, 0, 0, 2)
    if (i) rod(trail, 0x87dbff, stars[i - 1], pt, 0.012, 2)
  }
  fuse(trail, m, false)
  let phase = 0,
    last = -1
  motions.push((g) => {
    if (g.sceneryTime < last) phase = 0
    if (g.sceneryTime !== last) phase += Math.min(0.1, g.sceneryDelta || 0) * (g.slow ? 1.8 : -0.65)
    phase = Math.max(0, Math.min(1, phase))
    last = g.sceneryTime
    const t = g.sceneryTime
    beat.value = 1.62 * t
    whale.position.set(
      4.13 + 3.71 * sin(0.16 * t),
      9.81 + 1.22 * sin(0.31 * t) - 0.62 * phase,
      -17.4 - 29.1 * (1 - cos(0.139 * t)),
    )
    whale.rotation.y = -0.38 + 0.27 * cos(0.37 * t)
    whale.rotation.z = 0.127 * sin(t * 0.6)
    trail.position.copy(whale.position)
    trail.position.x -= 5.15
    trail.rotation.z = 0.13 * cos(0.65 * t)
  })
}
export function tidelight(opts) {
  tide(opts)
  prisms(opts)
  cetacean(opts)
}
