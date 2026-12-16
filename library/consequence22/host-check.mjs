// Process-only preview using the actual options, evidence, enrich and intent
// functions. No write to the catalog or its source resolver. No proof overrides.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {createHash} from 'node:crypto'
import {candidates,reviewCandidates} from './index.mjs'
import {stamp} from '../actions/binding.mjs'
const file=path=>new URL(path,import.meta.url)
const input=path=>readFileSync(file(path),'utf8').replaceAll('\r\n','\n')
const base=new Map(JSON.parse(input('baseline.json')).items.map(([s,...prev])=>[s,prev]))
const hash=text=>createHash('sha256').update(text).digest('hex')
const catalog='../../fusion/weave/catalog.mjs',registry='../store-zh/index.mjs'
const limited=!process.argv.includes('--all')
const list=limited?candidates:reviewCandidates
const report=limited?'host-menu.json':'host.json'
const changes=new Map([
  [file(catalog).href,[
    "import {"+(limited?"candidates":"reviewCandidates")+" as offer22} from '../../library/consequence22/index.mjs'",
    'available[0]=enrich(r,available[0],businessChoices(r),0,source)',
    'available[0]=enrich(r,available[0],offer22(r),0,source)']],
  [file(registry).href,[
    "import {"+(limited?"consequenceWitness":"reviewWitness")+" as witness22} from '../consequence22/witness.mjs'",
    'export function localizedWitness(record,i,v){',
    String.raw`if(/^(?:zh|en)\.consequence22\./.test(v?.rule))return witness22(record,i,v)`]]
])
const simulated=[]
const hooks=registerHooks({load(url,context,next){
  const original=next(url,context)
  if(!changes.has(url))return original
  const text=Buffer.from(original.source).toString('utf8')
  if(text.includes('/consequence22/'))return original // already wired
  const [declaration,anchor,extra]=changes.get(url)
  assert.equal(text.split(anchor).length,2,'Host registration point changed. Recheck before preview.')
  simulated.push(url===file(catalog).href?'catalog':'registry')
  return {...original,source:declaration+'\n'+text.replace(anchor,anchor+'\n  '+extra)}
}})
const {byId}=await import(catalog)
const {localizedWitness}=await import(registry)
const {records}=await import('../live-catalog.mjs')
const {audit}=await import('../../fusion/weave/evidence.mjs')
const {decisionScope}=await import('../../studio/forge/intent.mjs')
hooks.deregister()
const counts=xs=>Object.fromEntries([...new Set(xs)].sort().map(k=>[k,xs.filter(x=>x===k).length]))
const rows=[]
let drift=0,replaced=0
for(const r of records){
  const id=stamp(r),[was,wasStrong,keys]=base.get(id)
  const row=byId.get(r.id),items=row.available[0],current=items[0]
  const match=x=>/^(zh|en)\.consequence22\./.test(x?.rule)
  const prior=items.filter(v=>!match(v)).map(v=>v.key)
  const changedSinceCapture=JSON.stringify(prior)!==JSON.stringify(keys)
  if(changedSinceCapture)drift++
  assert.ok(!row.available.slice(1).flat().some(match))
  if(keys.some(k=>!items.some(v=>v.key===k)))replaced++
  for(const v of list(r)){
    const bound=localizedWitness(r,0,v),key=v.engine+'.'+v.pattern
    assert.deepEqual(bound,v.witness.words,'Source words not recognized by host')
    assert.ok(!keys.includes(key))
    const proof=audit(r,0,{key,mode:'rule',...v})
    const index=items.findIndex(i=>i.rule===v.rule)
    if(index>=0){
      assert.equal(items[index].key,key)
      assert.equal(items[index].proof.decision,proof.decision)
      assert.equal(items.filter(i=>i.key===key).length,1)
    }
    const kind=index<0?'omitted':decisionScope(row,items[index]).kind
    const head=current?decisionScope(row,current).kind:'empty'
    const added=['core','part'].includes(kind)
    rows.push({stamp:id,rule:v.rule,key,was,wasStrong:!!wasStrong,changedSinceCapture,
      check:proof.decision,issue:proof.issue||'',position:index+1,kind,head,
      first:index===0,firstMeaningful:!wasStrong&&added,
      firstMeaningfulHead:!wasStrong&&added&&index===0})
  }
}
const exported=JSON.parse(input('coverage.json')).added
assert.equal(rows.length,limited?JSON.parse(input('coverage.json')).menu.links:exported.links)
const summary={records:records.length,claims:rows.length,verified:rows.length,
  decisions:counts(rows.map(x=>x.check)),scope:counts(rows.map(x=>x.kind)),
  first:rows.filter(x=>x.first).length,oldStrongHeadChanged:rows.filter(x=>x.first&&['core','part','dossier'].includes(x.was)).length,
  originalNoStrong:rows.filter(x=>x.was==='analogy'&&!x.wasStrong).length,
  firstMeaningful:rows.filter(x=>x.firstMeaningful).length,firstMeaningfulHead:rows.filter(x=>x.firstMeaningfulHead).length,
  omitted:rows.filter(x=>!x.position).length,drift,replaced}
const paths=[catalog,registry,'../../fusion/weave/evidence.mjs','../../studio/forge/intent.mjs','./index.mjs','./witness.mjs','./spans.mjs','./relations.mjs']
const output={entry:limited?'candidates':'reviewCandidates',note:'当前进程使用宿主原判据计算。先验比较固定于本组接入前的 A 菜单。位置从 1 起，0 表示未进入菜单。',hashes:Object.fromEntries(paths.map(p=>[p,hash(input(p))])),simulated:simulated.sort(),summary,rows}
console.log('process-only wiring',simulated,JSON.stringify(summary))
if(process.argv.includes('--write'))writeFileSync(file(report),JSON.stringify(output,null,2)+'\n')
else{
  const last=JSON.parse(input(report))
  console.log('same source versions',JSON.stringify(output.hashes)===JSON.stringify(last.hashes))
  assert.deepEqual(output.rows,last.rows)
  assert.deepEqual(output.summary,last.summary)
}
