// Reflect the real geometry about sea level. An oblique near plane clips
// all submerged geometry, including the reverse side of the playable bank.
import * as T from "three"
import { V } from "./workshop.js"
import { prefs } from "./ui.js"
import { colors } from "./lands.js"
import { mirrorJoints } from "./mirrorSelf.js"

// A local reflection probe, separate from the planar ocean pass. Rotate
// through the six faces instead of rendering six more views per frame.
function faceProbe(scene, portal) {
  const target = new T.WebGLCubeRenderTarget(MOBILE ? 64 : 128, {
    generateMipmaps: false,
    minFilter: T.LinearFilter,
  })
  const eye = new T.CubeCamera(0.14, 200, target)
  const order = [4, 0, 1, 2, 5, 3]
  const direction = V(),
    center = V()
  let actor,
    frame = 0,
    phase = 0
  function refresh(renderer, camera, game, quiet) {
    const rig = game.mirrorVisible ? portal : mirrorJoints.get(game.boss)
    if (!rig || !rig.root.visible || !rig.mask.parent) return
    if (actor !== rig) {
      actor = rig
      frame = phase = 0
      rig.mask.material.uniforms.live.value = 0
    }
    const uniforms = rig.mask.material.uniforms
    if (frame++ % (MOBILE || quiet ? 3 : 2)) return
    rig.mask.getWorldPosition(center)
    camera.getWorldDirection(direction)
    if (center.sub(camera.position).dot(direction) < 0) return
    if (!phase) {
      rig.mask.getWorldPosition(eye.position)
      if (eye.coordinateSystem !== renderer.coordinateSystem) {
        eye.coordinateSystem = renderer.coordinateSystem
        eye.updateCoordinateSystem()
      }
      eye.updateMatrixWorld(true)
    }
    const face = order[phase]
    const rt = renderer.getRenderTarget(),
      auto = renderer.shadowMap.autoUpdate
    try {
      rig.root.visible = false
      renderer.shadowMap.autoUpdate = false
      renderer.setRenderTarget(target, face)
      renderer.clear()
      renderer.render(scene, eye.children[face])
    } finally {
      rig.root.visible = true
      renderer.shadowMap.autoUpdate = auto
      renderer.setRenderTarget(rt)
    }
    phase = (phase + 1) % 6
    if (!phase) {
      uniforms.probe.value = target.texture
      uniforms.live.value = 1
    }
  }
  return { refresh, dispose: () => target.dispose() }
}

export function lookingGlass({ root, scene, clouds, motions, contacts, portal, waterX = 0, waterZ = -35, waterLevel = 0 }) {
  const mask = faceProbe(scene, portal)
  const camera = new T.PerspectiveCamera(),
    target = new T.WebGLRenderTarget(2, 2)
  const P = new T.Matrix4(),
    flip = V(),
    focus = V(),
    screen = new T.Vector2(),
    clip = new T.Vector4(),
    q = new T.Vector4()
  const material = new T.ShaderMaterial({
    uniforms: {
      contacts: { value: contacts },
      P: { value: P },
      split: { value: 0 },
      reflection: { value: target.texture },
      map0: { value: clouds },
      time: { value: 0 },
      charge: { value: 0 },
      color: { value: new T.Color(0x79e8ff) },
      hit: { value: new T.Vector3() },
      wind: { value: 0 },
      glint: { value: 0 },
      activity: { value: 0 },
      center: { value: new T.Vector3() },
      exposure: { value: 1 },
    },
    vertexShader: `
      varying vec3 world;
      varying vec4 rp;
      uniform mat4 P;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        rp=P*vec4(world,1.);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader: `
      varying vec3 world;
      varying vec4 rp;
      uniform sampler2D reflection,map0;
      uniform float split,time,wind,charge,glint,activity,exposure;
      uniform vec3 color,center,hit;uniform vec4 contacts[6];
      float ripple(vec2 x,float t){
        float r=length(x);
        float wave=cos(r*13.-t*6.);
        return smoothstep(.91,1.,wave)*exp(-r*1.15)*smoothstep(.14,.36,r);
      }
      void main(){
        vec3 ray=world-cameraPosition;float d=max(length(ray),.001);
        ray/=d;
        vec2 uv=world.xz;
        vec2 rippleA=texture2D(map0,uv*.114+time*vec2(.008,-.04)).gb-.5;
        vec2 rippleB=texture2D(map0,uv*.46+vec2(-.014,.027)*time+rippleA*.04).rg-.5;
        float ridge=sin(uv.y*11.+rippleA.x*21.+uv.x*2.3+time)*.42;
        vec2 v=rippleA+.38*rippleB+vec2(.017,.038)*ridge;
        float tiny=ripple(uv-cameraPosition.xz,time)*(1.-smoothstep(1.8,3.8,cameraPosition.y));
        float ring=length(uv-hit.xz)-max(0.,2.3*wind);
        float spiral=sin(3.*ring-11.*v.x)*exp(-4.*abs(ring))*(1.-smoothstep(.54,1.45,wind));
        vec2 displace=(v*vec2(.010,.022)+vec2(.004,.023)*spiral)*min(1.,17./d);
        vec2 r=.5+.5*rp.xy/rp.w;
        r.x+=split*.016*sign(sin(uv.y*12.));
        float fres=pow(1.-abs(ray.y),2.7);
        vec3 ground=mix(vec3(.011,.091,.132),vec3(.047,.37,.38),clamp(-ray.y+v.x,0.,1.));
        vec3 mirror=texture2D(reflection,clamp(r+displace,.002,.998)).rgb;
        vec3 normal=normalize(vec3(v.x*.21,1.,v.y*.54));
        vec3 bounce=reflect(ray,normal);
        float shine=pow(max(0.,dot(bounce,normalize(vec3(-.11,.23,-1.)))),150.);
        float air=1.-smoothstep(46.,118.,d);
        float grit=texture2D(map0,uv*.6+v*.19).r;
        float sand=cos(36.*grit+v.x*5.);
        float line=1.-smoothstep(.0,.26+fwidth(sand),abs(sand));
        ground+=vec3(.44,.52,.46)*(.23*line+.31*grit-.12)+color*charge*.1;
        vec3 dye=mix(ground,mirror*vec3(.69,.86,1.06),clamp(.54+fres*.4+.31*rippleB.x,0.,1.));
        dye+=shine*vec3(1.,.58,.25)*(.48+glint*.47);
        dye+=color*(.78*abs(spiral)+.88*tiny+.16*activity*ripple(uv-center.xz,time*1.31));
        float contact=0.;
        for(int j=0;j<6;j++){
          vec2 x=uv-contacts[j].xy;
          contact=max(contact,contacts[j].w/(1.+dot(x,x)*contacts[j].z));
        }
        dye*=1.-contact*.72;
        dye=mix(vec3(.44,.36,.46),dye,air);
        gl_FragColor=vec4(dye*exposure,1.);
        #include <colorspace_fragment>
      }`,
  })
  const surface = new T.Mesh(new T.PlaneGeometry(298, 298), material)
  surface.rotation.x = -Math.PI * 0.5
  surface.position.set(waterX, waterLevel, waterZ)
  surface.renderOrder = 1
  root.add(surface)
  const u = material.uniforms
  let previous,
    epoch = -1,
    frame = 0
  motions.push((g) => {
    if (previous !== g || epoch !== g.worldEpoch) {
      u.hit.value.copy(g.worldOwner === "rival" && g.boss ? g.boss.p : g.eye)
      previous = g
      epoch = g.worldEpoch
    }
    const actor = g.boss || g.enemies.find((e) => e.health)
    if (actor) u.center.value.copy(actor.p)
    u.activity.value = actor ? 1 : 0
    u.wind.value = g.active || g.worldEpoch ? g.worldAge : 8
    u.split.value =
      !prefs.reduce && !prefs.quiet && g.worldOwner === "rival" ? Math.max(0, 1 - 5 * g.worldAge) : 0
    u.time.value = g.sceneryTime
    u.color.value.set(colors[g.active || 1])
    u.glint.value = g.passed ? 1 : 0
    u.charge.value = g.active ? 0.9 : 0.21
  })
  const plane = new T.Plane()
  return {
    reflect(renderer, cam, g, quiet) {
      mask.refresh(renderer, cam, g, quiet)
      renderer.getDrawingBufferSize(screen)
      const ratio = Math.min(MOBILE ? 0.45 : 0.6, (MOBILE ? 650 : 1220) / screen.x)
      const w = Math.floor(screen.x * ratio),
        h = Math.floor(screen.y * ratio)
      if (w === target.width && h === target.height && (MOBILE || prefs.resolution <= 70) && ++frame % 2)
        return
      target.setSize(Math.max(2, w), Math.max(2, h))
      camera.position.copy(cam.position)
      camera.position.y = 2 * waterLevel - cam.position.y
      flip.set(0, 0, -1).applyQuaternion(cam.quaternion)
      flip.y *= -1
      focus.copy(camera.position).add(flip)
      camera.up.set(0, 1, 0).applyQuaternion(cam.quaternion)
      camera.up.y *= -1
      camera.lookAt(focus)
      camera.updateMatrixWorld(true)
      camera.projectionMatrix.copy(cam.projectionMatrix)
      plane.setComponents(0, 1, 0, -waterLevel).applyMatrix4(camera.matrixWorldInverse)
      clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant)
      const e = camera.projectionMatrix.elements
      q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14])
      clip.multiplyScalar(2 / clip.dot(q))
      e[2] = clip.x
      e[6] = clip.y
      e[10] = clip.z + 1 - 0.00001
      e[14] = clip.w
      P.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      const oldTarget = renderer.getRenderTarget(),
        auto = renderer.shadowMap.autoUpdate
      try {
        surface.visible = false
        renderer.shadowMap.autoUpdate = false
        renderer.setRenderTarget(target)
        renderer.clear()
        renderer.render(scene, camera)
      } finally {
        renderer.setRenderTarget(oldTarget)
        renderer.shadowMap.autoUpdate = auto
        surface.visible = true
      }
    },
    dispose() {
      mask.dispose()
      target.dispose()
    },
  }
}
