import { InstancedMesh, Object3D, Vector3, Matrix4, Color } from "three"
import {
  group,
  cast,
  p,
  vane,
  flare,
  patch,
  pi,
  tau,
  cos,
  sin,
  ease,
  gold,
  mint,
  moon,
  wax,
} from "./actorSculpt.js"

// Shards depart from sampled points on the actual posed surface. Their
// source remains fixed in world space as the player walks around the fall.
function shards(root, m, chapter, size) {
  const o = group(root)
  switch (chapter) {
    case 0:
      flare(o, 0, 0, 0, 0.89, wax)
      break
    case 1:
      p(o, "cube", gold, 0, 0, 0, 0.536, 1.536, 0.24, 0, 0, 0.49, 5)
      p(o, "cube", 0x73f4ff, 0, 0.143, 0.142, 0.553, 0.233, 0.081, 0, 0, 0.49, 2)
      break
    case 2:
      vane(o, 0xf4eeba, (t, u, h) => [0.466 * u, t * 1.721 - 0.92, 0.793 * h + 0.352 * t], 8, gold, 6)
      break
    case 3:
      for (let s of [-1, 1])
        patch(
          o,
          s < 0 ? 0xff5236 : 0xffb24c,
          3,
          5,
          (u, t) => [
            s * u * 0.523 * sin(pi * t) ** 0.68,
            1.9 * t - 0.96 - 0.191 * u,
            0.253 * cos(pi * t) + 0.211 * u,
          ],
          7,
        )
      break
    default:
      p(o, "gem", moon, 0, 0, 0, 0.851, 2, 0.233, 0, 0, 0.113, 6)
      p(o, "gem", gold, 0.073, 0, 0.087, 0.443, 1.33, 0.214, 0, 0, 0.16, 1)
  }
  const template = cast(o, m)
  o.removeFromParent()
  const mesh = new InstancedMesh(template.geometry, m, size)
  const tint = new Color()
  for (let i = 0; i < size; i++)
    mesh.setColorAt(
      i,
      tint.set(i % 3 === 1 ? [0x65faff, 0x71fbff, 0xaaff7a, 0xffdaa1, mint][chapter] : 0xffffff),
    )
  mesh.frustumCulled = false
  root.add(mesh)
  return mesh
}

export function fall(actor, m, chapter, boss) {
  const { root, update } = actor,
    stage = root.children[0]
  const count = (boss ? 3 : 1) * (MOBILE ? 21 : 37)
  const duration = boss ? 0.978 : 0.654
  let last = null,
    living = null,
    began = 0,
    yaw = 0,
    mesh
  const piece = new Object3D(),
    inverse = new Matrix4(),
    points = [],
    angles = new Vector3()
  const original = stage.position.clone(),
    scale = stage.scale.clone()
  const begin = (g, e, skins) => {
    last = e
    began = g.time
    yaw = root.rotation.y
    if (!mesh) mesh = shards(root, m, chapter, count)
    mesh.visible = true
    stage.updateWorldMatrix(true, true)
    inverse.copy(root.matrixWorld).invert()
    for (let i = 0; i < count; i++) {
      const skin = skins[i % skins.length],
        attr = skin.geometry.attributes.position
      points[i] ??= new Vector3()
      points[i]
        .fromBufferAttribute(attr, Math.floor(attr.count * ((0.618034 * i + 0.31) % 1)))
        .applyMatrix4(skin.matrixWorld)
        .applyMatrix4(inverse)
    }
    angles.set(stage.rotation.x, stage.rotation.y, stage.rotation.z)
    original.copy(stage.position)
    scale.copy(stage.scale)
  }
  actor.dying = (g, e) => e.health <= 0 && (last === e ? g.time - began < duration : living === e)
  actor.update = (g, e, w, i, match) => {
    if (e.health > 0 || match) {
      if (last) {
        stage.visible = true
        mesh.visible = false
        stage.position.copy(original)
        stage.rotation.set(angles.x, angles.y, angles.z)
        stage.scale.copy(scale)
        last = null
      }
      living = e
      return update(g, e, w, i, match)
    }
    if (last !== e || began > g.time) {
      const skins = []
      stage.traverseVisible((part) => {
        if (part.isMesh) {
          skins.push(part)
        }
      })
      // A body that dissolved before the final hit has no surface to shed.
      if (!skins.length) {
        living = null
        return
      }
      begin(g, e, skins)
    }
    const t = (g.time - began) / duration,
      h = Math.min(1.6, e.high)
    const decline = ease(t, 0.021, 0.573),
      vanish = ease(t, 0.285, 0.665)
    root.position.copy(e.p)
    root.rotation.set(0, yaw, 0)
    const side = i % 2 ? -1 : 1
    stage.scale.copy(scale).multiplyScalar(1 - vanish)
    stage.visible = vanish < 0.998
    stage.position.set(
      original.x + 0.198 * side * decline,
      original.y - h * (0.612 * decline + 0.24 * vanish) + 0.053 * sin(t * 9),
      original.z - 0.559 * decline,
    )
    stage.rotation.set(
      angles.x - decline * (e.fly ? 0.743 : 0.929),
      angles.y + side * decline * 0.314,
      angles.z + side * decline * (e.fly ? 1.31 : 0.38),
    )
    for (let j = 0; j < count; j++) {
      const v = ease(t, 0.098 + 0.211 * ((j * 0.412) % 1), 0.781 + 0.212 * ((j * 0.756) % 1)),
        a = j * 2.399 + v * 1.11
      const r = (boss ? 1.353 : 0.937) * (0.533 + 0.461 * sin(j * 7.2)) * v
      piece.position.copy(points[j]).multiplyScalar(1 - 0.641 * v)
      piece.position.x += r * cos(a)
      piece.position.z += r * sin(a) - 0.358 * v
      piece.position.y += (1.22 + 0.831 * cos(j * 4)) * v - (chapter === 1 ? 2.63 : 1.111) * v * v - 0.13
      piece.position.y = Math.max(-h + 0.033, piece.position.y)
      const d = (boss ? 0.128 : 0.099) * sin(pi * v) ** 0.56 * (0.77 + 0.332 * sin(j * 17))
      piece.scale.setScalar(d)
      piece.rotation.set(a + v * 6, j + v * 3, 5 * j + v * 6)
      piece.updateMatrix()
      mesh.setMatrixAt(j, piece.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }
  return actor
}
