// Node build and author-side diagnostics only. No names, IDs, menu or grades enter
// the extractor. Matched terms must be contiguous slices of the verified document.
import {listHeading,predicateScope} from '../store-zh/scope.mjs'
import {patterns} from './patterns.mjs'
import {relations,keyOf} from './relations.mjs'

const sentence=/[。！？!?.;；\r\n]/u
const notAllowed=/(?:无法|不能|并非|没有|并不|不会|不必|无须|无需|未(?:开放|实现|提供|加入|启用|支持|上线|实装)|不(?:要|支持|准|可|得|用|能|需|会|让|允许|再|提供|包含|存在)|禁止|取消|不得|从未|别让|你仅能|你只能|非玩家|移除|放弃|拒绝|避免)|\b(?:not|without|never|no|cannot|can['’]t|don['’]t|doesn['’]t|won['’]t|couldn['’]t|isn['’]t|aren['’]t|wasn['’]t|forbid\w*|forbidden|unable|disabled|disallowed|unsupported|unavailable|removed|cancelled|impossible|avoid|refuse)\b/iu
const actor=/(?:NPC|其他玩家|别的玩家|员工会|员工可以|其他人|对手|对方|同事|队友|你的伙伴|角色会|敌人|系统|电脑|主角|主人公|机器人|住户会|居民会|顾客会|客户会|村民会|他们|她们|它们|他会|她会|它会|自动|代替|代劳|帮你|替你|托管|旁观|欣赏|听说|传闻|据说|观看|看到|看见|目击|见证|欣赏|观察|围观|命令|指示|教会|让他|她可以|他可以|让她|让别人)|\b(?:ai|npcs?|someone|others?|teammates?|opponents?|competitors?|bots?|automated|automatically|autonomous|computer|system|enemy|enemies|partners?|companions?|he|she|they|it|others|his|her|their|the owner|the protagonist|villagers?|people|actors?|team members|you watch|help them|let them|teach|observe|witness|watch|see|saw|heard|hear|rumou?r|delegate|spectate)\b/iu
const remark=/(?:预告|视频|过场|小说|字幕|故事中|旁白|录像|演示|广告|成就|海报|影片|故事里|台词|动画中|剧情中|名为|叫做|名字|物品名|技能名|仅供|手册|攻略|合集|外观|假如|假设|希望|愿望|将来|计划|提议|即将|有望|可能|未来|考虑加入|作者|制作组|游戏售价|购买本作|商店页面|下载|捐赠|社区市场|礼包|众筹|愿望单)|\b(?:trailer|cutscene|advert\w*|cinematic|footage|movie|tutorial|video|poster|fantasy of|book|quote|trophy|named|called|achievement|cosmetic|screenshot|lyrics|review|story about|flavor text|future|planned|coming soon|imagine|wish|wishlist|hope|suggest\w*|would|could|if|what if|concept|proposal|purchase (?:the|this) game|store page|subscription|community market|soundtrack|donations?|fundraiser|unreleased|hypothetical|dlc|developer)\b/iu
const afterCancelled=/(?:未(?:实现|实装|开放|支持|上线)|(?:已|被|将被|现已|已经)(?:取消|删除|移除|废弃|下线|撤销)|不(?:支持|能|可用|允许|开放|提供|存在)|没有实装|无法|仅(?:供|限|能|在)|只在|只是|由(?:系统|员工|NPC|电脑|机器人|非玩家)|只有(?:电脑|系统|NPC|员工|机器人|非玩家)|只能由|只属于|仅为|只是(?:电影|动画|剧情)|玩家只|你仅|你只|需要你旁观|自动(?:处理|完成|代办|执行)|被禁止)|\b(?:unsupported|unavailable|removed|cancelled|disabled|no longer|not (?:available|possible|permitted|yet|implemented|supported|playable|included|in the game)|only (?:for|in|by|npcs?|employees?|the computer|the system|ai)|is a (?:movie|cutscene|trailer|demo)|automatically|you (?:can )?only (?:watch|see)|ai[- ]only|by (?:an |the )?(?:npc|computer|system|ai))\b/iu
const bleed=/(?:禁止|以下操作|未实现|未开放|不支持|只能旁观|尚未实装|其他玩家|电脑操作|旁白|仅限系统|自动完成|仅限NPC|系统代劳|[：:]|only watch|automatically|automated|disabled|removed features|not available|unsupported features|only npcs?)\s*$/iu
const explicitNext=/^(?:这些|此项|上述|这只是|这是|这项|这一|该(?:操作|功能|玩法|模式)|但|其实|由系统|此功能|目前|尚未|不能|玩家|你只|仅限|只有|取消|已被|this|that|but|however|removed|not available|only|these|you (?:just|only|can only)|it\b)/iu
const conditional=/(?:是否|真想|试想|倘若|如果|假使|要是|有朝一日|想要加入|曾打算|本来打算|尝试让|期待|拟将)|\b(?:if|unless|whether|maybe|might|will be able to|hopefully|want to see|can you|do you)\b/iu
const scopedWithdraw=[
  ['dispatch.switch',/无法分配(?:工人|人员|岗位)|不能(?:调配|分派|指派|分配)(?:人手|员工|工人|人员)|没有(?:员工|人员|人手)调度|岗位(?:均由系统|自动)分配|\b(?:cannot (?:assign|allocate) (?:workers|staff)|worker assignment is disabled)\b/iu],
  ['dispatch.sweep',/没有(?:任何)?(?:时间限制|时限|时间压力)|订单(?:不会|永不)超时|顾客(?:永远|从)不离开|\b(?:no (?:time limits?|deadlines?|timer|time pressure)|customers never leave|orders never expire)\b/iu],
  ['workshop.pulse',/无需(?:手动)?(?:备货|加工|制作|交货)|(?:成品|订单)(?:全|均)?自动(?:制作|交付|提交|完成)|不能(?:手动)?(?:制作|加工|交货|接单)|\b(?:no (?:crafting|cooking|orders)|orders are (?:fulfilled|filled) automatically|you cannot craft)\b/iu],
  ['workshop.switch',/定价(?:已)?取消|无法(?:自主)?定价|不能(?:售卖|出售|定价)|\b(?:you cannot (?:sell|set prices)|no (?:selling|pricing)|all prices are fixed)\b/iu],
  ['idle.sweep',/不能升级(?:设备|机器|生产线)|设备(?:无法升级|自动升级)|\b(?:no equipment upgrades?|equipment cannot be upgraded)\b/iu],
  ['idle.switch',/不(?:能|允许)扩建|没有租金|无法(?:投资|扩建|购置房产)|\b(?:no rent|cannot expand|expansion disabled)\b/iu]
]

function actorFrame(prefix,raw,type,locale){
  const lead=prefix.trim().replace(/^(?:[•·・\-—:：◆●]|[0-9]+[)、])\s*/u,'')
  if(!lead)return true // sentence-initial directive with no inherited actor
  if(locale==='english'){
    if(/\b(?:your (?:staff|employees|people|workers|helpers|team|family|chefs|followers|guests)|customers?|players? who|manager|they|she|he|workers?|employees?|villagers?) (?:\w+ ){0,3}(?:can|must|will|may|are able to)$/iu.test(lead))return false
    if(/\b(?:you|players?)(?: (?:can|will|must|may|to|have|now|even|also|decide|then|personally|need|just|yourself)){0,5}$/iu.test(lead))return true
    if(/\byou and your (?:fellow )?(?:chefs|team|friends|coworkers|partners|staff) (?:must|can|will|need to)$/iu.test(lead))return true
    if(/^(?:[a-z]{2,18} ){0,3}[a-z]{2,18} [-–—:]$/iu.test(lead)&&/^(?:real estate|property management|management|sales|contracts|kitchen|business|features|gameplay|workshop) [-–—:]/iu.test(lead))return true
    if(type==='staffed'&&/:\s*$/u.test(lead)&&/\b(?:workers|staff|employees|villagers|helpers) you\b/iu.test(raw))return true
    if(type==='sizes'&&/\b(?:take on|accept|fulfill) (?:orders|contracts)\b[^.!?]{0,46}(?:requesting|for|requiring)$/iu.test(lead))return true
    return /^(?:now|first|next|then|finally|just|simply|in your shop|as (?:the|a) (?:player|owner|manager|chef))[, :]?$/iu.test(lead)||
      /^(?:grow|expand|run|manage|invest|improve|plan|hire|build|take|choose|shop|farm)\b[^.!?:]{0,54}(?:,| and| then)$/iu.test(lead)
  }
  if(/(?:你|您|玩家)(?:们|需要|可以|将|能|还|会|可|先|得|应该|要|必须|也|亲自|再|来|自己|直接|选择|立即|然后|通过|自行){0,10}$/u.test(lead))return true
  if(/(?:你|您|玩家)(?:将|可|会|需要|必须|要|可以|们|能)[^，,；：。]{0,23}[，,][^，,；：。]{0,12}[，,]$/u.test(lead))return true
  if(/(?:你|您|玩家)(?:们)?(?:亲自|亲手)(?:操作|制作|完成|控制)$/u.test(lead))return true
  if(/^(?:首先|先|然后|接着|随后|再|最后|请|现在|直接|接下来|赶紧|还可以|记得|亲自|亲手)[、，, ]?$/u.test(lead))return true
  if(type==='sizes'&&/(?:承接|接下|接受|签订)[^，,：]{0,16}(?:订单|合同|合约)[，,]$/u.test(lead))return true
  if(type==='rent'&&/(?:买入|购买|购置)(?:空地|土地|地产)[，,]在(?:空地|地块|土地)上$/u.test(lead))return true
  if(type==='machine'&&/招(?:募)?(?:些|更多|新)?(?:员工|人手|工人)[，,]再$/u.test(lead))return true
  if(type==='reinvest'&&/(?:转动|经营|开门|招揽|接待|吸引|迎接)[^，,]{0,10}[，,](?:游客|客人|顾客|客户)[^，,]{0,8}[，,]$/u.test(lead))return true
  if(type==='reinvest'&&/(?:经营者|店主|经营|店长)[^。]{0,20}[：—-]$/u.test(lead))return true
  if(type==='expand'&&/^(?:精心|亲手)?(?:搭建|建造|设计|经营|建设|开设|打造)[^，,。]{1,12}[，,]$/u.test(lead))return true
  if(type==='order'&&/(?:在|前往)(?:外带|外卖|点单|服务)?(?:柜台|前台|窗口)$/u.test(lead))return true
  return type==='harvest'&&/^(?:只在)?(?:白天|夜间|晚上|周末|每日)?(?:营业|开放)的[\p{Script=Han}]{1,6}(?:店|餐厅|摊|铺)$/u.test(lead)
}

// Precision gates on the relation itself. Keep demonstrable losses visible in the
// offline audit rather than pretending a nearby noun fills an omitted argument.
function sufficient(type,raw){
  if(type==='contract')return 'unspecified-contract' // no explicit link to the manufactured output
  if(type==='harvest'&&/^(?:farm|grow|harvest|gather|collect)\b/iu.test(raw))return 'unbound-list'
  if(type==='reinvest'&&/^用这些(?:收入|钱)/u.test(raw))return 'unbound-money'
  if(type==='machine'&&/(?:办公|能源|能耗|学习|电脑|行政|跑步|战斗|耕地面积)|\b(?:energy|fuel|combat|battle|driving|running|drainage|power|cost|energy saving|search|traffic|travel|fuel economy|space|thermal|research) efficiency\b/iu.test(raw))return 'unrelated-efficiency'
  if(type==='machine'&&!/(?:工坊|工厂|生产|产量|产能|产出|加工|工作站|车床|熔炉|流水线|餐厅|酒馆|采矿)|\b(?:workstations?|factories|production|furnaces?|machinery|farm|processing|kitchen|output|productivity)\b/iu.test(raw))return 'unspecified-work'
  if(type==='machine'&&(!/(?:提升|改善|加快|提高|翻倍|增加|拉满|increase|boost|higher|greater|(?:maximum|more|better|improve|maximize|increased))/iu.test(raw)||
      /^(?:购买|升级|改进)(?:你的)?工具[，, ]+(?:提升|提高)效率/u.test(raw)))return 'unspecified-work'
  
  if(type==='order'&&!/(?:凑齐|备齐|装进|装入|调制|烹制|制作|烹饪|封杯|打包|装盘|prepare|brew|make|cook|bake)/iu.test(raw))return 'no-prep'
  if(type==='budget'&&/猜测|个人资料|预算表|goal setting/iu.test(raw))return 'context'
  if(/(?:标题|愿望|任务说明|影片|广告|动画|过场|自动替|别人|海报|武器|弹药|杀伤|枪械)|\b(?:weapons?|ammunition|ammo|cutscene|watch the movie)\b/iu.test(raw))return 'domain'
  return null
}
function inspect(text,m,type,locale){
  const raw=m[0],at=m.index,end=at+raw.length
  const before=text.slice(Math.max(0,at-400),at).split(sentence).at(-1),start=at-before.length
  const after=text.slice(end,end+125).split(sentence)[0]
  const next=text.slice(end+after.length,end+after.length+90).replace(/^[。！？!?.；; ]+/u,'').split(sentence)[0]
  const prev=text.slice(Math.max(0,start-105),start).replace(/[。！？!?.；; \r\n]+$/u,'').split(sentence).at(-1)
  const header=listHeading(text,start)
  const context=header+' '+(bleed.test(prev)?prev:'')+' '+before
  if(/^(?:仅有|只由|仅由|只有|由)(?:电脑|系统|NPC|员工|非玩家|机器人)/iu.test(next))return 'actor'
  if(notAllowed.test(context)||notAllowed.test(raw)||afterCancelled.test(after)||explicitNext.test(next)&&afterCancelled.test(next))return 'denied'
  if(/[\n\r]/u.test(raw)||/[「」“”《》"]/u.test(before+raw+after)||remark.test(context+raw)||conditional.test(context)||
    /^(?:吗|么|是否|的(?:影片|广告|海报|动画|演示)|是(?:游戏名|标题|技能名))/.test(after))return 'context'
  if(actor.test(context)||/(?:由(?:其他玩家|助手|电脑)|玩家只能|你只能|由系统|by the (?:game|computer|system)|you just watch|you only watch|on your behalf)/iu.test(after))return 'actor'
  const insufficient=sufficient(type,raw)
  if(insufficient)return insufficient
  if(!actorFrame(before,raw,type,locale))return 'operator'
  // The staffing game models explicitly delegated ongoing work. The player's
  // choice is where to send a helper. "Automatic" here qualifies the output only.
  const scoped=type==='staffed'?raw.replace(/自动运转|自动运行|自动化|automate/giu,t=>' '.repeat(t.length)):raw
  if(predicateScope(before+scoped+after,before.length,raw.length,header).blocked)return 'scope'
  return null
}
export function scan(text,locale){
  const hits=[],skipped=[],denied=new Set()
  if(typeof text!=='string'||!['schinese','english'].includes(locale))return {matches:[],skipped,denied}
  for(const [key,re] of scopedWithdraw)if(re.test(text))denied.add(key)
  for(const [type,re] of patterns[locale]){
    for(const m of text.matchAll(new RegExp(re.source,re.flags+'g'))){
      const reason=inspect(text,m,type,locale)
      const point={type,at:m.index,size:m[0].length}
      if(reason){
        skipped.push({...point,reason})
        if(reason==='denied')denied.add(keyOf(type))
        continue
      }
      const words=m.slice(1).filter(Boolean)
      hits.push({...point,words})
    }
  }
  return {matches:hits.filter(h=>!denied.has(keyOf(h.type))),skipped,denied}
}
export const extract=(text,locale)=>scan(text,locale).matches
export function decide(docs){
  const sources=docs.map(({text,locale,digest})=>({locale,digest,...scan(text,locale)}))
  const veto=new Set(sources.flatMap(d=>[...d.denied]))
  const raw=[],selected=[],seen=new Set()
  for(const type of Object.keys(relations)){
    for(const locale of ['schinese','english']){
      for(const d of sources.filter(x=>x.locale===locale)){
        for(const hit of d.matches.filter(h=>h.type===type)){
          const claim={...hit,locale,digest:d.digest}
          raw.push(claim)
          const engine=keyOf(type).split('.')[0]
          if(seen.has(engine)||veto.has(keyOf(type)))continue
          selected.push(claim)
          seen.add(engine)
        }
      }
    }
  }
  return {raw,selected,skipped:sources.flatMap(d=>d.skipped.map(h=>({...h,locale:d.locale})))}
}
