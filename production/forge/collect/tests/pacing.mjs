// 合成慢节奏。一局先观察 3 秒，方向每次 0.6 秒，确认前另给 1.5 秒观察。
// 全部五目标种子按短按与松开执行，再将各模式最慢轨迹按真实 60 Hz 补足间隔复验。
import {createScene} from '../index.mjs'
import {decide} from './replay.mjs'
import {sample,patterns,dt} from './audit.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const source=createHash('sha256').update(await readFile(new URL('../index.mjs',import.meta.url))).digest('hex')
const evidence={synthetic:true,source,watch:180,perDirection:36,perAction:90,fps:60,modes:{}}
for(const pattern of patterns){
  const ranges={},times=[]
  let worst={frames:0}
  for(const difficulty of ['easy','normal','hard']){
    const series=[]
    for(let seed=1;seed<=9999;seed++){
      const config={...sample,seed,difficulty,pattern},g=createScene(config)
      const trace=[]
      let frames=180
      const tap=key=>{
        frames+=key==='action'?90:36
        trace.push([frames,key])
        g.step(dt,{[key]:true});g.step(dt,{})
      }
      let s=g.snapshot()
      while(s.status==='playing'&&s.turn<48){
        const cell=decide(s)
        assert.ok(Number.isInteger(cell))
        const dx=cell%s.cols-s.cursor%s.cols,dy=Math.floor(cell/s.cols)-Math.floor(s.cursor/s.cols)
        for(let j=0;j<Math.abs(dx);j++)tap(dx<0?'left':'right')
        for(let j=0;j<Math.abs(dy);j++)tap(dy<0?'up':'down')
        tap('action')
        const after=g.snapshot()
        assert.ok(after.turn>s.turn)
        s=after
      }
      assert.equal(s.status,'won')
      assert.equal(s.score,5)
      assert.equal(s.maxHp,s.hp)
      if(frames>worst.frames)worst={config,frames,trace}
      series.push(frames);times.push(frames)
    }
    series.sort((a,b)=>a-b)
    ranges[difficulty]={n:series.length,median:series[4999],p95:series[9499],maximum:series.at(-1)}
  }
  const check=createScene(worst.config),keys=new Map(worst.trace)
  for(let i=1;i<=worst.frames;i++)check.step(dt,keys.has(i)?{[keys.get(i)]:true}:{})
  assert.equal(check.snapshot().status,'won')
  const slow={n:times.length,within60:times.filter(x=>x<=3600).length,ranges,worst}
  evidence.modes[pattern]=slow
  console.log(pattern,slow.n,slow.within60,'最慢秒数',worst.frames/60,'按键数',worst.trace.length,worst.config.seed)
}
if(process.argv.includes('--record'))await writeFile(new URL('../evidence/pacing.json',import.meta.url),JSON.stringify(evidence,null,2)+'\n')
