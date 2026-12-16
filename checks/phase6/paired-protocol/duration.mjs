// Diagnostic only: extend every identical public policy six times in one continuous run.
// Prefix results stay immutable. There is no best-of, retry, or replacement of the short trial.
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {snapshot,digests,read,hash,bind,browser,js,here} from './offline.mjs'
import {registry,fixtures,tape,trialFrames,limits,patterns,worlds} from './register.mjs'
import assert from 'node:assert/strict'
if(process.argv.length!==2)throw Error('no external input')
const suite=snapshot(),started=Date.now()
const src=read('probe.mjs')
const body=src.slice(src.indexOf('function probe('),src.indexOf('export async function observe('))
assert.ok(body.startsWith('function probe(')&&body.includes('return records.map('))
const engines=Object.keys(registry),all=fixtures(),out=[]
let next=0
async function worker(){
  while(next<engines.length){
    const n=next++,engine=engines[n]
    const jobs=all.filter(x=>x.engine===engine).map(config=>({config,input:Array(6).fill(tape(engine,config.pattern)).flat()}))
    const t=Date.now()
    try{
      // Use exactly the same player code. Ignore the picture branch; no extra visual sample.
      const code=bind(suite,engine)+'\n'+body.replace("visual:run(()=>picture(config),'visual')","visual:null")+'\nreturn probe(app,'+[jobs,limits,registry[engine],patterns,worlds].map(js).join(',')+
        ').map(({config,action})=>({config,action}))'
      const rows=await browser(code)
      assert.deepEqual(rows.map(x=>x.config),jobs.map(x=>x.config))
      out[n]={engine,ms:Date.now()-t,rows}
    }catch{out[n]={engine,ms:Date.now()-t,rows:jobs.map(({config})=>({config,error:'process'}))}}
    console.log(n+1,engine,out[n].rows.map(r=>r.action?.status??'unknown').join(','))
  }
}
await Promise.all([worker(),worker()])
const run={kind:'public-duration-only',atStart:digests(suite),trialFrames:trialFrames*6,
  code:Object.fromEntries(['register','probe','duration','offline'].map(k=>[k,hash(read(k+'.mjs'))])),
  elapsed:Date.now()-started,out}
const dest='duration-'+hash(JSON.stringify(run)).slice(0,16)+'.json'
writeFileSync(join(here,dest),JSON.stringify(run,null,2)+'\n',{flag:'wx'})
console.log(dest,run.elapsed,'ms')
if(out.some(g=>g.rows.some(q=>q.action?.error||q.error)))process.exitCode=1
