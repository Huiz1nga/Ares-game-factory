// 可独立复算的演练和资料检查。启动服务、网上复核均不属于本命令。
import {strict as assert} from 'node:assert'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {compareInputs,compareTapes,unpack} from './index.mjs'
import {factories,plan,branch,tapes} from './examples.mjs'
import {createScene as drive} from '../../../production/forge/drive/index.mjs'
import {createSearch} from '../verified-search/complete/index.mjs'
const local=file=>new URL(file,import.meta.url)
const read=file=>readFileSync(local(file),'utf8').replaceAll('\r\n','\n')
const sha=file=>createHash('sha256').update(read(file)).digest('hex')
const json=file=>JSON.parse(read(file))
const records=json('records.json').records,proof=json('proof.json'),sources=json('sources.json')
const prior=['transfer-controls','decision-inputs15','causal-replay16','roster17','choices18'].flatMap(d=>json('../'+d+'/records.json').records)
const seen=new Set(json('../verified-search/complete/catalog.json').entries.concat(prior).map(x=>x.repo.toLowerCase()))
const before=createSearch({version:1,records:prior}).summary,after=createSearch({version:1,records:prior.concat(records)}).summary
assert.deepEqual([seen.size,before.repos,after.repos,after.entries-before.entries],[479,479,482,5])
assert.equal(proof.length,3)
assert.equal(records.length,3)
const links=new Set()
for(const [i,p] of proof.entries()){
  const rec=records[i]
  assert.ok(!seen.has(rec.repo.toLowerCase()))
  seen.add(rec.repo.toLowerCase())
  for(const field of ['repo','commit','tree','by','committed','author','commitUrl'])assert.deepEqual(rec[field],p[field])
  assert.match(p.commit,/^[a-f0-9]{40}$/)
  assert.equal(p.commitUrl,'https://github.com/'+p.repo+'/commit/'+p.commit)
  assert.equal(rec.license,i===1?'MIT OR Apache-2.0':'MIT')
  assert.ok(rec.licenseScope&&rec.licenseProof.path.startsWith('LICENSE'))
  const evidence=[rec.licenseProof,...rec.evidence,...rec.lessons.flatMap(l=>l.files)]
  for(const l of rec.lessons){
    assert.ok(l.parameter&&l.boundary&&l.risk&&l.experiment&&l.principle)
    assert.ok(l.files[0].links.includes(l.url)&&l.files[0].blob===l.blob&&l.files[0].path===l.path)
  }
  assert.equal(new Set(evidence.map(e=>e.path)).size,p.files.length)
  for(const {links:lines,...file} of evidence){
    assert.deepEqual(file,p.files.find(x=>x.path===file.path))
    assert.equal(file.url,'https://github.com/'+p.repo+'/blob/'+p.commit+'/'+file.path)
    assert.match(file.sha256,/^[0-9a-f]{64}$/)
    assert.match(file.blob,/^[0-9a-f]{40}$/)
    for(const link of lines){
      assert.ok(link.startsWith(file.url+'#L'))
      const [start,end=start]=link.slice(file.url.length+2).split('-L').map(Number)
      assert.ok(1<=start&&start<=end&&end<=file.lines)
      links.add(link)
    }
  }
}
assert.equal(sources.x.accepted,0)
assert.equal(sources.official.length,2)
const sourceStats={before,after,fixedTexts:proof.flatMap(x=>x.files).length,locations:links.size,verifiedX:sources.x.accepted}
const sessions={}
for(const name of ['roster','pulse']){
  const p=plan(name)
  sessions[name]=p.edits.map(edit=>{
    const b=branch(p,edit),input=tapes(p,b)
    assert.deepEqual(compareTapes(factories[name],input.left,input.right),b.report)
    return {variant:edit.name,edit:{tick:edit.tick,mask:edit.mask},report:b.report}
  })
}
const c={engine:'drive',seed:808,pattern:'switch',world:'dusk',target:3,difficulty:'normal',feel:'flow'}
const a=new Uint8Array(360),b=a.slice()
b[9]=2
const extension=[{key:'offRoad',unit:'布尔'},{key:'offset',unit:'米',kind:'response',epsilon:.05}]
const driving=compareInputs(drive,c,a,b,{extra:extension})
const driveChanges=[a,b].map(masks=>{
  const run=drive(c)
  const changes=[]
  let prior=run.snapshot()
  for(let i=0;i<masks.length;i++){
    run.step(1/60,unpack(masks[i]))
    const next=run.snapshot()
    if(next.status!==prior.status||next.offRoad!==prior.offRoad)changes.push({tick:i+1,status:next.status,offRoad:next.offRoad})
    prior=next
  }
  return changes
})
const checkGrid=[]
for(const engine of ['roster','pulse'])for(const seed of [1,2,3,4,5,6,9999])
  for(const feel of ['flow','snap','weight'])for(const difficulty of ['easy','normal','hard']){
    const {report:r}=branch(plan(engine,seed,feel,difficulty))
    const cost=engine==='roster'?'hearts':'lives'
    assert.equal(r.state,'outcome');assert.equal(r.singleEdit,true)
    const row=[engine,seed,feel,difficulty,r.firstInput.tick,r.firstOutcome.tick,r.firstOutcome.verifiedAt,
      r.firstCostAligned.tick,r.final.a.score-r.final.b.score,r.final.a[cost]-r.final.b[cost]]
    assert.deepEqual(row.slice(-2),[1,1])
    checkGrid.push(row)
  }
const gridFields=['engine','seed','feel','difficulty','inputTick','effectTick','verifiedAt','rawCostTick','pointAminusB','heartsAminusB']
const evidenceFiles=['proof.json','records.json','sources.json','index.mjs','examples.mjs','index.test.mjs',
 ...['roster','pulse','drive'].map(d=>'../../../production/forge/'+d+'/index.mjs')]
const hashes=Object.fromEntries(evidenceFiles.map(p=>[p,sha(p)]))
const artifact={sourceStats,sha256LF:hashes,sessions,driving,driveChanges,gridFields,checkGrid}
function seal(path,obj){
  const text=JSON.stringify(obj,null,2)+'\n'
  if(process.argv.includes('--capture'))writeFileSync(local(path),text,{flag:'wx'})
  else assert.ok(read(path)===text,path+' 与本次复算不一致。请先核对脚本、引擎和库版本。')
}
for(const engine of ['roster','pulse']){
  const p=plan(engine)
  seal(engine+'.inputs.json',tapes(p,branch(p)))
}
seal('verification.json',artifact)
console.log(JSON.stringify({sourceStats,grid:checkGrid.length,driveChanges},null,2))
for(const [k,variants] of Object.entries(sessions)){
  for(const {variant,report:r} of variants)console.log(k,variant,r.state,'input',r.firstInput?.tick??'-','result',r.firstOutcome?.tick??'-','verified',r.firstOutcome?.verifiedAt??'-','cost',r.firstCostAligned?.tick??'-')
}
