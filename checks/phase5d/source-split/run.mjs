// node checks/phase5d/source-split/run.mjs [--check] [--strict] [--frozen]
// --record is one-shot and refuses to replace any existing report or other file.
import {snapshot,sha,local} from './snapshot.mjs'
import {measure} from './measure.mjs'
import {exercise} from './exercise.mjs'
import {detail} from './detail.mjs'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const args=process.argv.slice(2)
for(const arg of args)assert.ok(['--check','--record','--strict','--frozen'].includes(arg))
const here=f=>new URL(f,import.meta.url)
const read=f=>JSON.parse(readFileSync(f,'utf8'))
const equal=(a,b,why)=>assert.equal(sha(JSON.stringify(a)),sha(JSON.stringify(b)),why)
async function frozen(){
  const {compiler,liveDigest}=read(here('SUMMARY.json'))
  const id=compiler.fingerprint
  assert.match(id,/^[a-f0-9]{64}$/)
  const folder=join(local,id)
  const identity=read(join(folder,'manifest.json'))
  equal(identity,compiler,'Unrecognized snapshot')
  const verify=()=>{
    for(const [file,hash] of Object.entries(identity.files)){
      assert.match(file,/^(?:fusion|library|production|studio\/forge)\/[a-z0-9_./-]+\.mjs$/i)
      assert.ok(!file.includes('..')&&!/audit|bench|blind|private|vault|scratch/i.test(file))
      for(const side of ['off','on']){
        const digest=side==='off'&&identity.changed.includes(file)?identity.emptyHash:hash
        assert.equal(sha(readFileSync(join(folder,side,file))),digest,file)
      }
    }
  }
  verify()
  async function open(side){
    const mod=f=>import(pathToFileURL(join(folder,side,f)).href)
    const api=await mod(identity.entry)
    const {records}=await mod('library/live-catalog.mjs')
    const {facts}=await mod('library/store-zh/facts.mjs')
    const {localized,localizedWitness}=await mod('library/store-zh/index.mjs')
    return {api,records,facts,localized,localizedWitness,byId:new Map(records.map(r=>[r.id,r]))}
  }
  const full=await open('on'),reduced=await open('off')
  assert.equal(reduced.facts.size,0)
  assert.equal(sha(JSON.stringify(full.api.profiles)),liveDigest)
  return {full,reduced,folder,identity,liveDigest,assertStable:verify}
}
const initial=Date.now()
const recording=args.includes('--record')
const check=args.includes('--check')
const replay=args.includes('--frozen')
assert.ok(!recording||(!check&&!replay))
const run=await (replay?frozen():snapshot())
const m=measure(run)
const z=await detail(run,m)
const qa=exercise(run,m)
const data={compiler:run.identity,liveDigest:run.liveDigest,...m.summary,...z,validation:qa.checks}
const transitions={columns:['key','grade','rule','confidence','issue'],point:['digest','at','size','wordCount'],first:m.traces,
  compatibility:qa.lost.map(({id,role,type,key,accepted})=>({id,role,type,key,accepted})),
  configChanges:qa.mismatches,replies:qa.missingQuestion}
const localDetails={lost:qa.lost,changes:m.deltas}
run.assertStable()
const items=[[here('SUMMARY.json'),data],[here('TRANSITIONS.json'),transitions],[join(run.folder,'replay.json'),localDetails]]
if(recording){
  assert.ok(!items.some(([f])=>existsSync(f)))
  for(const [f,val] of items)writeFileSync(f,JSON.stringify(val,null,2)+'\n',{flag:'wx'})
}
if(check){
  for(const [f,val] of items.slice(0,2))equal(read(f),val,'Snapshot or outcome drift')
  if(existsSync(items[2][0]))equal(read(items[2][0]),items[2][1],'Original recipe or trace drift')
}
const {changes:c,orderedDistinct:o}=data
console.log(JSON.stringify({time:new Date().toISOString(),node:process.version,seconds:(Date.now()-initial)/1000,
  snapshot:run.identity.fingerprint,mode:replay?'frozen':'current',verified:check,
  catalogue:data.n,firstChanged:c.first,gain:c.gained,weakToPass:c.fromConfirm,gapToPass:c.fromGap,
  displaced:z.displaced.length,partialStillFirst:c.unchangedPartialLostPrompt,
  triples:o.n,results:o.thresholds.map(r=>({...r,gainInPoints:+(100*r.gained/o.n).toFixed(5)})),checks:qa.checks},null,2))
if(args.includes('--strict')&&(qa.lost.length||qa.mismatches.length||qa.missingQuestion.length||
   c.removedKeys.slots||c.weakerOrRemovedPass.slots||c.unchangedPartialLostPrompt.slots))process.exitCode=1
