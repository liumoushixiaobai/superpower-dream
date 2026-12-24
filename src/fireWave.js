// Fire World only. Both reference builds use this world-space flame surface.
// The existing contact and airborne particle passes run alongside it.
import {
  Color,
  CylinderGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
} from "three"
import { FLARE } from "./powers.js"

const vertexShader = `
  uniform float phase;
  uniform float height;
  uniform float reach;
  uniform bool pillar;
  varying vec2 tex;
  varying float facing;

  void main() {
    tex = uv;
    float theta = uv.x * 6.283185;
    float y = height * uv.y;
    float flow = y * 1.35 - phase * 26.;
    float twist = theta * 4. + flow * .57;
    float curl = .10 * sin(twist) + .065 * sin(9. * theta - flow) + .04 * sin(theta * 14. + flow);
    float radius = reach;
    if (pillar) {
      float flare = .78 + .41 * exp(-y * 1.9) + .15 * sin(flow * .48 + .3);
      radius *= (flare + curl) * (1. - .79 * uv.y * uv.y);
    } else {
      radius -= (uv.y * uv.y * 1.65 - curl) * smoothstep(0., 3., reach);
      y *= .64 + .36 * sin(uv.x * 3.141593);
    }
    vec3 p = vec3(position.x * radius, position.y + y, position.z * radius);
    vec4 world = modelMatrix * vec4(p, 1.);
    vec2 toEye = cameraPosition.xz - world.xz;
    facing = dot(position.xz, toEye / max(length(toEye), .001));
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`
const fragmentShader = `
  uniform float phase;
  uniform float opacity;
  uniform bool pillar;
  varying vec2 tex;
  varying float facing;

  float hash(vec2 p) {
    vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = smoothstep(vec2(0.), vec2(1.), fract(p));
    return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+1.), f.x), f.y);
  }

  void main() {
    if (pillar && facing < -.06) discard;
    float u = tex.x;
    float v = tex.y;
    float lift = v * (pillar ? 9. : 3.5) - phase * (pillar ? 19. : 7.);
    vec2 st = vec2(u * (pillar ? 46. : 19.), lift);
    st.x += 1.3 * sin(lift * 1.4 + u * 22.) + 2.1 * noise(st * .54);
    float flame = .66 * noise(st) + .34 * noise(st * 2.73);
    float heat = flame + .52 - v;
    if (heat < .26) discard;
    vec3 color;
    float alpha = opacity;
    if (pillar) {
      // Ink strokes climb the flanks while the centre stays white-hot.
      float edge = smoothstep(.04, .58, facing + (flame - .5) * .86);
      float vein = smoothstep(.24, .33, flame + .065 * facing);
      float core = smoothstep(.31, .42, heat) * edge * vein;
      color = mix(vec3(.002), vec3(1.), core);
    } else {
      color = mix(vec3(.10,.002,.40), vec3(.68,.09,1.), smoothstep(.28,.61,heat));
      color = mix(color, vec3(1.,.80,1.), smoothstep(.68,.97,heat));
      alpha *= .68 + .32 * smoothstep(.26,.68,heat);
    }
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`

const { smoothstep } = MathUtils
const sectors = 80

export function fireWave() {
  const root = new Group()
  const uniforms = {
    reach: { value: 0 },
    height: { value: 0 },
    phase: { value: 0 },
    opacity: { value: 0 },
    pillar: { value: false },
  }
  const curtain = new PlaneGeometry(1, 1, sectors, 32)
  const positions = curtain.attributes.position.setUsage(DynamicDrawUsage)
  const material = new ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  })
  material.forceSinglePass = true
  const surface = new Mesh(curtain, material)
  surface.frustumCulled = false
  root.add(surface)

  // Larger tongues and thin strokes follow different trajectories.
  const shape = new CylinderGeometry(1, 1, 1, 6, 14, true)
  const verts = shape.attributes.position
  for (let i = 0; i < verts.count; i++) {
    const u = verts.getY(i) + 0.5
    const taper = Math.sin(u * Math.PI) ** 0.65 * (1 - 0.48 * u)
    verts.setX(i, verts.getX(i) * taper + Math.sin(u * 7) * u * 1.7)
    verts.setZ(i, verts.getZ(i) * taper)
  }
  const tongues = new InstancedMesh(
    shape,
    new MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false }),
    86,
  )
  tongues.frustumCulled = false
  root.add(tongues)
  const part = new Object3D(),
    point = new Vector3(),
    color = new Color()

  function draw(wave, eye, ground) {
    const { center, yaw, skill } = wave
    const t = wave.age / FLARE
    const pillar = skill.level === 2
    const rise = smoothstep(t, 0.12, 0.49)
    const distance = Math.hypot(center.x - eye.x, center.z - eye.z)
    // Near a rival eruption the camera can be exactly on the axis.
    // A minimum ring keeps the black strokes visible around the player.
    const inner = Math.min(skill.radius * 0.38, Math.max(0.65, distance * 0.22))
    const reach = pillar ? inner * (0.48 + 0.52 * rise) : skill.radius * smoothstep(t, 0.09, 0.64)
    const lift = pillar ? 9 * smoothstep(t, 0.62, 1) ** 2 : 0
    const opacity = smoothstep(t, 0, 0.105) * (1 - smoothstep(t, 0.65, 1))
    uniforms.reach.value = reach
    uniforms.height.value = pillar ? 0.18 + 15 * rise : 0.25 + 2.8 * smoothstep(t, 0.1, 0.4)
    uniforms.phase.value = t
    uniforms.pillar.value = pillar
    uniforms.opacity.value = opacity
    root.position.set(center.x, 0, center.z)

    // Store radial direction and actual floor height per column. The
    // shader adds moving crests without moving the collision boundary.
    for (let i = 0; i <= sectors; i++) {
      const angle = yaw + (i / sectors - (pillar ? 0 : 0.5)) * skill.angle
      const x = -Math.sin(angle),
        z = -Math.cos(angle)
      point.set(center.x + x * reach, center.y, center.z + z * reach)
      const base = ground(point) + lift
      for (let j = i; j < positions.count; j += sectors + 1) positions.setXYZ(j, x, base, z)
    }
    positions.needsUpdate = true
    const outer = Math.min(skill.radius, Math.max(1.95, distance * 0.61))
    tongues.material.opacity = opacity * (pillar ? 1 : smoothstep(reach, 1.2, 3.2))
    tongues.visible = tongues.material.opacity > 0
    if (!tongues.visible) return
    for (let i = 0; i < tongues.count; i++) {
      const angle = yaw + (((i * 0.618034) % 1) - 0.5) * skill.angle
      const seed = 0.5 + 0.5 * Math.sin(i * 63.1)
      const thin = i >= 21
      const u = smoothstep(t, 0.09 + seed * 0.25, 0.71 + seed * 0.29)
      let radius, height, width, base, tilt
      if (pillar) {
        radius = inner + (outer - inner) * (0.19 + 0.81 * seed) * (0.42 + 0.58 * u)
        const scale = MathUtils.clamp(distance / 6, 0.32, 1)
        height = thin ? 0.16 + seed * 0.82 : (2.1 + 5 * (1 - seed)) * Math.sin(Math.PI * u)
        width = scale * (thin ? 0.024 : 0.15 + 0.09 * (1 - seed))
        base = thin ? u * 12 : u * 3.5 + lift
        tilt = scale * (0.05 + 0.12 * seed)
        color.setHex(i % 3 === 0 ? 0xffffff : 0x090612)
      } else {
        radius = reach * (1 - (thin ? 0.08 : 0.34) * seed)
        height = (thin ? 0.34 : 1.52) * (1.36 - seed) * Math.sin(Math.PI * u)
        width = thin ? 0.021 : 0.15
        base = thin ? seed * 1.9 + u : 0
        tilt = thin ? -1.37 : -0.58
        color.setHex(thin ? 0xffecff : 0xbe61ff)
      }
      const x = -Math.sin(angle) * radius,
        z = -Math.cos(angle) * radius
      point.set(center.x + x, center.y, center.z + z)
      part.position.set(x, ground(point) + base + height * Math.cos(tilt) * 0.5, z)
      part.rotation.set(tilt, angle, 0.11 * Math.sin(i + t * 8), "YXZ")
      part.scale.set(width, height, width)
      part.updateMatrix()
      tongues.setMatrixAt(i, part.matrix)
      tongues.setColorAt(i, color)
    }
    tongues.instanceMatrix.needsUpdate = true
    tongues.instanceColor.needsUpdate = true
  }
  return { root, draw }
}
