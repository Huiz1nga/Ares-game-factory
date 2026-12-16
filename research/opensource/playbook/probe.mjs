// 独立于单测的本地复测，只调用现有公开模块。不接收文件、网络或命令行输入。
import assert from 'node:assert/strict'
import {padInput} from '../../../studio/forge/runtime.mjs'
import {createScene as drive} from '../../../production/forge/drive/index.mjs'
import {createScene as jump} from '../../../production/forge/jump/index.mjs'
import {createScene as deck} from '../../../production/forge/deck/index.mjs'
import {edges} from './index.mjs'

const hz=60, step=(g,input={})=>g.step(1/hz,input)
const axis=[...Array.from({length:201},(_,i)=>(i-100)/100),.32,.33,.25,.2,-.32,-.33,-.25,-.2,0]
let previous={}
const actual=axis.map(x=>{
  previous=padInput({axes:[x,0],buttons:[]},previous)
  return Number(previous.right)-Number(previous.left)
})
assert.deepEqual(actual,edges(axis).directions)
assert.equal(padInput(undefined,{left:true}).left,false)

const results={hz,axis:axis.length,drive:{},jump:{},deck:{total:0,zeroDirect:0,zeroChoice:0,minDirect:Infinity,maxDirect:0}}
const make=(ctor,engine,c)=>ctor({engine,...c})
function checkDrive(c) {
  const g=make(drive,'drive',c)
  const first=side=>{
    for(let stepId=1;stepId<=60;stepId++){
      step(g,{[side]:true})
      const s=g.snapshot()
      assert.equal(s.status,'playing')
      assert.ok(Math.abs(s.steering)<=1)
      if ((side==='right' ? s.steering : -s.steering)>=.60) return stepId
    }
    assert.fail('未到 60% 舵量')
  }
  const a=first('right'), b=first('left')
  g.reset()
  assert.equal(g.snapshot().steering,0)
  assert.equal(first('left'),a)
  return [a,b]
}

function checkJump(c) {
  const g=make(jump,'jump',c)
  const info=()=>g.snapshot()
  const find=(predicate,input={})=>{
    for(let i=1;i<=120;i++){
      step(g,input)
      if (predicate(info())) return i
    }
    assert.fail('未找到接触边界')
  }
  step(g,{action:true})
  const land=1+find(s=>s.grounded)
  assert.equal(info().jumps,1)
  assert.equal(info().landings,1)
  let early=0,late=0
  for(let delay=1;delay<=15;delay++){
    g.reset()
    const press=land-delay
    for(let t=1;t<=press;t++) step(g,{action:t===1||t===press})
    // 第二次按下可能改变顶点附近重力，按本轮实际接触时刻计。
    const untilContact=find(s=>s.landings===1)
    assert.equal(info().landings,1)
    if(info().jumps===2){
      assert.equal(info().jumpKind,'buffer')
      assert.equal(untilContact,++early)
    } else assert.equal(info().jumps,1)
  }
  g.reset()
  const walk=find(s=>!s.grounded,{right:true})
  for(let delay=1;delay<=15;delay++){
    g.reset()
    for(let i=0;i<walk;i++) step(g,{right:true})
    for(let i=1;i<delay;i++) step(g,{right:true})
    step(g,{right:true,action:true})
    if(info().jumps===1){
      assert.equal(info().jumpKind,'coyote')
      assert.equal(delay,++late)
    }
  }
  assert.ok(early>0 && late>0 && early<15 && late<15)
  g.reset()
  for(let i=0;i<90;i++) step(g,{action:true})
  assert.equal(info().jumps,1)
  return [early,late]
}

let ordinal=0
for(const feel of ['snap','flow','weight']) {
  for(const difficulty of ['easy','normal','hard']) {
    const c={feel,difficulty,world:'ink',target:5,pattern:'sweep',seed:1+((++ordinal*997)%9999)}
    const turning=checkDrive(c)
    if (results.drive[feel]) assert.deepEqual(turning,results.drive[feel])
    results.drive[feel]=turning
    results.jump[feel+'/'+difficulty]=checkJump(c)
    for(const world of ['ink','neon','dusk','alpine'])
    for(const target of [3,5,7])
    for(const pattern of ['sweep','switch','pulse'])
    for(let i=0;i<5;i++) {
      const seed=1+(++ordinal*1741)%9999
      const g=make(deck,'deck',{...c,world,target,pattern,seed})
      const s=g.snapshot()
      assert.equal(s.status,'playing')
      const can=s.hand.filter(card=>card.playable && !card.preview.blocked)
      const direct=can.filter(card=>!card.preview.recycle)
      const d=results.deck
      d.total++
      if(!can.length) d.zeroChoice++
      if(!direct.length) d.zeroDirect++
      d.minDirect=Math.min(d.minDirect,direct.length)
      d.maxDirect=Math.max(d.maxDirect,direct.length)
      g.reset()
      assert.deepEqual(g.snapshot().hand,s.hand)
    }
  }
}
assert.equal(results.deck.zeroChoice,0)
console.log(JSON.stringify(results,null,2))
