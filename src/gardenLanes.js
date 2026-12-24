// Three braided approaches through the same playable meadow. The stream is
// walkable. The dry trail and its branches skirt the solid root cages.
import * as T from "three"
import { grid, seed, tau, cos, sin, fuse, piece, group, repeat } from "./workshop.js"
import { spot, width, floor, zAt, path } from "./lands.js"

// Distances are in the same coordinates as the climb and its solid roots.
// Keep at least one body width beside the thorns, even on the inside turns.
const crossing = [
  [-5, 0, -2.1],
  [0, 0.13, -2.46],
  [4, 0.54, -1.74],
  [8, -1.59, 7.23],
  [9, -1.78, 6.86],
  [11, -2.49, 5.37],
  [13, -3.07, 4.15],
  [16, -2.44, -0.51],
  [19, 0.15, -2.11],
  [23.57, 1.28, -2.68],
  [26, 3.64, -3.28],
  [29, 3.89, -4.18],
  [32, 1.12, -3.63],
  [37, 0.14, -1.87],
  [41.46, -0.41, 1.03],
  [45, -4.62, 3.62],
  [48, -4.31, 5.13],
  [51, -2.26, 1.13],
  [55, 0.28, -1.8],
  [59, 2.43, -1.7],
  [64, 0.35, 2.13],
  [70, 0, -3.14],
  [76, 0, -2],
]
export function lanes(d) {
  const w = width(2, d)
  let i = 1
  while (i < crossing.length - 1 && crossing[i][0] < d) i++
  const a = crossing[i - 1],
    b = crossing[i]
  const t = T.MathUtils.smoothstep(d, a[0], b[0])
  return [1, 2].map((k) => T.MathUtils.clamp(a[k] + t * (b[k] - a[k]), 1.05 - w, w - 1.05))
}

export function undergrowth({ root, m, pavement }) {
  flagstones(root, m)
  const road = root.children.find((child) => child.material === pavement)
  const ax = road.geometry.attributes.passage
  const st = new Float32Array(ax.count * 2)
  for (let i = 0; i < ax.count; i++) {
    const [earth, water] = lanes(ax.getY(i))
    st[i * 2] = ax.getX(i) - earth
    st[i * 2 + 1] = ax.getX(i) - water
  }
  road.geometry.setAttribute("banks", new T.BufferAttribute(st, 2))
  pavement.normalScale.set(0.38, 0.38)
  const surface = pavement.onBeforeCompile
  pavement.customProgramCacheKey = () => "braided-garden"
  pavement.onBeforeCompile = (s, ...rest) => {
    surface(s, ...rest)
    s.vertexShader =
      "attribute vec2 banks; varying vec2 lane;\n" +
      s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n lane=banks;")
    s.fragmentShader =
      "varying vec2 lane;\n" +
      s.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
    // Sunlit stepping stones over alluvial sand. A freshwater stream winds
    // along the higher bank then meets the dry bed at each clearing.
    {
    float d=station.y;
    vec2 ground=station*.23;
    float grit=texture2D(detail,ground*3.17).r-.5;
    float age=texture2D(detail,ground*.55+.16*mineral.xy).g-.5;
    float dock=abs(lane.x+.12*grit+.22*mineral.r);
    float path=1.-smoothstep(.81,1.92,dock+age*.5+grit*.42);
    float bank=abs(lane.y+.46*age+.09*grit);
    float brook=bank-(.92+age*.74+.25*cos(.43*d));
    float wetBank=(1.-smoothstep(-.04,.24,brook))*smoothstep(.42,1.05,dock);
    float clear=1.-smoothstep(-.27,.1,brook);
    float dark=dot(outgoingLight,vec3(.21,.67,.12));
    vec3 moss=mix(vec3(.015,.065,.054),vec3(.11,.264,.058),smoothstep(-.15,.22,age));
    outgoingLight=outgoingLight*vec3(.21,.32,.38)+moss*(.56+dark);
    vec2 eddy=vec2(lane.y,d);
    vec3 water=texture2D(detail,eddy*vec2(.28,.41)+vec2(.0,.067*elapsed)).rgb;
    float light=texture2D(detail,ground*.7-.012*elapsed).r;
    float star=pow(1.-abs(fract(water.g*2.+grit*.36+mineral.g*.45)*2.-1.),6.);
    vec3 spring=mix(vec3(.021,.123,.149),vec3(.085,.492,.473),water.r);
    float glint=pow(max(.0,.5+.5*sin(water.g*17.+d*13.+.75*elapsed)),14.);
    spring+=vec3(.33,.31,.173)*star*water.b+vec3(.29,.39,.341)*glint*light;
    spring=mix(vec3(.554,.546,.316),spring,clear);
    spring+=vec3(.13,.29,.28)*pow(1.-clamp(normal.z,.0,1.),3.);
    outgoingLight=mix(outgoingLight,spring,wetBank*.91);
    vec3 trail=mix(vec3(.132,.082,.033),vec3(.475,.341,.164),.53+grit*.55+age*.46);
    outgoingLight=mix(outgoingLight,trail*(.73+dark*.98),path*.89);
    // Warm light breaks through the canopy over the shallows.
    float warm=smoothstep(.484,.633,light+grit*.155);
    outgoingLight*=mix(vec3(.86,.99,1.14),vec3(1.31,1.21,.93),warm);
    outgoingLight+=vec3(.12,.081,.013)*warm*max(path,wetBank);
    }
    #include <opaque_fragment>
   `,
      )
  }
  const shade = m.onBeforeCompile
  m.customProgramCacheKey = () => "inverted-meadow"
  m.onBeforeCompile = (s, ...rest) => {
    shade(s, ...rest)
    s.fragmentShader = s.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
  if(abs(kind-9.)<.1 && hero<.5) {
    vec2 cut=artisan.xz*vec2(8.,12.);
    float moss=texture2D(fabric,.132*cut).g;
    float quartz=sin(cut.x+.54*cut.y+1.79*grain.g+.42*cos(2.4*cut.y));
    float edge=1.-smoothstep(.02,.106+fwidth(quartz)*.4,abs(quartz));
    vec3 lichen=mix(vec3(.034,.066,.027),vec3(.106,.154,.044),moss);
    outgoingLight*=.89+grain.g*.66+grain.r*.4;
    outgoingLight=mix(outgoingLight,lichen,smoothstep(.53,.736,moss)*.83);
    outgoingLight+=vec3(.126,.102,.081)*edge*(.48+.31*moss);
  }
  if(hero<.5 && petal>.5) {
    float v=(marks.y-.58)/.57;
    float u=(kind-8.)*5.-1.;
    float lateral=abs(u);
    float border=min(1.-lateral,1.-v);
    float edge=1.-smoothstep(.002,.066+fwidth(border),border);
    float flower=smoothstep(.06,.26,max(pigment.b,pigment.r)-pigment.g*.82);
    float branch=abs((lateral-.21*sin(2.*v))*13.1+.19*cos(17.*v));
    float thread=abs(fract(branch)-.5);
    float grainLine=(1.-smoothstep(.032,.063+fwidth(branch),thread))*(1.-smoothstep(.26,.88,fwidth(branch)));
    float silk=smoothstep(.24,.93,v)*(.35+.61*lateral);
    vec3 stain=mix(vec3(.68,.53,.71),vec3(1.02,.94,.83),v);
    outgoingLight*=mix(vec3(.46,.66,.71),stain,flower);
    outgoingLight+=mix(vec3(.052,.107,.016),vec3(.291,.136,.061),flower)*edge;
    outgoingLight+=flower*(vec3(.18,.102,.078)*silk+.194*pigment*grainLine);
    outgoingLight+=vec3(.016,.061,.036)*(1.-flower)*grainLine;
  }
  #include <opaque_fragment>
  `,
    )
  }
}
// Each stepping stone is pressed into the actual sloping terrain. The thin
// bevel, dark lip and worn top pick up daylight separately, even at grazing angles.
function flagstones(root, m) {
  const o = group(root),
    rand = seed(774)
  const tufts = []
  for (let i = 0; i < 66; i++) {
    const d = -3 + 1.14 * i
    const [track, stream] = lanes(d)
    const x = path(2, d) + track + 0.184 * cos(13.47 * i)
    const w = 0.51 + rand() * 0.24,
      h = 0.38 + 0.16 * rand()
    const a = rand() * tau
    const rock = (u, v) => {
      const t = u * tau
      const r = 1 + 0.064 * sin(4 * t + a) + 0.091 * sin(3 * t - a)
      const top = v < 1
      const scale = r * (top ? v * 0.93 : 0.994)
      const X = x + w * scale * cos(t)
      const D = d + h * scale * sin(t) + 0.16 * scale * cos(t) * cos(a)
      return [X, floor(2, D, X) + (top ? 0.077 - 0.014 * scale - 0.024 * scale ** 5 : -0.034), zAt(D)]
    }
    const sides = MOBILE ? 12 : 18
    const stone = grid(sides, 6, (u, t) => rock(u, t))
    piece(o, stone, [0xb5a787, 0x9d9e85, 0xc2a589, 0x8d8776][i % 4], 0, 0, 0, 1, 1, 1, 0, 0, 0, 9)
    for (let j = 0; j < 2; j++) {
      const q = stream + (j ? -1 : 1) * (0.79 + 0.32 * rand())
      if (Math.abs(q - track) < 1.31 || Math.abs(q) > width(2, d) - 0.2) continue
      const size = 0.32 + rand() * 0.71
      tufts.push([...spot(2, d, q, -0.037).toArray(), size, size, size, 0, rand() * tau])
    }
  }
  fuse(o, m, false)
  const gravel = new T.SphereGeometry(0.5, 6, 4)
  const reed = grid(2, 5, (u, v) => [
    (u - 0.5) * sin(v * Math.PI) ** 0.55,
    v,
    0.41 * v ** 2 + 0.094 * sin(v * Math.PI),
  ])
  repeat(
    root,
    m,
    tufts,
    (o) => {
      for (let j = 0; j < 8; j++)
        piece(
          o,
          reed,
          j % 3 ? 0x478f51 : 0xb1d65e,
          0,
          0,
          0,
          0.047,
          0.22 + 0.17 * rand(),
          0.38,
          j * 0.107,
          j * 2.399,
          0.23,
          8,
        )
      for (let j = 0; j < 4; j++) {
        const w = 0.105 + 0.12 * rand()
        piece(
          o,
          gravel,
          [0x425c57, 0x8b8270, 0x434553, 0x56605c][j],
          0.184 * sin(2 * j),
          0,
          0.19 * cos(3 * j),
          w,
          w * (0.71 + rand() * 0.57),
          w * 1.24,
          0,
          j,
          0,
        )
      }
    },
    false,
  )
}
