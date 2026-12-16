import {profiles,byId,plan} from '../../../studio/forge/all.mjs'
import {records} from '../../../library/live-catalog.mjs'
import {standing,arrangements} from '../../../studio/forge/arrange.mjs'
import {sideRoute,revise,entryKey} from '../../../studio/forge/refine.mjs'
import {decisionScope} from '../../../studio/forge/intent.mjs'
import {describeMechanism} from '../../../library/decision-contracts/index.mjs'
import {strict as assert} from 'node:assert'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {clockRate,controlScheme} from '../../../studio/forge/runtime.mjs'
const file=f=>new URL(f,import.meta.url)
const sha=x=>createHash('sha256').update(x).digest('hex')
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
let state=1937107
const r=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
const draw=()=>{let x=new Set();while(x.size<3)x.add(profiles[Math.floor(r()*profiles.length)].id);return [...x]}
import {previewDelta} from './preview.mjs'
const sample=JSON.parse(fs.readFileSync(file('sample.json'),'utf8'))
const found={}, examples={}
const timing=c=>[[true,0],[false,0],[false,100]].map(([active,award])=>clockRate(c,active,award))
for(let t=0;t<sample.size;t++){
  const ids=draw(), v=arrangements(ids)
  const r=sideRoute(v,0)
  if(!r)continue
  const old=v[0],dest=v[r.index],edited=r.changed?revise(dest,new Map([[entryKey(dest.plan,0),r.key]])):dest
  const a=old.plan,b=edited.plan
  const card=previewDelta(old,edited)
  const c=a.config,d=b.config,same=!card.actionShortcut
  const other=r.index!==0
  const offer=dest.plan.selections[0]
  const falseCurrent=other&&r.changed&&offer.key!==a.selections[0].key
  const fixed=c.engine==='pulse'||d.engine==='pulse'
  const keepClock=eq(timing(c),timing(d))
  const painted=c.world!==d.world||c.look!==d.look||!eq(c.grade,d.grade)
  const touched=c.feel!==d.feel||!keepClock
  const valid=v.flatMap((dest,index)=>{
    if(dest.grounded!==3||dest.lost.length||dest.plan.options.challenge||dest.plan.options.picks?.some(Boolean))return []
    const row=dest.plan.rows[0]
    return row.available[0].filter(x=>standing(x)==='grounded'&&['core','part'].includes(decisionScope(row,x).kind)
      &&(c.engine!==x.engine||c.pattern!==x.pattern)).map(x=>({index,key:x.key}))
  })
  const flags={total:true,editor:r.changed,straight:!r.changed,editorOther:other&&r.changed,falseCurrent,
    sameOp:same,sameHasAlternative:same&&valid.length>0,swapMovingAuthored:other&&valid.some(x=>x.index===0),
    sameOpFalseCurrent:same&&falseCurrent,
    sameOpNoDifferentSuggestion:same&&!valid.length,
    musicClock:fixed&&!keepClock&&!other,
    sameToMusic:!other&&d.engine==='pulse'&&!keepClock,fromMusic:!other&&c.engine==='pulse'&&!keepClock,
    switchAppearance:other&&painted,switchResponse:other&&touched,switchBoth:other&&painted&&touched,
    switchAny:other&&(painted||touched),ownerChangedButSame:other&&!painted&&!touched,
    switchThree:other&&old.order.every((val,i)=>edited.order[i]!==val),
    sameReverseKey:same&&a.selections[0].key===b.selections[0].key,
    [card.kind]:true}
  for(const [key,on] of Object.entries(flags))if(on){
    found[key]=(found[key]||0)+1
    if(['sameHasAlternative','falseCurrent','musicClock'].includes(key)){
      if(!examples[key])examples[key]=[]
      if(examples[key].length<4)examples[key].push({t,ids,now:a.selections[0].key,nextDefault:offer.key,next:b.selections[0].key,oldRates:timing(c),newRates:timing(d),valid})
    }
  }
  if(same)assert.equal(card.kind,!painted&&!touched?'references':'otherRoles')
  if(flags.musicClock)assert.ok(card.trade.includes('乐曲'))
}
const report={found,examples}
assert.equal(found.total,sample.overview.first.playable)
const path=file('impact.json')
if(process.argv.includes('--new'))fs.writeFileSync(path,JSON.stringify(report,null,2)+'\n',{flag:'wx'})
else assert.ok(eq(report,JSON.parse(fs.readFileSync(path,'utf8'))),'公开状态改变，保留旧记录')
console.log(found)
