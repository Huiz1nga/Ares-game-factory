import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as mod from '../index.mjs'
import {goalsFor,wrapGoal} from '../../../goals/index.mjs'
import {kinds,scenes,config,make,controls,dt,exercise,replay} from './cases.mjs'
const {guestFor,wrapGuest}=mod
test('只有三个开关。按目标给预览，预览副本不能改规则',()=>{
  assert.deepEqual(Object.keys(mod),['guestFor','wrapGuest'])
  assert.equal(guestFor(),null)
  for(const engine of [...kinds,'dispatch','quest','idle'])for(const pattern of ['sweep','switch','pulse']){
    const descriptor=guestFor({engine,pattern})
    assert.equal(!!descriptor,['settle.sweep','workshop.pulse','story.sweep'].includes(engine+'.'+pattern))
    if(descriptor){
      assert.equal(descriptor.conditions.length,2)
      assert.match(descriptor.conditions[0],/5/)
      assert.deepEqual(Object.keys(descriptor),['title','description','conditions'])
      descriptor.conditions.length=0
      assert.equal(guestFor({engine,pattern}).conditions.length,2)
    }
  }
  for(const engine of kinds)for(const target of [3,5,7]){
    const c=config(engine,{target})
    const s=make(c).snapshot()
    if(s.budget)assert.ok(guestFor(c).description.includes(s.budget.limit+' 格'))
    assert.equal(s.goal.complete,false)
    assert.equal(s.goal.baseStatus,'playing')
  }
})
test('主动选择了错误分支或参数就拒绝，不静默降成普通局',()=>{
  assert.throws(()=>wrapGuest({}),TypeError)
  for(const d of [{target:0},{target:'5'},{target:null},{target:4},{seed:0},{seed:10000},{seed:1.2},{seed:NaN},
    {engine:'dispatch',pattern:'switch'},{engine:'quest'},{engine:null},{pattern:'switch'},
    {world:'none'},{feel:'fast'},{difficulty:'mid'}]){
    const c=config('story',d)
    assert.equal(guestFor(c),null)
    assert.throws(()=>wrapGuest(()=>assert.fail('先拒绝再建局'))(c),RangeError)
  }
  for(const k of ['seed','target','feel','world','difficulty']){
    const c=config('settle')
    delete c[k]
    assert.throws(()=>make(c),RangeError)
  }
  assert.throws(()=>wrapGuest(()=>({}))(config('story')),TypeError)
  assert.throws(()=>wrapGuest(()=>make(config('story')))(config('story')),/叠加/)
  assert.throws(()=>wrapGuest(()=>scenes.workshop(config('workshop')))(config('settle')),/不匹配/)
})
test('普通、decision、预算原入口与未知模式保留对象及入参，不与进阶叠加',()=>{
  for(const challenge of [undefined,null,'decision','budget','consequence','other']){
    const c=Object.freeze(config('workshop',{challenge}))
    const response={tag:'retained'}
    assert.equal(wrapGuest(incoming=>{assert.equal(incoming,c);return response})(c),response)
  }
  for(const engine of kinds){
    const c=Object.freeze(config(engine))
    const normal=goalsFor(c)
    const guest=guestFor(c)
    if(normal)assert.notEqual(normal.title,guest.title)
    const ref=make(c).snapshot()
    for(const create of [wrapGuest(wrapGoal(scenes[engine])),wrapGoal(wrapGuest(scenes[engine]))])
      assert.deepEqual(create(c).snapshot(),ref)
  }
})
test('独立模块无外部导入，通过 data 模块原样装载后完成三局',async()=>{
  const source=readFileSync(new URL('../index.mjs',import.meta.url),'utf8')
  assert.doesNotMatch(source,/\b(import|fetch|document|window|eval|require|makeDriver)\b/)
  const file=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
  for(const engine of kinds){
    const c=config(engine),{runs,end}=exercise(c)
    const a=file.wrapGuest(scenes[engine])(c)
    assert.deepEqual(replay(a,runs),end)
    assert.equal(end.status,'won')
    a.reset()
    assert.deepEqual(a.snapshot(),make(c).snapshot())
  }
})
test('保留音效接收者和额外字段，无回调时播放器可以发声',()=>{
  for(const engine of kinds){
    const c=config(engine),heard=[],ctx={}
    let src
    const a=wrapGuest(raw=>{
      assert.ok(!Object.hasOwn(raw,'challenge'))
      src={...scenes[engine](raw),tag:3,audio(context,active){
        assert.equal(this,src)
        assert.equal(ctx,context)
        heard.push(active)
      }}
      return src
    })(c)
    a.audio(ctx,true);a.audio(ctx,false)
    assert.equal(a.tag,3)
    assert.deepEqual(heard,[true,false])
    assert.equal(make(c).audio,undefined)
  }
})
test('毫秒不走时不会消费，空输入不通关，重来恢复计费、读秒和按键队列',()=>{
  for(const engine of kinds){
    const a=make(config(engine,{difficulty:'hard',target:3,feel:'weight'})),start=a.snapshot()
    for(const value of [0,-1,Infinity,NaN])a.step(value,{right:true,action:true})
    assert.deepEqual(a.snapshot(),start)
    a.step(dt,{action:true,right:true})
    a.reset();assert.deepEqual(a.snapshot(),start)
    for(let i=0;i<(start.seconds??60)*60;i++)a.step(dt,{})
    const end=a.snapshot()
    assert.equal(end.status,start.seconds?'lost':'playing')
    assert.equal(end.score,0);assert.equal(end.goal.complete,false)
    if(start.seconds)assert.match(end.goal.progress,/已超时/)
    a.reset();assert.deepEqual(a.snapshot(),start)
  }
})
test('预算不足预警与实际超支分开，最后一单仍计费，不把原局胜利当挑战胜利',()=>{
  let before=false
  const c=config('workshop',{target:3})
  const {scene,end}=exercise(c,{mistake:true,inspect(s){
    if(s.status==='playing'&&!s.budget.over&&s.hint.includes('预算已不够')){
      assert.match(s.goal.progress,/至少还需/);before=true
    }
  }})
  assert.ok(before)
  assert.equal(end.score,3);assert.equal(end.status,'lost');assert.equal(end.goal.baseStatus,'won')
  assert.equal(end.budget.firstOver.code,'deliver');assert.equal(end.budget.over,1)
  assert.match(end.hint,/原局完成，超出 1 格/)
  scene.reset();assert.equal(scene.snapshot().budget.spent,0)
  const a=make(c),p=controls(c,a)
  // 点选层提前过滤缺原料的工位，键盘可以走到该工位并尝试执行。
  p.step({right:true,action:true});p.wait(20)
  assert.equal(p.read().budget.spent,0)
  assert.ok(p.read().error)
  p.station(0);p.station(1);p.step({up:true})
  assert.match(p.read().hint,/小单/)
  const copy=p.read();copy.goal.complete=true;copy.budget.counts.press=888
  assert.equal(p.read().budget.counts.press,1)
  assert.equal(p.read().goal.complete,false)
})
test('园边住宅省预算，拆除退材料仍收费，零余额提示重来',()=>{
  const c=config('settle',{target:3}),a=make(c),p=controls(c,a)
  const id=p.read().cursor
  p.cell(id);p.tool('water')
  p.cell(id);p.tool('remove')
  assert.match(p.read().hint,/拆除退材料/)
  p.tool('remove')
  assert.equal(p.read().budget.spent,2)
  assert.equal(p.read().money,p.read().funds)
  p.cell(id);p.tool('home')
  assert.equal(p.read().budget.left,0)
  assert.match(p.read().hint,/预算用完/)
  p.cell(id);p.tool('park');p.tool('park')
  assert.match(p.read().hint,/已超支/)
  a.reset();assert.equal(p.read().budget.spent,0)
})
test('送信的锁定、持续长按、换人补券、预览、改口及重来不漏扣',()=>{
  for(const feel of ['flow','snap','weight']){
    const c=config('story',{difficulty:'easy',feel}),a=make(c),p=controls(c,a)
    const side=actor=>p.read().options.findIndex(o=>o.actor===actor)
    p.card(side(0));p.card(1);p.card(side(0))
    assert.equal(p.read().consequence.balance,1)
    p.card(0)
    assert.equal(p.read().consequence.balance,1);assert.equal(p.read().history.length,1)
    p.card(side(0));p.card(1)
    assert.equal(p.read().consequence.balance,0)
    const dir=side(0)?'right':'left'
    for(let i=0;i<90;i++)p.step({[dir]:true,action:true})
    assert.equal(p.read().consequence.rejected,1)
    assert.match(p.read().hint,/缺券/)
    assert.equal(p.read().score,2)
    p.wait(2);p.card(side(1));p.card(1)
    assert.equal(p.read().consequence.balance,1)
    assert.equal(p.read().score,3)
    a.reset()
    assert.deepEqual(p.read().consequence.ledger,[])
    assert.equal(p.read().consequence.rejected,0)
  }
})
test('送信唯一安全路可免券，双险局不误导换人就能赢',()=>{
  let mercy=0,both=0
  for(let seed=1;seed<=120;seed++){
    const c=config('story',{difficulty:'hard',target:7,feel:'snap',seed})
    exercise(c,{gap:2,inspect(s){
      if(s.consequence.entries.some(e=>e.mercy)){
        mercy++;assert.match(s.goal.progress,/救急免券/)
      }
    }})
    const a=make(c),p=controls(c,a,{gap:2})
    while(p.read().status==='playing'){
      const s=p.read()
      if(s.options.every(o=>o.warning)){
        both++;assert.match(s.hint,/都会失败/);break
      }
      const available=s.options.filter(o=>o.consequence.allowed&&!o.warning)
      assert.ok(available.length)
      p.card(s.options.indexOf(available.find(o=>o.actor===0)||available[0]))
      p.card(1)
    }
  }
  assert.ok(mercy>0&&both>0)
})
