// Celestial and atmospheric scattering, viewed from inside the cloud deck.
// This uses the same procedural noise field as the materials. Planets are
// ray-sphere intersections, so their terminator and rings stay in register.
import * as T from "three"
import { prefs } from "./ui.js"

const sky = `
varying vec3 direction;
uniform float time, flash, force;
uniform sampler2D grain;
float cloud(vec2 p){return texture2D(grain,p).r;}
float fbm(vec2 p){
  vec2 q=vec2(p.y*.82+p.x*.59,p.x*.82-p.y*.59);
  return .6*cloud(p)+.29*cloud(q*2.74)+.11*cloud(p*6.13);
}
float stars(vec2 p){
  vec2 cell=floor(p);
  vec3 h=fract(vec3(cell.xyx)*vec3(.1031,.11369,.13787));
  h+=dot(h,h.yzx+19.19);
  vec2 uv=fract(p)-.15-.7*fract((h.xx+h.yz)*h.zy);
  float k=fract(h.z*h.y*17.13),brightness=smoothstep(.862,.997,k);
  float d=dot(uv,uv);
  float glare=exp(-240.*d);
  if(k>.991)glare+=.63*exp(-24.*d-490.*abs(uv.x*uv.y));
  return brightness*glare*(.64+.3*cos(12.*h.y+time*2.7));
}
void main(){
  vec3 v=normalize(direction);
  float up=max(.0,v.y);
  vec2 p=v.xz/(abs(v.y)+.136);
  vec2 wind=vec2(time*.004,time*.001);
  float f=fbm(.14*p+wind);
  vec3 col;
#if CHAPTER == 0
  vec2 belt=vec2(v.x+v.z*.34,v.y+v.x*.22);
  float nebula=fbm(belt*1.27+vec2(0.,.3)+wind*.19);
  float glow=exp(-19.*abs(belt.y-.34+.29*(nebula-.5)));
  col=mix(vec3(.169,.241,.42),vec3(.002,.009,.072),smoothstep(.0,.358,up));
  col+=vec3(.193,.047,.474)*pow(nebula,3.)+glow*nebula*vec3(.036,.109,.29);
  vec2 field=vec2(atan(v.x,v.z),asin(clamp(v.y,-1.,1.)));
  col+=(stars(field*34.)+stars(field*84.)*.42)*mix(vec3(.48,.97,1.),vec3(1.,.73,.34),f)*smoothstep(.02,.23,up);
  vec3 disk=normalize(vec3(-.225,.294,-1.));
  float r=dot(v,disk);
  vec3 n=v*r-disk;
  float d=length(n)*5.29;
  col+=vec3(.091,.25,.52)*exp(-1.55*abs(d-1.))*step(.7,r);
  if(d<1.005 && r>.7){
    vec3 normal=normalize(n*5.29-v*sqrt(max(0.,1.-d*d)));
    vec2 phase=normal.xy+normal.z*.14;
    float mare=fbm(phase*.46);
    float dust=cloud(phase*3.);
    float light=.27+.73*max(0.,dot(normal,normalize(vec3(.41,.36,.934))));
    vec3 moon=mix(vec3(.26,.62,.91),vec3(1.,.98,.79),smoothstep(.36,.56,mare+.15*(dust-.5)));
    col=mix(col,moon*(light+.61*pow(min(1.,d),7.))+.2*light,1.-smoothstep(.99,1.004,d));
  }
  float silver=smoothstep(.1,.96,r);
  col+=silver*vec3(.07,.16,.41)*exp(-1.38*abs(d-.94));
  float lace=abs(d-1.22);
  col+=vec3(.67,.75,.92)*step(.82,r)*(.33*exp(-430.*lace)+.49*exp(-97.*abs(d-1.04)));
  // A tilted violet world and its translucent particulate rings at the zenith.
  vec3 pole=normalize(vec3(.23,.952,-.19));
  float alignment=dot(v,pole);
  if(alignment>.68){
    vec3 tilt=normalize(vec3(.11,.093,.942));
    float k=dot(pole,tilt)/min(-.0001,dot(v,tilt));
    float ring=distance(k*v,pole);
    float body=length(v*alignment-pole);
    float alpha=smoothstep(.249,.271,ring)*(1.-smoothstep(.434,.457,ring));
    alpha*=.34+.31*sin(ring*84.)*sin(ring*319.);
    vec3 worldNormal=normalize(v*alignment-pole-v*sqrt(max(.0,.042-body*body)));
    float bands=.5+.5*cos(58.*dot(worldNormal,tilt)+3.*nebula);
    float solar=max(.0,dot(worldNormal,normalize(vec3(-.69,-.16,-.43))));
    vec3 lilac=mix(vec3(.23,.055,.145),vec3(.23,.209,.464),bands);
    vec3 planet=lilac*(.25+1.14*solar)+vec3(.017,.012,.077);
    col+=vec3(.073,.094,.216)*exp(-19.*abs(body-.205));
    col=mix(col,planet,1.-smoothstep(.203,.206,body));
    if(k<alignment||body>.206)col=mix(col,vec3(.778,.611,.701),alpha);
  }
  float veil=pow(max(.0,1.-abs(v.y-.17-.066*sin(v.x*5.7+time*.23))*5.4),3.);
  float gauze=fbm(vec2(2.16*v.x+.03*time,.26*v.y+v.z));
  col+=veil*gauze*vec3(.04,.48,.47)*(.3+force);
  float stratus=fbm(vec2(field.x*.62,field.y*2.31+wind.x*.86)+.41*nebula);
  float shear=smoothstep(.37,.69,stratus+.09*f);
  col=mix(col,mix(vec3(.024,.051,.127),vec3(.135,.277,.538),f),shear*(1.-smoothstep(.04,.41,up))*.75);
  col+=vec3(.198,.253,.396)*exp(-abs(up-.081)*21.)*shear*(.91+.9*silver);
  col+=silver*vec3(.081,.137,.219)*exp(-.92*d);
#elif CHAPTER == 1
  vec2 center=p+vec2(-.11,.39);
  float eye=length(center), swirl=1.87*exp(-.9*eye)-time*.037;
  vec2 funnel=mat2(cos(swirl),sin(swirl),-sin(swirl),cos(swirl))*center;
  float puff=fbm(.324*funnel-wind*2.+f*.32);
  float ring=exp(-5.*abs(eye-.61+.28*puff));
  float billow=.52*f+.48*puff;
  float gap=smoothstep(.29,.54,billow);
  vec3 twilight=mix(vec3(.082,.014,.082),vec3(1.,.364,.132),exp(-up*7.6));
  col=mix(twilight, mix(vec3(.062,.114,.184),vec3(.007,.011,.036),smoothstep(.39,.654,billow)),gap);
  float seam=1.-smoothstep(.0,.043,abs(billow-.404));
  col+=vec3(1.,.42,.226)*exp(-up*6.02)*seam*(1.-gap);
  col=mix(col,vec3(.017,.062,.104)+.169*vec3(.26,.51,.82)*puff,ring*.73);
  col+=vec3(.169,.448,.624)*pow(ring,2.)*puff*.68;
  col+=vec3(.14,.54,.93)*flash*(1.-smoothstep(.38,.573,billow))*smoothstep(.004,.27,up);
  col=mix(vec3(.194,.118,.173),col,smoothstep(-.056,.08,v.y));
#elif CHAPTER == 2
  vec3 axis=normalize(vec3(-.36,.39,-1.));
  float r=length(v-axis);
  col=mix(vec3(.62,.885,.735),vec3(.067,.446,.669),smoothstep(.0,.67,up));
  col=mix(col,vec3(1.,.95,.804),smoothstep(.46,.743,f)*.79);
  float shafts=.49+.41*cloud(vec2(atan(v.y-axis.y,v.x-axis.x)*.86,.29+time*.007));
  col+=vec3(1.,.731,.34)*exp(-r*4.)*(.91+shafts)+2.*exp(-r*28.);
  col=mix(vec3(.098,.316,.281),col,smoothstep(-.266,.051,v.y));
#else
  vec3 axis=normalize(vec3(.16,.202,-1.));
  float r=distance(v,axis);
  col=mix(vec3(1.,.421,.215),vec3(.065,.039,.185),pow(smoothstep(.0,.69,up),.63));
  float fan=fbm(vec2(.16*p.x,.63*p.y)+wind);
  col=mix(col,mix(vec3(.931,.422,.312),vec3(.157,.059,.211),fan),.67*smoothstep(.46,.61,fan));
  col+=vec3(.962,.311,.068)*exp(-r*8.)+vec3(1.,.872,.563)*(1.-smoothstep(.102,.104,r));
#endif
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
}`
export function firmament({ root, c, motions, clouds }) {
  const uniforms = { time: { value: 0 }, grain: { value: clouds }, flash: { value: 0 }, force: { value: 0 } }
  const layer = new T.Mesh(
    new T.SphereGeometry(142, 32, 20),
    new T.ShaderMaterial({
      uniforms,
      defines: { CHAPTER: c },
      side: T.BackSide,
      depthWrite: true,
      vertexShader:
        "varying vec3 direction; void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: sky,
    }),
  )
  layer.renderOrder = 1
  root.add(layer)
  motions.push((g) => {
    layer.position.copy(g.eye)
    uniforms.time.value = g.sceneryTime
    uniforms.flash.value = !prefs.quiet && g.storm.flash > 0 ? 0.88 : 0
    uniforms.force.value = g.slow ? 1 : 0
  })
}
