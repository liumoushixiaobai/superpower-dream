import { Vector3 } from "three"
import { actorContact } from "../src/contact.js"

export const chainSize = 4
export const shockDamage = 0.5
const chainChance = 0.15
export const chainRate = chainChance * 100 + "%"
const castRange = 18
const jumpRange = 7

export function triggersChain(game) {
  return game.random() < chainChance
}

// Start near the crosshair. Each subsequent jump chooses the nearest
// exposed target from the previous impact, never through a closed door.
function nextTarget(game, targets) {
  const first = targets.length === 0
  const start = first ? game.eye : targets[targets.length - 1].p
  const direction = new Vector3()
  const aim = game.aim
  let best
  let bestScore = -Infinity
  for (const enemy of game.enemies) {
    if (!enemy.health || targets.includes(enemy)) {
      continue
    }
    direction.subVectors(enemy.p, start)
    const distance = direction.length()
    if (distance > (first ? castRange : jumpRange)) {
      continue
    }
    direction.normalize()
    const score = first ? aim.dot(direction) : -distance
    if (score <= bestScore || (first && score < 0.5)) {
      continue
    }
    if (game.trace(start, direction, distance).distance < distance - 0.001) {
      continue
    }
    best = enemy
    bestScore = score
  }
  return best
}

export function discharge(game, struck) {
  const first = struck ?? nextTarget(game, [])
  if (!first) {
    return
  }
  // Weapon hits have already rolled once. A manual cast always hits its
  // first target, then makes the same single roll for the entire chain.
  const chains = !!struck || triggersChain(game)
  const targets = [first]
  while (chains && targets.length < chainSize) {
    const target = nextTarget(game, targets)
    if (!target) {
      break
    }
    targets.push(target)
  }
  game.lightning = { at: game.time, points: targets.map((target) => target.p.clone()) }
  game.soundFX.push("discharge")
  for (const target of targets) {
    // A weapon hit already includes the first shock in its damage.
    if (target !== struck) {
      game.hurtActor(target, shockDamage, false)
      actorContact(game, target, target.p, null, "lightning")
    }
  }
}
