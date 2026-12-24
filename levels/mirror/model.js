import * as T from "three"
import { floorMesh } from "../architecture.js"
import {
  arena,
  arc,
  arrivals,
  coast,
  columns,
  gates,
  crescents,
  divider,
  floorAt,
  funnel,
  inlet,
  paths,
  terraces,
  vault,
  walls,
} from "./level.js"

const stone = 0xe6ecec
const cap = 0xfff9eb
const edging = 0x9eb5c2
const ink = 0x476475
const colors = {
  main: 0x008c8d,
  low: 0x008c8d,
  high: 0xd58110,
  flank: 0xd58110,
  enemy: 0xdb3d4e,
  flame: 0xe56220,
}
const up = new T.Vector3(0, 1, 0)
const cube = new T.BoxGeometry()
const cone = new T.ConeGeometry(1, 1, 16)
const materials = new Map()

function material(color) {
  if (!materials.has(color)) {
    materials.set(color, new T.MeshStandardMaterial({ color, roughness: 0.86 }))
  }
  return materials.get(color)
}
function solid(group, geometry, color, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geometry, material(color))
  mesh.castShadow = true
  mesh.receiveShadow = true
  mesh.position.set(x, y, z)
  group.add(mesh)
  return mesh
}
function block(group, x, y, z, w, h, d, color) {
  const mesh = solid(group, cube, color, x, y, z)
  mesh.scale.set(w, h, d)
  return mesh
}
function deck(group, outline, holes, y, h, color, pavement) {
  const points = (list) => list.map(([x, z]) => new T.Vector2(x, -z))
  const shape = new T.Shape(points(outline))
  shape.holes = holes.map((loop) => new T.Path(points(loop)))
  const geo = new T.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false })
  geo.rotateX(-Math.PI / 2)
  if (pavement) {
    const floor = floorMesh(geo, color, pavement)
    floor.position.y = y
    group.add(floor)
    return floor
  }
  return solid(group, geo, color, 0, y, 0)
}

function ridge(group, t) {
  // Extrude the longitudinal section sideways so the slopes meet the top exactly.
  function section(profile, north) {
    const shape = new T.Shape(profile.map(([x, y]) => new T.Vector2(x, y)))
    const geo = new T.ExtrudeGeometry(shape, { depth: t.south - north, bevelEnabled: false })
    solid(group, geo, stone, 0, 0, north)
  }
  section(
    [
      [t.start, 0],
      [t.top, t.h],
      [t.end, t.h],
      [t.end, 0],
    ],
    t.north,
  )
  section(
    [
      [t.end, 0],
      [t.end, t.h],
      [t.foot, 0],
    ],
    t.exitNorth,
  )
  const width = t.end - t.top
  block(group, t.top + width / 2, t.h + 0.016, (t.north + t.south) / 2, width, 0.04, t.south - t.north, cap)
  for (const [from, to, north] of [
    [t.start, t.top, t.north],
    [t.end, t.foot, t.exitNorth],
  ]) {
    const z = (north + t.south) / 2
    for (let i = 1; i <= 5; i++) {
      const x = from + ((to - from) * i) / 6
      const strip = block(group, x, floorAt(x, z) + 0.022, z, 0.068, 0.025, t.south - north - 0.22, edging)
      strip.rotation.z = Math.atan2(from === t.start ? t.h : -t.h, to - from)
    }
  }
}

function line(group, points, radius, color) {
  const curve = new T.CurvePath()
  for (let i = 1; i < points.length; i++) {
    curve.add(new T.LineCurve3(points[i - 1], points[i]))
  }
  const mesh = new T.Mesh(
    new T.TubeGeometry(curve, Math.max(2, Math.ceil(curve.getLength() / 0.21)), radius, 6, false),
    material(color),
  )
  group.add(mesh)
}

function ring(group, x, z, r, width, color, y = 0.024) {
  const mesh = new T.Mesh(new T.RingGeometry(r - width, r, 112), material(color))
  mesh.position.set(x, y, z)
  mesh.rotation.x = -Math.PI / 2
  mesh.receiveShadow = true
  group.add(mesh)
}

function moonGate(group, x, z, r, angle = 0) {
  const root = new T.Group()
  root.position.set(x, floorAt(x, z), z)
  root.rotation.y = angle
  group.add(root)
  const y = r * 0.45
  const end = Math.asin(0.45)
  for (const [radius, tube, color] of [
    [r, 0.42, cap],
    [r + 0.61, 0.11, edging],
  ]) {
    const geo = new T.TorusGeometry(radius, tube, 8, 72, Math.PI + 2 * end)
    const frame = solid(root, geo, color, 0, y, 0)
    frame.rotation.set(0, Math.PI / 2, -end, "YXZ")
  }
  for (const side of [-1, 1]) {
    const foot = side * r * Math.sqrt(1 - 0.45 ** 2)
    block(root, 0, 0.52, foot, 1.88, 1.04, 1.44, edging)
    block(root, 0, 1.11, foot, 1.65, 0.18, 1.56, cap)
  }
  const key = block(root, 0, y + r + 0.28, 0, 1.27, 1.1, 1.1, stone)
  key.rotation.x = Math.PI / 4
}

function column(group, x, z, h) {
  const y = floorAt(x, z)
  block(group, x, y + 0.29, z, 1.96, 0.58, 1.96, edging)
  block(group, x, y + 0.68, z, 1.7, 0.2, 1.7, cap)
  solid(group, new T.CylinderGeometry(0.54, 0.7, h, 10), stone, x, y + 0.74 + h / 2, z)
  block(group, x, y + h + 0.84, z, 1.52, 0.32, 1.52, cap)
  solid(group, new T.OctahedronGeometry(0.68), edging, x, y + h + 1.8, z).scale.y = 1.36
}

export function buildGround(scene, pavement) {
  const base = new T.Group()
  base.name = "Shore"
  scene.add(base)
  deck(base, coast, [inlet], -2.35, 1.68, ink)
  deck(base, coast, [inlet], -0.67, 0.32, edging)
  deck(base, coast, [inlet], -0.35, 0.35, stone, pavement)
  for (const contour of [coast, inlet]) {
    line(
      base,
      [...contour, contour[0]].map(([x, z]) => new T.Vector3(x, 0.04, z)),
      0.105,
      edging,
    )
  }
  for (const t of terraces) {
    ridge(base, t)
  }
  for (const wall of walls) {
    const { x, z, h, width, depth } = wall
    block(base, x, h / 2, z, width, h, depth, edging)
    block(base, x, h, z, width + 0.13, 0.15, depth + 0.13, cap)
  }
  for (const { r, from, to, h } of crescents) {
    const outline = [...arc(arena.x, 0, r, from, to), ...arc(arena.x, 0, r + 1.1, to, from)]
    deck(base, outline, [], 0, h, edging)
    deck(base, outline, [], h, 0.15, cap)
  }
  for (const [x, z, r] of [
    [arena.x, 0, 18.64],
    [arena.x, 0, arena.inner],
    [funnel.x, funnel.z, 6.9],
    [15, 1, 4.4],
  ]) {
    ring(base, x, z, r, 0.16, edging)
    ring(base, x, z, r - 0.38, 0.055, edging)
  }
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16
    const bar = block(
      base,
      arena.x + Math.cos(a) * 16.9,
      0.018,
      Math.sin(a) * 16.9,
      i % 4 === 0 ? 2 : 0.72,
      0.035,
      0.16,
      edging,
    )
    bar.rotation.y = -a
  }
  for (const [x, z, h] of columns) {
    column(base, x, z, h)
  }
  const portals = new T.Group()
  portals.name = "MoonGates"
  scene.add(portals)
  for (const gate of gates) {
    moonGate(portals, gate.x, gate.z, gate.radius, gate.angle)
  }
  const disc = solid(portals, new T.CylinderGeometry(4.2, 4.2, 0.43, 72), ink, 154.5, 5.1, 0)
  disc.rotation.z = Math.PI / 2
  const halo = solid(portals, new T.TorusGeometry(4.44, 0.11, 8, 72), cap, 154.2, 5.1, 0)
  halo.rotation.y = Math.PI / 2
  return { base, portals, disc }
}

function arrow(group, point, heading, color, size = 1) {
  const tip = solid(group, cone, color, point.x, point.y, point.z)
  tip.scale.set(size * 0.64, size * 1.65, size * 0.64)
  tip.quaternion.setFromUnitVectors(up, heading)
  tip.castShadow = false
}

function pathLine(group, { nodes, kind }) {
  const points = nodes.map(([x, z]) => new T.Vector3(x, floorAt(x, z) + 0.18, z))
  const color = colors[kind]
  line(group, points, 0.19, color)
  let span = 0
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]
    const b = points[i]
    const length = a.distanceTo(b)
    span += length
    if (span > 8 || i === points.length - 1) {
      const dir = b.clone().sub(a).normalize()
      arrow(group, a.clone().lerp(b, 0.6), dir, color, 1.12)
      span = 0
    }
  }
}

function pin(group, x, z, color) {
  const y = floorAt(x, z)
  const base = solid(group, new T.CylinderGeometry(0.43, 0.57, 1.12, 10), color, x, y + 0.59, z)
  const head = solid(group, new T.SphereGeometry(0.38, 12, 8), color, x, y + 1.6, z)
  head.receiveShadow = false
  base.receiveShadow = false
}

function pressure(group) {
  for (const [[ax, az], [bx, bz]] of arrivals) {
    const a = new T.Vector3(ax, floorAt(ax, az) + 0.16, az)
    const b = new T.Vector3(bx, floorAt(bx, bz) + 0.16, bz)
    const dir = b.clone().sub(a).normalize()
    line(group, [a, b], 0.115, colors.enemy)
    arrow(group, b, dir, colors.enemy, 0.9)
    for (const step of [-0.74, 0.74]) {
      pin(group, ax + dir.z * step, az - dir.x * step, colors.enemy)
    }
  }
  pin(group, arena.x + 2.4, -2.4, colors.enemy)
  ring(group, arena.x + 2.4, -2.4, 1.32, 0.17, colors.enemy)
}

function route(group) {
  for (const path of paths) {
    pathLine(group, path)
  }
  const groundPoint = ([x, z]) => new T.Vector3(x, floorAt(x, z) + 0.18, z)
  const approach = vault.approach.map(groundPoint)
  const landing = vault.landing.map(groundPoint)
  const launch = approach.at(-1)
  const land = landing[0]
  const apex = new T.Vector3(divider.x, 12, divider.z)
  const jump = new T.QuadraticBezierCurve3(launch, apex, land)
  const arcPoints = jump.getPoints(30).slice(1, -1)
  line(group, [...approach, ...arcPoints, ...landing], 0.125, colors.high)
  arrow(group, jump.getPoint(0.82), jump.getTangent(0.82), colors.high, 0.87)
  ring(group, funnel.x, funnel.z, funnel.radius, 0.33, colors.flame, 0.064)
  const blast = new T.Mesh(
    new T.CircleGeometry(funnel.radius, 80),
    new T.MeshBasicMaterial({ color: 0xff8633, opacity: 0.23, transparent: true, depthWrite: false }),
  )
  blast.rotation.x = -Math.PI / 2
  blast.position.set(funnel.x, 0.045, funnel.z)
  group.add(blast)
  pin(group, 0, 0, colors.main)
  ring(group, 0, 0, 1.52, 0.28, colors.main)
}

export function buildLayout(scene) {
  const grid = new T.GridHelper(440, 88, 0x477683, 0x477683)
  grid.position.set(75, -2.38, 0)
  grid.material.opacity = 0.28
  grid.material.transparent = true
  scene.add(grid)
  const light = new T.DirectionalLight(0xfff4e3, 2.34)
  light.castShadow = true
  light.position.set(48, 64, -42)
  light.target.position.set(75, 0, 0)
  light.shadow.mapSize.set(4096, 2048)
  Object.assign(light.shadow.camera, { left: -93, right: 93, top: 70, bottom: -70, near: 0.1, far: 207 })
  light.shadow.normalBias = 0.035
  light.shadow.bias = -0.00009
  scene.add(light, light.target, new T.HemisphereLight(0xe3f5ff, 0xb3bfd0, 1.71))
  const { base, portals } = buildGround(scene)
  const routes = new T.Group()
  const enemies = new T.Group()
  scene.add(routes, enemies)
  route(routes)
  pressure(enemies)
  return { base, routes, enemies, portals }
}
