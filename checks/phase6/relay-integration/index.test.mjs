import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createScene} from '../../../production/forge/relay/index.mjs'
import * as own from '../../../production/forge/relay/adapter.mjs'
import {patterns,sample,replay,pack} from '../../../production/forge/relay/tests/replay.mjs'
import * as bridge from './index.mjs'
import {screenScript,replayScreen} from './display.mjs'
const record=name=>JSON.parse(readFileSync(new URL('../../../production/forge/relay/tests/'+name+'.json',import.meta.url),'utf8'))
const dt=1/60
test('仅接三条自选。旧引擎、未注册目标与挑战走上游原逻辑',()=>{
  for(const patch of [{engine:'construct'},{engine:'expedition'},{engine:'pulse'},{engine:'relay2'},{pattern:'__proto__'},
    {challenge:'guest'},{challenge:'decision'},{tempo:'fast'},{feel:'none'},{target:4},{seed:0},{world:'none'},{difficulty:'h'}]){
    const c={...sample('pulse'),...patch}
    for(const name of ['source','describeMechanism','gestureFactory','createGestures','inputGuide','decisionFor','controlScheme',
      'firstStep','makeDemo','explainFeel','feelChoices'])assert.equal(bridge[name](c),null,name)
    assert.equal(bridge.feedbackFor(c,{}),'')
  }
  assert.deepEqual(Object.keys(bridge.game.variants),patterns)
  for(const challenge of ['decision','guest'])assert.throws(()=>bridge.winScript({...sample('pulse'),challenge}),TypeError)
  assert.throws(()=>bridge.winScript({...sample('pulse'),seed:0}),TypeError)
})
test('原生手势可直接单独提取，键位、路费和轮流界限清楚',()=>{
  for(const pattern of patterns){
    const c=sample(pattern),data=bridge.describeMechanism(c)
    assert.equal(bridge.gestureFactory(c),own.createGestures)
    assert.equal(bridge.controlScheme(c)[0],own.controlScheme(c)[0])
    assert.equal(bridge.controlScheme(c)[2],true)
    assert.deepEqual(bridge.decisionFor(c),own.decisionFor(c))
    assert.match(bridge.firstStep(c),/同屏轮流/)
    assert.match(data.scope,/同屏/)
    assert.ok(data.tags.length>=3)
    data.tags.length=0
    assert.ok(bridge.describeMechanism(c).tags.length>=3)
    const pad=bridge.inputGuide(c,{direct:false})
    assert.equal(pad.touch,pad.buttons)
    assert.notEqual(pad.touch,bridge.inputGuide(c).touch)
    const menu=bridge.choicesFor(createScene,c)
    assert.equal(menu.flow.measurement.reading.ticks,pattern==='pulse'?4:12)
    assert.equal(bridge.chooseFeel(c,c.feel),null)
    assert.equal(bridge.chooseFeel({...c,tempo:'watch'},'weight').key,'~weight.watch')
    assert.equal(bridge.chooseFeel(c,'weight').preview.feel,'weight')
    assert.equal(c.feel,'flow')
  }
})
test('键带是可变的独立布尔对象数组，输出确定、可 JSON 复播、与 AA 记录逐帧一致',()=>{
  const {examples}=record('evidence')
  for(const t of examples){
    assert.deepEqual(replay(t.config,t.runs),t.end)
    if(t.touch||t.mistake)continue
    const c=Object.freeze(t.config)
    const tape=bridge.winScript(c)
    assert.deepEqual(tape.map(pack),t.runs.flatMap(([m,n])=>Array(n).fill(m)))
    assert.equal(new Set(tape).size,tape.length)
    assert.ok(tape.every(k=>Object.keys(k).length===5&&['left','right','up','down','action'].every(key=>typeof k[key]==='boolean')))
    const original=JSON.parse(JSON.stringify(tape))
    tape[0].left=!tape[0].left
    assert.deepEqual(bridge.winScript(c),original)
    const g=createScene(c)
    for(const k of original)g.step(dt,k)
    assert.deepEqual(g.snapshot(),t.end)
  }
})
test('旧同局 A/B 两条均可到达目标，首灯换手、步数和体力差仍然成立',()=>{
  for(const {config,A,B} of record('branches')){
    for(const route of [A,B]){
      const end=replay(config,route.runs)
      assert.equal(end.status,'won')
      assert.equal(end.history[0].left,route.first.energy)
      assert.equal(end.history[0].steps,route.first.steps)
    }
    if(config.pattern==='sweep')assert.equal(B.first.switches-A.first.switches,2)
    if(config.pattern==='switch')assert.equal(A.first.steps-B.first.steps,2)
    if(config.pattern==='pulse')assert.equal(B.first.energy-A.first.energy,1)
  }
})
test('从快照纠错，交接前显示梯费加回程，错局与暂停立即清除',()=>{
  for(const pattern of patterns){
    const c=sample(pattern),g=createScene(c)
    let s=g.snapshot()
    function press(key){g.step(dt,key?{[key]:true}:{});do{g.step(dt,{});s=g.snapshot()}while(s.pending||s.move)}
    if(pattern==='sweep'){
      press('up');press('right');press('right')
      assert.match(bridge.feedbackFor(c,s),/扣一步/)
    }
    if(pattern==='switch'){
      press('right');press('right');press('up');press('left');press('left')
      assert.equal(s.canPass,true)
      assert.equal(s.energy,8)
      assert.match(bridge.feedbackFor(c,s),/9 枚.*不够/)
    }
    if(pattern==='pulse'){
      press('action');press('action')
      while(Math.abs(s.landing-s.center)>s.window)press()
      press('action')
      assert.match(bridge.feedbackFor(c,s),/断连/)
    }
    assert.equal(bridge.feedbackFor(c,{...s,mode:'paused'}),'')
    assert.equal(bridge.feedbackFor(c,{...s,seed:c.seed+1}),'')
  }
})
test('不同取键时刻不能混用。慢速下用屏幕帧带可完成',()=>{
  for(const pattern of patterns){
    const c={...sample(pattern),target:7,tempo:'think',feel:'weight'}
    const keys=bridge.winScript(c)
    assert.notEqual(replayScreen(c,keys,540).status,'won')
    const tape=screenScript(c)
    assert.equal(replayScreen(c,tape).status,'won')
    assert.ok(tape.length>keys.length)
  }
})
