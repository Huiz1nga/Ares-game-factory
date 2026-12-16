// A shared game is an untrusted text container. Never attach its HTML to a page,
// load an address from it, or infer the author's inspiration from the result.
import {games,tempos,worldName,response} from '../../../fusion/weave/components.mjs'
import {manualGame} from '../../../fusion/weave/designed.mjs'
import {finishes} from '../../../fusion/weave/appearance.mjs'
import {isGrade} from '../../../fusion/weave/custom-colors.mjs'
import {goalsFor} from '../../../production/goals/index.mjs'
import {challengeKit} from './choice/challenge.mjs'
import {takeKit} from './take.mjs'
import {batonKit} from './baton.mjs'
import {receiptFor} from './notice.mjs'

export const limitBytes=2*1024*1024
const base=['engine','world','feel','pattern','difficulty','seed','target']
const fields=[...base,'look','grade','tempo','challenge','composition']
const isMap=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
const has=(map,k)=>typeof k==='string'&&Object.hasOwn(map,k)
const member=(map,k)=>has(map,k)?map[k]:null
const fail=()=>{throw Error('无法识别这份造场分享版。请选择能继续编辑的 HTML 或局内保存的设置。')}
const number=(value,from,to)=>Number.isInteger(value)&&value>=from&&value<=to

export function returnConfig(x){
  if(!isMap(x)||base.some(k=>!has(x,k))||Object.keys(x).some(k=>!fields.includes(k)))fail()
  const variant=member(games,x.engine)||manualGame(x.engine)
  if(!variant||!has(variant.variants,x.pattern)||!has(worldName,x.world)||!has(response,x.feel)||
    !['normal','easy','hard'].includes(x.difficulty)||!number(x.seed,1,9999)||![3,5,7].includes(x.target))fail()
  const c=Object.fromEntries(base.map(k=>[k,x[k]]))
  if(has(x,'look')){
    if(!has(finishes,x.look)||x.look==='spectrum'&&!has(x,'grade'))fail()
    c.look=x.look
  }
  if(has(x,'grade')){
    const g=x.grade
    if(!c.look||!isGrade(g))fail()
    c.grade=g.slice()
  }
  if(has(x,'tempo')){
    if(!has(tempos,x.tempo))fail()
    c.tempo=x.tempo
  }
  if(has(x,'challenge')){
    if(x.challenge!=='decision'||!goalsFor(c))fail()
    c.challenge='decision'
  }
  if(has(x,'composition')){
    if(c.engine!=='quest'||!((c.world==='ink'&&x.composition==='waterwheel')||
      (c.world==='neon'&&x.composition==='station')))fail()
    c.composition=x.composition
  }
  return c
}

// Read exactly our exported data elements, never via DOMParser or a browsing context.
// Older files may not contain optional fields. Conflicting config blocks are refused.
function field(raw,name,limit=4096,required=false){
  const open='<script type="application/json" id="zc-'+name+'">'
  const pos=raw.indexOf(open)
  const ids=raw.match(new RegExp('\\bid\\s*=\\s*(?:"zc-'+name+'"|\'zc-'+name+'\'|zc-'+name+'(?=[\\s>]))','gi'))||[]
  if(!required&&!ids.length&&pos<0)return null
  if(pos<0||ids.length!==1||raw.indexOf(open,pos+1)>=0)fail()
  const start=pos+open.length,end=raw.indexOf('</script>',start)
  if(end<start||end-start>limit)fail()
  return JSON.parse(raw.slice(start,end))
}
export function decodeReturn(raw){
  if(typeof raw!=='string'||raw.length>limitBytes)fail()
  const data=raw.trimStart()
  if(data.startsWith('{')){
    if(data.length>4096)fail()
    return {config:returnConfig(JSON.parse(data)),point:null,targetFrom:null,editsFrom:null,discarded:false}
  }
  if(!/^<!doctype html>/i.test(data))fail()
  const config=returnConfig(field(data,'config',4096,true))
  const saved=field(data,'baton',36000),point=batonKit().clean(saved,config)
  const request=field(data,'ticket',192)
  const ticket=saved&&!point?null:challengeKit().clean(request,batonKit(),config,point)
  const rawTake=field(data,'take',36000)
  const take=!saved&&!request?takeKit().clean(batonKit(),config,rawTake):null
  const n=field(data,'compare',8)
  const targetFrom=[3,5,7].includes(n)&&n!==config.target?n:null
  // Recreate the previous settings strictly from enumerated fields; derive all copy locally.
  const note=field(data,'note',512)
  let editsFrom=null
  if(isMap(note)){
    const before={...config}
    for(const k of ['world','feel','pattern','difficulty'])if(has(note,k))before[k]=note[k]
    if(note.challenge===1)before.challenge='decision'
    if(note.challenge===0)delete before.challenge
    try{
      delete before.composition
      const valid=returnConfig(before)
      if(receiptFor(valid,config))editsFrom=valid
    }catch{} // A stale comparison must never prevent access to valid settings.
  }
  return {config,point,targetFrom,editsFrom,discarded:saved!==null&&!point||request!==null&&!ticket||rawTake!==null&&!take,...(ticket?{ticket}:{}),...(take?{take}:{})}
}
