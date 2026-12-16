// 长局压力测试。固定最高难度和最长航程，每五帧读一次公开快照，只运行一轮。
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {sample,patterns,createScene,evidence} from './matrix.mjs'
import {makeDriver} from './replay.mjs'

const cfg={engine:sample.engine,world:'alpine',feel:'weight',difficulty:'hard',target:7}
const report={synthetic:true,cfg,seeds:[1,9999],readEvery:5,results:{},examples:[]}
const dt=1/60,empty={left:false,right:false,up:false,down:false,action:false}
for(const pattern of patterns){
  const row=report.results[pattern]={won:0,lost:0,playing:0,misses:0,fastestTick:Infinity,slowestTick:0}
  for(let seed=1;seed<=9999;seed++){
    const c={...cfg,pattern,seed},game=createScene(c),driver=makeDriver(c)
    let s=game.snapshot()
    while(s.status==='playing'&&s.tick<7200){
      game.step(dt,driver(s,s.tick+1))
      for(let i=1;i<5;i++)game.step(dt,empty)
      s=game.snapshot()
    }
    row[s.status]++;row.misses+=s.misses
    row.fastestTick=Math.min(row.fastestTick,s.tick)
    row.slowestTick=Math.max(row.slowestTick,s.tick)
    if(s.status!=='won'&&report.examples.length<10)report.examples.push({pattern,seed,score:s.score,tick:s.tick})
  }
}
const file=new URL(evidence+'seeds.json',import.meta.url)
if(process.argv.includes('--record'))await writeFile(file,JSON.stringify(report,null,2)+'\n')
else assert.deepEqual(report,JSON.parse(await readFile(file,'utf8')))
console.log(JSON.stringify(report))
assert.deepEqual(report.examples,[])
