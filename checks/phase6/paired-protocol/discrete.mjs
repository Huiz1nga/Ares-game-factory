// One additional diagnostic, reported separately. Keep the original controller untouched.
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {snapshot,digests,read,hash,bind,browser,js,here} from './offline.mjs'
import {registry,fixtures,limits,patterns,worlds} from './register.mjs'
if(process.argv.length!==2)throw Error('no external input')
const source=snapshot(),engine='construct'
const guide=read('guided.mjs'),src=read('probe.mjs')
const policy=guide.slice(guide.indexOf('function steer('),guide.indexOf('if(process.argv.length'))
assert.equal(policy.split('s.cursorX').length,3)
assert.equal(policy.split('s.cursorY').length,2)
const update=policy.replaceAll('s.cursorX','col(s.selected)').replaceAll('s.cursorY','row(s.selected)')
const body=src.slice(src.indexOf('function probe('),src.indexOf('export async function observe('))
  .replace("visual:run(()=>picture(config),'visual')","visual:null")
const configs=fixtures().filter(x=>x.engine===engine)
const job=bind(source,engine)+'\n'+body+'\n'+update+
  '\nconst played='+js(configs)+'.map(c=>guide(app,c));\nreturn probe(app,played,'+
  [limits,registry[engine],patterns,worlds].map(js).join(',')+').map(({config,action},i)=>({config,action,same:played[i].status===action.status&&played[i].score===action.score}))'
const out=await browser(job)
const run={kind:'construct-discrete-diagnostic-only',atStart:digests(source),out,
  code:Object.fromEntries(['register','probe','guided','discrete','offline'].map(k=>[k,hash(read(k+'.mjs'))]))}
const name='discrete-'+hash(JSON.stringify(run)).slice(0,16)+'.json'
writeFileSync(join(here,name),JSON.stringify(run,null,2)+'\n',{flag:'wx'})
console.log(name,out.map(r=>[r.config.pattern,r.action.score,r.action.status,r.action.frames,r.same,r.action.verifiedWin]))

