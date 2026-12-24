// Articulated hands and mechanical pistol from the nested offline game. Motion is tied to the simulation clock.
import {
  Color,
  PointLight,
  Vector3,
  Vector4,
  MeshStandardMaterial,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  ShaderMaterial,
  CylinderGeometry,
  OctahedronGeometry,
  Scene,
  PerspectiveCamera,
  DirectionalLight,
  HemisphereLight,
  MathUtils,
} from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"
import { ZA, PA } from "./prop.js"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { CYCLE, RELOAD } from "./trial.js"
import { dreamBlade } from "./dreamBlade.js"
import { colors } from "./lands.js"
import { handParticles } from "./handParticles.js"
import { castPose } from "./fireCast.js"
import { palm } from "./palms.js"
function FE(t) {
  const A = new MeshStandardMaterial({
      color: 2568251,
      metalness: 0.52,
      roughness: 0.28,
    }),
    S = new MeshStandardMaterial({
      color: 1052439,
      roughness: 0.54,
    }),
    q = new MeshStandardMaterial({
      color: 14585147,
      metalness: 0.43,
      roughness: 0.28,
    }),
    V = new MeshStandardMaterial({
      color: 15589559,
      roughness: 0.41,
    }),
    k = new MeshBasicMaterial({
      color: 8454120,
    }),
    p = new Group()
  t.add(p)
  function U(l, Q, s, B, i, Y, x, E, M = 1.6) {
    const C = new Mesh(new RoundedBoxGeometry(Y, x, E, 2, M), Q)
    return (C.position.set(s, B, i), l.add(C), C)
  }
  U(t, S, 0, -12, 4, 34, 147, 44, 6).rotation.x = -0.16
  const I = ZA(t),
    K = ZA(t)
  ;(U(I, q, 0, -83, 15, 39, 11, 51),
    U(I, S, 0, -42, 14, 29, 82, 35),
    U(t, A, 0, -5, -50, 14, 8, 75),
    U(t, A, 0, 14, -85, 14, 44, 8),
    (U(K, q, 0, 17, -48, 9, 28, 8).rotation.x = -0.31))
  const a = {
    value: 0,
  }
  ;((V.onBeforeCompile = (l) => {
    ;((l.uniforms.chapter = a),
      (l.vertexShader =
        `varying vec3 panel;
` +
        l.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
 panel=position;`,
        )),
      (l.fragmentShader =
        `uniform float chapter; varying vec3 panel;
` +
        l.fragmentShader.replace(
          "#include <color_fragment>",
          `
    #include <color_fragment>
    vec2 p=(panel.zy+vec2(98.,-83.))/vec2(65.,14.);
    float u=p.x,v=p.y;
    float cut=abs(v+.32*sin(8.*u)-.19*cos(15.*u));
    if(chapter==1.)cut=length(vec2(fract(6.*u)-.5,abs(v)-.62));
    if(chapter==2.)cut=abs(length(vec2(fract(u*4.)-.5,v*.36))-.35);
    if(chapter==3.)cut=abs(fract(u*5.+v*.56)-.5);
    if(chapter==4.)cut=abs(abs(v)-.41-.24*sin(11.*u));
    if(chapter==5.)cut=abs(v-.53*sin(u*11.));
    if(chapter==6.)cut=abs(length(vec2(fract(u*4.)-.5,v*.56))-.23);
    float line=1.-smoothstep(.08,.08+max(.01,fwidth(cut)),cut);
    float edge=1.-smoothstep(.055,.08,abs(abs(v)-.72));
    vec2 tile=fract(vec2(7.*u,v*2.))-.5;
    float stud=1.-smoothstep(.042,.14,length(tile));
    float hatch=.075*sin(panel.y*18.+panel.z*.35)+.048*cos(panel.z*4.1);
    diffuseColor.rgb=mix(vec3(.42,.305,.166),vec3(.041,.081,.088),clamp(.62+.41*cos(4.*u)-.29*v+hatch,0.,1.));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.96,.63,.22),clamp(.82*line+edge+.73*stud,0.,1.));
   `,
        )))
  }),
    U(t, A, 0, 44, -60, 42, 26, 191, 4),
    U(t, q, 0, 37, -96, 34, 8, 91),
    U(p, A, 0, 80, -84, 49, 54, 247, 7),
    U(p, S, 0, 107, -84, 25, 6, 222),
    U(p, q, 0, 106, -191, 46, 4, 12),
    U(p, q, 0, 81, -168, 51, 53, 9),
    U(p, A, 0, 116, -192, 6, 16, 9),
    U(p, k, 0, 119, -187, 4, 7, 2))
  for (const l of [-1, 1]) {
    ;(U(p, V, l * 24, 83, -98, 4, 29, 131), U(p, q, l * 25, 65, -92, 3, 3, 142))
    for (let Q = 0; Q < 6; Q++) U(p, S, 25 * l, 83, -20 + Q * 8, 4, 34, 4).rotation.x = -0.26
    ;(U(p, q, 14 * l, 111, 24, 12, 14, 14),
      U(p, k, 14 * l, 112, 32, 6, 4, 2),
      (U(p, S, 27 * l, 83, -77, 4, 21, 21).rotation.x = 0.785),
      (U(p, q, 29 * l, 83, -77, 3, 13, 13).rotation.x = 0.785))
  }
  for (const [l, Q, s] of [
    [17, -215, S],
    [18, -222, q],
    [13, -224, S],
    [16, 40, q],
    [13, 43, S],
  ]) {
    const B = new Mesh(new CylinderGeometry(l, l, 8, 24), s)
    ;(B.position.set(0, 81, Q), (B.rotation.x = Math.PI / 2), p.add(B))
  }
  U(p, k, 0, 81, 48, 10, 10, 1).rotation.z = Math.PI / 4
  for (const l of [t, p, I])
    for (const Q of [V, q, A, S, k]) {
      const s = l.children.filter((i) => i instanceof Mesh && i.material === Q)
      if (s.length < 2) continue
      const B = mergeGeometries(
        s.map(
          (i) => (
            i.updateMatrix(),
            (i.geometry.index ? i.geometry.toNonIndexed() : i.geometry.clone()).applyMatrix4(i.matrix)
          ),
        ),
      )
      if (B) {
        for (const i of s) (l.remove(i), i.geometry.dispose())
        l.add(new Mesh(B, Q))
      }
    }
  const J = new Group()
  ;(J.position.set(0, 81, -225), p.add(J))
  const g = new MeshBasicMaterial({
    color: 16769426,
    toneMapped: !1,
  })
  const petals = []
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4,
      r = i ? 0.19 + 0.24 * Math.cos(i * 4.19) : 0
    const petal = new Mesh(new OctahedronGeometry(1), g)
    petal.position.z = -44
    petal.rotation.set(r * Math.cos(a), r * Math.sin(a), a)
    petal.scale.set(i ? 9 : 18, i ? 6 : 16, i ? 41 + 27 * Math.sin(i * 4.71) : 87)
    petal.updateMatrix()
    petals.push(petal.geometry.clone().applyMatrix4(petal.matrix))
  }
  J.add(new Mesh(mergeGeometries(petals), g))
  return {
    slide: p,
    flash: J,
    blue: A,
    brass: q,
    motif: a,
    inlay: k,
    magazine: I,
    trigger: K,
    emblem: a,
    ivory: V,
  }
}
// Track the rig's actual fingertip rather than anchoring a glow to screen space.
function attunement(scene, glove, prefs) {
  const magic = new Vector4(),
    tone = new Color()
  const glow = new Mesh(
    new PlaneGeometry(1, 1),
    new ShaderMaterial({
      depthWrite: false,
      transparent: true,
      blending: 2,
      uniforms: { magic: { value: magic } },
      vertexShader: `varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform vec4 magic;varying vec2 q;void main(){
      float d=dot(q,q);
      float f=max(0.,exp(-d*4.9)-.008);
      gl_FragColor=vec4(magic.rgb,magic.w*(f*.27+f*f*f*.21));
      #include <colorspace_fragment>
    }`,
    }),
  )
  scene.add(glow)
  return (game, power, snap, open) => {
    const active = game.active === power
    const hush = prefs.quiet || prefs.reduce
    const alpha =
      (active ? 0.74 : 0.49) + (hush ? 0 : 0.039 * Math.sin(game.age * 2.9)) + (hush ? 0.045 : 0.49) * snap
    const tint = open ? (game.flames.visualLevel === 2 ? 0xfffdf6 : 0xd68aff) : colors[power]
    tone.set(tint)
    const illumination = alpha * (1 - (game.flames.visualLevel === 2 ? 0.88 : 0.27) * open)
    magic.set(tone.r, tone.g, tone.b, illumination)
    const fall = MathUtils.smoothstep(game.timing.shift?.rival ? Infinity : game.timing.gestureAge, 0, 0.052)
    const release = MathUtils.smoothstep(
      game.timing.shift?.rival ? Infinity : game.timing.gestureAge,
      0.092,
      0.265,
    )
    glove.bend(fall * (1 - release), tint, illumination, open, game.flames.visualLevel === 1)
    glow.position.copy(glove.beacon)
    glow.scale.setScalar((0.131 + snap * 0.028) * Math.min(1, glove.root.scale.y / 0.0013))
  }
}
function viewmodel(prefs) {
  const t = new Scene(),
    A = new PerspectiveCamera(58, 1, 0.01, 3),
    S = palm(t, true),
    q = palm(t, false),
    V = ZA(q.root),
    k = FE(V),
    blade = dreamBlade(t, q, V),
    imbue = attunement(t, S, prefs),
    p = new DirectionalLight(16766879, 3.5)
  const light = new PointLight(0xffbe67, 0, 0.79)
  const smoke = new Mesh(
    new PlaneGeometry(1, 1),
    new ShaderMaterial({
      uniforms: { age: { value: 0 } },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 q;uniform float age;void main(){
       float x=q.x+.24*sin(6.*q.y-11.*age)+.13*cos(11.*q.y+age*5.);
       float alpha=exp(-11.*x*x-4.*q.y*q.y)*.29*(1.-age);
       gl_FragColor=vec4(.77,.86,.91,alpha);}`,
    }),
  )
  t.add(light, smoke)
  const muzzle = new Vector3()
  p.position.set(-1, 3, 1)
  const U = new DirectionalLight(16426586, 4.6)
  ;(U.position.set(1, 1, -1), t.add(S.root, q.root, p, U, new HemisphereLight(16773339, 12827082, 1.8)))
  const particles = handParticles(t)
  return (B, i, Y) => {
    ;((A.aspect = Y), A.updateProjectionMatrix())
    const x = Math.min(1, Y / 1.32),
      E = Math.min(1.26, Y * 0.65),
      M = 0.003 * Math.sin(i.time * 2) + 0.006 * Math.sin(i.gait),
      C = Math.pow(Math.min(1, i.cooldown / CYCLE), 3),
      c = Math.sin((i.reload / RELOAD) * Math.PI)
    ;(q.root.scale.setScalar(0.00118 * x),
      q.root.position.set(0.228 * E - 0.036 * c, -0.202 + M + 0.094 * c, -0.462 + 0.049 * C - 0.048 * c),
      q.root.rotation.set(0.084 + C * 0.34 - 0.29 * c, 0.24 + 0.19 * c, 0.02 + c * 0.69),
      q.bend(C),
      (k.emblem.value = i.chapter),
      (k.magazine.position.y = -c * 47),
      (k.trigger.position.z = 6 * C),
      k.ivory.color.setHex(
        [15068646, 16757934, 12706047, 16762174, 7665110, 16381417, 14925194][i.chapter] || PA,
      ),
      k.brass.color.setHex(i.chapter === 5 ? 15131869 : i.chapter === 2 ? 12373484 : 15249243),
      (k.slide.position.z = C * 29),
      (k.flash.visible = !prefs.quiet && C > 0.38),
      k.flash.scale.setScalar(C))
    const shot = i.timing.now - (i.shotAt ?? -10),
      visible = i.weapon === "pistol" && !prefs.quiet && !prefs.reduce
    k.flash.visible = visible && shot < 0.057
    k.flash.rotation.z = i.fired * 2.4
    k.flash.getWorldPosition(muzzle)
    light.position.copy(muzzle)
    light.intensity = visible ? 0.093 * Math.max(0, 1 - shot / 0.087) : 0
    smoke.visible = visible && shot > 0.034 && shot < 0.244
    if (smoke.visible) {
      const u = shot / 0.244
      smoke.position.copy(muzzle)
      smoke.position.y += 0.062 * u
      smoke.position.z -= 0.071 * u
      smoke.scale.set(0.055 + 0.089 * u, 0.071 + 0.133 * u, 1)
      smoke.material.uniforms.age.value = u
    }
    blade(i, Y, M, prefs.quiet || prefs.reduce)
    const o = i.timing.shift?.rival ? Infinity : i.timing.gestureAge,
      r = Math.max(0, 1 - o / 0.24),
      W = Math.sin(r * Math.PI)
    ;(S.root.scale.set(0.0013 * x, 0.0013 * x, 0.0013 * x),
      S.root.position.set(-0.25 * E + 0.039 * W, -0.152 + M + W * 0.065, -0.43),
      S.root.rotation.set(0.035 - 0.19 * W, 0.52 - 0.33 * W, 0.36 + 0.14 * W))
    if (i.weapon === "blade" && i.blade?.attacking) {
      const brace = Math.sin(Math.PI * i.blade.progress)
      S.root.position.y -= 0.083 * brace
      S.root.position.x -= 0.068 * brace
      S.root.rotation.z -= brace * 0.43
    }
    const Z = (i.timing.switching && !i.timing.shift?.rival && i.timing.shift?.destination) || i.selected || 1
    const wave = i.fire && !i.timing.switching && i.flames.wave
    const open = wave ? castPose(S.root, wave, E) : 0
    imbue(i, Z, W, open)
    particles(i, A, muzzle, shot, visible, S.beacon, Z, o, prefs.quiet || prefs.reduce)
    ;(k.blue.color.setHex([0x254859, 0x203344, 0x273f35, 0x451c20, 0x28244b][i.chapter] || 2111052),
      k.blue.emissive
        .setHex(i.flames.visualLevel === 2 ? 0xfffdf6 : i.flames.visualLevel ? 11748095 : 16728334)
        .multiplyScalar(i.fire ? i.flames.visualHeat * 0.005 : 0),
      (k.motif.value = i.chapter),
      k.inlay.color.set(colors[i.active || 1]))
    ;(U.color.set(colors[i.active || i.accent]), B.clearDepth(), B.render(t, A))
  }
}
export { viewmodel }
