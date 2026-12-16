import {listHeading,predicateScope} from '../store-zh/scope.mjs'
import {relations} from './relations.mjs'
import {patterns} from './patterns.mjs'

const stop=/[。！？!?.;；\r\n]/u
const deny=/(?:不能|无法|未(?:开放|实现|加入|实装)|不(?:支持|能|会|允许|必|可以|可|需要|再|得|提供|包含|存在|用|具备|准|要|应)|没(?:有|法)|从未|禁止|无需|取消|删除|移除|未曾|别再|并非|作废|仅限演示|非实机)|\b(?:cannot|can['’]t|couldn['’]t|unable|won['’]t|don['’]t|doesn['’]t|not|never|no longer|no way|no need|removed|disabled|unavailable|unsupported|forbidden|disallowed|excluded|impossible|without|isn['’]t|aren['’]t|is prohibited)\b/iu
const cancelled=/^(?:[ ，,：:—“”"’'])*(?:(?:这项|此项|这个|该|这一|其|但|然而|不过|已经|目前|也|仍|尚|还|实际|操作|内容|模式|玩法|功能|被|已|现|游戏中|在|的|它|是|将|并|[ ，,]){0,10}(?:仅在|被移除|取消|没有|不存在|暂不|不支持|不允许|无法|仅供|不提供|非实机|未实装|未实现|已下线|未开放|未加入|不可|由系统|已删除|只是演示)|(?:(?:but|however|this|that|mechanic|feature|currently|still|now|is|was|will|in game|would|be|has|been|isn['’]t|are|were|only|is now|is being|can)[, ]+){0,9}(?:not (?:available|implemented|supported|playable|in the game|possible)|unavailable|removed|cancelled|disabled|disallowed|forbidden|unsupported|no longer|a trailer|automatic|in a trailer|for NPCs|a cutscene|impossible|was scrapped)\b)/iu
const foreign=/(?:\b(?:NPCs?|AI)\b|NPC|敌方单位|非玩家|其他玩家|别的玩家|其余玩家|其他人|队友|同伴|伙伴|对手|对方|主人公|主人翁|主角|敌人|敌方|随从|宠物|怪物|守卫|机器[人猫]|助理|助手|系统|居民|工人|动物|司机|自动|由电脑|他可以|她可以|它可以|他会|她会|它会|编排|旁人|电脑会|他们|她们|它们|角色会|角色能|角色可以|替你|帮你|代你|旁观|观察者|让他|让她|让它)|\b(?:others?|opponents?|enemies|enemy|boss(?:es)?|guards?|companions?|pets?|teammates?|allies|your team|the hero|the heroine|the protagonist|monsters?|characters?|bots?|computer|system|robots?|drivers?|cars?|villagers?|workers?|creatures?|npcs?|automatically|automatic|itself|themselves|only watch|can watch|observe|he|she|they|it|spectator|passively)\b/iu
const context=/(?:演示|旁白|资料片预告|示例图|壁纸|海报|剧情中|序章动画|仅剧情|攻略|电影|过场|视频|观看|围观|录制|录像|宣传|技能名|技能叫|道具名|字幕|介绍片|成就名|预告|想象|假设|假如|提议|建议|企划|计划|希望|构想|将在|拟加入|未来|即将推出|愿望|概念|书名|《|「|“|动画里)|\b(?:watch|observing|video|trailer|cutscene|screenshot|wallpaper|poster|footage|logo|concept|novel|fiction|tutorial video|movie|cinematic|dialogue|flavour text|named|called|achievement|showcase|description of|future|upcoming|planned|plan to|would like|could one day|coming soon|want to (?:see|add|include)|hope to|propos\w+|if you could|imagine|wish|pretend|example|what if|would you|requested|suggest\w*)\b/iu
const later=/(?:纯动画|仅供观赏|自动(?:进行|完成|执行)|玩家只|你只能|你只需(?:观看|旁观)|由(?:电脑|系统|NPC|AI)|是(?:技能名|技能|剧情|过场)|属于剧情|作为标题|只是(?:名字|标题|名称|宣传|比喻|设想)|玩家无法|无法操控)|\b(?:automatically|on your behalf|by (?:the )?(?:computer|system|npc|ai)|for you|in a cutscene|in the trailer|players? (?:can )?only watch|you (?:can )?only watch|you (?:just )?observe|purely cosmetic|is (?:the |a )?(?:name|title|slogan|achievement))\b/iu
const revokeNext=/^(?:(?:但|然而|不过|目前|实际上|实际|上述|这个|该|此|这些|此项|这一|这种|操作|玩法|机制|功能|能力|内容|只是|仅|由|已|现|尚|暂|玩家|你|[， ]){1,10}(?:已移除|被删除|已取消|仅供展示|不可用|不存在|未(?:开放|实现|支持|实装)|无法操作|只能旁观|不(?:可用|支持|提供)|自动执行|系统自动)|(?:however,? |but )?(?:this|that|these|those|you|players?) (?:\w+ ){0,4}(?:only watch|unavailable|removed|not (?:supported|implemented|available)|disabled|automatic|cancelled|impossible|only for npcs))/iu
const passiveIntro=/(?:以下操作|只能旁观|功能列表|不支持|无法操作|并不包含|已经移除|仅供观看|仅作演示|[：:]|only (?:watch|observe)|not (?:available|possible|included|supported)|unsupported features|disabled features|removed features|cutscene only)\s*$/iu
// Possession ("your scout") and perception ("you see ...") do not establish control.
const spectator=/(?:看见|看到|目睹|见证|看别人|听说|据说|传闻|听见|听到|教会|教导|指导|指示|下令|指派|命令|叫人|委派|安排|使得|劝说|派遣|召唤|培养|允许他人|让(?:你的|一只|一位|一名|一个|别人)|有(?:人|个)|跟随|影片|故事中|旁观者)|\b(?:watching|witness|notice|see|saw|hear|heard|read about|dream|let|tell|make|help|order|instruct|command|train|hire|teach(?:es)?|send|allow|force|cause|others?|someone|followers?|henchmen|assistants?|people|who|whose|rumou?r|reported|wish)\b/iu
const retract=/(?:只在|仅在|仅有|只用作)(?:动画|演示|影片|过场|预告|录像|说明|壁纸|故事|剧情)|^(?:这|那|那都|这些|这段|以上|这项功能|该机制|该内容)?(?:只是|仅是|属于|仅限于|只是一段)(?:一段)?(?:动画|演示|剧情|过场|设想)|^(?:still |currently |now )?(?:not (?:yet )?(?:available|included|supported|playable|implemented)|cutscene only|only in (?:the )?(?:trailer|demo)|no longer possible)\b/iu
const gameDomain=/(?:成长路线|感情线|攻略路线|发展路线|线路规划软件|电脑模拟|人生路线|人生道路|贸易路线|剧情分支|职业路线|商贸|物流|转职|自动导航)|\b(?:skill tree|class progression|romance|career|trade route|marketing|logistics|cross[- ]platform|transferring|switch devices|camera angle|cut content|search engine)\b/iu

function inspect(text,m,locale,type){
  const at=m.index,raw=m[0],end=at+raw.length
  // Bound both neighbours. No matching across fields, list boundaries or headings.
  const frame=text.slice(Math.max(0,at-520),at)
  const start=at-frame.split(stop).at(-1).length
  const before=text.slice(start,at),tail=text.slice(end,end+175).split(stop)[0]
  const next=text.slice(end+tail.length,end+tail.length+104).replace(/^[。！!?.；; ]+/u,'')
  const heading=listHeading(text,start)
  const prev=text.slice(Math.max(0,start-96),start).replace(/[。！!?.；; \r\n]+$/u,'').split(stop).at(-1)
  const left=heading+' '+(passiveIntro.test(prev)?prev+' ':'')+before
  if(deny.test(left)||cancelled.test(tail)||revokeNext.test(next)||retract.test(tail)||retract.test(next.split(stop)[0])||/^(?:only (?:npcs?|the computer|the ai|enemies) (?:can|will|do)|仅限(?:系统|敌人|电脑|NPC)|只有(?:敌人|系统|NPC|电脑)能)/iu.test(next))return 'denied'
  if(/[\n\r]/u.test(raw)||context.test(left)||later.test(tail)||/^(?:you |players? |this |that |this action |it is |你|您|玩家|这项|此操作|该玩法)/iu.test(next)&&later.test(next.split(stop)[0])||
      /[“”「」《》"]/u.test(before+tail)||/(?:只是|仅供|仅限|暂停|不要|别|不|未|非|曾经|一度|本可|拒绝|不让|看着|看|避免|无需)\s*$/u.test(left))return 'context'
  if(foreign.test(left)||spectator.test(left))return 'actor'
  if(/^(?:吗|么|是否)/u.test(tail)||/^\s*(?:can|could|do|did|will|should|would) (?:you|players)\b/iu.test(before))return 'question'
  if(gameDomain.test(left+raw+tail))return 'domain'
  // These two clauses have a negative *outcome* if the player fails (loss)
  // or a successful prevention (hide). Mask only inside this affirmative pattern.
  const scoped=type==='loss'||type==='hide'?raw.replace(/(?:can|don|won)['’]t/giu,t=>' '.repeat(t.length)):raw
  const gate=predicateScope(before+scoped+tail,before.length,raw.length,heading)
  if(gate.blocked)return 'scope'
  // Require a player address, an imperative list, or the described direct input.
  const prefix=before.trim()
  if(locale==='english'){
    const player=/\b(?:you|players?)(?:\s+(?:can|may|will|must|should|need|have|try|choose|to|just|then|first|also|now|want|either|always|simply|quickly|only|freely|carefully|immediately|decide|whether|and|or|can now)){0,7}$/iu.test(prefix)
      ||/^(?:as|when|once) you \w+(?: \w+){0,4},(?: \w+){0,5}[,–—-]$/iu.test(prefix)
      ||/^your (?:body|abilities|skills|speed|mobility|movements?) (?:is|are) (?:enhanced|upgraded|improved|boosted)\b[^,]{0,64}\bto$/iu.test(prefix)
    const command=/^(?:scout|sneak|wait|explore|move|hide|gather|collect|harvest|hold|unlock|search|escape|stay|take|choose|run|use|find|avoid|step|walk|evade)\b[^:]{0,75}(?:[,—–-]|\band|\bthen|\bbut|\bor)$/iu.test(prefix)
    const intro=/^(?:(?:in this case|then|now|but|or|next|just|finally|first|instead)[,: -]*)+$/iu.test(prefix)
    const outcome=type==='loss'&&/^(?:all )?(?:the|those|your)$/iu.test(prefix)
    if(prefix&&!player&&!command&&!intro&&!outcome)return 'operator'
  }else{
    const player=/(?:你|您|玩家|亲自)(?:们|可以|会|将|要|能|能够|必须|需要|应该|需|得|先|再|就|也|可|自行|自己|马上|然后|赶快|立即|赶紧|同时|选择|决定|按时|只能|随时|尽快|[，、 ]){0,9}$/u.test(prefix)
      ||/(?:你|您|玩家)[^，、：:]{0,30}[、，][^，、：:]{0,16}[，、]$/u.test(prefix)
      ||/(?:你|您|玩家)[^，、：:]{0,28}[、，]$/u.test(prefix)
      ||/^(?:[，、 ]*)(?:由你|全凭你|你来)/u.test(tail)
    const command=/^(?:寻找|采集|搬走|移动|躲避|潜行|关灯|关闭|前进|选择|掌握|学会|使用|控制|利用|跳跃|越过|跑酷|伪装|藏好|向前|收集|搜索|穿过|潜入|沿着|先|以极限|凭借|通过)/u.test(prefix)
    const intro=/^(?:赶快|赶紧|立即|接着|然后|先|请|可以|现在|直接|向下|马上|及时|尽快|迅速|再|最后|首先|快|并|或|[、，—： ])+$|(?:时机|操作|技巧|方式)\s*[-—：]$/u.test(prefix)
    if(prefix&&!player&&!command&&!intro)return 'operator'
  }
  if(type==='depth'&&!/(?:你|玩家|运出|带回|带出|撤离|返回|返航|回营|收集|搜刮|收获|挖掘|装上)/u.test(text.slice(Math.max(0,at-105),at).split('\n').at(-1)))return 'operator'
  return null
}

// A literal feature withdrawal is a veto even if the other locale still contains
// a slogan. A situational consequence ("you cannot get out if ...") is not one.
const withdrawal=[
  ['expedition',/(?:不支持|取消了?|没有|移除了?)(?:手动|自由|自主)?(?:撤离机制|撤离功能|撤离玩法|返航操作|自主撤离)|\b(?:extraction|return to base) (?:mechanic |feature )?(?:is (?:not supported|unavailable|disabled)|has been removed)\b/iu],
  ['traverse',/(?:不支持|不能|无法|不允许|取消了?|禁止)(?:玩家)?(?:自主|自由|自行|手动)?(?:选路|(?:选择|规划|更改)(?:行进)?(?:路线|路径))|(?:路线|路径)(?:完全)?(?:固定|自动选择)|\b(?:players?|you) (?:cannot|can['’]t|may not) (?:choose|select|plan) (?:any |a |your |their )?(?:route|path)\b|\b(?:routes?|paths?) (?:is|are) (?:fixed|automatic|preselected)\b/iu],
  ['stealth',/(?:不支持|取消了?|移除了?|没有)(?:潜行|藏身|躲藏|隐蔽)(?:机制|功能|操作|玩法)|\b(?:hiding|stealth) (?:is (?:not supported|unavailable|disabled)|has been removed)\b/iu],
  ['jump',/(?:不支持|取消了?|移除了?|无法|不能)(?:玩家)?(?:手动|自由|自主)?(?:起跳|跳跃)|\b(?:jumping is (?:automatic|disabled|not supported)|(?:you|players) (?:cannot|can['’]t) jump)\b/iu],
  ['pulse',/(?:方向|左右)(?:输入|判定)(?:取消|无效|已删除)|\b(?:direction|directional input) (?:is (?:ignored|automatic|disabled)|does not matter)\b/iu],
  ['duel',/(?:无需|不需要)(?:按键|把握|判断)(?:时机|时间)|\b(?:timing (?:is (?:irrelevant|automatic|disabled)|does not matter)|(?:no|without) timed inputs?)\b/iu]
]
const variant=type=>relations[type][0]
const engine=type=>variant(type).split('.')[0]
export function scan(text,locale){
  const hits=[],skipped=[],denied=new Set()
  if(typeof text!=='string'||!['schinese','english'].includes(locale))return {matches:[],denied,skipped}
  for(const [name,rx] of withdrawal)if(rx.test(text))denied.add(name)
  for(const [type,re] of patterns[locale]){
    for(const m of text.matchAll(new RegExp(re.source,re.flags+'g'))){
      const reason=inspect(text,m,locale,type)
      if(reason){
        skipped.push({type,at:m.index,size:m[0].length,reason})
        if(reason==='denied')denied.add(engine(type))
        continue
      }
      const words=m.slice(1).filter(x=>x&&!/^(?:or|before|或|也可以|还是|或是|或者|抑或)$/iu.test(x))
      hits.push({type,words,at:m.index,size:m[0].length})
    }
  }
  return {matches:hits.filter(h=>!denied.has(engine(h.type))),denied,skipped}
}
export function extract(text,locale){return scan(text,locale).matches}
export function decide(docs){
  const sources=docs.map(({text,locale,digest})=>({locale,digest,...scan(text,locale)}))
  const veto=new Set(sources.flatMap(d=>[...d.denied]))
  const seen=new Set(),selected=[],raw=[]
  // Specific fork beats simple loss. Never pool half a relation from another locale.
  for(const type of Object.keys(relations)){
    for(const lang of ['schinese','english']){
      for(const d of sources.filter(x=>x.locale===lang)){
        for(const m of d.matches.filter(h=>h.type===type)){
          const item={...m,locale:d.locale,digest:d.digest}
          raw.push(item)
          if(seen.has(engine(type))||veto.has(engine(type)))continue
          selected.push(item)
          seen.add(engine(type))
        }
      }
    }
  }
  return {raw,selected,skipped:sources.flatMap(d=>d.skipped.map(h=>({...h,locale:d.locale})))}
}
