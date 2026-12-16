// Offline review only. Store text is data. This script does not run build.mjs or write product files.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { records } from '../../../library/live-catalog.mjs'
import { matches } from '../../../library/semantics/extract.mjs'
import { pairs } from './pairs.mjs'
import { probe } from './probe.mjs'
import { simulate } from './signals.mjs'
import { count, checkMarks, challenge } from './challenge.mjs'

const args = process.argv.slice(2)
for(const arg of args)assert.ok(['--start','--strict','--save','--probe','--capture'].includes(arg)||/^--snapshot=[a-f0-9]{16}$/.test(arg),arg)
const snapshot=args.find(a=>a.startsWith('--snapshot='))?.slice(11)
assert.ok(args.filter(a=>a==='--start'||a==='--capture'||a.startsWith('--snapshot=')).length<=1)
const original = args.includes('--start')
const here = name=>new URL(name,import.meta.url)
const root = name=>here('../../../'+name)
const local = name=>root('.local/zh-challenge/'+name)
const data = url=>JSON.parse(readFileSync(url,'utf8'))
const sha = v=>createHash('sha256').update(v).digest('hex')
const base = data(here('lock.json'))
const path = name=>original?local('start/'+name):snapshot?local('copies/'+snapshot+'/'+name):root((name==='review.json'?'.local/':'library/')+'store-zh/'+name)
const fingerprints = ()=>({
  ...(existsSync(path('scope.mjs'))?{'scope.mjs':sha(readFileSync(path('scope.mjs')))}:{}),
  ...(existsSync(path('qualify.mjs'))?{'qualify.mjs':sha(readFileSync(path('qualify.mjs')))}:{}),
  ...Object.fromEntries(Object.keys(base.frozen).map(n=>[n,sha(readFileSync(path(n)))])),
  ...Object.fromEntries(['lock.json','cases.txt','decisions.txt','challenge.mjs','audit.mjs','signals.mjs','probe.mjs','pairs.mjs','recheck.txt'].map(n=>[n,sha(readFileSync(here(n)))])),
  ...Object.fromEntries(['semantics/extract.mjs','live-catalog.mjs'].map(n=>[n,sha(readFileSync(root('library/'+n)))]))
})
const version = {time:new Date().toISOString(),mode:original?'start':snapshot||'current',
  git:execFileSync('git',['rev-parse','HEAD'],{cwd:fileURLToPath(root('')),encoding:'utf8'}).trim(),
  node:process.version,sha256:fingerprints()}
const files=Object.keys(base.frozen)
if(version.sha256['qualify.mjs'])files.push('qualify.mjs')
if(version.sha256['scope.mjs'])files.push('scope.mjs')
const token=sha(files.map(n=>version.sha256[n]).join(':')).slice(0,16)
if(snapshot)assert.equal(token,snapshot,'Source snapshot changed')
version.token=token
const diff = Object.keys(base.frozen).filter(k=>base.frozen[k]!==version.sha256[k])
if(version.sha256['qualify.mjs'])diff.push('qualify.mjs')
if(version.sha256['scope.mjs'])diff.push('scope.mjs')
if(original)assert.deepEqual(diff,[],'Snapshot hash changed')
const { sourceMarks }=await import(path('extract.mjs'))
const rules=await import(path('rules.mjs'))
const vocabularyUnchanged=sha(JSON.stringify([rules.moves,rules.rhythm]))==='00964c9114ef8e3f3c443be13aef006ffe4a39030748c26984a7cf1d9a3194fa'
const { facts }=await import(path('facts.mjs'))
const { localized }=await import(path('index.mjs'))
const notes=readFileSync(here('decisions.txt'),'utf8').trim().split(/\r?\n/)
assert.equal(notes.length,base.rows.length)
const reassessed=new Map()
for(const line of readFileSync(here('recheck.txt'),'utf8').trim().split(/\r?\n/)){
  const [n,name,at,size,v,...why]=line.split(' ')
  const parent=base.rows[n-1].marks.find(m=>m[0]===name)
  assert.ok(parent)
  const signature=[n,name,at,size,parent[3]].join('/')
  assert.ok(!reassessed.has(signature))
  reassessed.set(signature,{check:v,note:why.join(' ')})
}
const catalog=new Map(records.map(r=>[sha(r.id),r]))
const roleKey=x=>x.ref+'-'+x.i
const initial=new Set(base.rows.map(roleKey))
assert.equal(initial.size,base.rows.length)
assert.ok(base.controls.every(x=>!base.rows.some(y=>y.digest===x.digest||x.ref===y.ref)))
const review=data(path('review.json')).filter(x=>x.kind!=='pass')
const report=new Map(review.map(r=>[sha(r.id)+'-'+r.i,r]))
assert.equal(review.length,report.size)
const added=review.filter(r=>!initial.has(sha(r.id)+'-'+r.i)).map(r=>({
  ref:sha(r.id),i:r.i,kind:r.kind,status:r.status,marks:[]}))
const sources=new Map()
function readSource(lang,id){
  assert.ok(Number.isSafeInteger(id)&&id>0)
  const file=lang+'-'+id+'.json'
  const z=data(root('.local/semantics/'+file))
  assert.ok(z.lang===lang&&z.id===id&&z.name?.trim()&&typeof z.summary==='string'&&typeof z.description==='string',file)
  assert.equal(sha([z.name,z.summary,z.description].join('\n')),z.digest,file)
  return z
}
function source(ref){
  if(sources.has(ref))return sources.get(ref)
  const r=catalog.get(ref)
  assert.ok(r,'Catalog identity changed')
  const z=readSource('schinese',r.steamId)
  const mode=matches(r,z)?'direct':'linked'
  if(mode==='linked')assert.ok(matches(r,readSource('english',r.steamId)),'Identity mismatch')
  const text=z.summary+'\n'+z.description
  assert.ok((text.match(/[\u4e00-\u9fff]/g)||[]).length>=40,'ineligible Chinese description')
  const raw=sourceMarks(text)
  checkMarks(text,raw,rules)
  const row=facts.get(r.steamId)
  const serialize=m=>m.strength===undefined?[m.name,m.at,m.size,m.priority]
    :[m.name,m.at,m.size,m.priority,m.strength,rules.anchors(text.slice(m.at,m.at+m.size))]
  const aligned=raw.length?row?.[0]===rules.bind(r)&&row?.[1]===z.digest&&
    JSON.stringify(row?.[2])===JSON.stringify(raw.map(serialize)):!row
  const indexed=localized(r)
  const info={r,z,text,mode,raw,aligned,indexed}
  sources.set(ref,info)
  return info
}
function inspect(slot,idx,group){
  const {r,z,text,mode,raw,aligned,indexed}=source(slot.ref)
  if(slot.digest)assert.equal(z.digest,slot.digest,'Changed store text: re-review required')
  let verdicts='',note=''
  if(group==='H'){
    const [n,names,v,...why]=notes[idx].split(' ')
    assert.equal(+n,idx+1)
    assert.equal(names,slot.marks.map(a=>a[0]).join('/'))
    assert.equal(v.length,slot.marks.length)
    assert.match(v,/^[DXRQ]+$/)
    verdicts=v
    note=why.join(' ')
  }
  const isPlay=slot.i===0
  const rows=raw.filter(x=>x.role===slot.i)
  const published=indexed[isPlay?'play':'touch']
  const marks=rows.map(({name,at,size,priority,strength=2})=>{
    const [key,cue]=(isPlay?rules.moves:rules.rhythm)[name]
    const pos=slot.marks.findIndex(([n,a,s,k])=>n===name&&a===at&&s===size&&k===key)
    const reviewed=group==='H'?reassessed.get([idx+1,name,at,size,key].join('/')):null
    const publishedMark=published.find(p=>p.rule==='zh.'+name)
    const words=publishedMark?.witness?.words
    const match=publishedMark?.store?.evidence?.some(e=>e.at===at&&e.size===size)
      &&publishedMark.store.digest===z.digest
      &&publishedMark.confidence===(strength===2?'strong':'partial')
      &&(!words||words.every(w=>w&&text.slice(at,at+size).includes(w)))
      &&key===(isPlay?publishedMark.engine+'.'+publishedMark.pattern:publishedMark.feel+'.'+publishedMark.tempo)
    return {name,at,size,key,cue,priority,strength,recheck:reviewed?.note,check:!vocabularyUnchanged?'U':pos<0?(reviewed?.check||'U'):group==='control'?'P':verdicts[pos],
      sameSpan:pos>=0,published:!!match,confidence:publishedMark?.confidence,witnessCount:words?.length,
      // Raw context never leaves the local evidence directory.
      context:text.slice(Math.max(at-52,0),at)+'【'+text.slice(at,at+size)+'】'+text.slice(at+size,at+size+55)}
  })
  const logged=report.get(roleKey(slot))
  const current=logged?marks.find(m=>m.name===logged.code&&m.key===logged.key):undefined
  const old=slot.marks.map(([name,at,size,key],j)=>({name,at,size,key,check:group==='control'?'P':verdicts[j],
    retained:marks.some(m=>m.name===name&&m.at===at&&m.size===size&&m.key===key),
    sameRule:marks.some(m=>m.name===name&&m.key===key)}))
  return {group,n:idx+1,role:isPlay?'play':'touch',source:'schinese-'+r.steamId+'.json',mode,digest:z.digest,
    h:slot.kind,startStatus:slot.status,logStatus:logged?.status,logCode:logged?.code,logVerdict:current?.check,
    logMatched:!!current,publishedAligned:aligned&&published.length===marks.length&&marks.every(m=>m.published),
    old,marks,first:marks[0]?.check||'-',note}
}
const audit=base.rows.map((s,i)=>inspect(s,i,'H'))
const controls=base.controls.map((s,i)=>inspect(s,i,'control'))
const extra=added.map((s,i)=>inspect(s,i,'new'))
const all=[...audit,...extra,...controls]
const current=[...audit,...extra]
const perturb=pairs(sourceMarks)
const synthetic=challenge(sourceMarks,rules)
const rawByDigest=new Map([...sources.values()].map(s=>[s.z.digest,s.text]))
const trial=simulate(audit,controls,synthetic.examples,c=>rawByDigest.get(c.digest))
const side=args.includes('--probe')&&original?await probe(rawByDigest,audit,controls,synthetic.examples,root('library/store-zh/qualify.mjs')):null
if(args.includes('--probe'))assert.ok(side,'Use --start --probe with a live qualify.mjs')
const initialCheck=a=>a.old[0].check
const signature=a=>a.source+'#'+a.role
const stratify=(arr,by,what)=>Object.fromEntries(Object.entries(Object.groupBy(arr,by)).map(([k,v])=>[k,count(v,what)]))
const noIndex=all.filter(a=>!a.publishedAligned).map(signature)
const noLog=current.filter(a=>a.logCode&&!a.logMatched).map(signature)
const ctrlMissing=controls.filter(a=>!a.old[0].sameRule).map(a=>a.old[0].name)
const stats={
  sources:sources.size,identity:count([...sources.values()],a=>a.mode),
  baseline:{slots:audit.length,titles:new Set(audit.map(a=>a.source)).size,
    byKind:stratify(audit,a=>a.h,initialCheck),byRole:stratify(audit,a=>a.role,initialCheck),
    byStatus:stratify(audit,a=>a.startStatus,initialCheck),
    first:count(audit,initialCheck),all:count(audit.flatMap(a=>a.old),a=>a.check),
    reasons:count(audit.filter(a=>initialCheck(a)==='X'),a=>a.note.split(' ')[0]),
    otherClear:audit.filter(a=>initialCheck(a)!=='D'&&a.old.some(m=>m.check==='D')).map(a=>a.n)},
  current:{review:review.length,added:extra.length,first:count(audit,a=>a.first),
    firstByGrade:stratify(audit,a=>a.marks[0]?.strength||0,a=>a.first),
    transitions:stratify(audit,initialCheck,a=>a.first),
    emptyWitness:count(audit.flatMap(a=>a.marks).filter(m=>m.witnessCount===0),m=>m.name),
    all:count(audit.flatMap(a=>a.marks),a=>a.check),byStrength:stratify(audit.flatMap(a=>a.marks),m=>m.strength,m=>m.check),recorded:count(current,a=>a.logCode?(a.logVerdict||'stale'):'absent'),
    stillX:audit.filter(a=>a.marks.some(m=>m.check==='X')).map(a=>a.n),
    oldSpansKept:count(audit.flatMap(a=>a.old).filter(a=>a.retained),a=>a.check),
    activeNoLog:current.filter(a=>a.marks.length&&!a.logCode).length,noIndex,noLog,
    changedMeaningPossible:!vocabularyUnchanged},
  realPositive:{n:controls.length,titles:new Set(controls.map(a=>a.source)).size,
    sameRule:controls.length-ctrlMissing.length,strong:controls.filter(a=>a.marks.some(m=>m.name===a.old[0].name&&m.key===a.old[0].key&&m.strength===2)).length,exact:controls.filter(a=>a.old[0].retained).length,ctrlMissing},
  synthetic:synthetic.summary,paired:perturb.summary,diagnostic:trial.summary,isolatedGrade:side?.summary
}
if(!diff.length){
  assert.ok(!noIndex.length&&!noLog.length&&!extra.length&&review.length===base.rows.length)
  assert.ok(audit.every(a=>a.logVerdict===a.first&&a.logCode===a.marks[0].name&&a.old.length===a.marks.length&&a.old.every(m=>m.retained)))
  assert.ok(!ctrlMissing.length)
}
assert.deepEqual(fingerprints(),version.sha256,'Concurrent change detected. Run again.')
if(args.includes('--capture')){
  const folder=local('copies/'+token+'/')
  mkdirSync(folder,{recursive:true})
  for(const name of files){
    const output=new URL(name,folder)
    const bytes=readFileSync(path(name))
    assert.equal(sha(bytes),version.sha256[name])
    if(!existsSync(output))writeFileSync(output,bytes,{flag:'wx'})
    assert.equal(sha(readFileSync(output)),version.sha256[name])
  }
}
console.log(JSON.stringify({at:version.time,version:version.mode,token,changed:diff,...stats},null,2))
if(args.includes('--save')){
  const name=version.mode+'-'+version.time.replaceAll(/[:.]/g,'-')+'.json'
  mkdirSync(local('runs'),{recursive:true})
  writeFileSync(local('runs/'+name),JSON.stringify({version,diff,stats,audit,controls,extra,trial,side,perturb,synthetic:synthetic.examples},null,2)+'\n',{flag:'wx'})
  console.log('Local evidence .local/zh-challenge/runs/'+name)
}
if(args.includes('--strict')){
  const anchored=new Set(perturb.trials.filter(t=>t.frame==='直接'&&t.level).map(t=>t.name))
  const violated=perturb.summary.skipped.length||perturb.trials.some(t=>anchored.has(t.name)&&Boolean(t.level)!==(t.kind==='positive'))
    ||synthetic.examples.some(s=>!['suppressed','retained','outside'].includes(s.result))
    ||!vocabularyUnchanged||synthetic.summary.uncovered.length||ctrlMissing.length||noIndex.length||noLog.length||extra.length||stats.current.stillX.length
    ||audit.some(a=>a.old[0].check==='D'&&!a.marks.length)
    ||audit.some(a=>a.marks.some(m=>m.check==='U'||m.check==='R'))
  if(violated)process.exitCode=1
}
