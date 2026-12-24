import { winterBark, grove, forkTree } from "./winterBark.js"
// Acer palmatum. A tree carries clusters of curved, intersecting sprays,
// each rooted on a twig. The cutouts are drawn once in memory, at load.
import * as T from "three"
import { group, grid, sin, cos, strip, piece, seed, fuse, tau, pi, sides } from "./workshop.js"
import { spot, path, width, floor } from "./lands.js"

function paintSpray() {
  const rand = seed(39671),
    card = document.createElement("canvas")
  card.width = card.height = MOBILE ? 512 : 1024
  const pen = card.getContext("2d")
  pen.scale(card.width / 1024, card.height / 1024)
  pen.lineJoin = "round"
  pen.lineCap = "round"
  const stroke = (x, y, u, v, width, color) => {
    pen.beginPath()
    pen.moveTo(x, y)
    pen.lineTo(u, v)
    pen.strokeStyle = color
    pen.lineWidth = width
    pen.stroke()
  }
  function leaf(x, y, angle, size, brightness) {
    pen.save()
    pen.translate(x, y)
    pen.rotate(angle)
    pen.scale(size * 0.82, size)
    stroke(0, 16, 0, -5, 2, "#7c3518")
    const grad = pen.createLinearGradient(-35, 12, 32, -68)
    const low = brightness < 0.25,
      high = brightness > 0.67
    grad.addColorStop(0, low ? "#771331" : "#b62320")
    grad.addColorStop(0.51, low ? "#da2020" : high ? "#ff6420" : "#fa4017")
    grad.addColorStop(0.91, high ? "#ffab42" : low ? "#fe4622" : "#ff712b")
    grad.addColorStop(1, "#ffb34c")
    for (let i = -3; i <= 3; i++) {
      pen.save()
      pen.rotate(0.618 * i + 0.064 * (rand() - 0.5))
      const h = 1 - 0.051 * i * i
      pen.scale(1 - 0.07 * Math.abs(i), h)
      pen.beginPath()
      pen.moveTo(0, 2)
      // Serrated margins taper to an attenuated point.
      for (let k = 0; k < 5; k++) {
        const x = sin((k + 1) * 0.5) * 13 + 2,
          y = -16 - k * 12
        pen.lineTo(-x, y)
        pen.lineTo(-x + 3, y + 0.4)
      }
      pen.lineTo((rand() - 0.5) * 9, -89 - rand() * 7)
      for (let k = 4; k >= 0; k--) {
        const x = sin((k + 1) * 0.5) * 13 + 2,
          y = -16 - k * 12
        pen.lineTo(x - 3, y + 0.4)
        pen.lineTo(x, y)
      }
      pen.closePath()
      pen.fillStyle = grad
      pen.fill()
      stroke(0, 0.2, 0, -73, 1.21, "#ffcd6c92")
      for (let j = 0; j < 3; j++) {
        const b = -11 - 13 * j
        stroke(0, b, 10, b - 11, 0.88, "#ffda7b70")
        stroke(0, b, -10, b - 11, 0.88, "#ffda7b70")
      }
      if (rand() > 0.91) stroke(-2, -79, 0, -88, 3.8, "#ffe4bbcf")
      pen.restore()
    }
    pen.restore()
  }
  const foliage = []
  for (let i = -4; i <= 4; i++) {
    const u = i / 4
    let x = 511,
      y = 1008
    const bx = 493 + u * 377 + 13 * rand(),
      by = 146 + u * u * 284 + rand() * 80
    for (let j = 1; j <= 6; j++) {
      const f = j / 6,
        nx = 511 + (bx - 511) * Math.pow(f, 1.32) + 18 * sin(i + j * 0.94),
        ny = 1008 + (by - 1008) * f
      stroke(x, y, nx, ny, 10 - 1.12 * j, "#61252b")
      stroke(x - 1, y, nx - 1, ny, 2.6, "#c65e34")
      x = nx
      y = ny
      if (j === 1 || (j === 2 && i % 2)) continue
      for (const s of sides) {
        const a = u * 0.63 + s * (0.63 + rand() * 0.61)
        const px = x + sin(a) * 47,
          py = y - cos(a) * 48
        stroke(x, y, px, py, 2.6, "#973727")
        foliage.push([px, py, a, 0.88 + rand() * 0.56, 0.45 * rand() + f * 0.54])
      }
    }
    foliage.push([bx, by, u * 0.74, 1.22, 0.45 + 0.55 * rand()])
  }
  for (const args of foliage) leaf(...args)
  const sheet = new T.CanvasTexture(card)
  sheet.colorSpace = T.SRGBColorSpace
  sheet.anisotropy = MOBILE ? 1 : 4
  return sheet
}

function fall(root, m, motions, rng, point) {
  // Real folded leaves close to the lens, including the scattered carpet
  // below the handrails. No alpha sorting and no individual leaf draws.
  const geo = new T.BufferGeometry(),
    pos = [],
    idx = []
  for (let i = -3; i <= 3; i++) {
    const a = 0.64 * i,
      r = 1 - 0.053 * i * i
    const start = pos.length / 3
    for (let [w, h, y] of [
      [0, 0, 0],
      [-0.163, 0.38, 0.024],
      [0, 0.48, 0.136],
      [0.163, 0.38, 0.03],
      [0, 1, 0.056],
    ]) {
      pos.push(cos(a) * w + sin(a) * h * r, y, cos(a) * h * r - sin(a) * w)
    }
    for (const j of [0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 3]) idx.push(start + j)
  }
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  const o = new T.Group()
  piece(o, geo, 0xffffff, 0, 0, 0)
  const proto = fuse(o, m, false)
  const colors = [0xfe5418, 0xac1a13, 0xf59533, 0xe9230b, 0x9a3417].map((c) => new T.Color(c))
  const helper = new T.Object3D()
  const pile = new T.InstancedMesh(proto.geometry, m, MOBILE ? 370 : 1020)
  for (let i = 0; i < pile.count; i++) {
    const d = rng() * 83 - 3
    const off = (0.05 + 0.939 * Math.pow(rng(), 0.27)) * sides[i % 2]
    helper.position.copy(point(d, off, 0.022 + 0.018 * rng()))
    helper.scale.setScalar(0.076 + 0.132 * rng())
    helper.rotation.set((rng() - 0.5) * 0.3, tau * rng(), (rng() - 0.5) * 0.33)
    helper.updateMatrix()
    pile.setMatrixAt(i, helper.matrix)
    pile.setColorAt(i, colors[i % colors.length])
  }
  const fly = new T.InstancedMesh(proto.geometry, m, MOBILE ? 76 : 156)
  const stems = Array.from({ length: fly.count }, (_, i) => {
    const d = rng() * 84 - 3
    fly.setColorAt(i, colors[i % colors.length])
    return [
      point(d, (0.12 + 0.85 * rng()) * sides[i % 2], 0),
      rng(),
      0.083 + 0.102 * rng(),
      0.063 + 0.093 * rng(),
    ]
  })
  fly.frustumCulled = false
  root.add(pile, fly)
  fly.instanceMatrix.setUsage(T.DynamicDrawUsage)
  motions.push((g) => {
    for (let i = 0; i < stems.length; i++) {
      const [p, offset, size, speed] = stems[i],
        t = g.sceneryTime,
        drop = (offset + t * speed) % 1
      const k = i + t * (1.46 + offset),
        wind = drop * (g.fire ? 4 : 2)
      helper.position.set(
        p.x + wind + sin(k) * 0.82,
        p.y + 8.7 * (1 - drop) + 0.21 * sin(k * 2),
        p.z + 0.83 * cos(k),
      )
      helper.rotation.set(k * 1.912, k + 0.87 * cos(k * 1.52), 0.77 * sin(1.21 * k))
      helper.scale.setScalar(size * Math.min(1, drop * 9, (1 - drop) * 18))
      helper.updateMatrix()
      fly.setMatrixAt(i, helper.matrix)
    }
    fly.instanceMatrix.needsUpdate = true
  })
}

function hillside(d, offset, y, margin = 0) {
  return spot(3, d, offset * width(3, d) + Math.sign(offset) * margin, y)
}

export function maples({ root, m, motions, rng }, point = hillside) {
  const wind = { value: 0 },
    gust = { value: 1 }
  const pigment = new T.MeshBasicMaterial({
    map: paintSpray(),
    side: T.DoubleSide,
    alphaTest: 0.39,
  })
  pigment.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = wind
    shader.uniforms.gust = gust
    shader.vertexShader =
      "uniform float breeze, gust;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      vec3 base=instanceMatrix[3].xyz;
      float p=base.x*.84+base.z*.46+base.y*.52;
      float wave=breeze*2.33+p;
      float flutter=sin(wave*1.87+uv.x*4.2+uv.y*5.47);
      float reach=uv.y*uv.y*gust;
      transformed.y+=reach*(.126*sin(wave)+.078*flutter);
      transformed.x+=reach*(.081*cos(wave*1.17)+.094*sin(wave*.58));
    `,
      )
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <color_fragment>",
      `
      #include <color_fragment>
      diffuseColor.rgb*=.59+.59*vMapUv.y;
    `,
    )
  }
  motions.push((g) => {
    wind.value = g.sceneryTime
    gust.value = (g.fire ? 1.62 : 1) + 0.16 * cos(g.sceneryTime * 0.84)
  })
  const spray = grid(MOBILE ? 3 : 5, MOBILE ? 4 : 6, (u, v) => {
    const w = u - 0.5
    return [
      w * 2.27,
      0.314 * sin(pi * v) - 0.37 * w * w - 0.32 * v * v + 0.054 * cos(8 * u + 6 * v),
      1.66 * v,
    ]
  })
  const bark = [0x372331, 0x542e33, 0x432638, 0x391e25],
    snow = 0xf9f1f6
  const stations = [2.5, 8.9, 16.7, 23.3, 32, 39.5, 47, 54.6, 63.8, 71.3, 78.8]
  const helper = new T.Object3D()
  const timber = winterBark()
  const extra = seed(17389)
  for (let zone = 0; zone < 5; zone++) {
    const wood = group(root),
      batch = grove(timber),
      poses = []
    function limb(points, paint = bark[Math.floor(rng() * 4)], facets = 6) {
      piece(wood, strip(points, facets), paint, 0, 0, 0, 1, 1, 1, 0, 0, 0, paint === snow ? 0 : 3)
    }
    // The first tier overhangs the corners of the composition. Major
    // boughs below eye level always turn away from the bridge.
    for (let j = 0; j < stations.length; j++) {
      if (Math.floor((j * 5) / stations.length) !== zone) continue
      for (const s of sides) {
        const d = stations[j] + s * 0.94 + 1.38 * (rng() - 0.5)
        const pos = point(d, s, -0.68, 2.18 + 0.54 * rng())
        const { x, y, z } = pos
        const twist = 0.72 + 0.43 * rng(),
          h = (j < 2 ? 0.88 : 1.04) + 0.25 * rng()
        const stain = bark[Math.floor(rng() * 4)]
        const trunk = [
          [x + s * 0.95, -5.8, z + 0.41, 1.12],
          [x, y + 0.16, z, 0.76],
          [x + s * 0.49, y + 1.66 * h, z - 0.16, 0.551],
          [x - s * 0.46, y + 3.34 * h, z + 0.53, 0.433],
          [x - s * 1.17 * twist, y + 4.75 * h, z + 0.21, 0.332],
          [x + s * 0.16, y + 6.62 * h, z - 0.34, 0.26],
          [x + s * 0.84, y + 7.43 * h, z - 0.04, 0.212],
          [x - s * 0.41, y + 8.14 * h, z + 0.51, 0.136],
          [x - s * 0.63, y + 9.77 * h, z + 1.04, 0.032],
        ]
        batch.stem(trunk, 0, j + 0.137 * s)
        const tip = forkTree(batch, wood, trunk, s, j, h)
        for (let i = 0; i < (MOBILE ? 4 : 7); i++) {
          const t = (tau * i) / 7 + 0.16 * j
          const size = 0.71 + 0.381 * extra()
          helper.position.set(tip[0], tip[1] - 0.048 + i * 0.047, tip[2])
          helper.rotation.set(-0.411 + 0.937 * extra(), t, 0.621 * (extra() - 0.5), "YXZ")
          helper.scale.set(size * 0.891, size, size)
          helper.updateMatrix()
          poses.push([helper.matrix.clone(), new T.Color(0.826, 0.496 + 0.436 * extra(), 0.616)])
        }
        const branchCount = MOBILE ? 6 : 8
        for (let k = 0; k < branchCount; k++) {
          const a = -s * pi * 0.5 + k * 2.4 + (rng() - 0.5) * 0.64
          const vx = sin(a),
            vz = cos(a),
            side = sides[k % 2]
          const [ox, oy, oz, rad] = trunk[3 + Math.floor((5 * k) / branchCount)]
          const reach = (k === 0 ? 3.79 : 3.06 + rng() * 1.16) * (1 - 0.044 * k)
          const bow = 0.86 + 0.74 * rng()
          const at = (l, b, alt, r) => [
            ox + vx * reach * l + b * vz * side,
            oy + alt * bow,
            oz + vz * reach * l - b * vx * side,
            r,
          ]
          const limbs = [
            at(0, 0, 0, rad * 0.77),
            at(0.27, 0.18, 0.61, rad * 0.58),
            at(0.51, 0.44, 0.83, rad * 0.45),
            at(0.78, 0.14, 0.96, 0.098),
            at(1, -0.14, 1.39, 0.062),
            at(1.18, 0.09, 1.53, 0.009),
          ]
          const cap = batch.stem(limbs, 1, a + j)
          piece(wood, cap, snow, 0, 0, 0)
          for (let n = 0; n < (MOBILE ? 3 : 4); n++) {
            const [fx, fy, fz] = limbs[n + 1],
              theta = a + (n % 2 ? 1 : -1) * (0.48 + 0.71 * rng())
            const run = 1.1 + 0.74 * rng(),
              rise = 0.42 + rng() * 0.69
            const tip = [fx + sin(theta) * run, fy + rise, fz + cos(theta) * run, 0.014]
            limb(
              [
                [fx, fy, fz, 0.077],
                [
                  fx + sin(theta - 0.38) * run * 0.53,
                  fy + 0.82 * rise,
                  fz + cos(theta - 0.38) * run * 0.53,
                  0.042,
                ],
                tip,
              ],
              stain,
              4,
            )
            const count = MOBILE ? 4 : 7
            const warmth = rng()
            for (let leaf = 0; leaf < count; leaf++) {
              const t = (leaf * tau) / count + a + 0.31 * rng(),
                size = (MOBILE ? 1.24 : 1) * (0.74 + 0.63 * rng())
              helper.position.set(tip[0], tip[1] - 0.081 + leaf * 0.047, tip[2])
              helper.rotation.set(-0.48 + 0.983 * rng(), t, 0.83 * (rng() - 0.5), "YXZ")
              helper.scale.set(size * (0.86 + rng() * 0.33), size, size)
              helper.updateMatrix()
              const sheen = 0.46 + 0.54 * (leaf / count) + 0.14 * rng()
              const hue = new T.Color(sheen, 0.19 + warmth * 1.46 * sheen, 0.36 + 0.31 * rng())
              poses.push([helper.matrix.clone(), hue])
            }
          }
        }
      }
    }
    fuse(wood, m, false)
    batch.add(root)
    const crowns = new T.InstancedMesh(spray, pigment, poses.length)
    poses.forEach(([matrix, color], i) => {
      crowns.setMatrixAt(i, matrix)
      crowns.setColorAt(i, color)
    })
    root.add(crowns)
  }
  fall(root, m, motions, rng, point)
}
