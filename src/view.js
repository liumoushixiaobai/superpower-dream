import { emitter, track } from "./forms.js"
import { matter } from "./matter.js"
// World, hands and impact passes. Projectile instances are owned by the chapter.
import { WebGLRenderer, Scene, PerspectiveCamera, MathUtils, Raycaster, Vector3, Matrix3 } from "three"
import { impactLayer, ink, contestStage, healthBar, placeEnemy, layoutBars } from "./visual.js"
import { prefs } from "./ui.js"
import { viewmodel } from "./gun.js"
import { creature } from "./creatures.js"
import { disposeTree } from "./prop.js"
import { world } from "./world.js"
import { weather } from "./weather.js"
import { ordnance } from "./ordnance.js"
import { meleeFX } from "./meleeFX.js"
import { lens } from "./optics.js"
function createView(t) {
  const A = new WebGLRenderer({
    canvas: t,
    antialias: !0,
    powerPreference: "high-performance",
  })
  ;((A.shadowMap.enabled = !0), (A.shadowMap.type = 2), (A.autoClear = !1))
  const develop = lens(A)
  const S = impactLayer(A),
    q = ink(A),
    V = contestStage()
  let k = new Scene()
  const p = new PerspectiveCamera(63, 1, 0.05, 200)
  // Sustained missed frames lower the mobile render scale without changing
  // HUD geometry, camera sensitivity or the fixed-step simulation.
  let adaptive = 1,
    lastPaint = 0,
    painted = 0,
    total = 0
  function budget() {
    const now = performance.now(),
      span = now - lastPaint
    lastPaint = now
    if (span > 95 || span < 3) return
    total += span
    if (++painted < 100) return
    if (total / painted > 23.5 && adaptive > 0.7) {
      adaptive = Math.max(0.7, adaptive - 0.15)
      U()
    }
    total = painted = 0
  }
  function U() {
    ;(A.setPixelRatio(
      Math.min(devicePixelRatio, MOBILE ? 1.45 : 2, (MOBILE ? 1740 : 2880) / window.innerWidth) *
        Math.min(adaptive, prefs.resolution / 100),
    ),
      A.setSize(window.innerWidth, window.innerHeight, !1),
      (p.aspect = window.innerWidth / window.innerHeight),
      p.updateProjectionMatrix())
  }
  ;(U(), window.addEventListener("resize", U), window.addEventListener("resolution", U))
  let I,
    K,
    a = -1,
    J
  const g = viewmodel(prefs),
    o = []
  function r(D) {
    const h = creature(I.cast, I.m, D, a),
      O = healthBar(),
      VA = O.mesh
    return (
      o.push(O),
      k.add(VA),
      {
        rig: h,
        socket: emitter(h.root, a, D.role),
        base: VA,
        bar: O,
        role: D.role,
      }
    )
  }
  const W = []
  const pick = new Raycaster(),
    origin = new Vector3(),
    normalMatrix = new Matrix3()
  function project(g, actor, rig) {
    // Only test the affected rig, once on the first displayed frame.
    for (const f of g.sparks) {
      if (f.target !== actor || f.projected || !f.incoming) continue
      f.projected = true
      rig.root.updateWorldMatrix(true, true)
      origin.copy(f.p).addScaledVector(f.incoming, -2.45)
      pick.set(origin, f.incoming)
      pick.far = 3.24
      const hit = pick.intersectObject(rig.root, true).find(({ object, face }) => {
        if (!face || object.isInstancedMesh) return false
        for (let p = object; p; p = p.parent) if (!p.visible) return false
        return true
      })
      if (!hit) continue
      f.normal.copy(hit.face.normal).applyNormalMatrix(normalMatrix.getNormalMatrix(hit.object.matrixWorld))
      if (f.normal.dot(f.incoming) > 0) f.normal.negate()
      // At grazing angles ejecta must clear the adjacent surface as well as the facet.
      f.p.copy(hit.point).addScaledVector(f.normal, 0.023).addScaledVector(f.incoming, -0.04)
      f.normal.addScaledVector(f.incoming, -0.56).normalize()
    }
  }
  let effects
  function d(D, h, mapped) {
    const O = world(h, D, A, mapped)
    return {
      chapter: D,
      mapped,
      scene: h,
      stage: O,
      magic: weather(O.root, O.m, D),
      matter: matter(O.root),
      shots: ordnance(O.root, D),
      melee: meleeFX(O.root, D),
    }
  }
  let AA,
    F = !1
  function e(D) {
    if (F || AA || D.chapter >= 4 || !D.passed || D.mode === "replay" || D.mode === "trial") return
    F = !0
    const h = () => {
      ;((F = !1),
        !(J !== D || !D.passed || AA) &&
          ((AA = d(D.chapter + 1, new Scene(), !!D.sections)),
          A.compileAsync && A.compileAsync(AA.scene, p).catch(() => {})))
    }
    typeof requestIdleCallback == "function"
      ? requestIdleCallback(h, {
          timeout: 650,
        })
      : setTimeout(h, 90)
  }
  function m(D, { showViewmodel = true } = {}) {
    if (MOBILE) budget()
    J = D
    const mapped = !!D.sections
    if (a !== D.chapter || effects?.mapped !== mapped) {
      for (const z of W) (z.base.removeFromParent(), z.base.material.dispose())
      ;((W.length = o.length = 0),
        I?.dispose(),
        (a = D.chapter),
        AA && (AA.chapter !== a || AA.mapped !== mapped) && (AA.stage.dispose(), (AA = void 0)))
      const n = AA || d(a, new Scene(), mapped)
      ;((k = n.scene), (I = n.stage), (K = n.magic), (AA = void 0), k.add(q.area))
      effects = n
    }
    ;((A.shadowMap.enabled = prefs.resolution > 70 && adaptive > 0.71),
      e(D),
      p.position.copy(D.eye),
      p.rotation.set(D.pitch, D.yaw, 0, "YXZ"),
      I.update(D, p),
      K(D))
    const h = prefs.reduce || prefs.quiet,
      O = D.shrine.match
    for (O && V.update(O, p, D.eye, D.time, h), S.frameCamera(p, D.timing, h); W.length < D.enemies.length; )
      W.push(r(D.enemies[W.length]))
    ;(W.forEach((n, z) => {
      const tA = D.enemies[z]
      tA &&
        n.role !== tA.role &&
        (disposeTree(n.rig.root, I.m),
        (n.rig = creature(I.cast, I.m, tA, a)),
        (n.socket = emitter(n.rig.root, a, tA.role)),
        (n.role = tA.role))
      const { rig: f, base: pA, bar: cA } = n,
        xA = D.enemies[z],
        R = !!xA?.health,
        _A = !!xA && !h && (!!D.timing.recoil(xA) || !!f.dying?.(D, xA))
      // Use the unscaled clock even during hit-stop, slow motion and death animations.
      const hitAge = D.timing.now - (xA?.hitAt ?? -Infinity)
      f.hitLight.setScalar(h || O ? 0 : 0.065 * (1 - MathUtils.smoothstep(hitAge, 0.018, 0.105)))
      if (
        ((f.root.visible = !D.mirrorVisible && (R || _A) && xA.p.distanceToSquared(D.eye) > 0.38),
        (pA.visible = R && D.time > 0 && !D.mirrorVisible && xA.role !== "machine" && !xA.ray && !xA.stag),
        O)
      ) {
        pA.visible = !1
        const tS = O.rivals.find((GA) => GA.index === z)
        ;((f.root.visible = !!tS && !tS.out),
          tS && !tS.out && (V.placeRival(f.root, tS, xA.fly ? 1.65 : xA.high), f.update(D, xA, 0, z, tS)))
        return
      }
      if (!R && !_A) return
      const $ = xA.kind === "scribe"
      placeEnemy(f.root, xA, D.eye, D.timing, h)
      const sA = 1 - MathUtils.clamp(xA.cooldown / xA.wind, 0, 1)
      track(xA, n.socket)
      f.update(D, xA, sA, z)
      if (f.root.visible) project(D, xA, f)
      if (!R) return
      ;(pA.position.copy(xA.p),
        (pA.position.y += xA.boss ? 3.25 : $ ? 1.08 : 1.51),
        pA.quaternion.copy(p.quaternion))
      const gA = pA.material.uniforms
      gA.life.value = xA.health / xA.max
      gA.segments.value = xA.max
      cA.windup = gA.windup.value = sA
    }),
      layoutBars(o, p, prefs.reduce))
    effects.matter(D, p, h)
    effects.shots(D, p, h)
    effects.melee(D, p, h)
    if (!O) I.reflect?.(A, p, D, h)
    ;(A.info.reset(),
      (A.info.autoReset = !1),
      (q.area.visible = D.fire),
      D.fire && q.begin(D, (n) => D.ground(n)),
      A.clear(),
      O
        ? V.render(A, k, p, I.cast)
        : (D.fire || adaptive <= 0.71 ? A.render(k, p) : develop(k, p, D),
          showViewmodel && g(A, D, p.aspect)),
      D.fire && q.finish(p),
      S.draw(D.timing, h))
  }
  // Prepare the shrine stage while the title screen is idle.
  if (typeof requestIdleCallback === "function") requestIdleCallback(() => V.warm(A))
  return Object.assign(m, {
    info: A.info,
  })
}
export { createView }
