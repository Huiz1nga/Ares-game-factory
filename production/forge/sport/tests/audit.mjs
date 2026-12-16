import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {createScene} from '../index.mjs'
import {makeDriver} from './replay.mjs'

export const sample={engine:'sport',world:'alpine',pattern:'sweep',feel:'flow',difficulty:'normal',target:5,seed:29}
export const patterns=['sweep','switch','pulse']
export function example(pattern){
  return {...sample,pattern,world:{sweep:'alpine',switch:'neon',pulse:'dusk'}[pattern]}
}
// 每一行 [持续帧数, 按键对象]，只走公开 step、snapshot 接口，首帧不预热。
export function run(config,mode='win',limit=3600){
  const game=createScene(config),pilot=makeDriver(config)
  const keys=[],events=[],marks={}
  let s=game.snapshot(),last
  for(let i=0;i<limit&&s.status==='playing';i++){
    let input={}
    if(mode==='win')input=pilot(s,i)
    if(mode==='center'){
      // 已知最佳力度和击球时机，但不给方向。
      input={action:s.receive?s.phase==='ready'||s.receive.canSwing&&s.age>=s.receive.duration:
        s.phase==='aim'||s.phase==='charge'&&s.power<(s.green[0]+s.green[1])/2}
    }
    if(mode==='mash')input={action:i%13<7}
    if(mode==='hold')input={action:true}
    const code=(input.action?4:0)|(input.right?2:0)|(input.left?1:0)
    if(last!==code)keys.push([1,input]);else keys.at(-1)[0]++
    last=code
    game.step(1/60,input)
    const a=game.snapshot()
    if(a.attempt!==s.attempt)events.push(a.last)
    if(a.attempt===0){
      if(a.phase==='charge'&&a.power>=a.green[0]||a.receive?.canSwing&&a.receive.inReach)marks.ready=a.tick
      if(a.phase==='flight'&&a.age>=(a.hole ? .48 : .32)||a.phase==='return'&&a.age>=.28)marks.flight??=a.tick
    }
    if(a.attempt===1&&a.phase==='result'&&a.age>=.29)marks.cheer??=a.tick
    s=a
  }
  return {mode,status:s.status,tick:s.tick,seconds:+(s.tick/60).toFixed(2),score:s.score,hp:s.hp,attempt:s.attempt,shots:s.shots,
    marks,events,keys}
}

export function matrix(){
  const worlds=['alpine','dusk','ink','neon'],seeds=[1,29,9999],feels=['flow','weight','snap']
  const levels=['easy','normal','hard'],targets=[3,5,7]
  const result={worlds,seeds,feels,levels,targets,rows:{}}
  for(const pattern of patterns){
    const row=result.rows[pattern]={runs:0,wins:0,perfect:0,centerLosses:0,centerGoals:0,longest5:0}
    for(const seed of seeds)for(const world of worlds)for(const feel of feels)
    for(const difficulty of levels)for(const target of targets){
      const config={...sample,pattern,world,feel,difficulty,target,seed}
      const win=run(config),fail=run(config,'center')
      row.runs++;row.wins+=Number(win.status==='won')
      row.perfect+=Number(win.status==='won'&&win.attempt===target)
      row.centerLosses+=Number(fail.status==='lost');row.centerGoals+=fail.score
      if(target===5)row.longest5=Math.max(row.longest5,win.seconds)
      if(win.status!=='won'||fail.status!=='lost'||fail.score)
        throw Error(JSON.stringify({config,win:win.events,fail:fail.events}))
    }
  }
  return result
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const cases=[]
  for(const pattern of patterns){
    const config=example(pattern),rounds={}
    for(const mode of ['win','center','idle','hold','mash']){
      const r=run(config,mode)
      assert.equal(r.score,mode==='win'?5:0)
      if(mode==='center'||mode==='mash')assert.equal(r.status,'lost')
      if(mode==='idle')assert.equal(r.attempt,0)
      console.log(pattern,mode,r.status,r.score,r.seconds,'s',r.events.map(e=>e.reason).join(' '))
      rounds[mode]=mode==='win'||mode==='center'?r:{...r,keys:undefined}
    }
    cases.push({config,rounds})
  }
  const report=matrix()
  console.table(report.rows)
  if(process.argv.includes('--record')){
    const digest=async file=>createHash('sha256').update(await readFile(new URL(file,import.meta.url))).digest('hex')
    const source=await digest('../index.mjs'),driver=await digest('./replay.mjs')
    await writeFile(new URL('../evidence/replay.json',import.meta.url),
      JSON.stringify({synthetic:true,dt:'1/60',source,driver,report,cases},null,2)+'\n')
  }
}
