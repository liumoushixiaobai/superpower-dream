import * as T from "three"
import { seed } from "./workshop.js"

// A periodic height field plus pigment. Mipmapped once per chapter. Alpha carries
// elevation between the relief and normal passes. Pattern dimensions are in metres.
const vertexShader = `varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`
const fragmentShader = `
varying vec2 v;
uniform int kind;
uniform float texel;
uniform sampler2D grain,previous;
// Each octave spans n lattice cells, not all 128 cells of the seed.
 // Interpolate across its own last texel back to the first one at both edges.
float field(vec2 u,float n){
 vec2 q=fract(u-.5/n)*n;
 if(max(q.x,q.y)<n-1.)return texture2D(grain,(q+.5)/128.).r-.5;
 vec2 lo=floor(q),hi=mod(lo+1.,n),w=fract(q);
 vec4 uv=(vec4(lo,hi)+.5)/128.;
 return mix(mix(texture2D(grain,uv.xy).r,texture2D(grain,uv.zy).r,w.x),
            mix(texture2D(grain,uv.xw).r,texture2D(grain,uv.zw).r,w.x),w.y)-.5;
}
float fBm(vec2 p){
 return field(p,5.)*.48+field(p,11.)*.32+field(p,27.)*.23+field(p,47.)*.18+field(p,97.)*.12;
}
float line(float d,float width){return 1.-smoothstep(width,width+.004,abs(d));}
float bolt(vec2 p,float r){return line(length(p),r);}
float angle(vec2 p){return atan(p.y,p.x+.000001);}
float elevation(vec2 d){return texture2D(previous,v+d*texel).a;}
void main(){
 vec2 uv=v;
 if(kind==-2){
  vec2 slope=vec2(elevation(vec2(-1.,0.))-elevation(vec2(1.,0.)),elevation(vec2(0.,-1.))-elevation(vec2(0.,1.)));
  gl_FragColor=vec4(.5+.5*normalize(vec3(slope/(texel*2048.),.33)),1.);
  return;
 }
 float haze=fBm(uv);
 float marble=fBm(uv+vec2(haze,.11)*.047);
 float grit=field(uv,431.)+.46*field(uv,917.);
 float speck=field(uv,88.);
 if(kind==-1){
  float filament=sin((uv.x*4.+uv.y*7.)*6.283+marble*14.+haze*8.);
  gl_FragColor=vec4(.52+marble*.88+grit*.12,.5+filament*.19+speck*.27,.52+haze+.27*grit,1.);
  return;
 }
 vec3 base;
 float relief=.41,metal=0.,art=0.;
 vec2 coord=uv*vec2(6.,6.);
 float crack=0.;
 float contour=1.-smoothstep(.014,.037,abs(marble+.13*haze+.035*speck));
 float fleck=smoothstep(.21,.36,grit);
 if(kind==0){
   // Polished banded jade and calcite with fine inclusions.
   float vein=sin((uv.x*3.+uv.y*4.)*6.283+marble*17.+haze*16.);
   float mineral=clamp(marble+.47*haze+.12*grit+.14*vein,-.46,.59);
   base=mix(vec3(.037,.112,.212),vec3(.32,.59,.73),smoothstep(-.53,.66,mineral));
   base+=vec3(.17,.18,.193)*smoothstep(.954,.989,vein)*smoothstep(.037,.61,marble);
   metal=contour*smoothstep(.026,.284,haze)*.43;
   coord*=.5;
 }else if(kind==1){
   // Staggered riveted steel deck, recessed flutes and copper insulators.
   coord*=vec2(.6666667,1.3333333);
   coord.x+=mod(floor(coord.y),2.)*.5;
   vec2 p=abs(fract(coord)-.5);
   float rail=line(p.x-.441,.006)+line(p.y-.39,.009);
   float vents=line(p.x-.255,.083)*step(.72,cos(p.y*87.))*step(p.y,.26);
   float rivet=bolt((p-vec2(.404,.324))*vec2(1.,.5),.014);
   base=mix(vec3(.064,.089,.121),vec3(.15,.052,.027),smoothstep(.08,.38,marble+.43*grit));
   art=clamp(rivet+.34*rail,0.,1.);
   metal=art;
   relief+=rivet*.24-rail*.064-vents*.19;
   base*=1.-.8*vents;
 }else if(kind==2){
   // Moss and clover with tufts of bent grass growing in interlocking swirls.
   coord=vec2(0.);
   float lush=smoothstep(-.22,.23,marble+.47*haze);
   float fibre=field(uv+vec2(.014*marble,.025*haze),211.);
   vec2 grainUv=uv*vec2(117.,49.)+vec2(speck+.93*marble,haze);
   float tufts=texture2D(grain,grainUv/128.).r;
   float grass=smoothstep(.28,.85,tufts+grit*.24+fibre*.32);
   base=mix(vec3(.017,.136,.063),vec3(.165,.42,.035),lush);
   base=mix(base,vec3(.043,.25,.098),smoothstep(.048,.29,speck+.24*fibre)*.88);
   base*=.76+.41*grass;
   base+=vec3(.13,.11,.014)*smoothstep(.76,1.1,tufts+grit*.45);
   relief+=.064*marble+.039*fibre+.083*grass;
 }else if(kind==3){
   // Slate flags, wind furrows, and a broken glaze of snow.
   coord=uv*vec2(5.,9.);
   coord.x+=.33*mod(floor(coord.y),3.);
   float snow=smoothstep(.015,.165,marble+grit*.095+.03*speck);
   float flake=field(uv,155.);
   base=mix(vec3(.147,.105,.123)*(.87+.36*speck),vec3(.72,.75,.76)*(.96+.18*flake),snow);
   relief+=snow*.22+flake*.018;
   metal=0.;
 }else{
   // Tide-polished calcite with iridescent layers and narrow gold seams.
   coord=uv*vec2(2.,14.);
   float band=sin(42.*marble+13.*haze+1.37*speck);
   float glint=abs(marble+.34*haze+.13*speck);
   base=mix(vec3(.035,.187,.212),vec3(.125,.355,.419),smoothstep(-.31,.36,marble));
   base=mix(base,vec3(.74,.61,.51),smoothstep(.94,1.,band)*.085);
   metal=(1.-smoothstep(.0,.011,glint))*.59;
   relief+=.009*band;
 }
 if(kind!=2 && kind!=4){
   vec2 cell=abs(fract(coord+.005*grit+.007*marble)-.5);
   float edge=.5-max(cell.x,cell.y);
   crack=1.-smoothstep(.001,kind==4?.038:.021,edge);
   vec2 period=kind==1?vec2(4.,8.):kind==3?vec2(5.,9.):kind==4?vec2(2.,14.):vec2(3.);
   float rand=texture2D(grain,(mod(floor(coord),period)+.5)/128.).r-.5;
   base*=1.+rand*.26;
 }
 float wear=clamp(.84+speck*.45+haze*.49+grit*.16,0.,1.);
 metal=clamp(metal*wear,0.,1.);
 base=mix(base,vec3(.73,.397,.119),metal);
 base*=max(.18,1.+haze*.53+marble*.68+.18*grit-.68*crack+.091*fleck);
 relief+=.082*marble-.23*crack+.044*metal+.032*grit+.023*speck;
 gl_FragColor=vec4(base,relief);
}`
export function bake(renderer, chapter) {
  const rand = seed(71661)
  const data = Uint8Array.from({ length: 128 * 128 * 4 }, () => 255 * rand())
  const grain = new T.DataTexture(data, 128, 128)
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  grain.magFilter = grain.minFilter = T.LinearFilter
  grain.needsUpdate = true
  const n = MOBILE ? 768 : 2048
  const uniforms = {
    kind: { value: chapter },
    texel: { value: 1 / n },
    grain: { value: grain },
    previous: { value: null },
  }
  const mesh = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({ vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false }),
  )
  const camera = new T.Camera()
  mesh.frustumCulled = false
  const map = (size) =>
    new T.WebGLRenderTarget(size, size, {
      depthBuffer: false,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
      wrapS: T.RepeatWrapping,
      wrapT: T.RepeatWrapping,
      anisotropy: MOBILE ? 2 : 8,
    })
  const a = map(n),
    b = map(n),
    c = map(n >> 1)
  function draw() {
    const save = renderer.getRenderTarget()
    for (const [k, target] of [
      [-1, c],
      [chapter, a],
      [-2, b],
    ]) {
      uniforms.previous.value = k === -2 ? a.texture : null
      uniforms.kind.value = k
      renderer.setRenderTarget(target)
      renderer.render(mesh, camera)
    }
    renderer.setRenderTarget(save)
  }
  draw()
  renderer.domElement.addEventListener("webglcontextrestored", draw)
  return {
    tile: a.texture,
    normal: b.texture,
    clouds: c.texture,
    dispose() {
      renderer.domElement.removeEventListener("webglcontextrestored", draw)
      for (const r of [mesh.geometry, mesh.material, grain, a, b, c]) r.dispose()
    },
  }
}
