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
const bleed=/(?:你只能|敌人会|你看着|禁止|以下操作|未实现|未开放|不支持|只能旁观|尚未实装|其他玩家|电脑操作|旁白|仅限系统|自动完成|仅限NPC|系统代劳|[：:]|only watch|automatically|automated|disabled|removed features|not available|unsupported features|only npcs?)\s*$/iu
const explicitNext=/^(?:这些|此项|上述|这只是|这是|这项|这一|该(?:操作|功能|玩法|模式)|但|其实|由系统|此功能|目前|尚未|不能|玩家|你只|仅限|只有|取消|已被|this|that|but|however|removed|not available|only|these|you (?:just|only|can only)|it\b)/iu
const conditional=/(?:是否|真想|试想|倘若|如果|假使|要是|有朝一日|想要加入|曾打算|本来打算|尝试让|期待|拟将)|\b(?:if|unless|whether|maybe|might|will be able to|hopefully|want to see|can you|do you)\b/iu
// Only explicit removal/contradiction suppresses the same mechanical claim in
// the other language. "Not being seen" and "unable to run when exhausted"
// are intended outcomes. They are checked inside their own frames.
const scopedWithdraw=[
  ['expedition.sweep',/(?:取消|不再|不用|无需|没有|不会)(?:消耗|管理)?氧气|(?:氧气|缺氧).{0,9}(?:不会|不再)(?:损失|丢失|影响)|(?:no|unlimited) oxygen (?:cost|limit|loss)|(?:running out of oxygen|oxygen loss).{0,18}(?:does not|never|will not|won't)/iu],
  ['traverse.pulse',/(?:没有|解放|取消|解除|关闭)(?:奔跑|冲刺|移动)?(?:体力|耐力|消耗|分岔|路线选择|资源消耗)(?:限制|系统|效果)?|(?:前进|奔跑|冲刺|旅行)(?:不再|不会|无须|无需|不)消耗|(?:没有|取消|无法|不能)(?:选择路线|选路|选择路径)|(?:sprints?|sprinting|travel|running) (?:does not|never|doesn't|no longer) (?:cost|drain|consume)|\b(?:no|without) (?:choice of route|route choice|stamina cost)\b/iu],
  ['duel.pulse',/(?:无法|不能|不可|不支持|没有|取消|无需|禁止|移除)(?:主动|玩家|手动|进行|使用|操作)*(?:翻滚|闪避|走位|闪躲|择时)|(?:自动|托管)(?:闪避|走位|出手)|\b(?:cannot|can't|no|unable to|removed|disabled) (?:manually |actively )?(?:dodge|dodging|evade|reposition)\b/iu],
  ['tactics.switch',/(?:无法|不支持|没有|取消|无需|禁止|移除)(?:主动|手动)?(?:走位|预判|移动棋子)|\b(?:no|without|cannot) (?:positioning|prediction|reposition)\b/iu],
  ['pulse.switch',/(?:不支持|无需|无法|没有|取消|禁止)(?:手动|玩家|多轨|分轨)*(?:演奏|按键|击拍|下落音符)|(?:只有|仅有|只能)自动演奏|\b(?:no manual input|autoplay only|cannot play notes)\b/iu],
  ['stealth.sweep',/(?:不支持|没有|无法|不可|取消|禁止|不能)(?:进行|主动|手动)?(?:潜行|隐蔽|隐身|隐藏自己|躲藏|躲避视线)|\b(?:no|cannot|can't|unable to|without) (?:stealth|hiding|sneaking|sneak|hide)\b/iu]
]
const deniedSubject=/(?:敌军|队员会|怪物会|守卫会|代替你|替玩家|仆从|同伴|助手|向导会|观众|居民|主持人|旁观者|按键精灵|交由|仅限|交给|非玩家|你看着|由他|他人|旁观|旁白|看着|听到)|\b(?:spectators?|spectating|your friends?|narrator|allies|allied|guard|monster|villain|instructor|onlookers?|characters? can|character will|shows?|demonstrates?|you see|your team|computer[- ]controlled)\b/iu
const hypothetical=/(?:设想|介绍视频|更新计划|想象|将推出|下个版本|原定|未实装|尚未|尚不|只要观赏|自行完成|自动处理|设计稿|仅供|试玩录像|示例|已删除|仅限)|\b(?:unimplemented|version preview|concept|one day|promised|trailer|screenshot|planned|trivia|dialogue|sound effect|illustration|film|cancelled|beta only|non[- ]player|if only|fictional)\b/iu
const revoked=/(?:尚不可用|未实现|未实装|尚未|已取消|已禁用|未开放|早已关闭|功能已删除|仅限|仅为|只能看|无法操作|不可操作|由别人|由他人|由电脑|自动完成|代替你)|\b(?:not in this version|never implemented|now disabled|no longer exists|removed|not playable|npcs? only|only a trailer|scrapped|not yet available|is just an example)\b/iu
function actorFrame(before,raw,after,previous,m,type,locale){
  const lead=before.trim()
  const tail=lead.split(/[，,、:：；;]/u).at(-1).trim()
  const imperative=!lead||/^[-•*◆■]+$/u.test(lead)||/(?:你|您|玩家)(?:将|都|需要|须|应当|可|能|要|可以|来|必须|亲自|应该|会|能够)*$/u.test(lead)
  if(type==='cargo'&&locale==='schinese')return imperative||/^(?:你|玩家|您)的$/u.test(lead)
  if(type==='sprint'){
    // When an action has a named owner, require a control statement for
    // that exact actor, not an identically themed animal in the scenery.
    const owner=m[3]
    if(owner&&!/^(你|玩家|角色|人物)$/u.test(owner)){
      const controls=[...previous.matchAll(/(?:操控|控制|操纵|操作)([\u4e00-\u9fff]{1,4}?)(?:移动|奔跑|冲刺|前进)/gu)]
      if(!controls.some(x=>x[1]===owner)||actor.test(previous)||notAllowed.test(previous)||remark.test(previous)||hypothetical.test(previous)||conditional.test(previous)||deniedSubject.test(previous))return false
    }
    return imperative||/^(?:耐力|体力|能量)(?:机制|规则|消耗|限制)$/u.test(lead)
  }
  if(type==='fork'&&locale==='english')return /\b(?:choose|pick) between/i.test(raw)||
    (/\b(?:floor|level|journey|player|map|stage|route|path|run|trail|expedition|turn)\b/i.test(lead)&&
    /(?:while|but) the safe(?:r)? (?:route|path) (?:offers|provides|has|holds)/i.test(after))
  if(type==='supplies')return /(?:你的|你需要|玩家|你要|你会|使你|你将)/u.test(previous+before+after)||imperative
  if(type==='forecast')return imperative||(!tail&&/(?:战斗|回合|战术|移动)模拟|(?:战棋|战术|回合制)/u.test(lead))
  if(type==='lanes')return imperative||/(?:音乐|节奏|节拍|音游|音符|演奏)(?:游戏)?(?:模式|系统|玩法)?$/u.test(lead)
  if(type==='step')return imperative||/^(?:低调|小心|安静|悄悄|谨慎|保持|请|随时|注意)+$/u.test(lead)
  if(type==='conceal'&&locale==='english')return imperative||/\b(?:you can|you must|you will|you may|players can|players must|or|and)\s*$/iu.test(lead)
  if(type==='conceal')return imperative||/(?:化身|你|玩家|亲自|利用|借助).{0,35}[，,]$/u.test(lead)
  if(type==='hide'&&locale==='english')return imperative||/^(?:you can|you must|try to|players can|players must|unlock .{0,64} to (?:reach|open|enter) .{0,44})$/iu.test(lead)
  if(type==='evade'&&locale==='english')return imperative||/\b(?:you can|you must|you need to|actions?:|controls?:|players can|players must)\s*$/iu.test(lead)
  if(type==='evade'||type==='timing')return imperative||/(?:并|同时|随后|立即|然后|再|你可以|灵活|实时|根据战况|借此|此时|[，,])$/u.test(lead)
  if(type==='returnair')return imperative||/^(?:每天|每次|出发后|出发前|作业时|每轮|每回合|白天)$/u.test(lead)
  if(type==='supplyrisk')return imperative||/(?:你|您|玩家).{0,35}[，,]$/u.test(lead)
  return imperative||/^(?:每次|每轮|每回合).{0,12}[，,]$/u.test(lead)||/(?:you|players)\s+(?:must|can|may|will)\s*$/iu.test(lead)
}
function inspect(text,m,type,locale){
  const raw=m[0],at=m.index,end=at+raw.length
  const before=text.slice(Math.max(0,at-400),at).split(sentence).at(-1),start=at-before.length
  const after=text.slice(end,end+160).split(sentence)[0]
  const rest=text.slice(end+after.length,end+after.length+126)
  const next=rest.replace(/^[。！？!?.；; ]+/u,'').split(sentence)[0]
  const previous=text.slice(Math.max(0,start-320),start).split('\n').at(-1)
  const prev=text.slice(Math.max(0,start-120),start).replace(/[。！？!?.；; \r\n]+$/u,'').split(sentence).at(-1)
  const lineStart=text.lastIndexOf('\n',Math.max(0,at-1))+1
  const header=listHeading(text,lineStart)
  if(/(?:禁止|未支持|不支持|未开放|不在本作|移除|只可观看|由系统|仅限NPC|自动完成)|\b(?:unavailable|removed|only npcs?|forbidden|disabled|unsupported|not available|player cannot|only watch|in a trailer)\b/iu.test(header))return 'denied'
  const context=header+' '+(bleed.test(prev)?prev:'')+' '+before
  if(notAllowed.test(context)||/未能|不得|不能|取消|没有|尚未|未开放|不需|自动|只可|无法操作|暂不/u.test(raw)||
    afterCancelled.test(after)||revoked.test(after)||explicitNext.test(next)&&(afterCancelled.test(next)||revoked.test(next)))return 'denied'
  if(/[\n\r]/u.test(raw)||/["「」“”《》]/u.test(before+raw+after)||remark.test(context)||conditional.test(context)||
     hypothetical.test(context+raw)||/^[？?]/u.test(rest)||/^(?:吗|么|是否|的(?:影片|广告|海报|动画|演示)|是(?:游戏名|标题|技能名))/u.test(after))return 'context'
  // Object slots cannot license delegated actions, future proposals or
  // missing options even if a short modifier sits inside a frame.
  if(/不会|禁止|不能|无须|无需|并非|尚未|无法(?:隐藏|隐蔽|躲避|达到|完成|做到|操作)|没有|不再|不支持|不可能|不可|已取消|未实现|系统|演员|代劳|旁观|视频|海报|NPC|电脑|队友|助手|别人|敌人会|怪物会|他们|她们|它们/iu.test(raw))return 'denied'
  if(/(?:不能|无法|请勿|不许|未|禁止|别|没|不|尚未|无须|不要|无需|必须由).{0,3}$/u.test(before)||
     /(?:没有这一|不在游戏|不能这么做|不能这样做|并未实现|并未开放|已被移除|尚不支持|只限于|只可观看|不是玩家操作|均由电脑|由系统完成)|\b(?:no such (?:action|mechanic)|not supported|not implemented|no player input|out of scope|not an option)\b/iu.test(next))return 'denied'
  const agent=context.replace(/(?:战斗|走位|移动|场景|地形|制高点|回合|操作|操控|游戏|潜行)系统/gu,'')
  if(actor.test(agent)||deniedSubject.test(agent)||/(?:由(?:其他玩家|助手|电脑)|玩家只能|你只能|由系统|by the (?:game|computer|system)|you just watch|you only watch|on your behalf)/iu.test(after))return 'actor'
  if(type==='lanes'&&(m[1]===m[2]||/不|没|无法|只能|由电脑|NPC|自动/u.test(raw)))return 'tracks'
  if(!actorFrame(before,raw,after,previous,m,type,locale))return 'operator'
  if(predicateScope(before+raw+after,before.length,raw.length,header).blocked)return 'scope'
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
