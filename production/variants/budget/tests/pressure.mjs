import {at,kinds,run,create,btns,dt} from './run.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const result={synthetic:true,fastestTimed:'1/60',rows:{},failures:[],counterexamples:{}}
const keys={
  hold:()=>16,
  rotate:t=>t%30===0?2:t%30===15?16:0,
  alternate:t=>t%60===0||t%60===30?2:t%60===15?16:t%60===45?8:0
}
const blank=()=>({n:0,base:0,won:0,over:0,maxSpent:0})
for(const engine of kinds){
  const rows=result.rows[engine]={save:blank(),hold:blank(),rotate:blank(),alternate:blank()}
  function add(type,s,c){
    const q=rows[type]
    q.n++;q.won+=+(s.status==='won');q.over+=+(s.budget.over>0);q.base+=+(s.budget.baseStatus==='won')
    q.maxSpent=Math.max(q.maxSpent,s.budget.spent)
    const sample={c,status:s.status,base:s.budget.baseStatus,spent:s.budget.spent,limit:s.budget.limit,score:s.score}
    if(type==='save'&&s.status!=='won')result.failures.push(sample)
    else if(type!=='save'&&s.budget.baseStatus==='won')result.counterexamples[engine+'.'+type+'.'+s.status]??=sample
  }
  // 固定高压参数，换 131 个分散种子。每个种子只执行一次，保留所有未达标局。
  for(let i=0;i<131;i++){
    const c=at(engine,{seed:1+(i*7919)%9999,world:'alpine',target:7,feel:'weight',difficulty:'hard'})
    add('save',run(c).s,c)
  }
  for(const [type,send] of Object.entries(keys))for(const target of [3,5,7])for(const feel of ['flow','snap','weight'])
    for(const difficulty of ['easy','normal','hard'])for(const seed of [1,4967,9999]){
      const c=at(engine,{seed,target,feel,difficulty})
      const g=create(c),limit=Math.ceil(g.snapshot().seconds*60)+1
      for(let t=0;t<limit;t++)g.step(dt,btns[send(t)])
      const s=g.snapshot()
      assert.notEqual(s.budget.baseStatus,'playing')
      add(type,s,c)
    }
  console.log(engine,rows)
}
console.log('failures',result.failures.length,'examples',Object.keys(result.counterexamples))
const f=new URL('../evidence/pressure.json',import.meta.url)
if(process.argv.includes('--record'))await writeFile(f,JSON.stringify(result,null,2)+'\n',{flag:'wx'})
else assert.deepEqual(JSON.parse(await readFile(f,'utf8')),result)
