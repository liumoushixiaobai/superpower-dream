import * as T from "three"
import { zAt } from "../src/lands.js"
import { seed } from "../src/random.js"
export function daylight(scene) {
  const mist = new T.Color(0xdcebf3)
  scene.background = mist
  scene.fog = new T.FogExp2(mist, 0.022)
  const sun = new T.DirectionalLight(0xfff2d8, 2.05)
  sun.castShadow = true
  sun.shadow.mapSize.set(1536, 1536)
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 107 })
  sun.shadow.normalBias = 0.034
  sun.shadow.bias = -0.00028
  scene.add(sun, sun.target, new T.HemisphereLight(0xeff8ff, 0xb4becd, 1.55))
  const sky = new T.Mesh(
    new T.SphereGeometry(165, 32, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 direction;
      void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 direction;
      void main(){
        vec3 n=normalize(direction);
        float light=max(0.,dot(n,normalize(vec3(-.59,.48,-1.))));
        vec3 c=mix(vec3(.79,.89,.94),vec3(.21,.54,.78),smoothstep(-.06,.6,n.y));
        c+=vec3(.7,.49,.26)*(pow(light,32.)*.38+smoothstep(.996,.997,light));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  scene.add(sky)
  return { sky, sun }
}

export function masonry() {
  const cube = new T.BoxGeometry()
  const rock = new T.IcosahedronGeometry(1, 0)
  const pine = new T.ConeGeometry(1, 1, 6)
  const hoop = new T.TorusGeometry(1, 0.05, 6, 48)
  const objects = new Map()
  const dummy = new T.Object3D()
  function place(shape, x, y, d, w, h, length, color, yaw = 0, slope = 0, tilt = 0) {
    dummy.position.set(x, y, zAt(d))
    dummy.rotation.set(slope, yaw, tilt, "YXZ")
    dummy.scale.set(w, h, length)
    dummy.updateMatrix()
    if (!objects.has(shape)) {
      objects.set(shape, [])
    }
    objects.get(shape).push({ matrix: dummy.matrix.clone(), color })
  }
  function block(...args) {
    place(cube, ...args)
  }
  const random = seed(12)

  function addTo(scene, material = new T.MeshLambertMaterial()) {
    for (const [shape, items] of objects) {
      const instances = new T.InstancedMesh(shape, material, items.length)
      items.forEach(({ matrix, color }, index) => {
        instances.setMatrixAt(index, matrix)
        instances.setColorAt(index, new T.Color(color))
      })
      instances.castShadow = true
      instances.receiveShadow = true
      scene.add(instances)
    }
  }
  return { cube, rock, pine, hoop, place, block, random, addTo }
}

// In the campaign the same vertices carry the chapter's tiled material.
// Project in metres so the pattern stays continuous across the fork and ramps.
export function floorMesh(geometry, tint, pavement) {
  if (pavement) {
    const positions = geometry.attributes.position
    const uv = []
    const colors = []
    const color = new T.Color(tint)
    for (let i = 0; i < positions.count; i++) {
      uv.push(positions.getX(i) / 7, -positions.getZ(i) / 7)
      colors.push(color.r, color.g, color.b)
    }
    geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2))
    geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3))
  }
  const floor = new T.Mesh(geometry, pavement ?? new T.MeshLambertMaterial({ color: tint }))
  floor.receiveShadow = true
  return floor
}
