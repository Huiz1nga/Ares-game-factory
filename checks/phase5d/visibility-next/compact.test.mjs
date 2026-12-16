import {test} from 'node:test'
import assert from 'node:assert/strict'
import {compactStatus} from './compact.mjs'
import {createScene as dispatch} from '../../../production/forge/dispatch/index.mjs'
import {createScene as deduce} from '../../../production/forge/deduce/index.mjs'
import {createScene as survive} from '../../../production/forge/survive/index.mjs'
const create={dispatch,deduce,survive}
const config=(engine,pattern)=>({engine,pattern,seed:3187,target:5,feel:'flow',world:'neon',difficulty:'normal'})
const snap=(engine,pattern)=>create[engine](config(engine,pattern)).snapshot()
const tap=(scene,key)=>{scene.step(1/60,{[key]:true});scene.step(1/60,{})}
test('不能确定时留空，暂停和结算保留外壳提示',()=>{
  assert.equal(compactStatus(), '')
  assert.equal(compactStatus({engine:'other'},{status:'playing'}),'')
  for(const engine of Object.keys(create))for(const p of ['sweep','switch','pulse']){
    const c=config(engine,p),s=snap(engine,p)
    const need=engine==='survive'?'cores':engine==='deduce'?'options':p==='switch'?'stock':p==='pulse'?'window':'lanes'
    for(const sample of [null,{}, {status:'playing'}, {...s,[need]:null},{...s,mode:'paused'},
      {...s,status:'won'},{...s,status:'lost'},{...s,engine:'wrong'}]){
      assert.equal(compactStatus(c,sample),'')
    }
  }
})
test('调度开窗目标和艇的到达、在途分别来自真实快照',()=>{
  const c=config('dispatch','pulse'),g=dispatch(c)
  const id=g.snapshot().window.id
  if(id!==1)tap(g,id===2?'right':'left')
  for(let i=0;i<24;i++)g.step(1/60,{})
  tap(g,'action')
  const first=g.snapshot(),line=compactStatus(c,first)
  assert.ok(line.startsWith(first.lanes[id].name))
  assert.ok(line.includes('需'+first.window.need+'艇'))
  assert.match(line,/已到0 在途1$/)
  for(let i=0;i<first.flight;i++)g.step(1/60,{})
  assert.match(compactStatus(c,g.snapshot()),/已到1$/)
  const v=g.snapshot()
  assert.equal(compactStatus(c,{...v,window:{...v.window,need:9}}),'')
})
test('急件比当前选中更早截止时显示港名与真实需求，不把收单状态当作开放',()=>{
  const c=config('dispatch','sweep'),g=dispatch(c),s=g.snapshot()
  const l=[...s.lanes].sort((a,b)=>a.remaining-b.remaining)[0]
  const result=compactStatus(c,s)
  assert.ok(result.startsWith(l.name))
  assert.ok(result.includes('需'+l.need+'艇'))
  const unopened={...s,lanes:s.lanes.map(x=>({...x,ready:false}))}
  assert.equal(compactStatus(c,unopened),'')
})
test('装箱显示库存和本单数量，静置一秒最多一次整秒变化',()=>{
  const c=config('dispatch','switch'),g=dispatch(c),s=g.snapshot()
  const start=compactStatus(c,s)
  assert.ok(start.includes('备果'+s.stock[0]+'/'+s.order[0]+' 纸'+s.stock[1]+'/'+s.order[1]))
  const shown=new Set([start])
  for(let i=0;i<60;i++){g.step(1/60,{});shown.add(compactStatus(c,g.snapshot()))}
  assert.equal(shown.size,2)
})
test('核票随选项和核对步骤变化，不求解路线，保留错误反馈',()=>{
  for(const p of ['sweep','switch','pulse']){
    const c=config('deduce',p),g=deduce(c)
    for(let i=0;i<3;i++){
      const s=g.snapshot(),text=compactStatus(c,s),option=s.options[s.selected]
      if(p==='pulse')assert.ok(text.endsWith(s.prompt))
      if(p==='sweep')assert.ok(text.includes(s.notes[0].replace(/\s+/g,'')))
      if(p==='switch')assert.ok(text.includes(option.mark+'扣'+option.stripes+'纹'))
      tap(g,'right')
    }
    tap(g,'up')
    const v=g.snapshot()
    if(p!=='pulse')assert.ok(compactStatus(c,v).includes('0/2'))
    tap(g,'action')
    const w=g.snapshot()
    assert.ok(w.feedback)
    assert.equal(compactStatus(c,w),w.feedback)
    assert.equal(compactStatus(c,{...w,settling:10}),'')
  }
})
test('生存急迫提示优先，场上同一对物件顺序颠倒时方位不变',()=>{
  const c=config('survive','switch'),s=snap('survive','switch')
  assert.equal(compactStatus(c,s),compactStatus(c,{...s,cores:[...s.cores].reverse()}))
  assert.equal(compactStatus(c,{...s,foes:[{state:'aim'}]}),'生命'+s.hp+' · 侧移避红线')
  assert.equal(compactStatus(c,{...s,cores:[s.cores[0]]}),'')
  assert.equal(compactStatus(c,{...s,cores:[{...s.cores[0],x:null},s.cores[1]]}),'')
})
test('多组合法输入校验纯函数、无空值冒充数字、无修改快照',()=>{
  for(const [engine,factory] of Object.entries(create)){
    for(const pattern of ['sweep','switch','pulse'])for(const difficulty of ['easy','normal','hard']){
      for(const seed of [3,545,8712]){
        const c=Object.freeze({...config(engine,pattern),difficulty,seed})
        const g=factory(c)
        for(let i=0;i<240;i++){
          g.step(1/60,{right:i%63===0,action:i%77===0,down:i%97===0})
          if(i%6)continue
          const s=g.snapshot(),copy=structuredClone(s)
          const value=compactStatus(c,s)
          assert.equal(value,compactStatus(c,copy))
          assert.doesNotMatch(value,/NaN|undefined|null|Infinity|\r|\n/)
          assert.deepEqual(s,copy)
        }
      }
    }
  }
})
