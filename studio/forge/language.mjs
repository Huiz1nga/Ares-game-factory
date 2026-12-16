// Offline title grounding. A role is assigned before filling in suggestions.
// This is intentionally not a general language model. An unresolved named title never becomes a default.
import {profiles,byId} from '../../fusion/weave/catalog.mjs'
import {foldHan,spokenAliases,versionTail} from '../../library/title-aliases/index.mjs'
import {extension} from '../../library/title-aliases/extension/index.mjs'
import {curation} from '../../library/title-aliases/curation/index.mjs'
import {operationSuggestions} from '../../library/verb-index/index.mjs'
const normalize=s=>foldHan(s).normalize('NFKC').toLowerCase().replace(/[\s\-·.：:，,、!?！？。’'/™®《》「」()【】]/gu,'')
const bracket=/[《「【]([^《》「」【】\n]{1,96})[》」】]/gu
const phrases=[
  /玩法|核心机制|怎么玩|玩起来像|游戏机制|关卡结构|机制/,
  /画面|画风|美术|色调|风格|颜色|光影|场景|视觉|配色/,
  /手感|操控|操作感|操作节奏|节奏|打击感|响应|操纵感|操作感觉/
]
const actionWords=[
  [/筑堤|围池|堤坝围水/,'construct.pulse'],[/造岛|花岛|拼岛|填海|造地/,'construct.switch'],[/搭桥|铺桥|连桥|搭一座桥|在海上架桥/,'construct.sweep'],
  [/日月配对|配对采贝|日贝.{0,6}月贝/,'expedition.switch'],[/趁潮|潮汐采|潮水.{0,4}采珠|闭贝/,'expedition.pulse'],[/下潜采|出海采|负重返航|潜水采|采珠|采贝|采集返航|采集.{0,6}回船/,'expedition.sweep'],
  [/工序接力|分配工位|工位分配|生产调度|派工生产|备料.{0,4}装箱/,'dispatch.switch'],[/风向.{0,4}预判|预判风向|提前改派|提前派工/,'dispatch.pulse'],[/调度|派工|派艇|信使分派|分派人手/,'dispatch.sweep'],
  [/还原路线|换乘推理|追查线路|推理换乘/,'deduce.pulse'],[/校准时刻|校时|推算车程|时间线推理|时刻表/,'deduce.sweep'],[/交叉推理|两条线索|两组证据|排除法|交叉验证|排除嫌疑|核对物证|证据互证|对照物证/,'deduce.switch'],
  [/三消|消消乐|凑三/,'merge.sweep'],[/同级合并|合并升级|合成消除/,'merge.switch'],[/连线消除/,'merge.pulse'],
  [/推箱|推方块/,'logic.sweep'],[/踏板|踩机关/,'logic.switch'],[/滑行解谜/,'logic.pulse'],
  [/建城|造城|建城市|建一座城|城市建设|城市建造/,'settle.sweep'],[/建基地|基地建造/,'settle.switch'],
  [/塔防|布防/,'tactics.pulse'],[/战棋|走格/,'tactics.switch'],[/拓展领地|抢地盘/,'tactics.sweep'],
  [/开(?:个|一间|一家)?(?:杂货|小|咖啡|烘焙)?店|烘焙|面包店|餐厅/,'workshop.switch'],[/种田|果园|采果|农场/,'workshop.pulse'],[/生产线|木材加工|砍树|伐木/,'workshop.sweep'],
  [/回收能量|手牌循环/,'deck.sweep'],[/卡组构筑|牌库|组牌|牌组构筑/,'deck.switch'],[/牌序|连锁卡牌/,'deck.pulse'],
  [/侦探|调查线索|推理/,'story.switch'],[/对话|分支剧情|恋爱/,'story.sweep'],[/文字生存|物资抉择/,'story.pulse'],
  [/踢球|足球|点球/,'sport.sweep'],[/网球/,'sport.switch'],[/高尔夫/,'sport.pulse'],
  [/招募|组队|收集伙伴/,'quest.switch'],[/训练队伍|体力成长/,'quest.pulse'],
  [/拼装光路|转动|旋转|光路/,'circuit.sweep'],[/配对|连连看/,'collect.pulse'],[/收纳|整理/,'collect.switch'],
  [/连成星图|按顺序捕捉光点/,'aim.pulse'],[/摄影|拍照|捕捉目标|瞄准/,'aim.sweep'],[/寻物|找物/,'aim.switch'],[/按节拍躲|节拍潜行/,'stealth.pulse'],[/潜行|潜入/,'stealth.sweep'],
  [/按住长音|长按音符/,'pulse.sweep'],[/生产蓄力|蓄力爆发/,'idle.pulse'],[/矿石交易|自动熔炼|挖矿优先/,'idle.switch'],[/打拍|音游|节奏游戏/,'pulse.pulse'],[/挂机|放置经营|增量/,'idle.sweep']
]
// A series stem can flag a missing sequel. It never identifies a work.
const numbered=new Set(),heads=new Set(),extensions=new Set()
for(const [id,[en,...names]] of [...extension,...curation]){
  if(byId.get(id)?.en!==en)continue
  for(const name of spokenAliases({aliases:names})){
    const key=normalize(name)
    extensions.add(key)
    const stem=/^([\p{Script=Han}a-z]{2,})\d/u.exec(key)?.[1]
    if(stem)numbered.add(stem)
    const [left,right]=name.split(/[：:（(]/u)
    if(right)heads.add(normalize(left))
  }
}
const stems=[...numbered].sort((a,b)=>b.length-a.length)
const byName=new Map(),fragments=new Map()
for(const r of profiles){
  for(const [rank,names] of [[2,[r.title,r.en]],[1,spokenAliases(r)]]){
    for(const name of names.filter(Boolean)){
      const key=normalize(name)
      if(key.length<2||key.length>100)continue
      // Include older works too: punctuation in an existing longer title may
      // distinguish it from a newly registered alias of the original game.
      const split=name.search(/[：:（(]/u)
      if(split>0){
        const a=normalize(name.slice(0,split)),b=normalize(name.slice(split+1))
        if(a.length>=2&&b.length>=2&&a+b===key){
          const prefix=b.slice(0,2)
          if(!fragments.has(prefix))fragments.set(prefix,[])
          fragments.get(prefix).push([a,b])
        }
      }
      const row=byName.get(key)
      if(!row||row.rank<rank)byName.set(key,{rank,ids:[r.id]})
      else if(row.rank===rank&&!row.ids.includes(r.id))row.ids.push(r.id)
    }
  }
}
const firstChar=new Map()
for(const [key,entry]of byName){
  if(/^\d+$/u.test(key)||entry.ids.length>1)continue
  const c=key[0]
  if(!firstChar.has(c))firstChar.set(c,[])
  firstChar.get(c).push({key,id:entry.ids[0]})
}
for(const entries of firstChar.values())entries.sort((a,b)=>b.key.length-a.key.length)
const slotOf=s=>phrases.findIndex(re=>re.test(s))
const roleSuffix=/^(?:的|这种|那种|一样的|那样的|那样|做|管|负责|用来做|用作|当|提供|借|参考|来做|式的|式)?(游戏机制|核心机制|玩法|关卡结构|机制|画面|画风|美术|风格|色调|颜色|光影|场景|视觉|配色|手感|操控|操作感|操作节奏|节奏|打击感|响应|操纵感)/
const edition=/^(?:原版|初版|旧版|新版|高清重制版|豪华复刻版|重制版|复刻版|终极版|豪华版|加强版|资料片|扩展包|外传|番外|特别版|最终版|资料包|扩展版|导演剪辑版|豪华合集|dlc|remake|remaster(?:ed)?|online)/i
// If both original and sequel are registered, neither should swallow an
// unrecognised expansion. This does not create any new sequel or alias.
const guardedNames=new Set([...byName.keys()].filter(k=>heads.has(k)||extensions.has(k)||numbered.has(k)||extensions.has(k.replace(/\d+$/,''))))
function possibleSubtitle(s,short=false){
  if(!short&&s.length<4||!/^\p{Script=Han}{2,12}$/u.test(s)||slotOf(s)>=0||byName.has(s))return false
  if(/^(?:我|想|要|请|再|先|用|别|不|加|有|做|给|能|可以|需要|难度|轻松|简单|困难|速度|慢|快|偏|更|像|参考|借|选|换|改|但|适合|希望|支持|场景|跟着)/u.test(s))return false
  if(/(?:风|色|感|点|些|一点儿|即可|就好|为主|模式|视角|分钟|秒|回合|关卡|闯关|挑战|游戏|通关|单人|双人|多人|国画|节拍|镜头|特效|氛围|音乐|驾驶|移动|转向|跑跳|滑翔)$/.test(s))return false
  return !actionWords.some(([re])=>re.test(s))&&!operationSuggestions(s).length
}
function ambiguous(key,rest){
  if(!rest||roleSuffix.test(rest))return false
  const tail=rest.replace(/^的/,'')
  if(edition.test(tail)||versionTail(tail))return true
  if(/^(?:差不多|类似|一样|那样|那股|那般|那款|这款|一般|来当|做成|换成|改成|再搭|配合|为主|(?:做|作为|为|当|用作)参考|加$)/.test(rest))return false
  if(guardedNames.has(key)&&possibleSubtitle(tail))return true
  return extensions.has(key)&&!/^(?:的|负责|提供|作为|用作|做成|来做|那种|这种|一样的|配上|加上|搭配|再用|再加|结合|和|以及|或者|但|只借|不要|\+|与)/.test(rest)
}
// readWish may turn a colon into a comma. A detached field is never a subtitle.
const field=/^(?:玩法|核心机制|游戏机制|机制|画面|画风|美术|色调|风格|光影|场景|视觉|配色|颜色|手感|操作感|操作节奏|节奏|操控|响应|打击感|难度|时长|目标|关卡)/
const fieldEnd=/(玩法|画面|画风|手感|美术|操控|打击感|配色|色调|光影|操作感|响应|难度|目标|时长)$/
const numberLabel=/^(?:\d+|[一二三四五六七八九十]+|ii|iii|iv|v|vi|vii|viii|ix)(?:代|部|作|篇|版)?$/
const direction=/^(?:轻松|普通|简单|困难|难点|水墨|像素|霓虹|雪山|夜色|暖色|冷色|黑白|复古|卡通|赛博|写实|快|慢|顺滑|平顺|灵敏|轻快|丝滑|惯性|厚重|敏捷|顺手|柔和|清新|明亮|暗色|偏|保留|配上|搭配|结合|支持|希望|适合)/
const measure=/^(?:\d+|[一二三四五六七八九十两]+)(?:d|人|毫?秒|分钟?|个|局|关|次|回合|步|张|米)/
function endingName(s){
  // Title keys are capped at 100. Do not include numeric-only titles or
  // match an English suffix inside an unrelated word.
  for(let i=Math.max(0,s.length-100);i<s.length-1;i++){
    const key=s.slice(i)
    if(byName.has(key)&&!/^\d+$/.test(key)&&
       !(i&&/[a-z0-9]/.test(s[i-1])&&/^[a-z0-9]/.test(key)))return key
  }
  return ''
}
function detached(key,right,colon){
  if(!right||field.test(right)||roleSuffix.test(right)||measure.test(right))return false
  if(edition.test(right)||numberLabel.test(right)||versionTail(right))return true
  if(colon)return true
  return guardedNames.has(key)&&!direction.test(right)&&possibleSubtitle(right,true)
}
function titleChunks(text,unknown){
  // A registered name can itself contain a '+' or a comma in a year note.
  const parts=[]
  let start=0,colon=false
  for(const m of text.matchAll(/[《「【][^《》「」【】\n]{1,96}[》」】]|[（(](?:19|20)\d{2}[^（）()\n]{0,30}[）)]|[，,。；;、\n+＋:：]/gu)){
    if(m[0].length>1)continue
    const part=text.slice(start,m.index)
    const nextColon=/[:：]/.test(m[0])
    // Split a following field before testing a nearby version ("…：9 画面：…").
    const label=nextColon&&fieldEnd.exec(part.trimEnd())
    if(label&&label.index>0&&!part.slice(0,label.index).endsWith('的')){
      parts.push([part.slice(0,label.index),colon],[label[0],false])
    }else parts.push([part,colon])
    colon=nextColon
    start=m.index+1
  }
  parts.push([text.slice(start),colon])
  const chunks=[]
  for(const [part,isColon] of parts){
    const previous=chunks.at(-1)
    if(previous&&part){
      const left=normalize(previous),right=normalize(part)
      if(fieldEnd.exec(left)?.index===0){
        chunks[chunks.length-1]+=part
        continue
      }
      const quoted=/[》」】]\s*$/u.test(previous)
      const key=endingName(left)
      const fragment=fragments.get(right.slice(0,2))?.some(([a,b])=>left.endsWith(a)&&right.startsWith(b))
      const suffix=right.replace(/的?(?:玩法|画面|画风|手感|操控)$/u,'')
      const registered=suffix&&(isColon||numberLabel.test(suffix)||edition.test(suffix))&&endingName(left+suffix).length>suffix.length
      if(!quoted&&(fragment||registered||isColon&&!key)){
        chunks[chunks.length-1]+=part
        continue
      }
      if(key&&quoted&&edition.test(right)&&byName.has(key+right)){
        chunks[chunks.length-1]+=part
        continue
      }
      if(key&&!/[《「【]/u.test(part)&&detached(key,right,isColon)){
        unknown.push(key+'：'+part.trim())
        chunks.pop()
        continue
      }
    }
    chunks.push(part)
  }
  return chunks
}
function plainMentions(chunk,unknown){
  const s=normalize(chunk),hits=[]
  for(let at=0;at<s.length;at++){
    const list=firstChar.get(s[at])||[]
    let unresolved=null,qualified=null
    const base=list.find(({key,id})=>{
      // Never fall back to a shorter work after rejecting a longer version.
      if(unresolved)return false
      if(!s.startsWith(key,at))return false
      if(/^[a-z0-9]/.test(key)&&/[a-z0-9]/.test(s[at-1]||''))return false
      const rest=s.slice(at+key.length)
      // An explicit "的原版" is equivalent to "原版" only when that entire
      // qualified name is known. Retain the extra character in the span.
      if(rest.startsWith('的')){
        const label=edition.exec(rest.slice(1))?.[0]
        const ids=label&&byName.get(key+label)?.ids
        if(ids?.length===1&&!ambiguous(key+label,rest.slice(1+label.length))){
          qualified={id:ids[0],key:key+'的'+label}
          return true
        }
      }
      if(/[a-z0-9]$/.test(key)&&/[a-z0-9]/.test(rest[0]||'')&&!versionTail(rest)&&!edition.test(rest))return false
      if(key.length<=2&&s!==key&&slotOf(s)<0&&!/像|借|参考|喜欢|想用|照着|学|想做|做个/.test(s))return false
      if(key.length<=3&&/^(?:动作|冒险|传奇|世界|跳跃|赛车|城市|原始|像素|生存|节奏|天空|足球|打牌|绝地|围攻|火车|复古|故事|恐怖|飞行|极速|战争|动物|沙盒|滑翔|地平线|星空|帝国|舞蹈|突袭|幻想|回合|孤独|平台|反击|探索|沉默|杀手|原型|迷宫|背景|战术|家园|游戏)$/.test(key)&&s!==key)return false
      if(ambiguous(key,rest)){
        unresolved=key+(versionTail(rest)||rest.split(/玩法|画面|画风|手感|操控/)[0])
        return false
      }
      return true
    })
    const item=qualified||base
    if(!item){
      if(!unresolved&&(!at||!/[a-z0-9]/.test(s[at-1]))){
        const stem=stems.find(prefix=>s.startsWith(prefix,at))
        const version=stem&&versionTail(s.slice(at+stem.length))
        if(version)unresolved=stem+version
      }
      if(unresolved){unknown.push(unresolved);at+=unresolved.length-1}
      continue
    }
    hits.push({start:at,end:at+item.key.length,id:item.id,name:item.key})
    at+=item.key.length-1
  }
  return {s,hits}
}
export function identify(text){
  const unknown=[],mentions=[],omitted=new Set()
  for(const chunk of titleChunks(text,unknown)){
    const exact=[...chunk.matchAll(bracket)]
    let line=normalize(chunk),hits=[]
    if(exact.length){
      // Parse unquoted spans as well, without matching a short alias inside a quoted title.
      let cursor=0
      function plainUntil(end){
        const section=plainMentions(chunk.slice(cursor,end),unknown)
        const offset=normalize(chunk.slice(0,cursor)).length
        hits.push(...section.hits.map(h=>({...h,start:h.start+offset,end:h.end+offset})))
      }
      for(const match of exact){
        plainUntil(match.index)
        let name=normalize(match[1])
        const start=normalize(chunk.slice(0,match.index)).length
        cursor=match.index+match[0].length
        // A label outside the closing quote belongs to the title only if the
        // combined name is registered. Bare external numbers remain uncertain.
        const suffix=chunk.slice(cursor).split(/[《「【]/u,1)[0]
        const qualifier=/^\s*(?:的\s*)?(?:原版|旧版|高清重制版|豪华复刻版|重制版|复刻版|终极版|[（(]?(?:19|20)\d{2}(?!\d)[)）]?)/.exec(suffix)?.[0]
        if(qualifier){
          const combined=name+normalize(qualifier).replace(/^的/,'')
          if(!byName.has(combined)){unknown.push(match[1]+qualifier);continue}
          name=combined
          cursor+=qualifier.length
        }
        const ids=byName.get(name)?.ids
        if(!ids||ids.length!==1){unknown.push(match[1]);continue}
        const rest=normalize(suffix.slice(qualifier?.length||0))
        if(ambiguous(name,rest)){unknown.push(match[1]+suffix);continue}
        const end=normalize(chunk.slice(0,cursor)).length
        hits.push({start,end,id:ids[0],name})
      }
      plainUntil(chunk.length)
    }else{
      const plain=plainMentions(chunk,unknown)
      hits=plain.hits;line=plain.s
    }
    let consumed=0
    for(const [i,h]of hits.entries()){
      const left=line.slice(consumed,h.start),right=line.slice(h.end,hits[i+1]?.start)
      const suffix=roleSuffix.exec(right)
      const leading=/(玩法|机制|画面|画风|美术|视觉|配色|风格|手感|操控|节奏|打击感|响应)(?:用|选|来自|借|照|像|取|学|参考|按|要|类似|借鉴|想要|像是|用的|选用|做成|换成|改成|定为|要像|取自|就像|选自|参考一下|是|采用)?$/.exec(left)
      let slot=leading?slotOf(leading[1]):suffix?slotOf(suffix[1]):hits.length===1?slotOf(line):-1
      if(/(?:不要|不用|排除|别选|不要用|不想要|不喜欢|不参考|不想用|别用|放弃)$/.test(left)){
        omitted.add(h.id);consumed=h.end;continue
      }
      if(!leading&&suffix&&hits[i+1]&&!right.startsWith('的')&&/参考|要|用|像/.test(right.slice(suffix[0].length)))slot=-1
      mentions.push({id:h.id,slot})
      consumed=h.end+(!leading&&suffix?suffix[0].length:0)
    }
  }
  return {unknown,mentions,omitted}
}
// Optional before splitting the original author text. Only block an unresolved
// reference; never pick a work from the clause, or rewrite the user's wording.
export function preflightTitles(raw,proposedIds){
  if(typeof raw!=='string'||!/[：:]/.test(raw))return ''
  const {unknown,mentions}=identify(raw)
  if(unknown.length)return '「'+unknown[0]+'」未能唯一定位，请用书名号写全作品名和版本。'
  // A clause splitter can strip the role labels, even when all three names
  // survive. Flag a disagreement, do not replace a choice or restore a draft.
  if(Array.isArray(proposedIds)&&mentions.some(({slot,id})=>
    slot<0?!proposedIds.includes(id):proposedIds[slot]!==id))
    return '分句后的作品或分工与原话不一致。请写成“玩法参考《…》，画面用《…》，手感借《…》”。'
  return ''
}
// Explicit subject matter can rule out an otherwise strong but unrelated
// recommendation. Keep a matching source tentative when only its setting is clear.
const topicHints=[
  ['expedition',/采贝|采珠|下潜|潜水|潜入海|海底|水下|深海|珠蚌/,/采珠|潜水|潜入海|下潜|海洋|海底|水底|水下|深海/],
  ['workshop',/种田|种菜|播种|栽种|收割|采果|果园/,/农场|种植|种田|播种|园艺|果园|采收/],
  ['workshop',/餐厅|开饭店|开餐馆|烘焙|做蛋糕|咖啡店/,/餐厅|餐馆|饭店|烘焙|厨师|做饭|烹饪|咖啡/],
  ['sport',/足球|射门|点球/,/足球|射门|点球/],
  ['sport',/高尔夫/,/高尔夫/],
  ['sport',/网球|发球上网/,/网球/]
]
function themedSource(text,code,ids,omitted){
  const rule=topicHints.find(([engine,words])=>code.startsWith(engine+'.')&&words.test(text))
  if(!rule)return null
  let first
  for(const p of profiles){
    if(ids.includes(p.id)||omitted.has(p.id)||!rule[2].test([p.title,p.genre,...p.tags].join('、')))continue
    const direct=p.available[0].find(v=>v.key===code)
    if(!direct)continue
    if(direct.proof.decision==='pass')return p
    first??=p
  }
  return first
}
export function anchorIdea(text,base){
  const {unknown,mentions,omitted}=identify(text)
  const ids=[null,null,null],picks=[null,null,null],gaps=[]
  const reject=message=>({...base,matched:false,problem:message,ids:[]})
  if(unknown.length)return reject('「'+unknown[0]+'」未能唯一定位，请补全作品名或具体版本。')
  if(/不要|不用|别用|排除(?!法|嫌疑|不符|[^，。！？,;；]{1,6}(?:对不上|不符|不一致)|假线索|错误|干扰|候选|选项|[一二三四五六七八九十两几\d]+[名份个扇张段位处项条种辆艘]|掉不|掉错误)|不要用|不喜欢/.test(text)&&!omitted.size)return reject('这句包含排除条件。请直接说想保留的玩法、画面或手感。')
  if(!mentions.length&&/滑雪|单板滑|双板滑/.test(text))return reject('这里暂时没有滑雪动作。可以改成雪山滑翔，或在百科里另选玩法。')
  const unique=new Set(mentions.map(m=>m.id))
  if(unique.size>3)return reject('提到了超过三款作品。请选择一款玩法、一款画面和一款手感。')
  for(const {id,slot} of mentions.filter(m=>m.slot>=0)){
    if(omitted.has(id))return reject('同一款参考被同时选中和排除了，请保留一个要求。')
    if(ids[slot]&&ids[slot]!==id)return reject('有两款都想用于'+['玩法','画面','手感'][slot]+'，请留一款。')
    if(ids.includes(id)&&ids.indexOf(id)!==slot)return reject('同一款重复用于两项了，请为其中一项换一款。')
    ids[slot]=id
  }
  const typed=actionWords.find(([re])=>re.test(text))
  for(const {id} of mentions)if(!ids.includes(id)){
    const pos=typed&&!ids[0]&&unique.size<3&&byId.get(id)?.engine!==typed[1].split('.')[0]?ids.indexOf(null,1):ids.indexOf(null)
    ids[pos<0?ids.indexOf(null):pos]=id
  }
  let chosen
  if(typed&&!ids[0]){
    const code=typed[1]
    chosen=themedSource(text,code,ids,omitted)||
      profiles.find(p=>!ids.includes(p.id)&&!omitted.has(p.id)&&p.available[0][0]?.key===code&&p.available[0][0].proof.decision==='pass')||
      profiles.find(p=>!ids.includes(p.id)&&!omitted.has(p.id)&&p.available[0].some(v=>v.key===code))
    if(!chosen){
      chosen=profiles.find(p=>!ids.includes(p.id)&&!omitted.has(p.id)&&p.engine===code.split('.')[0])
      if(chosen){picks[0]='@'+code;gaps.push('玩法为你的改编，未从参考作品中提取')}
    }
    if(chosen){
      ids[0]=chosen.id
      if(!picks[0]&&chosen.available[0][0].key!==code)picks[0]=code
    }
  }
  if(!unique.size&&!omitted.size&&!chosen)return base
  for(let i=0;i<3;i++){
    if(ids[i])continue
    const field=['engine','world','feel'][i],want=base.spec[field],original=byId.get(base.ids[i])
    const selected=[original,...profiles].find(p=>p&&!ids.includes(p.id)&&!omitted.has(p.id)&&p.available[i].length&&(!want||p[field]===want))
    if(!selected)return reject('还缺'+['玩法','画面','手感'][i]+'参考，请手动选择。')
    ids[i]=selected.id
    if(!want)gaps.push(['玩法','画面','手感'][i]+'用建议值')
  }
  return {...base,ids,matched:true,explicit:unique.size,gaps,...(picks.some(Boolean)?{picks}:{}),
    reason:unique.size?'已识别 '+unique.size+' 款点名参考，请核对三项分工。':'按玩法关键词建议，请确认。'}
}
