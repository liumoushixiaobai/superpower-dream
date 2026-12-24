import * as T from "three"
import { floorMark } from "../telegraph.js"
import { arcMaterial } from "./current.js"
import { lockTime, strikeRadius } from "./ray.js"

function dangerLane(parent) {
  const root = new T.Group()
  const paint = floorMark(new T.PlaneGeometry(), 0xff3824, 0.42)
  const edge = floorMark(new T.PlaneGeometry(0.1, 1), 0xffd77f)
  const opposite = edge.clone()
  const sweep = floorMark(new T.PlaneGeometry(1, 0.13), 0xfff3c4)
  root.add(paint, edge, opposite, sweep)
  parent.add(root)
  return (lane, released, progress, arc, index, pose) => {
    root.visible = !!lane
    if (!lane) {
      return
    }
    const { origin, dx, dz, length, width } = lane
    root.position.set(origin.x + dx * length / 2, 0.064, origin.z + dz * length / 2)
    root.rotation.y = Math.atan2(dx, dz)
    paint.scale.set(width, 1, length)
    paint.material.opacity = released ? 0.65 : 0.32 + 0.22 * progress
    paint.material.color.setHex(released ? 0x307cff : 0xf33124)
    edge.position.set((width - 0.1) / 2, 0.012, 0)
    opposite.position.set(-edge.position.x, 0.012, 0)
    edge.scale.z = opposite.scale.z = length
    sweep.visible = !released
    sweep.scale.x = width
    sweep.position.set(0, 0.016, length * (progress - 0.5))
    if (released) {
      pose.position.copy(root.position)
      pose.position.y = 0.55
      pose.rotation.y = Math.atan2(-dz, dx)
      pose.scale.set(length, 1.5, 1)
      pose.updateMatrix()
      arc.setMatrixAt(index, pose.matrix)
    }
  }
}

export function raySignals(scene) {
  const root = new T.Group()
  const lanes = Array.from({ length: 8 }, () => dangerLane(root))
  const arc = new T.InstancedMesh(new T.PlaneGeometry(1, 1, 64), arcMaterial(), lanes.length)
  arc.frustumCulled = false
  const pose = new T.Object3D()
  const lock = new T.Group()
  const boundary = floorMark(new T.RingGeometry(strikeRadius - 0.16, strikeRadius, 72), 0xffbc38)
  const disk = floorMark(new T.CircleGeometry(strikeRadius, 72), 0xffb220, 0.26)
  const countdown = floorMark(new T.RingGeometry(0.95, 1, 72), 0xfffaca)
  countdown.position.y = 0.012
  lock.add(disk, boundary, countdown)
  const shadow = floorMark(new T.CircleGeometry(1, 48), 0x091636, 0.3)
  const shock = floorMark(new T.RingGeometry(0.93, 1, 64), 0xc4fcff)
  root.add(arc, lock, shadow, shock)
  scene.add(root)
  return (game, reduced) => {
    const boss = game.boss
    root.visible = !!boss?.ray && !game.shrine.match
    if (!root.visible) {
      return
    }
    const ray = boss.ray
    const age = game.stageTime - ray.started
    const progress = ray.tell ? Math.min(1, age / ray.tell) : 0
    for (const [i, draw] of lanes.entries()) {
      draw(ray.lanes[i], ray.released, progress, arc, i, pose)
    }
    arc.visible = ray.released && ray.lanes.length > 0
    if (arc.visible) {
      arc.count = ray.lanes.length
      arc.instanceMatrix.needsUpdate = true
      arc.material.uniforms.time.value = reduced ? 0 : game.time
    }
    const storm = game.storm
    lock.visible = storm.target === "player"
    if (lock.visible) {
      lock.position.set(storm.at.x, 0.1, storm.at.z)
      boundary.material.color.setHex(storm.canParry ? 0xffffbf : 0xffb020)
      countdown.scale.setScalar(strikeRadius * storm.eta / lockTime)
    }
    shadow.position.set(boss.p.x, 0.045, boss.p.z)
    shadow.scale.set(4.5 - 2.8 * ray.fold, 1, 1.6)
    shadow.rotation.y = ray.facing
    shock.visible = ray.move === "down" && age < 0.5
    if (shock.visible) {
      shock.position.set(boss.p.x, 0.088, boss.p.z)
      shock.scale.setScalar(1 + age * 14)
      shock.material.opacity = 1 - 2 * age
    }
  }
}
