import * as T from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"
export const pi = Math.PI,
  tau = 2 * pi,
  sin = Math.sin,
  cos = Math.cos,
  V = (...p) => new T.Vector3(...p)
export const sides = [-1, 1]
export function group(parent, x = 0, y = 0, z = 0) {
  const root = new T.Group()
  parent.add(root)
  root.position.set(x, y, z)
  return root
}
export { seed } from "./random.js"
export function grid(w, h, point) {
  const pos = [],
    uv = [],
    idx = []
  for (let j = 0; j <= h; j++)
    for (let i = 0; i <= w; i++) {
      const [x, y, z, s = i / w, t = j / h] = point(i / w, j / h, i, j)
      pos.push(x, y, z)
      uv.push(s, t)
      const a = j * (w + 1) + i
      if (i * j) idx.push(a - w - 2, a - w - 1, a, a - w - 2, a, a - 1)
    }
  const g = new T.BufferGeometry()
  g.setIndex(idx)
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3))
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return g
}
export function profile(points, n = 24, arc = tau) {
  return new T.LatheGeometry(
    points.map((p) => new T.Vector2(...p)),
    n,
    0,
    arc,
  )
}
export function strip(points, n = 8) {
  // Parallel-transported sections taper between radii along a spine.
  const path = new T.CatmullRomCurve3(points.map((p) => V(...p.slice(0, 3))))
  const length = (points.length - 1) * 3,
    frames = path.computeFrenetFrames(length, false)
  return grid(n, length, (u, t, i, j) => {
    const p = path.getPointAt(t),
      k = t * (points.length - 1),
      h = Math.min(points.length - 2, Math.floor(k)),
      r = T.MathUtils.lerp(points[h][3], points[h + 1][3], k - h)
    return p
      .addScaledVector(frames.normals[j], r * cos(tau * u))
      .addScaledVector(frames.binormals[j], r * sin(tau * u))
      .toArray()
  })
}
const shared = {
  cube: new T.BoxGeometry(),
  soft: new RoundedBoxGeometry(1, 1, 1, 1, 0.12),
  bead: new T.SphereGeometry(0.5, MOBILE ? 8 : 14, MOBILE ? 6 : 10),
  gem: new T.OctahedronGeometry(0.58),
  pole: new T.CylinderGeometry(0.5, 0.5, 1, MOBILE ? 7 : 12),
  spire: new T.ConeGeometry(0.5, 1, MOBILE ? 7 : 12),
  rim: new T.TorusGeometry(1, 0.055, MOBILE ? 4 : 6, MOBILE ? 28 : 40),
  wire: new T.TorusGeometry(1, 0.017, MOBILE ? 4 : 5, MOBILE ? 42 : 64),
  disk: new T.CylinderGeometry(0.5, 0.5, 1, MOBILE ? 24 : 40),
  arc: new T.TorusGeometry(1, 0.063, MOBILE ? 4 : 6, MOBILE ? 14 : 22, pi),
  blade: grid(MOBILE ? 3 : 6, MOBILE ? 6 : 10, (u, v) => [
    (u - 0.5) * Math.pow(sin(v * pi), 0.6),
    v,
    0.18 * sin(v * pi) + 0.22 * Math.abs(u - 0.5) * sin(v * pi) - 0.19 * v * v,
  ]),
  feather: grid(MOBILE ? 4 : 6, MOBILE ? 7 : 12, (u, v) => [
    (u - 0.5) * sin(pi * Math.pow(v, 1.42)) ** 0.52 + 0.095 * v * v,
    v,
    0.12 * sin(v * pi) - 0.21 * v * v + 0.1 * Math.abs(u - 0.5) * sin(v * pi),
  ]),
  urn: profile([
    [0, -0.5],
    [0.35, -0.5],
    [0.35, -0.44],
    [0.24, -0.38],
    [0.29, -0.31],
    [0.46, -0.08],
    [0.48, 0.11],
    [0.29, 0.33],
    [0.24, 0.38],
    [0.28, 0.42],
    [0.33, 0.45],
    [0.32, 0.5],
    [0.19, 0.5],
    [0.18, 0.4],
    [0, 0.25],
  ]),
  dome: profile(
    [
      [0, -0.5],
      [0.5, -0.5],
      [0.48, -0.35],
      [0.41, -0.16],
      [0.25, 0.04],
      [0.12, 0.18],
      [0.06, 0.31],
      [0, 0.5],
    ],
    32,
  ),
}
export function piece(
  parent,
  shape,
  color,
  x,
  y,
  z,
  w = 1,
  h = w,
  d = w,
  rx = 0,
  ry = 0,
  rz = 0,
  finish = 0,
) {
  const node = new T.Object3D()
  node.userData = { shape: shared[shape] || shape, paint: color, finish }
  node.position.set(x, y, z)
  node.scale.set(w, h, d)
  node.rotation.set(rx, ry, rz, "YXZ")
  parent.add(node)
  return node
}
export function rod(p, c, a, b, r, finish = 0, shape = "pole") {
  const v = V(...b).sub(V(...a)),
    m = V(...a).lerp(V(...b), 0.5)
  let el = piece(p, shape, c, ...m.toArray(), 2 * r, v.length(), 2 * r, 0, 0, 0, finish)
  el.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize())
  return el
}
// Bake authored rigid parts into one indexed draw per animated joint.
// uv.x encodes finish, uv.y is the local occlusion weight.
export function fuse(parent, mat, cast = true, actor = false) {
  const leaves = []
  let count = 0,
    size = 0
  parent.updateWorldMatrix(true, true)
  const inverse = parent.matrixWorld.clone().invert()
  parent.traverse((o) => {
    const g = o.userData.shape
    if (g) {
      leaves.push(o)
      count += g.attributes.position.count
      size += g.index?.count ?? g.attributes.position.count
    }
  })
  if (!count) return
  const positions = new Float32Array(count * 3),
    normals = new Float32Array(count * 3),
    tints = new Uint8Array(count * 3),
    flags = new Float32Array(count * 2)
  const indices = count > 65535 ? new Uint32Array(size) : new Uint16Array(size)
  const m = new T.Matrix4(),
    n = new T.Matrix3(),
    v = V(),
    color = new T.Color()
  let offset = 0,
    index = 0
  for (const o of leaves) {
    const { shape: g, paint, finish } = o.userData
    const { position, normal } = g.attributes
    m.multiplyMatrices(inverse, o.matrixWorld)
    n.getNormalMatrix(m)
    color.set(paint)
    for (let i = 0; i < position.count; i++) {
      const k = i + offset
      v.fromBufferAttribute(position, i)
        .applyMatrix4(m)
        .toArray(positions, k * 3)
      v.fromBufferAttribute(normal, i)
        .applyNormalMatrix(n)
        .toArray(normals, k * 3)
      tints[k * 3] = Math.round(color.r * 255)
      tints[k * 3 + 1] = Math.round(color.g * 255)
      tints[k * 3 + 2] = Math.round(color.b * 255)
      flags[k * 2] = finish + (actor ? 10 : 0) + (finish === 8 ? g.attributes.uv.getX(i) * 0.4 : 0)
      flags[k * 2 + 1] = finish === 8 ? 0.58 + g.attributes.uv.getY(i) * 0.57 : Math.min(1, 0.92 + v.y * 0.12)
    }
    if (g.index) for (const i of g.index.array) indices[index++] = offset + i
    else for (let i = 0; i < position.count; i++) indices[index++] = offset + i
    offset += position.count
  }
  parent.clear()
  const g = new T.BufferGeometry()
  g.setAttribute("position", new T.BufferAttribute(positions, 3))
  g.setAttribute("normal", new T.BufferAttribute(normals, 3))
  g.setAttribute("uv", new T.BufferAttribute(flags, 2))
  g.setAttribute("color", new T.BufferAttribute(tints, 3, true))
  g.setIndex(new T.BufferAttribute(indices, 1))
  const mesh = new T.Mesh(g, mat)
  mesh.receiveShadow = true
  mesh.castShadow = cast
  parent.add(mesh)
  return mesh
}
export function instances(parent, mesh, poses, cast = true) {
  const field = new T.InstancedMesh(mesh.geometry, mesh.material, poses.length),
    temp = new T.Object3D()
  poses.forEach(([x, y, z, w = 1, h = w, d = w, rx = 0, ry = 0, rz = 0], i) => {
    temp.position.set(x, y, z)
    temp.scale.set(w, h, d)
    temp.rotation.set(rx, ry, rz, "YXZ")
    temp.updateMatrix()
    field.setMatrixAt(i, temp.matrix)
  })
  field.receiveShadow = cast
  field.castShadow = cast
  parent.add(field)
  return field
}
export function repeat(parent, m, poses, make, cast = true) {
  const template = new T.Group()
  make(template)
  const mesh = fuse(template, m)
  // Split large, stationary sets into streets so a turn culls the street behind us.
  if (poses.length >= 14 && mesh.geometry.index.count > 950) {
    const bins = new Map()
    for (const pose of poses) {
      const key = Math.floor(pose[2] / 30) * 10 + Math.sign(pose[0])
      if (!bins.has(key)) bins.set(key, [])
      bins.get(key).push(pose)
    }
    for (const bin of bins.values()) instances(parent, mesh, bin, cast)
    return
  }
  return instances(parent, mesh, poses, cast)
}
