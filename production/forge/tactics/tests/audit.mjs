import {readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {createScene} from '../index.mjs'
import {makeDriver} from './replay.mjs'
export const sample={engine:'tactics',world:'ink',feel:'flow',difficulty:'normal',pattern:'switch',seed:29,target:5}
export const dt=1/60
export const patterns=['switch','pulse','sweep']
export const worlds=['ink','neon','alpine','dusk']

// 只用方向键移动光标，移到指定格后点一次确认。等待也需要一次明确的按下沿。
export function choose(game,cell){
  const tap=input=>{game.step(dt,input);game.step(dt,{})}
  const {cols,cursor}=game.snapshot()
  const dx=cell%cols-cursor%cols,dy=Math.floor(cell/cols)-Math.floor(cursor/cols)
  for(let i=0;i<Math.abs(dx);i++)tap({left:dx<0,right:dx>0})
  for(let i=0;i<Math.abs(dy);i++)tap({up:dy<0,down:dy>0})
  tap({action:true})
  return game.snapshot()
}
export function waitForLoss(game){
  let s=game.snapshot()
  const turns=[]
  while(s.status==='playing'&&s.turn<70){
    s=choose(game,s.waitCell)
    turns.push(s.hp)
  }
  return {status:s.status,hp:s.hp,score:s.score,turn:s.turn,turns}
}
export function run(config,stop=3600){
  const scene=createScene(config),driver=makeDriver(config),keys=[],turns=[]
  let s=scene.snapshot()
  for(let i=0;i<stop&&s.status==='playing';i++){
    const input=driver(s,i)
    const key=Object.keys(input).find(k=>input[k])
    if(key)keys.push([i+1,key])
    scene.step(dt,input)
    const a=scene.snapshot()
    if(a.turn!==s.turn)turns.push({frame:i+1,...a.last,score:a.score,hp:a.hp})
    s=a
  }
  return {config,keys,turns,status:s.status,score:s.score,hp:s.hp,tick:s.tick,cut:s.cut}
}
export function matrix(){
  const totals={configs:0,wins:0,waitLosses:0,unresolved:[],modes:{}}
  for(const pattern of patterns){
    const mode={shortest:Infinity,longest:0,maxFrames:0,cuts:0,combos:0,dropped:0}
    for(const world of worlds)for(const feel of ['snap','flow','weight'])for(const difficulty of ['easy','normal','hard'])
      for(const target of [3,5,7])for(const seed of [1,29,9999]){
        const c={engine:'tactics',world,feel,difficulty,pattern,target,seed}
        const win=run(c),loss=waitForLoss(createScene(c))
        totals.configs++
        if(win.status==='won'&&win.score===target)totals.wins++
        else totals.unresolved.push({config:c,status:win.status,score:win.score})
        if(loss.status==='lost'&&loss.hp===0&&loss.score===0)totals.waitLosses++
        mode.shortest=Math.min(mode.shortest,win.turns.length)
        mode.longest=Math.max(mode.longest,win.turns.length)
        mode.maxFrames=Math.max(mode.maxFrames,win.tick)
        mode.cuts+=win.cut
        mode.combos+=win.turns.filter(t=>t.earned>1).length
        mode.dropped+=win.turns.filter(t=>t.damage).length
      }
    totals.modes[pattern]=mode
  }
  return totals
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url&&process.argv.includes('--record')){
  const source=createHash('sha256').update(await readFile(new URL('../index.mjs',import.meta.url))).digest('hex')
  const runs=patterns.map(pattern=>run({...sample,pattern}))
  runs.push(run({...sample,pattern:'sweep',target:7,difficulty:'hard'}))
  const data={synthetic:true,source,fps:60,matrix:matrix(),runs:runs.map(r=>({...r,passOnly:waitForLoss(createScene(r.config))}))}
  await writeFile(new URL('../evidence/turns.json',import.meta.url),JSON.stringify(data,null,2)+'\n')
  console.log(data.matrix)
  for(const r of data.runs)console.log(r.config.pattern,r.tick,r.turns.map(t=>t.cell).join(' '),'等待失败回合',r.passOnly.turn,'断藤',r.cut)
}
