import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {grade,ordered,tag,counts} from './counts.mjs'
const read=f=>JSON.parse(readFileSync(new URL(f,import.meta.url),'utf8'))
function brute(rows){
  const all=[]
  for(const [i,a] of rows.entries())for(const [j,b] of rows.entries())for(const [k,c] of rows.entries()){
    if(i===j||i===k||j===k)continue
    const roles=[a[0],b[1],c[2]]
    all.push([Math.min(...roles.map(x=>x>>2)),Math.min(...roles.map(x=>x%4)),1])
  }
  return counts(all)
}
test('有序不同参考精确计数与逐组枚举相同，包含改善和下降',()=>{
  let seed=42
  function next(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed>>>28
  }
  for(let n=3;n<=18;n++){
    const rows=Array.from({length:n},()=>[next(),next(),next()])
    assert.deepEqual(ordered(rows),brute(rows))
  }
})
test('一款同时改善两个位置，不能与自身组成一组或重复加分',()=>{
  const x=tag(0,3),z=tag(3,3),y=tag(0,0)
  const rows=[[x,z,x],[y,z,y],[y,z,y],[y,z,y]]
  assert.equal(ordered(rows).thresholds[0].gained,0)
  assert.deepEqual(ordered(rows),brute(rows))
})
test('原始强度不替代首项判定，partial 的 pass 不混入强证据',()=>{
  assert.equal(grade(null),0)
  assert.equal(grade({confidence:'strong',proof:{decision:'confirm'}}),1)
  assert.equal(grade({confidence:'partial',proof:{decision:'pass'}}),2)
  for(const confidence of ['measured','editorial','strong'])assert.equal(grade({confidence,proof:{decision:'pass'}}),3)
  assert.throws(()=>grade({confidence:'strong',proof:{decision:'veto'}}))
})
test('在已保存的全库明细上独立复核组合阈值的上下界和增减',()=>{
  const s=read('SUMMARY.json'),t=read('TRANSITIONS.json')
  const roles=['play','art','touch']
  assert.equal(s.n*(s.n-1)*(s.n-2),s.orderedDistinct.n)
  const keys=new Set(t.first.map(x=>x.id+'/'+x.role))
  assert.equal(keys.size,t.first.length)
  assert.equal(t.first.filter(r=>r.gain).length,s.changes.gained.slots)
  assert.equal(s.changes.first.titles,new Set(t.first.map(r=>r.id)).size)
  for(const [k,result] of s.orderedDistinct.thresholds.entries()){
    for(const side of ['before','after']){
      const rolesReady=roles.map(role=>s.byRole[role].thresholds[k][side])
      const fullConditions=rolesReady.reduce((a,b)=>a*b,1)
      assert.ok(result[side]<=fullConditions)
      assert.ok(result[side]>=fullConditions-3*s.n*s.n)
    }
    assert.equal(result.after-result.before,result.gained-result.lost)
    const gaps=roles.map(role=>s.byRole[role].thresholds[k].lost)
    if(!gaps.some(Boolean))assert.equal(result.lost,0)
  }
  assert.equal(s.validation.lostAnswers,t.compatibility.length)
  const expectedGroups=new Set(t.first.filter(x=>x.gain).map(x=>x.role+'.'+x.family))
  assert.equal(s.sample.length,expectedGroups.size)
})
test('真实冻结快照中用逐对计数独立校验三档覆盖',async()=>{
  const s=read('SUMMARY.json')
  const {existsSync}=await import('node:fs')
  const dir=new URL('../../../.local/source-split/'+s.compiler.fingerprint+'/',import.meta.url)
  if(!existsSync(dir))throw Error('Run run.mjs to materialize the matching snapshot first')
  for(const side of ['off','on']){
    const api=await import(new URL(side+'/studio/forge/all.mjs',dir))
    const slots=api.profiles.map(r=>[0,1,2].map(k=>grade(api.offer(r,k))))
    for(const [i,m] of s.orderedDistinct.thresholds.entries()){
      const accepted=slots.map(x=>x.map(z=>z>i))
      const playable=accepted.flatMap((a,j)=>a[0]?[j]:[])
      const visible=accepted.flatMap((a,j)=>a[1]?[j]:[])
      const eligible=accepted.filter(a=>a[2]).length
      let count=0
      for(const x of playable)for(const y of visible)if(x!==y)count+=eligible-Number(accepted[x][2])-Number(accepted[y][2])
      assert.equal(m[side==='on'?'after':'before'],count)
    }
  }
})
