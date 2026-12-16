import test from 'node:test'
import assert from 'node:assert/strict'
import {createScene} from '../index.mjs'
import {createGestures as actual} from '../adapter.mjs'
import * as A from './index.mjs'
const modes=['sweep','switch','pulse']
const base=pattern=>({engine:'relay',pattern,world:'ink',feel:'flow',difficulty:'normal',target:5,seed:7})
const names=['阿栗','团团'],key={'←':'left','→':'right','↑':'up','↓':'down'}
function play(c){
  const g=createScene(c),touch=A.createGestures(c),read=g.snapshot
  function step(input={}){
    g.step(1/60,input)
    assert.ok(read().tick<3700)
  }
  function settle(){
    while(read().status==='playing'&&(read().move||read().held||read().pending||read().transfer||read().wait||touch.pending())){
      if(read().move||read().pending||read().transfer||read().wait)assert.equal(A.livePrompt(c,read()),null)
      step(touch.step(read())||{})
    }
  }
  function press(code){
    const old=read()
    step({[code]:true});settle()
    return A.observedEffect(c,old,read())
  }
  function tap(x,y){
    const old=read()
    assert.equal(touch.tap(Math.round(x*338/960)*960/338,Math.round(y*190/540)*540/190,old),true)
    settle()
    return A.observedEffect(c,old,read())
  }
  function reset(){touch.clear();g.reset()}
  return {g,read,press,tap,step,settle,reset}
}
// 只解析提示文字，不读取任何通关录制。船上在白箭到金心时出手。
function guided(c,finger){
  const {read,press,tap,step,reset}=play(c)
  const initial=read(),opening=A.openingPrompt(c,initial)
  assert.ok(opening)
  const shown=A.openingPrompt(c,{...initial,mode:'ready'})
  assert.deepEqual(shown,opening)
  let restarted=false,hasHanded=false
  for(let n=0;n<128&&read().status==='playing';n++){
    const s=read(),p=A.livePrompt(c,s)
    if(!p)assert.fail(JSON.stringify({c,finger,s}))
    assert.equal(A.openingPrompt(c,s)===null,s.score>0)
    assert.deepEqual(Object.keys(p),['question','check','limit'])
    assert.match(p.question,/？$/)
    assert.ok(Object.values(p).every(v=>v.length<=20&&v.length>1))
    const line=p.check
    assert.doesNotMatch(line,/重来/)
    let result
    if(c.pattern==='pulse'){
      assert.ok(p.question.includes(names[s.active]))
      assert.match(line,/白箭进.+按空格或点船/)
      for(let t=0;t<s.period&&Math.abs(read().landing-s.center)>s.window*.44;t++)step()
      result=finger?tap(480,300):press('action')
      assert.equal(read().active,1-s.active)
      assert.equal(read().lastStroke.grade,'perfect')
    }else if(line.includes('空格')){
      assert.ok(s.canPass)
      result=finger?tap(s.actors[0].x,264):press('action')
      assert.equal(read().handed,true)
      assert.notEqual(read().carrier,s.carrier)
    }else if(finger){
      const [,row,no]=line.match(/点([上下])排第(\d)岛/)
      const id=+(row==='下'),col=Number(no)-1,{x,y}=s.platforms[id][col]
      result=tap(x,y)
      if(s.score===read().score)assert.equal(read().actors[id].col,col)
    }else{
      const [,arrow]=line.match(/按([←→↑↓])/)
      result=press(key[arrow])
      if(s.score===read().score&&arrow==='↑')assert.equal(read().active,0)
      if(s.score===read().score&&arrow==='↓')assert.equal(read().active,1)
    }
    const after=read()
    if(!result)assert.fail(JSON.stringify({p,from:s.event,to:after.event,c,score:s.score,finger}))
    assert.ok(result.length<=22)
    if(after.active!==s.active)hasHanded=true
    if(after.score===1&&!restarted){
      reset();restarted=true
      assert.deepEqual(read(),initial)
      assert.deepEqual(A.openingPrompt(c,read()),opening)
      assert.equal(A.observedEffect(c,after,read()),'')
    }
  }
  assert.equal(read().status,'won')
  assert.equal(read().score,c.target)
  assert.equal(A.livePrompt(c,read()),null)
  assert.ok(restarted&&hasHanded)
}
test('同一份提示覆盖键盘、单指、换手、过首灯重来与重新通关',()=>{
  let runs=0
  for(const pattern of modes)for(const feel of ['flow','weight','snap'])for(const difficulty of ['easy','normal','hard'])
    for(const target of [3,5,7])for(const world of ['alpine','neon','ink','dusk'])for(const seed of [1,2,9999])
      for(const finger of [true,false]){
        guided({engine:'relay',pattern,world,target,seed,difficulty,feel},finger);runs++
      }
  assert.equal(runs,1944)
})
test('自包含开场函数可独立序列化，其他玩法、错局、动画中及暂停关闭提示',async()=>{
  const src='export '+A.openingPrompt.toString()
  const embedded=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
  for(const pattern of modes){
    const c=base(pattern),s=createScene(c).snapshot()
    assert.deepEqual(embedded.openingPrompt(c,s),A.openingPrompt(c,s))
    assert.equal(A.gestureFactory(c),actual)
    assert.deepEqual(Object.keys(A.describeMechanism(c)),['verb','choice','cost','visible','limit'])
    assert.deepEqual(Object.keys(A.decisionFor(c)),['prompt','move','cost','alternative'])
    assert.match(A.firstStep(c),/同屏轮流/)
    assert.deepEqual(A.measureFeel(c,createScene).options.map(o=>o.reading.ticks),pattern==='pulse'?[0,4,9]:[7,12,19])
    const old=structuredClone(s)
    for(const patch of [{target:4},{pattern:'other'},{engine:'expedition'},{seed:0},{challenge:'decision'}]){
      const other={...c,...patch}
      for(const fn of [A.describeMechanism,A.decisionFor,A.controlScheme,A.firstStep,A.gestureFactory,A.openingPrompt])assert.equal(fn(other,s),null)
    }
    for(const patch of [{mode:'paused'},{target:3},{score:1},{seed:99},{move:2},{transfer:2},{held:16},{pending:1},{status:'lost'}]){
      assert.equal(A.openingPrompt(c,{...s,...patch}),null)
    }
    assert.equal(A.observedEffect(c,s,s),'')
    assert.equal(A.observedEffect(c,s,{...s,seed:99,tick:5,score:1}),'')
    assert.deepEqual(s,old)
  }
})
test('撞门、踩住、松开与重试。走错太多时不再建议无效前进',()=>{
  const c=base('sweep'),{read,press,tap,reset}=play(c),origin=read()
  const {x,y}=origin.platforms[1][origin.gates[1]]
  assert.match(tap(x,y),/撞门耗了1步/)
  assert.match(A.livePrompt(c,read()).check,/按↑换阿栗/)
  assert.match(A.feedbackFor(c,read()),/撞门/)
  press('up');press('left')
  assert.match(press('left'),/门打开/)
  assert.match(press('right'),/门又关上/)
  assert.match(press('left'),/门打开/)
  assert.match(tap(x,y),/常开/)
  while(read().energy>6)press(read().actors[1].col===3?'right':'left')
  assert.equal(read().actors[1].col,3)
  assert.doesNotMatch(A.livePrompt(c,read()).check,/重来/)
  press('right')
  assert.match(A.livePrompt(c,read()).check,/重来/)
  reset();assert.deepEqual(read(),origin)
})
test('同列不够付回程时先改道。交灯后不能换回，钱不足可重来',()=>{
  const c=base('switch'),{read,press,tap,reset}=play(c),origin=read()
  const go=(id,col)=>{const {x,y}=read().platforms[id][col];return tap(x,y)}
  go(0,3);go(1,3)
  assert.equal(read().energy,11)
  assert.equal(read().canPass,true)
  assert.match(A.livePrompt(c,read()).limit,/改道/)
  go(0,2);go(1,2)
  assert.match(A.livePrompt(c,read()).limit,/梯费4枚，回程还要4枚/)
  assert.match(press('action'),/交给团团/)
  assert.match(press('up'),/接灯人回亭/)
  go(1,0)
  assert.equal(read().score,1)
  assert.equal(read().history[0].left,0)
  reset()
  go(0,3);go(1,3);press('action')
  assert.match(A.livePrompt(c,read()).check,/重来/)
  assert.match(A.livePrompt(c,read()).limit,/差1枚/)
  go(1,0)
  assert.equal(read().status,'lost')
  reset()
  assert.deepEqual(read(),origin)
})
test('错角色不扣体，划空扣体并换人，休息有上限，超时耗尽后重开',()=>{
  const c=base('pulse'),{read,press,tap,step,reset}=play(c),origin=read()
  assert.match(press('right'),/按错角色/)
  assert.equal(read().energy,origin.energy)
  assert.match(tap(480,300),/错过落点/)
  assert.equal(read().energy,origin.energy-2)
  assert.match(A.livePrompt(c,read()).question,/团团/)
  assert.match(tap(108,493),/体力\+2/)
  assert.match(press('down'),/已经休息/)
  assert.match(A.livePrompt(c,read()).limit,/已休息/)
  while(read().clock+read().windup<read().deadline)step()
  assert.match(A.livePrompt(c,read()).limit,/来不及/)
  const old=read()
  while(!read().lastStroke||read().misses===old.misses)step()
  assert.match(A.observedEffect(c,old,read()),/超时/)
  while(read().status==='playing')step()
  assert.equal(read().reason,'tired')
  reset()
  assert.deepEqual(read(),origin)
})
