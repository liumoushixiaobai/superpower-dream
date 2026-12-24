// Both combat views use relative mouse motion. When an embedded browser
// refuses pointer lock it stops sending motion at the edge of the screen.
export function createMouseLook(canvas, { turn, pause, wheel }) {
  let active = false
  let requesting = false
  let edge = 0

  async function requestLock() {
    if (!canvas.requestPointerLock || requesting || document.pointerLockElement === canvas) {
      return
    }
    requesting = true
    try {
      await canvas.requestPointerLock()
    } catch {
      requesting = false
    }
  }

  document.addEventListener("pointerlockerror", () => {
    requesting = false
  })
  document.addEventListener("pointerlockchange", () => {
    requesting = false
    edge = 0
    // Escape can release the pointer before the acquisition event arrives.
    // Read the current owner instead of inferring it from the last event.
    if (document.pointerLockElement === canvas && !active) {
      document.exitPointerLock()
    } else if (!document.pointerLockElement && active) {
      pause()
    }
  })

  // Retry on a direct gesture inside the canvas, e.g. after a browser
  // rejects a quick resume right after Escape.
  canvas.addEventListener("mousedown", (event) => {
    if (active && event.button === 0) {
      requestLock()
    }
  })
  window.addEventListener("mousemove", (event) => {
    if (!active || event.sourceCapabilities?.firesTouchEvents) {
      return
    }
    const { movementX, movementY, clientX } = event
    if (wheel?.open) {
      edge = 0
      wheel.move(movementX, movementY)
      return
    }
    turn(movementX * 0.0021, movementY * 0.0021)
    if (document.pointerLockElement !== canvas && movementX) {
      edge = 0
      if (event.target !== canvas) {
        return
      }
      if (clientX <= 3 && movementX < 0) {
        edge = -1
      } else if (clientX >= innerWidth - 4 && movementX > 0) {
        edge = 1
      }
    }
  })
  document.addEventListener("mouseleave", () => {
    edge = 0
  })

  return {
    enter() {
      active = true
      requestLock()
    },
    leave() {
      active = false
      edge = 0
      if (document.pointerLockElement === canvas) {
        document.exitPointerLock()
      }
    },
    advance(dt) {
      if (wheel?.open) {
        edge = 0
      }
      if (edge) {
        turn(edge * 2.8 * dt, 0)
      }
    },
  }
}
