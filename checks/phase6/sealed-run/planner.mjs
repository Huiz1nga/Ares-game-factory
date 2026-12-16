// Child with read permission for its five method files only. All calls are JSON across realms.
import {first} from './paired.mjs'
import vm from 'node:vm'
import {posix} from 'node:path'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {entries,engines,components,poolPath,publicPath,sha,canon} from './common.mjs'
import {modes} from './register.mjs'
import {checkConfig} from './config.mjs'
async function main(){
  assert.ok(process.permission&&['fs.write','child','worker','addons'].every(k=>!process.permission.has(k)))
  assert.ok(!process.permission.has('fs.read',process.cwd()))
  const {sources,trio,synthetic}=JSON.parse(readFileSync(0,'utf8'))
  const ctx=vm.createContext(Object.create(null),{codeGeneration:{strings:false,wasm:false}})
  const graph={},modules=new Map()
  function load(file){
    if(modules.has(file))return modules.get(file)
    const s=sources[file]
    assert.ok(publicPath(file)&&typeof s==='string'&&!/\bimport\s*(?:\(|\/[/*])|\bimport\.meta\b/.test(s))
    graph[file]={hash:sha(s),bytes:Buffer.byteLength(s),imports:[]}
    const m=new vm.SourceTextModule(s,{context:ctx,identifier:file})
    modules.set(file,m)
    return m
  }
  function link(spec,from){
    assert.match(spec,/^(?:\.\.?\/)+(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.mjs$/)
    const dst=posix.normalize(posix.join(posix.dirname(from.identifier),spec))
    graph[from.identifier].imports.push(dst)
    return load(dst)
  }
  for(const file of entries){
    const m=load(file)
    if(m.status==='unlinked')await m.link(link)
    assert.equal(m.status,'linked')
  }
  assert.deepEqual(Object.keys(graph).sort(),Object.keys(sources).sort())
  for(const value of Object.values(graph))value.imports.sort()
  const names=[['plan','profiles','byId','offer'],['arrangements'],['decisionScope'],
    ['mountPlayer','clockRate','advanceClock'],['decorate'],['wrapGoal']]
  for(const [i,file] of entries.entries()){
    const available=Object.getOwnPropertyNames(modules.get(file).namespace)
    assert.ok((names[i]??['createScene']).every(k=>available.includes(k)))
  }
  assert.ok(modules.has(poolPath)&&modules.has(components))
  const adapter=new vm.SourceTextModule([
    'import {plan,profiles,byId} from "'+entries[0]+'"',
    'import {arrangements} from "'+entries[1]+'"',
    'import {decisionScope} from "'+entries[2]+'"',
    'import {records} from "'+poolPath+'"',
    'import {available} from "'+components+'"',
    'globalThis.jPlan={plan,profiles,byId,arrangements,decisionScope,records,available}'
  ].join('\n'),{context:ctx,identifier:'bridge'})
  await adapter.link(f=>modules.get(f))
  await adapter.evaluate({timeout:20000})
  function call(expr){
    const value=vm.runInContext('JSON.stringify('+expr+')',ctx,{timeout:5000})
    assert.ok(typeof value==='string'&&value.length<=16*1024*1024)
    return JSON.parse(value)
  }
  if(trio===null){
    const list=call('jPlan.records.map(r=>[r.id,r.title??null,r.en??null,r.year??null])')
    const ids=list.map(row=>row[0])
    assert.ok(ids.length>2&&new Set(ids).size===ids.length&&ids.every(id=>typeof id==='string'&&id))
    const sorted=ids.slice().sort()
    assert.deepEqual(call('jPlan.profiles.map(r=>r.id).sort()'),sorted)
    assert.deepEqual(call('[...jPlan.byId.keys()].sort()'),sorted)
    assert.deepEqual(call('[...jPlan.available].sort()'),engines)
    const identity=list.sort((x,y)=>x[0]<y[0]?-1:x[0]>y[0]?1:0)
    const pool={count:ids.length,ids:sha(JSON.stringify(sorted)),sourceOrder:sha(JSON.stringify(ids)),identity:sha(JSON.stringify(identity))}
    const content={format:'W-public-closure-v1',entries,pool,files:graph}
    return {ids:sorted,manifest:{...content,digest:sha(canon(content))}}
  }
  assert.ok(Array.isArray(trio)&&trio.length===3&&new Set(trio).size===3&&trio.every(x=>typeof x==='string'))
  // No host object or callback is exposed. Keep production objects and identical base inside the VM.
  const invoke=(fn,args)=>'jPlan.'+fn+'(...JSON.parse('+JSON.stringify(JSON.stringify(args))+'))'
  const api={
    plan:(...args)=>call('(globalThis.jBase='+invoke('plan',args)+')'),
    arrangements:(ids,{base,pinned})=>{
      const out=call('jPlan.arrangements('+JSON.stringify(ids)+',{base:jBase,pinned:'+JSON.stringify(pinned)+'})')
      assert.deepEqual(call('jBase'),base)
      return out
    },
    decisionScope:(...args)=>call(invoke('decisionScope',args))
  }
  return modes.map(mode=>{
    try{
      const q=first(api,trio,mode,mode!=='original',synthetic)
      if(q.flags.ready)checkConfig(q.config)
      delete q.coverage
      assert.ok(['part','core','analogy','dossier','none','custom'].includes(q.scope))
      return q
    }catch{return null}
  })
}
try{process.stdout.write(JSON.stringify(await main()))}catch{process.exitCode=41}
