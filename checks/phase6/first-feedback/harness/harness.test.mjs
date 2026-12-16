import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {available} from '../../../../fusion/weave/components.mjs'
import {createScene as workshop} from '../../../../production/forge/workshop/index.mjs'
import {measure,createProbe,describe,listGuides} from './index.mjs'
import {samples,demonstrate} from './examples.mjs'

const base={engine:'workshop',world:'ink',feel:'weight',pattern:'sweep',difficulty:'normal',seed:1177,target:3}
const example=JSON.parse(readFileSync(new URL('./example.json',import.meta.url),'utf8'))
const action={action:true},rest=frames=>({frames,keys:{}})
const tap=key=>[{[key]:true},rest(24)]
const patterns=['sweep','switch','pulse']

test('公开目录与 75 份操作说明相符，每个分支可即时创建、静置及重开',()=>{
  const guides=listGuides()
  assert.deepEqual([...new Set(guides.map(g=>g.engine))].sort(),[...available].sort())
  assert.equal(new Set(guides.map(g=>g.engine+'.'+g.pattern)).size,75)
  for(const {engine,pattern,task,controls,feedback,point} of guides){
    assert.ok(task&&controls&&feedback&&point)
    const c={...base,engine,pattern}
    const p=createProbe(c)
    const start=p.snapshot()
    const a=measure(c,[rest(65)])
    assert.deepEqual(a.active.end,a.idle.end)
    assert.equal(a.active.firstFeedback,null)
    assert.equal(a.active.firstInput,null)
    p.step(action);p.reset()
    assert.deepEqual(p.snapshot(),start)
    assert.equal(p.report().frames,0)
  }
  assert.equal(describe({engine:'pulse',pattern:'switch'}).action,null)
})

test('所有分支都有可复验的真实操作，未出手和负例也保留',()=>{
  const configs=samples(),witness=new Set()
  assert.equal(configs.length,300)
  for(const c of configs){
    const {report:r}=demonstrate(c)
    const a=r.active
    if(a.firstFeedback){
      assert.ok(a.firstInput&&a.firstInput.tick<=a.firstFeedback.tick)
      assert.notDeepEqual(a.firstFeedback.before,a.firstFeedback.after)
      assert.notDeepEqual(a.firstFeedback.after,a.firstFeedback.idleAtTick)
      witness.add(c.engine+'.'+c.pattern)
    }
    if(a.firstPoint)assert.ok(a.firstPoint.before.score<a.firstPoint.after.score)
    if(!a.firstInput)assert.deepEqual(a.end,r.idle.end)
    assert.equal(!!a.win,a.end.status==='won')
    assert.equal(!!a.loss,a.end.status==='lost')
    assert.equal(!!r.idle.win,r.idleAlso.win)
  }
  for(const {engine,pattern} of listGuides())assert.ok(witness.has(engine+'.'+pattern),engine+'.'+pattern)
})

test('单帧按下在慢速时排队，原料入库、交单与通关分开计时',()=>{
  const {config,inputs,options}=example
  const short=measure(config,[action])
  assert.equal(short.active.firstSample.frame,1)
  assert.equal(short.active.firstInput,null)
  assert.equal(short.active.firstFeedback,null)
  const r=measure(config,inputs,options),a=r.active
  assert.ok(a.firstFeedback.frame>a.firstSample.frame)
  assert.deepEqual(a.firstFeedback.keys,['action'])
  assert.deepEqual(a.firstFeedback.sampled,[])
  assert.ok(a.firstFeedback.after.raw>a.firstFeedback.before.raw)
  assert.equal(a.firstFeedback.after.score,0)
  assert.ok(a.firstPoint.after.shipped>a.firstPoint.before.shipped)
  assert.equal(r.relation,'feedback-first')
  assert.ok(r.leadSeconds>0)
  assert.equal(a.win,null)
  assert.equal(a.loss,null)
  assert.equal(r.idleAlso.firstFeedback,false)
  assert.equal(measure(config,[action],{tailFrames:3}).relation,'feedback-only')
})

test('simulation 按逐步生产快照验证，快照与报告均不外借状态',()=>{
  const c={...base,tempo:'think',look:'paper',grade:['#4a3929','#ad7331','#f7efd6',48,19,69,19]}
  const a=createProbe(c,{clock:'simulation'}),b=workshop(base)
  c.target=7
  for(const input of [action,{},...tap('right').slice(0,1),...Array(20).fill({}),action]){
    a.step(input);b.step(1/60,input)
    assert.deepEqual(a.snapshot(),b.snapshot())
  }
  const s=a.snapshot(),r=a.report()
  s.available.fill(false);r.active.firstFeedback.after.raw=9999
  assert.deepEqual(a.snapshot(),b.snapshot())
  assert.notEqual(a.report().active.firstFeedback.after.raw,9999)
  assert.equal(a.report().config.target,3)
  assert.equal(a.report().active.ticks,a.report().frames)
  assert.equal(a.report().active.end.produced,1)
  const p=measure(c,[{frames:120,keys:{right:true}}])
  assert.ok(p.active.ticks>p.idle.ticks)
  assert.equal(p.relation,'unobserved')
})

test('只动光标、无料加工、预览回信、被动到账和失误均不记首步',()=>{
  const cursor=measure(base,[...tap('right'),...tap('action')])
  assert.equal(cursor.active.end.raw,0)
  assert.equal(cursor.active.firstFeedback,null)
  const preview=measure({...base,engine:'story'},[...tap('action')])
  assert.equal(preview.active.end.phase,'reply')
  assert.equal(preview.active.firstFeedback,null)
  const passive=measure({...base,engine:'idle'},[...tap('right'),rest(960)])
  assert.ok(passive.active.end.passive>0&&passive.active.end.crystals>0)
  assert.equal(passive.active.firstFeedback,null)
  assert.equal(passive.idleAlso.firstFeedback,false)
  assert.equal(passive.idleAlso.firstPoint,false)
  const rotated=measure({...base,engine:'dispatch',pattern:'pulse'},[...tap('left'),rest(1800)])
  assert.ok(rotated.active.end.misses>0)
  assert.ok(rotated.idleAlso.loss)
  assert.equal(rotated.active.firstFeedback,null)
  assert.equal(rotated.active.firstPoint,null)
})

test('实付双产和卖晶入账可见，纯库存变化不算',()=>{
  for(const pattern of ['sweep','switch']){
    const c={...base,engine:'idle',pattern}
    const keys=[rest(960),...tap('right'),...tap('right')]
    assert.equal(measure(c,keys).active.firstFeedback,null)
    const r=measure(c,[...keys,action])
    const f=r.active.firstFeedback
    if(pattern==='switch')assert.ok(f.after.sold>f.before.sold&&f.after.coins>f.before.coins)
    else assert.ok(f.after.double&&f.after.invested>f.before.invested)
    assert.equal(r.relation,'feedback-only')
  }
})

test('首次核错不算进展，改正后首条证据仍可触发',()=>{
  const c={...base,engine:'deduce',seed:9999,difficulty:'easy'}
  const p=createProbe(c)
  const start=p.snapshot(),q=start.clue
  const correct=start.options.findIndex(o=>o.depart-q.dial-q.correction<0||o.depart-q.dial-q.correction>q.wait)
  function select(i){
    for(let n=0;n<3&&p.snapshot().selected!==i;n++){
      p.step(p.snapshot().selected<i?{right:true}:{left:true})
      for(let j=0;j<25;j++)p.step()
    }
    p.step(action)
    for(let j=0;j<40;j++)p.step()
  }
  select((correct+1)%start.options.length)
  assert.ok(p.snapshot().errors>0)
  assert.equal(p.report().active.firstFeedback,null)
  select(correct)
  assert.equal(p.report().active.firstFeedback.after.proof[0],correct)
  assert.equal(p.report().active.firstPoint,null)
})

// An actual player can read the station recommendation and the visible beat rail.
// Only ordinary keys go to the probe. Never infer victory from the score.
function finish(c){
  const p=createProbe(c),stream=[]
  for(let t=0;t<4500;t++){
    const s=p.snapshot()
    if(s.status!=='playing')break
    let input={}
    if(c.engine==='workshop'){
      const key=s.recommended!==s.selected?s.recommended>s.selected?'right':'left':s.available[s.selected]?'action':null
      if(!s.move&&t%6===0&&key)input={[key]:true}
    }else{
      const n=s.next
      if(n&&n.ticksUntil<=1&&(c.pattern==='sweep'?n.releaseInTicks>1:n.ticksUntil===1))input={[n.key]:true}
    }
    stream.push(input);p.step(input)
  }
  const r=p.report()
  assert.deepEqual(r,measure(c,stream))
  return {r,stream}
}
test('生产三分支完整通关，目标相同的进阶版可真实失败，结算后冻结',t=>{
  for(const pattern of patterns){
    const c={...base,pattern}
    const {r,stream}=finish(c)
    assert.ok(r.active.win)
    assert.equal(r.active.win.after.status,'won')
    assert.equal(r.active.end.score,c.target)
    const extra=measure({...c,challenge:'decision'},stream)
    assert.equal(extra.active.win,null)
    assert.equal(extra.active.loss.after.goal.baseStatus,'won')
    assert.equal(extra.active.end.goal.complete,false)
    assert.equal(extra.active.end.score,c.target)
    assert.deepEqual(measure(c,stream,{tailFrames:160}).active,r.active)
    const hard=finish({...c,target:7,difficulty:'hard',tempo:'relaxed'}).r
    assert.ok(hard.active.win)
    t.diagnostic([pattern,r.active.firstFeedback.frame,r.active.firstPoint.frame,r.active.win.frame,extra.active.loss.frame,hard.active.win.frame].join(' '))
  }
})
test('长按、双轨和点按三种节奏按自身音轨计时，静置会败',t=>{
  for(const pattern of patterns){
    const {r}=finish({...base,engine:'pulse',pattern,tempo:'relaxed'})
    assert.ok(r.active.win&&r.idle.loss)
    assert.equal(r.active.ticks,r.frames)
    assert.equal(r.active.firstFeedback.after.hits,1)
    assert.equal(r.active.firstPoint.after.hits,r.active.firstPoint.after.phrase)
    assert.equal(r.idleAlso.win,false)
    if(pattern==='sweep')assert.deepEqual(r.active.firstFeedback.keys,[])
    t.diagnostic([pattern,r.active.firstFeedback.frame,r.active.firstPoint.frame,r.active.win.frame,r.idle.loss.frame].join(' '))
  }
})

test('不接受越界配置、错别字、伪造状态、非布尔按键或不合法时长',()=>{
  for(const patch of [{engine:'../x'},{world:'unknown'},{seed:0},{seed:10000},{target:4},{score:5},{status:'won'},{tempo:'test'},{challenge:'any'}]){
    assert.throws(()=>measure({...base,...patch},[]))
  }
  for(const i of [[{jump:true}],[{left:'false'}],[{frames:0,keys:{}}],[{frames:2.1,keys:{}}],[{frames:1,keys:action,score:5}],[null],['action'],'',null]){
    assert.throws(()=>measure(base,i))
  }
  assert.throws(()=>measure(base,[],{clock:'real'}))
  assert.throws(()=>measure(base,[],{tailFrames:-1}))
  assert.throws(()=>measure(base,[],{win:true}))
  assert.equal(measure(base,[]).frames,0)
})
test('命令行只收标准输入 JSON，成功和错误可区分',()=>{
  const run=input=>spawnSync(process.execPath,[fileURLToPath(new URL('./cli.mjs',import.meta.url))],{encoding:'utf8',input})
  const ok=run(JSON.stringify(example)),bad=run('{"inputs":false}')
  assert.equal(ok.status,0)
  assert.deepEqual(JSON.parse(ok.stdout),measure(example.config,example.inputs,example.options))
  assert.equal(bad.status,1)
  assert.ok(JSON.parse(bad.stderr).error)
})
