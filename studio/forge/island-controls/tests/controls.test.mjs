import assert from 'node:assert/strict'
import {test} from 'node:test'
import * as tips from '../index.mjs'
import {config,patterns,modes,session,xy} from './play.mjs'
import {padInput} from '../../runtime.mjs'
import * as C from '../../../../production/forge/construct/adapter.mjs'
import * as E from '../../../../production/forge/expedition/adapter.mjs'
import {plan} from '../../../../production/forge/construct/tests/replay.mjs'

test('新旧接口直连，沿用原按键轨迹、动作名及手势工厂，非法参数留空',()=>{
  for(const c of modes){
    const original=c.engine==='construct'?C:E
    const demo=tips.makeDemo(c),native=original.makeDemo(c)
    assert.equal(tips.gestureFactory(c),original.createGestures)
    assert.equal(tips.controlScheme(c)[0],original.controlScheme(c)[0])
    assert.equal(tips.controlScheme(c)[2],true)
    assert.equal(tips.controlScheme({engine:c.engine,pattern:c.pattern})[0],original.controlScheme(c)[0])
    assert.equal(demo.frames,native.frames)
    for(let i=0;i<=demo.frames;i++)assert.deepEqual(demo.keys(i),native.keys(i))
    assert.ok(tips.firstStep(c).length<=19)
    assert.ok(tips.inputGuide(c).keyboard.includes('空格'))
    assert.equal(tips.inputGuide(c,{direct:false}).touch,tips.inputGuide(c).buttons)
    assert.ok(Object.values(tips.decisionFor(c)).every(line=>line.length<=25))
    for(const bad of [null,{...c,engine:'dispatch'},{...c,pattern:'unknown'},{...c,seed:0},{...c,feel:'legacy'}]){
      for(const key of ['decisionFor','controlScheme','createGestures','explainFeel','firstStep','makeDemo','gestureFactory','inputGuide'])
        assert.equal(tips[key](bad),null,key)
      assert.equal(tips.feedbackFor(bad,{}),'')
    }
  }
})
test('搭错可撤，重复试送才扣心，发货必须选真实码头，直点不能连带确认',()=>{
  for(const p of patterns){
    const c=config('construct',p)
    const {read,touch,text}=session(c)
    const before=read(),goal=before.grid.indexOf('goal')
    touch(xy(goal));assert.match(text(),/再按扣心/);assert.equal(read().lives,before.lives)
    touch(xy(before.selected));assert.equal(read().armed,-1)
    assert.equal(read().stock,before.stock-1)
    touch(xy(before.selected));assert.equal(read().stock,before.stock)
    touch(xy(goal));touch(xy(goal));assert.equal(read().lives,before.lives-1)
    const path=plan(read())
    for(const id of path.slice(0,-1))touch(xy(id))
    assert.ok(read().ready.length)
    assert.match(text(),p==='sweep'?/礼屋/:/花心/)
    touch(xy(path.at(-1)))
    if(p==='sweep'){
      assert.match(text(),/拆改会取消/)
      touch(xy(path[0]));assert.equal(read().pickup,-1)
      touch(xy(path[0]));touch(xy(path.at(-1)))
      touch(xy(read().origins[0]))
    }
    assert.ok(read().remaining>0)
    assert.equal(text(),'')
  }
})
test('装下浅贝后不能再装两格深贝，回船扩包后才可以',()=>{
  const {read,touch,run,text}=session(config('expedition','sweep',{difficulty:'easy'}))
  touch(read().sites[0]);assert.equal(read().load,1)
  assert.equal(read().capacity,2)
  touch(read().sites[3])
  assert.equal(read().event,'full')
  assert.match(text(),/格数不够/)
  touch(read().home);assert.match(text(),/离船/)
  run({},48);assert.equal(read().score,1);assert.equal(read().capacity,3)
  touch(read().sites[3]);assert.equal(read().load,2)
  assert.equal(read().cargo[0].value,2)
  assert.equal(read().cargo[0].cost,.55)
})
test('配对能跨趟寄存，提前离船重计，单色不得分',()=>{
  const {read,run,touch,text}=session(config('expedition','switch'))
  const first=read().sites[0],other=read().sites.find(x=>!x.deep&&x.kind!==first.kind)
  touch(first);touch(read().home)
  assert.ok(read().dock>0&&read().dock<read().unloadFrames)
  assert.match(text(),/金环/)
  run({down:true},30)
  assert.ok(!read().atCamp&&read().dock===0&&read().load===1)
  touch(read().home)
  assert.equal(read().unloadFrames,48)
  run({},read().unloadFrames-1-read().dock);assert.equal(read().dock,47);assert.equal(read().saved,0)
  run()
  assert.equal(read().saved,1);assert.equal(read().score,0);assert.equal(read().stock[first.kind],1)
  assert.match(text(),first.kind==='sun'?/取月贝/:/取日贝/)
  touch(other);touch(read().home);run({},48)
  assert.equal(read().score,1)
})
test('潮钟取实际采集时的开闭，直点亮贝抵达时可能已经变暗',()=>{
  for(const difficulty of ['easy','normal','hard']){
    const {read,run,touch,text}=session(config('expedition','pulse',{difficulty}))
    const bright=read().sites.find(p=>!p.shut&&!p.deep)
    run({},Math.round(read().period*60)-3)
    assert.ok(!read().sites[bright.id].shut)
    touch(bright,s=>s.near===bright.id)
    const arrived=read().sites[bright.id]
    assert.ok(arrived.shut)
    assert.match(text(),/闭贝/)
    assert.ok(text().includes(String(arrived.cost)))
    run({action:true})
    assert.equal(read().cargo[0].value,1)
    assert.equal(read().pried,1)
    assert.equal(read().cargo[0].cost,arrived.cost)
  }
})
test('缺氧退货扣时，旧救援消息不会滞留，低氧和暂停不误导',()=>{
  const c=config('expedition','sweep')
  const {read,touch,run,text}=session(c)
  touch(read().sites[0])
  let warning=false
  for(let n=0;n<700&&!read().rescues;n++){
    run({})
    if(read().air<2.6)warning||=text().includes('氧少')
  }
  assert.ok(warning)
  assert.equal(read().dropped,1);assert.equal(read().penalty,4)
  assert.equal(read().sites[0].state,'ready')
  assert.match(text(),/缺氧/)
  assert.equal(tips.feedbackFor(c,{...read(),mode:'paused'}),'')
  assert.equal(tips.feedbackFor({...c,seed:2144},read()),'')
  run({},76);assert.equal(text(),'')
})
test('非选区点按拒绝，清空任务不再输出动作，远征空水走位和气泉可用',()=>{
  for(const c of modes){
    const {read,nav,touch}=session(c)
    assert.equal(nav.tap(-1,80,read()),false)
    assert.equal(nav.tap(120,530,read()),false)
    const point=c.engine==='construct'?xy(read().selected):read().sites[0]
    assert.ok(nav.tap(point.x,point.y,read()))
    nav.clear();assert.equal(nav.step(read()),null)
    if(c.engine==='expedition'){
      touch({x:480,y:235})
      assert.ok(!read().atCamp&&read().load===0)
      touch(read().vents[0])
      assert.ok(read().bubbles===1)
    }
  }
})
test('使用真实 padInput 映射，标准按键、十字键与摇杆均能控制，按住不连采',()=>{
  const pad=(id,axes=[])=>padInput({buttons:Array.from({length:16},(_,i)=>({pressed:i===id})),axes})
  for(const [n,key] of [[12,'up'],[13,'down'],[14,'left'],[15,'right'],[0,'action'],[7,'action']])
    assert.ok(pad(n)[key])
  assert.ok(pad(-1,[.8,-.8]).up&&pad(-1,[.8,-.8]).right)
  assert.ok(!pad(-1,[.15,.15]).right)
  for(const c of modes){
    const {read,run,touch}=session(c)
    if(c.engine==='construct'){
      run(pad(0),20);assert.equal(read().placed,1)
      run();run(pad(7));assert.equal(read().removed,1)
      run();const old=read().selected;run(pad(15));assert.equal(read().selected,old+1)
    }else{
      run(pad(-1,[.8,0]),20);assert.ok(read().x>read().home.x)
      touch(read().sites[4],s=>s.near===4)
      run(pad(0),3)
      assert.equal(read().load,1);assert.equal(read().cargo.length,1)
    }
  }
})
