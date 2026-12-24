import * as T from "three"
import { chainSize } from "./lightning.js"
import { chargeRadius } from "./combat.js"

export function floorMark(shape, color, opacity = 1) {
  const mat = new T.MeshBasicMaterial({
    color,
    side: T.DoubleSide,
    transparent: true,
    opacity,
    depthWrite: false,
  })
  return new T.Mesh(shape.rotateX(-Math.PI / 2), mat)
}

export function chargeLane(scene) {
  const charge = new T.Group()
  const stripe = floorMark(new T.PlaneGeometry(chargeRadius * 2, 1), 0xee3a17, 0.38)
  charge.add(stripe)
  for (const side of [-1, 1]) {
    const line = floorMark(new T.PlaneGeometry(0.09, 1), 0xf53513)
    line.position.x = side * chargeRadius
    charge.add(line)
  }
  scene.add(charge)
  const delta = new T.Vector3()
  return (game) => {
    const boss = game.boss
    charge.visible = !!boss?.turn?.end && ["windup", "charge"].includes(boss.turn.phase)
    if (charge.visible) {
      const end = boss.turn.end
      delta.subVectors(end, boss.p)
      charge.position.copy(boss.p).lerp(end, 0.5)
      charge.position.y = 0.055
      charge.scale.z = delta.length()
      charge.rotation.y = Math.atan2(delta.x, delta.z)
      stripe.material.opacity = 0.36 + 0.1 * Math.cos(game.time * 16)
    }
  }
}

// Build the jagged path once per discharge. The bright core and the softer
// blue edge share the same joints and fade without flashing the whole screen.
export function lightningTrail(scene) {
  const group = new T.Group()
  const stepCount = 10
  const shape = new T.CylinderGeometry(1, 1, 1, 5, 1, true)
  function layer(color) {
    const material = new T.MeshBasicMaterial({
      color,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    })
    const mesh = new T.InstancedMesh(shape, material, stepCount * chainSize)
    mesh.frustumCulled = false
    group.add(mesh)
    return mesh
  }
  const glow = layer(0x3197ff)
  const core = layer(0xe1ffff)
  const up = new T.Vector3(0, 1, 0)
  const pose = new T.Object3D()
  const segment = new T.Vector3()
  const end = new T.Vector3()
  const previous = new T.Vector3()
  let last
  group.visible = false
  scene.add(group)

  function trace(game, arc) {
    const start = new T.Vector3(-0.22, -0.18, -0.64)
      .applyEuler(new T.Euler(game.pitch, game.yaw, 0, "YXZ"))
      .add(game.eye)
    let index = 0
    previous.copy(start)
    for (const point of arc.points) {
      const spread = Math.min(0.23, point.distanceTo(start) * 0.04)
      for (let i = 1; i <= stepCount; i++) {
        end.lerpVectors(start, point, i / stepCount)
        if (i !== stepCount) {
          end.x += spread * Math.sin(index * 2.63 + arc.at)
          end.y += spread * Math.cos(index * 4.15)
          end.z += spread * Math.sin(index * 3.31)
        }
        segment.subVectors(end, previous)
        const length = segment.length()
        pose.position.lerpVectors(previous, end, 0.5)
        pose.quaternion.setFromUnitVectors(up, segment.normalize())
        pose.scale.set(0.022, length + 0.012, 0.022)
        pose.updateMatrix()
        core.setMatrixAt(index, pose.matrix)
        pose.scale.set(0.087, length + 0.025, 0.087)
        pose.updateMatrix()
        glow.setMatrixAt(index, pose.matrix)
        previous.copy(end)
        index++
      }
      start.copy(point)
    }
    for (const mesh of [glow, core]) {
      mesh.count = index
      mesh.instanceMatrix.needsUpdate = true
    }
  }

  return (game) => {
    const arc = game.lightning
    group.visible = !!arc && game.thunder && game.time - arc.at < 0.28
    if (!group.visible) {
      return
    }
    if (arc !== last) {
      trace(game, arc)
      last = arc
    }
    const intensity = 1 - (game.time - arc.at) / 0.28
    core.material.opacity = intensity
    glow.material.opacity = 0.45 * intensity
  }
}
