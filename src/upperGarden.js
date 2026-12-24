import * as T from "three"
import { canopy, floor, width, path, spot, zAt } from "./lands.js"
import { group, grid, seed, sin, cos, pi, tau, sides, piece as p, repeat, fuse, strip } from "./workshop.js"
import { prefs } from "./ui.js"

// The garden's upper boundary is a single suspended frond. Its veins and
// airborne roots trace the same height field the inverted traveler follows.
function frond({ root, m, clouds, motions }) {
  const surface = grid(MOBILE ? 34 : 68, 242, (u, t) => {
    const d = t * 82 - 5,
      s = u * 2 - 1,
      x = path(2, d) + s * width(2, d)
    return [x, canopy(d, x), zAt(d), s, d]
  })
  const uniforms = { grain: { value: clouds }, t: { value: 0 }, lift: { value: 0 } }
  const skin = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms,
    vertexShader: `varying vec2 st; varying vec3 q; void main(){st=uv;q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`,
    fragmentShader: `
      varying vec2 st; varying vec3 q;
      uniform sampler2D grain; uniform float lift,t;
      void main(){
        float mid=st.x+.062*sin(st.y*.42);
        float side=abs(mid);
        vec2 plan=vec2(mid*3.,st.y*.344);
        float clouds=texture2D(grain,plan*.14+.01*t).r;
        float vein=st.y*.446+side*1.37+.21*side*side;
        float branch=abs(fract(vein)-.5)*2.;
        float line=max(.47*(1.-smoothstep(.0,.018,side)),.56*(1.-smoothstep(.005,.057,branch)));
        float lace=pow(.5+.5*sin(plan.x*12.+branch*46.+clouds*4.),16.);
        float light=texture2D(grain,plan*.521).r;
        float down=1.-smoothstep(.07,.79,side);
        vec3 col=mix(vec3(.034,.271,.15),vec3(.526,.822,.105),light*.64+down*.28);
        col*=.53+.57*clouds;
        col+=vec3(.517,.594,.205)*(line+.147*lace);
        float bloom=exp(-4.*abs(sin((st.y-1.7*t)*.81)));
        col+=vec3(.293,.247,.078)*bloom*line*lift;
        float angle=smoothstep(.0,.9,side);
        float alpha=clamp(.051+.21*clouds+.16*angle+.06*down+line*.49+lace*.052,.0,1.);
        float dist=distance(cameraPosition,q);
        float fade=smoothstep(.37,1.46,dist)*(1.-smoothstep(26.,67.,dist));
        gl_FragColor=vec4(col,alpha*fade*(.49+.51*lift));
        #include <colorspace_fragment>
      }`,
  })
  skin.forceSinglePass = true
  const membrane = new T.Mesh(surface, skin)
  root.add(membrane)
  const fibers = group(root),
    blooms = []
  for (const s of sides) {
    const sideRoot = []
    for (let j = -5; j < 76; j++) {
      const x = path(2, j) + s * width(2, j) * 0.968
      sideRoot.push([x, canopy(j, x), zAt(j), 0.205 + 0.064 * sin(j)])
      if ((j + 1) % 5 === 0)
        blooms.push([x, canopy(j, x) + 0.07, zAt(j), 1.3, 1.27, 1.32, pi, j * 0.4, 0.4 * s])
    }
    p(fibers, strip(sideRoot, 6), 0x6a9534, 0, 0, 0, 1, 1, 1, 0, 0, 0, 3)
    for (let j = 0; j < 20; j++) {
      const arm = []
      for (let k = 0; k < 13; k++) {
        const t = k / 12,
          d = j * 4 - 3 + 4.5 * t - 1.75 * t * t + 0.44 * sin(t * 8.3 + j) * t,
          x = path(2, d) + s * width(2, d) * (1 - t)
        arm.push([x, canopy(d, x) - 0.012, zAt(d), 0.014 + 0.063 * (1 - t) ** 2])
      }
      p(fibers, strip(arm, 4), j % 3 === 0 ? 0xd2bc68 : 0x619851, 0, 0, 0, 1, 1, 1, 0, 0, 0, 8)
    }
  }
  fuse(fibers, m, false)
  repeat(
    root,
    m,
    blooms,
    (o) => {
      for (let j = 0; j < 11; j++) {
        const a = (j * tau) / 11
        p(
          o,
          "blade",
          j % 2 ? 0x8972fc : 0xfcdcfe,
          0.13 * sin(a),
          0,
          0.13 * cos(a),
          0.26,
          0.6 + 0.15 * sin(a * 4),
          0.4,
          1.04,
          a,
          0,
          8,
        )
        p(o, "gem", 0xffd98c, 0.15 * sin(a), 0.153, 0.15 * cos(a), 0.089, 0.316, 0.088, 0.34, a, 0, 2)
      }
    },
    false,
  )
  motions.push((g) => {
    uniforms.t.value = g.sceneryTime
    uniforms.lift.value = g.lift ? 1 : 0
  })
}

// Clear menisci bend the colours of the leaves and carry a pair of
// specular images. All droplets rise together when gravity is inverted.
function beads({ root, motions, clouds }) {
  const n = MOBILE ? 56 : 95
  const material = new T.ShaderMaterial({
    uniforms: { grain: { value: clouds } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec3 n,q;
      void main(){
        q=(instanceMatrix*vec4(position,1.)).xyz;
        n=normalize(mat3(instanceMatrix)*normal);
        gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
      }`,
    fragmentShader: `
      varying vec3 n,q;uniform sampler2D grain;
      void main(){
        vec3 N=normalize(n),eye=normalize(cameraPosition-q);
        float f=pow(1.-max(.0,dot(eye,N)),2.);
        vec3 r=reflect(-eye,N);
        float leaf=texture2D(grain,r.xy*.48+.052*q.xz).g;
        vec3 col=mix(vec3(.043,.263,.103),vec3(.88,.916,.256),leaf);
        col=mix(col,vec3(.37,.812,1.),smoothstep(-.2,.25,r.y));
        float sun=pow(max(.0,dot(r,normalize(vec3(-.36,.39,-1.)))),61.);
        float sky=pow(max(.0,dot(r,normalize(vec3(.26,.84,.19)))),18.);
        col+=vec3(.83,1.,.97)*(f+sun*2.31+sky);
        float d=distance(q,cameraPosition);
        gl_FragColor=vec4(col,clamp(.29+sun+sky+.65*f,.0,1.)*smoothstep(.66,2.,d)*(1.-smoothstep(16.,32.,d)));
        #include <colorspace_fragment>
      }`,
  })
  const drops = new T.InstancedMesh(new T.SphereGeometry(1, MOBILE ? 7 : 12, MOBILE ? 6 : 9), material, n)
  drops.frustumCulled = false
  root.add(drops)
  const rng = seed(8896),
    o = new T.Object3D()
  const points = Array.from({ length: n }, (_, i) => {
    const d = -4 + rng() * 81
    const u = i % 5 === 0 ? (rng() - 0.5) * 0.76 : (i % 2 ? -1 : 1) * (0.4 + rng() * 0.57)
    const x = path(2, d) + u * width(2, d),
      lo = floor(2, d, x),
      hi = canopy(d, x)
    const radius = rng() ** 3 * (Math.abs(u) < 0.45 ? 0.114 : 0.21) + 0.026
    return [x, zAt(d), lo + 0.31 + radius, hi - 0.32 - radius, radius, rng() * tau]
  })
  let reversed = 0,
    last = -1
  motions.push((g) => {
    if (last > g.sceneryTime) reversed = 0
    const elapsed = last < 0 ? 0 : Math.max(0, Math.min(0.15, g.sceneryTime - last))
    last = g.sceneryTime
    reversed = T.MathUtils.clamp(reversed + elapsed * (g.lift ? 0.64 : -0.94), 0, 1)
    let available = 0
    points.forEach(([x, z, lo, hi, r, a], i) => {
      if (Math.abs(z - g.eye.z) > 32) return
      const h = 0.5 - 0.5 * cos(pi * reversed),
        rest = i % 7 === 0 ? 0.76 : i % 4 === 0 ? 0.89 : 0.034
      const k = rest + (1 - rest) * h
      o.position.set(x + 0.16 * cos(a + last), lo + (hi - lo) * k + 0.13 * sin(a + 1.2 * last), z)
      o.scale.set(r, r * (0.817 + 0.11 * sin(a + last * 2) + h * (1 - h) * 2.6), r)
      o.updateMatrix()
      drops.setMatrixAt(available++, o.matrix)
    })
    drops.count = available
    drops.instanceMatrix.needsUpdate = true
  })
}
function hoverflies({ root, m, motions }) {
  const wing = grid(5, 11, (u, v) => [(u - 0.5) * sin(v * pi) ** 0.62, 0.06 * sin(pi * u) * sin(pi * v), v])
  const insects = []
  const rng = seed(1239)
  for (const [j, d] of [7, 17, 28, 39, 48, 59, 67].entries()) {
    if (j % 2 || (MOBILE && j === 2)) continue
    const b = group(root)
    const body = group(b)
    p(body, "bead", 0x16384c, 0, 0, -0.09, 0.34, 0.264, 0.69, 0, 0, 0, 6)
    for (let i = 0; i < 8; i++) {
      const r = 0.194 - 0.011 * i
      p(
        body,
        "bead",
        i % 2 ? 0x25ecdb : 0x116196,
        0,
        -0.046 * cos(i * 0.53),
        0.198 + i * 0.145,
        r,
        r,
        0.19,
        0,
        0,
        0,
        6,
      )
    }
    for (const s of sides) {
      p(body, "bead", 0x3dffb1, 0.127 * s, 0, -0.37, 0.186, 0.224, 0.211, 0, 0, 0, 4)
      p(body, "gem", 0xffeaab, 0.18 * s, 0.038, -0.433, 0.067, 0.067, 0.081, 0, 0, 0, 2)
    }
    fuse(body, m, false)
    const wings = sides.map((s) => {
      const blade = group(b)
      for (let i = 0; i < 2; i++) {
        const t = group(blade, 0.105 * s, 0.043, -0.11 + 0.113 * i)
        t.rotation.y = s * (1.31 + 0.49 * i)
        p(t, wing, i ? 0x76e9ff : 0xddd6fc, 0, 0, 0, 0.31, 1, 1.017, 0, 0, 0, 6)
        p(t, "gem", 0xffcf5f, 0, 0.015, 0.84, 0.142, 0.054, 0.19, 0, 0, 0, 1)
      }
      fuse(blade, m, false)
      return blade
    })
    insects.push({ b, wings, pt: spot(2, d, width(2, d) * (j % 2 ? -0.61 : 0.59), 2.16), phase: rng() * tau })
  }
  motions.push((g) => {
    const t = g.sceneryTime
    for (const { b, wings, pt, phase } of insects) {
      const a = t * 0.77 + phase
      b.position.set(
        pt.x + 1.82 * cos(a),
        pt.y + 0.41 * cos(3.4 * a) + 0.86 * (1 + sin(a * 0.66)),
        pt.z + 1.77 * sin(a),
      )
      b.rotation.y = pi - a
      b.rotation.z = 0.23 * cos(a * 2)
      b.scale.setScalar(0.49)
      wings.forEach(
        (wing, i) =>
          (wing.rotation.z = (i ? -1 : 1) * (0.21 + (prefs.reduce ? 0 : 0.524 * sin(phase + 22.1 * t)))),
      )
    }
  })
}
export function upperGarden(opts) {
  frond(opts)
  beads(opts)
  hoverflies(opts)
  parasols(opts)
  gardensInFlight(opts)
}
// Above the walkable frond, a constellation of downward-opening rain lilies
// marks the climb. The stamens point toward the path below each blossom.
function parasols({ root, m, motions, clouds }) {
  const cup = grid(MOBILE ? 5 : 9, MOBILE ? 9 : 16, (u, v) => {
    const x = 2 * u - 1,
      w = sin(v * pi) ** 0.59
    return [
      x * 0.316 * w,
      0.36 * v - 0.49 * v * v + 0.124 * w * (x * x - 0.28) + 0.038 * cos(11 * x) * w,
      v + 0.032 * x * x * w,
    ]
  })
  const filament = strip(
    [
      [0, 0, 0, 0.017],
      [0.03, 0.147, 0, 0.014],
      [0.083, 0.27, 0.027, 0.012],
      [0.153, 0.35, 0.054, 0.007],
    ],
    4,
  )
  const locations = [
    [3, -5.17, 16.8, 6.8],
    [16, 3.61, 17.3, 7.21],
    [28, -5.83, 18.5, 7.76],
    [43, 3.36, 15.34, 7.67],
    [55, -3, 14.88, 8.31],
    [71, 2.1, 19.31, 8.11],
  ]
  const petals = group(root),
    pale = group(root)
  const form = (flower, pink) => {
    for (let layer = 0; layer < 2; layer++) {
      const count = layer ? 9 : 13
      for (let i = 0; i < count; i++) {
        const a = (tau * (i + 0.33 * layer)) / count,
          scale = layer ? 0.641 : 1
        const tint = pink ? [0xff6a8b, 0xfeadb9, 0xffced6] : [0x649dd9, 0x92c9f2, 0xfad295]
        p(
          flower,
          cup,
          tint[layer + (i % 2)],
          0.1 * sin(a),
          0,
          0.1 * cos(a),
          scale,
          scale,
          scale,
          -layer * 0.38 + 0.13 * cos(i * 2.01),
          a,
          0,
          8,
        )
      }
    }
    p(flower, "bead", 0xffb351, 0, 0.068, 0, 0.544, 0.173, 0.54, 0, 0, 0, 6)
    for (let j = 0; j < 14; j++) {
      const a = (tau * j) / 14
      const f = group(flower, 0.081 * cos(a), 0.04, 0.081 * sin(a))
      f.rotation.y = -a
      p(f, filament, 0xffdd6d, 0, 0, 0, 1, 1, 1, 0, 0, 0, 6)
      p(f, "gem", 0xffdc88, 0.153, 0.35, 0.054, 0.057, 0.084, 0.057, 0, 0, 0, 2)
    }
    for (let j = 0; j < 6; j++) {
      const a = (tau * j) / 6,
        r = 0.47 + 0.032 * sin(j * 2.3)
      const coil = Array.from({ length: 15 }, (_, i) => {
        const t = i / 14,
          k = a + t * 2.8
        return [r * t * cos(k), -t * 1.54, t * r * sin(k), 0.107 - 0.096 * t]
      })
      p(flower, strip(coil, 4), 0x1d8756, 0, 0, 0, 1, 1, 1, 0, 0, 0, 8)
    }
  }
  const sets = [[], []]
  for (const [i, [d, s, h, k]] of locations.entries()) {
    const pt = spot(2, d, s, h)
    sets[i % 2].push([...pt.toArray(), k, k, k, pi + 0.19 * sin(d), 0.18 * i, (0.148 * s) / 3])
  }
  repeat(petals, m, sets[0], (o) => form(o, true), false)
  repeat(pale, m, sets[1], (o) => form(o, false), false)

  const sun = { tick: { value: 0 }, breeze: { value: clouds } }
  const scatter = new T.ShaderMaterial({
    uniforms: sun,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      varying vec2 param; varying vec3 pos;
      void main(){param=uv;pos=(instanceMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}
    `,
    fragmentShader: `
      varying vec2 param; varying vec3 pos;uniform float tick; uniform sampler2D breeze;
      void main(){
        float dist=distance(pos,cameraPosition);
        float vapor=texture2D(breeze,vec2(param.x*.312+.021*tick,param.y*.164)).g;
        float lines=texture2D(breeze,vec2(param.x*.743+.023*tick,.26)).r;
        float core=(.29+lines*lines)*smoothstep(.0,.59,param.y);
        float a=(1.-smoothstep(.12,.5,abs(param.x-.5)))*(.178*core+.076*pow(vapor,3.));
        a*=smoothstep(1.,4.,dist)*(1.-smoothstep(21.,42.,dist));
        gl_FragColor=vec4(.98,.84,.44,a);
      }`,
  })
  scatter.forceSinglePass = true
  const veil = grid(2, 8, (u, t) => [(u - 0.5) * (2.5 + 2.18 * t) - 5 * t, t * 16, t * 3.14])
  const shafts = new T.InstancedMesh(veil, scatter, locations.length)
  const mat = new T.Matrix4()
  locations.forEach(([d, s], i) => {
    const pos = spot(2, d, s * 0.53, -1.16)
    shafts.setMatrixAt(i, mat.makeTranslation(pos.x, pos.y, pos.z))
  })
  root.add(shafts)
  motions.push((g) => {
    sun.tick.value = g.sceneryTime
    petals.position.y = 0.25 * sin(0.68 * g.sceneryTime) + 0.71 * cos(g.sceneryTime * 0.45)
    pale.position.y = 0.29 * cos(0.68 * g.sceneryTime)
  })
}

// A twisting arch of live aerial roots, with small flowers growing out of
// the bark. Each root shares a trunk and tapers into the corolla at its apex.
export function floweringArch(o) {
  const buds = []
  for (const s of sides) {
    for (let strand = 0; strand < 4; strand++) {
      const points = []
      for (let j = 0; j <= 18; j++) {
        const t = j / 18,
          a = t * 12.72 + strand * 0.5 * pi,
          fold = 0.44 + 0.16 * cos(t * 6.16)
        const x = s * (4.48 + 1.36 * sin(pi * t) - 4.43 * t ** 3 + fold * cos(a))
        const y = -1.16 + t * 12.12 + 0.46 * sin(1.12 * t * tau)
        const z = sin(a) * 0.55 + cos(t * 6.17) * 0.31
        points.push([x, y, z, 0.338 - 0.216 * t])
        if (j > 2 && j < 17 && j % 2 === strand % 2) {
          p(o, "blade", [0x318649, 0x75b438, 0x218961][j % 3], x, y, z, 0.63, 1.72, 0.64, 0.42, a, -0.66 * s, 8)
          if (j % 5 === 0) buds.push([x, y, z, a])
        }
      }
      p(
        o,
        strip(points, MOBILE ? 5 : 8),
        [0x745133, 0x678b37, 0x376434, 0x95ab44][strand],
        0,
        0,
        0,
        1,
        1,
        1,
        0,
        0,
        0,
        3,
      )
    }
  }
  buds.push([0, 11.34, 0.21, 1.1])
  for (const [x, y, z, a] of buds) {
    const cluster = group(o, x, y, z)
    cluster.rotation.x = 1.16
    cluster.rotation.z = 0.49 * sin(a)
    cluster.scale.setScalar(x === 0 ? 2.24 : 0.77)
    for (let j = 0; j < 11; j++) {
      const k = (tau * j) / 11
      p(
        cluster,
        "blade",
        j % 2 ? 0xff6583 : 0xffacc4,
        0.114 * sin(k),
        0.09,
        0.114 * cos(k),
        0.544,
        1.19,
        0.76,
        1.09 + 0.26 * cos(k * 3),
        k,
        0,
        8,
      )
      p(cluster, "bead", 0xffce76, 0.2 * sin(k), 0.34, 0.2 * cos(k), 0.143, 0.221, 0.13, 0, 0, 0, 6)
    }
  }
}

// Distant karst closes the previously empty valley. Three shifting ridges
// preserve aerial perspective, leaving the sky visible over the canopies.
function distantForest({ root, motions, clouds }) {
  const material = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { clouds: { value: clouds } },
    vertexShader: `varying vec3 direction;void main(){
    direction=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
    fragmentShader: `varying vec3 direction;uniform sampler2D clouds;
   void main(){
     vec3 ray=normalize(direction);
     vec2 p=normalize(ray.xz);
     float a=atan(p.x,p.y);
     float f=texture2D(clouds,p*1.19).g-.5;
     float peaks=.14*f+.061*sin(14.*a)+.062*sin(6.*a)+.027*sin(a*41.);
     vec3 shade=vec3(.341,.674,.698);
     float y=ray.y;
     float cut=.304+peaks+.082*sin(4.*a);
     if(y>cut)discard;
     float b=.178+peaks*.74+.069*cos(8.*a)+.023*sin(37.*a);
     float c=.071+peaks*.85+.087*sin(7.*a)+.013*cos(23.*a);
     shade=mix(shade,vec3(.143,.429,.46),smoothstep(b-.004,b+.014,cut)*(1.-smoothstep(b-.005,b,y)));
     shade=mix(shade,vec3(.051,.246,.295),1.-smoothstep(c-.005,c,y));
     float haze=texture2D(clouds,vec2(a*.35,3.*y)).g;
     shade+=vec3(.294,.272,.185)*(.42+haze)*exp(-4.86*abs(y+.085));
     shade+=vec3(.13,.146,.053)*max(.0,peaks*3.);
     gl_FragColor=vec4(shade,1.);
     #include <colorspace_fragment>
   }`,
  })
  const ridge = new T.Mesh(new T.SphereGeometry(117, 65, 24), material)
  ridge.renderOrder = 2
  root.add(ridge)
  motions.push((g) => ridge.position.copy(g.eye))
}

// A chain of suspended aquifers feeds the flowering meadow. Water runs off
// their edges in long veils and lifts back into the cups as gravity reverses.
function gardensInFlight(options) {
  const { root, m, motions, clouds } = options
  distantForest(options)
  const anchors = [
    [-31, 20, -89, 10],
    [6, 13, -104, 11.6],
    [23, 18, -87, 8],
    [0, 9, 24, 10.3],
    [-19, 17, 30, 6.71],
    [-28, 15, -47, 8.4],
    [30, 14, -18, 7.1],
    [-32, 9, -18, 6.36],
    [15.2, 12.3, -49.6, 4.1],
  ]
  const body = group(root)
  const rim = (a) => 0.88 + 0.11 * cos(4 * a) + 0.064 * cos(9 * a + 1.1)
  const island = grid(MOBILE ? 27 : 52, 16, (u, v) => {
    const a = u * tau,
      r = rim(a) * (1 - v ** 1.64) * (0.89 + 0.09 * cos(v * 11) + 0.043 * cos(7 * a + 3 * v))
    return [r * sin(a) + v * 0.15, -v * (1.19 + 0.084 * cos(a * 6 + v)) - 0.17 * v * v * v, r * cos(a)]
  })
  const layer = grid(MOBILE ? 26 : 50, 7, (u, v) => {
    const a = u * tau,
      r = rim(a) * v
    return [r * sin(a), 0.038 + 0.083 * sin(v * 3) + 0.024 * cos(7 * a) * v, r * cos(a)]
  })
  const leaf = grid(4, MOBILE ? 5 : 9, (u, v) => {
    const half = u - 0.5
    return [
      half * sin(pi * v) ** 0.62,
      v,
      0.294 * sin(v * pi) + 0.56 * half * half * sin(pi * v) - 0.24 * v * v,
    ]
  })
  const random = seed(9318)
  const fringe = grid(3, 4, (u, v) => [(u - 0.5) * sin(pi * v) ** 0.58, v, 0.23 * sin(pi * v) - 0.28 * v * v])
  repeat(
    body,
    m,
    anchors,
    (o) => {
      p(o, island, 0x215055, 0, 0, 0, 1, 1, 1, 0, 0, 0, 3)
      p(o, layer, 0x63a739, 0, 0, 0, 1.04, 1, 1.04, 0, 0, 0, 8)
      for (let j = 0; j < 11; j++) {
        const a = j * 2.399
        const pts = []
        const h = 0.23 + random() * 0.46
        for (let n = 0; n <= 6; n++) {
          const k = n / 6,
            theta = a + 0.54 * sin(3 * k) * k
          const r = rim(a) * (0.2 + 0.91 * k) - 0.12 * k * k
          pts.push([
            r * sin(theta),
            0.064 + 0.18 * sin(3.14 * k) - k ** 4 * h,
            r * cos(theta),
            0.078 * (1 - k) + 0.003,
          ])
        }
        p(o, strip(pts, 4), j % 2 ? 0x397c5b : 0x315f53, 0, 0, 0, 1, 1, 1, 0, 0, 0, 3)
        for (let i = 3; i < 6; i++) {
          let [x, y, z] = pts[i]
          p(
            o,
            leaf,
            [0x18785a, 0x259353, 0x97bf42][(i + j) % 3],
            x,
            y,
            z,
            0.17,
            h * (i === 3 ? 1.1 : 0.45),
            0.31,
            0.72 + i * 0.211,
            a + j * 0.34,
            0.41 * cos(j),
            8,
          )
        }
      }
      for (let j = 0; j < 2; j++) {
        const a = j * 2.399
        const curve = [
          [0, 0.11, 0, 0.068],
          [0.13, 0.33, 0.11, 0.047],
          [0.25, 0.5, 0.24, 0.034],
          [0.39, 0.63, 0.42, 0.011],
        ]
        const t = group(o)
        t.rotation.y = a
        t.scale.setScalar(0.65 + random() * 0.71)
        p(t, strip(curve, 5), 0x55873b, 0, 0, 0, 1, 1, 1, 0, 0, 0, 3)
        for (let i = 0; i < 15; i++) {
          const az = i * 2.4,
            h = 0.16 + random() * 0.17
          p(
            t,
            fringe,
            [0xfd7381, 0xffb894, 0xffe1c4][i % 3],
            0.39,
            0.63,
            0.42,
            0.13,
            h,
            h,
            1.34 - i * 0.05,
            az,
            0.13,
            8,
          )
        }
        for (let i = 0; i < 5; i++) {
          const q = curve[Math.min(2, i)]
          p(t, leaf, i % 2 ? 0x268556 : 0x4cad66, ...q.slice(0, 3), 0.16, 0.38, 0.28, 0.81, i * 2.4, 0.15, 8)
        }
      }
    },
    false,
  )
  const spray = grid(MOBILE ? 5 : 11, 18, (u, v) => {
    const q = u - 0.5
    return [
      q * (0.25 - 0.12 * v) + 0.041 * sin(8 * v),
      0.107 - 2.016 * v,
      0.83 + 0.24 * (1 - Math.exp(-17 * v)) - 0.076 * q * q + 0.15 * v * v,
    ]
  })
  const uni = { grain: { value: clouds }, flow: { value: 0 }, lift: { value: 0 } }
  const silk = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: uni,
    vertexShader: `varying vec2 st;varying vec3 pos;void main(){
   st=uv;
   vec4 q=modelMatrix*instanceMatrix*vec4(position,1.);
   pos=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;
  }`,
    fragmentShader: `varying vec2 st;varying vec3 pos;
   uniform sampler2D grain; uniform float flow,lift;
   void main(){
    float q=texture2D(grain,vec2(st.x*.91,.14*st.y-.18*flow)).r;
    float n=texture2D(grain,vec2(st.x*3.8,.68*st.y-.5*flow)).g;
    float w=abs(st.x-.5);
    float mist=.19+.44*smoothstep(.32,.691,n)+.16*q;
    float vis=1.-smoothstep(.22,.5,w+.086*q);
    vis*=smoothstep(.0,.064,st.y)*(1.-smoothstep(.29,.978,st.y+.17*n));
    vis*=1.-smoothstep(28.,79.,distance(cameraPosition,pos));
    vec3 hue=mix(vec3(.207,.847,.829),vec3(.551,.431,1.),lift);
    gl_FragColor=vec4(hue+vec3(.66,.64,.47)*n*n,mist*vis);
    #include <colorspace_fragment>
   }`,
  })
  silk.forceSinglePass = true
  const water = new T.InstancedMesh(spray, silk, anchors.length * 3),
    temp = new T.Object3D()
  anchors.forEach(([x, y, z, r], j) => {
    for (let k = 0; k < 3; k++) {
      temp.position.set(x, y, z)
      temp.scale.set(r * (k === 1 ? 0.65 : 1), r * (0.93 + 0.2 * k), r)
      temp.rotation.y = [-0.54, 0.36, 1.74][k] + (x > 0 ? -0.96 : 0.81)
      temp.updateMatrix()
      water.setMatrixAt(3 * j + k, temp.matrix)
    }
  })
  body.add(water)
  let rise = 0
  motions.push((g) => {
    rise = T.MathUtils.damp(rise, g.lift ? 1 : 0, 3.71, g.sceneryDelta)
    uni.lift.value = rise
    uni.flow.value += g.sceneryDelta * (1 - 2 * rise)
    body.position.y = prefs.reduce ? 0 : 0.31 * sin(0.42 * g.sceneryTime) + rise * 0.97
  })
}
