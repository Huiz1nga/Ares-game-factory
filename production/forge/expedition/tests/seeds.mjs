// 最重配置逐种子单线程实跑一次。无回溯、无读档，无按种子切策略。
import {createScene} from '../index.mjs'
import {makeDriver} from './replay.mjs'
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
const totals={rows:{},failures:[],synthetic:true}
for(const pattern of ['sweep','switch','pulse']){
  const row=totals.rows[pattern]={won:0,lost:0,playing:0,rescues:0,minLeft:100,maxTicks:0}
  for(let seed=1;seed<=9999;seed++){
    const c={engine:'expedition',pattern,world:'alpine',seed,difficulty:'hard',feel:'weight',target:7}
    const g=createScene(c),drive=makeDriver(c)
    let s=g.snapshot()
    for(const a of s.sites){
      for(const b of s.reefs)assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>b.r)
      for(const b of s.sites)if(b!==a)assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>s.reach*2)
    }
    while(s.status==='playing'&&s.tick<5400){g.step(1/60,drive(s,s.tick));s=g.snapshot()}
    row[s.status]++;row.rescues+=s.rescues
    row.minLeft=Math.min(row.minLeft,Math.round(s.remaining*100)/100);row.maxTicks=Math.max(row.maxTicks,s.tick)
    if(s.status!=='won')totals.failures.push({c,score:s.score,tick:s.tick,event:s.event,rescues:s.rescues})
  }
  console.log(pattern,row)
}
const file=new URL('../evidence/seeds.json',import.meta.url)
if(process.argv.includes('--record'))await writeFile(file,JSON.stringify(totals,null,2)+'\n',{flag:'wx'})
else assert.deepEqual(JSON.parse(await readFile(file,'utf8')),totals)
console.log('failures',totals.failures.length,totals.failures.slice(0,3))
