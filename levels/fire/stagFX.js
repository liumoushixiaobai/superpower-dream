import * as T from "three"
import { fireTime, gapWidth, shockRange, trailLife, trailRadius } from "./stag.js"
import { templeRitual } from "./ritualFX.js"

// Each sigil is a single flat disc clipped to the attack's actual radii.
// The petals stay inside the outer rim and close as the bell sounds.
function seal() {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      hole: { value: 0 },
      progress: { value: 0 },
      fire: { value: 0 },
    },
    vertexShader: `
      varying vec2 plane;
      void main() {
        plane = uv * 2. - 1.;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 plane;
      uniform float hole, progress, fire;
      void main() {
        float r = length(plane);
        if (r > 1. || r < hole) discard;
        float f = (r - hole) / (1. - hole);
        float a = atan(plane.y, plane.x);
        float petal = .44 + .26 * cos(a * 8. + progress * 1.6);
        float rim = 1. - smoothstep(.014, .035, min(f, 1. - f));
        float band = 1. - smoothstep(.012, .025, abs(f - petal));
        float wave = 1. - smoothstep(.01, .05, abs(f - 1. + progress));
        float gold = max(rim, max(wave, band * .74));
        vec3 red = mix(vec3(.64, .013, .024), vec3(1., .24, .02), fire);
        gl_FragColor = vec4(mix(red, vec3(1., .66, .14), gold),
                            min(1., .35 + progress * .25 + gold * .65 + fire * .24));
        #include <colorspace_fragment>
      }`,
  })
  const floor = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)
  return new T.Mesh(floor, material)
}

function stompWave(scene) {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      radius: { value: 0 },
      size: { value: shockRange },
      gap: { value: gapWidth / 2 },
      offset: { value: 0 },
      wind: { value: 0 },
    },
    vertexShader: `
      varying vec2 point;
      void main() {
        point = position.xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 point;
      uniform float size, offset, gap, radius, wind;
      void main() {
        float r = length(point);
        if (r > size) discard;
        float side = abs(point.x - offset);
        float d = r - radius;
        if (side <= gap) {
          float line = smoothstep(gap - .16, gap - .05, side);
          float bands = step(.79, fract((point.y + side * .6) * .6 - wind));
          gl_FragColor = vec4(mix(vec3(.01,.61,.53), vec3(.58,1.,.97), line), .54 + .36 * line + .13 * bands);
        } else {
          if (d < -1.2) discard;
          float crest = 1. - smoothstep(.06, .28, abs(d));
          float ripple = pow(.5 + .5 * cos(3. * r - wind * 12.), 12.);
          float alpha = radius > 0. ? max(crest, .85 * (1. - smoothstep(.0, 1.1, abs(d)))) : .16 + ripple * .22;
          gl_FragColor = vec4(mix(vec3(.94,.045,.015),vec3(1.,.83,.36),crest), alpha);
        }
        #include <colorspace_fragment>
      }`,
  })
  const floor = new T.PlaneGeometry(shockRange * 2, shockRange * 2).rotateX(-Math.PI / 2)
  const ring = new T.Mesh(floor, material)
  scene.add(ring)
  return (boss) => {
    const shock = boss.turn?.shock ?? boss.stag.shock
    ring.visible = !!shock
    if (!shock) {
      return
    }
    ring.position.copy(shock.center).setY(0.09)
    ring.rotation.y = Math.atan2(-shock.side.z, shock.side.x)
    material.uniforms.offset.value = shock.offset
    material.uniforms.radius.value = shock.radius
    material.uniforms.wind.value = 1 - boss.cooldown / boss.wind
  }
}

function burningTracks(scene) {
  const shape = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  const tracks = []
  return (boss) => {
    const trails = boss.stag.trails
    while (tracks.length < trails.length) {
      const material = new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          lengthM: { value: 0 },
          widthM: { value: trailRadius },
          age: { value: 0 },
        },
        vertexShader: `
          varying vec2 coord;
          void main() {
            coord = position.xz;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
          }`,
        fragmentShader: `
          varying vec2 coord;
          uniform float lengthM, widthM, age;
          void main() {
            float along = coord.y * (lengthM + 2. * widthM);
            float edge = max(0., abs(along) - lengthM * .5);
            float d = length(vec2(coord.x * 2. * widthM, edge)) / widthM;
            if (d > 1.) discard;
            float streak = sin(along * 5. + sin(coord.x * 32. + age * 8.));
            float fire = smoothstep(.1, 1., d + streak * .15);
            vec3 color = mix(vec3(.17,.005,.009), vec3(1.,.39,.028), fire);
            gl_FragColor = vec4(color, .96 - .52 * smoothstep(.83, 1., age));
            #include <colorspace_fragment>
          }`,
      })
      const mesh = new T.Mesh(shape, material)
      scene.add(mesh)
      tracks.push(mesh)
    }
    for (const [i, track] of tracks.entries()) {
      const trail = trails[i]
      track.visible = !!trail
      if (!trail) {
        continue
      }
      const { start, direction, length, life } = trail
      track.position.copy(start).addScaledVector(direction, length / 2).setY(0.072)
      track.rotation.y = Math.atan2(direction.x, direction.z)
      track.scale.set(trailRadius * 2, 1, length + trailRadius * 2)
      track.material.uniforms.lengthM.value = length
      track.material.uniforms.age.value = 1 - life / trailLife
    }
  }
}

export function stagEffects(scene) {
  const battle = new T.Group()
  const shock = stompWave(battle)
  const tracks = burningTracks(battle)
  const ritual = templeRitual(battle)
  scene.add(battle)
  const root = new T.Group()
  const mark = seal()
  const count = MOBILE ? 36 : 72
  const fire = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ transparent: true, depthWrite: false }),
    count,
  )
  const pose = new T.Object3D()
  const color = new T.Color()
  for (let i = 0; i < fire.count; i++) {
    fire.setColorAt(i, color.setHex(i % 3 === 0 ? 0xffefae : 0xff5314))
  }
  fire.frustumCulled = false
  root.add(mark, fire)
  battle.add(root)

  return (game, reduced) => {
    const boss = game.boss
    battle.visible = !!boss?.stag && !game.shrine.match
    if (!battle.visible) {
      return
    }
    shock(boss)
    tracks(boss)
    ritual(game, boss, reduced)
    const turn = boss.turn
    root.visible = !!turn?.zone
    if (!root.visible) {
      return
    }
    const erupted = turn.phase === "recover"
    const remaining = Math.max(0, turn.until - game.time)
    const progress = 1 - remaining / (erupted ? fireTime : boss.wind)
    fire.visible = erupted
    const { center, outer, inner } = turn.zone
    mark.position.set(center.x, 0.077, center.z)
    mark.scale.set(outer, 1, outer)
    const uniforms = mark.material.uniforms
    uniforms.hole.value = inner / outer
    uniforms.progress.value = erupted ? 1 : progress
    uniforms.fire.value = erupted ? 1 - progress : 0
    if (!erupted) {
      return
    }
    const rise = Math.sin(progress * Math.PI)
    for (let i = 0; i < count; i++) {
      const angle = i * 2.39996
      const radius = inner + (outer - inner) * Math.sqrt((i + 1) / count)
      const height = (reduced ? 0.55 : 2.4) * rise * (1 + 0.44 * Math.sin(i * 7))
      pose.position.set(center.x + Math.cos(angle) * radius, height * 0.5, center.z + Math.sin(angle) * radius)
      pose.rotation.set(0, angle, 0.14 * Math.sin(i + 5 * progress))
      pose.scale.set(0.19, height * 0.66, 0.19)
      pose.updateMatrix()
      fire.setMatrixAt(i, pose.matrix)
    }
    fire.material.opacity = 1 - progress
    fire.instanceMatrix.needsUpdate = true
  }
}
