// Dense pieces and liquid beads use separate closed meshes. The two batches are
// reused across the entire chapter, including reflected views of the same frame.
import * as T from "three"
import { V, sin, cos } from "./workshop.js"
const Y = V(0, 1, 0)
const sky = new T.Color(0xadfdff),
  peach = new T.Color(0xff9965),
  seed = new T.Color(0xffdc6a),
  frost = new T.Color(0xf5fbff)
function pool(root, geometry, material) {
  const mesh = new T.InstancedMesh(geometry, material, MOBILE ? 56 : 112)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled = false
  mesh.count = 0
  root.add(mesh)
  return mesh
}
function liquid(root) {
  const sphere = new T.SphereGeometry(1, MOBILE ? 7 : 11, MOBILE ? 5 : 8),
    pos = sphere.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const h = pos.getY(i),
      width = 0.94 + 0.34 * h
    pos.setXYZ(i, pos.getX(i) * width, h, pos.getZ(i) * width)
  }
  sphere.computeVertexNormals()
  return pool(
    root,
    sphere,
    new T.ShaderMaterial({
      vertexShader: `varying vec3 view,n,dye;
    void main(){
      mat3 m=mat3(instanceMatrix);
      vec3 norm=normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
      n=normalize(normalMatrix*m*norm);
      dye=instanceColor;
      vec4 v=modelViewMatrix*instanceMatrix*vec4(position,1.);
      view=-v.xyz;
      gl_Position=projectionMatrix*v;
    }`,
      fragmentShader: `varying vec3 view,n,dye;
    void main(){
      vec3 N=normalize(n),V=normalize(view);
      float rim=pow(1.-max(0.,dot(N,V)),2.);
      float gleam=smoothstep(.78,.94,dot(N,normalize(vec3(-.44,.53,.77))));
      float band=smoothstep(.15,.69,-N.y);
      float ink=smoothstep(.009,.09,dye.g);
      vec3 light=dye*(.43+.57*band)+mix(vec3(.19,.17,.30),vec3(.65,.98,1.),ink)*(rim*.78+gleam);
      gl_FragColor=vec4(light,1.);
      #include <colorspace_fragment>
    }`,
    }),
  )
}
export function debris(root, { flare, spark, strip }) {
  const drops = liquid(root)
  const grit = pool(
    root,
    new T.DodecahedronGeometry(1),
    new T.MeshStandardMaterial({ roughness: 0.93, flatShading: true }),
  )
  const pose = new T.Object3D(),
    tint = new T.Color(),
    delta = V(),
    tail = V(),
    p = V(),
    b = V()
  function add(mesh, tone) {
    if (mesh.count >= mesh.instanceMatrix.count) return
    pose.updateMatrix()
    mesh.setMatrixAt(mesh.count, pose.matrix)
    mesh.setColorAt(mesh.count++, tone)
  }
  function bead(a, v, f, scale, u, q) {
    const ink = f.material === "ink",
      size = (ink ? 0.025 + 0.011 * q : 0.018 + 0.009 * q) * scale * (1 - u * u)
    if (size < 0.003) return
    delta.copy(v).multiplyScalar(1 / (1 + 1.67 * f.age) ** 2)
    delta.y += f.vy
    pose.position.copy(a)
    pose.scale.set(size, size * (1.08 + Math.min(1.97, 0.39 * delta.length())), size)
    pose.quaternion.setFromUnitVectors(Y, delta.normalize())
    add(drops, ink ? tint.setHex(0x190d2b) : tint.setHex(f.material === "wet" ? 0x1eb7cc : 0x2ca4d9))
    if (ink) {
      tail.copy(a).addScaledVector(delta, -size * 6)
      strip(a, tail, size * 0.55, 0.001, tint.setHex(0x715db1), 0.56 * (1 - u), 0)
      return
    }
    tail.copy(a).addScaledVector(delta, -size * 6.4)
    strip(a, tail, size * 0.76, 0.001, sky, 0.71 * (1 - u), 0)
    if (q > 0.36) flare(a, size * 2.3, sky, 0.86 * (1 - u), true)
  }
  function pebble(a, f, scale, u, r, q, theta, base) {
    pose.position.copy(a)
    const size = (0.042 + 0.023 * r) * scale * (1 - u * u) * (f.material === "coal" ? 0.51 : 1)
    if (size < 0.002) return
    pose.rotation.set(theta + f.age * 7, r * 3 + f.age * 13, theta - f.age * 9)
    pose.scale.set(size * (1 + 0.37 * q), size * (1.08 + q * 0.39), size * (0.76 - 0.23 * q))
    add(grit, tint.copy(base).multiplyScalar(1 + 0.38 * r))
  }
  // Two-stage response: dust breaks off from a narrow, directional cone,
  // while less dense motes retain a drifting curl after the initial kick.
  function mist(f, x, y, scale, quiet, foot) {
    const { material: m, age: t, normal: n, seed: key, p: origin } = f
    const organic = m === "leaf",
      heated = m === "coal" || f.kind === "blast",
      snow = m === "snow"
    const glass = m === "mirror" || m === "shell",
      fiber = m === "wood" || m === "silk" || m === "paper"
    if (!(organic || heated || snow || glass || fiber || m === "stone")) return
    const count = quiet ? 4 : foot ? 7 : organic || heated ? 26 : 16
    for (let j = 0; j < count; j++) {
      const r = sin(j * 27.341 + key),
        q = cos(j * 14.35 + key),
        angle = j * 2.4 + key
      const u = t / ((0.73 + 0.21 * q) * (glass ? 0.41 : heated || snow || organic ? 0.88 : 0.62))
      if (u >= 1) continue
      const w = (1 - Math.exp(-(t + 0.009) * (heated ? 5 : 8))) * scale * (0.59 + 0.29 * r)
      delta
        .copy(n)
        .multiplyScalar(0.48 + 0.34 * q)
        .addScaledVector(x, cos(angle))
        .addScaledVector(y, sin(angle))
      if (f.blade) delta.addScaledVector(x, f.side * 0.85)
      p.copy(origin).addScaledVector(delta, w)
      p.y += f.vertical * 0.35 + (heated ? 1.57 : organic ? 0.52 : snow ? -0.21 : 0.035) * t
      p.x += t * 0.22 * sin(angle + 7 * t)
      if (foot && p.y < origin.y) continue
      const size = (0.043 + 0.024 * q) * scale * (1 - u)
      const c = organic ? (j % 4 ? seed : peach) : snow ? frost : heated ? peach : glass ? sky : seed
      if (fiber || glass || heated || (organic && j % 5 === 0)) {
        b.copy(p).addScaledVector(delta, -size * (glass ? 4 : 2.6))
        if (heated) b.y -= 0.056 * (1 - u)
        spark(p, b, size * 0.39, 0.001, c, (1 - u) * 0.85)
      }
      if (!fiber) flare(p, size * (organic ? 2.1 : 1.38), c, 1 - u * u, glass || j % 5 === 0)
    }
  }
  return { drops, grit, bead, pebble, mist }
}
