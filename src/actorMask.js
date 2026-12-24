// The horizon is locked to the mask. Behind the glass, clouds and their
// reflection slide with the view vector. Keep a one-pixel core at range.
import * as T from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { group, carve, grid, coil, cast, oval, pi, sin, cos, sides, clamp } from "./actorSculpt.js"
import { seed, V } from "./workshop.js"
function glass(root) {
  const mat = new T.ShaderMaterial({
    uniforms: { beat: { value: 0 }, wind: { value: 0 }, probe: { value: null }, live: { value: 0 } },
    side: T.DoubleSide,
    vertexShader: `
      varying vec2 xy;
      varying vec3 n,eye;
      void main(){
        xy=position.xy*vec2(9.26,7.18);
        vec4 p=modelViewMatrix*vec4(position,1.);
        n=normalMatrix*normal;
        eye=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec2 xy;
      varying vec3 n,eye;
      uniform float beat,wind,live;
      uniform samplerCube probe;
      float rand(vec2 pt){
        vec3 r=fract(pt.xyx*vec3(.1031,.11369,.13787));
        r+=dot(r,r.yzx+19.19);
        return fract((r.x+r.y)*r.z);
      }
      float noise(vec2 coord){
        vec2 k=floor(coord),f=fract(coord);
        f=f*f*(3.-2.*f);
        return mix(mix(rand(k),rand(k+vec2(1.,0.)),f.x),
                 mix(rand(k+vec2(0.,1.)),rand(k+1.),f.x),f.y);
      }
      float sky(vec2 p){
        float s=0.;
        float k=.55;
        for(int i=0;i<5;i++){
          s+=k*noise(p);
          p=mat2(1.662,-1.291,1.291,1.662)*p+3.56;
          k*=.51;
        }
        return s;
      }
      void main(){
        vec3 dir=normalize(eye);
        vec3 norm=normalize(n);
        vec3 refl=reflect(-dir,norm);
        float rim=pow(max(0.,1.-abs(dot(dir,norm))),2.);
        float x=xy.x;
        float h=xy.y+.041-.047*x*x;
        float d=abs(h);
        vec2 field=vec2(x+.39*refl.x+wind*.038,d+.14*abs(refl.y));
        vec2 p=field*vec2(2.,3.)+vec2(2.5,3.91);
        float f=sky(p);
        float cloud=smoothstep(.455,.603,f+.107*field.y-.074*cos(field.x*4.5))*smoothstep(.116,.62,d);

        vec3 zenith=mix(vec3(.025,.043,.105),vec3(.145,.237,.43),smoothstep(.16,1.,d));
        vec3 bank=mix(vec3(.797,.682,.618),vec3(.204,.248,.388),smoothstep(.473,.687,f));
        vec3 c=mix(zenith,bank,cloud);
        vec3 ray=refl*mat3(viewMatrix);
        vec3 world=textureCube(probe,ray).rgb;
        // The red slit is fixed to the shell. The sky, water, terrain
        // and moving parts of the chapter slide behind it in world space.
        c=mix(c,world*vec3(.84,.95,1.09)+vec3(.009,.016,.041),live*(.87+.11*rim));
        c+=vec3(.052,.101,.206)*pow(abs(refl.x),5.);
        c*=1.-.34*smoothstep(.27,.84,xy.y);
        c+=vec3(.48,.52,.61)*rim;
        float line=max(.008,min(.118,fwidth(h)*.56));
        float filament=1.-smoothstep(.007,.015+line,d);
        float center=exp(-14.*abs(x));
        float energy=.79+.21*beat;
        c+=vec3(1.,.066,.016)*(energy*exp(-d*12.)+filament*1.17+center*.54*exp(-3.*d));
        c+=vec3(1.,.61,.34)*filament*(.27+1.58*center);
        c+=vec3(1.,.72,.4)*exp(-abs(x)*63.-d*10.)*(.7+beat);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  })
  // Front and return at the edge are cut from the same jaw profile.
  const glassPoint = (a, y, off = 0) => {
    const v = clamp((y + 0.151) / 0.293)
    const width =
      0.108 * (0.022 + 0.978 * (1 - (1 - v) ** 2.91) ** 0.865) * (1 - 0.1 * clamp((v - 0.78) / 0.22) ** 2)
    const u = width * sin(a)
    const z =
      0.136 -
      0.019 * (y / 0.16) ** 2 -
      0.011 * clamp(-y * 7) ** 3 -
      (0.023 + 0.082 * Math.pow(v, 0.46)) * (1 - cos(a))
    return [u + sin(a) * off, y, z + off * cos(a)]
  }
  const g = grid(MOBILE ? 26 : 48, MOBILE ? 16 : 36, (u, t) =>
    glassPoint((u - 0.5) * 2.94, -0.151 + 0.293 * t),
  )
  const mesh = new T.Mesh(g, mat)
  root.add(mesh)
  const bezel = group(root)
  for (const s of sides) {
    coil(
      bezel,
      0x9da6b3,
      Array.from({ length: 28 }, (_, i) => [...glassPoint(s * 1.469, -0.151 + (0.293 * i) / 27), 0.0021]),
      1,
      6,
    )
    coil(
      bezel,
      0x12151e,
      Array.from({ length: 22 }, (_, i) => [
        ...glassPoint(s * 1.464, -0.147 + (0.285 * i) / 21, -0.0053),
        0.0059,
      ]),
      1,
      6,
    )
  }
  cast(bezel, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.42 }))
  return {
    mesh,
    change(time, tell) {
      mat.uniforms.wind.value = time
      mat.uniforms.beat.value = tell
    },
  }
}
// Asymmetric waves with one split over the right brow. The outer locks
// carry strand highlights and finer flyaways, with an undercut at the nape.
function hair(parent) {
  const rng = seed(44903),
    layers = []
  function wave(path, radius, front = 0) {
    const curve = new T.CatmullRomCurve3(
      path.map((p) => V(...p)),
      false,
      "catmullrom",
      0.47,
    )
    const narrow = radius < 0.005
    const n = narrow ? (MOBILE ? 9 : 19) : MOBILE ? 14 : 29,
      sides = narrow ? 3 : MOBILE ? 6 : 10
    const color = rng()
    const normal = V(0, front, 1)
    const rows = []
    for (let j = 0; j <= n; j++) {
      const t = j / n,
        p = curve.getPoint(t)
      const tangent = curve.getTangent(t)
      const w = V().crossVectors(normal, tangent).normalize()
      normal.crossVectors(tangent, w).normalize()
      const width = radius * (0.018 + Math.pow(sin(t * pi), 0.68) * (1.29 - 0.73 * t))
      rows.push({
        p,
        w: w.multiplyScalar(width),
        n: normal.clone().multiplyScalar(width * (narrow ? 0.68 : 0.58)),
      })
    }
    layers.push(
      grid(sides, n, (u, t, i, j) => {
        const row = rows[j],
          a = u * 2 * pi
        return [
          ...row.p.clone().addScaledVector(row.w, sin(a)).addScaledVector(row.n, cos(a)).toArray(),
          u + Math.floor(64 * color),
          t,
        ]
      }),
    )
  }
  // Shape a dense cap from overlapping arcs. Fade the shorter layers into
  // the sideburns, leaving a clear line from the temple to the ear.
  for (let k = 0; k < 2; k++) {
    const n = k ? 16 : 13
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1),
        a = 1.14 + u * 4.02 + k * 0.05
      const h = cos(a),
        l = (1 - h) * 0.5
      const dir = (f, r = 0) => [sin(a + f) * r, cos(a + f) * r]
      const side = sin(a) > 0 ? 1 : -1
      const lock = (f, y, r) => {
        const [x, z] = dir(f * side, r)
        return [x, y, z - 0.019]
      }
      const j = rng() * 0.024
      wave(
        [
          [0.015, 0.133, -0.011],
          lock(-0.26, 0.16 + j - k * 0.051, 0.066),
          lock(-0.1, 0.121 + j - k * 0.075, 0.111),
          lock(0.16, 0.057 + j - k * 0.098 * l, 0.139 - k * 0.026),
          lock(0.23, 0.025 - 0.051 * l - k * 0.068 * l + j, 0.131 - k * 0.027),
          lock(0.11, 0.021 - 0.113 * l - k * 0.066 * l + j, 0.142 - 0.063 * l - k * 0.031 + 0.017 * rng()),
        ],
        k ? 0.027 : 0.036,
        0.43,
      )
    }
  }
  const fore = [
    [
      [0.017, 0.119, 0.074],
      [-0.013, 0.171, 0.114],
      [-0.075, 0.163, 0.128],
      [-0.102, 0.114, 0.103],
      [-0.118, 0.068, 0.054],
      [-0.151, 0.051, 0.033],
    ],
    [
      [0.019, 0.126, 0.063],
      [-0.022, 0.19, 0.054],
      [-0.089, 0.185, 0.043],
      [-0.121, 0.136, 0.019],
      [-0.129, 0.116, -0.036],
      [-0.157, 0.112, -0.058],
    ],
    [
      [0.018, 0.12, 0.088],
      [-0.006, 0.161, 0.128],
      [-0.045, 0.147, 0.155],
      [-0.057, 0.09, 0.163],
      [-0.081, 0.032, 0.146],
      [-0.111, -0.001, 0.08],
    ],
    [
      [0.014, 0.124, 0.095],
      [-0.003, 0.144, 0.137],
      [-0.027, 0.119, 0.156],
      [-0.03, 0.053, 0.161],
      [-0.049, 0.004, 0.153],
      [-0.076, -0.023, 0.128],
    ],
    [
      [0.017, 0.121, 0.102],
      [-0.004, 0.125, 0.143],
      [-0.006, 0.082, 0.155],
      [-0.011, 0.033, 0.156],
      [-0.032, 0.002, 0.155],
    ],
    [
      [-0.028, 0.119, 0.101],
      [-0.076, 0.132, 0.116],
      [-0.106, 0.073, 0.094],
      [-0.105, 0.02, 0.081],
      [-0.088, -0.04, 0.074],
    ],
    [
      [-0.04, 0.118, 0.061],
      [-0.094, 0.115, 0.083],
      [-0.126, 0.066, 0.045],
      [-0.127, 0.019, 0.014],
      [-0.142, -0.006, 0.005],
    ],
    [
      [0.012, 0.125, 0.039],
      [0.037, 0.181, 0.059],
      [0.091, 0.161, 0.063],
      [0.115, 0.119, 0.04],
      [0.145, 0.114, 0.014],
    ],
    [
      [0.013, 0.112, 0.081],
      [0.039, 0.15, 0.128],
      [0.078, 0.132, 0.132],
      [0.101, 0.087, 0.099],
      [0.129, 0.067, 0.061],
      [0.147, 0.077, 0.033],
    ],
    [
      [0.013, 0.117, 0.087],
      [0.04, 0.137, 0.126],
      [0.061, 0.099, 0.138],
      [0.083, 0.063, 0.118],
      [0.117, 0.045, 0.084],
      [0.132, 0.05, 0.056],
    ],
    [
      [0.023, 0.112, 0.092],
      [0.059, 0.114, 0.118],
      [0.083, 0.074, 0.096],
      [0.093, 0.026, 0.086],
      [0.092, -0.023, 0.066],
    ],
    [
      [0.047, 0.097, 0.067],
      [0.084, 0.094, 0.092],
      [0.117, 0.053, 0.051],
      [0.113, 0.009, 0.033],
      [0.098, -0.023, 0.048],
    ],
    [
      [-0.035, 0.132, 0.042],
      [0.005, 0.159, 0.023],
      [0.051, 0.193, -0.01],
      [0.099, 0.175, -0.043],
      [0.133, 0.129, -0.067],
    ],
    [
      [-0.021, 0.131, 0.06],
      [-0.032, 0.179, 0.065],
      [-0.077, 0.202, 0.019],
      [-0.123, 0.169, -0.021],
      [-0.136, 0.151, -0.069],
    ],
  ]
  for (const [k, path] of fore.entries()) {
    const r = [
      0.032, 0.036, 0.026, 0.02, 0.009, 0.023, 0.021, 0.038, 0.031, 0.024, 0.017, 0.014, 0.026, 0.022,
    ][k]
    wave(path, r, 0.45)
    for (let j = 0; j < (MOBILE ? 2 : 6); j++) {
      const s = j % 2 ? 1 : -1,
        a = rng()
      wave(
        path.map(([x, y, z], i) => [
          x + s * (0.72 + 0.42 * a) * r + 0.005 * sin(i + k + j),
          y + 0.012 * cos(j * 5 + i) + 0.003,
          z + r * 0.31 + 0.008 * sin(i),
        ]),
        j === 1 ? r * 0.31 : 0.0012 + rng() * 0.0016,
        0.32,
      )
    }
  }
  const mat = new T.MeshStandardMaterial({ color: 0x11111b, side: T.DoubleSide, roughness: 0.52 })
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      "varying vec2 filament;\n" +
      s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nfilament=uv;")
    s.fragmentShader =
      "varying vec2 filament;\n" +
      s.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `
    vec3 sight=normalize(vViewPosition);
    float gloss=1.-abs(dot(sight,normal));
    float ripple=filament.x*122.+sin(filament.y*4.)*1.8;
    float thread=sin(ripple)*.42+sin(ripple*2.17)*.28;
    float arc=filament.y-.3+.08*sin(filament.x*6.283);
    float shine=exp(-arc*arc*61.);
    float light=max(0.,dot(normal,vec3(-.42,.73,.5)));
    float strands=1.+thread*(1.-smoothstep(.4,3.,fwidth(ripple)));
    totalEmissiveRadiance=vec3(.083,.093,.124)*strands*(.09+.65*shine*light+.57*gloss*gloss);
  `,
      )
  }
  const hair = new T.Mesh(mergeGeometries(layers), mat)
  hair.castShadow = true
  parent.add(hair)
}
export function head(parent, m) {
  const skull = group(parent),
    base = group(skull),
    locks = group(skull)
  skull.scale.setScalar(0.847)
  carve(
    base,
    0x271e24,
    [
      [-0.138, 0.02, 0.028, 0.051],
      [-0.094, 0.074, 0.072, 0.019],
      [-0.046, 0.098, 0.084, 0.004],
      [0.02, 0.106, 0.098, -0.01],
      [0.091, 0.104, 0.099, -0.018],
      [0.134, 0.07, 0.066, -0.022],
      [0.158, 0.01, 0.013, -0.006],
    ],
    0,
    0,
    30,
  )
  carve(
    base,
    0x0c0a12,
    [
      [-0.116, 0.035, 0.044, -0.055],
      [-0.062, 0.091, 0.078, -0.044],
      [0.011, 0.112, 0.096, -0.035],
      [0.088, 0.121, 0.118, -0.012],
      [0.129, 0.104, 0.099, -0.008],
      [0.164, 0.062, 0.062, -0.011],
      [0.181, 0.004, 0.006, -0.007],
    ],
    7,
    0,
    30,
  )
  for (const s of sides) {
    oval(base, 0xbb826b, s * 0.106, -0.026, 0.002, 0.033, 0.068, 0.047, -s * 0.21, 0)
    oval(base, 0x763e34, s * 0.113, -0.024, 0.015, 0.019, 0.044, 0.024, -s * 0.18, 0)
  }
  cast(base, m)
  const { mesh, change } = glass(skull)
  hair(locks)
  return { skull, locks, change, mask: mesh }
}
