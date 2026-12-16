// Verify both expected success and a full playable return path on every default build.
// An author's screenshots can be inspected, but the producer reruns the suite in a fresh folder.
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {hash,fileHash,read,write,safeFile} from './content.mjs'
import {compile,build} from './craft.mjs'
import {inspect,verify,checkEvidence} from './gate.mjs'
import {normalize,variants} from '../kits/compose.mjs'
import {play,withBrowser} from './play.mjs'
import {capture} from './probe.mjs'
import {checkControls} from './controls.mjs'
import {playLimits} from './limits.mjs'

const modes=['desktop','phone']
const matches=(re,s)=>new RegExp(re,'iu').test(s)
const required=['mistake','recovery','win','restart','replay']
const canonical=json=>JSON.stringify(json)
const meaningful=s=>typeof s==='string'&&s.trim().length>=8&&!/^(?:todo|待填|无|占位)/i.test(s)
export function readCases(work){
 const recipe=read(safeFile(work,'recipe.json')),p=read(safeFile(work,'plan.json'))
 playLimits(p)
 if(p.sound!=null)assert(p.sound===true,'sound can only be declared for real measurements')
 assert(p.slug===recipe.slug&&p.reference?.checked===true&&p.reject?.length>=2,'source and review plan mismatch')
 const rows=read(safeFile(work,'variants.json'))
 const todo=new Set(variants(recipe).map(canonical))
 const main=normalize(recipe)
 todo.delete(canonical(main))
 assert(Array.isArray(rows)&&rows.length===todo.size,'one row per non-default combination')
 for(const mode of modes){
   const s=p[mode],proof=s.proof
   assert(s.stages?.length>=5&&proof,'provide five default proof indices for '+mode)
   let last=-1
   for(const name of required){
     const i=proof[name]
     assert(Number.isInteger(i)&&i>last&&i<s.stages.length,'bad '+name+' frame number for '+mode)
     last=i
   }
 }
 const all=[{patch:main,plan:p,id:'default',signature:''}]
 for(const [i,v] of rows.entries()){
   playLimits({...p,desktop:v.desktop,phone:v.phone})
   const patch=normalize(recipe,v.patch)
   assert(todo.delete(canonical(patch)),'repeated or default variant')
   assert(typeof v.signature==='string'&&v.signature.trim().length>=2&&v.signature.length<=80,'short visible variant signature')
   for(const mode of modes){
     const s=v[mode]
     assert(s?.stages?.length>=2&&s.stages.length===s.inputs.trim().split(/\s+/).filter(t=>t==='!').length,'show variant and outcome on '+mode)
     assert(s.expect&&!matches(s.expect,''),'missing variant outcome')
   }
   all.push({patch,plan:{...p,desktop:v.desktop,phone:v.phone},id:'case-'+(i+1),signature:v.signature})
 }
 return all
}
export function proofStages(cfg,run){
 const {mistake,recovery,win,restart,replay}=cfg.proof
 const shots=run.shots
 assert(shots[mistake].events>0,'no input before error')
 for(const [i,j] of [[mistake,recovery],[recovery,win],[win,restart],[restart,replay]]){
   assert(shots[j].text!==shots[i].text,'no visible stage change')
   if(j!==recovery)assert(shots[j].events>shots[i].events,'no new action for stage')
 }
 assert(matches(cfg.expect,shots[win].text),'outcome not at win')
 for(const i of [mistake,recovery,restart,replay])assert(!matches(cfg.expect,shots[i].text),'stale success in another stage')
}
function locations(work,take,row){
 const out=row.id==='default'?take:path.join(take,row.id)
 const base=row.id==='default'?work:out
 return {out,game:path.join(base,'game'),plan:path.join(base,'plan.json')}
}
export function inspectSuite(work,take){
 const cases=readCases(work),results=[],known=new Set(),start={}
 for(const row of cases){
   const {out,game,plan}=locations(work,take,row)
   const x=compile(work,row.patch)
   assert(fileHash(safeFile(game,'index.html'))===x.sha256&&fs.readdirSync(game).length===1,'unmatched build '+row.id)
   assert.deepEqual(read(plan),row.plan,'variant plan changed')
   assert(!known.has(x.sha256),'duplicate build')
   known.add(x.sha256)
   const check=inspect(plan,game,out)
   for (const mode of modes){
     const r=read(safeFile(out,mode+'/'+x.r.slug+'.json'))
     if(row.plan.geometry===true){
       assert(r.shots.every(s=>s.controls?.width>0&&s.controls?.height>0),'bring the current viewport evidence')
       const clipped=checkControls(r.shots)
       assert(!clipped.length,'controls outside viewport '+mode+' '+row.id+' '+JSON.stringify(clipped.slice(0,3)))
     }
     if(row.id==='default'){
       start[mode]=r.before
       proofStages(row.plan[mode],r)
       if(row.plan.evidence)checkEvidence(row.plan.reject,row.plan.evidence[mode],r)
     }else{
       assert(!start[mode].includes(row.signature)&&r.before.includes(row.signature),'variant signature not distinct at start: '+row.signature)
       assert(r.shots.some(s=>s.text.includes(row.signature)),'show variant label in a screenshot')
     }
   }
   results.push({id:row.id,patch:row.patch,signature:row.signature,sha256:x.sha256,reviewKey:check.reviewKey,modes:check.modes})
 }
 const facts={schema:'zc-suite/1',slug:cases[0].plan.slug,recipe:fileHash(safeFile(work,'recipe.json')),variants:fileHash(safeFile(work,'variants.json')),results}
 return {...facts,suiteKey:hash(canonical(facts))}
}
export async function runSuite(work,take,film=false,mix=false){
 const cases=readCases(work)
 await play(work,take,film,mix)
 for(const row of cases.slice(1)){
   const {out,game,plan}=locations(work,take,row)
   fs.mkdirSync(out)
   write(plan,row.plan)
   build(work,row.patch,game)
   await withBrowser(async()=>{
     for(const mode of modes)await capture(plan,game,out,mode,{film:film&&mode==='desktop',mix:mix&&mode==='desktop'})
   })
 }
 const report=inspectSuite(work,take)
 write(path.join(take,'suite.json'),report)
 return report
}
export function verifySuite(work,take,decision){
 const suite=inspectSuite(work,take),d=read(decision)
 assert(d.suiteKey===suite.suiteKey,'unreviewed suite')
 const {plan,game}=locations(work,take,suite.results[0])
 const verified=verify(plan,game,take,decision)
 const config=readCases(work)
 for(const mode of modes)assert(d[mode].frame===config[0].plan[mode].proof.win,'review declared win')
 assert(Array.isArray(d.variations)&&d.variations.length===config.length-1,'review every variant')
 for(const [i,c] of d.variations.entries()){
   const row=suite.results[i+1]
   assert(c.id===row.id&&meaningful(c.difference),'state how gameplay changed')
   for(const mode of modes){
     const x=c[mode]
     assert(x&&row.modes[mode].matches.includes(x.frame),'need variant outcome')
     const r=read(safeFile(take,row.id+'/'+mode+'/'+suite.slug+'.json'))
     assert(typeof x.witness==='string'&&x.witness.length>=2&&matches(config[i+1].plan[mode].expect,x.witness)&&r.shots[x.frame].text.includes(x.witness),'variant witness')
   }
 }
 assert(meaningful(d.art)&&meaningful(d.handsOn)&&meaningful(d.regression),'record the visual, play and regression findings')
 return {...suite,reviewer:verified.reviewer,decisionHash:verified.decisionHash}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [command,work,take,decision]=process.argv.slice(2)
 assert(['play','inspect','verify'].includes(command)&&take,'suite.mjs play WORK FRESH_TAKE [--film] | inspect WORK TAKE | verify WORK TAKE REVIEW')
 const result=command==='play'?await runSuite(work,take,process.argv.includes('--film'),process.argv.includes('--mix')):command==='inspect'?inspectSuite(work,take):verifySuite(work,take,decision)
 console.log(JSON.stringify(result,null,2))
}
