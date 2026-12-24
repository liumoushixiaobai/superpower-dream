// Compose the world in linear light. Weapons and HUD are drawn after the lens
// so bright details in the scene never soften the reticle or the ammunition count.
import * as T from "three"
import { prefs } from "./ui.js"
const vertexShader = `varying vec2 v;
void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`
function quad(uniforms, fragmentShader) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader, depthTest: false, depthWrite: false }),
  )
  mesh.frustumCulled = false
  return mesh
}
export function lens(renderer) {
  const hdr = !MOBILE && renderer.extensions.has("EXT_color_buffer_float")
  const screen = new T.WebGLRenderTarget(1, 1, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
    samples: hdr ? 2 : 0,
  })
  const aura = new T.WebGLRenderTarget(1, 1, { depthBuffer: false }),
    blur = aura.clone()
  const camera = new T.Camera(),
    size = new T.Vector2()
  const uniforms = {
    sceneColor: { value: screen.texture },
    depth: { value: screen.depthTexture },
    haze: { value: aura.texture },
    pixel: { value: new T.Vector2() },
    level: { value: 0 },
    light: { value: 1 },
    weight: { value: 1 },
    sunPos: { value: new T.Vector2() },
  }
  const select = quad(
    uniforms,
    `uniform sampler2D sceneColor;
 uniform vec2 pixel;
 varying vec2 v;
 vec3 energy(vec2 p){
 vec3 c=texture2D(sceneColor,p).rgb;
 return min(c,vec3(3.))*smoothstep(.58,1.68,max(c.r,max(c.g,c.b)));
 }
 void main(){
 vec2 d=pixel*1.37;
 gl_FragColor=vec4((energy(v+d)+energy(v-d)+energy(v+vec2(-d.x,d.y))+energy(v+vec2(d.x,-d.y)))*.22,1.);
 }`,
  )
  const blurPass = quad(
    { tex: { value: aura.texture }, axis: { value: new T.Vector2() } },
    `
 varying vec2 v;uniform sampler2D tex;uniform vec2 axis;
 void main(){
 vec3 c=texture2D(tex,v).rgb*.173;
 for(int j=1;j<=4;j++){
 float s=float(j);
 float w=.193*exp(-.118*s*s);
 c+=w*(texture2D(tex,v+s*axis).rgb+texture2D(tex,v-s*axis).rgb);
 }
 gl_FragColor=vec4(c,1.);
 }`,
  )
  const composite = quad(
    uniforms,
    `
 varying vec2 v;
 uniform sampler2D sceneColor,depth,haze;
 uniform vec2 pixel,sunPos;
 uniform float level,light,weight;
 float linearZ(vec2 uv){return .05/(1.-.99975*texture2D(depth,uv).r);}
 float shadow(vec2 uv,float center){
 float dist= center-linearZ(uv);
 return smoothstep(.035,.28,dist)*(1.-smoothstep(.32,2.4,dist));
 }
 float noise(vec2 p){ return fract(52.982*fract(dot(p,vec2(.06711,.00584)))); }
 void main(){
 vec2 p=v-.5;
 vec3 color=texture2D(sceneColor,v).rgb;
 // Restore fine relief in linear light. Limit the change at silhouettes and emissive edges.
 vec3 adjacent=texture2D(sceneColor,v+vec2(pixel.x,0.)).rgb+texture2D(sceneColor,v-vec2(pixel.x,0.)).rgb
              +texture2D(sceneColor,v+vec2(0.,pixel.y)).rgb+texture2D(sceneColor,v-vec2(0.,pixel.y)).rgb;
 vec3 detail=color-.25*adjacent;
 vec3 limit=.002+.090*color;
 color+=clamp(detail*.42,-limit,limit);
 float z=linearZ(v);
 float r=clamp(.28/(z+.2),.003,.055);
 float occ=0.;
 vec3 halo=texture2D(haze,v).rgb;
 float grain=noise(gl_FragCoord.xy);
 vec2 uv=vec2(pixel.x/pixel.y,1.);
 for(int i=0;i<${MOBILE ? 4 : 8};i++){
 float a=2.4*float(i)+1.3*grain;
 vec2 dir=vec2(cos(a),sin(a))*uv;
 occ+=shadow(v+dir*r*(.21+.105*float(i)),z);
 halo+=texture2D(haze,v+dir*.036).rgb*.11;
 }
 color*=1.-.081*occ;
 vec3 sky=level==2.?vec3(.78,1.,.84):level==1.?vec3(.52,.74,1.):level==4.?vec3(.93,.57,.8):vec3(1.,.79,.54);
 float fog=smoothstep(4.,49.,z);
 vec2 toLight=sunPos-v;
 float beam=0.;
 for(int j=0;j<${MOBILE ? 2 : 6};j++){
 float t=.063*(float(j)+grain);
 beam+=dot(texture2D(haze,v+toLight*t).rgb,vec3(.24,.6,.16));
 }
 color+=light*(halo*.132+(.009*beam+.004*fog)*sky);
 color+=sky*vec3(.013,.016,.023)*(1.-smoothstep(0.,.16,dot(color,vec3(.32,.52,.16))))*.34;
 color*=1.14-.82*dot(p,p);
 float lum=dot(color,vec3(.24,.68,.08));
 color=mix(vec3(lum),color,1.046);
 // Colour separation is strongest in the penumbra. Keep the specular
 // whites neutral and preserve saturated surface colours in direct light.
 float mid=smoothstep(.015,.14,lum)*(1.-smoothstep(.4,1.33,lum));
 vec3 key=level==1.?vec3(.962,1.01,1.05):level==3.?vec3(1.045,.984,.966):level==4.?vec3(1.04,.955,1.025):vec3(1.);
 color=max(vec3(.0),color*(1.+(key-1.)*mid));
 color*=mix(vec3(.86,.924,.99),vec3(1.05,1.012,.979),smoothstep(.035,.52,lum));
 color*=level==2.?.9:level==4.?.91:1.;

 vec3 mapped=color*(2.28*color+.16)/(color*(2.04*color+.79)+.185);
 color=mix(color/(.98+color*.75),mapped,.78);
 color+=.004*vec3(.12,.18,.35);
 color+=.0045*(grain-.5)*weight;
 gl_FragColor=vec4(max(vec3(.0),color),1.);
 #include <colorspace_fragment>
 }`,
  )
  const focus = new T.Vector3()
  return (scene, cam, game) => {
    if (prefs.resolution <= 70) {
      renderer.render(scene, cam)
      return
    }
    renderer.getDrawingBufferSize(size)
    if (screen.width !== size.x || screen.height !== size.y) {
      screen.setSize(size.x, size.y)
      aura.setSize(Math.max(1, size.x >> 2), Math.max(1, size.y >> 2))
      blur.setSize(aura.width, aura.height)
      uniforms.pixel.value.set(1 / size.x, 1 / size.y)
    }
    renderer.setRenderTarget(screen)
    renderer.clear()
    renderer.render(scene, cam)
    focus
      .set(game.chapter === 3 ? 0.22 : -0.42, 0.38, -1)
      .add(cam.position)
      .project(cam)
    uniforms.sunPos.value.set(0.5 + focus.x * 0.5, 0.5 + focus.y * 0.5)
    uniforms.level.value = game.chapter
    uniforms.light.value = prefs.quiet ? 0.38 : [0.68, 0.99, 0.55, 0.54, 0.78][game.chapter]
    uniforms.weight.value = MOBILE ? 0.41 : 0.83
    renderer.setRenderTarget(aura)
    renderer.render(select, camera)
    const { axis, tex } = blurPass.material.uniforms
    axis.value.set(1.4 / aura.width, 0)
    tex.value = aura.texture
    renderer.setRenderTarget(blur)
    renderer.render(blurPass, camera)
    axis.value.set(0, 1.4 / aura.height)
    tex.value = blur.texture
    renderer.setRenderTarget(aura)
    renderer.render(blurPass, camera)
    renderer.setRenderTarget(null)
    renderer.render(composite, camera)
  }
}
