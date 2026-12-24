import * as T from "three"
import { contestStage, placeEnemy } from "../../src/visual.js"
import { mirrorSelf } from "../../src/mirrorSelf.js"
import { fighters, sculpt } from "../actors.js"
import { buildGround } from "./model.js"
import { floorAt, paths, zones } from "./level.js"

function horizon(scene) {
  const sky = new T.Mesh(
    new T.SphereGeometry(196, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 ray;
    void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 ray;
    void main(){
      vec3 dir=normalize(ray);
      float t=smoothstep(-.04,.5,dir.y);
      vec3 sky=mix(vec3(.84,.60,.45),vec3(.075,.195,.31),t);
      float dawn=pow(max(0.,dot(dir,normalize(vec3(1.,.06,0.)))),14.);
      gl_FragColor=vec4(sky+dawn*vec3(.56,.31,.1),1.);
      #include <colorspace_fragment>
    }`,
    }),
  )
  sky.renderOrder = -1
  const water = new T.Mesh(
    new T.PlaneGeometry(480, 480),
    new T.ShaderMaterial({
      uniforms: { clock: { value: 0 } },
      vertexShader: `varying vec3 world;
    void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
      fragmentShader: `varying vec3 world;
    uniform float clock;
    void main(){
      vec2 p=world.xz;
      float ripples=sin(2.1*p.x+clock+1.4*sin(1.3*p.y))+sin(4.3*p.x-clock*.73+sin(p.y*2.8));
      float dist=distance(cameraPosition,world);
      float shimmer=smoothstep(1.71,1.9,ripples)*(1.-smoothstep(17.,45.,dist));
      vec3 sea=mix(vec3(.015,.14,.185),vec3(.19,.48,.52),shimmer);
      gl_FragColor=vec4(mix(sea,vec3(.84,.60,.45),smoothstep(29.,124.,dist)),1.);
      #include <colorspace_fragment>
    }`,
    }),
  )
  water.rotation.x = -Math.PI / 2
  water.position.set(75, -1.3, 0)
  scene.add(sky, water)
  const rock = new T.ConeGeometry(1, 1, 6)
  const distant = new T.MeshLambertMaterial({ color: 0x748994 })
  for (let i = 0; i < 34; i++) {
    const peak = new T.Mesh(rock, distant)
    const height = 9 + Math.abs(Math.sin(i * 73)) * 27
    peak.position.set(-25 + (i % 17) * 13, -height * 0.2, (i < 17 ? -1 : 1) * (49 + Math.sin(i * 5) * 8))
    peak.scale.set(13, height, 9)
    peak.rotation.z = Math.sin(i) * 0.27
    scene.add(peak)
  }
  return (camera, time) => {
    sky.position.copy(camera.position)
    water.material.uniforms.clock.value = time
  }
}

function trail(scene) {
  const shape = new T.Shape()
  shape.moveTo(0.46, 0)
  shape.lineTo(-0.31, 0.47)
  shape.lineTo(-0.08, 0)
  shape.lineTo(-0.31, -0.47)
  shape.closePath()
  const geo = new T.ShapeGeometry(shape).rotateX(-Math.PI / 2)
  const arrow = new T.InstancedMesh(geo, new T.MeshBasicMaterial({ side: T.DoubleSide }), 140)
  const pose = new T.Object3D()
  const mint = new T.Color(0x098b8d)
  const gold = new T.Color(0xcb751b)
  let n = 0
  for (const { kind, nodes } of paths) {
    for (let j = 1; j < nodes.length; j++) {
      const [x, z] = nodes[j - 1]
      const dx = nodes[j][0] - x
      const dz = nodes[j][1] - z
      const length = Math.hypot(dx, dz)
      for (let along = 1.3; along < length; along += 3.5) {
        const u = x + (along * dx) / length
        const v = z + (along * dz) / length
        pose.position.set(u, floorAt(u, v) + 0.073, v)
        const slope = floorAt(u + (0.12 * dx) / length, v + (0.12 * dz) / length) - floorAt(u, v)
        pose.rotation.set(0, Math.atan2(-dz, dx), Math.atan2(slope, 0.12), "YXZ")
        pose.updateMatrix()
        arrow.setMatrixAt(n, pose.matrix)
        arrow.setColorAt(n, kind === "high" || kind === "flank" ? gold : mint)
        n++
      }
    }
  }
  arrow.count = n
  scene.add(arrow)
}

export function buildScene(scene) {
  const update = seaLayout(scene)
  const sky = horizon(scene)
  scene.fog = new T.Fog(0xffdec3, 32, 107)
  const light = new T.DirectionalLight(0xffdfb2, 2.18)
  light.castShadow = true
  light.shadow.mapSize.set(2048, 2048)
  Object.assign(light.shadow.camera, { left: -36, right: 36, top: 31, bottom: -31, near: 0.1, far: 120 })
  light.shadow.normalBias = 0.028
  light.shadow.bias = -0.00018
  scene.add(light, light.target, new T.HemisphereLight(0xdaf2ff, 0xb5c3cf, 1.72))
  return (game, camera, mode) => {
    sky(camera, game.sceneryTime)
    const center = mode === "title" ? zones[game.beat].x : game.d
    light.position.set(center + 27, 43, -23)
    light.target.position.set(center, 0, 0)
    update(game, camera, mode)
  }
}

export function seaLayout(scene, pavement) {
  const { portals, disc } = buildGround(scene, pavement)
  disc.material = disc.material.clone()
  trail(scene)
  const gate = new T.Mesh(
    new T.BoxGeometry(0.06, 1, 1),
    new T.MeshBasicMaterial({ color: 0xe98b34, transparent: true, opacity: 0.32, depthWrite: false }),
  )
  scene.add(gate)
  return (game, camera, mode) => {
    portals.visible = mode !== "overview"
    const dawn = game.beat === 3 && game.intermission ? T.MathUtils.smoothstep(game.d, 111, 140) : 0
    disc.material.emissive.setRGB(dawn * 3, dawn * 1.6, dawn * 0.46)
    disc.position.y = 5.1 + dawn * 3.7
    gate.visible = mode !== "title" && !game.intermission && game.beat !== 1
    gate.position.set(game.nextGate, 0.19, 0)
    gate.scale.set(1, 0.34, [21, 0, 10, 15][game.beat])
  }
}

export function placeCamera(camera, game, mode) {
  if (mode === "title") {
    const views = [
      [-3, 10.5, 9, 17, 1, -6],
      [18, 22, 13, 48, 1, -13],
      [54, 16, 20, 78, 1, -8],
      [111, 6, 7, 121, 1, -7],
    ]
    const [x, y, z, a, b, c] = views[game.beat]
    camera.position.set(x, y, z)
    camera.lookAt(a, b, c)
    return
  }
  const front = game.aim.setY(0).normalize()
  const target = game.eye.clone().addScaledVector(front, 5.5)
  camera.position.copy(target).addScaledVector(front, -8.8)
  camera.position.y += Math.max(22, 14 / camera.aspect)
  camera.lookAt(target)
}

export function buildCast(scene) {
  const field = new T.Group()
  scene.add(field)
  const army = fighters(field)
  const mirror = mirrorSelf(field, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide }))
  function draw(game, mode) {
    field.visible = true
    if (mirror.root.parent !== field) {
      field.add(mirror.root)
    }
    army(game, mode, game.beat === 3 ? [] : game.enemies)
    const rival = game.boss
    mirror.root.visible = !!rival
    if (rival) {
      placeEnemy(mirror.root, rival, game.eye, game.timing, false)
      mirror.hitLight.setScalar(game.timing.now - rival.hitAt < 0.085 ? 0.32 : 0)
      mirror.update(game, rival)
    }
  }

  const stage = contestStage()
  const cast = new T.Group()
  scene.add(cast)
  const puppets = []
  const guest = sculpt("lancer")
  draw.drawContest = (game, renderer, camera, reduce) => {
    field.visible = false
    cast.visible = true
    mirror.root.visible = false
    const match = game.shrine.match
    camera.zoom = Math.min(1, camera.aspect / 0.95)
    camera.updateProjectionMatrix()
    stage.update(match, camera, game.eye, game.time, reduce)
    while (puppets.length < match.rivals.length) {
      const puppet = guest.clone()
      puppets.push(puppet)
      cast.add(puppet)
    }
    for (const [index, puppet] of puppets.entries()) {
      const rival = match.rivals[index]
      puppet.visible = !!rival && !rival.out
      if (!puppet.visible) {
        continue
      }
      const actor = game.enemies[rival.index]
      if (actor.boss) {
        puppet.visible = false
        if (mirror.root.parent !== cast) {
          cast.add(mirror.root)
        }
        mirror.root.visible = !rival.out
        stage.placeRival(mirror.root, rival, 0.98)
        mirror.update(game, actor, 0, rival.index, rival)
      } else {
        puppet.scale.setScalar(0.54)
        stage.placeRival(puppet, rival, 0)
      }
    }
    stage.render(renderer, scene, camera, cast)
    cast.visible = false
  }
  return draw
}
