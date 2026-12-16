// Compare two local versions. No benchmark, held-out files, product builds or network.
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {count} from './challenge.mjs'
import {records} from '../../../library/live-catalog.mjs'
import {createHash} from 'node:crypto'
const root=new URL('../../../',import.meta.url)
const file=rel=>new URL(rel,root)
const read=rel=>JSON.parse(readFileSync(file(rel),'utf8'))
const previous='ef88bb720ee5f908'
const latest=process.argv.includes('--current')?'current':'6b96ce25edda37a3'
function run(token){
  const args=token==='current'?['--capture']:['--snapshot='+token]
  const log=execFileSync(process.execPath,['checks/phase5d/zh-challenge/audit.mjs',...args,'--save'],
    {cwd:fileURLToPath(root),encoding:'utf8'})
  const rel=log.trim().split(/\r?\n/).at(-1).replace('Local evidence ','')
  assert.match(rel,/^\.local\/zh-challenge\/runs\/[a-z0-9.TZ-]+\.json$/)
  const evidence=read(rel)
  assert.ok(!evidence.stats.current.noIndex.length,'facts and live extraction do not match')
  return {...evidence,rel}
}
const prev=run(previous),now=run(latest)
assert.equal(prev.audit.length,now.audit.length)
const {sourceMarks}=await import(file('.local/zh-challenge/copies/'+now.version.token+'/extract.mjs'))
const {localized,localizedWitness}=await import(file('.local/zh-challenge/copies/'+now.version.token+'/index.mjs'))
const recByRef=new Map(records.map(rec=>[createHash('sha256').update(rec.id).digest('hex'),rec]))
const lock=read('checks/phase5d/zh-challenge/lock.json')
const strong=row=>row.marks[0]?.strength===2
const witness={checks:0,words:0,empty:[],missingInText:[]}
for(const a of now.audit.filter(strong)){
  const s=lock.rows[a.n-1]
  const rec=recByRef.get(s.ref)
  const item=localized(rec)[a.role][0]
  const mark=a.marks[0]
  assert.equal(item.rule,'zh.'+mark.name)
  assert.equal(item.confidence,'strong')
  const words=localizedWitness(rec,s.i,item)
  assert.deepEqual(words,item.witness.words)
  const z=read('.local/semantics/'+a.source)
  const exact=(z.summary+'\n'+z.description).slice(mark.at,mark.at+mark.size)
  assert.equal(s.digest,z.digest)
  assert.equal(item.store.digest,z.digest)
  witness.checks++
  if(!words.length)witness.empty.push(a.n)
  witness.words+=words.length
  if(words.some(w=>!w||!exact.includes(w)))witness.missingInText.push(a.n)
}
const point=m=>m?[m.name,m.at,m.size,m.strength,m.check]:null
const movement=[],strengthChanges=[],nextChoices=[]
for(const [i,a] of now.audit.entries()){
  const old=prev.audit[i]
  assert.deepEqual([a.source,a.digest,a.role],[old.source,old.digest,old.role])
  const one=old.marks[0],two=a.marks[0]
  if(strong(old)!==strong(a))strengthChanges.push([a.n,point(one),point(two)])
  if(one&&two&&(one.at!==two.at||one.size!==two.size||one.name!==two.name)){
    movement.push([a.n,point(one),point(two)])
    // Counterfactual only. Replacing the selected text with stops is NOT a new genuine hit.
    // This tests whether lowering just one clause can surface another one with the same name.
    if(one.name!==two.name||!strong(a))continue
    const src=read('.local/semantics/'+a.source)
    let text=src.summary+'\n'+src.description
    const chain=[]
    for(let j=0;j<5;j++){
      const hit=sourceMarks(text).find(m=>m.name===two.name)
      if(!hit)break
      const {at,size,strength}=hit
      chain.push([at,size,strength])
      text=text.slice(0,at)+'。'.repeat(size)+text.slice(at+size)
    }
    nextChoices.push({n:a.n,name:two.name,masked:chain})
  }
}
// Matched clauses have exactly the same instruction. Only prior scope changes.
const contrasts=[
  ['town','你只能画道路，不能摆放建筑。','你可以画道路，也能在空地摆放住宅。','继续建设你的城市，让车辆顺利通行。'],
  ['food','你只负责送餐，不能下厨。','你既能烹饪美食，也能送餐。','继续经营餐厅，完成订单。'],
  ['buildDeck','玩家无法自行替换任何卡牌。','玩家可以自由选牌换牌。','开启旅程，构筑卡组。']
].map(([name,limited,full,suffix])=>{
  const levels=[limited,full].map(prefix=>{
    const hit=sourceMarks(prefix+suffix).find(m=>m.name===name)
    return hit?[hit.strength,hit.at>=prefix.length]:[0,null]
  })
  return {name,limited,full,suffix,levels}
})
const frames=now.perturb.trials
const allowed=new Set(frames.filter(t=>t.frame==='直接'&&t.level).map(t=>t.name))
const supported=frames.filter(t=>allowed.has(t.name))
function frameSummary(kind){
  const set=supported.filter(t=>t.kind===kind)
  return {total:set.length,byLevel:count(set,x=>x.level)}
}
const selected=now.audit.filter(strong)
const first=selected.map(a=>[a.n,a.role,...point(a.marks[0]),a.marks[0].witnessCount])
const byGrade=rows=>count(rows.filter(strong),r=>r.first)
const result={
  previous:{token:previous,first:byGrade(prev.audit),evidence:prev.rel},
  current:{token:now.version.token,sha:now.version.sha256,at:now.version.time,evidence:now.rel,
    first:byGrade(now.audit),allStrong:now.stats.current.byStrength[2],
    roles:count(selected,a=>a.role),weakOrEmpty:count(now.audit.filter(a=>!strong(a)),a=>a.marks.length?'weak':'empty'),
    unreviewed:now.audit.flatMap(a=>a.marks.filter(m=>m.check==='U').map(m=>[a.n,point(m)])),
    newlyLoggedToReview:now.extra.length,notInCurrentMarks:now.stats.current.noLog.length,
    controls:now.stats.realPositive},
  movement,strengthChanges,nextChoices,contrasts,witness,
  singleSentence:now.stats.synthetic.byResult,syntheticStrong:now.stats.synthetic.strongPositives,
  paired:{...now.stats.paired,positive:frameSummary('positive'),negative:frameSummary('negative')},
  strongColumns:['slot','role','code','at','size','strength','judgment','witnessCount'],first
}
console.log(JSON.stringify(result,null,2))
if(process.argv.includes('--strict')&&(witness.missingInText.length||result.current.unreviewed.length||now.extra.length||selected.some(a=>a.first!=='D')||
    result.paired.skipped.length||supported.some(t=>Boolean(t.level)!==(t.kind==='positive'))||
    contrasts.some(c=>c.levels[0][0]===2||c.levels[1][0]!==2)||
    now.synthetic.some(t=>!['retained','outside','suppressed'].includes(t.result))||now.stats.realPositive.ctrlMissing.length))process.exitCode=1
