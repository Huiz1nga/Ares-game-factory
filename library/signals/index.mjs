// Pure, offline classifier. Identity, art style, catalogue position and popularity
// do not enter the rules. Results describe design choices, never measured input lag.
const limits = {
  drive: '只取转向过门，不模拟自由路网、车辆改装或真实物理。',
  jump: '只取平台起跳和落点，不还原墙跑、机关链或角色能力。',
  fly: '只取滑翔穿环，不模拟座舱、机体参数或开放空域。',
  survive: '只取俯视避让和拾取，不还原原作战斗、装备或成长组合。',
  traverse: '只取第三人称找路与停步补给，不复制地图、攀爬或任务。',
  circuit: '只取转动部件连通光路，不复现原有机关和空间规则。',
  story: '只取选项、分支与关系取舍，不重现人物、台词或结局。',
  workshop: '只取生产、交易与升级，不模拟完整产业链、人口或市场。',
  tactics: '只取网格轮次和防守布局，不提供原作兵种、即时指挥或对战。',
  pulse: '后续意图候选，只取按拍时机，不承诺曲目或谱面。',
  duel: '后续意图候选，只取读动作、避让和反击节奏，不承诺招式系统。',
  collect: '后续意图候选，只取搜集、搭配或摆放，不承诺原有物品库。',
  deck: '后续意图候选，只取牌组与资源取舍，不承诺完整卡池。'
}
const touchLimits = {
  flow: '仅建议放宽操作窗口或平顺转向，未实测原作输入与容错。',
  snap: '仅建议缩短操作响应，未实测原作按键延迟或判定帧。',
  weight: '仅建议保留动作余势，未实测原作惯性或物理参数。'
}

const field = (obj, key) => Object.getOwnPropertyDescriptor(obj, key)?.value
const plain = value => typeof value === 'string' && value.length <= 1800 ? value.trim() : ''
// Negation, hedging, and non-interactive mentions only suppress their own
// family of actions. A new affirmative clause can still support a different one.
const negative = [
  /没(?:有|法|做|实现|提供|开放|加入|给|能)|缺(?:少|乏|失)|移除|去掉|排除|禁止|舍弃|取消|放弃|避免使用|别把|否认|并无|并非|绝非/u,
  /不(?!同|断|少|时|久|停|规则|稳定|倒|一样|仅|止|凡|必担心|落地)|非(?!常|洲|法|凡|线性|玩家)|无(?!缝|尽|限|数|双|论|线|穷|敌|常|名|人机|压力|时间限制|障碍)/u,
  /未(?:能|有|知|确认|开放|实现|说明|提供|加入|包含|支持|涉及|实装|验证|推出|明确|必|定|核实|查证)|暂缺|暂未|尚未|仍缺|未知|待定|存疑|待核|待确认|尚待|有待|仅为概念|尚在开发/u,
  /疑似|或许|可能|也许|大概|推测|猜测|传闻|似乎|据说|仿佛|据传|计划|拟加入|希望|是否|据称|听说|猜想|大约|或是|或为|究竟|好像|类似于|似为|尚难|还是说|二者之一|[?？]|\b(?:no|not|without|maybe|unknown|cannot|lacks?)\b/iu,
  /自动(?:驾驶|跳跃|过弯|转向|滑翔|飞行|闯关|巡航|导航|走位|作战|战斗|反击|收集|拾取|搭配|出牌|完成)|自行(?:转向|驾驶|移动|跳跃|飞行)|系统(?:代为|代替|完成)/u,
  /名为|(?:名称|标题|名字)(?:含|中)|题材而已|仅供参考|(?:只|仅)(?:有|是|作|作为|为|用作|在|限|出现在|限于)?(?:比喻|名词|背景|过场|设定|剧情|演出|动画|装饰|贴图|道具|题材|演示|意象|名字|名称|标题|视频|片头|典故|引用)|(?:作为|用于)(?:背景|过场|演示)|纯演出/u
]
const passive = /自动(?:播放|演示|通关|操作)|全程(?:自动|挂机|托管)|无需(?:玩家)?(?:任何)?操作|纯(?:观看|观赏|展示)|(?:只能|仅能|仅供|只是|只|仅)(?:观看|观战|旁观|观赏)|不可操作|玩家不参与|电脑代劳|全由电脑|完全自动(?:运行|完成)|展示用/u
// Presentation and hardware response are not evidence of character handling.
const presentation = /(?:画面|摄影机|摄像机|镜头|视角|美术|网络|界面|服务器|系统|设备|菜单|手柄震动|触控屏|屏幕|动画|加载|视频|渲染|音效|音画|画质|鼠标指针|UI)(?:的)?(?:转向|移动|手感|操作|反应|响应|动作|延迟|滑动|动画|流畅|性能|反馈|镜头)|动作(?:动画|画面)|画面表现|网络波动/iu
const perspective = /^(?:俯视(?:角|射击|视角)?|等角视角|(?:第[一三]人称)(?:射击|视角)?|侧视|侧面视角|横向滚屏|横版|top[- ]down|third[- ]person|first[- ]person)$/iu

function evidence(record) {
  const positive = [], denied = [], views = []
  let invalid = false
  function add(raw, kind) {
    const value = plain(raw)
    if (!value) {
      if (typeof raw === 'string' && raw.length > 1800) invalid = true
      return
    }
    if (kind === 'view') {
      if (perspective.test(value)) views.push(value)
      return
    }
    // Quotes, markup and external links are not assertions about playable actions.
    const clean = value.replace(/《[^》]*》|「[^」]*」|“[^”]*”|<[^>]*>|https?:\/\/[^\s，。；]+/giu, ' ')
    for (const chunk of clean.split(/(?<=[。！？!?；;])|[\n，,]|(?:但是|不过|而是|反而|但(?!凡)|却可以)/u)) {
      const part = chunk.trim()
      if (!part) continue
      if (negative.some(re => re.test(part)) || passive.test(part)) denied.push(part)
      else positive.push({kind, part})
    }
  }
  function many(name, kind) {
    const list = field(record, name)
    if (!Array.isArray(list)) return
    if (list.length > 80) { invalid = true; return }
    for (let i = 0; i < list.length; i++) add(field(list, i), kind)
  }
  add(field(record, 'genre'), 'genre')
  many('play', 'tag')
  add(field(record, 'summary'), 'summary')
  many('art', 'view')
  const find = (re, kind) => {
    for (const point of positive) {
      if (kind === 'handling') {
        if (presentation.test(point.part)) continue
      } else if (kind === 'label' ? point.kind === 'summary' : kind && kind !== point.kind) continue
      const hit = re.exec(point.part)
      if (hit) return hit[0]
    }
  }
  return {
    invalid: invalid || !positive.length,
    any: re => find(re),
    handling: re => find(re,'handling'),
    label: re => find(re, 'label'),
    genre: re => find(re, 'genre'),
    prose: re => find(re, 'summary'),
    view: re => views.find(v => re.test(v)) || find(re, 'label'),
    veto: re => denied.some(part => re.test(part)),
    passive: denied.some(part => passive.test(part)),
    main: fragment => positive.some(p => p.kind === 'genre' && p.part.includes(fragment))
  }
}

// An alternative needs its own evidence. Require every term of a conjunction.
// Repeated copies of one term in genre and tags never count as two independent cues.
function proposals(e, touch = false) {
  const selected = new Map()
  function offer(key, pattern, strong, proof, why) {
    const list = Array.isArray(proof) ? proof : [proof]
    if (!list.length || list.some(x => typeof x !== 'string' || !x)) return
    if (new Set(list).size !== list.length) return
    // A phrase may encode two operations (e.g. 探索 and 第三人称探索).
    // Keep its full wording once, without giving the overlap a ranking bonus.
    const cues = list.filter(x => !list.some(y => y !== x && y.includes(x)))
    const confidence = strong ? 'strong' : 'partial'
    const score = (strong ? 10 : 0) + (cues.some(e.main) ? 4 : 0) + Math.min(3, cues.length)
    if (selected.has(key) && selected.get(key).score >= score) return
    const reason = (touch ? '设计推演' : '参考线索') + '「' + cues.join('」「') + '」，' + why + '。'
    const item = touch
      ? {feel:key, confidence, cues, reason, limit:touchLimits[key]}
      : {engine:key, pattern, confidence, cues, reason, limit:limits[key]}
    selected.set(key, {score, item})
  }
  return {
    offer,
    ordered: () => [...selected.values()].sort((a,b) => b.score - a.score).map(o => o.item)
  }
}

function motion(e, add) {
  const {any, label, genre, prose, view, veto} = e
  const first = view(/^(?:第一人称(?:射击|视角)?|first[- ]person)$/iu) || any(/第一人称/u)
  const third = view(/^(?:第三人称(?:射击|视角)?|third[- ]person)$/iu) || any(/第三人称/u)
  const top = view(/^(?:俯视(?:角|视角|射击)?|等角视角|top[- ]down)$/iu) || any(/俯视(?:走位|生存|躲避|视角|清群)|从上方俯看/u)
  const indirect = label(/^(?:管理|经营|时间管理|工作模拟|贸易|库存管理|城市营造|挂机游戏|农场模拟|增量|政治模拟|生活模拟|店铺经营|球队经营)$/u)
  const notRoad = label(/^(?:铁路|火车|航海|马匹|赛马|足球|竞走|单板滑雪|奔跑|节奏|骑马|飞行|划船|音乐)$/u) ||
    any(/模拟火车|车队经理|汽车经销商|车队经营|赛马|轨道列车|赛车题材|管理车队|自动驾驶|自行驾驶的车辆|车辆自动转向|方向自动|赛车自行|自行转向|自动过弯|车辆自行驾驶|自动控制方向|自动转向|玩家只(?:需|能)(?:旁观|观看|控制速度|加速)|只负责(?:调度|运营)|观看比赛|驾驶飞机|飞行竞速|滑翔竞速|舞蹈竞速|驾驶火车|驾驶列车|列车调度|船只竞速|驾驶船|驾驶飞船|驾驶轮船|竞速跑酷|赛艇竞速|赛车经理|赛车管理|车辆管理|音乐生成赛道|随曲生成|按音乐生成|节拍竞速/u)
  if (!notRoad && (!indirect || any(/亲自驾驶|亲自开车/)) &&
      !veto(/驾驶|导航|竞速|车辆|赛车|过弯|车手|开车|方向盘|转向|漂移|驾车|racing|driv/iu)) {
    const race = label(/^(?:竞速|战斗竞速|赛车|摩托车越野|racing)$/iu)
    const steering = label(/^(?:驾驶|汽车模拟|摩托车|driving)$/iu)
    const drift = any(/漂移(?:计分|集气|积气|过弯|评分|出弯)|(?:连续|街头|赛车|弯道)漂移|甩尾过弯|接连过弯|连续过弯|驾车转向|汽车转向/u)
    const car = any(/驾驶(?:汽车|摩托车|赛车|卡车|越野车|巴士|货车|跑车|车辆)|开着(?:车|跑车|卡车)|沿(?:着)?(?:赛道|公路)开车|公路驾驶|驾车(?:穿过|前往|探索|越野|旅行|追逐)|山道计时|汽车竞速|卡丁车竞速|赛车驾驶|拟真赛道驾驶|驾驶过弯|驾车过弯|弯道过门|驾车驶|驾驶[^，。]{0,5}(?:过弯|转弯|过门)/u)
    const roadRace = label(/(?:卡丁车?|公路|街头|越野|摩托车|模拟|拉力|改装|开放世界公路|赛道计时|漂移|赛车|载具团队)竞速|竞速与漂移|模拟赛车|赛车模拟|弯道驾驶|竞速赛车/u)
    add('drive','switch',true,[race || roadRace,drift],'可借竞速中的连续转向，交替过弯')
    add('drive','switch',true,drift,'可把连续修正方向做成交替弯道')
    add('drive','sweep',true,car,'可沿道路连续转向并对准下一道门')
    add('drive','sweep',true,roadRace,'可把沿线竞速收窄为长弯过门')
    add('drive','sweep',false,label(/开放世界竞速|开放道路[^。]{0,5}竞速|卡丁车[^。]{0,4}竞速|赛道竞速/u),'只借开放道路或赛道走线，过门方式待确认')
    add('drive','sweep',true,[race,steering],'驾驶与竞速同时出现，可取赛道过弯')
    add('drive','sweep',false,[label(/^驾驶$/u),label(/^(?:汽车模拟|越野)$/u)],'有车辆移动依据，只能推演转向路线')
    add('drive','pulse',false,any(/车辆驾驶|公路追逐|越野驾驶|驾车赶路|驾车送货|驾车行驶|开车(?:绕行|穿过|沿|到|从|前往)/u),'可截取路面驾驶，过门间距另定')
  }

  const offPlatform = label(/^(?:平台格斗|格斗|2D 格斗|3D 格斗|回合制战斗|回合战略|回合制战术|回合制|卡牌游戏|视觉小说|互动小说|三消|政治模拟|城市营造|殖民模拟|生活模拟|农场模拟|棋盘游戏|挂机游戏|增量|火车|航海|体育|骑车|指向点击)$/u) ||
    any(/平台格斗|跑酷推理|滚球解谜|推球过关/u)
  if (!veto(/跳跃|起跳|连跳|蹬墙|攀跳|平台|跑酷|跳台|弹跳|落点|跳过|跳动|跳上|跳到|jump|platform/iu)) {
    const jump = any(/平台跳跃|精确跳跃|精准跳跃|平台连跳|墙间连跳|[蹬登]墙跳|壁跑跳跃|多层跳跃|跳跃过关|跳跃闯关|连跳探索|跳跃探路|连续跳台|平台摘星|跳上台阶|跑跳平台|跳台过关|连续跳跃过关|跳跃跨平台|跳跃摘星|跨越平台|跑跳闯关|跳过(?:障碍|沟壑|深坑|尖刺|陷阱)|(?:起跳|跳到|跳上|跳向|跃上|跃到)[^。，；]{0,9}(?:平台|跳台|落点|落脚点)|(?:跳跃|跳上)[^。，；]{0,5}摘星/u)
    add('jump','switch',true,any(/墙间连跳|壁跑跳跃|[蹬登]墙跳|反复蹬墙|墙面跑酷/u),'可借换边起跳，交替安排落脚点')
    add('jump','pulse',true,jump,'可把找准落点转成不同间距的平台摘星')
    if (!offPlatform) {
      const platforms = label(/^(?:2D 平台|3D 平台|平台游戏|平台解谜|精确平台|2D Platformer|3D Platformer|Platformer)$/iu)
      const parkour = label(/^跑酷$/u)
      add('jump','pulse',false,genre(/(?:立体|横版|多人|动作|地图|维度|洞穴|冒险|互动)平台冒险|平台动作闯关|横版平台|平台与关卡|平台动作游戏/u),'有平台场景线索，可试按距离选跳点，具体跳法待确认')
      add('jump','pulse',true,[label(/^精确平台$/u),label(/^(?:平台游戏|2D 平台|3D 平台)$/u)],'可用长短跳区分落点精度')
      add('jump','pulse',false,any(/加速跳跃|悬浮跳跃|借力弹跳|纵深跳跃|滚动跳跃|跳跃躲避|(?:双键|横向|无尽|高速|双轨节奏)跑酷|跑酷与避障|(?:连续|反复)起跳/u),'只借起跳避障，平台间距另定')
      add('jump','sweep',false,any(/(?:屋顶|树间|城市|垂直|第一人称)跑酷|翻越屋顶|屋顶间(?:跳跃|飞跃|穿行)/u),'可取连续跨越段，不能推断原作是平台关卡')
      add('jump','sweep',false,[parkour, label(/^(?:探索|刺客|开放世界|平台游戏|3D 平台)$/u)],'只借跑酷中的连续跨越')
      if (!any(/(?:物理|滚球|射击|解谜)竞速|滚动小球/u) && !label(/^(?:竞速|汽车模拟|驾驶)$/u)) {
        add('jump','pulse',false,genre(/^(?:2D 平台|3D 平台|平台游戏|平台冒险|平台动作|platformer)$/iu),'平台类别提示跨越，具体跳法仍待确认')
        add('jump','pulse',false,[platforms,label(/^(?:连跳|收集马拉松|跳跃)$/u)],'可借平台间移动，具体跳跃能力未知')
        add('jump','pulse',false,[label(/^平台游戏$/u),label(/^(?:2D 平台|3D 平台)$/u)],'平台行动线索一致，可试用疏密不同的落点')
      }
    }
  }

  if (!veto(/飞行|滑翔|飞船|穿环|翼装|驾驶飞机|航空|flight|glid/iu) &&
      !any(/塔台|航班管理|机场管理|机场管制|航空公司|飞行棋|驾驶舱管理|空乘|航线经营|自动飞行/u) &&
      !label(/^(?:管理|交通运输|工作模拟|卡牌游戏|回合制战斗|自动化)$/u)) {
    add('fly','switch',true,any(/飞行竞速|飞行竞逐|翼装(?:飞行|穿越)|(?:飞行|飞越|滑翔|飞过)[^，。]{0,7}(?:圆环|光环|标门|检查点)|滑翔穿环|空中穿环|飞行穿环|无人机竞速/u),'可用换向穿环表现空中选线')
    add('fly','sweep',true,any(/(?:自由|喷气|山地|高空|轻功|攀爬|斗篷|披风|翼装)滑翔|滑翔(?:伞|赶路|穿越|探索)|在空中滑翔|(?:飞行模拟|模拟飞行)|驾驶(?:飞机|飞船|战机|无人机)|操纵(?:飞机|飞船|无人机)|自由飞行/u),'可借控制航向和高度，沿弧线穿环')
    add('fly','sweep',false,genre(/^(?:飞行|flight)$/iu) || any(/滑翔|太空飞行|失重飞行|轻功飞行|飞行(?:探索|关卡|寻路|动作|潜水)|限时飞行|空中机动|虚拟现实飞行/u),'只取空中位移，穿环是新增目标')
  }

  const overhead = any(/俯视(?:角)?(?:移动|走位|生存|回避|闪避)|俯视(?:角)?[^，。]{0,6}躲避/u) || top
  const avoid = any(/走位(?:生存|躲避|闪避)|(?:绕开|甩开)(?:追兵|追击者|追逐者|敌群|怪群)|闪避弹幕|躲避弹幕|躲(?:开|避)(?:追兵|追逐|追赶|怪群|敌群)|避开(?:追逐|追击|追捕|怪群|敌群)|躲避追击|躲开追击|回避追逐|穿过(?:敌群|怪群)|移动闪避|走位避让|走位绕开|躲开敌人|躲避敌人|闪躲追击|避开敌人|避开追兵|躲避怪物|被怪群追赶/u) || label(/^(?:回避|走位|躲避|追逐躲避)$/u)
  const drops = any(/拾取(?:掉落|物品|经验|资源|补给|宝石|晶石)|捡起(?:经验|掉落|补给)|收集(?:经验|掉落|宝石|晶石)|沿途拾取|拾取掉落物|边走边捡|捡拾(?:物品|资源|补给|经验)/u) || label(/^(?:拾取|捡拾|收集掉落)$/u)
  if (!veto(/生存|追逐|追赶|躲避|闪避|走位|俯视|怪群|拾取|避让|回避|闪躲|弹幕/u) &&
      !first && !third && !view(/横向滚屏|横版|侧视/u) && !label(/^(?:回合战略|回合制战斗|回合制战术|自走棋|塔防|卡牌游戏|挂机游戏|增量)$/u)) {
    const horde = any(/逆弹幕射击|清群生存|走位生存|移动生存|走位割草|(?:怪潮|尸潮|兽潮|怪群|虫群|敌潮)生存|幸存者类|类幸存者|弹幕生存|割草生存|生存割草|躲避围攻/u)
    add('survive','pulse',true,[overhead,avoid,drops],'可在追赶间隙绕行拾取，分批收紧空间')
    add('survive','pulse',true,[horde,overhead],'可把俯视群体压力转为波次避让与拾取')
    add('survive','pulse',false,horde,'取群体生存中的移动压力，视角和拾取另定')
    add('survive','switch',false,[overhead,avoid],'可借俯视避让，交替换方向找空位')
    add('survive','pulse',false,[avoid,drops],'躲避与拾取可合成走位段，俯视是简化选择')
    add('survive','pulse',false,[overhead,label(/^(?:弹幕射击|波次生存|逐轮生存)$/u)],'俯视与密集威胁支持避让，未确认有拾取循环')
  }

  if (!veto(/第三人称|探索|寻路|探路|漫游|找路|穿越|徒步|补给|步行|导航|自动移动/u) && !first && !top &&
      !view(/横向滚屏|横版|侧视/u) && !label(/^(?:城市营造|视觉小说|互动小说|回合制战术|回合战略|卡牌游戏|指向点击|驾驶|竞速|解谜推理)$/u)) {
    const path = any(/徒步(?:探索|旅行|穿越|前往|行走)|(?:野外|地图|山地|越野|遗迹|步行|自由|区域|支线|地牢|星球|开放世界|街区|攀岩)探索|(?:野外|荒野|山地|步行|遗迹|林间|山谷|沿途)寻路|探索(?:遗迹|废墟|街区|村落|荒野|地图|山谷|岛屿|世界)|骑马(?:穿越|旅行|探索)|攀爬探索|穿过(?:森林|山谷|荒野)|沿(?:着)?(?:山路|河岸|地标|足迹|山道)[^。]{0,7}(?:走|找|探索|前进)|自由漫游/u)
    const exploration = label(/^(?:探索|步行模拟|漫游|寻路|探索冒险|探索解谜|exploration)$/iu)
    const stop = any(/(?:停步|驻足|停下|返回营地|篝火|补给点|营地)[^，。]{0,6}(?:补给|休息|休整|恢复|点灯)|途中补给|停步点灯|寻找补给点/u)
    const walk = path || exploration || any(/第三人称(?:探索|步行|漫游|寻路)/u) || prose(/徒步|找路|探索|步行|寻路|跋涉/u)
    add('traverse','pulse',true,[third,walk,stop],'可将第三人称探路与途中停步补给相连')
    add('traverse','pulse',true,[path,stop],'可在探索途中设置补给停顿，第三人称为设计选择')
    add('traverse','sweep',false,[third,walk],'可取第三人称找路，停步补给需另设')
    const travel = any(/徒步|攀爬|翻越|跑酷|野外寻踪|寻找路线|寻找捷径|沿途寻找|山林穿行|跋涉|步行|穿行街区|步行探险|穿越山谷/u)
    add('traverse','sweep',false,[third,label(/^(?:开放世界|开放世界生存制作)$/u),travel],'只借开放区域的实地移动，探索目标和停步补给需另设')
    add('traverse','switch',false,path && !/^(?:区域探索|自由探索|地牢探索|支线探索|星球探索|自由漫游)$/u.test(path) && path,'有实地寻路线索，第三人称与补给均为推演')
  }
}

function decisions(e, add) {
  const {any, label, veto} = e
  if (!veto(/光路|光束|连通|旋转|转动|接线|转向|反射|拼接|机关|空间解谜/u)) {
    const link = any(/(?:接通|接上|连接|连通|引导|反射|折射|改变|拼接|接续|调整|转动|旋转)[^，。]{0,5}(?:光线|光束|光路|电路|管道|水管|线路|水流|能量线)|(?:光路|镜面|电路|管道)(?:解谜|拼接|连接|连通|拼图)|让光(?:线|束)?[^，。]{0,6}(?:抵达|到达|射到|照到|通过|接通)|光束反射/u)
    const rotate = any(/(?:旋转|转动|调整|扭转|转向)(?:各个|不同|一块|几块|多个)?(?:镜面|镜子|反射镜|棱镜|透镜|方块|拼块|拼图|线路|地块|管道|管线|水管|机关|模块|零件|拼板|砖块|节点|光路元件|光路|反光板)|改变镜面方向/u)
    const spatial = any(/空间解谜|空间连线|拼接路径|拼接河道|路径拼接|接通道路|拼接道路|连通路径|旋转场景|拼接机关|折叠空间|管线连接|导通电路|接通电源/u)
    add('circuit','switch',true,[rotate,link],'可用转动部件改变方向，逐段连通目标')
    add('circuit','switch',true,any(/反射光束|连接光路|连通光路|接通光路|光路解谜|光束反射/u),'光束连通明确，可用交替转向的镜面表达')
    add('circuit','switch',false,link || rotate || spatial,'只取空间方向或路径连通，光路规则需要简化')
  }

  if (!veto(/选项|选择|抉择|分支|分歧|分线|剧情|叙事|结局|对话|关系|好感/u) &&
      !any(/纯线性|(?<!非)线性(?:故事|剧情|叙事)|固定剧情|单一结局|唯一结局|固定结局|单结局|一本道|线性流程/u)) {
    const decide = any(/对话(?:选项|选择|抉择|分支|决定|检定)|(?:选择|挑选)(?:回答|台词|答复|回应|对话|选项)|(?:剧情|道德|事件|故事|阵营|善恶|立场|互动|角色)抉择|道德选择|善恶选择|投票分支|分支对话|剧情选择|事件选择|分支选择|选项[^，。]{0,5}(?:改变|影响|推进|决定)(?:故事|剧情|结局|角色|关系)/u) ||
      label(/^(?:选择取向|choices matter|选项选择)$/iu)
    const outcome = any(/(?:多个|不同|多重|多种|多线|分支|多)结局|分支(?:剧情|章节|叙事|故事|路线)|(?:剧情|叙事|故事|结局|对话)分支|故事走向|关系变化|改变好感|影响好感|角色好感|关系走向|故事分歧|改变(?:关系|结局|剧情)|影响(?:同伴|关系|人物|结局|剧情)|决定(?:结局|剧情|故事)|影响人际关系/u)
    const narrative = label(/视觉小说|互动小说|互动叙事|文字冒险|交互式小说|互动电影|剧情冒险|自选历险体验|全动态影像|剧情驱动|对话丰富|互动影像|剧情丰富|故事架构丰富|恋爱模拟/u)
    const relation = any(/角色关系|人际关系|同伴关系|好感度|人物关系|关系培养|信任度|队友关系|伙伴关系/u)
    add('story','switch',true,[decide,outcome],'可把有后果的选择变成分支选项')
    add('story','switch',true,[decide,relation],'可让不同选择改变角色关系')
    add('story','switch',true,any(/(?:选择|决定|抉择|回答|选项|对话)[^，。]{0,8}(?:改变|影响|左右|通向|导向|决定)[^，。]{0,6}(?:结局|好感|关系|信任|剧情|故事|命运)|分支叙事|剧情分支/u),'选择与叙事分歧相连，可借选项推进')
    add('story','switch',false,[narrative,decide || outcome || relation],'有叙事后果或关系线索，分支代价需另设')
    add('story','switch',false,(decide && !/^(?:选择取向|choices matter|选项选择)$/iu.test(decide) && decide) || any(/分支结局|分支剧情|故事分支/u),'只取有选择的节点，关系和结局影响未确认')
  }

  if (!veto(/经营|生产|交易|商店|加工|售卖|开店|制作|产业|资源管理|买卖|销售|升级|出售/u)) {
    const shop = any(/(?:工坊|店铺|小店|商店|餐厅|农场|咖啡馆|药铺|饭店|酒馆|面包店|工厂|车间|作坊)(?:经营|管理)|经营(?:一家|自己的|一间)?(?:小店|商店|店铺|工坊|餐厅|酒馆|咖啡店|工厂|农场)|开店营业|(?:开设|打理)(?:店铺|商店|小店)|开店卖/u)
    const produce = any(/加工(?:原料|材料|商品|食材|产品|成品|果汁|货物)|生产(?:商品|产品|货物|订单|物资|零件|资源)|制作(?:商品|货物|产品|饮品|家具|药剂|料理|成品)|调制药剂|酿造|烘焙|种植|采收|农作物|采集加工|流水线|生产线|生产链|资源生产|工厂自动化|工厂与自动化|制造商品|进货|备货|生产加工/u) ||
      label(/^(?:烹饪|生产|加工|制作|作物采收)$/u)
    const sale = any(/(?:卖(?:给|出|掉)|出售|售卖|贩卖|销售|买卖|交易)(?:商品|货物|物品|产物|产品|资源|作物|食材|成品|材料|饮料|顾客|客人)|(?:交付|完成|满足|接受|接取)(?:客人|客户|顾客)?订单|按订单|卖给|回售|定价|赚取(?:利润|金币|收入)|卖钱|售出|交货|出货|接单|商品交易|产品交易|出售成品|卖出商品|商贸(?:路线|交易)|进货出售|接订单|出售商品|交易货物/u) ||
      label(/^(?:贸易|商品交易|资源交易|售卖|销售|订单交付|买卖|交易|出售|卖货|交付订单)$/u)
    const expand = any(/(?:升级|扩建|扩张|扩大|解锁)(?:工坊|店面|店铺|设备|机器|产能|工厂|生产|农场|货架|配方|商店)|扩大再生产|设备升级|升级店铺|升级工坊/u)
    const production = label(/^(?:商店管理|工坊经营|店铺经营|生产经营|工厂与自动化|生产链|工业自动化|工厂经营)$/u)
    const economy = label(/^(?:经济|资源管理|农场管理|经营模拟|贸易|生产管理|农场经营)$/u)
    add('workshop','pulse',true,[produce,sale,expand],'可串起加工、出售与升级，按订单分批推进')
    const commodity = (produce && !/^(?:制作|生产|加工)$/u.test(produce)) ||
      (sale && !/^(?:贸易|交易|出售|售卖|销售|买卖)$/u.test(sale))
    add('workshop','pulse',Boolean(commodity),[shop,sale || produce],'可取店铺经营的备货或交货环节，完整流程待确认')
    add('workshop','sweep',Boolean(commodity),[produce,sale],'可尝试把生产和交易相连，具体产物和价格待确认')
    add('workshop','sweep',false,shop || production,'只取经营或生产阶段，交易和升级需另设')
    add('workshop','sweep',false,[produce,expand],'可借生产扩建，不能确认有商品交易')
    add('workshop','pulse',false,[economy,label(/^(?:农场模拟|商店管理|工业|农业|生产|生产管理)$/u)],'可尝试资源周转，订单和加工步骤仍需确认')
    add('workshop','pulse',false,[label(/^管理$/u),label(/^(?:烹饪|农场模拟|商店管理|贸易|农业)$/u)],'经营与具体业务同现，只取生产管理的一段')
    add('workshop','sweep',false,[label(/^(?:管理|生产管理|资源管理|经济)$/u),label(/^自动化$/u),label(/^(?:工业|采矿|生产|农业|制作|工厂|物流)$/u)],'自动化与具体行业同现，可借生产环节，交易待确认')
  }

  if (!veto(/自动战斗|自动作战|战棋|防守|防御|塔防|网格|战术|走格|布阵|回合|方格|棋盘/u)) {
    const auto = any(/自走棋|自动对战棋|自动战斗|全自动/u)
    const realtime = any(/即时战略|即时战术|实时战略|实时战术|实时防守/u)
    const turn = any(/回合(?:制)?(?:战棋|战术|布阵|防守|兵棋|走格|策略|走位|规划)|回合内走位|回合制|轮流行动|轮流移动|按回合|回合推进|回合战略/u) || label(/^回合$/u)
    const grid = any(/六角格|方格走位|格子(?:走位|移动|布阵|规划)|格子上(?:移动|部署)|网格|走格子|回合走格|网格布防|方格(?:地图|战场|布防)|棋盘(?:上|布阵|走位)|高地布阵|地形走位/u)
    const defend = any(/塔防|守线|波次防守|布置防线|布置防御|防守路线|布设防御塔|布局防守|轮次防守|守住(?:路线|基地|据点|要道|入口)|建造防御塔/u)
    const chess = !auto && any(/战棋|回合制战术|回合战术|兵棋推演|SRPG/u)
    const otherBoard = label(/卡牌|牌组|生物收集|信仰|钓鱼|视觉小说|互动小说|恋爱模拟|体育/u)
    if (!auto && !realtime) {
      add('tactics','switch',true,[turn,grid,defend],'可按回合在格子间换位，预留防守位置')
      add('tactics','switch',false,[turn,grid],'可借逐回合走格，是否有部署防守仍需确认')
      add('tactics','switch',true,[chess,grid || any(/排兵布阵|布阵|小队站位|部署单位/u)],'可借战棋位置规划，轮换部署与防守')
      add('tactics','switch',true,any(/回合(?:制)?(?:\S{0,5})战棋|六角格回合制|网格回合|回合布阵/u),'可借逐回合部署，格子和防守规则由简化场景决定')
      add('tactics','switch',false,!otherBoard && chess,'有战术轮次或战棋布局线索，未确认防守目标')
    }
    if (!(auto || label(/^(?:增量|挂机游戏)$/u)) || grid || any(/布置防线|建造防御塔|手动布阵/u)) {
      add('tactics','pulse',false,defend,'只取守线布置和波次压力，改成回合网格需确认')
    }
    add('tactics','switch',false,[grid,any(/防御|防守|布阵|部署|战斗|战术/u)],'只借站位选择，不能推断完整回合规则')
  }
}

function future(e, add) {
  const {any, label, genre, veto} = e
  if (!veto(/音游|节拍|拍子|按拍|音符|音轨|踩点|节奏|按键|打拍|判定|音乐/u)) {
    const rhythm = label(/^(?:节奏|音乐游戏|音游|节奏游戏|rhythm)$/iu)
    const music = label(/^(?:音乐|音乐游戏|音游|music)$/iu)
    add('pulse','pulse',true,any(/(?:跟|随|按|踩|点|卡)(?:着|准|照|住)?(?:音乐|鼓点|节拍|拍子|节奏)[^，。]{0,6}(?:击打|按下|点击|按键|跳跃|敲击|踩点|敲打|打拍|输入|操作|挥动)|按拍(?:点击|操作|输入|敲击|按键)|节拍按键|节奏按键|节拍连击|节奏连击|跟拍闪避|音符判定|打准节拍|节奏按拍|按拍连击|跟拍输入|踩准拍点|踩准节拍|按下音符|滑动音符|随音乐踩点/u),'可把命中动作对准拍点，穿插长短间隔')
    add('pulse','pulse',true,genre(/音游|音乐节奏|节奏游戏|节拍动作|节奏平台|节奏跑酷|判定线音乐游戏/u),'可提取随拍输入，按节拍疏密安排动作')
    add('pulse','pulse',false,[rhythm,music],'音乐与节奏共同指向按拍，具体判定动作仍需确认')
    add('pulse','pulse',false,any(/音乐游戏|节奏表演|节奏闯关|节奏闪避|音符下落|随节拍/u),'只取音乐节拍，不能确认原有按拍方式')
  }

  if (!veto(/自动战斗|自动作战|闪避|反击|格斗|格挡|连段|连招|招架|招式|决斗|对招/u) &&
      !label(/^(?:自走棋|卡牌游戏|回合制战斗|回合制战术|指向点击|挂机游戏|音乐|节奏)$/u)) {
    const read = any(/预判(?:对手|对方|动作|招式)|读动向|观察动向|观察前摇|读(?:取|懂|出)?(?:对手|对方|敌人)?(?:的)?(?:动作|前摇|出招)|观察(?:对手|对方|敌人|招式|动作)|(?:识破|看准|判断|辨认)(?:对手|对方|招式|出招|前摇)|看破招式/u)
    const evade = any(/格挡|招架|弹反|侧移闪避|翻滚闪避|极限闪避|紧急闪避|即时闪避|完美闪避|精准闪避|闪身避开|闪避/u)
    const counter = any(/反击|反制|还击|连段|连招|追击连击|衔接招式|连续出招/u)
    const fighting = label(/^(?:格斗|2D 格斗|3D 格斗|华丽格斗|格斗与连段|格斗游戏|fighting)$/iu) || genre(/格斗(?:对战|竞技|与连段)|对战格斗|动作格斗|街机格斗/u)
    add('duel','switch',true,[read,evade,counter],'可串联观察、躲避和反击时机')
    add('duel','switch',true,[evade,counter],'避让后接续出招，可借攻守切换')
    add('duel','switch',true,[fighting,counter],'可把格斗连段转为攻守交替')
    add('duel','switch',false,fighting || any(/化解反击|蓄力反击|弹反|近身格斗|动作连招|(?:浮空|空中|招式|格斗|横版)连段|连段衔接|连招反击|闪避反击|快速格挡|连续招架|极限闪避/u),'只取对招或时机观察，闪避与连段需另行确认')
  }

  if (!veto(/收集|收纳|换装|搭配|整理|搜集|装饰|布置|摆放|装扮/u) &&
      !any(/战斗换装|卡牌收集|收集卡牌|整理证词|整理线索/u)) {
    const gather = any(/收集(?:服饰|时装|衣服|家具|装饰|饰品|藏品|物件|物品|摆件|套装|材料|道具)|服饰收集|物品收集|搜集(?:家具|服装|饰品|物件|物品|道具|材料)|解锁家具/u) || label(/^(?:收集|搜集|收藏)$/u)
    const styling = any(/穿搭|换装|角色装扮|搭配装饰|搭配布置|主题搭配|套装搭配|服装搭配|时装搭配|搭配(?:衣服|服饰|套装|家具|装扮|饰品)|给[^，。]{1,5}换衣/u)
    const decor = any(/家居布置|(?:布置|装饰|装扮|装修|装点)(?:自己|你的|我的)?(?:的)?(?:房间|住宅|房屋|家园|空间|小屋|岛屿|栖息地|村庄|公寓|花园|卧室|客厅|家具)|摆放(?:家具|物品|摆件|收藏品|装饰)|家具摆放|收藏摆放|搭配布置|收纳与装修|物品收纳|收纳整理/u) || label(/^(?:布置房间|物件布置|装饰布置|陈列摆放)$/u)
    add('collect','sweep',true,[gather,styling || decor],'可将搜集物件与搭配布置连成一轮')
    add('collect','switch',true,[styling,decor],'可在搭配和布置之间来回调整')
    add('collect','sweep',false,[any(/整理物件|整理物品/u),any(/家具|装饰|摆放|货架|收纳|摆件|家居/u)],'整理对象与摆放场景相符，搜集规则仍需确认')
    add('collect','switch',false,styling || decor,'可借搭配或布置环节，物品取得方式待定')
    add('collect','sweep',false,[label(/^装饰$/u),label(/^(?:整理|生活模拟|建造|家具|角色自定义)$/u)],'可借装饰物摆放，收集与评价方式未确认')
    add('collect','sweep',false,gather && any(/服饰收集|收集(?:服饰|家具|时装|装饰|摆件|套装)|搜集(?:家具|服装|饰品)/u),'有明确的装扮物品，搭配规则需另设')
  }

  if (!veto(/牌组|卡牌|卡组|组牌|构筑|手牌|牌库|出牌|套牌|抽牌|牌型/u) &&
      !any(/麻将|纸牌接龙|身份卡牌|扑克对赌/u)) {
    const build = any(/(?:套牌|卡组|牌组|卡牌)(?:构筑|构建|组建|编排)|(?:组建|构筑|组装|调整|编辑|搭配|构建)(?:自己|你的|一套|专属|的){0,3}(?:套牌|卡组|牌组)|牌型组合|职业组牌|点数组牌|组建卡组|牌库构筑|deck[- ]?build(?:ing|er)/iu)
    const cards = label(/卡牌战斗|卡牌对战|卡牌游戏|卡牌竞技|卡牌对局|牌组构建|集换式卡牌|回合制卡牌|卡牌策略|卡牌驱动/u)
    const hand = any(/回合出牌|轮流出牌|抽牌|弃牌|出牌|手牌|抽取卡牌|卡组调度|轮转卡牌/u)
    const budget = any(/费用管理|资源管理|能量消耗|每回合费用|消耗(?:法力|能量|费用)|卡牌费用|弃牌回能|费用限制/u)
    const cardContext = hand || budget || label(/卡牌游戏|卡牌战斗|卡牌对战|卡牌策略|集换式卡牌|回合制卡牌|卡牌对局/u)
    const explicitBuild = build && (!/^(?:牌型组合|牌组构建|卡牌构筑|卡组构筑)$/u.test(build) ||
      cardContext || genre(/牌组构建|卡组构筑|卡牌构筑/u))
    add('deck','switch',Boolean(explicitBuild),build,'可围绕组牌设计资源取舍，实际费用机制仍需确认')
    add('deck','switch',true,[hand,budget],'可把出牌决策与有限资源相连')
    add('deck','switch',false,[cards,hand || budget],'有牌局中的资源或出牌动作，牌组规则待确认')
    add('deck','switch',false,any(/卡牌战斗|卡牌对战|卡牌竞技|卡牌对局|集换式卡牌|卡牌驱动|回合制卡牌|卡牌策略|卡牌资源组合/u),'只取牌局选择，不能确认有自由组牌或费用管理')
  }
}

// Do not derive the third role from the chosen engine, presentation or controls.
// Explicit response / timing comes first. A proxy for pace is always partial.
function handling(e, add) {
  const {handling:any, label, genre, veto} = e
  const turn = any(/回合制|回合战棋|回合战略|轮流行动|轮流出牌|回合规划|逐回合/u)
  const passiveTiming = any(/挂机游戏|自走棋|自动对战棋|纯文字|即时含暂停/u) || veto(/自动战斗|自动作战|自动走位|自动跳跃|自行跳跃|自动反击|自动出牌|自动飞行|自动驾驶|自动转向|自动滑翔|自行转向|自行驾驶/u)
  const timed = any(/限时|倒计时|竞速|快速反应|极限闪避|即时战术|即时战略|实时战斗|时间管理|快节奏/u)
  const smooth = any(/(?:操控|转向|操作|手感|动作衔接|移动|滑行)(?:很|非常|十分|比较|相当|偏|更加|更|较为|时|起来)?(?:平顺|平稳|顺滑|丝滑|平滑|流畅|宽容|柔和)|(?:顺滑|平顺|平滑|流畅|柔和)(?:地|的)?(?:转向|移动|操控|衔接|滑行|滑翔)|容错(?:率|窗口|时间)?(?:较|很|比[^。]{0,3})?(?:高|宽|大|充足)|宽松(?:的)?(?:判定|时机|时间窗口)|可以(?:随时|慢慢)(?:修正|调整方向)|(?:缓慢|慢速)(?:滑行|下落|转向|滑翔)|操作窗口宽|(?:判定|时机|时间窗口|输入窗口)(?:很|较|非常)?(?:宽松|宽裕|宽容)|(?:允许|随时)(?:回退|纠正方向|修正转向)/u)
  const agile = any(/(?:转向|转身|操作|操控|输入|按键|移动|手感|动作|响应)(?:非常|很|比较|十分|更|较为|偏|起来)?(?:灵敏|敏捷|迅速|利落|跟手|及时|响应快|反应快|反应迅速|响应迅速|反应灵敏)|(?:即时|立即|快速|瞬间)(?:响应|反向|改向|变向|转身|转向|回正|切换方向)|操作反应(?:很|非常)?快|灵敏(?:的)?(?:转向|响应|操作)|响应(?:很|非常)?快|急停急转|按下即(?:跳|动|响应)|输入延迟低|低输入延迟|按下(?:后)?(?:立刻|立即|马上)(?:响应|转向|起跳|移动)|停下就能立刻转向/u)
  const heavy = any(/(?:转向|转身|移动|滑行|漂移|驾驶|动作|跑动|起步|起跳|车身|操作|操控|松手|手感)(?:有|时有|时仍有|带有|带着|很|比较|非常|偏|存在|仍有)?(?:明显的?|很大)?(?:惯性|迟滞|笨重|厚重|沉重|沉稳|拖力|拖拽感|滞后|延迟|余势)|(?:惯性|负重)(?:滑行|转弯|转向|过弯|漂移|行走|移动)|(?:惯性|后摇|收招|硬直|重量感)(?:很|较|十分|非常)?(?:明显|大|重|强|长|慢)|明显(?:的)?(?:移动惯性|转向惯性|惯性|重量感|收招延迟)|(?:重心|负重)(?:影响|决定)(?:移动|速度|转向)|(?:松手|松开|停止推进|刹车)[^，。]{0,9}(?:仍|还|继续)?(?:滑出|滑行|前移|前冲|继续移动|向前滑|有惯性)|转向要提前|手感(?:很|偏)?(?:厚重|沉重|笨重)|(?:沉重|厚重|滞后)(?:的)?(?:移动|手感|转向)|惯性(?:很|较)?(?:强|明显)|松开后(?:仍|还)会移动/u)
  const noFlow = veto(/平顺|平稳|流畅|宽松|滑行|滑翔|容错|宽容|从容|慢慢|回合|顺滑|平滑|判定|放宽|修正|缓慢|停下|慢速|平缓|轮流|布阵/u)
  const noSnap = veto(/自动战斗|自动反击|自动走位|灵敏|敏捷|即时|立即|迅速|快速|快节奏|连段|格挡|闪避|反击|反应|精确|精准|冲刺|节奏|按拍|节拍|连招|跟手|按键|速度|弹幕|跳跃|时机|响应|加速|高速|漂移|连续/u)
  const noWeight = veto(/迟滞|沉重|重量|惯性|负重|后摇|漂移|蓄力|硬直|厚重|收招|延迟|转向|摆荡|回稳|模拟驾驶|重心/u)
  // Contradictory direct descriptions of the same response cannot justify a default.
  if ((agile && heavy) || any(/忽快忽慢|时快时慢|(?:操作|手感)(?:有待|不明)/u) ||
      veto(/手感(?:不明|未知|待定)|操作(?:不明|未知|待定)|响应(?:不明|未知|待定)|无法判断手感|手感无法判断/u)) return
  if (!noFlow) add('flow',null,true,smooth,'可把转向做得平顺，留出修正时间')
  if (!noSnap) add('snap',null,true,agile,'可让按下或改向尽快生效')
  if (!noWeight) add('weight',null,true,heavy,'可让松手或换向后保留一段余势')
  if (smooth || agile || heavy || passiveTiming) return

  if (!noFlow && !timed) {
    const plan = any(/回合调度|回合规划|回合(?:制)?走位|回合走格|回合内走位|逐格规划|按回合(?:布阵|安排|规划|部署)|轮流部署|先规划再行动|暂停(?:时间)?(?:规划|安排|布置)|回合指挥/u) ||
      genre(/回合制战术|回合战术|回合战略|回合战棋/u)
    const measured = any(/从容(?:选择|调整|移动|观察)|慢慢(?:调整|观察|滑行|行走|探索|移动|整理|摆放|找落点|安排|规划)|悠闲(?:漫步|散步|探索)|缓步(?:探索|前行)|停下来(?:观察|规划|思考|调整|查看)|按自己的节奏(?:探索|移动|整理|布置)|随时(?:停下|调整路线|撤销)/u)
    add('flow',null,false,measured,'动作间留有观察余地，可试用更宽松的响应')
    add('flow',null,false,any(/(?:自由|山地|轻功|空中|高空|披风|斗篷|攀爬|蛛翼)滑翔|滑翔探索|悬浮跳跃|顺势滑行|连续滑行|风帆滑行|滑行穿越|披风滑行|浮轨滑行|连续翻越|连贯跑酷|轻松巡游/u),'可借连续移动的节奏，让方向变化更平顺')
    add('flow',null,false,plan,'只借逐轮观察再决定的节奏，给操作留出修正时间')
    add('flow',null,false,[label(/^(?:回合战略|回合制战术)$/u),label(/^(?:战术角色扮演|棋盘游戏|战术|回合制战斗|回合制|大战略|牌组构建|回合行动|回合策略|战棋)$/u)],'回合决策有分步安排的节奏，可给改向留出时间')
    add('flow',null,false,[label(/^回合战略$/u),label(/^回合制战术$/u)],'两项都指向逐回合决策，可留更宽的操作窗口')
    add('flow',null,false,[turn,any(/格子移动|网格|走格|布阵|部署单位|格子走位|六角格|手牌管理|轮流部署|行动点|回合内规划/u)],'逐轮布置适合先想再动，只建议增加操作余地')
  }
  if (!noSnap && !turn) {
    add('snap',null,true,any(/极限闪避|即时闪避|精准格挡|快速格挡|紧急闪避|即时反应|短时间内(?:连按|闪避|反击)|短暂(?:的)?(?:反应|判定)窗口|必须(?:迅速|马上|立即)(?:转向|起跳|闪避)/u),'操作窗口短，可缩短输入到动作之间的等待')
    add('snap',null,false,any(/闪避反击|闪避连段|连续闪避|连段衔接|连续跳跃|空中连段|空中连击|横版连段|技能连段|快速反应事件|连续微游戏|按时机输入|节拍跳跃|节奏闪避|快速躲避|快速闪避|连续反应|动作连招|连段运墙|连续漂移|漂移集气|壁跑跳跃|墙间连跳|短距冲刺|高速冲刺|快速穿行|高速转向|精确跳跃|精准跳跃|精准平台跳跃|精准落点|节拍按键|节奏按键|跟拍闪避|节奏连击|踩准节拍|节拍连击|按拍(?:点击|操作|输入|敲击|按键)|踩准拍点/u),'动作时机或衔接很重要，可试用灵敏响应')
    if (!any(/指向点击|增量|经营|管理|生活模拟|农业|骑车|视觉小说|卡牌|城市营造/u)) {
      add('snap',null,false,[label(/^精确平台$/u),label(/^(?:2D 平台|3D 平台|平台游戏|跑酷)$/u)],'精确平台动作需要控制落点，可试更干脆的输入')
      add('snap',null,false,[label(/^弹幕射击$/u),label(/^(?:清版射击|动作类 Rogue|逆弹幕射击|动作|竞分)$/u)],'密集威胁下可能需要频繁调整位置，可试用快速换向')
      add('snap',null,false,[label(/^节奏$/u),label(/^音乐$/u)],'音乐与节奏共同提示时机需求，可试用即时输入')
    }
    add('snap',null,false,[label(/^快节奏$/u),label(/^(?:奔跑|平台游戏|格斗|弹幕射击|华丽格斗|跑酷|节奏|动作|闪避|竞速|清版动作|动作类 Rogue|第一人称射击)$/u)],'快速行动的节奏可以借给输入响应')
    add('snap',null,false,[any(/(?:2D |3D )?格斗|动作对战|动作闯关/u),any(/连段|连招|招架|弹反|格挡|反击/u)],'连续对招可参考更干脆的按键反馈')
  }
  if (!noWeight && !turn) {
    add('weight',null,false,any(/平衡负重|背负货物|背负重物|搬运重物|绳索摆荡|高空摆荡|重心转移|蓄力跳跃|蓄力起跳|蓄力反击|蓄力重击|长按蓄力|蓄力后(?:松开|起跳|出手)|重型车辆|重型卡车|拖挂运输|车尾滑动/u),'动作需要预留准备或回稳时间，可试用较重的起停')
    if (!any(/管理|经营|赛车经理|火车|航海|驾驶舱|自动驾驶|自动转向|自行转向|赛车自行|赛马|马匹|音乐|放置|经销商|贸易|即时战略|生活模拟|只负责调度|方向自动/u) &&
        !veto(/驾驶|竞速|过弯|赛车|转向/u)) {
      add('weight',null,false,any(/漂移(?:评分|计分|过弯)|街头漂移|雨中走线|拟真赛道驾驶|模拟赛车|模拟竞速|拉力竞速/u),'可借过弯时提前修正路线的节奏，保留回正余量')
      add('weight',null,false,[label(/^驾驶$/u),label(/^汽车模拟$/u)],'模拟驾驶可试用较慢的转向回稳，车型响应未知')
    }
  }
}

export function inspect(record) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return {play:[], touch:[]}
  const e = evidence(record)
  if (e.invalid || e.passive) return {play:[], touch:[]}
  const play = proposals(e)
  const touch = proposals(e, true)
  motion(e, play.offer)
  decisions(e, play.offer)
  future(e, play.offer)
  handling(e, touch.offer)
  return {play:play.ordered(), touch:touch.ordered()}
}
