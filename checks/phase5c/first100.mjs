// Reuse the registered historical 100, not the custodial challenge. Never redraw or reassign a slot.
// Public configuration is the sole input to both control paths. Retain every refusal or error in place.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {writeFile,mkdir,appendFile} from 'node:fs/promises'
import {blind,digest,opts} from '../phase5/common.mjs'
import {available,compact,plan,readRecipe,question,presets} from '../../studio/forge/all.mjs'
import {alternatives,paired} from '../../studio/forge/compare.mjs'
import {trace,apply,factory} from './playback.mjs'
import {offlinePlayer,artDifference} from './offline.mjs'
import {inventory} from './census.mjs'
const dateCode=()=>new Date().toISOString().replace(/[^0-9]/g,'')
const denominator=100
const sum=(a,f)=>a.filter(f).length
const counts=keys=>{
  const output={}
  for(const k of keys)output[k]=(output[k]||0)+1
  return Object.fromEntries(Object.entries(output).sort((a,b)=>b[1]-a[1]))
}
function comparison(create,c,alternative,slot){
  const take=paired(create,c,alternative.config,slot)
  while(take.step()){}
  return {first:take.first,last:take.sides.map(s=>s.metric),frames:take.tick,
    equalScore:take.sides[0].s.score===take.sides[1].s.score}
}
export async function witness(p,key,runner){
  const roles=p.selections.map(x=>x?{kind:x.mode,key:x.key,proof:x.proof?.decision??'author',basis:x.proof?.basis,
    issue:x.proof?.issue||null,rule:x.rule,cues:x.cues,source:x.source||null}:null)
  const info={status:p.status,recipe:compact(p),coverage:p.coverage,roles,missing:p.missing,tentative:p.tentative}
  if(p.status!=='ready'){
    info.questions=p.missing.map(i=>({slot:i,answers:question(p.rows[i],i)?.choices?.length||0}))
    return info
  }
  info.primary=roles.every(r=>r.kind!=='custom'&&r.proof==='pass')
  info.config=p.config
  info.dossier=roles.every(r=>r.kind==='dossier')
  assert.deepEqual(readRecipe(info.recipe).config,p.config)
  try{
    const c=p.config,create=await factory(c)
    const core=await trace(c)
    const {ticksExecuted,...last}=apply(create(c),core.runs)
    const idle=apply(create(c),core.runs,()=>0)
    const held=apply(create(c),core.runs,()=>16)
    const only=apply(create(c),core.runs,m=>m&16)
    info.repeat={agreed:digest(last)===core.end,ticksExecuted,idle:idle.score,held:held.score,onlyTimedButton:only.score}
    info.input={tape:core.runs,hash:digest(core.runs),events:core.events,frames:core.frame,elapsedMs:core.ms,
      status:core.status,score:core.score,target:core.target,reset:core.reset,end:core.end}
    const {pixels,...offline}=await runner.verify(p,core,key+'-original',{sample:true})
    info.offline=offline
    info.played=core.status==='won'&&core.score===c.target&&core.reset&&info.repeat.agreed&&
      idle.score<c.target&&held.score<c.target&&offline.ok
    // The same order is always used: current offer, first visible art suggestion, first visible feel suggestion.
    const otherArt=alternatives(p,1)[0]?.plan,otherFeel=alternatives(p,2)[0]?.plan
    if(otherArt){
      const diff=comparison(create,c,otherArt,1)
      const {pixels:other,...changed}=await runner.verify(otherArt,core,key+'-visual',{sample:true})
      const visual=artDifference(pixels,other)
      info.visual={recipe:compact(otherArt),config:otherArt.config,changed,diff,visual,
        ok:changed.ok&&!diff.first&&diff.equalScore&&visual.visible}
    }
    if(otherFeel){
      const diff=comparison(create,c,otherFeel,2)
      info.feel={recipe:compact(otherFeel),config:otherFeel.config,diff,changed:!!diff.first,
        // Do not treat a declared window in the beat HUD as an observed action change.
        observed:c.engine==='pulse'?diff.last[0].split(' · 可早')[0]!==diff.last[1].split(' · 可早')[0]:!!diff.first}
    }
  }catch(e){info.error=String(e.message).slice(0,220)}
  return info
}
export function tally(rows){
  const ready=rows.filter(x=>x.status==='ready')
  const variants=counts(ready.map(x=>x.config.engine+'.'+x.config.pattern))
  const distinct=Object.keys(variants).length
  const top=Object.values(variants)[0]||0
  return {
    total:rows.length,dossier:sum(rows,v=>v.dossier),ready:ready.length,needsQuestion:sum(rows,v=>v.status==='blocked'),
    questionAvailable:sum(rows,v=>v.status==='blocked'&&v.questions.length&&v.questions.every(q=>q.answers>0)),
    primary:sum(rows,v=>v.primary),tentative:sum(ready,v=>v.tentative.length>0),
    weakByRole:[0,1,2].map(i=>sum(rows,v=>v.tentative?.includes(i))),
    missingByRole:[0,1,2].map(i=>sum(rows,v=>v.missing?.includes(i))),
    statedModes:counts(rows.map(r=>r.coverage||'error')),won:sum(ready,r=>r.input?.status==='won'),
    repeated:sum(ready,r=>r.repeat?.agreed),offline:sum(ready,r=>r.offline?.ok),offlineWithResetAndNegativeInputs:sum(ready,r=>r.played),
    primaryWithPlay:sum(ready,r=>r.primary&&r.played),
    onlyTimedButtonCanWin:sum(ready,r=>r.repeat?.onlyTimedButton===opts.target),
    singleEditInOffline:sum(ready,r=>r.visual?.changed.ok),visualChangeWithControl:sum(ready,r=>r.visual?.ok),
    responseChange:sum(ready,r=>r.feel?.observed),
    bothChangedPlusPlay:sum(ready,r=>r.played&&r.feel?.observed&&r.visual?.ok),
    bothChangedPrimaryPlusPlay:sum(ready,r=>r.played&&r.primary&&r.feel?.observed&&r.visual?.ok),
    errors:sum(rows,v=>!!v.error),requests:ready.reduce((n,v)=>n+(v.offline?.requests.length||0)+(v.visual?.changed.requests.length||0),0),
    engines:counts(ready.map(v=>v.config.engine)),variants,distinct,
    topShareOfReadyPercent:ready.length?+(top*100/ready.length).toFixed(1):null,topShareOfAllPercent:+(top*100/rows.length).toFixed(1)
  }
}
async function main(){
  const smoke=process.argv.includes('--smoke')
  if(!smoke&&!process.argv.includes('--historical'))throw Error('Select --smoke or --historical')
  const source=smoke?{rows:available.map((e,i)=>({n:i+1,ids:presets[e]})),drawHash:'unscored-preset-check'}:blind()
  if(!smoke)assert.equal(source.rows.length,denominator)
  const snapshot=inventory()
  const destination=resolve('.local/weave/'+(smoke?'witness-smoke':'first100')+'/'+dateCode())
  await mkdir(destination,{recursive:true})
  const player=await offlinePlayer(destination+'/games')
  const rows=[]
  try{
    for(const {n,ids} of source.rows){
      const row={n,ids:[...ids]}
      try{
        const p=plan(ids,opts)
        assert.deepEqual(p.ids,ids)
        assert.deepEqual(p.options,opts)
        Object.assign(row,await witness(p,String(n),player))
      }catch(e){row.error=String(e.message).slice(0,210)}
      await appendFile(destination+'/runs.jsonl',JSON.stringify(row)+'\n')
      rows.push(row)
      if(n%10===0||n===source.rows.length)console.log(n,'/',source.rows.length,'files',sum(rows,r=>r.offline?.ok),'errors',sum(rows,r=>r.error))
    }
  }finally{await player.close()}
  const total=tally(rows)
  assert.deepEqual(rows.map(({n,ids})=>({n,ids})),source.rows)
  const report={subject:smoke?'synthetic presets':'first-draw.json, historical original first attempt per ordered triple',
    drawHash:source.drawHash,optionsHash:snapshot.optionsHash,inputs:opts,humanEvidence:false,
    method:'Browser uses real file, no network, controlled display time, public keyboard events. Visible art is central 96x54 sample with average RGB delta >=6 and >=10% pixels changing by >=12, not a verdict on aesthetics. Different responses use same 60 Hz demo. Looks and tempo never fill missing roles or change the score. No redraw.',
    summary:total,recordDigest:digest(rows)}
  await writeFile(destination+'/summary.json',JSON.stringify(report,null,2)+'\n')
  console.log(destination)
  console.log(JSON.stringify({...total,engines:Object.keys(total.engines).length,variants:Object.entries(total.variants).slice(0,4)}))
  if(total.errors||total.requests||smoke&&(total.ready!==available.length||total.offline!==available.length))process.exitCode=1
}
if(import.meta.url===pathToFileURL(resolve(process.argv[1]||'.')).href)await main()
