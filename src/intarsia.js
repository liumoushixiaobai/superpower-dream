// Inlaid stone, copper and powder masks live in the same parametric frame as
// the collision domain. The patterns follow the banks instead of shearing at
// a bend and retain a pixel-width antialiasing band when viewed end-on.
const patterns = [
  `
  vec2 compass=vec2(s,mod(d+5.,17.)-8.5);
  float radius=length(compass),theta=atan(compass.x,compass.y);
  float r=radius*max(.75,1.-.22*cos(theta*8.));
  float brass=stroke(radius-2.28,.034)+stroke(radius-2.42,.015);
  float tick=smoothstep(.65,.88,cos(theta*72.));
  brass+=tick*smoothstep(1.91,2.05,radius)*(1.-smoothstep(2.26,2.28,radius));
  brass+=stroke(radius-1.97,.017)+stroke(radius-1.75,.033);
  float rose=1.-smoothstep(.38,.67,r*.41+.33*abs(sin(theta*4.)));
  float star=stroke(radius-.876-.741*pow(.5+.5*cos(theta*8.),3.),.024);
  float braid=sin(d*2.24);
  float split=smoothstep(.0,10.,d)*(1.-smoothstep(10.,19.,d));
  split+=smoothstep(19.,34.,d)*(1.-smoothstep(34.,49.,d))*2.;
  float border=abs(s)-2.68-1.86*split;
  brass+=stroke(border-.118*braid,.019)+stroke(border+.118*braid,.019)+stroke(abs(border)-.234,.028);
  float gilt=clamp(brass+star+stroke(radius-.318,.039),0.,1.)*fade*.78;
  float deep=max(1.-smoothstep(.142,.26,abs(border)),1.-smoothstep(2.34,2.413,radius));
  outgoingLight*=mix(vec3(.77,.93,1.),vec3(.184,.549,.73),deep);
  outgoingLight+=vec3(.029,.091,.111)*rose;
  vec3 brassTint=vec3(.693,.302,.073);
  outgoingLight=mix(outgoingLight,brassTint*(.75+.38*cos(d*.611)+.311*fracture)+outgoingLight*.43,gilt);
  float flare=texture2D(detail,.037*vec2(s+elapsed*.46,d+.74*elapsed)+mineral.rb*.12).r;
  float skin=pow(1.-abs(2.*flare-1.),12.);
  outgoingLight+=vec3(.06,.17,.218)*skin*(.71+power*.58);
  vec3 glintR=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
  vec3 lunar=normalize(vec3(-.225,.294,-1.));
  float sheen=dot(glintR,lunar);
  float lustre=pow(max(.0,sheen),29.)*(.78+.54*fracture)+.45*pow(max(.0,sheen),9.);
  outgoingLight+=vec3(.081,.226,.374)*lustre*(.68+.3*wet);
  outgoingLight+=vec3(.067,.118,.143)*pow(clamp(1.-dot(normal,normalize(vViewPosition)),0.,1.),3.);
  float shore=soil.y+.34-.067*sin(.778*soil.x+.278*soil.z+1.37*elapsed)-.055*sin(1.62*soil.z-.76*soil.x+1.89*elapsed);
  float tide=exp(-12.*abs(shore));
  outgoingLight+=tide*vec3(.15,.39,.43)*(.74+mineral.r+.49*fracture);
  float pathLight=stroke(radius-.17,.04)+stroke(abs(s)-2.61,.019);
  outgoingLight+=vec3(.126,.56,.591)*pathLight*fade*(.51+.49*cos(d-elapsed*2.31)+power*.46);
`,
  `
  vec3 glintR=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
  float glaze=smoothstep(-.17,.16,-mineral.r+.05*cos(d*.66+s*.82)+fracture*.42);
  float sweep=atan(glintR.x,glintR.z);
  float houses=smoothstep(.016,.11,glintR.y)*(1.-smoothstep(.32,.52,glintR.y));
  float panes=smoothstep(.06,.61,sin(sweep*47.+.82*cos(d*.26)+.37*fracture));
  float lit=pow(max(.0,cos(sweep*3.+.13)),6.);
  vec3 colour=mix(vec3(.021,.057,.074),vec3(.54,.213,.064),panes*houses*(.17+.68*lit));
  outgoingLight=outgoingLight*(1.-.13*glaze)+colour*glaze;
  float channel=abs(s)-2.42;
  float bed=1.-smoothstep(.28,.32,abs(channel));
  float amber=stroke(abs(channel)-.303,.036)+stroke(abs(channel)-.162,.014);
  float cell=fract(.62*d);
  float stripe=smoothstep(.25,.28,cell)*(1.-smoothstep(.42,.46,cell));
  float chip=stroke(channel,.044)*stripe;
  outgoingLight*=1.-.73*bed;
  outgoingLight+=fade*(vec3(.51,.21,.066)*amber+vec3(.044,.56,.76)*chip*(.36+.33*cos(1.9*d-6.*elapsed)+power));
  float wave=0.5+.5*cos(.9*d-elapsed*4.1);
  outgoingLight+=vec3(.012,.051,.084)*pow(wave,7.)*power;
`,
  `
  vec2 tip=vec2(s,d);
  float seam=abs(s-.78*sin(d*.49));
  float blade=cos(seam*2.63+d*3.66+fracture*.84);
  float vein=smoothstep(.87,1.,blade)*(1.-smoothstep(.019,1.59,seam));
  float spine=1.-smoothstep(.031,.124,seam);
  outgoingLight+=vec3(.176,.136,.013)*(spine+.37*vein)*fade;
  float shaft=texture2D(detail,vec2(tip.x*.137,tip.y*.106)-elapsed*.014).g;
  float pool=smoothstep(.533,.667,shaft);
  outgoingLight*=1.+.38*pool;
  outgoingLight+=vec3(.174,.115,.017)*pool;
`,
  `
  float powder=texture2D(detail,vec2(s*.16,d*.214)+fracture*.093).r;
  float frost=smoothstep(.548,.66,powder+.126*smoothstep(3.,6.,abs(s))-.063*exp(-s*s*.19));
  vec3 fleck=vec3(.17,.241,.32)*smoothstep(.39,.53,fracture);
  outgoingLight=mix(outgoingLight,vec3(.56,.531,.554)*(.36+.42*mineral.r)+outgoingLight*1.16+fleck,frost*.82);
  float eddy=length(vec2(s,mod(d+7.,16.)-8.));
  float scorch=power*smoothstep(.0,.75,power)*exp(-1.91*abs(eddy-2.21));
  outgoingLight+=vec3(.18,.021,.004)*scorch*(1.-frost);
`,
]
export function inlays(c, pavement, shape, motions) {
  const datum = shape.attributes.position
  const params = new Float32Array(datum.count * 2)
  for (let i = 0; i < datum.count; i++) {
    const d = 6.6 - datum.getZ(i)
    params[i * 2] = datum.getX(i) - path(c, d)
    params[i * 2 + 1] = d
  }
  shape.setAttribute("passage", new datum.constructor(params, 2))
  const old = pavement.onBeforeCompile
  const power = { value: 0 }
  pavement.customProgramCacheKey = () => "inlay" + c
  pavement.onBeforeCompile = (shader, ...rest) => {
    old(shader, ...rest)
    shader.uniforms.power = power
    shader.vertexShader =
      "attribute vec2 passage; varying vec2 station;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      station=passage;
    `,
      )
    shader.fragmentShader =
      `varying vec2 station;
      uniform float power;
      float stroke(float d,float w){return 1.-smoothstep(w,w+max(.001,fwidth(d)),abs(d));}
      ` +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
        {
          float s=station.x,d=station.y;
          float fade=1.-smoothstep(12.,37.,length(vViewPosition));
          ${patterns[c]}
        }
        #include <opaque_fragment>
      `,
      )
  }
  motions.push((g) => {
    power.value = g.active === c + 1 ? 1 : 0
  })
}
import { path } from "./lands.js"
