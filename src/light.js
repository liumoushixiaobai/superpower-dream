import * as T from "three"
import { bake } from "./paving.js"
import { prefs } from "./ui.js"
import { V } from "./workshop.js"
const palette = [
  [0x0c1649, 0x627ec4, 0x485888, 0x9acaff, 0x88bbff, 0x7a486e, 0.019, 2.47, 1.04],
  [0x050a28, 0xf88957, 0x3a4d70, 0xffa675, 0x9bc9ff, 0x684366, 0.024, 3.52, 1.16],
  [0x0887d4, 0x83c9db, 0x589a94, 0xffefbe, 0xbfe8ff, 0x86a969, 0.0165, 4.08, 1.49],
  [0x393778, 0xffb177, 0xc28772, 0xffc784, 0xd6edff, 0x9077a4, 0.0145, 3.5, 1.33],
  [0x0b1849, 0xff9f78, 0x677aa6, 0xffd39e, 0xaacbff, 0x388db6, 0.016, 3.91, 1.13],
]
export function light(scene, index, renderer) {
  const [zenith, horizon, fog, sun, sky, ground, density, power, fill] = palette[index]
  const maps = bake(renderer, index)
  const { tile, normal, clouds } = maps
  const zen = new T.Color(zenith),
    low = new T.Color(horizon),
    high = new T.Color(sky)
  const air = new T.Color(fog)
  const contacts = Array.from({ length: 6 }, () => new T.Vector4(0, 0, 0, 0))
  const mat = new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true })
  const elapsed = { value: 0 }
  const lamp = { value: 1 },
    wash = { value: 0 }
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { fabric: { value: clouds }, lamps: lamp, wash })
    s.vertexShader =
      "varying vec3 artisan; varying vec3 station; varying vec2 marks;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
  #include <begin_vertex>
  artisan=position;
  vec4 location4=vec4(position,1.);
  #ifdef USE_INSTANCING
    location4=instanceMatrix*location4;
  #endif
  station=(modelMatrix*location4).xyz;
  marks=uv;`,
      )
    s.fragmentShader =
      "varying vec3 artisan; varying vec3 station; varying vec2 marks; uniform sampler2D fabric; uniform float lamps,wash;\n" +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
    #include <color_fragment>
    vec2 st=vec2(artisan.x+artisan.z*.47,artisan.y+artisan.z*.79);
    vec3 grain=texture2D(fabric,st*.24).rgb-.5;
    float hero=step(9.5,marks.x);float kind=marks.x-hero*10.;
    vec3 brush=texture2D(fabric,st*vec2(.096,.175)+grain.r*.029).rgb-.48;
    float patina=grain.r*.78+grain.b*.28+brush.r*.73;
    float engraved=1.-step(.45,abs(5.-kind));
    float shell=1.-step(.45,abs(6.-kind));
    float silk=1.-step(.45,abs(7.-kind));
    float petal=1.-step(.45,abs(8.-kind));
    float enamel=1.-step(.45,abs(4.-kind));
    float metal=engraved+step(.5,kind)*(1.-step(1.5,kind));
    float wood=step(2.5,kind)*(1.-step(3.5,kind));
    float glow=step(1.5,kind)*(1.-step(2.5,kind));
    vec3 pigment=diffuseColor.rgb;
    vec2 carve=st*vec2(13.,16.);
    float stripe=cos(carve.y+2.9*sin(carve.x)+grain.r*.63);
    float lace=1.-smoothstep(.02,.18+min(.45,fwidth(stripe)),abs(stripe-.31));
    float wave=cos(st.y*39.+6.*brush.r+sin(st.x*13.)*1.4);
    float oil=step(0.,sin(st.y*35.+grain.b)*.5+brush.r);
    float tone=1.+patina*(.74+.26*wood-.45*metal)+wood*(grain.g*.76+oil*.19)+enamel*brush.r*.33;
    diffuseColor.rgb*=marks.y*clamp(tone,.45,1.31);
    vec3 wc=texture2D(fabric,st*vec2(.34,.89)).rgb-.5;
    float blemish=smoothstep(.13,.35,wc.g+.26*brush.r);
    diffuseColor.rgb*=1.-.16*blemish*(.79+wood);
    float oxide=metal*pow(smoothstep(.07,.29,grain.r+.47*brush.g),3.);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.038,.135,.132),oxide*.39);
    diffuseColor.rgb*=1.-.19*(1.-hero)*(1.-glow)*(1.-smoothstep(-.23,1.68,station.y));

    diffuseColor.rgb*=1.-engraved*.52*lace;
    diffuseColor.rgb+=vec3(.58,.26,.064)*lace*engraved*smoothstep(.14,.36,grain.b);
    diffuseColor.rgb*=1.+silk*(.18*wave+.12*brush.g);
    diffuseColor.rgb*=1.-.23*shell*smoothstep(.82,.92,wave);
    vec2 metalUV=vec2(artisan.x+artisan.z*.34,artisan.y+artisan.x*.04);
    vec2 thread=metalUV*vec2(26.,38.);
    float fine=cos(thread.x+sin(thread.y*.96)+brush.g*.29);
    float incision=smoothstep(.81,.98,fine)*smoothstep(.48,.86,cos(thread.y+brush.g*2.));
    float hide=smoothstep(.4,.64,cos(32.*metalUV.y+sin(9.*metalUV.x)*1.45));
    diffuseColor.rgb*=1.+hero*(.11-.38*incision+.075*hide);
    diffuseColor.rgb+=hero*engraved*.154*incision*vec3(1.,.45,.09);
    diffuseColor.rgb*=1.-wash*.24*step(.18,grain.r);
    diffuseColor.rgb+=vec3(.015,.064,.065)*metal*smoothstep(.025,.32,grain.r);
  `,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `
    float roughnessFactor=clamp(.84-metal*.54+grain.r*.44-enamel*.49-shell*.38+engraved*lace*.23+.13*oxide+blemish*.064,.18,.985);
  `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `
        #include <normal_fragment_maps>
        float chip=dot(wc,vec3(.68,.21,.11))+.31*grain.r;
        vec3 disturbed=vec3(dFdx(chip),dFdy(chip),0.);
        normal+=disturbed*(.24+.32*wood-.17*metal-.15*silk)*(1.-glow);
        normal=normalize(normal+hero*(.024*vec3(fine,wave,hide)+.12*vec3(brush.gb,grain.r)+.041*incision));
        `,
        )
        .replace("#include <metalnessmap_fragment>", `float metalnessFactor=metal*.5;`)
        .replace(
          "#include <emissivemap_fragment>",
          `
   float facing=clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.);
   vec3 reflected=reflect(-normalize(vViewPosition),normal);
   vec3 wRefl=inverseTransformDirection(reflected,viewMatrix);
   float band=pow(max(0.,dot(wRefl,normalize(vec3(-.21,.84,-.49)))),6.);
   // A cooler grazing reflection, broken by the grooves of worked metal.
   float line=abs(wRefl.y-.12+.05*wRefl.z+.052*grain.g);
   float streak=exp(-line*(4.5+11.*metal))*(.48+.52*wRefl.x);
   totalEmissiveRadiance+=(.16+.6*facing)*streak*(metal+.25*enamel+.37*shell)*vec3(.65,.83,1.);
   float rimLight=smoothstep(-.39,.84,normal.y-normal.x*.56);
   vec3 nacre=.54+.46*cos(vec3(.95,2.4,4.1)+facing*7.8+grain.r*2.);
   // Light scattered through thin, backlit petals and leaf edges.
   float tip=smoothstep(.65,1.15,marks.y);
   if(petal>.5){
    float axial=abs((kind-8.)*5.-1.);
    float mid=1.-smoothstep(.006,.025+fwidth(axial),axial);
    float strand=sin((tip-.32*axial+.051*axial*axial)*49.);
    float trace=smoothstep(.84,1.,strand)*(1.-smoothstep(.11,.51,fwidth(strand)));
    float branch=mid*.28+trace*(1.-axial)*.13;
    diffuseColor.rgb*=.72+.47*tip+branch;
    totalEmissiveRadiance+=pigment*(.14+.30*tip+.18*facing+branch);
   }
   totalEmissiveRadiance+=silk*pigment*(.13+facing*.12);
   totalEmissiveRadiance+=petal*tip*tip*(.018+.087*rimLight)*vec3(.86,1.,.59);
   totalEmissiveRadiance+=glow*lamps*pigment*1.81;
   totalEmissiveRadiance+=band*(metal*.59+enamel*.15+shell*.38)*(pigment+vec3(.17,.16,.16));
   totalEmissiveRadiance+=shell*nacre*(.019+.074*facing);
   totalEmissiveRadiance+=hero*((.12*metal+.14)*pigment+.006+pow(facing,3.)*(.27+.54*rimLight)*vec3(.35,.61,.84));
   totalEmissiveRadiance+=hero*pow(max(0.,dot(reflected,normalize(vec3(.58,.29,-.63)))),12.)*(.12+metal*.36)*vec3(.98,.73,.45);
   totalEmissiveRadiance+=pow(facing,2.8)*(rimLight+.24)*((metal*.63+enamel*.19+silk*.082+shell*.32)*vec3(.83,.79,.73)+.036*pigment);
  `,
        )
  }
  const pavement = new T.MeshStandardMaterial({
    map: tile,
    normalMap: normal,
    normalScale: new T.Vector2(0.88, 0.88),
    roughness: index === 1 ? 0.33 : 0.63,
    metalness: index === 4 ? 0.33 : 0.09,
    vertexColors: true,
  })
  pavement.onBeforeCompile = (s) => {
    s.uniforms.detail = { value: clouds }
    s.uniforms.season = { value: index }
    s.uniforms.contacts = { value: contacts }
    s.vertexShader =
      "varying vec3 soil;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n soil=(modelMatrix*vec4(position,1.)).xyz;",
      )
    s.uniforms.elapsed = elapsed
    s.fragmentShader =
      "varying vec3 soil; uniform vec4 contacts[6];uniform sampler2D detail;uniform float season,elapsed;\n" +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
    #include <color_fragment>
    vec2 uv0=vMapUv;
    vec3 mineral=texture2D(detail,uv0*.38).rgb-.5;
    float fracture=texture2D(detail,uv0*2.+mineral.g*.078).r-.5;
    float wet=smoothstep(-.29,.11,mineral.r+.22*fracture);
    diffuseColor.rgb*=season==4.?clamp(.97+mineral.r*.33+fracture*.18,.72,1.17):clamp(.87+mineral.r*.97+fracture*.93,.25,1.41);
  `,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `float roughnessFactor=season==1.?.115+.29*wet:.32+.52*wet;`,
        )
        .replace(
          "#include <opaque_fragment>",
          `
  float contact=0.;
  for(int i=0;i<6;i++){
    vec2 d=soil.xz-contacts[i].xy;
    contact=max(contact,contacts[i].w/(1.+dot(d,d)*contacts[i].z));
  }
  outgoingLight*=1.-vec3(.84,.81,.73)*contact;
  vec2 plan=vMapUv;
  if(season==1.){
   vec3 R=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
   float Fres=pow(clamp(1.-dot(normal,normalize(vViewPosition)),0.,1.),3.);
   vec2 pp=fract(plan*19.)-.5;
   float timer=fract(elapsed*.78+sin(dot(floor(plan*19.),vec2(.12,8.9)))*14.);
   float ring=(1.-smoothstep(.006,.04,abs(length(pp)-timer*.45)))*(1.-timer);
   float lamp=pow(abs(sin(R.x*10.+R.z*3.+plan.y*.44)),18.);
   outgoingLight+=vec3(.034,.162,.206)*(.29+.63*lamp)*(1.-wet)*(.31+Fres*2.)+ring*vec3(.105,.143,.175);
  }else if(season==2.){
   float dapple=texture2D(detail,plan*.88+vec2(.007*elapsed,sin(elapsed*.68)*.017)).r;
   outgoingLight*=.93+.56*smoothstep(.43,.67,dapple);
   outgoingLight+=vec3(.083,.11,.017)*smoothstep(.58,.86,dapple);
  }else if(season==4.){
   vec3 R=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
   float glint=pow(max(0.,dot(R,normalize(vec3(.0,.32,-1.)))),50.);
   float Fres=pow(clamp(1.-dot(normal,normalize(vViewPosition)),0.,1.),3.);
   outgoingLight+=vec3(.6,.31,.13)*glint*(.54+.46*wet)+vec3(.12,.27,.34)*Fres;
   float seam=sin(vMapUv.x*11.+vMapUv.y*4.+3.*mineral.r+sin(7.*vMapUv.y)+fracture*.46);
   float ledge=smoothstep(.015,.11,abs(normal.y));
   outgoingLight+=vec3(.104,.082,.042)*(1.-smoothstep(.024,.049+fwidth(seam),abs(seam)))*wet*ledge;
  }
  #include <opaque_fragment>
  `,
        )
  }
  scene.background = new T.Color(fog)
  scene.fog = new T.FogExp2(fog, density)
  const day = new T.DirectionalLight(sun, power),
    hemi = new T.HemisphereLight(sky, ground, fill)
  const rim = new T.DirectionalLight(
    [0xffc088, 0x62edff, 0xffddbb, 0xffddbb, 0x95edff][index],
    index === 0 ? 1.02 : 1.33,
  )
  rim.position.set(5, 6, -14)
  const delta = V(
    index === 1 ? 13 : -16,
    index === 2 ? 18 : index === 4 ? 12 : 15,
    [1, -7, -6, -10, -9][index],
  )
  day.castShadow = true
  const sh = day.shadow
  sh.mapSize.setScalar(MOBILE ? 1024 : 2048)
  sh.bias = -0.00029
  sh.normalBias = 0.032
  Object.assign(sh.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 0.1, far: 74 })
  sh.camera.updateProjectionMatrix()
  const flash = new T.PointLight(0x96ddff, 0, 25)
  scene.add(day, hemi, rim, day.target, flash)
  const heaven = new T.Mesh(
    new T.SphereGeometry(156, 40, 22),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        fabric: { value: clouds },
        topColor: { value: new T.Color(zenith) },
        edge: { value: new T.Color(horizon) },
        disk: { value: V(index === 3 ? 0.22 : -0.42, index === 3 ? 0.19 : 0.38, -1).normalize() },
        night: { value: index === 2 ? 0 : 1 },
        season: { value: index },
        tStar: elapsed,
      },
      vertexShader: `varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 ray;uniform float night,season,tStar;uniform vec3 topColor,edge,disk;uniform sampler2D fabric;
 void main(){
 vec3 v=normalize(ray);float t=max(v.y,0.);
 vec2 p=v.xz/(t+.14);
 float f=texture2D(fabric,p*.15).r+.28*texture2D(fabric,p*.54).r;
 vec3 col=mix(edge,topColor,pow(smoothstep(-.036,.52,t),.52));
 col=mix(col,mix(vec3(.97,.94,.84),edge,.7*night),smoothstep(.68,.97,f)*(.28+.35*(1.-night))*smoothstep(0.,.14,t));
 float r=distance(v,disk);
 if(season==0. || season==4.){
   vec2 orbit=vec2(atan(v.z,v.x),asin(v.y))*125.;
   vec2 star=fract(orbit)-.5;
   float hash=fract(51.023*fract(dot(floor(orbit),vec2(.156249,.694202))));
   col+=vec3(.66,.82,1.)*smoothstep(.92,.998,hash)*exp(-dot(star,star)*64.)*(.68+.29*sin(tStar*1.08+hash*1620.));
   if(season==4.){
     // Broad crepuscular folds sweep around the entire horizon.
     float h=t+.035*v.x;
     vec3 cloudbank=texture2D(fabric,v.xz/(.14+t)*vec2(.052,.111)+tStar*.0018).rgb;
     float mist=smoothstep(.41,.8,.51*f+.58*cloudbank.g);
     float line=h+.087*mix(f,cloudbank.r,.6)+sin(2.56*v.z+v.x)*.11;
     vec3 horizon=mix(edge,vec3(1.,.49,.22),.31);
     col=mix(horizon,mix(vec3(.082,.125,.293),topColor,smoothstep(.21,.61,t)),smoothstep(.01,.344,h));
     float ray=exp(-abs(line-.56)*11.5)+.6*exp(-abs(line-.49)*29.);
     col+=vec3(.08,.28,.23)*ray*(.3+.73*cloudbank.r)*smoothstep(.24,.47,t);
     float pale=smoothstep(.68,.97,f+.13*cloudbank.b);
     col+=vec3(.027,.05,.115)*mist;
     col=mix(col,mix(edge,vec3(.32,.17,.32),.61),(.26*mist+.22*pale)*smoothstep(.0,.16,t));
     col+=vec3(.5,.83,1.)*smoothstep(.88,.994,hash)*exp(-dot(star,star)*46.)*smoothstep(.19,.44,t);
     col+=vec3(.62,.29,.14)*exp(-abs(h-.074)*23.)*(.41+.59*mist);
   }
 } else col+=vec3(1.,.77,.46)*(1.-smoothstep(.071,.074,r)+.5*exp(-r*9.));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
    }),
  )
  scene.add(heaven)
  return {
    mat,
    pavement,
    clouds,
    contacts,
    advance(g) {
      elapsed.value = g.sceneryTime
      for (let i = 0; i < contacts.length; i++) {
        const u = contacts[i],
          a = g.enemies[i]
        if (!a?.health) {
          u.w = 0
          continue
        }
        const clearance = Math.max(0, a.p.y - g.ground(a.p) - (a.high || 1))
        const rad = Math.max(0.43, a.radius || 0.54)
        u.set(a.p.x, a.p.z, 1.85 / (rad * rad + 0.13 * clearance), 0.76 / (1 + clearance * 0.79))
      }
      if (index === 4) {
        const k = g.passed ? 6 : g.active || 0,
          t = 1 - Math.exp(-g.sceneryDelta * 2.1)
        const u = heaven.material.uniforms
        u.topColor.value.lerp(
          zen.set([zenith, 0x162551, 0x1a166b, 0x292478, 0x631433, 0x252945, 0x0876ab][k]),
          t,
        )
        u.edge.value.lerp(
          low.set([horizon, 0x84cbfc, 0x769bf5, 0xb79fff, 0xff7e42, 0xffe482, 0xffdfa8][k]),
          t,
        )
        hemi.color.lerp(high.set([sky, 0x80cdff, 0xa8adff, 0xd0cfff, 0xffce89, 0xffeeee, 0xfffaed][k]), t)
        scene.fog.color.lerp(air.set([fog, 0x61b7dd, 0x7b83dc, 0x978eed, 0xe39380, 0xd9bea9, 0xa6deeb][k]), t)
      }
      const p = g.eye
      heaven.position.copy(p)
      day.target.position.set(Math.round(p.x / 2) * 2, Math.floor(p.y / 3) * 3, Math.round(p.z / 2) * 2 - 7)
      day.position.copy(day.target.position).add(delta)
      flash.position.copy(g.storm.at)
      flash.position.y += 2
      flash.intensity = g.storm.flash > 0 ? (prefs.quiet ? 6 : 80) : 0
      lamp.value = (g.surge ? 1.3 : 1) + (g.thunder ? 0.38 * Math.sin(g.time * 6) : 0)
      wash.value = g.fire && g.flames.visualLevel === 2 ? 1 : 0
    },
    dispose() {
      sh.dispose()
      maps.dispose()
      mat.dispose()
      pavement.dispose()
      heaven.material.dispose()
      heaven.geometry.dispose()
    },
  }
}
