import * as T from "three"
import { observatoryLayout } from "../levels/time/scenery.js"
import { organLayout } from "../levels/thunder/scenery.js"
import { halls } from "../levels/thunder/level.js"
import { gardenLayout } from "../levels/gravity/scenery.js"
import { bankAt } from "../levels/gravity/level.js"
import { templeLayout } from "../levels/fire/scenery.js"
import { edgeAt } from "../levels/fire/level.js"
import { seaLayout } from "../levels/mirror/scenery.js"
import { columns, floorAt, gates, shoreEnd } from "../levels/mirror/level.js"
import { chargeLane, lightningTrail } from "../levels/telegraph.js"
import { guidePoint } from "./navigation.js"
import { zAt } from "./lands.js"
import { group, piece, sides, repeat, fuse } from "./workshop.js"
import { column, orrery } from "./observatory.js"
import { rotor } from "./carillon.js"
import { prefs } from "./ui.js"
import { arbor, fan, lily } from "./botanical.js"
import { maples } from "./maples.js"
import { farShore, moonArch } from "./mirrorSea.js"
import { lookingGlass } from "./lookingGlass.js"

const layouts = [observatoryLayout, organLayout, gardenLayout, templeLayout, seaLayout]

function waymark({ root, m, motions }) {
  const arrow = group(root)
  for (const side of sides) {
    piece(arrow, "soft", 0xffcf5c, side * 0.24, 0, 0, 0.17, 0.08, 0.73, 0, -side * 0.77, 0, 2)
  }
  fuse(arrow, m, false)
  motions.push((game) => {
    const point = guidePoint(game)
    arrow.visible = !!point && point.y === undefined
    if (!arrow.visible) {
      return
    }
    const dx = point.x - game.eye.x
    const dz = point.z - game.eye.z
    const t = Math.min(1, 4 / Math.max(0.1, Math.hypot(dx, dz)))
    arrow.position.set(game.eye.x + dx * t, 0, game.eye.z + dz * t)
    arrow.position.y = game.ground(arrow.position) + 0.21 + 0.07 * Math.sin(game.sceneryTime * 5)
    arrow.rotation.y = -Math.atan2(dx, -dz)
  })
}

function starCourt({ root, m, motions }) {
  const posts = []
  for (const [x, d, width] of [
    [8, 16, 17],
    [-21, 71, 23],
    [25, 135, 29],
  ]) {
    for (const side of sides) {
      for (const depth of [-5, 0, 5]) {
        posts.push([x + side * width, -0.5, zAt(d + depth), 1, 1.3, 1])
      }
    }
  }
  repeat(root, m, posts, (post) => column(post, 0, 0, 0))
  motions.push(orrery(root, m, 8, 10, zAt(32), 5.4))
  motions.push(orrery(root, m, -21, 12, zAt(92), 7))
  motions.push(orrery(root, m, 25, 13, zAt(173), 9))
}

function organWheels({ root, m, motions }) {
  for (const room of halls) {
    const wheel = group(root, room.exitX, 5.42, zAt(room.gate - 0.55))
    rotor(wheel, 1)
    fuse(wheel, m)
    const lamp = new T.PointLight(0x84ddff, 19, 12)
    lamp.position.set(room.center, 4.6, zAt((room.start + room.gate) / 2))
    root.add(lamp)
    motions.push((game) => {
      wheel.rotation.z = game.sceneryTime * 0.45 + game.parries
      lamp.intensity = game.thunder ? 44 : 19
    })
  }
}

function orchard({ root, m, rng }) {
  const trees = []
  const ferns = []
  const blooms = []
  for (const side of sides) {
    for (let d = 0; d < 120; d += 2) {
      const x = bankAt(d, side)
      ferns.push([x + side * 0.7, -0.18, zAt(d), 1, 0.8, 1, 0, rng() * 6, -side * 0.33])
      if (d % 12 === 4) {
        const size = 0.76 + rng() * 0.51
        trees.push([x + side * 5, -2, zAt(d), size, size, size, 0, rng() * 6])
      }
      if (d % 10 === 0) {
        blooms.push([x + side, -0.1, zAt(d), 0.9, 0.9, 0.9, 0, -side * 0.88])
      }
    }
  }
  repeat(root, m, trees, (tree) => arbor(tree, 1), false)
  repeat(root, m, ferns, fan, false)
  repeat(root, m, blooms, lily, false)
}

function courtyardPoint(d, offset, y, margin = 0) {
  const side = Math.sign(offset)
  const x = edgeAt(d, side) * Math.abs(offset) + side * margin
  return new T.Vector3(x, y, zAt(d))
}

function moonCourt({ root, m }) {
  // Fit the original stonework to the four openings of the walkable coast.
  for (const { x, z, radius, angle } of gates) {
    const frame = group(root, x, floorAt(x, z) + radius * 0.45, z)
    frame.rotation.y = angle + Math.PI / 2
    frame.scale.setScalar(0.74)
    moonArch(frame, m, radius / 0.74)
  }
  const accents = group(root)
  for (const [x, z, height] of columns) {
    const base = floorAt(x, z)
    const top = base + height
    piece(accents, "pole", 0x344660, x, base + 0.76 + height / 2, z, 1.42, height, 1.42)
    for (const y of [base + 0.84, top + 0.58, top + 1.02]) {
      piece(accents, "pole", 0xe4b15c, x, y, z, 1.55, 0.09, 1.55, 0, 0, 0, 1)
    }
    piece(accents, "gem", 0xffc964, x, top + 1.8, z, 1.21, 1.63, 1.21, 0, 0, 0, 1)
    piece(accents, "rim", 0xfbd388, x, top + 1.8, z, 0.73, 0.91, 0.73, 0, Math.PI / 2, 0, 1)
  }
  fuse(accents, m)
}

export function expedition(options) {
  const { root, c, pavement, motions } = options
  const update = layouts[c](root, pavement)
  motions.push((game, camera) => update(game, camera, "first", prefs))
  waymark(options)
  motions.push(lightningTrail(root))
  switch (c) {
    case 0:
      starCourt(options)
      break
    case 1:
      organWheels(options)
      break
    case 2:
      orchard(options)
      break
    case 3:
      maples(options, courtyardPoint)
      motions.push(chargeLane(root))
      break
    case 4: {
      moonCourt(options)
      // The shoreline advances along +X. Keep the reflecting plane below
      // both banks and the distant islands outside the entire duel court.
      const shore = group(root)
      shore.rotation.y = -Math.PI / 2
      shore.scale.z = 1.7
      shore.position.x = shoreEnd / 2 - 36 * shore.scale.z
      farShore({ ...options, root: shore })
      return lookingGlass({ ...options, waterX: shoreEnd / 2, waterZ: 0, waterLevel: -0.56 })
    }
  }
}
