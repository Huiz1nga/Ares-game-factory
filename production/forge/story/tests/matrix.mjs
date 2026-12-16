import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {createScene} from '../index.mjs'
import {makeDriver} from './replay.mjs'

export const defaults={engine:'story',world:'ink',pattern:'sweep',feel:'flow',seed:42,target:5,difficulty:'normal'}
const tick=1/60, patterns=['sweep','switch','pulse'],levels=['easy','normal','hard'],targets=[3,5,7]
const keys=['left','right','up','down','action']
export function tap(game,side){
  game.step(tick,{action:true,left:side===0,right:side===1})
  // 释放并走完最长的一次确认，不追加第二次动作。
  for(let i=0;i<11;i++)game.step(tick,{})
}
export function take(game,side){
  tap(game,side)
  tap(game,1)
}
const hash=src=>createHash('sha256').update(src).digest('hex')
export function run(config){
  const game=createScene(config),control=makeDriver(config),runs=[],awards=[]
  let state=game.snapshot(),frame=0
  const opening=state
  while(state.status==='playing'&&frame<1500){
    const input=control(state,++frame)
    assert.ok(keys.every(k=>typeof input[k]==='boolean'))
    const bits=keys.reduce((m,k,i)=>m+(Number(input[k])<<i),0)
    if(runs.at(-1)?.[0]===bits)runs.at(-1)[1]++
    else runs.push([bits,1])
    game.step(tick,input)
    const next=game.snapshot()
    if(next.score!==state.score){
      assert.equal(state.phase,'reply')
      assert.ok(input.action||(state.confirming&&state.confirmTicks===1&&state.pendingSelection===1))
      awards.push([frame,next.score])
    }
    state=next
  }
  assert.equal(state.status,'won',JSON.stringify(config))
  assert.equal(state.score,config.target)
  assert.deepEqual(awards.map(p=>p[1]),Array.from({length:config.target},(_,i)=>i+1))
  assert.equal(state.history.length,config.target)
  game.step(tick,{left:true,action:true})
  assert.deepEqual(game.snapshot(),state)
  game.reset()
  assert.deepEqual(game.snapshot(),opening)
  for(const [bits,n] of runs){
    const input=Object.fromEntries(keys.map((key,i)=>[key,Boolean(bits&(1<<i))]))
    for(let k=0;k<n;k++)game.step(tick,input)
  }
  assert.deepEqual(game.snapshot(),state)
  return {config,frame,runs,awards,ending:state.ending.id,history:state.history,stock:state.stock}
}

export function confirmationTrace(){
  const controls=[]
  for(const feel of ['snap','flow','weight']){
    const g=createScene({...defaults,feel})
    const events=[]
    for(let frame=1;frame<=34;frame++){
      const before=g.snapshot()
      g.step(tick,{right:frame===1,action:frame===1||frame===18})
      const s=g.snapshot()
      if(s.serial!==before.serial)events.push({frame,phase:s.phase,score:s.score,actor:s.actor,committed:s.committed})
    }
    controls.push({feel,events})
  }
  return controls
}

export function coverage(){
  const plays=[]
  for(const world of ['alpine','ink','neon','dusk'])for(const pattern of patterns)
  for(const feel of ['snap','flow','weight'])for(const difficulty of levels)for(const target of targets){
    const seed=plays.length===1?9999:1+(plays.length*3271)%9999
    plays.push(run({engine:'story',seed,world,feel,difficulty,pattern,target}))
  }
  assert.equal(plays.length,324)
  return {successful:plays.length,longest:Math.max(...plays.map(x=>x.frame)),replayed:plays.length,
    playsSha256:hash(JSON.stringify(plays)),examples:patterns.map(pattern=>run({...defaults,pattern}))}
}

// 枚举每个位置的左右决策，提早失败的输入序列不再推进场景。
export function alternatives(){
  const seeds=[1,2,4,9,10,28,42,81,902,9999],summary=[],endings=new Set()
  let count=0
  for(const pattern of patterns)for(const target of targets)for(const difficulty of levels){
    const tally={}
    let minWins=Infinity,maxWins=0
    for(const seed of seeds){
      const config={...defaults,pattern,difficulty,target,seed}
      let won=0
      for(let mask=0;mask<(1<<target);mask++){
        const g=createScene(config)
        for(let i=0;i<target;i++)take(g,(mask>>i)&1)
        const s=g.snapshot()
        assert.ok(s.status==='won'||s.status==='lost')
        const success=s.status==='won'
        assert.equal(s.ending.won,success)
        assert.equal(s.score===target,success)
        assert.equal(s.history.length,s.score+(success?0:1))
        won+=Number(success)
        count++
        const key=s.ending.id
        endings.add(key)
        tally[key]=(tally[key]||0)+1
      }
      assert.ok(won>0&&won<(1<<target),JSON.stringify(config))
      minWins=Math.min(minWins,won)
      maxWins=Math.max(maxWins,won)
    }
    summary.push({pattern,target,difficulty,perSeed:1<<target,minWins,maxWins,tally})
  }
  assert.equal(endings.size,12)
  return {seeds,inputSequences:count,endings:[...endings].sort(),summary}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const source=await readFile(new URL('../index.mjs',import.meta.url),'utf8')
  const report={synthetic:true,humanEvidence:false,source:hash(source),confirmation:confirmationTrace(),driver:coverage(),branches:alternatives()}
  if(process.argv.includes('--record'))await writeFile(new URL('../evidence/matrix.json',import.meta.url),JSON.stringify(report,null,2)+'\n')
  else assert.deepEqual(report,JSON.parse(await readFile(new URL('../evidence/matrix.json',import.meta.url))))
  console.log(report.driver.successful,'wins and replays',report.branches.inputSequences,'sequences',report.branches.endings.length,'endings')
}
