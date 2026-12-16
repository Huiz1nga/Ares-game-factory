import {readFileSync,existsSync,writeFileSync,lstatSync,realpathSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {hash,here,read} from './offline.mjs'
import {fixtures,registry} from './register.mjs'
import {model} from './assembly.mjs'
export const defaults=['public-596ac6da6f9c7dbf.json','duration-49aaef315a526232.json',
  'guided-1190c85c47efe674.json','discrete-08287f5f9e6425a2.json']
const types=['J-synthetic-only','public-duration-only','guided-synthetic-not-scored','construct-discrete-diagnostic-only']
export function load(name,n){
  assert.match(name,/^(public|duration|guided|discrete)-[0-9a-f]{16}\.json$/)
  assert.equal(name.split('-')[0],defaults[n].split('-')[0])
  const path=join(here,name)
  assert.ok(realpathSync(path)===path&&lstatSync(path).isFile())
  const r=JSON.parse(readFileSync(path))
  assert.equal(hash(JSON.stringify(r)).slice(0,16),name.split('-')[1].slice(0,16))
  assert.equal(r.kind,types[n])
  for(const [file,digest] of Object.entries(r.code))assert.equal(hash(read(file+'.mjs')),digest)
  return r
}
const count=(list,f)=>list.filter(f).length
function actions(rows){
  const keys=['entered','trial','progress','replay','reset','clock','verifiedWin','idleWin']
  const act=rows.map(x=>x.action).filter(a=>a&&!a.error)
  return {scheduled:rows.length,observed:act.length,unknown:rows.length-act.length,
    ...Object.fromEntries(keys.map(k=>[k,count(act,x=>x[k]===true)])),
    lost:count(act,x=>x.status==='lost'),playing:count(act,x=>x.status==='playing'),
    removed:count(act,x=>x.noActionSameSteps!==null&&x.noAction!==null),
    ...Object.fromEntries(['pattern','feel','tempo'].map(k=>[k,{yes:count(act,x=>x[k]?.observed===true),no:count(act,x=>x[k]?.observed===false),unknown:count(act,x=>x[k]?.observed==null)}]))}
}
function visual(rows){
  const samples=rows.map(r=>r.visual??{}),both=samples.filter(x=>typeof x.legacy==='boolean'&&typeof x.strict==='boolean')
  return {scheduled:rows.length,comparable:both.length,both:count(both,x=>x.legacy&&x.strict),
    legacyOnly:count(both,x=>x.legacy&&!x.strict),strictOnly:count(both,x=>!x.legacy&&x.strict),
    neither:count(both,x=>!x.legacy&&!x.strict),legacy:count(samples,x=>x.legacy===true),strict:count(samples,x=>x.strict===true),
    missingLegacy:count(samples,x=>x.legacy==null),missingStrict:count(samples,x=>x.strict==null)}
}
export function analyze(files=defaults){
  assert.equal(files.length,4)
  const [base,long,plus,fixed]=files.map(load)
  const rows=base.out.flatMap(g=>g.rows),extended=long.out.flatMap(g=>g.rows)
  assert.deepEqual(rows.map(r=>r.config),fixtures())
  assert.deepEqual(extended.map(r=>r.config),fixtures())
  const removeOrder=x=>x.map(y=>JSON.stringify(y)).sort()
  assert.deepEqual(removeOrder(plus.out.map(q=>q.config)),removeOrder(fixtures().filter(x=>['dispatch','deduce','construct','expedition'].includes(x.engine))))
  assert.deepEqual(fixed.out.map(r=>r.config),fixtures().filter(x=>x.engine==='construct'))
  const smoke=model(rows)
  const stable=[long,plus,fixed].map(r=>Object.keys(r.atStart).filter(k=>r.atStart[k]!==base.atStart[k]))
  const assemblyMatches=smoke.source.all===base.atStart['studio/forge/all.mjs']&&smoke.source.arrange===base.atStart['studio/forge/arrange.mjs']
  const durations=base.out.map(q=>q.ms).sort((a,b)=>a-b)
  return {kind:'J-public-synthetic-analysis',files,assemblyMatches,changedSinceFirst:stable,
    diagnostics:base.validation.map(x=>({name:x.name,expect:x.expect,legacy:x.legacy,strict:x.strict})),
    time:{wall:base.elapsed,medianJob:durations[12],p90Job:durations[22],parallel:base.parallel,longWall:long.elapsed},
    short:actions(rows),extended:actions(extended),guided:actions(plus.out),discrete:actions(fixed.out),
    visuals:visual(rows),byLook:Object.fromEntries(['world','paper','pixel','spectrum','deep'].map(k=>[k,visual(rows.filter(r=>(r.config.look??'world')===k))])),
    byEngine:Object.fromEntries(Object.keys(registry).map(k=>{
      const set=rows.filter(r=>r.config.engine===k)
      return [k,{short:actions(set),visuals:visual(set),extended:actions(extended.filter(r=>r.config.engine===k))}]
    })),smoke}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const names=process.argv.slice(2),summary=analyze(names.length?names:defaults)
  const file='summary-'+hash(JSON.stringify(summary)).slice(0,16)+'.json'
  const data=JSON.stringify(summary,null,2)+'\n'
  if(existsSync(join(here,file)))assert.equal(readFileSync(join(here,file),'utf8'),data)
  else writeFileSync(join(here,file),data,{flag:'wx'})
  console.log(file,summary.time,summary.visuals,'same production',summary.assemblyMatches,summary.changedSinceFirst)
  console.table(Object.fromEntries(['short','extended','guided','discrete'].map(k=>[k,Object.fromEntries(['scheduled','observed','trial','progress','verifiedWin','removed'].map(x=>[x,summary[k][x]]))])))
}

