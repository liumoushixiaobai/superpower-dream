import { arena, coast, columns, crescents, floorAt, gates, inlet, walls } from "./level.js"

// X runs towards sunrise. The shoreline and the cut through the middle are
// the very same contours used to extrude the visible floor in the viewer.
function inside(outline, x, z) {
  let contained = false
  let previous = outline[outline.length - 1]
  for (const point of outline) {
    const above = point[1] > z
    const previousAbove = previous[1] > z
    if (above !== previousAbove) {
      const cut = ((previous[0] - point[0]) * (z - point[1])) / (previous[1] - point[1]) + point[0]
      if (x < cut) {
        contained = !contained
      }
    }
    previous = point
  }
  return contained
}

export function onShore(x, z) {
  return inside(coast, x, z) && !inside(inlet, x, z)
}

const blocks = walls.map(({ x, z, width, depth, h }) => ({
  x,
  z,
  width: width / 2 + 0.065,
  depth: depth / 2 + 0.065,
  top: h + 0.075,
}))
for (const [x, z, h] of columns) {
  blocks.push({ x, z, width: 0.74, depth: 0.74, top: floorAt(x, z) + h + 1.8 })
}
for (const { x, z, radius, angle } of gates) {
  for (const side of [-1, 1]) {
    const foot = side * radius * Math.sqrt(1 - 0.45 ** 2)
    blocks.push({
      x: x + Math.sin(angle) * foot,
      z: z + Math.cos(angle) * foot,
      width: 0.94,
      depth: 0.78,
      top: floorAt(x, z) + 1.2,
    })
  }
}

export function surface(x, z, margin = 0) {
  let y = floorAt(x, z)
  for (const block of blocks) {
    if (Math.abs(x - block.x) < block.width + margin && Math.abs(z - block.z) < block.depth + margin) {
      y = Math.max(y, block.top)
    }
  }
  if (Math.abs(x - arena.x) < 16) {
    const radius = Math.hypot(x - arena.x, z - arena.z)
    const angle = ((Math.atan2(z - arena.z, x - arena.x) * 180) / Math.PI + 360) % 360
    for (const arc of crescents) {
      if (radius < arc.r - margin || radius > arc.r + 1.1 + margin) {
        continue
      }
      const padding = (margin * 180) / (Math.PI * arc.r)
      if (angle >= arc.from - padding && angle <= arc.to + padding) {
        y = Math.max(y, arc.h + 0.15)
      }
    }
  }
  return y
}

export function hitsGate(p) {
  for (const gate of gates) {
    const dx = p.x - gate.x
    if (Math.abs(dx) > 1) {
      continue
    }
    const dz = p.z - gate.z
    const plane = dx * Math.cos(gate.angle) - dz * Math.sin(gate.angle)
    if (Math.abs(plane) > 0.42) {
      continue
    }
    const height = p.y - floorAt(gate.x, gate.z) - gate.radius * 0.45
    const radius = Math.hypot(dz * Math.cos(gate.angle) + dx * Math.sin(gate.angle), height)
    if (Math.hypot(plane, radius - gate.radius) < 0.42) {
      return true
    }
  }
  return false
}

// A shared walking field steers pursuers around the cove, crescent walls
// and the steep side of the ridge. Gunfire uses the actual 3D sight line.
function walkingGrid() {
  const nodes = new Map()
  for (let x = -3; x <= 153; x++) {
    for (let z = -20; z <= 20; z++) {
      if (!onShore(x, z) || surface(x, z, 0.38) > floorAt(x, z) + 0.15) {
        continue
      }
      const node = { x, z, y: floorAt(x, z), adjacent: [] }
      nodes.set(x * 64 + z, node)
      for (const offset of [-64, -1, -65, -63]) {
        const other = nodes.get(x * 64 + z + offset)
        if (!other || Math.abs(other.y - node.y) > 0.58) {
          continue
        }
        const middle = surface((x + other.x) / 2, (z + other.z) / 2, 0.3)
        if (middle > Math.max(node.y, other.y) + 0.12) {
          continue
        }
        node.adjacent.push(other)
        other.adjacent.push(node)
      }
    }
  }
  return nodes
}

const grid = walkingGrid()
function closest(p) {
  const key = Math.round(p.x) * 64 + Math.round(p.z)
  const exact = grid.get(key)
  if (exact) {
    return exact
  }
  let best
  let distance = Infinity
  for (let x = -2; x <= 2; x++) {
    for (let z = -2; z <= 2; z++) {
      const node = grid.get(key + x * 64 + z)
      if (!node) {
        continue
      }
      const gap = (node.x - p.x) ** 2 + (node.z - p.z) ** 2
      if (gap < distance) {
        distance = gap
        best = node
      }
    }
  }
  return best
}

export class Pursuit {
  next = new Map()
  waypoint(from, target) {
    const start = closest(from)
    const goal = closest(target)
    if (!goal || !start || start === goal) {
      return target
    }
    if (this.goal !== goal) {
      this.goal = goal
      this.next.clear()
      this.next.set(goal, goal)
      const queue = [goal]
      for (const node of queue) {
        for (const neighbor of node.adjacent) {
          if (this.next.has(neighbor)) {
            continue
          }
          this.next.set(neighbor, node)
          queue.push(neighbor)
        }
      }
    }
    return this.next.get(start) ?? target
  }
}
