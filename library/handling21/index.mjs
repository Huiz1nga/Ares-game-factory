import {stamp} from '../actions/binding.mjs'
import {spec,matchesScene} from './contract.mjs'
import {spans} from './spans.mjs'

// 无配置只列可供审查的材料。实际使用要带当前第一项玩法和分支。
export function candidates(record,config){
  if(!Number.isSafeInteger(record?.steamId)||record.steamId<1||typeof record.title!=='string'||
    typeof record.id!=='string'||!Array.isArray(record.aliases)||!Array.isArray(record.play))return []
  const row=spans.get(stamp(record))
  if(!row)return []
  const [appid,locale,digest,relation,at,size,positions,url]=row
  const link='https://store.steampowered.com/app/'+appid+'/'
  const s=spec(relation)
  if(!s||relation==='rising'||config!==undefined&&!matchesScene(relation,config)||
    record.steamId!==appid||record.url!==(url||link)||!/^[a-f0-9]{64}$/.test(digest)||
    !['english','schinese'].includes(locale)||!Number.isSafeInteger(at)||at<0||
    !Number.isSafeInteger(size)||size<1||!positions.length)return []
  const parts=positions.map(([start,length,words])=>({at:start,size:length,words:[...words]}))
  if(parts.some(p=>p.at<at||p.at+p.size>at+size||!p.size||!p.words.length))return []
  const words=parts.flatMap(p=>p.words)
  const zh=locale==='schinese',rule=(zh?'zh':'en')+'.response21.'+relation+'.'+digest.slice(0,12)
  return [{feel:s.feel,tempo:s.tempo,rank:0,confidence:s.confidence,extractor:'localized',rule,
    source:link+'?l='+locale,origin:zh?'原作中文介绍':'原作英文介绍',
    cues:[s.cue],reason:s.cue+'。本局可试'+s.action+'。',limit:s.limit,
    witness:{relation,words,parts},store:{appid,locale,digest,evidence:[{code:rule,at,size}]}}]
}
export function supportsScene(option,config){
  const type=option?.witness?.relation,s=spec(type)
  return !!s&&option.extractor==='localized'&&option.feel===s.feel&&option.tempo===s.tempo&&
    option.confidence===s.confidence&&matchesScene(type,config)
}
function tuple(v){
  return [v.rule,v.extractor,v.feel,v.tempo,v.confidence,v.source,v.origin,v.reason,v.limit,v.cues,
    v.witness?.relation,v.witness?.words,v.witness?.parts?.map?.(p=>[p?.at,p?.size,p?.words]),
    v.store?.appid,v.store?.locale,v.store?.digest,v.store?.evidence?.map?.(p=>[p?.code,p?.at,p?.size])]
}
// 原词必须来自原条目、本次提议和当前分支。未合并进宿主，也不能替代宿主的否决。
export function witnessFor(record,slot,v,config){
  if(slot!==2||!supportsScene(v,config)||v.engine!==undefined||v.pattern!==undefined||
    v.mode==='dossier'||v.store?.lang!==undefined&&v.store.lang!==v.store.locale||
    !Array.isArray(v.store?.evidence)||!Array.isArray(v.witness?.parts)||!Array.isArray(v.witness.words))return []
  const [x]=candidates(record,config)
  return x&&JSON.stringify(tuple(x))===JSON.stringify(tuple(v))?x.witness.words:[]
}
export function comparisonFor(record,config){
  if(!config)return null
  const [x]=candidates(record,config)
  if(!x)return null
  const beat=config.engine==='pulse'
  return {needsConfirmation:true,question:beat?'按得略早时，希望算接住还是提示抢拍？':'回弹时点还没到，希望记住早按还是等亮圈重按？',
    options:[{feel:'flow',tempo:'steady',label:beat?'早一点也能接住':'较早按下也能接上'},
      {feel:'snap',tempo:'steady',label:beat?'贴近拍点才算':'晚一点再按，换位更快'}],
    limit:x.limit+' 两档都是本局设计。'}
}
