import { approachName } from "../levels/thunder/level.js"
import { breakCount, rebirthReward } from "../levels/fire/stag.js"

const introductionSeconds = 5

function observatoryPrompt(game, { touch, swap }) {
  const opening = game.beat === 0
  const drawBlade = {
    text: touch ? "点「换刀」切换到梦刃" : "按 V 换刀，试试梦刃",
    control: "swapWeapon",
  }
  const drawPistol = {
    text: touch ? "近身按住「斩」连击，点「换枪」切回手枪" : "近身按住左键连斩，再按 V 切回手枪",
    control: "swapWeapon",
  }
  if (game.intermission) {
    // Players who opened with a volley can try the weapon switch after the fight.
    if (opening && !game.hasSwitchedWeapon) {
      return drawBlade
    }
    if (opening && game.weapon === "blade") {
      return drawPistol
    }
    return
  }

  const living = game.living
  if (!living) {
    return
  }
  const snapKey = swap ? "Q" : "E"
  if (game.slow) {
    const marked = game.marked.size
    const rings = "金环 " + marked + " / " + living
    if (!opening || game.bestVolley || game.selected !== 1) {
      return { text: rings }
    }
    if (marked === living) {
      const release = touch ? "点「释放」齐射" : "再按 " + snapKey + " 解除时停，齐射"
      return { text: rings + "　" + release, control: "snap" }
    }
    if (game.weapon === "blade") {
      return drawPistol
    }
    const shoot = touch ? "按住攻击键" : "按住左键"
    const aim = marked ? "向没有金环的守卫开枪" : shoot + "射击，亮环后换目标"
    return { text: rings + "　" + aim, control: "fire" }
  }

  if (!opening || game.selected !== 1 || game.bestVolley || game.resolvingVolley) {
    return
  }
  if (game.weapon === "blade") {
    return drawPistol
  }
  if (!game.fired) {
    const shoot = touch ? "拖动瞄准，点攻击键开一枪" : "移动鼠标瞄准，点左键开一枪"
    return { text: shoot, control: "fire" }
  }
  if (!game.hasSwitchedWeapon && !game.played.has(1) && !game.kills) {
    return drawBlade
  }
  const enter = touch ? "点「响指」" : "按 " + snapKey + " "
  return {
    text: enter + "切入时停世界，定住敌人",
    control: "snap",
    key: snapKey,
    snapHint: "切换世界",
    focusSnap: !game.played.has(1),
  }
}

function thunderPrompt(game, { touch, wheelOpen, wheelChoice }) {
  if (wheelOpen) {
    let text = touch ? "滑向「雷霆」" : "移动鼠标选中「雷霆」"
    if (wheelChoice === 2) {
      text = touch ? "松手切入雷霆世界" : "松开 Tab 切入雷霆世界"
    }
    return { text, control: "wheel", wheelTarget: 2, focusSnap: true }
  }
  const status = game.slow ? "时停中　" : ""
  let text = "按住 Tab 选雷霆世界，或直接按 2"
  if (touch) {
    const button = game.slow ? "释放" : "响指"
    text = "长按「" + button + "」打开轮盘，选雷霆世界"
  }
  return { text: status + text, control: "snap", key: "Tab", snapHint: "长按换界", focusSnap: true }
}

export function snapLabel(game) {
  if (game.slow) {
    return "释放"
  }
  return game.active ? "解除" : "响指"
}

function mirrorPrompt(game, boss, { touch, swap }) {
  if (boss.intent === "snap") {
    // Opening the shrine would pause both fighters during the counterattack.
    if (game.selected === 5 && !(game.active && game.worldOwner === "rival")) {
      const power = game.thunder ? 4 : 2
      const action = touch ? "长按响指选" + (game.thunder ? "炎" : "雷霆") : "按 " + power + " 打断"
      return { text: "抢响指　·　" + action, control: "counter", wheelTarget: power }
    }
    const action = touch ? "点「" + snapLabel(game) + "」" : "按 " + (swap ? "Q" : "E") + " "
    return { text: "抢响指　·　" + action + "打断", control: "counter" }
  }
  if (boss.intent === "interrupted") {
    const attack = game.weapon === "blade" ? "近身连斩" : "立即开火"
    return { text: "影子硬直　·　" + attack, control: "counterAttack" }
  }
  if (game.time - game.waveStart < 3) {
    return { text: "看到影子抬手，抢先换界" }
  }
}

export function encounterPrompt(game, controls) {
  if (game.classic || game.leaving || game.shrine.match) {
    return
  }
  if (game.chapter === 0) {
    return observatoryPrompt(game, controls)
  }
  if (game.intermission) {
    return
  }
  const boss = game.boss
  if (boss?.role === "machine") {
    return mirrorPrompt(game, boss, controls)
  }
  const stag = boss?.stag
  if (game.rebirthResult) {
    return { text: game.rebirthResult }
  }
  if (stag) {
    if (stag.form === "core") {
      return { text: "击碎核心 +" + rebirthReward + " 生命　·　每名献祭缩短 0.5 秒" }
    }
    if (stag.form === "ashes") {
      if (game.weapon === "blade") {
        return { text: "靠近火焰核心" }
      }
      return { text: controls.touch ? "趁现在换弹" : "按 R 换弹" }
    }
    if (boss.turn?.shock || stag.shock || stag.open) {
      return
    }
    if (boss.turn?.kind === "summon") {
      return { text: "白鹿已回血 " + stag.absorbed + "　·　击倒守卫或焚天打断" }
    }
    const guardsAlive = game.living - 1
    if (!game.fire) {
      return { text: controls.touch ? "选炎之世界，响指开启" : "按 4 开启炎之世界" }
    }
    if (guardsAlive < breakCount) {
      return { text: "躲开攻击后射击金铃" }
    }
    const cast = controls.touch ? "点焚天" : "按 " + (controls.swap ? "E" : "Q") + " 焚天"
    const preview = game.flames.preview(game)
    if (preview?.skill.level === 2 && preview.contains(boss.p)) {
      const guards = game.enemies.filter((enemy) => enemy.health && !enemy.boss && preview.contains(enemy.p))
      if (guards.length >= breakCount) {
        return { text: "鹿和 " + guards.length + " 名守卫同圈　·　" + cast + " 打断" }
      }
    }
    return { text: "70 炎气" + cast + "　·　圈住鹿和 " + breakCount + " 名守卫" }
  }
  if (game.chapter === 1) {
    if (game.boss?.ray) {
      if (!game.thunder) {
        return { text: controls.touch ? "选雷霆世界，响指引雷" : "按 2 切换雷霆世界，引雷" }
      }
      if (game.boss.ray.vulnerable) {
        return { text: "金环内命中　·　伤害翻倍" }
      }
      const parry = controls.touch ? "点「弹反」" : "按 " + (controls.swap ? "E" : "Q")
      return { text: "雷圈内出现金环时" + parry + "　·　或跑出雷圈" }
    }
    const learningThunder = game.beat === 0 && !game.played.has(2) && (game.slow || !game.active)
    const incoming = game.incoming
    if (incoming && !game.remaining && !(learningThunder && controls.wheelOpen)) {
      return { text: approachName(incoming) + "通电　·　增援 " + incoming.count + " 只" }
    }
    if (learningThunder) {
      return thunderPrompt(game, controls)
    }
    const firstThunder = game.thunder && game.played.get(2) === game.worldEpoch
    if (game.beat === 0 && firstThunder && game.worldAge < introductionSeconds) {
      return { text: "雷霆世界　弹反落雷，回满弹匣，攻速翻倍 4 秒" }
    }
  }
  if (game.beat === 0 && game.age < introductionSeconds) {
    switch (game.chapter) {
      case 2:
        return { text: "反重力世界　升空越过高墙，解除后落上高地" }
      case 3:
        return { text: "炎之世界　持续失血，命中攒炎气，释放炎技" }
      case 4:
        return { text: "神祀领域　全员停战，靠小游戏淘汰敌人" }
    }
  }
  if (game.chapter === 2 && game.goals.length) {
    const heights = game.goals.map((goal) => goal.name + "　" + goal.h + " 米")
    return { text: heights.join(" / ") }
  }
}
