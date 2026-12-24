import { Campaign } from "./campaign.js"
import { Observatory } from "../levels/time/combat.js"
import { courts as observatory } from "../levels/time/level.js"
import { WindOrgan } from "../levels/thunder/combat.js"
import { halls } from "../levels/thunder/level.js"
import { Garden } from "../levels/gravity/combat.js"
import { gardens } from "../levels/gravity/level.js"
import { FireCourt } from "../levels/fire/combat.js"
import { courts as temple } from "../levels/fire/level.js"
import { MirrorSea, encounters } from "../levels/mirror/combat.js"

const lancer = { role: "lancer" }
const hammer = { role: "hammer", high: 1.58 }
const snowChild = { role: "beast" }
const runner = { role: "dog", high: 0.7 }
const shield = { role: "shield" }
const pursuit = (pace) => (pace > 0.96 ? runner : shield)

// The playable layouts own their sections, terrain, spawn points and attack turns.
// Story, replay, tour and retry all enter through the same chapter definition.
export const chapters = [
  { rooms: observatory, melee: () => lancer, create: (index, run) => new Observatory(7, index, 0, run) },
  {
    rooms: halls,
    boss: "driver",
    melee: pursuit,
    ranged: "rifle",
    create(index, run) {
      const game = new WindOrgan(12, index, 1, run)
      if (index === 0) {
        // Start in the familiar world. Thunder has not been used yet, even for F (previous world).
        game.selected = 1
        game.setWorld(game.selected)
      }
      return game
    },
  },
  {
    rooms: gardens,
    melee: () => hammer,
    ranged: "lens",
    create: (index, run) => new Garden(10, index, 2, run),
  },
  {
    rooms: temple,
    melee: (pace) => (pace < 0.93 ? hammer : snowChild),
    boss: "general",
    create: (index, run) => new FireCourt(index, run),
  },
  {
    rooms: encounters,
    melee: pursuit,
    ranged: "lens",
    boss: "machine",
    create: (index, run) => new MirrorSea(index, run),
  },
]

export function createChapter(chapter, mode, checkpoint, feedback, showAll = false, seed) {
  if (mode === "trial") {
    return new Campaign(0, mode, checkpoint, feedback, seed)
  }
  const layout = chapters[chapter]
  return layout.create(checkpoint, { mode, feedback, showAll, seed, roster: layout })
}
