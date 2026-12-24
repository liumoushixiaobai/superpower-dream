import * as T from "three"
import { zAt } from "../../src/lands.js"
import { masonry } from "../architecture.js"
import { bayWidth, doorX, halls } from "./level.js"

const blue = 0x36deff
const frost = 0xc4fbff
const navy = 0x0b193e
const violet = 0x877aff
const tube = new T.CylinderGeometry(1, 1, 1, 24)
const collar = new T.TorusGeometry(1, 0.075, 6, 28)
const bolt = new T.ShapeGeometry(
  new T.Shape([
    new T.Vector2(0.04, 0.5),
    new T.Vector2(-0.31, -0.05),
    new T.Vector2(-0.04, -0.05),
    new T.Vector2(-0.16, -0.5),
    new T.Vector2(0.34, 0.12),
    new T.Vector2(0.06, 0.12),
    new T.Vector2(0.26, 0.5),
  ]),
)

// Bend a pair of luminous ribbons between fixed electrodes. The jitter
// tapers to zero at the terminals, and the halo uses the same depth test
// as the core so a discharge cannot shine through an insulating cabinet.
export function arcMaterial() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    blending: T.AdditiveBlending,
    uniforms: { time: { value: 0 }, energy: { value: 0 } },
    vertexShader: `
      uniform float time;
      varying vec2 ribbon;
      varying float phase;
      float hash(float n) {
        return fract(sin(n * 4.21) * 1583.45) - .5;
      }
      void main() {
        phase = instanceMatrix[3].x * .91 + instanceMatrix[3].z + float(gl_InstanceID);
        float pulse = time * 7. + phase;
        float id = uv.x * 64.;
        float k = floor(pulse) * 97.;
        float change = smoothstep(.38, 1., fract(pulse));
        float kink = mix(hash(id + k), hash(id + k + 97.), change);
        float wave = sin(id * .31 + phase + time * 3.) + .62 * sin(id * .83 - phase - time * 4.);
        vec3 point = position;
        point.y += (.145 * wave + kink * .27) * sin(uv.x * 3.141593);
        ribbon = vec2(uv.x, position.y);
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(point, 1.);
      }`,
    fragmentShader: `
      varying vec2 ribbon;
      varying float phase;
      uniform float time, energy;
      void main() {
        float r = abs(ribbon.y);
        float core = 1. - smoothstep(.008, .017 + .6 * fwidth(ribbon.y), r);
        float spark = .82 + .18 * sin(phase - time * 9. + ribbon.x * 17.);
        vec3 color = vec3(.85, 1., 1.) * core + vec3(.07,.55,1.) * exp(-25. * r)
                   + vec3(.115,.13,.89) * exp(-7. * r);
        gl_FragColor = vec4(color, spark * (.84 + .55 * energy));
      }`,
  })
}

function coil(body, lights, x, d, bottom, height) {
  const radius = 0.42
  body.place(tube, x, bottom + height / 2, d, radius, height, radius, navy)
  for (const end of [bottom, bottom + height]) {
    body.place(tube, x, end, d, 0.55, 0.14, 0.55, 0x769abc)
    lights.place(tube, x, end, d, 0.56, 0.062, 0.56, frost)
  }
  for (let i = 1; i <= 5; i++) {
    const y = bottom + (height * i) / 6
    lights.place(collar, x, y, d, 0.48, 0.48, 0.48, i % 2 ? blue : violet, 0, Math.PI / 2)
  }
}

function circuit(body, lights, x, from, to) {
  const d = (from + to) / 2
  body.block(x, 0.013, d, 0.28, 0.024, to - from, navy)
  lights.block(x, 0.028, d, 0.065, 0.012, to - from, blue)
  for (let at = from + 1; at < to; at += 3) {
    lights.block(x, 0.029, at, 0.18, 0.016, 0.3, frost)
  }
}

export function powerGrid(scene, interior, base, high) {
  const lights = masonry()
  const floor = masonry()
  const strip = new T.PlaneGeometry(1, 1, 64)
  const material = arcMaterial()
  const pose = new T.Object3D()
  const rooms = []
  const warnings = []

  for (const room of halls) {
    const { ceiling } = room
    const bridgeHeight = ceiling - 2.45
    const spans = []
    function arc(x, y, d, length, spread, vertical = false, side = false) {
      pose.position.set(x, y, zAt(d))
      pose.rotation.set(0, side ? Math.PI / 2 : 0, vertical ? Math.PI / 2 : 0)
      pose.scale.set(length, spread, 1)
      pose.updateMatrix()
      spans.push(pose.matrix.clone())
    }

    // The first bridge is framed by the entry; the second marks the exit.
    for (const [x, d] of [
      [room.x, room.start + 10],
      [room.exitX, room.gate - 3],
    ]) {
      for (const side of [-1, 1]) {
        const end = x + side * 4.3
        coil(high, lights, end, d, bridgeHeight + 0.13, ceiling - bridgeHeight - 0.13)
        lights.place(tube, end, bridgeHeight + 0.01, d, 0.21, 0.23, 0.21, blue)
      }
      arc(x, bridgeHeight, d, 8.6, 1.85)
      arc(x, bridgeHeight, d, 8.6, 0.83)
    }

    if (room.waves[0].boss) {
      const { center, gate, back } = room
      const mid = (back + gate) / 2
      for (const r of [6.1, 8.5]) {
        high.place(collar, center, 13.8, mid, r, r, r, 0xbe823e, 0, Math.PI / 2)
        lights.place(collar, center, 13.42, mid, r, r, 1.2, blue, 0, Math.PI / 2)
      }
      for (let i = 0; i < 16; i++) {
        const angle = i * Math.PI / 8
        const x = center + Math.sin(angle) * 7.3
        const d = mid + Math.cos(angle) * 7.3
        coil(high, lights, x, d, i % 2 ? 12 : 10.8, 3.2)
      }
      for (const side of [-1, 1]) {
        const x = center + side * 11.8
        high.place(tube, x, 8.2, gate - 0.4, 3.8, 0.4, 3.8, navy, 0, Math.PI / 2)
        high.place(collar, x, 8.2, gate - 0.72, 3.6, 3.6, 2, 0xffbf51)
        lights.place(collar, x, 8.2, gate - 0.83, 2.8, 2.8, 1, blue)
        lights.place(bolt, x, 8.2, gate - 0.89, 4.4, 4.4, 1, frost)
      }
    }
    for (const side of [-1, 1]) {
      const rail = room.center + side * room.width * 0.26
      const mid = (room.gate + room.back) / 2
      lights.block(rail, ceiling - 0.76, mid, 0.12, 0.065, room.gate - room.back, blue)
      circuit(base, floor, room.center + side * (room.width / 2 - 1.4), room.back, room.gate)
      circuit(base, floor, room.x + side * 2.35, room.back, room.start + 4.8)
    }
    for (const bank of room.cover) {
      const { x, d, height, width, depth } = bank
      floor.place(bolt, x, 1.02, d, 1.55, 1.55, 1, frost, 0, -Math.PI / 2)
      floor.place(collar, x, 1.01, d, 1, 1, 0.4, blue, 0, -Math.PI / 2)
      coil(high, lights, x, d, height, 0.86)
      const gap = ceiling - height - 0.94
      arc(x, ceiling - gap / 2, d, gap, 1.38, true)
      arc(x, ceiling - gap / 2, d, gap, 1.25, true, true)
      for (const side of [-1, 1]) {
        const face = d + side * (depth / 2 + 0.025)
        const size = Math.min(1.65, height - 1.65)
        const center = (height + 0.58) / 2
        const yaw = side < 0 ? 0 : Math.PI
        lights.place(bolt, x, center, face, size, size, 1, frost, yaw)
        lights.place(collar, x, center, face, size * 0.62, size * 0.62, 0.3, blue, yaw)
        const px = x + side * (width / 2 - 0.17)
        lights.block(px, height / 2, d, 0.11, height - 0.28, depth + 0.05, blue)
        lights.block(x + (side * width) / 2, height - 0.35, d, 0.08, 0.065, depth, frost)
        floor.block(x + side * (width / 2 - 0.17), 0.99, d, 0.1, 0.08, depth - 0.32, blue)
        circuit(base, floor, x + side * (width / 2 + 0.42), d - depth / 2 - 0.8, d + depth / 2 + 0.8)
      }
    }
    const arcs = new T.InstancedMesh(strip, material, spans.length)
    spans.forEach((matrix, index) => arcs.setMatrixAt(index, matrix))
    interior.add(arcs)
    rooms.push(arcs)
    for (const port of room.ports) {
      const bridge = new T.InstancedMesh(strip, material, 1)
      pose.position.set(doorX(room, port) - port.side * 0.39, 4.05, zAt(port.d))
      pose.rotation.set(0, Math.PI / 2, 0)
      pose.scale.set(bayWidth, 1.25, 1)
      pose.updateMatrix()
      bridge.setMatrixAt(0, pose.matrix)
      interior.add(bridge)
      warnings.push({ bridge, room, port })
    }
  }
  floor.addTo(scene, new T.MeshBasicMaterial())
  lights.addTo(interior, new T.MeshBasicMaterial())
  return (game, reduced) => {
    material.uniforms.time.value = reduced ? 0 : game.sceneryTime
    const flash = reduced ? 0 : game.storm.flash
    material.uniforms.energy.value = flash + (game.thunder ? 0.45 : 0)
    for (const [index, arcs] of rooms.entries()) {
      arcs.visible = index === game.beat || (game.intermission > 0 && index === game.beat + 1)
    }
    for (const { bridge, room, port } of warnings) {
      bridge.visible = room === game.section && Boolean(game.incoming?.doors.includes(port))
    }
  }
}
