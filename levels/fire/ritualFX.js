import * as T from "three"
import { zAt } from "../../src/lands.js"
import { maxCrowd } from "./level.js"
import { collapseTime } from "./stag.js"

function coreModel() {
  const core = new T.Group()
  const ruby = new T.Mesh(
    new T.IcosahedronGeometry(0.76, 1),
    new T.MeshStandardMaterial({ color: 0xd31d16, emissive: 0xb22209, flatShading: true }),
  )
  const cage = new T.Mesh(
    new T.IcosahedronGeometry(0.79),
    new T.MeshBasicMaterial({ color: 0xffe695, wireframe: true }),
  )
  const ring = new T.TorusGeometry(0.98, 0.035, 5, 42)
  const light = new T.MeshBasicMaterial({ color: 0xffbe46 })
  const first = new T.Mesh(ring, light)
  const second = new T.Mesh(ring, light)
  core.add(ruby, cage, first, second)
  return {
    core,
    animate(boss, time, quiet) {
      const pulse = Math.max(0, boss.stag.pulse / (0.23 + boss.stag.remaining * 0.07))
      const beat = Math.min(1, pulse) ** 5
      core.position.copy(boss.p)
      core.scale.setScalar(0.93 + (quiet ? 0 : 0.13 * beat))
      ruby.material.emissive.setHex(boss.hurt > 0.5 ? 0xffd889 : 0xbd2206)
      ruby.rotation.y = time
      cage.rotation.set(time * 0.47, -time, 0.2)
      first.rotation.set(0.35, time * 1.2, 0)
      second.rotation.set(-time * 0.83, 0.57, 0)
    },
  }
}

function sealEntrance(group) {
  const scroll = new T.Mesh(
    new T.PlaneGeometry(10, 4.7),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `
        varying vec2 v;
        void main(){
          v = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: `
        varying vec2 v;
        void main(){
          vec2 q = abs(fract(v * vec2(9., 4.)) - .5);
          float crossbar = step(.45, max(q.x,q.y));
          float gold = 1. - smoothstep(.015,.04,abs(q.x + q.y - .37));
          vec3 color = mix(vec3(.32,.005,.015),vec3(1.,.52,.04),gold);
          gl_FragColor = vec4(color, min(1., .43 + .41 * crossbar + .38 * gold));
          #include <colorspace_fragment>
        }`,
    }),
  )
  scroll.position.set(0, 2.35, zAt(62.9))
  group.add(scroll)
}

// Share one pool for antler flames, converging embers and the ash cloud.
// The core occupies the same point that bullets, melee and spells target.
export function templeRitual(group) {
  const heart = coreModel()
  group.add(heart.core)
  sealEntrance(group)
  const shards = MOBILE ? 54 : 104
  const sparks = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ depthWrite: false, transparent: true }),
    shards + maxCrowd * 5,
  )
  const pose = new T.Object3D()
  const tint = new T.Color()
  sparks.frustumCulled = false
  group.add(sparks)
  function ember(x, y, z, width, height, color, tilt) {
    pose.position.set(x, y, z)
    pose.scale.set(width, height, width)
    pose.rotation.set(0, y + z, tilt)
    pose.updateMatrix()
    sparks.setColorAt(sparks.count, tint.setHex(color))
    sparks.setMatrixAt(sparks.count++, pose.matrix)
  }

  return (game, boss, quiet) => {
    const stag = boss.stag
    const time = game.time
    const p = boss.p
    heart.core.visible = stag.form === "core"
    if (heart.core.visible) {
      heart.animate(boss, time, quiet)
    }
    sparks.count = 0
    sparks.material.opacity = quiet ? 0.57 : 0.93
    const count = quiet ? Math.floor(shards / 2) : shards
    if (stag.rebirth) {
      const ash = stag.form === "ashes"
      const spread = ash ? 1 - stag.remaining / collapseTime : stag.remaining / 8
      for (let i = 0; i < count; i++) {
        const u = (i * 0.613 + time * 0.6) % 1
        const angle = i * 2.39996 + time * (0.6 + i % 3 * 0.23)
        const radius = ash ? 0.6 + u * spread * 3.6 : 0.62 + u * (0.83 + 2.6 * spread)
        const y = ash ? 0.18 + 4.2 * u * spread : p.y + (1.18 - u * 2) * radius * 0.61
        const color = ash && i % 3 ? 0x56323c : 0xffbf47
        ember(p.x + radius * Math.cos(angle), y, p.z + radius * Math.sin(angle), 0.055, 0.13, color, angle)
      }
    } else if (boss.phase === 2) {
      const c = Math.cos(stag.facing)
      const s = Math.sin(stag.facing)
      for (let i = 0; i < count; i++) {
        const u = (time * 1.2 + i * 0.612) % 1
        const side = i % 2 ? 1 : -1
        const x = side * (0.55 + (i % 7) * 0.24 + u * 0.19)
        const z = 0.97 + Math.sin(i) * 0.24
        const y = p.y + 2.4 + Math.abs(x) * 0.74 + u - stag.drop
        const color = i % 3 ? 0xfff3bf : 0xff6025
        ember(p.x + x * c + z * s, y, p.z + z * c - x * s, 0.1 * (1 - u), 0.29 * (1 - u), color, -side * 0.22)
      }
    }
    if (heart.core.visible || boss.turn?.kind === "summon") {
      for (const guard of game.enemies) {
        if (guard.boss || !guard.health) {
          continue
        }
        for (let i = 0; i < 5; i++) {
          const u = (i * 0.2 + time * 0.72) % 1
          const x = T.MathUtils.lerp(guard.p.x, p.x, u)
          const z = T.MathUtils.lerp(guard.p.z, p.z, u)
          const y = T.MathUtils.lerp(guard.p.y, p.y, u) + Math.sin(u * Math.PI)
          ember(x, y, z, 0.075, 0.14, stag.purple ? 0xda84ff : 0xff832d, u * 3)
        }
      }
    }
    sparks.visible = sparks.count > 0
    if (sparks.visible) {
      sparks.instanceMatrix.needsUpdate = true
      sparks.instanceColor.needsUpdate = true
    }
  }
}
