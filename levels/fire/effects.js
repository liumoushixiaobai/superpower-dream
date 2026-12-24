import * as T from "three"
import { zAt } from "../../src/lands.js"
import { edgeAt, maxCrowd } from "./level.js"

function stencil(geometry, color) {
  const mesh = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      color,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  )
  mesh.rotation.x = -Math.PI / 2
  return mesh
}

function exitMarks(scene) {
  const latch = new T.Mesh(new T.BoxGeometry(1, 0.17, 0.24), new T.MeshBasicMaterial({ color: 0xf34921 }))
  const way = new T.Group()
  const teal = new T.MeshBasicMaterial({ color: 0x13887b })
  for (let i = 0; i < 4; i++) {
    for (const side of [-1, 1]) {
      const arrow = new T.Mesh(new T.BoxGeometry(1.61, 0.032, 0.34), teal)
      arrow.position.set(side * 0.65, 0.045, 2.4 - i * 1.8)
      arrow.rotation.y = -side * 0.57
      way.add(arrow)
    }
  }
  scene.add(latch, way)
  return (game, play) => {
    const d = game.section.gate
    latch.visible = play && !game.intermission
    latch.position.set((edgeAt(d, 1) + edgeAt(d, -1)) / 2, 0.1, zAt(d))
    latch.scale.x = edgeAt(d, 1) - edgeAt(d, -1)
    way.visible = play && !!game.intermission
    way.position.z = zAt(d)
  }
}

function sparks(scene) {
  const count = 248
  const mesh = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ transparent: true, depthWrite: false }),
    count,
  )
  const pose = new T.Object3D()
  const hue = new T.Color()
  mesh.frustumCulled = false
  scene.add(mesh)
  return (blast, time) => {
    mesh.visible = !!blast && time < 1.18
    if (!mesh.visible) {
      return
    }
    const wave = blast.wave
    const white = wave.skill.level === 2
    mesh.material.opacity = 1 - T.MathUtils.smoothstep(time, 0.45, 1.18)
    for (let i = 0; i < count; i++) {
      const t = Math.max(0, time - (i % 9) * 0.012)
      const angle = wave.yaw + Math.sin(i * 63.2) * wave.skill.angle * 0.5
      const height = 5.1 + (i % 17) * 0.68
      const spread = wave.skill.radius * (0.1 + (i % 19) / 21)
      const radius = spread * (1 - Math.exp(-t * 7))
      pose.position.set(
        wave.center.x - Math.sin(angle) * radius,
        0.22 + height * t - 9 * t * t,
        wave.center.z - Math.cos(angle) * radius,
      )
      pose.rotation.set(t * 4 + i, angle, t * 6.5 + i * 0.83)
      pose.scale.set(0.064, 0.08 + (i % 5) * 0.094, 0.062)
      pose.updateMatrix()
      mesh.setMatrixAt(i, pose.matrix)
      const accent = white ? 0xff6921 : 0x9c40ff
      mesh.setColorAt(i, hue.setHex(i % 3 === 0 ? 0xffed95 : accent))
    }
    mesh.instanceMatrix.needsUpdate = true
    mesh.instanceColor.needsUpdate = true
  }
}

export function flameEffects(scene) {
  const exits = exitMarks(scene)
  const spray = sparks(scene)
  const ring = stencil(new T.RingGeometry(0.928, 0.963, 80), 0xf5591a)
  const impact = stencil(new T.RingGeometry(0.89, 1, 80), 0xff862e)
  const flash = stencil(new T.CircleGeometry(1, 80), 0xffb237)
  const ember = new T.Color(0x812510)
  const marks = new T.InstancedMesh(
    new T.RingGeometry(0.47, 0.61, 20).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0xffd533 }),
    maxCrowd,
  )
  const pose = new T.Matrix4()
  marks.frustumCulled = false
  scene.add(ring, impact, flash, marks)
  return (game, mode) => {
    const active = mode === "first" || mode === "overview"
    exits(game, active)
    const area = active && game.fire && game.flames.preview(game)
    ring.visible = area?.skill?.level === 2
    marks.count = 0
    if (ring.visible) {
      ring.position.set(area.center.x, 0.062, area.center.z)
      ring.scale.setScalar(area.skill.radius)
      ring.material.opacity = 0.84 + Math.sin(game.time * 8) * 0.16
    }
    if (area) {
      for (const enemy of game.enemies) {
        if (enemy.health && area.contains(enemy.p)) {
          pose.makeTranslation(enemy.p.x, 0.069, enemy.p.z)
          marks.setMatrixAt(marks.count, pose)
          marks.count++
        }
      }
      marks.instanceMatrix.needsUpdate = true
    }
    const blast = active && game.recentBlast
    const elapsed = blast ? game.age - blast.at : 0
    spray(blast, elapsed)
    impact.visible = blast?.wave?.skill.level === 2 && elapsed < 1.18
    flash.visible = impact.visible
    if (impact.visible) {
      const { center, skill } = blast.wave
      impact.position.set(center.x, 0.058, center.z)
      flash.position.set(center.x, 0.046, center.z)
      impact.scale.setScalar(skill.radius * T.MathUtils.smoothstep(elapsed, 0, 0.24))
      flash.scale.setScalar(skill.radius)
      impact.material.opacity = 1 - T.MathUtils.smoothstep(elapsed, 0.25, 1.18)
      flash.material.opacity = 0.74 * impact.material.opacity
      flash.material.color.setHex(0xffc550).lerp(ember, T.MathUtils.smoothstep(elapsed, 0.04, 0.43))
    }
  }
}
