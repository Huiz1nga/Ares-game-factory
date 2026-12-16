// Read public module bytes only, with direct relative dependencies under the production roots.
// No CLI support for a source directory, identifiers, case files or result paths.
import vm from 'node:vm'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {join,dirname,resolve,posix} from 'node:path'
import {readFileSync,realpathSync,lstatSync,existsSync,writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {registry} from '../paired-protocol/register.mjs'
export const here=dirname(fileURLToPath(import.meta.url)),root=resolve(here,'../../..'),vdir=resolve(here,'../paired-protocol')
export const sha=x=>createHash('sha256').update(x).digest('hex')
export const canon=value=>JSON.stringify(value,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?
  Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)
const engines=Object.keys(registry).sort()
const poolPath='library/live-catalog.mjs',components='fusion/weave/components.mjs'
export const entries=['studio/forge/all.mjs','studio/forge/arrange.mjs','studio/forge/intent.mjs',
  'studio/forge/runtime.mjs','studio/forge/finish.mjs','production/goals/index.mjs',
  ...engines.map(k=>'production/forge/'+k+'/index.mjs')]
export function publicPath(s){
  return typeof s==='string'&&/^(?:studio\/forge|production|library|fusion)\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.mjs$/.test(s)&&
    !/(?:^|\/)(?:checks?|tests?|eval|audit|benchmark|temp|tmp|archive|private|scratch|vault|candidate|holdout|reserved)(?:[./_-]|$)/i.test(s)
}
export function bytes(path){
  assert.ok(lstatSync(path).isFile()&&realpathSync(path)===path,'source is not a regular file')
  return readFileSync(path)
}
const readSource=f=>{assert.ok(publicPath(f),'non-public dependency');return bytes(join(root,f))}
export function keep(name,body){
  assert.ok(/^[a-z-]+-[0-9a-f]{16}\.json$/.test(name)&&realpathSync(here)===here)
  const path=join(here,name)
  if(!existsSync(path))writeFileSync(path,body,{flag:'wx'})
  assert.equal(sha(bytes(path)),sha(body),'refuse different bytes')
}
export function save(prefix,data){
  const payload=JSON.stringify(data,null,2)+'\n',digest=sha(payload)
  const name=prefix+'-'+digest.slice(0,16)+'.json'
  keep(name,payload)
  return {name,digest}
}
export function method(){
  const per=(base,names)=>Object.fromEntries(names.map(f=>[f,sha(bytes(join(base,f+'.mjs')))]))
  const source={V:per(vdir,['register','paired','assembly','offline','probe','vision','guided']),
    W:per(here,['closure','allocation','capture','score','strategies','run','sealed-state','planner','isolate'])}
  return {source,methodDigest:sha(canon(source))}
}
export async function closure(){
  assert.ok(vm.SourceTextModule,'use --experimental-vm-modules')
  const ctx=vm.createContext(Object.create(null),{codeGeneration:{strings:false,wasm:false},microtaskMode:'afterEvaluate'})
  const table=new Map(),sources={},graph={}
  const load=file=>{
    if(table.has(file))return table.get(file)
    const b=readSource(file),code=b.toString('utf8')
    assert.ok(Buffer.from(code).equals(b),'invalid text')
    assert.ok(!/\bimport\s*(?:\(|\/[/*])|\bimport\.meta\b/.test(code),'dynamic resolution outside static graph '+file)
    const mod=new vm.SourceTextModule(code,{context:ctx,identifier:file})
    table.set(file,mod)
    sources[file]=code
    graph[file]={hash:sha(b),bytes:b.length,imports:[]}
    return mod
  }
  function link(spec,from){
    assert.match(spec,/^(?:\.\.?\/)+(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.mjs$/,'nonlocal import')
    const file=posix.normalize(posix.join(posix.dirname(from.identifier),spec))
    assert.ok(publicPath(file),'unapproved dependency')
    graph[from.identifier].imports.push(file)
    return load(file)
  }
  for(const name of entries){
    const unit=load(name)
    if(unit.status==='unlinked')await unit.link(link)
    assert.equal(unit.status,'linked')
  }
  assert.ok(table.has(poolPath)&&table.has(components))
  const expect=(file,names)=>names.forEach(n=>assert.ok(Object.getOwnPropertyNames(table.get(file).namespace).includes(n),'missing public export'))
  expect(entries[0],['plan','byId','profiles','offer'])
  expect(entries[1],['arrangements'])
  expect(entries[2],['decisionScope'])
  expect(entries[3],['mountPlayer','clockRate','advanceClock'])
  expect(entries[4],['decorate'])
  expect(entries[5],['wrapGoal'])
  for(const f of entries.slice(6))expect(f,['createScene'])
  // No planner, presets, scene, sampler or product script is evaluated. Only execute the
  // isolated data definitions for the public population and the component names.
  const allowed=/^library\/(?:live-catalog|registry|volumes\/[a-z0-9_-]+\/entries)\.mjs$/
  function pure(file){
    assert.ok(allowed.test(file))
    graph[file].imports.forEach(pure)
  }
  pure(poolPath)
  assert.equal(graph[components].imports.length,0)
  await table.get(poolPath).evaluate({timeout:5000})
  await table.get(components).evaluate({timeout:1000})
  const list=Array.from(table.get(poolPath).namespace.records)
  const ids=list.map(r=>r.id)
  assert.ok(ids.length>=3&&ids.every(i=>typeof i==='string'&&!!i)&&new Set(ids).size===ids.length)
  assert.deepEqual([...table.get(components).namespace.available].sort(),engines)
  const identity=list.map(r=>[r.id,r.title??null,r.en??null,r.year??null]).sort((x,y)=>x[0]<y[0]?-1:x[0]>y[0]?1:0)
  const pool={count:ids.length,ids:sha(JSON.stringify(ids.slice().sort())),sourceOrder:sha(JSON.stringify(ids)),identity:sha(JSON.stringify(identity))}
  for(const [file,v] of Object.entries(graph)){
    v.imports.sort()
    assert.equal(sha(readSource(file)),v.hash,'source moved during reading')
  }
  const files=Object.fromEntries(Object.keys(graph).sort().map(k=>[k,graph[k]]))
  const content={format:'W-public-closure-v1',entries,pool,files}
  const digest=sha(canon(content))
  return {sources,manifest:{...content,digest}}
}
export function cli(){
  const argv=process.argv.slice(2)
  assert.ok(argv.length<=1&&(!argv.length||/^(?:--manifest|--json|--check=[a-f0-9]{64})$/.test(argv[0])),'only --manifest, --json or --check=<digest>')
  if(!vm.SourceTextModule){
    const child=spawnSync(process.execPath,['--experimental-vm-modules','--no-warnings',fileURLToPath(import.meta.url),...argv],
      {cwd:here,windowsHide:true,stdio:'inherit',env:{SystemRoot:process.env.SystemRoot},timeout:60000})
    process.exitCode=child.status??1
    return
  }
  return closure().then(({manifest:m})=>{
    if(argv[0]?.startsWith('--check='))assert.equal(argv[0].slice(8),m.digest,'candidate changed')
    if(argv[0]==='--json'){console.log(JSON.stringify(m,null,2));return}
    const out={closure:m.digest,files:Object.keys(m.files).length,engines:engines.length,pool:m.pool}
    if(argv[0]==='--manifest')out.artifact=save('public-closure',m)
    console.log(JSON.stringify(out,null,2))
  })
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{await cli()}catch(e){console.error('Closure refused:',String(e.message).slice(0,130));process.exitCode=1}
}
