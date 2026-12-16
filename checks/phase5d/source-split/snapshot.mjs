// Build two isolated trees from the public compiler's static dependencies only.
// The sole data intervention empties the localized evidence map in one copy.
import {join,posix} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {readFileSync,mkdirSync,writeFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
export const root=fileURLToPath(new URL('../../../',import.meta.url))
export const local=join(root,'.local/source-split')
export const sha=x=>createHash('sha256').update(x).digest('hex')
const digest=obj=>sha(JSON.stringify(obj))
const intervention='library/store-zh/facts.mjs'
const empty='export const facts=new Map()\n'
const entry='studio/forge/all.mjs'
const allow=p=>/^(?:fusion|library|production|studio\/forge)\/[a-z0-9_./-]+\.mjs$/i.test(p)&&!/(?:audit|bench|blind|hidden|checks|holdout|private|scratch|vault|\/tests?\/|\/\.)/i.test(p)
function graph(root){
  const files=new Map()
  function visit(file){
    assert.ok(allow(file)&&!file.includes('..'),'Unexpected dependency')
    if(files.has(file))return
    const source=readFileSync(join(root,file),'utf8')
    files.set(file,source)
    if(/\bimport\s*\(/.test(source))throw Error('Dynamic import in '+file)
    for(const match of source.matchAll(/(?:^|\n)\s*(?:import|export)\s+(?:[\w\s{},*]+\s+from\s*)?['"]([^'"]+)['"]/g)){
      const spec=match[1]
      assert.match(spec,/^\.\.?\//)
      visit(posix.normalize(posix.join(posix.dirname(file),spec)))
    }
  }
  visit(entry)
  return files
}
const manifest=files=>Object.fromEntries([...files].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([n,s])=>[n,sha(s)]))
function create(folder,files){
  for(const [f,source] of files){
    const path=join(folder,f)
    mkdirSync(join(folder,posix.dirname(f)),{recursive:true})
    if(!existsSync(path))writeFileSync(path,source,{flag:'wx'})
    assert.ok(readFileSync(path,'utf8')===source,'Snapshot mismatch: '+f)
  }
  assert.equal(digest(manifest(graph(folder))),digest(manifest(files)))
}
const load=(dir,file)=>import(pathToFileURL(join(dir,file)).href)
export async function snapshot(){
  const base=graph(root), original=manifest(base)
  assert.ok(base.has(intervention))
  const altered=new Map(base)
  altered.set(intervention,empty)
  const off=manifest(altered)
  const changed=Object.keys(original).filter(f=>original[f]!==off[f])
  assert.deepEqual(changed,[intervention])
  const fingerprint=digest(original)
  const folder=join(local,fingerprint)
  create(join(folder,'on'),base)
  create(join(folder,'off'),altered)
  const identity={fingerprint,entry,changed,offHash:digest(off),emptyHash:off[intervention],files:original}
  const info=join(folder,'manifest.json')
  if(!existsSync(info))writeFileSync(info,JSON.stringify(identity,null,2)+'\n',{flag:'wx'})
  assert.deepEqual(JSON.parse(readFileSync(info,'utf8')),identity)
  const fetchSide=async dir=>{
    const api=await load(dir,entry)
    const {records}=await load(dir,'library/live-catalog.mjs')
    const {localized,localizedWitness}=await load(dir,'library/store-zh/index.mjs')
    const {facts}=await load(dir,intervention)
    const {shortlist}=await load(dir,'fusion/weave/evidence.mjs')
    return {api,records,localized,localizedWitness,facts,shortlist,byId:new Map(records.map(r=>[r.id,r]))}
  }
  const full=await fetchSide(join(folder,'on'))
  const reduced=await fetchSide(join(folder,'off'))
  assert.equal(reduced.facts.size,0)
  assert.ok(full.facts.size>0)
  const live=await load(root,entry)
  const liveDigest=digest(live.profiles)
  assert.equal(digest(full.api.profiles),liveDigest,'Live profile drift')
  assert.deepEqual(full.api.profiles.map(r=>r.id),reduced.api.profiles.map(r=>r.id))
  assert.equal(digest(full.records),digest(reduced.records))
  const assertStable=()=>assert.equal(fingerprint,digest(manifest(graph(root))),'Compiler changed while measuring')
  assertStable()
  return {full,reduced,identity,assertStable,liveDigest,folder}
}
