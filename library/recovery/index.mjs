// Named, optional analogies for ONE missing reference. No lookup by source title,
// series, group, prose or rank. A broad tag alone is often wrong in store imports.
const roles = ['engine', 'world', 'feel']
const descriptions = ['play', 'art', 'touch']
const labels = {
  drive: '弯道驾驶', jump: '平台跳跃', fly: '自由滑翔',
  alpine: '雪岭', dusk: '暖色沙海', neon: '夜色都市', ink: '水墨江山',
  flow: '平顺宽容', snap: '灵敏快响应', weight: '惯性厚重'
}
const patterns = { sweep: '长弧顺行', switch: '交替折返', pulse: '疏密交替' }

const present = text => typeof text === 'string' && text.trim().length > 0
const tags = list => new Set(Array.isArray(list) ? list.filter(present) : [])
const first = (set, choices) => choices.split('|').find(tag => set.has(tag))

// Each rule names a specific part of the game and a short list of reviewed
// analogies from the supplied pool. Missing anchors never widen the search.
function gameplay(genre, play, add) {
  const cues = new Set([...play, genre])
  const cue = options => first(cues, options)
  const type = options => options.split('|').includes(genre) ? genre : undefined
  const tag = options => first(play, options)

  // A train sim can carry BOTH 驾驶 and 汽车模拟. A race manager can have 竞速.
  const otherVehicle = cue('火车|铁路|航海|海战|马匹|骑马|单板滑雪|飞行|航空|足球|排球|音乐|节奏|奔跑')
  const indirect = cue('贸易|车队管理|经营|库存管理|政治模拟|增量|挂机游戏|农场模拟|生活模拟')
  if (!otherVehicle && !indirect && (!cue('管理|时间管理') || tag('亲自驾驶'))) {
    add('drive', cue('夜间街头竞速|街头改装竞速|街头竞速|短程计时街头竞速'),
      'F1 west-nfs-underground-2 steam-2634950')
    add('drive', cue('拉力竞速|拉力赛车|越野竞速|多车型越野竞速|模拟赛车与拉力竞速'),
      'steam-690790 phase4c-art-of-rally steam-1038250')
    add('drive', cue('主机模拟竞速|模拟竞速|封闭赛道模拟竞速|车辆调校模拟竞速|赛季制模拟竞速|雨夜赛道模拟竞速|杯赛制模拟竞速|拟真赛道驾驶|竞技模拟赛车|多项目模拟赛车|赛车驾驶与车队指挥|模拟赛车'),
      'console-gran-turismo-7 steam-244210 console-forza-motorsport-2023')
    add('drive', cue('卡丁竞速|卡丁车竞速|卡丁车|兽人载具团队竞速'),
      'phase4c-team-sonic-racing console-mario-kart-8-deluxe console-mario-kart-world')
    add('drive', cue('日本开放世界公路竞速|公路计时与巡回竞速|双阵营公路竞速|公路竞速|开放世界竞速|赛车竞速|赛车|赛车驾驶|弯道驾驶|山道计时|公路追逐'),
      'F2 steam-2698940 steam-244210')
    add('drive', cue('街头漂移|漂移计分|漂移评分'), 'east-kartrider phase4c-art-of-rally')
    add('drive', cue('车辆驾驶|自由驾驶|驾车追逐|汽车驾驶'), 'GTA west-gta-vice-city F1')
    if (cue('摩托车')) {
      add('drive', [cue('竞速|摩托车越野'), cue('摩托车')], 'steam-1650010')
      return
    }
    add('drive', [cue('开放世界'), cue('竞速'), cue('汽车模拟|驾驶')], 'F2 GTA steam-244210')
    add('drive', [cue('驾驶|竞速'), cue('越野')], 'steam-690790 steam-1465360 F2')
    add('drive', [cue('竞速'), cue('汽车模拟|驾驶')],
      'steam-244210 F2 phase4d-trackmania-nations-forever')
    add('drive', [cue('驾驶'), cue('汽车模拟')], 'F2 GTA steam-244210')
  }

  // Air traffic management, aircraft maintenance and flight as a setting alone
  // do not establish controllable movement in the air.
  if (!cue('管理|交通运输|工作模拟|经营|自动化|维修|卡牌游戏|回合制战斗')) {
    add('fly', cue('山地滑翔|喷气滑翔|滑翔赶路|轻功滑翔|自由滑翔|滑翔|翼装飞行|滑翔伞'),
      'SKY F3 console-zelda-breath-of-the-wild phase4d-arkham-city')
    add('fly', cue('太空飞行|失重飞行|飞船驾驶|飞行关卡|独立虚拟现实飞行短篇'),
      'lore-no-mans-sky steam-1222730 lore-elite-dangerous')
    add('fly', cue('轻功飞行|限时飞行|飞行寻路|飞行潜水|飞行探索与阵营网游'),
      'SKY console-zelda-tears-of-the-kingdom console-zelda-skyward-sword-hd')
    add('fly', cue('空中机动|飞行竞逐|飞行竞速|无人机竞速|街机式飞行动作闯关'),
      'steam-410340 steam-1682970 steam-1881200')
    add('fly', cue('模拟飞行|飞行模拟|自由飞行|飞机驾驶') || type('飞行'),
      'F4 steam-502500 console-microsoft-flight-simulator-2024')
  }

  // Do not turn an incidental “2D 平台” tag into proof of jumping.
  if (cue('跨平台对战|平台格斗|格斗|2D 格斗|3D 格斗|卡牌游戏|回合制|回合制战斗|回合制战术|回合战略|棋盘游戏|视觉小说|互动小说|放置|挂机游戏|增量|城市营造|殖民模拟|三消|火车|航海|马匹|体育|骑车|指向点击|政治模拟|生活模拟|农场模拟')) return
  add('jump', cue('壁跑跳跃|墙间连跳|墙面跑酷|蹬墙跳|蹬壁跳'),
    'phase4d-prince-sands-of-time phase4d-mirrors-edge-catalyst steam-239140')
  add('jump', cue('屋顶跑酷|树间跑酷|城市跑酷|垂直跑酷'),
    'phase4d-mirrors-edge-catalyst steam-239140 steam-1139900')
  add('jump', cue('横向跑酷|横向无尽跑酷|跑酷与避障|跳跃躲避|跑跳'),
    'A2 east-cookie-run-ovenbreak steam-268910')
  add('jump', cue('精准平台跳跃|精准跳跃|精确跳跃') || type('精确平台'),
    'A1 phase4c-super-meat-boy steam-1061090')
  add('jump', [tag('精确平台'), tag('平台游戏|2D 平台|3D 平台')],
    'A1 phase4c-super-meat-boy steam-1061090')
  if (cue('物理') && cue('竞速')) return
  add('jump', [tag('跑酷'), cue('开放世界|刺客|探索|平台游戏|3D 平台')],
    'phase4d-mirrors-edge-catalyst steam-239140 steam-1139900')
  add('jump', cue('平台跳跃|跳跃探路|跳跃过关|借力弹跳|多层跳跃|纵深跳跃|滚动跳跃|悬浮跳跃|加速跳跃|跳过障碍|横版跳跃'),
    'A1 A3 steam-304430')
  add('jump', type('合作横版平台冒险|横版平台与关卡创作|多角色平台与关卡创作|平台冒险与游戏创作'),
    'console-super-mario-maker-2 console-sackboy steam-304430')
  add('jump', type('立体平台解谜|随机洞穴平台冒险|心理世界平台冒险|可破坏地形的立体平台冒险|互联地图平台冒险|手柄互动平台冒险|跨维度平台冒险|平台冒险'),
    'console-astro-bot console-ori-will-wisps A1')
  add('jump', type('跑酷'), 'phase4d-mirrors-edge-catalyst steam-239140 steam-1139900')
  add('jump', type('平台游戏'), 'A1 A3 steam-304430')
  add('jump', [type('2D 平台|3D 平台'), tag('平台游戏|收集马拉松|类银河战士恶魔城')],
    'console-super-mario-odyssey A1 steam-304430')
  add('jump', [type('合作|合作战役|本地多人|社交聚会游戏'), tag('平台游戏'), tag('2D 平台|3D 平台|平台解谜')],
    'west-it-takes-two console-sackboy')
  add('jump', [type('类银河战士恶魔城'), tag('平台游戏|2D 平台')], 'A3 console-ori-will-wisps A1')
}

// Art must describe the view itself. For example, 水墨界面 is not a landscape.
function scenery(art, add) {
  const cue = options => first(art, options)
  add('alpine', cue('雪山|雪山湖泊|雪山密林|雪山遗迹|雪山花田|雪山村落|雪峰寺庙|雪地山脉|冰雪山地|喜马拉雅山|喜马拉雅山地|雪岭'),
    'A1 F3 console-forza-horizon-4')
  add('alpine', cue('冰雪荒原|冰原遗迹|未来冰原|雪原插画|雪原村庄|西欧雪林|覆雪林道|雪原'),
    'console-forza-horizon-4 steam-1465360 steam-1953520')
  add('alpine', cue('云海|高空云层|云海巨兽'), 'SKY F4 console-zelda-tears-of-the-kingdom')

  add('dusk', cue('沙漠公路|沙漠城市|沙漠城镇'), 'F2 steam-270880 west-nfs-payback')
  add('dusk', cue('暖色沙漠|暖色沙海|金色沙海|沙漠遗迹|沙漠星球|北非沙漠|红色荒漠|荒漠遗址|沙海|沙漠|沙丘|荒漠'),
    'phase4c-journey F2 west-nfs-payback')
  add('dusk', cue('暖色夕照|夕阳山脊|夕阳沙丘'), 'west-rdr-2 phase4c-journey console-gran-turismo-7')

  add('ink', cue('水墨山川|水墨山野|水墨山水|水墨江山|山水意境|古典山水|四季山水|山水江湖|山水武侠|山水写实'),
    'east-genshin-impact jp-sekiro steam-1608230 east-black-myth-wukong')
  add('ink', cue('水彩景观|水彩绘本|水彩插画|水彩|水墨笔触|水墨'),
    'steam-683320 phase4d-child-of-light')
  add('ink', cue('黑白剪影|剪纸剪影|雾中剪影'), 'steam-48000 jp-sekiro')

  add('neon', cue('雨夜城市|雨夜街景|雨夜都市|雨夜芝加哥|夜间赛道'), 'F1 west-nfs-underground-2 steam-2634950')
  add('neon', cue('霓虹街景|霓虹夜景|霓虹街巷|都市夜景|海港夜景|夜色都市|霓虹都市|霓虹招牌|城市灯火|街头霓虹|霓虹巢都|暗夜街景'),
    'west-cyberpunk-2077 steam-1139900 F1')
  add('neon', cue('复古霓虹|八十年代霓虹|迈阿密夜色'), 'west-gta-vice-city F1')
  add('neon', cue('霓虹像素') || (art.has('像素图形') && cue('赛博朋克')), 'steam-460950')
  add('neon', cue('霓虹|黑底霓虹|霓虹配色|霓虹色块|霓虹粒子|霓虹绿光'), 'steam-322170 steam-460950')
  add('neon', cue('赛博朋克'), 'west-cyberpunk-2077 steam-1139900')
  add('neon', cue('未来都市|近未来都市'), 'phase4d-mirrors-edge-catalyst west-cyberpunk-2077')
}

// A vehicle does not imply weight, nor does difficulty or genre imply snap.
function response(play, add) {
  const tag = options => first(play, options)
  add('snap', tag('即时闪避|极限闪避|短距冲刺|闪避连段|连续闪避|紧急闪避|闪避反击|侧移闪避|跟拍闪避|快速闪避'),
    'steam-2193540 steam-1145360')
  add('snap', tag('节奏按键|节拍按键|连续反应|即时反应|连按节拍'),
    'east-muse-dash F7 steam-322170')
  add('snap', [tag('快节奏'), tag('节奏'), tag('音乐')], 'east-muse-dash F7 steam-322170')
  add('snap', tag('精准平台跳跃|壁跑跳跃|墙间连跳|精准跳跃|连续起跳'),
    'phase4c-super-meat-boy steam-1139900 A1')
  if (!tag('指向点击|城市营造|增量|骑车|挂机游戏')) {
    add('snap', [tag('精确平台'), tag('平台游戏'), tag('2D 平台|3D 平台')],
      'phase4c-super-meat-boy A1')
  }
  add('snap', [tag('快节奏'), tag('即时重试')], 'A1 phase4c-super-meat-boy')
  add('snap', [tag('快节奏'), tag('奔跑')], 'steam-1139900 phase4c-super-meat-boy')
  add('flow', tag('轻功滑翔|山地滑翔|滑翔赶路|自由滑翔|滑翔|轻功飞行|喷气滑翔'),
    'SKY G7 east-genshin-impact')
  add('flow', tag('屋顶跑酷|城市跑酷|树间跑酷|墙面跑酷|连续翻越'), 'phase4d-mirrors-edge-catalyst')
  add('flow', tag('悬浮跳跃|空中悬停'), 'console-astro-bot console-super-mario-sunshine')
  add('weight', tag('平衡负重|负重行走|重心平衡'), 'steam-477160 steam-424840')
  add('weight', tag('街头漂移|漂移计分|漂移评分|惯性过弯|惯性漂移'),
    'phase4c-art-of-rally west-nfs-carbon')
  add('weight', tag('雨中走线|夜赛控速'), 'steam-805550 console-forza-motorsport-2023')
  add('weight', tag('失重飞行|惯性飞行'), 'lore-outer-wilds lore-elite-dangerous')
}

/**
 * Only propose references for a missing profile. The caller must keep the
 * original choice until the user explicitly approves a candidate for this slot.
 */
export function suggestions(record, slot, profiles, excluded = []) {
  if (!present(record?.id) || ![0, 1, 2].includes(slot) ||
      !Array.isArray(profiles) || !Array.isArray(excluded)) return []
  const pool = new Map()
  for (const profile of profiles) {
    if (!present(profile?.id)) continue
    if (profile.id === record.id) return []
    pool.set(profile.id, profile)
  }
  const blocked = new Set(excluded)
  const seen = new Set()
  const options = []
  const field = roles[slot]
  const description = descriptions[slot]

  function add(value, evidence, anchors) {
    const facts = Array.isArray(evidence) ? evidence : [evidence]
    if (options.length >= 3 || !facts.every(present)) return
    for (const id of anchors.split(' ')) {
      const candidate = pool.get(id)
      if (blocked.has(id) || candidate?.[field] !== value || !present(candidate[description])) continue
      // A second name with exactly the same output for this slot adds no choice.
      const pattern = slot === 0 ? candidate.pattern : null
      if (slot === 0 && (typeof pattern !== 'string' || !Object.hasOwn(patterns, pattern))) continue
      const effect = slot === 0 ? value + '/' + pattern : value
      if (seen.has(effect)) continue
      const evidenceText = '「' + facts.join('」「') + '」'
      const scope = labels[value] + (slot === 0 ? '（' + patterns[pattern] + '）' : '')
      const feature = ['玩法', '画面', '手感'][slot]
      const reason = '原作标有' + evidenceText + '，仅建议借用' + scope +
        '。可对照候选' + feature + '「' + candidate[description] + '」。'
      options.push({id, reason})
      seen.add(effect)
      blocked.add(id)
      if (options.length === 3) return
    }
  }

  if (slot === 0) gameplay(record.genre, tags(record.play), add)
  if (slot === 1) scenery(tags(record.art), add)
  if (slot === 2) response(tags(record.play), add)
  return options
}
