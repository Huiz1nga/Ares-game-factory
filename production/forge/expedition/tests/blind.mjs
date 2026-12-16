// 完全不看局面的固定输入。先固定所有路线和时长，再遍历所有配置，不重试取胜。
import {createScene,instant} from './scene.mjs'
import {strict as assert} from 'node:assert'
import {writeFile,readFile} from 'node:fs/promises'
const key=Array.from({length:32},(_,i)=>({left:!!(i&1),right:!!(i&2),up:!!(i&4),down:!!(i&8),action:!!(i&16)}))
const scripts=[['idle',()=>0],['hold',()=>16],['holdMove',()=>26],['spam',t=>t%12?0:16]]
const lines={across:[1,2,2,1],vertical:[8,4],diagonal:[9,6,10,5],box:[1,8,2,4],zigzag:[9,4,10,4],cross:[1,2,8,4,2,1,8,4]}
for(const [name,moves] of Object.entries(lines))for(const gap of [36,65,93,127]){
  scripts.push([name+'-'+gap,t=>moves[Math.floor(t/gap)%moves.length]|(t%13?0:16)])
}
const result={synthetic:true,instant,scripts:{},counterexamples:{}}
for(const pattern of ['sweep','switch','pulse']){
  const report=result.scripts[pattern]={}
  let n=0,wins=0
  for(const [label,cmd] of scripts){
    const row=report[label]={n:0,won:0,best:0,wonByTarget:[0,0,0]}
    for(const target of [3,5,7])for(const feel of ['snap','flow','weight'])
      for(const difficulty of ['easy','normal','hard'])for(const seed of [1,36,213,5878,9999]){
        const c={engine:'expedition',pattern,world:'ink',seed,target,feel,difficulty}
        const g=createScene(c),ticks=60*g.snapshot().seconds
        for(let i=0;i<ticks;i++)g.step(1/60,key[cmd(i)])
        const s=g.snapshot()
        assert.notEqual(s.status,'playing')
        row.n++;n++;row.best=Math.max(row.best,s.score)
        if(s.status==='won'){
          row.won++;wins++;row.wonByTarget[(target-3)/2]++
          result.counterexamples[pattern+':'+label]??={c,tick:s.tick,score:s.score,returns:s.returns,air:s.air}
        }
      }
    if(row.won)console.log(pattern,label,row)
  }
  console.log(pattern,n,wins)
}
const file=new URL(instant?'../evidence/instant-loops.json':'../evidence/loops.json',import.meta.url)
if(process.argv.includes('--record'))await writeFile(file,JSON.stringify(result,null,2)+'\n',{flag:'wx'})
else if(!process.argv.includes('--dry'))assert.deepEqual(JSON.parse(await readFile(file,'utf8')),result)
