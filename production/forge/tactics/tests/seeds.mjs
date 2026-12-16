// 七目标扩展检查。棋盘回合与动画时钟分离，按与常规回放相同的 decide 落点短按方向并确认。
// 走格后续增援依赖种子，逐一执行。布灯与拓地的后续规则无随机抽取，对相同布局只跑一次。
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {createScene} from '../index.mjs'
import {decide} from './replay.mjs'
import {sample,choose,patterns} from './audit.mjs'
const counts=[],unresolved=[]
const source=createHash('sha256').update(await readFile(new URL('../index.mjs',import.meta.url))).digest('hex')
for(const pattern of patterns)for(const difficulty of ['easy','normal','hard']){
  const layouts=new Map(),tally={pattern,difficulty,seeds:9999,played:0,wins:0,maxTurns:0,unresolved:0}
  for(let seed=1;seed<=9999;seed++){
    const config={...sample,target:7,pattern,difficulty,seed}
    const game=createScene(config)
    let state=game.snapshot()
    const layout=pattern==='switch'?seed:pattern==='pulse'?state.path.join(','):[state.vinePath.join(','),state.buds.join(',')].join('/')
    if(!layouts.has(layout)){
      while(state.status==='playing'&&state.turn<70){
        const cell=decide(state)
        const next=choose(game,cell)
        if(next.turn===state.turn)break
        state=next
      }
      tally.played++
      const solved=state.status==='won'&&state.score===7
      if(solved)tally.wins++
      tally.maxTurns=Math.max(tally.maxTurns,state.turn)
      layouts.set(layout,solved)
    }
    if(!layouts.get(layout)){
      tally.unresolved++
      if(unresolved.length<15)unresolved.push(config)
    }
  }
  console.log(JSON.stringify(tally));counts.push(tally)
}
const report={synthetic:true,source,world:sample.world,feel:sample.feel,target:7,counts,firstUnresolved:unresolved}
if(process.argv.includes('--record'))await writeFile(new URL('../evidence/seeds.json',import.meta.url),JSON.stringify(report,null,2)+'\n')
if(unresolved.length)process.exitCode=1
