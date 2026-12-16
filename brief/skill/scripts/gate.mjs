import path from 'node:path'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {hash,fileHash,digest,read,safeFile} from './content.mjs'
const present=(v,n=2)=>typeof v==='string'&&v.trim().length>=n&&!/^(todo|tbd|unknown|n\/a|placeholder|待填|暂无|通过|ok|pass)[.!。 ]*$/i.test(v.trim())
const ident=v=>v.normalize('NFKC').toLowerCase().trim()
function validate(mode,plan,art,planHash,out){
 const game=plan.slug,config=plan[mode]
 const file=safeFile(out,mode+'/'+game+'.json'),r=read(file)
 assert(r.schema===1&&r.slug===game&&r.mode===mode,'Wrong run')
 assert(r.planHash===planHash&&r.artifact===art,'Build or plan changed')
 assert(Array.isArray(r.errors)&&!r.errors.length,'Browser errors')
 if(plan.sound===true)assert(r.audio?.contexts>=1&&r.audio.voices>=2&&r.audio.links>=2&&!r.audio.early,'Web Audio graph missing or played before input')
 assert(r.inputs===config.inputs&&r.events.length>0,'Missing inputs')
 assert.deepEqual(r.size,config.size||(mode==='desktop'?{width:1280,height:720}:{width:844,height:390}))
 assert(r.readings.overflow===0&&r.readings.canvases.some(([w,h])=>w>0&&h>0),'Canvas or layout')
 const actions=r.inputs.trim().split(/\s+/).filter(s=>s!=='!'&&!s.startsWith('until=')&&!/^\d{2,}$/.test(s))
 assert.deepEqual(r.events.map(e=>e.token),actions,'Input sequence mismatch')
 assert(actions.some(a=>mode==='phone'?/^(?:\d+,\d+|button=|\+?test=)/.test(a):!/^[@-]/.test(a)),'No active input')
 let time=r.origin
 for(const e of r.events){
   assert(Number.isFinite(e.at)&&e.at>=time&&e.end>=e.at&&e.end<=r.end,'Event clock')
   time=e.end
 }
 const sequence=[]
 let actionsSoFar=0
 for(const t of r.inputs.trim().split(/\s+/)){
   if(t==='!')sequence.push(actionsSoFar)
   else if(!t.startsWith('until=')&&!/^\d{2,}$/.test(t))actionsSoFar++
 }
 const imgs=new Set(),matches=[]
 let last=r.origin
 assert(r.shots.length>=2&&r.shots.length===r.inputs.split(/\s+/).filter(v=>v==='!').length,'Need two or more observations')
 if(config.stages!=null)assert(Array.isArray(config.stages)&&config.stages.length===r.shots.length,'Need one stage per observation')
 const visible=new RegExp(config.expect,'iu')
 assert(!visible.test('')&&!visible.test(r.before),'Outcome already present before input')
 for(const [i,s] of r.shots.entries()){
   assert(s.file===game+'-'+i+'.jpg'&&s.stamp>=last&&s.stamp<=r.end,'Bad evidence chronology')
   assert(sequence[i]===s.events&&(!s.events||r.events[s.events-1].end<=s.stamp)&&(!r.events[s.events]||r.events[s.events].at>=s.stamp),'Shot outside input sequence')
   last=s.stamp
   const f=safeFile(out,mode+'/'+s.file),bytes=fs.readFileSync(f)
   assert(bytes.length>1000&&bytes.readUInt16BE(0)===0xffd8&&bytes.readUInt16BE(bytes.length-2)===0xffd9&&hash(bytes)===s.sha256,'Frame changed or missing')
   if(config.stages!=null){
     const test=config.stages[i]
     assert(present(test,1)&&!new RegExp(test,'iu').test('')&&new RegExp(test,'iu').test(s.text),'Wrong stage '+mode+' '+i)
   }
   imgs.add(s.sha256)
   if(Number.isInteger(s.events)&&s.events>0&&s.events<=r.events.length&&r.events[s.events-1].end<=s.stamp&&visible.test(s.text)&&s.text!==r.before)matches.push(i)
 }
 assert(matches.length,'No visible response after input')
 assert(imgs.size>1,'Duplicate evidence frames')
 if(r.mix)assert.equal(fileHash(safeFile(out,mode+'/'+game+'.audio.webm')),r.mix.sha256,'Mix changed')
 if(r.film)assert.equal(fileHash(safeFile(out,mode+'/'+game+'.webm')),r.film,'Recording changed')
 return {log:fileHash(file),matches,frames:r.shots.length}
}
// Replay a single affected control mode against the production bytes, e.g. after a device adapter fix.
// This supplemental check cannot take the place of the two-mode approval.
export function inspectMode(mode,planFile,dist,out){
 assert(['desktop','phone'].includes(mode))
 const p=read(planFile)
 assert(/^[a-z0-9-]+$/.test(p.slug))
 return validate(mode,p,digest(dist),fileHash(planFile),out)
}
export function inspect(planFile,dist,out){
 const p=read(planFile)
 assert(/^[a-z0-9-]+$/.test(p.slug)&&present(p.author)&&present(p.brief,6),'Missing brief or author')
 assert(present(p.reference?.observe,5)&&present(p.reference.title)&&/^https?:\/\//.test(p.reference.url),'Specify comparison')
 safeFile(dist,'index.html')
 const art=digest(dist),planHash=fileHash(planFile)
 const modes=Object.fromEntries(['desktop','phone'].map(m=>[m,validate(m,p,art,planHash,out)]))
 const facts={slug:p.slug,artifact:art,planHash,modes}
 return {...facts,reviewKey:hash(JSON.stringify(facts))}
}
// A criterion is tied to an actual, input-driven screenshot and a verbatim visible cue.
// This binds evidence. An independent person still has to decide if the cue proves the claim.
export function checkEvidence(reject,markers,run){
 assert(Array.isArray(markers)&&markers.length===reject.length,'one entry per rejection criterion')
 const unique=new Set()
 for(const [i,v] of markers.entries()){
  assert(Array.isArray(v)&&v.length===2,'use [frame, visible words] for rule '+i)
  const [n,words]=v,shot=run.shots[n]
  assert(Number.isInteger(n)&&n>=0&&shot?.events>0&&present(words,2)&&shot.text.includes(words),'no matching in-game evidence for rule '+i)
  assert(!unique.has(n+' '+words),'supply a separate observation per criterion')
  unique.add(n+' '+words)
 }
}
function checkSupplemental(c,out,p,dist,checks,mode){
 const extra=c.extra
 assert(/^[a-z][a-z0-9-]{1,34}$/.test(extra.id)&&/^[a-f0-9]{64}$/.test(extra.key),'missing challenge identity')
 const f=safeFile(out,'extras/'+extra.id+'/plan.json')
 const dir=path.dirname(f),plan=read(f)
 assert(plan.slug===p.slug&&plan.brief===p.brief&&plan.author===p.author,'wrong supplemental scenario')
 const proof=inspect(f,dist,dir)
 assert.equal(proof.artifact,checks.artifact)
 assert.equal(proof.reviewKey,extra.key)
 const log=read(safeFile(dir,mode+'/'+p.slug+'.json'))
 checkEvidence([c.rule],[[c[mode],extra[mode]]],log)
}
export function verify(planFile,dist,out,decisionFile){
 const p=read(planFile),checks=inspect(planFile,dist,out),d=read(decisionFile)
 assert(d.schema===1&&d.slug===p.slug&&d.reviewKey===checks.reviewKey,'Stale, absent or unrelated review')
 assert(p.reference.checked===true,'Unreviewed reference')
 assert(Array.isArray(p.reject)&&p.reject.length>=2&&new Set(p.reject).size===p.reject.length,'Missing or repeated rejection criteria')
 assert(present(d.reviewer)&&ident(d.reviewer)!==ident(p.author),'Separate the roles')
 assert(d.decision==='accept'&&Array.isArray(d.blockers)&&d.blockers.length===0,'Blocked or not reviewed')
 for(const key of ['gap','change','observation','limitation'])assert(present(d[key],8),'Explain '+key)
 assert(new Set([d.gap,d.change,d.observation,d.limitation]).size===4,'Repeated rationale')
 assert(d.deviceScope==='chromium-touch-emulation','This runner verifies emulated touch only')
 if(p.reject!=null){
   assert(Array.isArray(p.reject)&&Array.isArray(d.checks)&&d.checks.length===p.reject.length,'Review every rejection criterion')
   for(const [i,rule] of p.reject.entries()){
     const c=d.checks[i]
     assert(present(rule,3)&&c.rule===rule&&present(c.observation,8)&&c.clear===true,'Unresolved criterion '+i)
     for(const mode of ['desktop','phone']){
       if(c.extra){checkSupplemental(c,out,p,dist,checks,mode);continue}
       const log=read(safeFile(out,mode+'/'+p.slug+'.json'))
       if(p.evidence){
        checkEvidence(p.reject,p.evidence[mode],log)
        assert.equal(c[mode],p.evidence[mode][i][0],'decision must cite the verified frame')
       }
       const x=log.shots[c[mode]]
       assert(Number.isInteger(c[mode])&&x&&x.events>0,'Supply evidence for '+rule)
     }
   }
 }
 for(const mode of ['desktop','phone']){
   const x=d[mode],r=read(path.join(out,mode,p.slug+'.json'))
   assert(checks.modes[mode].matches.includes(x.frame),'Choose a frame showing the result')
   assert(present(x.witness)&&new RegExp(p[mode].expect,'iu').test(x.witness)&&r.shots[x.frame].text.includes(x.witness),'Visible HUD witness missing')
 }
 return {...checks,reviewer:d.reviewer,decisionHash:fileHash(decisionFile)}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [cmd,plan,dist,out,review]=process.argv.slice(2)
 if(!['inspect','verify'].includes(cmd)||!out)throw Error('inspect PLAN DIST EVIDENCE or verify PLAN DIST EVIDENCE DECISION')
 if(cmd==='inspect')console.log(JSON.stringify(inspect(plan,dist,out),null,2))
 else console.log('REVIEW VERIFIED',JSON.stringify(verify(plan,dist,out,review)))
}
