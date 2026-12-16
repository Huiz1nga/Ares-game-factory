// This executable has no live-input mode. Its only configurations come from fixtures().
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {here,read,hash,snapshot,digests} from './offline.mjs'
import {registry,fixtures,limits,trialFrames} from './register.mjs'
import {controls} from './fixtures.mjs'
import {observe} from './probe.mjs'
if(process.argv.length!==2)throw Error('public dry-run only, no arguments')
const source=snapshot(),atStart=digests(source)
const code=Object.fromEntries(['exercise','offline','fixtures','probe','vision','register'].map(k=>[k,hash(read(k+'.mjs'))]))
const jobs=Object.keys(registry)
assert.equal(jobs.length,25)
assert.ok(jobs.every(k=>source['fusion/weave/components.mjs'].includes(k+':game(')))
const synthetic=fixtures()
assert.equal(synthetic.length,75)
const started=Date.now(),validation=await controls(),out=Array(jobs.length)
console.log('Public controls',validation.filter(v=>v.expect===v.strict).length,'/',validation.length)
let index=0,done=0
async function worker(){
  while(index<jobs.length){
    const n=index++,engine=jobs[n],configs=synthetic.filter(c=>c.engine===engine)
    const t=Date.now()
    let rows
    try{
      rows=await observe(source,configs)
      assert.deepEqual(rows.map(r=>r.config),configs)
    }catch{rows=configs.map(config=>({config,error:'engine-process'}))}
    const ms=Date.now()-t
    out[n]={engine,ms,rows}
    console.log(++done,engine,ms,'ms',rows.map(r=>r.error||r.action.error||r.visual.error||r.visual.reason||'measured').join(','))
  }
}
await Promise.all([worker(),worker()])
const run={kind:'J-synthetic-only',atStart,code,limits,trialFrames,parallel:2,elapsed:Date.now()-started,
  sourceChanged:Object.entries(digests(snapshot())).filter(([k,d])=>atStart[k]!==d).map(x=>x[0]),validation,out}
const dest='public-'+hash(JSON.stringify(run)).slice(0,16)+'.json'
writeFileSync(join(here,dest),JSON.stringify(run,null,2)+'\n',{flag:'wx'})
console.log(dest,run.elapsed,'ms',run.sourceChanged.length,'production files changed while running')
if(validation.some(v=>v.expect!==v.strict)||out.some(x=>x.rows.some(r=>r.error||r.action.error||r.visual.error)))process.exitCode=1
