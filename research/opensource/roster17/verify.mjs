import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {replay,options,take,start,scenarios} from './model.mjs'
import {createSearch} from '../verified-search/complete/index.mjs'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8').replaceAll('\r\n','\n')
const json=f=>JSON.parse(read(f))
const sha=f=>createHash('sha256').update(read(f)).digest('hex')
const pins={
  'proof-t.json':'babce77865c784182be574131630b1ca5a9ee75ab23f1c50ef5d0f873215e3d2',
  'proof-f.json':'63307b7ea46ea6e398ad9f0030640aeda402a09d136e6cd158716f9a14b9b379',
  '../causal-replay16/records.json':'b809e6d7ee6018fa5ac893110b3f57eacfe2239052af4c8e5d82e1cd7cc0374e',
  '../verified-search/complete/catalog.json':'04dfdcc6f305451c8de5f97c4be71dec37040edc0f0cfca2be071477e5d32ec7',
  '../transfer-controls/records.json':'00ec327dc18753fbe901d3b4014e55284c2ea5322860742fe922c399ba9c9a94',
  '../decision-inputs15/records.json':'d37ac67e38093d7ac321e8c2932788bad940552aa8be4caa97caa2fcffd31d31'
}
for(const [f,value] of Object.entries(pins))assert.equal(sha(f),value,f)
const sources=['t','f'].map(k=>json('proof-'+k+'.json'))
const patch=json('records.json')
const screened=json('candidates.json')
const prior=['transfer-controls','decision-inputs15','causal-replay16'].flatMap(d=>json('../'+d+'/records.json').records)
const preview=records=>createSearch({version:1,records}).summary
const before=preview(prior),after=preview([...prior,...patch.records])
const known=new Set(json('../verified-search/complete/catalog.json').entries.concat(prior).map(p=>p.repo.toLowerCase()))
assert.equal(known.size,475)
assert.equal(before.repos,475)
assert.equal(after.repos,477)
assert.equal(before.fixed,after.fixed)
assert.equal(after.external,12)
assert.equal(after.entries-before.entries,3)
assert.equal(patch.records.length,2)
assert.equal(screened.included.length,2)
assert.equal(screened.social.matchedAuthorOriginals,0)
const files=sources.flatMap(e=>e.files)
const links=new Set(files.flatMap(f=>f.links))
assert.equal(new Set(files.map(f=>f.url)).size,10)
assert.equal(links.size,26)
const byKind=Object.fromEntries([...Map.groupBy(files,f=>f.kind)].map(([k,v])=>[k,v.length]))
for(const [i,p] of sources.entries()){
  const r=patch.records[i]
  assert.ok(!known.has(p.repo.toLowerCase()))
  known.add(p.repo.toLowerCase())
  assert.equal(screened.included[i].commit,p.commitUrl)
  for(const k of ['repo','author','commit','commitUrl','by','committed'])assert.deepEqual(p[k],r[k])
  assert.equal(p.commitUrl,'https://github.com/'+p.repo+'/commit/'+p.commit)
  assert.match(p.commit,/^[a-f0-9]{40}$/)
  assert.equal(r.license,'MIT')
  assert.ok(r.licenseScope&&p.by.includes(p.repo.split('/')[0]))
  assert.deepEqual(r.licenseProof,p.files[0])
  assert.deepEqual(new Set(r.lessons.flatMap(l=>l.files.map(f=>f.path))),new Set(p.files.slice(1).map(f=>f.path)))
  for(const l of r.lessons){
    assert.ok(l.boundary&&l.parameter&&l.risk&&l.experiment&&l.principle)
    assert.ok(l.files[0].links.includes(l.url))
    assert.equal(l.blob,l.files[0].blob)
    for(const f of l.files)assert.deepEqual(f,p.files.find(x=>x.path===f.path))
  }
  for(const f of p.files){
    assert.equal(f.url,'https://github.com/'+r.repo+'/blob/'+r.commit+'/'+f.path)
    assert.ok(f.blob.startsWith(f.short))
    assert.match(f.blob,/^[a-f0-9]{40}$/)
    assert.match(f.displaySha256,/^[a-f0-9]{64}$/)
    for(const link of f.links){
      assert.ok(link.startsWith(f.url+'#L'))
      const [lo,hi]=link.slice(f.url.length+2).split('-L').map(Number)
      assert.ok(lo>=1&&lo<=(hi||lo)&&(hi||lo)<=f.lines)
    }
  }
}
const lab=read('lab.js'),single=read('offline.html')
assert.ok(lab.includes(read('model.mjs').replace(/^export /gm,'')))
assert.ok(single.includes(lab))
assert.doesNotMatch(single,/<script\s+src|<iframe|<img\s|\bfetch\(|\bXMLHttpRequest\b|\beval\(|@import\s|url\(|https?:\/\//i)
assert.equal(read('lab.html').replace("script-src 'self'","script-src 'unsafe-inline'").replace('<script src="lab.js"></script>',()=>'<script>\n'+lab+'</script>'),single)

// 上游数字的局部算例。独立算术，不运行原项目。
const movementLoss=[24,25,49,50].map(v=>Number(v<50)+Number(v<25))
const morale=[4,-10,-3].map(x=>Math.max(10,Math.min(100,60+x)))
const minutes45={load:45/90,spent:16*45/90}
const restDay=[0,4,6].map(load=>Number((5*Math.max(.5,1-Math.max(0,load*.93-2.6)*.25)).toFixed(2)))
assert.deepEqual(movementLoss,[2,1,1,0])
assert.deepEqual(morale,[64,50,57])
assert.deepEqual(minutes45,{load:.5,spent:8})
assert.deepEqual(restDay,[5,3.6,2.5])
// 独立逐人账本。从每人上两晚的岗位倒推恢复，不引用模型连班计数器。
const assignment=['ab','ac','ba','bc','ca','cb','wait']
const people=['a','b','c'],target=[4,5,4,5]
const cost=(x,p)=>x?.length===2?x[0]===p?2:x[1]===p?1:0:0
function ledger(actions,flat){
  const [first,promise,...rest]=actions
  const roster=[first,...rest]
  const power={a:3,b:3,c:3}
  let delivered=0
  const rounds=[]
  for(const [i,x] of roster.entries()){
    let total=0
    if(x!=='wait'&&(!power[x[0]]||!power[x[1]]))return null
    for(const p of people){
      const work=cost(x,p)
      if(work){
        total+=2+Number((p==='a'&&work===2)||(p==='b'&&work===1))-Number(power[p]===1)
        power[p]=Math.max(0,power[p]-work)
      }else{
        const tired=cost(roster[i-2],p)&&cost(roster[i-1],p)
        power[p]=Math.min(3,power[p]+(tired&&!flat?1:2))
      }
    }
    if(x!=='wait'&&i===1&&promise==='yes')total+=x[0]==='c'?1:-1
    if(total>=target[i])delivered++
    rounds.push([total,...Object.values(power)])
  }
  return {rounds,delivered,won:delivered>=3&&rounds[3][0]>=5}
}
function measure(flat){
  const paths=new Map(),tally={legal:0,won:0,missLastWithThree:0,missQuotaDespiteLast:0}
  for(const first of assignment)for(const pledge of ['yes','no'])
  for(const second of assignment)for(const third of assignment)for(const final of assignment){
    const seq=[first,pledge,second,third,final]
    const track=ledger(seq,flat)
    const {state,log}=replay(seq,{flat})
    assert.equal(log.every(r=>r.ok),!!track)
    if(!track)continue
    tally.legal++
    assert.equal(state.promise,null)
    assert.equal(state.phase,track.won?'won':'lost')
    assert.equal(state.score,track.delivered)
    assert.deepEqual(options(state),[])
    assert.deepEqual(log.flatMap(r=>r.round?[[r.round.strength,...r.round.energy]]:[]),track.rounds)
    if(track.won)tally.won++
    if(!state.last&&state.score>=3)tally.missLastWithThree++
    if(state.last&&state.score<3)tally.missQuotaDespiteLast++
    paths.set(seq.join(' '),track)
  }
  return {tally,paths}
}
const slow=measure(false),fast=measure(true)
assert.equal(slow.tally.legal,2066)
assert.equal(slow.tally.won,212)
const contrasts={unchanged:0,winOnlyFlat:0,winOnlySlow:0,invalidOnlySlow:0,invalidOnlyFlat:0}
for(const id of new Set([...slow.paths.keys(),...fast.paths.keys()])){
  const a=fast.paths.get(id),b=slow.paths.get(id)
  if(!a)contrasts.invalidOnlyFlat++
  else if(!b)contrasts.invalidOnlySlow++
  else if(a.won===b.won)contrasts.unchanged++
  else if(a.won)contrasts.winOnlyFlat++
  else contrasts.winOnlySlow++
}
// 固定第 1、2、4 夜和回信。仅比较第 3 夜停运与第 3 夜出车成功，均要求全程合法。
const day3={onlyRest:0,onlyWork:0,bothWon:0,bothLost:0,examples:{}}
for(const [id,a] of slow.paths){
  const key=id.split(' ')
  if(key[3]==='wait'||a.rounds[2][0]<4)continue
  key[3]='wait'
  const b=slow.paths.get(key.join(' '))
  if(!b)continue
  const type=a.won?(b.won?'bothWon':'onlyWork'):(b.won?'onlyRest':'bothLost')
  day3[type]++
  day3.examples[type]??={run:id,rest:key.join(' '),runNight4:a.rounds[3][0],restNight4:b.rounds[3][0]}
}
assert.ok(day3.onlyRest>0&&day3.onlyWork>0)
assert.ok(contrasts.winOnlyFlat>0)
// 同一排班只改变第一夜回答。两组合法性及逐人余力应完全相同，只在第二夜结算一次。
const answer={onlyYes:0,onlyNo:0,bothWon:0,bothLost:0}
for(const [id,yes] of slow.paths){
  if(!id.includes(' yes '))continue
  const no=slow.paths.get(id.replace(' yes ',' no '))
  assert.ok(no)
  const job=id.split(' ')[2]
  for(let i=0;i<4;i++){
    assert.deepEqual(yes.rounds[i].slice(1),no.rounds[i].slice(1))
    const delta=i!==1||job==='wait'?0:job.startsWith('c')?1:-1
    assert.equal(yes.rounds[i][0]-no.rounds[i][0],delta)
  }
  answer[yes.won?(no.won?'bothWon':'onlyYes'):(no.won?'onlyNo':'bothLost')]++
}
assert.ok(answer.onlyYes>0&&answer.onlyNo>0)
assert.equal(Object.values(answer).reduce((a,b)=>a+b)*2,slow.tally.legal)
const expected=[['6645','4544'],['4535','4435'],['4535','4435'],['6605','6654'],['6345','6344'],['6355','6305']]
assert.equal(scenarios.length,expected.length)
const cases=scenarios.map((p,i)=>{
  assert.equal(p.a.filter((v,k)=>p.b[k]!==v).length+Number(!!p.flatA),1)
  const runs=['a','b'].map((key,j)=>{
    const flat=key==='a'&&!!p.flatA
    const run=replay(p[key],{flat})
    const rounds=run.log.flatMap(v=>v.round?[v.round]:[])
    assert.equal(rounds.map(r=>r.strength).join(''),expected[i][j])
    assert.equal(run.state.phase,j?'lost':'won')
    assert.ok(run.log.every(x=>x.ok))
    for(let pivot=0;pivot<=5;pivot++){
      let state=replay(p[key].slice(0,pivot),{flat}).state
      for(const k of p[key].slice(pivot))state=take(state,k,{flat}).state
      assert.deepEqual(state,run.state)
    }
    return {actions:p[key],flat,score:run.state.score,phase:run.state.phase,rounds:rounds.map(r=>[r.strength,r.need,r.bonus,r.energy])}
  })
  return {name:p.title,a:runs[0],b:runs[1]}
})
function reject(seq,cmd){
  const s=replay(seq).state,before=structuredClone(s),r=take(s,cmd)
  assert.equal(r.ok,false)
  assert.deepEqual(s,before)
  assert.deepEqual(r.state,before)
}
reject([],'aa')
reject([],'yes')
reject(['ab'],'ac')
reject(['ab','yes'],'no')
reject(['ab','yes','cb','ac'],'ca')
reject(scenarios[0].a,'wait')
assert.equal(replay(['ab','yes','wait']).state.verdict,'broken')
assert.deepEqual(replay(['wait','yes','wait','wait','wait']).state.score,0)
assert.deepEqual(replay([]).state,start())
const result={schema:1,before,after,byKind,lineReferences:links.size,materials:pins,
  upstreamArithmetic:{movementLoss,morale,minutes45,restDay},
  inputsPerRule:assignment.length**4*2,slow:slow.tally,flat:fast.tally,contrasts,answer,day3,cases}
const report=JSON.stringify(result,null,2)+'\n'
if(process.argv.includes('--save'))writeFileSync(new URL('verification.json',import.meta.url),report)
else assert.ok(read('verification.json')===report,'复算结果有变')
console.log(JSON.stringify({before,after,slow:slow.tally,flat:fast.tally,contrasts,answer,day3},null,2))
