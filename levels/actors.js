import * as T from "three"
import { group, piece, rod, sides, fuse } from "../src/workshop.js"

const dark = 0x182739
const metal = 0x46546a
const armor = { lancer: 0xd3462f, scribe: 0x7147ae, warden: 0x89322a, stag: 0x2d3f5b, hero: 0x127280 }
const trim = { lancer: 0xff9b58, scribe: 0xc5a2ff, warden: 0xffb74d, stag: 0xffbd3b, hero: 0x79fff7 }
const plate = new T.MeshLambertMaterial({ vertexColors: true })
const white = new T.MeshBasicMaterial({ color: 0xffefcf })
const warning = new T.MeshBasicMaterial({ color: 0xed3820 })
const outline = new T.MeshBasicMaterial({ color: 0xffe292 })
const marker = attackMarker()
const ring = new T.RingGeometry(0.71, 0.8, 40).rotateX(-Math.PI / 2)
const shadow = new T.CircleGeometry(0.65, 24).rotateX(-Math.PI / 2)
const shade = new T.MeshBasicMaterial({
  color: 0x29364c,
  transparent: true,
  opacity: 0.18,
  depthWrite: false,
})

// The same silhouette needs to stand out over red armour in both cameras.
function attackMarker() {
  const canvas = document.createElement("canvas")
  canvas.width = 96
  canvas.height = 96
  const pen = canvas.getContext("2d")
  pen.beginPath()
  pen.moveTo(10, 17)
  pen.lineTo(86, 17)
  pen.lineTo(48, 82)
  pen.closePath()
  pen.lineJoin = "round"
  pen.lineWidth = 17
  pen.strokeStyle = "#631f1a"
  pen.stroke()
  pen.lineWidth = 10
  pen.strokeStyle = "#fffcef"
  pen.stroke()
  pen.fillStyle = "#ff3919"
  pen.fill()
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return new T.SpriteMaterial({ map, sizeAttenuation: false, depthWrite: false })
}

export function sculpt(role) {
  const root = new T.Group()
  const color = armor[role]
  const accent = trim[role]
  const major = role === "warden" || role === "stag"
  const body = group(root, 0, 0.93)
  piece(body, "soft", dark, 0, 0.16, 0, 0.61, 0.64, 0.44)
  piece(body, "soft", color, 0, 0.41, 0, 0.73, 0.37, 0.52, 0.12)
  piece(body, "gem", accent, 0, 0.4, 0.27, 0.22, 0.37, 0.1)
  piece(body, "soft", metal, 0, -0.08, 0, 0.63, 0.15, 0.48)
  piece(body, "soft", dark, 0, 0.79, 0.06, 0.46, 0.45, 0.42)
  piece(body, "soft", color, 0, 0.91, 0.04, 0.55, 0.3, 0.53, -0.09)
  piece(body, "cube", 0xffdf95, 0, 0.745, 0.275, 0.35, 0.051, 0.028)
  piece(body, "soft", accent, 0, 0.57, 0, 0.57, 0.12, 0.52)
  piece(body, "cube", color, 0, 0.22, -0.28, 0.58, 0.76, 0.12, 0.25)
  if (major || role === "scribe") {
    piece(body, "rim", accent, 0, 0.69, -0.29, 0.68, 0.68, 0.68)
    for (const side of sides) {
      piece(body, "spire", accent, 0.38 * side, 1.07, -0.14, 0.19, 0.76, 0.22, 0, 0, -side * 0.32)
    }
  }
  if (role === "stag") {
    for (const side of sides) {
      rod(body, accent, [0.18 * side, 1, 0], [0.64 * side, 1.29, -0.07], 0.068)
      rod(body, accent, [0.64 * side, 1.29, -0.07], [0.85 * side, 1.73, -0.21], 0.055)
      rod(body, accent, [0.48 * side, 1.19, -0.06], [0.38 * side, 1.66, 0.01], 0.045)
      rod(body, accent, [0.71 * side, 1.42, -0.1], [1.01 * side, 1.54, -0.16], 0.039)
    }
    piece(body, "rim", 0xfedde0, 0, 0.27, 0.34, 0.38, 0.38, 0.35)
    piece(body, "gem", accent, 0, 0.22, 0.36, 0.36, 0.43, 0.32)
  }
  fuse(body, plate)
  for (const side of sides) {
    const arm = group(body, side * 0.46, 0.42)
    piece(arm, "soft", dark, 0, -0.3, 0.04, 0.225, 0.72, 0.25, -0.18)
    piece(arm, "soft", color, 0, 0, 0, major ? 0.63 : 0.38, 0.34, 0.5, 0, 0, -side * 0.19)
    piece(arm, "soft", metal, 0, -0.46, 0.09, 0.27, 0.36, 0.3, -0.25)
    piece(arm, "soft", accent, 0, -0.57, 0.12, 0.28, 0.09, 0.32)
    if (side === -1 && role !== "hero") {
      if (role === "scribe") {
        piece(arm, "gem", accent, 0, -0.96, 0.22, 0.46, 0.56, 0.46)
        piece(arm, "rim", color, 0, -0.96, 0.22, 0.4, 0.4, 0.4, Math.PI / 2)
      } else {
        rod(arm, dark, [0, -0.55, -0.05], [0, -0.55, 0.69], 0.063)
        piece(arm, "soft", metal, 0, -0.55, 0.87, 0.16, 0.29, 0.92)
        piece(arm, "gem", accent, 0, -0.61, 1.04, 0.13, 0.23, 1.36)
        if (major) {
          piece(arm, "soft", accent, 0, -0.55, 1.27, 0.52, 0.84, 0.42)
        }
      }
    }
    fuse(arm, plate)
    const leg = group(root, side * 0.195, 0.87)
    piece(leg, "soft", dark, 0, -0.24, 0, 0.26, 0.46, 0.31, -0.07)
    piece(leg, "soft", metal, 0, -0.6, -0.02, 0.26, 0.44, 0.28, 0.11)
    piece(leg, "soft", color, 0, -0.44, 0.12, 0.26, 0.22, 0.17)
    piece(leg, "soft", dark, 0, -0.78, 0.07, 0.31, 0.18, 0.47)
    fuse(leg, plate)
  }
  return root
}

function makeActor(scene, template) {
  const root = template.clone()
  const [body, leftLeg, rightLeg] = root.children
  const [, weapon, offhand] = body.children
  const foot = new T.Mesh(ring, warning)
  const arrow = new T.Sprite(marker)
  arrow.scale.setScalar(0.04)
  const contact = new T.Mesh(shadow, shade)
  root.add(foot, arrow, contact)
  foot.position.y = 0.05
  contact.position.y = 0.038
  arrow.position.y = 2.4
  scene.add(root)
  const meshes = []
  body.traverse((mesh) => {
    if (mesh.isMesh) {
      meshes.push(mesh)
    }
  })
  function animate(t, speed, lift, strike) {
    const run = Math.sin(10 * t) * speed
    leftLeg.rotation.x = run * 0.58
    rightLeg.rotation.x = -run * 0.58
    body.position.y = 0.93 + Math.abs(run) * 0.052 + Math.sin(t * 2.2) * 0.024
    body.rotation.set(0.1 * speed + strike * 0.26, 0.12 * run + lift * 0.42 - strike * 0.66, 0)
    weapon.rotation.set(-0.36 + run * 0.4 - lift * 1.74 + strike * 0.87, 0, -0.25 - lift * 0.44)
    offhand.rotation.set(-0.36 - run * 0.45, 0, 0.16)
  }
  return { root, body, weapon, foot, arrow, animate, meshes }
}

export function fighters(scene) {
  const pools = new Map()
  const hero = makeActor(scene, sculpt("hero"))
  const pistol = group(hero.weapon, 0, -0.59, 0.14)
  piece(pistol, "soft", dark, 0, -0.28, 0.13, 0.17, 0.65, 0.26)
  piece(pistol, "soft", 0xebb365, 0, -0.32, 0.28, 0.13, 0.62, 0.055)
  fuse(pistol, plate)
  const blade = group(hero.weapon, 0, -0.59, 0.1)
  piece(blade, "cube", dark, 0, 0, 0.18, 0.14, 0.47, 0.095)
  piece(blade, "gem", trim.hero, 0, 0, 0.94, 0.14, 0.22, 1.6)
  fuse(blade, plate)
  hero.foot.material = new T.MeshBasicMaterial({ color: 0x00dace })
  hero.arrow.visible = false
  function getRig(role) {
    if (!pools.has(role)) {
      pools.set(role, { template: sculpt(role), rigs: [], used: 0 })
    }
    const pool = pools.get(role)
    if (pool.rigs.length === pool.used) {
      pool.rigs.push(makeActor(scene, pool.template))
    }
    return pool.rigs[pool.used++]
  }
  return (game, mode, enemies = game.enemies) => {
    const overview = mode !== "first"
    hero.root.visible = overview
    hero.root.position.copy(game.eye)
    hero.root.position.y -= game.height
    hero.root.rotation.y = game.yaw + Math.PI
    hero.animate(
      game.gait / 10,
      Math.min(1, game.player.v.length() / 5),
      game.blade.guard ? 1 : 0,
      game.blade.flash,
    )
    pistol.visible = game.weapon === "pistol"
    blade.visible = !pistol.visible
    if (pistol.visible) {
      hero.weapon.rotation.set(-Math.PI / 2 - game.pitch - game.cooldown, 0, 0)
    } else if (game.blade.attacking) {
      hero.weapon.rotation.y = (game.blade.progress - 0.5) * 3 * game.blade.side
    }
    for (const pool of pools.values()) {
      pool.used = 0
    }
    for (const enemy of enemies) {
      const since = game.timing.now - (enemy.hitAt ?? -Infinity)
      if (!enemy.health && since > 0.34) {
        continue
      }
      const rig = getRig(enemy.role)
      const { root, body, foot, arrow } = rig
      const major = enemy.boss
      const live = !!enemy.health
      const wind = enemy.turn?.phase === "windup"
      const swing = enemy.turn?.phase === "charge"
      const focus = swing || wind ? enemy.attackAim : game.eye
      root.visible = overview || enemy.p.distanceToSquared(game.eye) > 0.35
      root.position.copy(enemy.p)
      root.position.y -= enemy.high
      const growth =
        mode === "title" || enemy.speed > 0 ? 1 : T.MathUtils.smoothstep(game.time - enemy.born, 0, 0.32)
      const fade = live ? 1 : 1 - T.MathUtils.smoothstep(since, 0.08, 0.34)
      root.scale.setScalar((major ? 2.08 : 1) * Math.max(0.001, growth * fade))
      root.rotation.y = Math.atan2(focus.x - enemy.p.x, focus.z - enemy.p.z)
      const ready = 0.16 + 0.16 * Math.sin(game.time * 3 + enemy.id)
      rig.animate(game.time + enemy.id, enemy.speed, wind ? 1 : ready, enemy.strike)
      if (enemy.exposedUntil > game.time) {
        body.rotation.x = 0.93
      }
      if (since < 0.2) {
        body.rotation.x -= 0.29 * (1 - since * 5)
        body.rotation.z += 0.16 * Math.sin(since * 59)
      }
      for (const mesh of rig.meshes) {
        mesh.material = since < 0.065 ? white : plate
      }
      if (!live) {
        if (enemy.blastOrigin) {
          const velocity = 4.8 + (enemy.id % 5) * 0.65
          const bearing = Math.atan2(enemy.p.x - enemy.blastOrigin.x, enemy.p.z - enemy.blastOrigin.z)
          root.position.x += Math.sin(bearing) * velocity * since
          root.position.z += Math.cos(bearing) * velocity * since
          root.position.y += since * (velocity * 1.5 - 17 * since)
          body.rotation.z += (enemy.id % 2 ? 1 : -1) * since * 4
        }
        body.rotation.x -= since * 4
      }
      arrow.visible = !!enemy.turn && live
      foot.visible = arrow.visible
      arrow.position.y = (major ? 2.82 : 2.55) + 0.1 * Math.sin(game.time * 7)
      foot.material = wind && Math.sin(game.time * 24) > 0 ? outline : warning
    }
    for (const pool of pools.values()) {
      for (let i = pool.used; i < pool.rigs.length; i++) {
        pool.rigs[i].root.visible = false
      }
    }
  }
}
