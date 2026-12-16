// 只读项目内公开介绍快照，构建与复核共用。候选规则不读取作品名、题号或分数。
import {readFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {file} from '../semantics/source.mjs'
import {matches} from '../semantics/extract.mjs'
import {records} from '../live-catalog.mjs'
import {byId} from '../../fusion/weave/catalog.mjs'
export const sha=s=>createHash('sha256').update(s).digest('hex')
export const weak=(r,i)=>!byId.get(r.id).available[i].some(v=>v.proof?.decision==='pass')
export function read(r,lang){
  if(!r||!['english','schinese'].includes(lang)||!Number.isSafeInteger(r.steamId)||r.steamId<=0||
    r.url!=='https://store.steampowered.com/app/'+r.steamId+'/')return null
  const path=file(r.steamId,lang)
  if(!existsSync(path))return null
  const item=JSON.parse(readFileSync(path,'utf8'))
  if(item.lang!==lang||!matches(r,item)||![item.summary,item.description].every(x=>typeof x==='string')||
    sha([item.name,item.summary,item.description].join('\n'))!==item.digest)return null
  return {lang,source:r.url+'?l='+lang,value:item.summary+'\n'+item.description,digest:item.digest}
}
const rules=[
  ['burst',/(?:几|数|[1-9])秒(?:钟)?(?:内|连续|反复)[^，。！？\n]{0,8}(?:操作|连按|点击|连续|跳跃|用火)|(?:few|\d+) seconds?[^.?!\n]{0,44}(?:again and again|repeatedly|mash|tap quickly)/iu],
  ['signal',/(?:瞅准|抓准|看准|瞄准)时机(?:抓|接|跳|按)|(?:看到|听到|看见|听见)[^。！？\n]{0,15}(?:及时|立刻|马上|迅速|赶紧)(?:按下|点击|接住|跳|跑|躲|冲|闪|逃)|(?:hear|sound of)[^.?!\n]{0,17}(?:siren|alarm|warning)[^.?!\n]{0,74}(?:as fast as you can|immediately|quickly)/iu],
  ['window',/(?:恰到好处|时机精准)的(?:格挡|闪避|闪身)(?:与闪身)?|(?:把握|掌握|抓准|找准|看准)(?:技能)?释放时机|读懂[^。！？\n]{0,8}(?:节拍|节奏)[^。！？\n]{0,8}(?:打断|反击|闪避)|(?:躲开|闪避)预警|无敌帧的(?:冲刺|翻滚|闪避)[^。！？\n]{0,8}(?:躲避|避开)|dodge roll to avoid (?:a |the )?counter[- ]?attack|(?:time|timing) your (?:dodge|roll|block|parr(?:y|ies)|jump)s?\b[^.?!\n]{0,34}\b(?:avoid|evade|counter|perfectly|just right)\b/iu],
  ['notes',/下落(?:式)?音符(?:玩法|判定)|falling[- ]note (?:rhythm|gameplay)|(?:按下|点击|轻触|敲击|松开)[^。！？\n]{0,14}(?:节拍|拍点|音符)|(?:press|tap|hit) (?:the )?(?:buttons?|keys?|notes?|screen|arrows?)[^.!?\n]{0,28}(?:beat|rhythm|in time)/iu],
  ['leisure',/at your own pace[^.?!\n]{0,38}(?:calm|unhurried|relaxing)|按(?:照)?(?:你|您|自己)的(?:节奏|步调)[^。！？\n]{0,16}(?:轻松|悠闲|缓慢)/iu],
  ['release',/(?:长按|按住)[^。！？\n]{0,12}(?:蓄力|加速|调整|瞄准|跳跃)[^。！？\n]{0,12}松开|hold (?:down )?(?:the |your )?(?:button|jump|key|mouse|space)[^.!?\n]{0,40}(?:release|let go)/iu]
]
export function scan(value){
  const found=[]
  for(const [rule,rx] of rules){
    const m=rx.exec(value)
    if(!m)continue
    const before=value.slice(Math.max(0,m.index-28),m.index).split(/[。！？\n.!?]/u).at(-1)
    if(/无需|不用|无法|不能|不必|自动|没有|切勿|无需再|并非|敌人会|对方会|角色自行|\b(?:auto|never|without|cannot|not|no need|enemy|enemies)\b/iu.test(before))continue
    found.push({rule,at:m.index,size:m[0].length})
  }
  return found
}
export function census(){
  const groups=[1,2].map(i=>{
    const m=records.filter(r=>weak(r,i))
    return {noAccepted:m.length,empty:m.filter(r=>!byId.get(r.id).available[i].length).length}
  })
  let inspected=0,screened=0,weakScreens=0
  const review=[]
  for(const r of records){
    const sources=['schinese','english'].map(lang=>read(r,lang)).filter(Boolean)
    if(!sources.length)continue
    inspected++
    const hits=sources.flatMap(x=>scan(x.value).map(h=>({...h,lang:x.lang})))
    if(!hits.length)continue
    screened++
    if(!weak(r,2))continue
    weakScreens++
    review.push({id:r.id,rules:[...new Set(hits.map(h=>h.rule))]})
  }
  return {total:records.length,groups,inspected,screened,weakScreens,review}
}
