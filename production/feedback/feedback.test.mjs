import test from 'node:test'
import assert from 'node:assert/strict'
import {available} from '../../fusion/weave/components.mjs'
import {makeDemo} from '../../studio/forge/lens/index.mjs'
import {createScene as makeRelay} from '../forge/relay/index.mjs'
import {createScene as makeWorkshop} from '../forge/workshop/index.mjs'
import {reviewFeedback} from './index.mjs'

const plain={world:'ink',difficulty:'normal',feel:'snap',target:3,seed:4328}
const patterns=['sweep','switch','pulse']
const shop={...plain,engine:'workshop',pattern:'pulse'}
const recipe=(engine,pattern,world='ink',extra={})=>({version:1,ids:['F2','A3','F1'],options:{
  seed:plain.seed,target:3,difficulty:'normal',picks:['~'+engine+'.'+pattern,'~'+world+'.base','~snap.steady'],...extra}})
const known=v=>v.status==='observed'
const allUnknown=r=>Object.values(r.levels).every(x=>x.status==='unknown')
const act={action:true}

test('默认演示复用工作台按键，逐帧与显式输入交叉核对',async t=>{
  const counts={response:0,feedback:0,point:0,win:0}
  let runs=0
  for(const engine of [...available,'relay'])for(const pattern of patterns){
    const c={...plain,engine,pattern}
    const demo=makeDemo(c)
    const r=await reviewFeedback(c)
    const s=await reviewFeedback(c,Array.from({length:demo.frames},(_,t)=>demo.keys(t)))
    assert.equal(r.source,'demo')
    assert.equal(s.source,'provided')
    assert.notEqual(r.status,'unknown',engine+'.'+pattern)
    assert.deepEqual({...r,source:'provided'},s)
    assert.equal(known(r.levels.win),r.status==='won')
    for(const [k,e] of Object.entries(r.levels))if(known(e))counts[k]++
    runs++
  }
  t.diagnostic(JSON.stringify({runs,counts}))
})
test('换工位只有响应，采果才有实质反馈。缓存短按不抢报',async()=>{
  const d=await reviewFeedback(shop)
  assert.ok(known(d.levels.response))
  assert.equal(d.levels.feedback.status,'unknown')
  const c={...shop,tempo:'relaxed'}
  assert.ok(allUnknown(await reviewFeedback(c,[act])))
  const r=await reviewFeedback(c,[act,{}])
  assert.equal(r.levels.feedback.frame,2)
  assert.equal(r.levels.feedback.tick,1)
  assert.match(r.levels.feedback.change,/苹果/)
  assert.equal(r.levels.point.status,'unknown')
  assert.equal(r.levels.win.status,'unknown')
  assert.equal(r.score,0)
  const gap=await reviewFeedback(shop,{samples:[{elapsedMs:4,keys:act},{elapsedMs:14,keys:{}},{elapsedMs:450,keys:{}}]})
  assert.equal(gap.levels.feedback.seconds,.018)
  assert.equal(gap.ticks,7)
  assert.equal(gap.seconds,.468)
})
test('原局和进阶局同分，只有真实 won 才记录通关',async()=>{
  const s=makeWorkshop(shop),inputs=[]
  for(let i=0;i<3000&&s.snapshot().status==='playing';i++){
    const a=s.snapshot(),dir=a.recommended-a.selected
    const key=dir?(dir>0?'right':'left'):a.available[a.selected]?'action':null
    const x=!a.move&&key&&i%3===0?{[key]:true}:{}
    s.step(1/60,x);inputs.push(x)
  }
  const ok=await reviewFeedback(shop,inputs)
  const challenge=await reviewFeedback({...shop,challenge:'decision'},inputs)
  assert.equal(ok.status,'won')
  assert.ok(ok.levels.feedback.frame<ok.levels.point.frame&&ok.levels.point.frame<ok.levels.win.frame)
  assert.equal(challenge.score,ok.score)
  assert.equal(challenge.status,'lost')
  assert.equal(challenge.levels.win.reason,'ended-lost')
})
test('真实配方只读选择键，不采信标题、自报值或原话。两个可选构图只核对状态',async()=>{
  for(const [world,composition] of [['ink','waterwheel'],['neon','station']]){
    const q=recipe('quest','sweep',world,{composition})
    for(const k of ['applied','text','title','original'])Object.defineProperty(q,k,{get(){throw Error('禁止读取')}})
    const r=await reviewFeedback(q,[act,{}])
    assert.equal(r.composition,composition)
    assert.equal(r.visualCheck,'unknown')
    assert.ok(known(r.levels.feedback))
    const plain=await reviewFeedback(recipe('quest','sweep',world),[act,{}])
    assert.deepEqual(r.levels,plain.levels)
    assert.ok(allUnknown(await reviewFeedback(recipe('quest','sweep','dusk',{composition}))))
  }
})
test('手选接力，走位或换人不算开桥，经同列渡口与落桨实测',async t=>{
  for(const pattern of patterns){
    const q=recipe('relay',pattern),s=makeRelay({...plain,engine:'relay',pattern}),inputs=[]
    for(let i=0;i<900;i++){
      const a=s.snapshot()
      if(a.status!=='playing')break
      let key
      if(pattern==='pulse'){
        if(!a.wait&&!a.pending&&Math.abs(a.landing-a.center)<a.window*.25)key='action'
      }else if(!a.move&&!a.held&&!a.transfer){
        const x=a.actors[a.active].col
        if(pattern==='sweep'){
          if(a.open.some(Boolean))break
          key=x<a.plates[a.active]?'right':'left'
        }else{
          if(a.passes)break
          const mid=Math.floor(a.cols/2)
          key=a.canPass?'action':x<mid?'right':x>mid?'left':'action'
        }
      }
      const keys=key?{[key]:true}:{}
      s.step(1/60,keys);inputs.push(keys)
    }
    const r=await reviewFeedback(q,inputs)
    const {response,feedback,point,win}=r.levels
    assert.ok(known(response)&&known(feedback))
    assert.equal(r.engine,'relay')
    if(pattern==='pulse'){
      assert.ok(feedback.frame<point.frame&&point.frame<win.frame)
      assert.equal(r.status,'won')
      const miss=await reviewFeedback(q,[act,{}])
      assert.ok(known(miss.levels.response)&&!known(miss.levels.feedback))
    }else{
      assert.ok(response.frame<feedback.frame)
      assert.equal(point.status,'unknown')
      assert.equal(win.status,'unknown')
    }
    t.diagnostic(JSON.stringify({pattern,response:response.frame,feedback:feedback.frame,point:point.frame,win:win.frame}))
  }
})
test('静置、自然超时和无效录制都不能冒充任何一级',async()=>{
  assert.ok(allUnknown(await reviewFeedback(shop,[])))
  assert.ok(allUnknown(await reviewFeedback({...shop,engine:'idle'},[{frames:660,keys:{}}])))
  const timed=await reviewFeedback(recipe('relay','pulse'),{clock:'player',hz:60,runs:[[0,2400]]})
  assert.equal(timed.status,'lost')
  assert.ok(allUnknown(timed))
  for(const tape of [null,[{score:7}],[{right:1}],{clock:'simulation',hz:60,runs:[[16,1]]},[{frames:0,keys:{}}]]){
    const failed=await reviewFeedback(shop,tape)
    assert.equal(failed.levels.win.reason,'invalid-input')
    assert.ok(allUnknown(failed))
  }
  for(const invalid of [null,{...shop,engine:'../x'},{...shop,seed:0},{version:1,applied:shop},
    {...shop,engine:'relay',challenge:'decision'},recipe('relay','pulse','ink',{picks:['@relay.pulse',null,null]})]){
    const r=await reviewFeedback(invalid)
    assert.equal(r.status,'unknown')
    assert.ok(allUnknown(r))
  }
})
