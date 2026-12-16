// No access to either benchmark vault. Copy only public code verified by the published checksums.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {dirname,resolve,join,sep} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
export const here=dirname(fileURLToPath(import.meta.url)),root=resolve(here,'../../..')
export const scratch=join(root,'.local','bench-extra'),base=join(scratch,'H')
const spec=join(root,'checks/phase5d/benchmark'),cache=join(scratch,'lib')
const sha=buf=>createHash('sha256').update(buf).digest('hex')
const read=path=>{assert.equal(fs.realpathSync(path),resolve(path));return fs.readFileSync(path)}
function put(p,x){
  assert(p.startsWith(scratch+sep)||p.startsWith(here+sep))
  fs.mkdirSync(dirname(p),{recursive:true})
  assert.equal(fs.realpathSync(dirname(p)),dirname(p))
  if(!fs.existsSync(p))fs.writeFileSync(p,x,{flag:'wx'})
  assert(read(p).equals(Buffer.from(x)))
}
export function record(file,data){
  assert(/^[a-z0-9-]+\.(json|md)$/.test(file))
  if(process.argv.includes('--record'))put(join(here,file),typeof data==='string'?data:JSON.stringify(data,null,2)+'\n')
}
const saved=JSON.parse(read(join(spec,'method.json')))
assert.equal(saved.method,'6c45f1ffdec05f3273aff0ff4bef7187f85c55784af483fcb9667d6207f0624d')
export const rehearsal=JSON.parse(read(join(spec,'rehearsal.json')))
assert.equal(rehearsal.cases,126)
for(const [p,expected] of Object.entries(saved.record.scripts)){
  assert(/^[A-Za-z.0-9-]+$/.test(p))
  const buf=read(join(spec,p))
  assert.equal(sha(buf),expected)
  if(['worker','lane','bundle','paths','summary','pipeline','screen','privacy'].includes(p.split('.')[0]))
    put(join(cache,p),p==='paths.mjs'?buf.toString().replace("'bench-next'","'bench-extra'"):buf)
  if(p==='rehearse.mjs'){
    // Use the exact published formula. Do not load or execute the original rehearsal main.
    const s=buf.toString(),a=s.indexOf('const fixture='),b=s.indexOf('function legacyProbe(')
    assert(a>0&&b>a)
    put(join(cache,'recipe.mjs'),'export '+s.slice(a,b))
  }
}
export const load=name=>import(pathToFileURL(join(cache,name+'.mjs')).href)
const {pinned,verifyH,digest}=await load('paths')
assert.equal(digest(saved.record),saved.method)
export const files=pinned()
export function stage(dir){
  for(const [rel,expected] of Object.entries(files)){
    const bytes=read(join(root,'.local/weave/frozen-h',rel))
    assert.equal(sha(bytes),expected)
    put(join(dir,rel),bytes)
  }
}
stage(base)
assert.equal(digest(verifyH()),saved.record.H)
export function fake(dir,engine,code){
  assert(/^[a-z]+$/.test(engine))
  const key='production/forge/'+engine+'/index.mjs'
  assert(!Object.hasOwn(files,key))
  put(join(dir,key),code)
  return {[key]:sha(code)}
}
