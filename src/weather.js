import * as T from "three"
import { sides, group, rod, piece as p, grid, fuse, V, seed, pi, tau, cos, sin } from "./workshop.js"
import { prefs } from "./ui.js"
import { spot } from "./lands.js"
// Contact pools conform to the physics surface, even on the garden's changing crossfall.
function occlusion(root) {
  const squares = 18,
    n = 5,
    geo = new T.BufferGeometry(),
    items = squares * (n + 1) ** 2
  const pos = new T.BufferAttribute(new Float32Array(items * 3), 3)
  const tc = new T.BufferAttribute(new Float32Array(items * 2), 2)
  const index = []
  for (let i = 0; i < items; i++) {
    const u = i % (n + 1),
      v = Math.floor(i / (n + 1)) % (n + 1)
    tc.setXY(i, u / n - 0.5, v / n - 0.5)
    if (u * v) index.push(i - n - 2, i - n - 1, i, i - n - 2, i, i - 1)
  }
  geo.setAttribute("position", pos)
  geo.setAttribute("uv", tc)
  geo.setIndex(index)
  const sheet = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      vertexShader: `varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p;void main(){float d=dot(p,p);gl_FragColor=vec4(.028,.012,.067,.45*exp(-16.*d));}`,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  )
  sheet.frustumCulled = false
  root.add(sheet)
  const probe = V()
  return (g) => {
    let cursor = 0
    function patch(center, r) {
      if (cursor >= items || center.distanceToSquared(g.eye) > 650) return
      for (let j = 0; j <= n; j++)
        for (let i = 0; i <= n; i++) {
          probe.set(center.x + (i / n - 0.5) * r, 0, center.z + (j / n - 0.5) * r)
          pos.setXYZ(cursor++, probe.x, g.ground(probe) + 0.024, probe.z)
        }
    }
    for (const a of g.enemies) if (a.health) patch(a.p, a.boss ? 5 : a.high + 1.18)
    for (const v of g.props) if (!v.broken) patch(v.p, v.w * 2)
    pos.needsUpdate = true
    geo.setDrawRange(0, (cursor / (n + 1) ** 2) * 6 * n * n)
  }
}
export function weather(root, m, c) {
  const rng = seed(994),
    pool = occlusion(root)
  const bolt = group(root),
    lock = group(root)
  for (let i = 0; i < 3; i++) {
    let x = 0,
      z = 0
    for (let j = 1; j <= 17; j++) {
      const y = j * 1.6,
        a = x + (rng() - 0.5) * 2,
        b = z + (rng() - 0.5) * 2
      rod(bolt, i ? 0x68b7ff : 0xe9ebff, [x, y - 1.6, z], [a, y, b], i ? 0.038 : 0.116, 2)
      x = a
      z = b
    }
  }
  fuse(bolt, m, false)
  for (let i = 0; i < 4; i++)
    p(lock, "spire", 0xffb525, cos((i * pi) / 2), 0, sin((i * pi) / 2), 0.17, 0.57, 0.17, pi, 0, 0, 2)
  p(lock, "rim", 0xffae14, 0, -0.24, 0, 1, 1, 0.76, pi / 2, 0, 0, 2)
  fuse(lock, m, false)
  const ages = Array.from({ length: MOBILE ? 135 : 285 }, () => [
    rng() * 36 - 18,
    rng() * 14,
    rng() * 40,
    rng() * 6,
  ])
  const flakes = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0xffe69b }),
    ages.length,
  )
  flakes.frustumCulled = false
  root.add(flakes)
  const obj = new T.Object3D()
  const glints = group(root)
  for (const sign of sides)
    for (let i = 0; i < 12; i++) {
      const x = sign * (4 + (i % 3)),
        y = i * 0.42 - 1
      p(glints, "gem", 0xa7faff, x, y, -2.4 - i * 0.55, 0.14, 0.47, 0.15, 0, 0, 0.55 * sign, 2)
    }
  fuse(glints, m, false)
  // The boss leaves a wake of charged filaments, falling maple leaves or eyespots.
  const wake = group(root)
  if (c === 1 || c >= 3) {
    for (let i = 0; i < 39; i++) {
      const angle = i * 2.4,
        r = 1 + (i % 9) * 0.33
      p(
        wake,
        c === 1 ? "spire" : c === 3 ? "blade" : "feather",
        i % 3 ? [0, 0x5ceeee, 0, 0xe13a21, 0x29d8ab][c] : 0xffb739,
        r * cos(angle),
        r * sin(angle),
        sin(i) * 1.2,
        0.23,
        c === 1 ? 1.8 : 0.78,
        0.16,
        0,
        0,
        angle - 1.57,
        i % 3 ? 4 : 2,
      )
    }
    fuse(wake, m, false)
  }
  return (g) => {
    pool(g)
    const t = g.finale ? g.time - g.finale.time : 2
    wake.visible = t < 0.69 && !prefs.reduce && !g.shrine.match
    if (wake.visible) {
      wake.position.copy(g.finale.point)
      wake.position.y += t * (c === 3 ? 4 - 3 * t : c === 1 ? 7 : 2)
      wake.scale.set(0.12 + 0.68 * t, 0.13 + 0.62 * t, 0.55 * t)
      wake.rotation.z = (c === 4 ? 2 : 0.8) * t
      wake.rotation.x = t * t
    }
    const s = g.storm
    lock.visible = g.thunder && !!s.target && s.target !== "player"
    if (lock.visible) {
      lock.position.copy(s.at)
      lock.position.y += 0.68
      lock.scale.setScalar(0.39 + Math.min(1, s.eta) * 0.6)
      lock.rotation.z = s.canParryFor(s.target) ? 0.785 : 0
      lock.rotation.y = g.sceneryTime * 3
    }
    bolt.visible = g.thunder && s.flash > 0.19
    if (bolt.visible) {
      bolt.position.copy(s.at)
      // A strike centred on the player would put the solid bolt inside
      // the camera. End it above the head and keep the reticle clear.
      bolt.position.y += s.at.distanceToSquared(g.eye) < 1 ? 1.1 : -0.6
      bolt.scale.x = bolt.scale.z = prefs.quiet ? 0.36 : 1
      bolt.rotation.y = 0.53 * s.at.x
    }
    glints.visible = g.lift && !prefs.reduce
    glints.position.copy(g.eye)
    glints.position.y += ((g.sceneryTime * 3) % 3) - 1
    glints.rotation.y = g.yaw
    flakes.visible = !prefs.reduce && !g.shrine.match
    if (flakes.visible) {
      const k = g.fire ? 2 : g.lift ? 3 : c === 3 ? -1 : 0.22
      flakes.material.color.setHex(
        g.fire
          ? [0xff893c, 0xd080ff, 0xfffdf3][g.flames.visualLevel]
          : g.lift
            ? 0xe6cffc
            : g.slow
              ? 0x8adfff
              : [0xffe2a8, 0x78ceff, 0xffde60, 0xffffe6, 0xffcc78][c],
      )
      const cx = Math.round(g.eye.x / 36) * 36
      const cz = Math.floor(g.eye.z / 40) * 40
      ages.forEach(([x, y, z, t], i) => {
        const h = (y + g.sceneryTime * k + 1400) % 14
        obj.position.set(
          cx + x + sin(t + g.sceneryTime),
          h + Math.floor(g.eye.y / 7) * 7 - 1,
          cz + z + (cz + z > g.eye.z + 7 ? -40 : 0),
        )
        const size = 0.014 + 0.004 * t
        obj.scale.set(size, size * (g.fire || g.lift ? 4 : 1), size)
        obj.rotation.z = cos(t + g.sceneryTime) * 0.52
        obj.updateMatrix()
        flakes.setMatrixAt(i, obj.matrix)
      })
      flakes.instanceMatrix.needsUpdate = true
    }
  }
}
