import {predicateScope,listHeading} from '../store-zh/scope.mjs'
import {english,schinese} from './predicates.mjs'
import {relations} from './relations.mjs'

// Only scan one original sentence. Order among distinct variants is semantic,
// never a vote count. Avoid borrowing a result from another field or language.
const engines=Object.fromEntries(Object.entries(relations).map(([k,[v]])=>[k,v.split('.')[0]]))
const order=Object.keys(relations)
const enDenial=/\b(?:no|never|not|without|neither|nor|cannot|can['’]t|do(?:es)?n['’]t|won['’]t|isn['’]t|aren['’]t|avoid having to|unavailable|disabled|removed|forbidden|disallowed|unable|prohibited|lacks?|prevent(?:s|ing)?|instead of|rather than|no longer|needs? no|only watch|can only|does it for you|require no|no need to)\b/iu
const zhDenial=/(?:没(?:有|法)|不(?:再|是|必|能|需要|可|得|允许|含|支持|会|具备|提供|用|涉及|适用|负责|开放|包含|存在)|并非|而非|未(?:曾|能|开放|推出|实装|发布|提供|上线|加入|完成|支持)|请勿|取消|删除|移除|下线|无(?:法|需|权|须)|尚未|禁止|不会让|阻止|别想|拒绝|勿|严禁|不让|切勿|不许|只能(?:观|看|等|记|听|读|旁))/u
const enPromo=/\b(?:demos?|trailers?|previews?|screenshots?|watch(?:es|ing)?|spectat\w*|observing|footage|videos?|animations?|cutscenes?|teaser|wishlist|example|titles?|soundtracks?|cinematics?|background art|descriptions?|marketing|instructions?|wallpapers?|reviews?|hint text|card names?|skill names?|called|named|abilities? named|cosmetic|decorative|patch notes?|coming soon|in development|in a future|future update|plans? to|hoped? to|hoping to|we could|imagine|what if|suppose|wish|might|if only|could one day|suggested|planned|proposal|should we|would you|would like|we want to|someday|discussion|earlier version|previous versions?)\b/iu
const zhPromo=/(?:书名|技能名|招式名|标题|片名|原画|设定集|皮肤|录像|视频|宣传|展示|仅在演示|演示中|画面中|招式叫|名为|称为|插画|演出|预告片|截图|背景故事|壁纸|说明书|修复|预览版|新手教程|只负责|围观|旁观|观战|观看|欣赏|看着|扮演观众|愿望单|早期版本|将来|未来版本|下个版本|以后可能|建议|有望|曾打算|计划(?:加入|推出|中|支持)|未来或许|希望(?:能|可以|加入|玩家)|是否(?:应该|希望|想要|可以)|规划中|提案|假如|如果未来|可能会|尚在开发|待实现|如果能|考虑加入)/u
// A speaker or a list of capabilities can be separated from its action by
// adverbs, a subordinate clause, or an earlier task. A new player clause resets it.
const foreignEnglish=/(?:^|[,;:—]\s*|\b(?:let|tell|command|order|have|allow|your|the|an|a|trained|friendly|hostile|all|some|other)\s+)(?:(?:enemy|allied|other|friendly|trained|hostile|autonomous|ai|non-player|computer)\s+){0,2}(?:foes?|boss(?:es)?|npcs?|allies|pets?|squadmates?|enemies|other players|opponents?|helpers?|teammates?|companions?|monsters?|assistants?|guards?|villagers?|robots?|bots?|the system|system|computer|ai|machines?|automata|mechanisms?|characters?|he|she|they)\b[^;]{0,84}$/iu
const foreignChinese=/(?:^|[，,：:、]|由|派遣|交给|命令|让|等待|安排|指挥|请求|拜托|请|委托|跟随|雇佣|你的|对方的)(?:智能|机械|自动|敌方|友方|训练过的)?(?:助手|宠物|佣兵|雇员|工人|居民|路人|对方|对手|怪物|敌人|队友|伙伴|同伴|电脑|机器人|AI|NPC|系统|其他玩家)(?:会|将|能|可|要|先|在|来|需|必须|帮忙|帮你|完成|负责|操作|代为|独自|尝试|自行|也|[，：:])[^。；]{0,28}$/iu
const enAgent=/\b(?:enemies|opponents|enemy|opponent|other players?|the boss|the creature|monsters?|their allies|your allies|companions?|villagers?|the computer|the system|ai|npcs?|bots?|pets?|robots?|teammates?|the hero|the heroine|the protagonist|he|she|they|it|characters?)\b(?:[ ,:–—-]+(?:will|can|and|now|also|must|are|is|able|to|has|have|then|only|all|each|always|try|tries|quickly|even|too|already|sometimes|usually|help|who|that|get|may|want|learn|in order|choose|just|first|instead|carefully|make|use|plan|often|ready|be|responsible for|do|automatically|themselves|simultaneously|secretly|decide|start|begin|aim|protect|know how)){0,10}[ ,:–—-]*$/iu
const zhAgent=/(?:其他玩家|对手|敌人|对面|敌方|同伴|队友|队员|助手|随从|搭档|角色|伙伴|系统|电脑|程序|怪物|机器人|居民|村民|员工|顾客|对方|主角|他们|她们|它们|她|他|它|玩家以外|NPC|AI)(?:们|会|将|自发|会去|自己|自行|自动|自主|主动|也|可|以|能|需|必须|要|则|先|负责|优先|偷偷|决定|使用|进行|选择|快速|来|替你|代你|尝试|为你|擅长|懂得|按照|随后|然后|同时|突然|更容易|经常|试图|各自|独立|[:：，、, ]){0,11}$/iu
const auto=/\b(?:auto(?:matically|matic)?|on your behalf|for you|by itself|on their own|by themselves|on its own|the game does|delegated|leave it to|computer[- ]controlled|ai[- ]controlled|scripted|handled by|have them|let them|make them|let others|made to watch|passively|spectator)\b|(?:自动|自行完成|系统代劳|系统负责|强制演出|无须干预|由(?:同伴|其他玩家|对手|电脑|系统|队友|机器人|敌人|AI|NPC)|替你|帮你|代替你|分派给|交给|委托|代你|与玩家无关|无法控制|由别人|纯背景|只属于剧情|只用来展示)/iu
const deniedTail=/^\s*[,，、:：—-]?\s*(?:(?:but|although|yet|however|which|is|are|was|were|has been|have been|can|this|feature|action|option|move|will|you|players?|has|be|now|currently|still|only|here|can|isn['’]t|can['’]t|in game)\s+){0,8}(?:unavailable|not\b|disabled|isn['’]t\b|cannot|can['’]t|disallowed|forbidden|prohibited|removed|impossible|cancelled|not yet|no longer|planned|in the trailer|in a cutscene|automatic|watch\b|spectate|by (?:the |an )?(?:ai|npc|computer|system|enemy)|outside (?:the )?game)|^.{0,11}(?:被取消|取消|移除|删除|尚未|未开放|不开放|未实装|并非|未实现|已下线|未上线|不支持|仅供|仅限|仅在|仅能观看|纯属|只是|只存在于|只会出现在|无权|不属于|不能|不可操作|不再|无法|只可观看|只能观看|只有展示|只能旁观|只在预告)/iu
function guard(sentence,m,heading,locale,type,prior){
  const raw=m[0],lead=sentence.slice(Math.max(0,m.index-150),m.index)
  const tail=sentence.slice(m.index+raw.length,m.index+raw.length+88)
  const before=lead.split(/(?:[;；]|[—–-]+\s*(?=(?:你|玩家|您)(?:要|应|能|会|得|可以))|然而|但是|不过|而是|却可以|\bbut (?:now )?(?=you |players? )|\bhowever,? )/iu).at(-1)
  const frame=heading+' '+before
  const en=locale==='english'
  // A counter in a strategy board or a report of automatic resolution has
  // no demonstrated timing window. Explicit real-time commands remain distinct.
  if(engines[type]==='duel'){
    const context=prior+frame+raw+tail
    if(/(?:turn[- ]based|turns? to plan|tactical map|war plan|battle plan|strategic planning|grid[- ]based|chess|回合制|回合战斗|每回合|轮流行动|自动结算|布阵|大地图|棋盘|策略战棋)/iu.test(context)&&
       !/(?:real[- ]time|in real time|timed dodges|timing window|实时|即时闪避|看准时机|即时反应)/iu.test(frame+raw+tail))return 'context'
    if(/(?:回击技|技能列表|招式列表|skill list|list of abilities|skill tree|ability list|passive skill)/iu.test(frame+tail))return 'context'
  }
  const excluded=en?enDenial:zhDenial
  if(excluded.test(frame+raw)||deniedTail.test(tail))return 'veto'
  if(/[《“「『"][^》”」』"]{0,120}$/u.test(lead)||/[《》「」“”『』"]/.test(raw))return 'context'
  if((en?enPromo:zhPromo).test(frame+(en?raw.replace(/^watch\b/iu,''):raw))||auto.test(frame+raw+tail.slice(0,38)))return 'context'
  if(en){
    if(/^(?: and (?:counters?|counterattacks?|blocks?))?[, ]+(?:is (?:a skill|a move name|only a preview|a passive)|while you (?:watch|observe)|only (?:in|on) (?:the|a) (?:trailer|poster|video|screen)|is (?:the |a )?(?:title|slogan|tutorial|example))\b/iu.test(tail))return 'context'
    const subject=frame.trim().split(/\b(?:you|players?)\s+(?:must|can|need|should|will|have to|get to|may|decide|choose)\b/iu).at(-1).trim()
    if(foreignEnglish.test(subject)&&!/(?:[,:—])\s*(?:then |now )?(?:you|players?)\b/iu.test(subject))return 'actor'
    if(type==='warning'&&/telegraphs$/iu.test(raw)&&!/\b(?:danger|hazards?|dangers?|attacks?|enemies|boss(?:es)?|damage|strikes?|foes?|opponents?|combat|arena|warnings?|patterns?|monsters?|allies|dungeon|incoming|early|impending|signals?)\b/iu.test(before+' '+tail))return 'context'
    if(enAgent.test(before.trim())||enAgent.test(heading.trim()))return 'actor'
    if(/\b(?:npcs?|ai|bots?|enemies|the enemy|opponents|monsters?|companions?|other players|they|he|she|the system|the computer)\b[^,:]{0,60}[,:]/iu.test(before)&&!/[,:]\s*(?:and |then )?(?:you|players?)\b/iu.test(before))return 'actor'
    if(/\b(?:force|let|make|ask|command|tell|teach|allow|help|see|train|order|watch|instruct|wait for)\s+(?!you\b|players?\b)[^,;:]{1,35}$/iu.test(before))return 'actor'
    if(/^(?:\s+|, )?(?:in (?:this |a |the )?(?:trailer|video|movie)|skills?|abilities|techniques?|training videos?|tutorial|simulat(?:ion|ed)|is a skill|is only|on your behalf|automatically|for you|by (?:the |other )?(?:enemies|enemy|npc|computer|bots?|system|ai)|only in|but you can only|while you (?:watch|observe)|in the background)\b/iu.test(tail))return 'context'
  }else{
    const subject=frame.trim().split(/(?:[，,：:、]|[—-]+)\s*(?:而|但|随后|现在|然后)?(?:你|您|玩家)(?:则|必须|可以|要|需要|应|得|仍)?/u).at(-1)
    if(foreignChinese.test(subject))return 'actor'
    if(type==='evadeReply'&&/^(?:闪避|躲避|闪躲|回避)并(?:反击|回击|还击)$/u.test(raw)&&
       !/(?:你|您|玩家)(?:应|需|要|必须|可以|能|得|将|应该|需要){0,2}$/u.test(before))return 'context'
    if(/(?:技能效果|技能介绍|技能[:：]|天赋[:：]|技能说明|能力名|叫做|名字是|下周|下月|下次更新|希望有|也许能|建议能|如果支持|即将推出)/u.test(frame))return 'context'
    if(/(?:^|[：:、，,])\s*(?:敌人|队友|NPC|敌方|电脑|其他玩家|系统|机器人|怪物|随从|同伴|伙伴)(?:会|能|在|先|只|使用|需|将|已|必须|自行|优先|负责|正|也|可以|主动)[^，、:：]{0,25}$/iu.test(before))return 'actor'
    if(zhAgent.test(before.trim().replace(/(?:战斗|操作|交互|游戏)系统[:：]$/u,''))||zhAgent.test(heading.trim()))return 'actor'
    if(/(?:敌人|对手|敌方|其他玩家|电脑|NPC|AI|(?<!战斗|操作|交互|游戏)系统|伙伴|机器人|队友|怪物|它们|他们|她们)[^，,:：、]{0,12}[，,:：、]/iu.test(before)&&!/[，,:：、]\s*(?:你|您|玩家)/u.test(before))return 'actor'
    if(/(?:希望|代为|避免|并不|禁止|不|未|别|不能让|听说|建议|不必|模拟|看|仅有|非)\s*$/u.test(before))return 'context'
    if(/^(?:技能|名称|外观|皮肤|形象|录像|壁纸|招式名|视频|只是|的动画|的特效|的名字|的演示|由系统)/u.test(tail))return 'context'
  }
  const scope=predicateScope(before+raw+tail,before.length,raw.length,heading)
  return scope.blocked||scope.conditional?'context':null
}

const articles=/^(?:the|their|your|each|every|through|between|via|across|among|enemy)$/i
export function scan(text,locale){
  const found=new Map(),veto=new Set()
  if(typeof text!=='string'||!['english','schinese'].includes(locale))return {matches:[],veto}
  const list=locale==='english'?english:schinese
  for(const segment of text.matchAll(/[^。！？!?.；\r\n]+/gu)){
    const sentence=segment[0]
    let heading
    for(const [type,pattern] of list){
      for(const m of sentence.matchAll(pattern)){
        heading??=listHeading(text,segment.index)
        if(m[0].includes(';')&&type!=='routeCost')continue
        const scope=guard(sentence,m,heading,locale,type,text.slice(Math.max(0,segment.index-95),segment.index))
        if(scope==='veto')veto.add(type)
        if(scope||found.has(type))continue
        const words=[...new Set(m.slice(1).filter(x=>x&&!articles.test(x)))]
        if(words.length<2)continue
        found.set(type,{type,at:segment.index+m.index,size:m[0].length,words})
      }
    }
  }
  return {matches:order.filter(type=>found.has(type)&&!veto.has(type)).map(type=>found.get(type)),veto}
}
export function extract(text,locale){return scan(text,locale).matches}

export function decide(docs){
  const both=[...docs].sort((a,b)=>Number(a.locale==='english')-Number(b.locale==='english')).map(({locale,digest,text})=>({locale,digest,...scan(text,locale)}))
  const raw=[],selected=[],seen=new Set(),denied=new Set(both.flatMap(d=>[...d.veto].map(t=>engines[t])))
  for(const type of order){
    for(const source of both){
      const hit=source.matches.find(x=>x.type===type)
      if(!hit)continue
      const row={...hit,locale:source.locale,digest:source.digest}
      raw.push(row)
      if(denied.has(engines[type])||seen.has(engines[type]))continue
      selected.push(row)
      seen.add(engines[type])
    }
  }
  return {raw,selected}
}
