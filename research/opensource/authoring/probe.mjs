// 公开、合成的小型验证。没有导入任何题库、外部实现或各引擎的重放驱动。
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createScene as logic} from '../../../production/forge/logic/index.mjs'
import {createScene as jump} from '../../../production/forge/jump/index.mjs'
import {createScene as workshop} from '../../../production/forge/workshop/index.mjs'
import {createScene as deck} from '../../../production/forge/deck/index.mjs'
import {wrapGoal} from '../../../production/goals/index.mjs'
import {checksFor} from './index.mjs'

const keys=['left','right','up','down','action']
const makers={logic,jump,workshop,deck}
const input=mask=>Object.fromEntries(keys.map((k,i)=>[k,Boolean(mask&(1<<i))]))
const encode=buttons=>keys.reduce((m,k,i)=>m|(buttons[k]?1<<i:0),0)
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
function start(config) {
  const g=wrapGoal(makers[config.engine])(config)
  const tape=[]
  const step=(buttons={})=>{
    const mask=encode(buttons)
    tape.push(mask)
    g.step(1/60,input(mask))
  }
  const tap=key=>{step({[key]:true});step()}
  const read=()=>g.snapshot()
  const reset=()=>{g.reset();tape.length=0}
  return {step,tap,read,reset,tape}
}
function certificate(config,a,info) {
  const end=a.read(), fresh=start(config)
  for(const m of a.tape) fresh.step(input(m))
  assert.deepEqual(fresh.read(),end)
  const tape=a.tape.join('.')
  a.reset()
  assert.deepEqual(a.read(),start(config).read())
  return {config,rules:checksFor(config).map(c=>c.id),...info,
    result:end.status,score:end.score,steps:fresh.tape.length,tape,snapshotSha256:sha(end)}
}

// 从公开的可选方向生成前缀。恢复任一节点都必须从开局走过去。
export function solve(config,cap=4000){
  const a=start(config), queue=[[]], seen=new Set()
  let attempts=0
  for (let pos=0;pos<queue.length;pos++){
    if (attempts>=cap) return {status:'unfinished',attempts}
    const path=queue[pos]
    attempts++
    a.reset()
    for (const key of path) a.tap(key)
    const s=a.read()
    if (s.status==='won') {
      assert.ok(s.turn<=s.budget)
      return {status:'solved',sample:certificate(config,a,{attempts,limit:s.budget,turns:s.turn,spare:s.budget-s.turn})}
    }
    // 只用于本模块固定棋盘。广搜先到达的状态余步最多。
    const state=JSON.stringify([s.player,s.closed,s.lit,s.boxes])
    if (seen.has(state)||s.status!=='playing') continue
    seen.add(state)
    for (const p of s.previews) if (!p.block) queue.push(path.concat(p.key))
  }
  return {status:'frontier-empty',attempts}
}

function tryJump(config) {
  const a=start(config)
  let tried=0,success=0,best
  for (let before=0;before<=24;before+=2) for (const hold of [1,12,36,60]){
    a.reset()
    tried++
    for(let t=0;t<before;t++) a.step({right:true})
    if(!a.read().grounded) continue
    for(let t=0;t<90;t++){
      const s=a.read()
      if(s.status!=='playing'||s.landings>0) break
      a.step({action:t<hold,right:s.x<s.platforms[1].cx-12})
    }
    const s=a.read()
    if(s.grounded && s.platform===1 && s.score===1){
      success++
      if(!best) best=certificate(config,a,{before,hold})
    }
  }
  assert.ok(best,'未发现可落稳并摘星的首跳 '+JSON.stringify(config))
  // 在首个有效片段之后继续按实际落点接续，单段失败也记未完成。
  let prefix=best.tape.split('.').map(Number)
  const segments=[[best.before,best.hold]]
  for(let leg=2;leg<=config.target;leg++){
    let joined=false
    for(let n=0;n<=24&&!joined;n+=2) for(const h of [1,12,36,60]){
      a.reset()
      for(const m of prefix) a.step(input(m))
      const dst=a.read().platforms[leg].cx
      const side=dst>a.read().x?'right':'left'
      for(let t=0;t<n;t++) a.step({[side]:true})
      if(!a.read().grounded) continue
      for(let t=0;t<90;t++){
        const current=a.read()
        if(current.status!=='playing'||current.landings>=leg) break
        a.step({action:t<h,left:current.x>dst+12,right:current.x<dst-12})
      }
      const s=a.read()
      if(s.status==='won'||(s.grounded && s.platform===leg && s.score===leg)){
        prefix=a.tape.slice()
        segments.push([n,h])
        joined=true
        break
      }
    }
    if(!joined) break
  }
  a.reset()
  for(const m of prefix) a.step(input(m))
  return certificate(config,a,{tried,success,segments})
}

function select(a,slot,n) {
  const s=a.read()
  assert.ok(slot>=0 && slot<n)
  const dx=(slot+n-s.selected)%n
  for(let j=0;j<Math.min(dx,n-dx);j++) a.tap(dx<=n/2?'right':'left')
  for(let j=0;j<60&&a.read().move;j++) a.step()
  assert.equal(a.read().selected,slot)
  assert.equal(a.read().move,0)
}

function sell(config){
  const a=start(config)
  const initial=a.read().coins
  select(a,2,4)
  a.tap('action')
  let s=a.read()
  assert.equal(s.event,'blocked')
  assert.deepEqual([s.score,s.revenue,s.shipped],[0,0,0])
  for(let i=0;i<5000 && s.status==='playing';i++) {
    const station=s.order.blocked?(s.available[3]?3:0):s.goods>=s.order.units?2:s.raw>=s.recipe?1:0
    if(s.available[station]){
      select(a,station,4)
      a.tap('action')
    }else a.step()
    s=a.read()
    assert.equal(s.coins,initial+s.revenue-s.spent-s.upgrade.invested)
    assert.equal(s.goods,s.produced-s.shipped)
    assert.equal(s.raw,s.picked-s.recipe*s.produced-s.upgrade.wood*s.level)
  }
  assert.equal(s.status,'won')
  return certificate(config,a,{shipped:s.shipped,revenue:s.revenue,restock:s.spent,upgrade:s.upgrade.invested,endCoins:s.coins})
}

export function draft(config,add,mix=false){
  const a=start(config)
  const original=a.read().deckSize
  const ids=s=>[...s.hand,...s.drawPile,...s.discard].map(c=>c.id)
  function check(){
    const s=a.read()
    assert.equal(s.energy,s.initialEnergy+s.recovered-s.spent)
    assert.equal(s.deckSize,original+s.additions)
    assert.equal(new Set(ids(s)).size,s.deckSize)
    return s
  }
  for(let i=0;i<45&&check().phase==='play';i++){
    const s=check()
    const choices=s.hand.map((c,i)=>({...c,i})).filter(c=>c.playable)
      .sort((a,b)=>b.preview.light-a.preview.light||b.preview.gain-a.preview.gain)
    assert.ok(choices.length)
    select(a,choices[0].i,3)
    a.tap('action')
  }
  const before=check()
  assert.equal(before.phase,'draft')
  const option=before.offers.findIndex(o=>o.replace)
  select(a,option,3)
  a.tap(add?'down':'up')
  a.tap('action')
  const s=check()
  const old=before.offers[option].replace.id
  assert.equal(ids(s).includes(old),add)
  assert.equal(s.deckSize,original+Number(add))
  assert.equal(s.phase,'play')
  const postChoice=sha(s)
  for(let n=0;n<75 && a.read().status==='playing';n++){
    const current=check()
    if (current.phase==='draft'){
      const next=current.offers.findIndex(c=>c.replace)
      select(a,next<0?0:next,3)
      a.tap(mix||add||next<0?'down':'up')
    } else {
      const pick=current.hand.map((c,i)=>({...c,i})).filter(c=>c.playable)
        .sort((u,v)=>v.preview.light-u.preview.light||v.preview.gain-u.preview.gain)[0]
      select(a,pick.i,3)
    }
    a.tap('action')
  }
  const end=check()
  return certificate(config,a,{add,original,after:s.deckSize,final:end.deckSize,preChoice:sha(before),postChoice,...(end.goal?{goal:end.goal}:{})})
}

export function samples(){
  const out=[]
  let n=0
  for(const difficulty of ['easy','normal','hard']){
    const base={target:3,world:'ink',feel:'flow',difficulty}
    for(const pattern of ['sweep','switch','pulse']){
      const opts={...base,seed:1+(++n*4093)%9999,pattern}
      const c={...opts,engine:'logic'}
      assert.equal(solve(c,1).status,'unfinished')
      const result=solve(c)
      if(result.status==='solved') out.push(result.sample)
      else out.push({config:c,result:result.status,attempts:result.attempts})
      out.push(tryJump({...opts,engine:'jump'}))
      out.push(sell({...opts,engine:'workshop'}))
      if(pattern==='switch'){
        const d={...opts,engine:'deck'}
        const pair=[draft(d,false),draft(d,true)]
        assert.equal(pair[0].preChoice,pair[1].preChoice)
        out.push(...pair)
      }
    }
  }
  return out
}
if(process.argv.includes('--report')){
  const rows=samples()
  console.log(JSON.stringify(rows,null,2))
}
