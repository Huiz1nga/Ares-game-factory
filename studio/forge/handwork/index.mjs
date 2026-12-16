// Pass the current affirmative clauses before splitting a shared goal into steps.
// A marker is a constraint, never an engine selection or author consent.
const title = /[《「【][^》」】]*[》」】]/gu
const scenery = /^(?:画面|画风|美术|布景|配色|背景|场景|贴图|音效)|(?:当作|只是|仅作|用作|作为|只做).{0,5}(?:装饰|背景|布景|摆设|贴图)/
const staff = /店员|伙计|师傅|员工|面包师|学徒|机器|系统|NPC/i
function delegated(s) {
  return /自动(?:代劳|完成|处理|加工|制作|揉|烤|缝|裱)/.test(s) ||
    (staff.test(s) && /让|交给|委托|负责|代劳|去做|帮忙|自动|代为|^(?:员工|店员|机器|学徒|NPC)/i.test(s))
}

// A work or venue name alone carries no evidence of a particular operation.
const craft = /烘[焙培]|揉面|面包|面点|蛋糕|点心|甜[点品]|饼干|糕点|曲奇|可颂|蛋挞|巧克力|手[工作]|布艺|刺绣|陶[艺器杯]/
const topic = /(?:屋|坊|店|铺|馆|房|摊|游戏|题材|体验|模拟器)$|(?:做|玩|制作|手工).{0,4}(?:面包|蛋糕|饼干|巧克力|甜点|陶杯)$|^(?:烘焙|手作|陶艺)$/
const shop = /经营|做生意|开店|接单|备货|进货|卖(?:掉|出|给)|售卖|售价|定价|报价|利润|赚(?:钱|多少)|交付?订单|交单(?!人)|库存|(?:接|接受|同步|完成|处理)订单|顾客预算/
const assign = /(?:调度|指派|派(?!对)|分派|分配|调派|安排)[^，]{0,8}(?:骑手|司机|配送员|快递员|车队|货车|船只|飞艇|无人机|运力|配送路线|配送任务)|(?:分派|分配|派发|指派)(?:外卖|配送|运输)?订单|派单|分单给|订单[^，]{0,6}(?:分给|派给|指派|分配)/

// Either a distinctive operation, or an object paired with a compatible gesture.
// Generic words such as "装饰" and "调节" are not by themselves manual steps.
const manual = [
  ['揉折面团', /揉折|揉面|擀面|和面(?!包|点|条|食|馆|粉|皮|团|具)|折面团/, /面团|面皮|面坯|面粉/, /揉|擀|翻折|折叠|对折|压扁|摔打/],
  ['逐针缝制', /针脚|走针|穿针|逐针|一针一针|(?:缝制|缝合|刺绣|缝纫|绣花)(?!店|机|铺|坊)/, /针线|布料|按图|虚线|沿线|自己|亲手|手动/, /缝(?!隙|纫店)|绣(?!店|坊|品)/],
  ['手工装饰', /裱花(?!店|课)|挤.{0,4}(?:奶油|糖霜)|(?:淋|涂|抹).{0,4}(?:糖霜|奶油)/, /蛋糕|曲奇|饼干|糕点|奶油|甜点|巧克力|陶杯/, /手动装饰|亲手装饰|手指.{0,5}装饰|挤花|画花|沿.{0,4}画|上釉|摆上(?:草莓|水果)/],
  ['控制火候', /火候|烤焦|出炉时机|(?:调|控|改变).{0,3}(?:炉温|烤温)/, /烤箱|炉火|炉子|烤|面包|饼干|糕点/, /控温|调火|翻面|按.{0,5}出炉|手动出炉|关火/],
  ['手工塑形', /拉坯|手动塑形|捏陶|捏泥/, /陶[泥杯器罐]|泥[坯巴]|杯壁/, /塑形|捏|拖动|挤压/]
]

function participation(text) {
  // File distribution never cancels explicit joint input or synchronisation.
  if (/联机|实时(?:同步|加入|合作)|同步(?:订单|操作|进度)|(?:联网|网络|线上|在线|远程).{0,6}(?:同局|一起|对战|合作|协作)|开房间/.test(text)) return 'online'
  if (/分开按键|同时(?:操作|按|控制|分工)|两套(?:输入|按键)|两个手柄|各自控制/.test(text)) return 'simultaneous'
  if (/轮流|轮番|轮到谁|换手|一人一(?:次|轮|回合)/.test(text)) return 'turns'
  if (/同(?:屏|机)|(?:同一|共用|一)[台部](?:电脑|设备|手机|平板)/.test(text)) return 'local'
  const separate = /各(?:自|人)?(?:单独|分别)?玩|各自(?:打开|一份)|一人一份|分别玩|单人|独自玩|自己玩/.test(text)
  const file = /(?:发给|分享给|传给|分发给|寄给)|(?:发|传|分享|分发|导出).{0,6}(?:网页|文件|链接|离线版|HTML)/i.test(text)
  if (separate && file) return 'file'
  if (/异地/.test(text)) return 'online'
  if (/合作|双人|两人|两个人|共同|伙伴|[和跟与][^，]{1,8}(?<!在)一起|(?<!在)一起(?:做|玩|经营|开|接单|烤)/.test(text) && !separate) return 'unknown'
  return 'none'
}

const boundaries = {
  online: ['online','在线同局','分享文件只能各自玩，不能实时同步同一局。'],
  simultaneous: ['local','同时操作','目前不能用两套独立输入同时完成这项操作。'],
  turns: ['local','轮流操作','现有同屏接力不包含你要做的步骤。'],
  local: ['local','同机玩法','共用一台设备时，轮流和同时操作需要分开确认。'],
  unknown: ['together','参与方式','一起玩可能是同机、联机或分开体验，先确认方式。']
}

/** No references are resolved here. null means this guard has no opinion. */
export function handwork(positive, named = false) {
  if (typeof positive !== 'string' || !positive.trim()) return null
  const clauses = positive.replace(title,' ').split(/[，,。；;！？!?\n]+/u)
    .map(s=>s.trim()).filter(s=>s && !scenery.test(s))
  const text = clauses.join('，')
  const play = participation(text)
  const hasCraft = clauses.some(s=>craft.test(s) && topic.test(s))
  const sharedCraft = craft.test(text) && !['none','file'].includes(play)
  const own = clauses.filter(s=>!delegated(s) && !/^(?:不|别|无需)/.test(s)).join('，')
  const steps = manual.filter(([,specific,object,gesture]) =>
    specific.test(own) || (object.test(own) && gesture.test(own))
  ).map(([name])=>name)
  const ops = shop.test(own)
  const dispatch = assign.test(own)
  let activity = hasCraft && !named ? 'unclear' : 'other'
  if (ops) activity = 'shop'
  if (dispatch) activity = ops ? 'mixed' : 'dispatch'
  if (steps.length) activity = 'manual'
  if (activity === 'other' && play !== 'file' && !sharedCraft) return null

  const limits = []
  const result = {activity, play, steps, shop:ops, dispatch, keepReference:Boolean(named), limits}
  const mark = (mode,reason,question='')=>({...result,mode,reason,question})
  const social = boundaries[play]
  if (social && !['local','unknown'].includes(play)) limits.push({id:social[0],label:social[1],detail:social[2]})
  if (steps.length) limits.push({id:'handwork',label:'手作步骤',detail:'目前不能亲手完成'+steps.join('、')+'。接单或报价无法代替这一步。'})

  if (play==='unknown' || play==='local') return mark('ask',social[2],play==='local'?'轮流接手，还是同时操作？':'共用设备、在线同局，还是各玩一份？')
  if (social) return mark('hold',social[2],'要保留这个要求，还是修改原话？')
  if (steps.length) return mark('hold',limits[0].detail,'要保留手作步骤，还是修改玩法？')
  if (activity==='unclear') return mark('ask','还没有明确要操作的步骤。','想亲手制作，还是经营店铺？')
  if (activity==='mixed') return mark('ask','经营和分派是两个动作。','要先做店内订单，还是安排配送？')
  if (activity==='shop') return mark('check','核对商品和经营步骤。接单不等于分派配送。')
  if (activity==='dispatch') return mark('check','核对分派对象、运力和时限，换运输方式要先问。')
  return mark('pass','文件供各自游玩，不需要共同操作。')
}

// Apply to the complete set of host limits, both before and after a choice.
// The only removable item is the generic together warning for separate copies.
export function handworkLimits(marker, existing = []) {
  const separate = marker?.play === 'file' && !existing.some(r=>['online','local'].includes(r.id))
  const rows = existing.filter(r=>!(separate && r.id==='together'))
  for (const row of marker?.limits || []) {
    if (!rows.some(r=>r.id===row.id)) rows.push({...row})
  }
  return rows
}
