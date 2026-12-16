// Match a refused action, not the title or theme used to describe it.
// Drive and fly advance with no keys held. Their steering is still manual.
export const automaticMovement=/^(?:让我|让玩家|让)?(?:(?:角色|人物|主角|小人|车子?|飞机)(?:自己|自行|自主|自动)|(?:系统|电脑|AI)?(?:自动|自行)(?:替我|帮我|代我)?|(?:替我|帮我|代我)(?:自动)?)(?:一直|不断|持续)?(?:往前方?|向前|朝前)?(?:走路?|奔?跑步?|移动|前进|行进|操控角色|操纵角色|控制角色)(?:了|啊|吧)?$/iu
const draw=/(?:抽取?|摸|抓|补)(?:到|出)?(?:[一两三几0-9]+张)?(?:新|手)?(?:卡牌|牌(?!照)|卡(?!片机|号|顿|车|通|口))/
const traits=[
  [/推(?:动|移)?(?:木|货|纸)?箱|推格子|推箱/,'logic.sweep'],
  [/踏板|踩.*(?:开关|机关)|按编号踩/,'logic.switch'],
  [/滑冰|冰面|滑到头/,'logic.pulse'],
  [/蓄力|长按|一直按|按住|按着不放|松开.*时机/,'pulse.sweep sport.sweep sport.pulse'],
  [/区?分左右|分轨|双轨|左右两?键|左右手/,'pulse.switch'],
  [/单键节拍|点拍|轻点节奏/,'pulse.pulse'],
  [/交换(?!.*(?:手牌|卡牌|旧牌))|换位|调换.*位置/,'merge.sweep collect.switch'],
  [/连线|划线|划一条线/,'merge.pulse'],
  [/合并|合成/,'merge.switch'],
  [/回收.*(?:手牌|卡牌|牌|换能)|弃牌|丢弃手牌/,'deck.sweep'],
  [/(?:换掉?|替换|更换|加入?|挑选?)(?:[一两三几0-9]+张)?(?:旧的?|新的?|手)?(?:卡牌|牌(?!照)|卡(?!车|号))|调整(?:卡组|牌组)|构筑(?:卡组|牌组)/,'deck.switch'],
  [/牌序|(?:出牌|打牌|手牌|卡牌).*(?:顺序|连锁|花色)|(?:顺序|连锁|花色).*出牌/,'deck.pulse'],
  [/出牌|出卡|组牌|组卡|选牌|打出(?:手牌|卡牌)/,'deck'],
  [/跑酷.*(?:直|往前)|一路向前/,'jump.sweep'],
  [/折返|回头跳/,'jump.switch traverse.switch'],
  [/跑酷|平台跳跃|跳台/,'jump'],
  [/手动开车|竞速|赛车|开车|跑车|驾车|驾驶(?:汽车|车辆|赛车)/,'drive'],
  [/驾驶(?!汽车|车辆|赛车|飞机|飞行器|舱|员)/,'drive fly'],
  [/开飞机|飞行|滑翔|操纵飞机|驾驶飞机/,'fly'],
  [/探案|找证据|推理|查案/,'deduce'],
  [/塔防|守线|守塔|防守/,'tactics.pulse'],
  [/抢地(?:盘|块|皮|$)|争夺地盘|扩张领地|占领地块/,'tactics.sweep'],
  [/开采|挖矿|开矿/,'idle settle.switch'],
  [/赶订单|榨汁/,'workshop.pulse'],
  [/开店|经营店铺|生产经营/,'workshop'],
  [/报价|出价|砍价/,'workshop.switch'],
  [/派送|派(?:小|飞)?(?:船|艇)|调度/,'dispatch'],
  [/(?:工序|生产线|装箱|流水线|备料).*接力|接力.*(?:工序|装箱|备料)/,'dispatch.switch'],
  [/搭桥|铺桥|铺路|造桥|架桥/,'construct.sweep'],
  [/造景|摆花|栽花/,'construct.switch'],
  [/围池|水池|池塘/,'construct.pulse'],
  [/下水|潜水|下潜|采贝/,'expedition'],
  [/战斗|对打|打怪|格斗/,'survive duel'],
  [/追逐|被追|追我|追赶|追兵/,'survive'],
  [/跑来跑去|到处跑/,'survive jump'],
  [/对话|文字剧情/,'story'],
  [/拍照|对焦|摄影/,'aim'],
  [/旋转|转动镜子/,'circuit.sweep circuit.switch'],
  [/移列|整列挪/,'circuit.pulse'],
  [/音乐|鼓点|音游|节拍/,'pulse'],
  [/摆件|摆设|整理房/,'collect'],
  [/潜行|躲视线/,'stealth'],
  [/选队|组队冒险/,'quest'],
  [/踩(?:住)?(?:彩盘|盘)|互开(?:桥|门)|轮流开桥/,'relay.sweep'],
  [/交灯|传灯|渡口换手/,'relay.switch'],
  [/划桨|轮流划船|轮流划艇/,'relay.pulse'],
  [/(?:同屏|两人|双人|搭档|换手|轮流)(?:轮流|接力)|接力(?:交灯|传灯|划桨|过桥)/,'relay']
]
// The same button (e.g. hold and release) has different roles across games.
// Resolve an explicit sport before interpreting its input as a general ban.
const sports=[
  [/踢(?:一脚|个|几脚|足|点)?球|球踢|踢进球门|射门|点球|足球(?!场|队|服|鞋|联赛|俱乐部)/,'sport.sweep'],
  [/网球(?!场|拍|鞋)|接发球|回击|接球|回球/,'sport.switch'],
  [/高尔夫(?!球?场)|推杆|球入洞|推球进洞/,'sport.pulse']
]
const only=[[/^(?:卖|卖掉|售卖|售出|卖货|出售)$/,'workshop.switch'],[/^(?:消除|三消|消消乐)$/,'merge'],[/^(?:回合制)$/,'deck tactics'],
  [/^(?:接光路|解谜|机关解谜)$/,'circuit deduce logic merge'],
  [/^(?:塔防|战棋)$/,'tactics'],[/^(?:建造|建城|造城|搭建)$/,'construct settle'],
  [/^(?:卡牌|纸牌|牌|牌组|卡组|打牌|手牌|套牌|卡牌构筑|牌库)$/,'deck'],[/^(?:挂机|放置|放置增量)$/,'idle'],
  [/^(?:经营|模拟经营)$/,'workshop idle'],[/^(?:剧情|文字冒险)$/,'story'],
  [/^(?:球类|打球|球类运动|球场技巧)$/,'sport'],[/^(?:接力|同屏|双人轮流操作|同屏合作)$/,'relay'],
  [/^(?:跳|跳跃|起跳|跳起来|跑跳)$/,'jump quest.sweep']]

// The first item is normally already stripped of its negative marker upstream.
// Resolve each remaining refusal independently so that a narrow exception in
// one clause can never weaken a family refusal in another.
const refusalBreak=/[、，,。；;！!？?]+|以及|或者|或(?!许)|和(?!风|平|谐|缓|好)|与(?!其)|(?:也|又|还|再|更|都|就|但)?(?:不要|不用|不想要?|不需要|不接受|不允许|不能接受|不能|不玩|不做|不使用|不喜欢|不希望|禁止|避免|拒绝|去掉|排除|无需|不采用|不搞|不(?=自动|踢|打牌|出牌|抽|开车|玩|跳跃|射门)|(?<![区分别特识个告性类])别(?!的|处|人|称|名|针|致|样|扭))/gu
const positive=/(?:但(?:是)?|不过|而是|改成|改为|换成|只想|只要|我想|我要|我会|也想|也要|也?必须|还得|(?<!让|叫)我来|由我|保留|保持|沿用|继续用|要我|还要|还是要|想自己|允许|只留下|^要(?!求)|^想|仍要|可以用|也可以|照旧|维持)/
const flat=s=>s.replace(/^(?:先|再|拿|把|将|自己|亲手|亲自|手动|让我|让人|让玩家|让角色(?!自动|自己|自主|自行)|请|玩(?!法)|做成|做|用|我|给我|来|去|这种|那种|任何|一种|所有|一切|搞|有|加上|带有|带|采用|使用|玩法是?)+/u,'')
  .replace(/(?:的|游戏|模式|玩法|机制|当作|当成|当|作为|这一类|这类|那类|这一套|这种|那种|类型|(?<!球)类|版|了|吧|啊)+$/u,'')
const delegated=/^(?:(?:让|由)?(?:系统|电脑|AI|机器|程序)|角色(?:自己|自行|自动|自主)|看?全?自动|替我|代我|帮我)/iu
const venue=/(?:足球场|网球场|高尔夫球?场|卡牌|手牌)(?:地|背景|画面|图案|贴图|美术|模型|装饰|造型|海报|外观|素材|做的|做成的|当作|作为|当成)|^(?:足球场|网球场|高尔夫球?场|驾驶舱)$/
function restrictions(s,suggest){
  if(automaticMovement.test(s))return ['drive','fly']
  if(/^(?:系统)?全?自动(?:经营|生产|采矿|挖矿|产出|挂机)$/.test(s))return ['idle']
  // Each deck branch replaces a spent card from the pile, even if the
  // author also mentions a particular card operation in the same phrase.
  if(draw.test(s))return ['deck']
  if(delegated.test(s)||venue.test(s))return []
  const sport=sports.filter(([re])=>re.test(s))
  if(sport.length)return sport.map(([,id])=>id)
  const specific=traits.filter(([re])=>re.test(s))
  const matches=specific.length?specific:only.filter(([re])=>re.test(s))
  // Optional upstream verb fallback runs only on a refused, unmatched action.
  if(!matches.length&&typeof suggest==='function')return suggest(s).map(x=>x.code)
  const rules=matches.flatMap(([,list])=>list.split(' '))
  return rules.filter(rule=>rule.includes('.')||!rules.some(k=>k.startsWith(rule+'.')))
}
export function excludedMoves(phrase,suggest=null){
  const out=new Set()
  if(typeof phrase!=='string')return out
  const text=phrase.normalize('NFKC').replace(/[《「【][^》」】]*[》」】]/gu,'◊').replace(/\s+/gu,'')
    .replace(/(?:别|不要|不用)(?:拒绝|取消|改动|删除|禁止|去掉|禁用|放弃)|不(?:拒绝|排除)|并非不|不是不|不要不/gu,'保留')
  for(const part of text.split(refusalBreak)){
    if(/(?:保留|保持|可以|不变|照旧|留着|就行)(?:吧|就好)?$/.test(part))continue
    const s=flat(part.split(positive,1)[0])
    if(s)for(const code of restrictions(s,suggest))out.add(code)
  }
  return out
}
export const keyOf=v=>v?.engine+'.'+v?.pattern
export function blocksRule(set,value){
  if(!set?.size||!value)return false
  if(value.engine&&set.has(value.engine))return true
  if(value.engine&&value.pattern)return set.has(keyOf(value))
  // A shelf row, a stored choice and a verb suggestion can carry the same
  // operation under different field names. Never inspect the display text.
  const key=typeof value==='string'?value:value.code??value.key??value.engine
  if(typeof key!=='string')return false
  const match=/^[~@?]?([a-z]+)(?:\.(sweep|switch|pulse))?$/.exec(key)
  if(!match||value.engine&&value.engine!==match[1])return false
  return set.has(match[1])||!!match[2]&&set.has(match[1]+'.'+match[2])
}
export const refusesSolo=sentence=>/(?:单人|自己(?:一个人)?玩|一个人玩|人机|单机|AI陪练|ai陪练|机器人陪)/i.test(sentence)
export function estimateRole(x){
  if(x.slot==null)return ''
  return ['玩法','画面','手感'][x.slot]+' · '+x.text
}
