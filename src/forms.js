// Look up the existing joint once, before its first pose. Read only the transform.
// Entries are chapter-local: rest pivot xyz followed by the emission point in joint space.
const pivots = [
  { scribe: [0, 0, 0, 0, 0.08, 0.49] },
  {
    rifle: [0.514, -0.053, 0.353, 0, 0, 1.08],
    winch: [0, -0.417, 0.369, 0, -0.44, 0],
    driver: [0, 0.071, 1.875, 0, 0, 0.07],
    shield: [0, 0.018, 0.653, 0, 0, 0.09],
  },
  {
    magnet: [0, -0.07, 0.04, 0, 0, 0.54],
    drone: [0, -0.061, 0, 0, -0.14, 0.27],
    rocket: [0, 0.16, 0.27, 0, 0, 0.57],
    lens: [0, 0.05, 0.12, 0, 0, 0.59],
  },
  { lens: [0.31, 0.18, 0.369, 0, 0, 1.447], general: [0, 1.04, 0.94, 0, -0.18, 1.04] },
  {
    winch: [0.617, 1.473, 1.142, 0, 0, 0],
    shield: [0, -0.044, 0.173, 0, 0, 0.26],
    lens: [0, 0.133, 0.318, 0, 0, 0.17],
    rocket: [0, 0.618, 0.002, 0, 0.13, 0],
  },
]
const sockets = new WeakMap()
export function emitter(root, chapter, role) {
  const spec = role === "machine" ? [0, 0.14, 0.366, 0, 0, 0] : pivots[chapter]?.[role]
  if (!spec) return
  let node
  root.traverse((o) => {
    const { x, y, z } = o.position
    if (
      !node &&
      o.isGroup &&
      x === spec[0] &&
      y === spec[1] &&
      z === spec[2] &&
      o !== root &&
      o !== root.children[0]
    )
      node = o
  })
  if (node) return { node, spec }
}
export function track(actor, socket) {
  if (socket) sockets.set(actor, socket)
  else sockets.delete(actor)
}
export function locate(actor, out) {
  const socket = sockets.get(actor)
  if (!socket) return false
  socket.node.localToWorld(out.fromArray(socket.spec, 3))
  return true
}
