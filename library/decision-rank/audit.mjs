import {read,sha} from '../role-match/source.mjs'
import {rebuild,readJson,save,live,report,pretty,signatures} from './frame.mjs'
import assert from 'node:assert/strict'
const lock=process.argv.includes('--lock')
const input=lock?await live():readJson('inputs.json')
const rows=rebuild(input)
const outputs={'inputs.json':pretty(input),...report(rows)}
const meta={binding:sha(input),code:signatures(),outputs:Object.fromEntries(Object.entries(outputs).map(([k,v])=>[k,sha(v)]))}
if(lock){
 // wx prevents accidental relabelling after changes upstream.
 for(const [k,v] of Object.entries(outputs))save(k,v)
 save('freeze.json',JSON.stringify({...meta,captured:new Date().toISOString(),catalog:sha(read('../../fusion/weave/catalog.mjs'))},null,2))
}else{
 const {captured,catalog,...original}=readJson('freeze.json')
 assert.deepEqual(original,meta)
 for(const [k,v] of Object.entries(outputs))assert.equal(sha(read(new URL(k,import.meta.url)).trimEnd()),sha(v),k+' drift')
}
const stats=JSON.parse(outputs['summary.json'])
console.log({n:stats.size,options:stats.options,multi:stats.multi,levels:stats.levels,changes:stats.proposals})
if(process.argv.includes('--live')){
 const now=await live()
 const old=new Map(rows.map(x=>[x.key,x.suggestion]))
 const liveRows=rebuild(now)
 console.log({inputDrift:sha(input)!==sha(now),current:JSON.parse(report(liveRows)['summary.json']).levels,
   changedDecisions:liveRows.filter(x=>sha(old.get(x.key)||null)!==sha(x.suggestion)).length})
}
