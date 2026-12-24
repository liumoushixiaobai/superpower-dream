import { eave, carvedGate, summits, snowSanctuary } from "./snowSanctuary.js"
import { rotor, carillon } from "./carillon.js"
import { prefs } from "./ui.js"
import * as T from "three"
import {
  pi,
  tau,
  sin,
  cos,
  piece as p,
  profile,
  rod,
  group,
  strip,
  fuse,
  sides,
  repeat,
  grid,
  V,
} from "./workshop.js"
import { spot, path, width, floor, zAt } from "./lands.js"
const gold = 0xd09242,
  copper = 0xb0602d,
  ivory = 0xffe1af,
  iron = 0x182238,
  cold = 0x37dfff,
  red = 0xd6261a
const flute = profile(
  [
    [0, -0.5],
    [0.55, -0.5],
    [0.55, -0.46],
    [0.42, -0.44],
    [0.42, 0.29],
    [0.47, 0.3],
    [0.48, 0.33],
    [0.42, 0.34],
    [0.5, 0.47],
    [0.56, 0.48],
    [0.56, 0.5],
    [0.36, 0.5],
    [0.34, 0.4],
    [0, 0.36],
  ],
  14,
)
function organ(o) {
  for (let i = -3; i <= 3; i++) {
    const h = 13 + 6 * cos(i * 0.85),
      x = i * 1.14
    p(o, flute, i % 2 ? copper : iron, x, h / 2, 0, 1.18, h, 1.3, 0, 0, 0, 1)
    p(o, "pole", 0x101322, x, h * 0.97, 0, 0.84, 0.78, 0.84)
    for (let r of [0.15, 0.65, 0.91]) p(o, "pole", gold, x, h * r, 0, 1.21, 0.31, 1.31, 0, 0, 0, 1)
    p(o, "soft", cold, x, h * 0.55, 0.48, 0.21, 2, 0.21, 0, 0, 0, 2)
    if (i % 2 === 0) p(o, "spire", gold, x, h + 1.39, 0, 0.67, 3, 0.67, 0, 0, 0, 1)
  }
  for (let i of [1.1, 5.5]) p(o, "cube", iron, 0, i, 0, 9, 0.92, 2.44)
}
// A bank of sharply tapering iron-and-glass workshops, with arched
// leaded openings and inward-curving slate roofs of unequal height.
function glasshouse(o){
  const slate=0x173347, soot=0x192138, amber=0xbb7741
  const roof=(y,z,r,h)=>{
    const shape=grid(18,11,(u,v)=>{
      const a=u*tau
      const k=r*(.037+.63*(1-v)**2+.33*(1-v))
      return [k*cos(a),h*v,k*sin(a)]
    })
    p(o,shape,slate,0,y,z,1,1,1,0,0,0,5)
    p(o,"pole",soot,0,y,z,2*r,.39,2*r)
    p(o,"pole",copper,0,y+.29,z,2*r-.07,.11,2*r-.07,0,0,0,1)
    p(o,"spire",gold,0,y+h,z,.34,2.36,.34,0,0,0,1)
  }
  const ashlar=profile([[4.47,-8],[4.47,1],[4.04,1.39],[4.21,1.63],[3.86,1.77],[3.86,10.77],[4.1,11.21],[4.48,11.35],[4.38,11.81],[3.47,12.21],[3.47,16.58],[4,17]],12)
  p(o,ashlar,0x323d52,0,0,0)
  const rib=profile([[.42,0],[.26,.59],[.21,7.8],[.36,8.17],[.12,10.1]],6)
  const glass=grid(8,2,(u,v)=>{
    const x=u*2-1
    return [.69*x,v*(5.17+1.21*(1-Math.abs(x)))-.24*x*x,.142]
  })
  for(let j=0;j<12;j++){
    const a=j*pi/6+pi/12
    const bay=group(o,3.81*sin(a),3.74,3.81*cos(a))
    bay.rotation.y=a
    p(bay,glass,soot,0,0,0,1.23,1.03,.92)
    p(bay,glass,j%4===0?0x387285:amber,0,.08,.114,.83,.939,1,0,0,0,j%3===0?4:2)
    p(bay,"cube",soot,0,2.81,.281,.087,6.02,.124)
    p(bay,"cube",soot,0,3.86,.277,1.54,.122,.19)
    for(let j=0;j<8;j++)p(bay,"cube",soot,0,.41+j*.591,.289,1.36,.035,.095)
    for(let t of sides)p(bay,"cube",soot,.31*t,2.41,.289,.041,5.62,.088)
    p(bay,rib,slate,.94,-1.53,-.037)
    p(bay,"spire",copper,.94,7.6,.08,.49,2.91,.49,0,0,0,1)
    p(bay,glass,0x937468,0,8.87,-.48,.63,.52,1,0,0,0,j%4===1?2:1)
  }
  roof(16.94,0,4.53,8.11)
  for(const r of [1.76,3.15,10.87,11.71,16.33]){
    const w=r<12?4.13:3.59
    p(o,'pole',copper,0,r,0,2*w,.124,2*w,0,0,0,5)
  }
}
function works(root,m,rng){
  const close=[
    [-34,-2,-13,1.48,1.23,1.48],
    [-29,-4,-30,1.31,1.21,1.31],
    [37,-2,-24,1.18,1.31,1.18],
    [28,-2,-44,1.33,1.09,1.33],
    [-32,-5,-62,2.43,1.33,2.43],
    [-21,-3,-77,1.31,1.24,1.31],
    [23,-5,-82,1.73,1.32,1.73],
    [18,-1,16,1.12,1.34,1.12],
    [-13,-2,23,.92,1.09,.92],
    [-33,-3,12,1.59,.99,1.59],
  ]
  repeat(root,m,close,glasshouse,false)
  const far=[]
  for(const s of sides)for(let j=0;j<17;j++){
    const w=4.78+7.14*rng()
    far.push([s*(31+29*rng()),-6,36-j*8.4,w,12+47*rng()**2,w,0,6*rng()])
  }
  for(const s of sides)for(let j=-5;j<=5;j++){
    if(s<0 && Math.abs(j)<=2)continue
    const w=5.7+7.91*rng()
    far.push([j*9,-6,s<0?-117+7*rng():38+14*rng(),w,9+28*rng()**3,w,0,rng()])
  }
  repeat(root,m,far,o=>{
    p(o,'cube',0x192336,0,.36,0,1,1,.85)
    p(o,'spire',0x121f39,0,.91,0,1.11,.46,1.14)
    p(o,'pole',iron,0,1.07,0,.014,.29,.017)
    for(let j=0;j<5;j++){
      const h=.18+j*.147
      for(const s of sides){
        for(let k=-1;k<2;k++){
          if((j*k+s)%4===0)continue
          p(o,'cube',0xb16d44,.286*k,h,s*.434,.065,.043,.02,0,0,0,2)
          p(o,'cube',0xa17047,s*.502,h,.241*k,.02,.041,.06,0,0,0,2)
        }
      }
    }
  },false)
  // A warm terminal clock floating in the far rain between two houses.
  const b=group(root,-19.6,12.61,-34.41)
  b.rotation.y=.42
  const hall=profile([[5.78,-23],[5.38,-8],[5.49,-6],[5.16,5.7],[6.22,6.72],[5.56,7.1],[4.91,7.68],[4.12,7.96],[3.78,10.74],[4.01,11.62],[2.14,13.92],[1.28,16.66],[.29,20.16],[0,24.6]],8)
  p(b,hall,0x223a53,0,0,-5.13)
  for(let k=0;k<8;k++){
    const a=tau*k/8
    p(b,"pole",copper,5.34*sin(a),-2,5.34*cos(a)-5.13,.26,16,.26,0,0,0,1)
    p(b,"pole",0x996e44,3.49*sin(a),9.23,3.49*cos(a)-5.13,.8,2.7,.89,0,0,0,2)
    p(b,'spire',iron,4.7*sin(a),7.96,4.7*cos(a)-5.13,.93,6.67,.93,0,0,0,5)
  }
  const iris=grid(72,6,(u,v)=>[v*5.2*cos(tau*u),v*5.2*sin(tau*u),-.1])
  p(b,iris,0xbd854c,0,0,0,1,1,1,0,0,0,2)
  for(const r of [1.7,3.57,4.71,5.01,5.23,5.54])p(b,'wire',r<4.98?iron:gold,0,0,.031,r,r,4.41,0,0,0,1)
  for(let j=0;j<60;j++){
    const a=tau*j/60
    p(b,'cube',iron,4.21*sin(a),4.21*cos(a),.01,j%5?.074:.22,j%5?.38:1.14,.17,0,0,-a)
    if(j%5===0){
      p(b,'cube',iron,2.64*sin(a),2.64*cos(a),-.011,.083,1.93,.13,0,0,-a)
      p(b,'gem',iron,3.57*sin(a),3.57*cos(a),.091,.36,.65,.28,0,0,-a)
    }
  }
  for(const a of [1.224,-.45]){
    const hand=group(b)
    hand.rotation.z=a
    p(hand,'cube',iron,0,1.36,.27,.25,4.38,.2)
    p(hand,'gem',iron,0,3.44,.27,.59,1.25,.33)
  }
  p(b,'disk',copper,0,0,.16,1.2,.52,1.2,pi/2,0,0,1)
  for(const child of b.children)if(child.position.z>-1)child.position.z+=.69
  fuse(b,m,false)
}

export function dynamo({ root, m, motions, rng, clouds }) {
  carillon({root,m,motions,rng,clouds})
  works(root,m,rng)
  const o=group(root)
  for(let s of sides) {
    for (let d of [-2, 45, 74]) {
      const x = path(1, d),
        w = width(1, d) + 1.5,
        z = zAt(d),
        X = x + w * s
      p(o, flute, copper, X, 7, z, 1.91, 25, 1.91, 0, 0, 0, 1)
      for (let j = 0; j < 3; j++) {
        const y = 5 + j * 3.1
        p(o, "pole", iron, X, y, z, 3, 0.8, 3)
        p(o, "pole", cold, X, y + 0.4, z, 2.96, 0.09, 2.96, 0, 0, 0, 2)
      }
      rod(o, iron, [X, 6, z], [x, 18, z], 0.22, 1)
      rod(o, copper, [X, 8, z + 0.45], [x, 18.5, z + 0.45], 0.13, 1)
    }
  }
  repeat(root,m,[
    [27,-6,-4,1.34,1.71,1.34,0,-1.04],
    [-26,-4,-43,1.38,1.35,1.38,0,1.28],
    [24,-2,-56,1.67,1.42,1.67,0,-1.28],
    [9,-3,28,.95,.87,.95,0,pi]
  ],organ)
  fuse(o, m)
  for (let [x, y, z, r] of [
    [19.11, 12.91, -26.75, 8.21],
    [-23.45, 12.9, -57, 10.57],
    [3, 18.79, -92, 16.51],
  ]) {
    // A pair of splayed pylons rises from the reservoir to the hub.
    const bearings=group(root)
    for(const s of sides)rod(bearings,iron,[x+s*r*.6,-5,z-1.87],[x,y,z-1.87],.078*r,1)
    p(bearings,"pole",copper,x,y,z-1.2,.24*r,2.8,.24*r,pi/2,0,0,1)
    fuse(bearings,m,false)
    const wheel = group(root, x, y, z)
    wheel.scale.setScalar(r)
    for (let radius of [0.29, 0.96, 1])
      p(
        wheel,
        "wire",
        radius === 1 ? cold : gold,
        0,
        0,
        0,
        radius,
        radius,
        1.33,
        0,
        0,
        0,
        radius === 1 ? 2 : 1,
      )
    rotor(wheel, r)
    p(wheel, "disk", iron, 0, 0, 0, 0.49, 0.35, 0.49, pi / 2)
    p(wheel, "disk", cold, 0, 0, 0.193, 0.316, 0.1, 0.316, pi / 2, 0, 0, 2)
    for (let j = 0; j < 27; j++) {
      const a = (tau * j) / 27
      p(wheel, "gem", gold, 0.89 * cos(a), 0.89 * sin(a), 0.139, 0.054, 0.127, 0.05, 0, 0, a - pi / 2, 5)
      p(wheel, "cube", copper, 0.265 * cos(a), 0.265 * sin(a), 0.17, 0.044, 0.113, 0.12, 0, 0, a - pi / 2, 5)
    }
    p(wheel, "disk", iron, 0, 0, 0.237, 0.24, 0.093, 0.24, pi / 2, 0, 0, 5)
    p(wheel, "bead", cold, 0, 0, 0.277, 0.142, 0.142, 0.099, 0, 0, 0, 2)
    fuse(wheel, m)
    let previous = 0
    motions.push((g) => {
      // A resize or a restored GL context can redraw the same simulation step.
      if (g.sceneryTime < previous) wheel.rotation.z = 0
      if (g.sceneryTime !== previous)
        wheel.rotation.z += g.sceneryDelta * (g.boss?.phase === 2 ? -0.31 : 0.33)
      previous = g.sceneryTime
      wheel.rotation.y = (g.signature ? 0.84 : 0) * Math.min(1, (4 - g.surge) * 0.7)
    })
  }
  // The rain follows the player in world coordinates. Only the two uniforms
  // change per frame. Every streak wraps independently, including in slow time.
  const pos = [],
    speed = []
  for (let i = 0; i < (MOBILE ? 540 : 1260); i++) {
    const x = rng() * 36 - 18,
      y = rng() * 17,
      z = rng() * 40 - 20,
      v = 15 + rng() * 9
    pos.push(x, y, z, x, y, z)
    speed.push(0, v, 0.018 + rng() * 0.011, v)
  }
  const drops = new T.BufferGeometry()
  drops.setAttribute("position", new T.Float32BufferAttribute(pos, 3))
  drops.setAttribute("flight", new T.Float32BufferAttribute(speed, 2))
  const storm = { clock: { value: 0 } }
  const streaks = new T.LineSegments(
    drops,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: storm,
      vertexShader: `
    attribute vec2 flight; uniform float clock; varying float alpha;
    void main(){
      vec3 cell=vec3(36.,17.,40.);
      vec3 p=position+vec3(flight.y*.12,-flight.y,.39)*clock;
      p=mod(p-cameraPosition+cell*.5,cell)-cell*.5;
      alpha=.38*smoothstep(1.2,3.2,length(p))*(1.-smoothstep(13.,20.,length(p)))*(.43+flight.x*21.);
      gl_Position=projectionMatrix*viewMatrix*vec4(p+cameraPosition+vec3(.14,-1.,.017)*flight.x*flight.y,1.);
    }`,
      fragmentShader: `varying float alpha;void main(){gl_FragColor=vec4(.57,.81,1.,alpha);}`,
    }),
  )
  streaks.frustumCulled = false
  root.add(streaks)
  motions.push((g) => {
    storm.clock.value = g.sceneryTime
    streaks.visible = !prefs.reduce
  })
}

export { garden } from "./botanical.js"
const ink = 0x212131,
  vermilion = 0xad1c0d,
  snow = 0xfff1ee
function pagoda(o) {
  p(o, "cube", vermilion, 0, 0, 0, 5, 33, 4.45, 0, 0, 0, 3)
  for (let j = 0; j < 5; j++) {
    const y = 3 + j * 3.4
    eave(o, 7.4 - j * 0.65, y, 0)
    for (let s of sides)
      for (let i = -2; i <= 2; i++) p(o, "cube", 0xff9040, i, y - 1.31, 2.23 * s, 0.6, 1.33, 0.1, 0, 0, 0, 2)
  }
  p(o, "spire", gold, 0, 20, 0, 0.86, 7, 0.86, 0, 0, 0, 1)
}
export function winter({ root, m, motions, rng }) {
  const mountains = [],
    temples = [],
    gates = []
  for (let s of sides) {
    for (let j = 0; j < 30; j++)
      mountains.push([
        s * (32 + rng() * 50),
        -12,
        34 - j * 4.8,
        12 + rng() * 18,
        12 + 32 * rng(),
        17,
        0,
        rng(),
        s * rng() * 0.28,
      ])
    for (let j = 0; j < 8; j++)
      temples.push([s * (21 + 10 * rng()), -6, 8 - j * 12, 1, 1 + rng() * 0.69, 1, 0, rng()])
  }
  for (const d of [-3, 6, 28, 44, 53, 72])
    gates.push([...spot(3, d, 0, -0.45).toArray(), width(3, d) / 5.3, 1.21, 1])
  temples.push([4, 0, -85, 1.8, 2, 1.6])
  repeat(root, m, temples, pagoda, false)
  snowSanctuary({ root, m, motions })
  repeat(root, m, gates, carvedGate)
  repeat(root, m, mountains, summits, false)
  const flakes = repeat(
    root,
    m,
    Array.from({ length: 460 }, () => [rng() * 42 - 22, rng() * 19, 14 - rng() * 94, 0.052 + rng() * 0.13]),
    (o) => p(o, "gem", snow, 0, 0, 0),
    false,
  )
  motions.push((g) => {
    flakes.position.x = sin(g.sceneryTime * 0.5) * 3
    flakes.position.y = 2 - 6 * sin(g.sceneryTime * 0.4)
    flakes.rotation.z = g.fire ? 0.14 : 0
    flakes.scale.y = g.boss?.phase === 2 ? 1.35 : 1
  })
}
