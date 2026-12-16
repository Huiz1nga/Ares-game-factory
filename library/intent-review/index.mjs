// Optional downstream guard. No catalogue, fixture, identity or source lookup.
// 'pass' only means this guard found no conflict. Never select a new reference.
const pass = () => ({decision:'pass',issue:''})
const veto = issue => ({decision:'veto',issue})
const confirm = issue => ({decision:'confirm',issue})
const words = x => Array.isArray(x)?x.filter(t=>typeof t==='string'):[]
function excerpt(candidate,item) {
  if (typeof item?.summary!=='string'||typeof item.description!=='string') return ''
  const source=item.summary+'\n'+item.description
  const clips=[]
  for (const {at,size} of candidate.store?.evidence||[]) {
    if(!Number.isInteger(at)||!Number.isInteger(size)||at<0||size<1||at+size>source.length) continue
    clips.push(source.slice(Math.max(0,at-65),at+size+50))
  }
  return clips.join('\n')
}

const explicitFlight=/驾驶飞船|驾驶飞机|操控飞行|操纵飞机|亲自驾驶|飞行模拟器|飞行竞速|滑翔|穿环/
const explicitTurn=/回合|棋盘|战棋|布阵|轮流|逐轮|逐格/
const combat=/格斗|对打|读招|招架|反击|弹反|闪避|对招|格挡|连招|近身|连段|连击|攻防切换/
const moves=/步行|寻路|徒步|穿越|登山|探路|补给点|跋涉|翻越|翻山|攀登|漫游|找路|绕行|赶路|追踪足迹|路线选择/
const process=/商店|店铺|烹饪|订单|出售|售卖|工厂|交易|加工|生产|商贸|经营餐|采收|烘焙|交付|种植|种田|卖货|进货|农场|顾客|采集制作|生存制作/
const active=/走位|闪躲|闪避|追击|追逐|追兵|逃跑|逃离|弹幕|避开|躲避|躲开|撤离|怪群|清群|割草|怪潮|拾取/
const furniture=/收纳|装修|装饰|归位|整理|摆放|布置|搭配家具|收集物品|摆件|放置物件|配对|消除|布局规划|室内设计/
const agency=/\b(?:crew|teammates?|employees?|ai|computer|opponents?|npcs?|enemies|villagers?|companions?|staff|citizens|commentators?|hosts?)\s+(?:(?:will|can|must|may|to|automatically|always|also)\s+){0,3}(?:pilot|fly|react|drive|navigate|control|perform|handle|do the flying)\b/i

function gameplay(x,tags,context,clip,lead) {
  const key=x.engine
  const codes=x.codes||[]
  if (['drive','fly'].includes(key) && (agency.test(clip) ||
      /(?:由|让|交给)(?:船员|电脑|同伴|队友|雇员)(?:负责|来|自动)?(?:飞行|驾驶|操纵)/.test(context))) {
    return veto('actor-not-player')
  }
  if (key==='fly' && !explicitFlight.test(context) &&
      (/空管|航空管制|机场管理|航班调度|空中交通管理|经营航空公司/.test(context) ||
       /管理/.test(tags) && /交通运输/.test(tags))) return veto('dispatch-not-flight')
  if (key==='drive' && /铁路调度|火车模拟|汽车经销|赛车经理|车队管理|车队经营/.test(tags) &&
      !/亲自驾驶|漂移过弯|实地试驾/.test(context)) return veto('dispatch-not-drive')
  if (key==='duel' && !combat.test(context) &&
      /逆弹幕|放置战斗|自动战斗|自走棋|全程挂机/.test(tags) && !codes.includes('combo')) return veto('indirect-combat')
  if (key==='traverse' && /自走棋|自动战斗|挂机游戏|卡牌游戏/.test(lead) &&
      !moves.test(context)) return veto('no-player-path')
  if (key==='survive' && /文字冒险|互动小说|视觉小说|纯文字/.test(tags) &&
      !active.test(context)) return veto('no-player-evasion')
  if (key==='deck' && /闲暇|支线|小游戏|偶尔|闲时|余兴|休闲活动|空闲时/.test(context) &&
      !/牌组|卡牌|组牌|卡组/.test(lead)) return confirm('side-activity')
  if (x.mode==='dossier') return pass()
  switch (key) {
    case 'duel':
      if (!combat.test(context) && !codes.includes('combo')) return confirm('action-without-counter')
      break
    case 'tactics':
      if (!/战棋|布阵|部署|格子|走格|六角|布局|领地|势力|扩张|塔防|防线|防御塔|棋盘|领土|战术|版图|军团|征服|据点|大战略|4X/.test(context) &&
          !codes.some(c=>['defense','deploy'].includes(c))) return confirm('turn-without-board')
      break
    case 'circuit':
      if (!/旋转|转动|反射|折射|光路|光束|拼接|连接|线路|连通|滑块|平移|移位|移动方块|滑动拼图|空间解谜|管道/.test(context) &&
          !codes.includes('rotate')) return confirm('puzzle-without-spatial-move')
      break
    case 'traverse':
      if (!moves.test(context) && !codes.includes('waypoints')) return confirm('exploration-without-path')
      if (/飞行|驾驶|驾车|乘船/.test(lead) && !moves.test(context)) return confirm('vehicle-not-on-foot')
      break
    case 'survive':
      if (!active.test(context) && !codes.includes('horde')) return confirm('horror-without-evasion')
      break
    case 'collect':
      if (!furniture.test(context) && !codes.includes('pair')) return confirm('building-without-arrangement')
      break
    case 'workshop':
      if (!process.test(context) && !codes.some(c=>['harvest','craft'].includes(c))) return confirm('management-without-production')
      break
    case 'deck':
      if (!/卡牌构|牌组|卡组|卡牌对局|套牌|发牌|组牌|打出|抽牌|手牌|出牌|牌序/.test(context) &&
          !codes.includes('deck')) return confirm('cards-without-hand')
      break
    case 'story':
      if (!/抉择|选项|分支|选择|结局|对话|好感|决定|侦探|推理|调查|线索|自选历险/.test(context) &&
          !codes.some(c=>['mystery','branching'].includes(c))) return confirm('story-without-choice')
      break
    case 'fly':
      if (!explicitFlight.test(context) && /建造|基地建设|制造|船员管理/.test(tags)) return confirm('check-pilot')
      break
  }
  return pass()
}

const visible={
  paper:/纸张|宣纸|纸艺|墨色|水墨|水彩|版画|铅笔|绘本|国画|泼墨|素描|纸本|笔触|剪纸/,
  anime:/樱花|花瓣|落花|粉紫|粉色|樱色/,
  candy:/糖果|软萌|卡通可爱|奶油|玩具|童趣|萌宠|毛绒|心形|糖霜/,
  duskfilm:/怀旧|颗粒|胶片|录像带|旧电影|老照片|褪色|老片|老电影/,
  gallery:/自然光|实景|环境光|光影|写实.{1,6}景|真实光照|实拍|日光/,
  deep:/幽暗|深夜|迷雾|冷雾|黑暗|暗色|冷色|夜晚|阴森|阴影|低照度|昏暗|鬼影|浓雾|朦胧/,
  field:/森林|林地|绿野|田园|牧场|植物|雨林|枝叶|草地|村落|田野|山林|花园|丛林|树木/,
  mystic:/萤|紫|光效|魔法光|晶体|水晶|梦幻|发光|荧光|流光|幻境/,
  cosmos:/宇宙|太空|银河|星空|星舰|星云|星际|星海|深空|行星|星球/,
  tech:/电子|赛博|霓虹|全息|激光|扫描|电路|数字空间|蓝紫|未来都市/,
  ember:/荒漠|黄沙|荒原|废土|火山|火焰|熔岩|沙丘|熔浆|余烬|灼热|灰烬|沙漠|沙尘/,
  mono:/黑白|单色|剪影|默片/,
  pastel:/暖色|暖光|柔光|温暖色|暖调|夕阳|阳光|日出|日落|黄昏|晨光/,
  vintage:/旧铜|铜色|复古|斑驳|古旧|蒸汽朋克|怀旧|特有纹饰|老照片|旧纸/,
  noir:/雨夜|都市夜景|夜色|灯光|霓虹|夜晚|雨天|夜景|街灯|雨滴|夜城/,
  violet:/梦境|迷幻|流光|幻觉|紫|霓彩|梦中|星点|色散|光晕/
}
const baseWorld={
  alpine:/雪山|雪原|积雪|雪峰|白雪|雪岭|雪坡|冰原|雪道|冰雪|雪地|冰川/,
  dusk:/沙漠|黄昏|黄沙|沙丘|夕阳|落日|琥珀色天空|暮色|荒漠|红土|赤沙/,
  ink:/水墨|宣纸|远山|山影|山水|墨色|墨线|泼墨|留白|剪影山|空白.*山/,
  neon:/霓虹|夜城|灯牌|发光招牌|都市夜景|高楼灯光|夜晚.*街道/
}
function visual(x,art,tags) {
  if (!x.look) {
    const anchor=Object.hasOwn(baseWorld,x.world)?baseWorld[x.world]:null
    return anchor && anchor.test(art+'、'+words(x.cues).join('、')) ? pass() : confirm('base-world-analogy')
  }
  const look=x.look
  if (look==='ocean' && /热带/.test(art) && !/海|洋|水|港|船|岸|河|湖|航海|渔|冲浪|潜泳|潜水/.test(art+tags)) return veto('tropical-not-aquatic')
  if (look==='field' && /超自然|自然光/.test(art) && !visible.field.test(art)) return veto('natural-homonym')
  if (look==='cosmos' && /外星人|外星生物/.test(art) && !visible.cosmos.test(art+tags) && /水底|海底|室内|水下/.test(art+tags)) return veto('character-not-space')
  if (look==='mono' && /鲜艳|多彩|彩色|彩绘|高饱和/.test(art) && !/黑白|单色/.test(art)) return confirm('silhouette-not-monochrome')
  if (look==='pastel' && /火把|烛光|地下|地牢/.test(art) && !/夕阳|日落|日照|阳光/.test(art)) return confirm('local-light-not-daylight')
  if (x.field==='题材'||x.origin==='题材') return confirm('theme-only')
  if (Object.hasOwn(visible,look)&&!visible[look].test(art)) return confirm('treatment-not-in-tags')
  return pass()
}

function tempo(x,tags,context,clip,lead) {
  const which=x.tempo
  if (!which) return pass()
  if (which==='think' && /\bnext turn\b/i.test(clip) && !explicitTurn.test(tags)) return veto('ambiguous-turn')
  if (which==='steady' && /管理/.test(tags) && /交通运输|空管|航空管制|航班调度/.test(context) &&
      !explicitFlight.test(context)) return veto('dispatch-not-motion')
  if (which==='watch' && /体育|篮球|足球|球赛|网球|竞速|体育竞技/.test(lead) &&
      !/观察|搜查|侦察|侦探|侦查|寻物/.test(context)) return veto('side-exploration')
  if (which==='strike' && /节奏|音乐游戏|音游|按拍|节拍/.test(tags) && !/停顿|暂停|反击|格斗/.test(context)) return confirm('pause-against-beat')
  if (which==='quick' && !/快|迅速|灵敏|精准|即时|限时|高速|竞速|反应|紧急|闪避|迅捷|速度|时机/.test(context) &&
      !x.codes?.some(c=>['swift','timing','reactive','horde','avoid'].includes(c))) return confirm('speed-by-genre')
  if (which==='steady' && /物理/.test(tags) && !/惯性|漂移|平衡|转向|模拟驾驶|滑行|连续|失重|余势|重心/.test(context) &&
      !/momentum|inertia|traction|acceleration|weight distribution/i.test(clip)) return confirm('physics-without-momentum')
  if (which==='watch' && !/侦探|推理|对话|调查|线索|侦察|选择|视觉小说|观察|互动小说|寻物|潜行|指向点击|收纳|整理/.test(context)) return confirm('exploration-without-observation')
  if (which==='strike' && !combat.test(context) && !/节拍|连跳|连锁|急停|命中|时机/.test(context) &&
      !x.codes?.some(c=>['combo','timing'].includes(c))) return confirm('action-without-pause')
  if (which==='relaxed' && /挂机|桌面伴侣|桌面宠物|放置游戏/.test(tags) && !x.codes?.includes('free')) return confirm('idle-not-pace')
  return pass()
}

// Optional 'item' is the verified local English source. Without it the guard
// only sees the public candidate and catalogue fields and deliberately does less.
export function assess(record,slot,candidate,item) {
  if (!record || !candidate || ![0,1,2].includes(slot) || ![candidate.engine,candidate.look||candidate.world,candidate.tempo||candidate.feel][slot]) return veto('missing-input')
  const lead=typeof record.genre==='string'?record.genre:''
  const tags=[lead,...words(record.play)].join('、')
  const context=tags+'。'+(typeof record.summary==='string'?record.summary:'')
  if (slot===1) return visual(candidate,words(record.art).join('、'),tags)
  const clip=excerpt(candidate,item)
  return slot===0?gameplay(candidate,tags,context,clip,lead):tempo(candidate,tags,context,clip,lead)
}
