import { studio } from "./actorStudio.js"
import { stormRay, snowStag } from "./actorMajors.js"
import { orbitCast } from "./orbitCast.js"
import { stormCast } from "./stormCast.js"
import { groveCast } from "./groveCast.js"
import { snowCast } from "./snowCast.js"
import { stageCast } from "./stageCast.js"
import { mirrorSelf } from "./mirrorSelf.js"
import { fall } from "./actorFall.js"

// Combat role is deliberately separate from the chapter-specific model, name and gestures.
const principals = { driver: stormRay, general: snowStag }
const companies = [orbitCast, stormCast, groveCast, snowCast, stageCast]
export function creature(parent, material, actor, chapter) {
  if (actor.role === "machine") return fall(mirrorSelf(parent, material), material, chapter, true)
  const art = studio(parent, material, actor, chapter)
  const sculpt = principals[actor.role] || companies[chapter]
  sculpt(art)
  return fall(art.finish(), material, chapter, actor.boss)
}
