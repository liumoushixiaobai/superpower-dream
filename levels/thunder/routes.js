import { Box3, Ray, Vector3 } from "three"
import { zAt } from "../../src/lands.js"
import { halls } from "./level.js"

export const clearance = 0.52
const ray = new Ray()
const contact = new Vector3()

function clear(from, to, obstacles) {
  const length = from.distanceToSquared(to)
  ray.origin.copy(from)
  ray.direction.subVectors(to, from).normalize()
  for (const box of obstacles) {
    if (ray.intersectBox(box, contact) && from.distanceToSquared(contact) < length) {
      return false
    }
  }
  return true
}

// The halls have at most twelve corners. Precompute distances between them
// so pursuing guards and the exit arrow can both take the shortest open turn.
function routes(room) {
  const solid = room.cover.map(({ x, d, width, depth, height }) => {
    const center = new Vector3(x, height / 2, zAt(d))
    return new Box3().setFromCenterAndSize(center, new Vector3(width, height, depth))
  })
  const bodies = solid.map((box) => box.clone().expandByScalar(clearance))
  // Leave a small tolerance for a guard sliding flush along a wall.
  const obstacles = bodies.map((box) => box.clone().expandByScalar(-0.001))
  const corners = []
  for (const box of bodies) {
    for (const x of [box.min.x - 0.4, box.max.x + 0.4]) {
      for (const z of [box.min.z - 0.4, box.max.z + 0.4]) {
        corners.push(new Vector3(x, 1, z))
      }
    }
  }
  const distances = corners.map((a) =>
    corners.map((b) => (clear(a, b, obstacles) ? a.distanceTo(b) : Infinity)),
  )
  for (let k = 0; k < corners.length; k++) {
    for (const row of distances) {
      for (let j = 0; j < corners.length; j++) {
        row[j] = Math.min(row[j], row[k] + distances[k][j])
      }
    }
  }

  function waypoint(from, to) {
    if (clear(from, to, obstacles)) {
      return to
    }
    const ends = corners.map((corner) => (clear(corner, to, obstacles) ? corner.distanceTo(to) : Infinity))
    let nearest = Infinity
    let turn
    for (const [i, corner] of corners.entries()) {
      if (!clear(from, corner, obstacles)) {
        continue
      }
      const start = from.distanceTo(corner)
      for (const [j, end] of ends.entries()) {
        const length = start + distances[i][j] + end
        if (length < nearest) {
          nearest = length
          turn = corner
        }
      }
    }
    return turn
  }

  function slide(p) {
    for (const { min, max } of bodies) {
      if (p.x <= min.x || p.x >= max.x || p.z <= min.z || p.z >= max.z) {
        continue
      }
      const x = p.x - min.x < max.x - p.x ? min.x : max.x
      const z = p.z - min.z < max.z - p.z ? min.z : max.z
      if (Math.abs(p.x - x) < Math.abs(p.z - z)) {
        p.x = x
      } else {
        p.z = z
      }
    }
  }

  // Suppress sidesteps on the last metre around a corner. A guard that
  // regains sight of the player must not immediately strafe behind it again.
  function lateralRoom(p) {
    let space = 1
    for (const box of bodies) {
      space = Math.min(space, box.distanceToPoint(p))
    }
    return space
  }

  return { solid, slide, waypoint, lateralRoom }
}

export const hallRoutes = halls.map(routes)
