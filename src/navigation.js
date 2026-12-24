import { zAt } from "./lands.js"
import { highPath, lowPath, onBalcony, pathX } from "../levels/time/level.js"
import { east, west } from "../levels/gravity/level.js"
import { paths } from "../levels/mirror/level.js"

// Aim at the next bend, not through the gap between the two causeways.
function observatoryGuide(game) {
  let path = game.section.path
  if (game.approaching) {
    const high = game.d < 30 ? game.eye.x > 12 : onBalcony(game.eye.x, game.d)
    path = high ? highPath : lowPath
  }
  const d = Math.min(game.d + 5, path[path.length - 1][1])
  return { x: pathX(path, d), z: zAt(d) }
}

function shoreGuide(game) {
  let kind = "main"
  if (game.beat === 1) {
    kind = game.branch ?? (game.eye.z < 0 ? "high" : "low")
  }
  const x = Math.min(game.d + 5, game.nextGate)
  const route = paths.find((path) => path.kind === kind && path.nodes[path.nodes.length - 1][0] >= x)
  if (!route) {
    return { x, z: 0 }
  }
  const nodes = route.nodes
  const next = nodes.findIndex(([at]) => at >= x)
  if (next === 0) {
    return { x, z: nodes[0][1] }
  }
  const [start, z] = nodes[next - 1]
  const [end, target] = nodes[next]
  return { x, z: z + ((target - z) * (x - start)) / (end - start) }
}

export function guidePoint(game) {
  if (game.leaving) {
    return
  }
  if (game.chapter === 2 && game.goals.length) {
    const targets = game.goals[0].h > game.ceiling ? [west, east] : game.goals
    const goal = targets.reduce((nearest, ridge) => {
      return Math.abs(game.eye.x - ridge.x) < Math.abs(game.eye.x - nearest.x) ? ridge : nearest
    })
    return { x: goal.x, z: zAt(goal.d), y: goal.h }
  }
  if (!game.intermission && !game.approaching && !(game.chapter === 4 && game.beat === 1)) {
    return
  }
  switch (game.chapter) {
    case 0:
      return observatoryGuide(game)
    case 1: {
      const { x, z } = game.exitWaypoint
      return { x, z }
    }
    case 4:
      return shoreGuide(game)
    default:
      return { x: 0, z: zAt(Math.min(game.nextGate, game.d + 5)) }
  }
}
