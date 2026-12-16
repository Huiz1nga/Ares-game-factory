import test from 'node:test'
import assert from 'node:assert/strict'
import {createSignalAid} from '../index.mjs'
import {createGestures} from '../../../../production/forge/expedition/adapter.mjs'
import {config,patterns,engines,modes} from './scenes.mjs'

const games={}
for(const e of engines)games[e]=(await import('../../../../production/forge/'+e+'/index.mjs')).createScene
function setup(engine,pattern,options={}) {
  const c=config(engine,pattern,'mono','neon',options)
  const scene=games[engine](c),aid=createSignalAid(c)
  const step=(n,keys={})=>{for(let i=0;i<n;i++)scene.step(1/60,keys)}
  const press=key=>{step(1,{[key]:true});step(24)}
  return {c,scene,s:scene.snapshot,aid,step,press,read:()=>aid.read(scene.snapshot())?.text}
}
test('single-function embedding, public snapshots only, no stale fallback',async()=>{
  const f='export '+createSignalAid.toString()
  const src=await import('data:text/javascript;base64,'+Buffer.from(f).toString('base64'))
  for(const input of [null,{},config('unsupported','sweep'),config('deck','test'),config('deck','pulse','mono','neon',{target:4})])
    assert.equal(src.createSignalAid(input),null)
  const {c,s}=setup('deck','pulse'),aid=src.createSignalAid(c)
  for(const bad of [null,{},...['paused','ready','lost','won'].map(mode=>({...s(),mode})),
    {...s(),status:'won'},{...s(),hand:[]},{...s(),pattern:'switch'},{...s(),target:3},{...s(),seed:77}])
    assert.equal(aid.read(bad),null)
  assert.ok(aid.read(s()))
  assert.equal(aid.draw(null,s()),false)
  assert.equal(aid.drawStrip({canvas:{width:960,height:540}},s()),false)
})
test('9 engines × 3 routes × 4 worlds × 3 tiers, rolling feels / targets / styles, replay has identical public state',()=>{
  let i=0
  for(const e of engines)for(const p of patterns)for(const w of ['neon','dusk','alpine','ink'])
    for(const [j,tier] of ['easy','normal','hard'].entries()){
      const c=config(e,p,modes[(i+j)%4],w,{difficulty:tier,feel:['flow','snap','weight'][(i+Math.floor(i/3))%3],
        seed:i%5===1?1:i%5===4?9999:1+i*1759%9999,target:[3,5,7][(j+Math.floor(i/3))%3]})
      i++
      const scene=games[e](c),control=games[e](c),aid=createSignalAid(c),start=scene.snapshot()
      const r=aid.read(start)
      assert.ok(r?.text,JSON.stringify(c))
      assert.deepEqual(r,aid.read({...start,mode:'playing'}))
      assert.ok(r.items.length>=2&&r.items.length<=3)
      assert.deepEqual(scene.snapshot(),start)
      for(let t=0;t<65;t++){
        const keys={right:t<5,action:t===12||t===45,left:t===31,down:t===42,up:t===54}
        scene.step(1/60,keys);control.step(1/60,keys)
        if(t%7===0){
          const s=scene.snapshot(),copy=structuredClone(s)
          aid.read(s)
          assert.deepEqual(s,copy)
        }
      }
      assert.deepEqual(scene.snapshot(),control.snapshot(),JSON.stringify(c))
      scene.reset()
      assert.deepEqual(aid.read(scene.snapshot()),r)
    }
  assert.equal(i,324)
})
test('three physical slots retain order after a new blue card enters locked, recycling is not casting',()=>{
  const {s,read,press,aid}=setup('deck','pulse')
  assert.deepEqual(aid.read(s()).items.map(i=>i.symbol),['drop','flame','leaf'])
  press('action')
  assert.equal(read(),'左牌蓝，中牌红，右牌蓝 · 锁')
  assert.equal(s().resting,2)
  press('action')
  assert.equal(s().denied,1)
  press('down')
  assert.equal(read(),'左牌蓝 · 回收，中牌红 · 回收，右牌蓝 · 锁')
  press('up')
  assert.doesNotMatch(read(),/回收/)
  const easy=setup('deck','pulse',{difficulty:'easy'})
  easy.press('action')
  assert.doesNotMatch(easy.read(),/锁/)
})
test('logic suspends cues during movement, merge differentiates selected fruit and current rank',()=>{
  const l=setup('logic','switch')
  l.step(1,{right:true})
  assert.ok(l.s().motionFrames>0);assert.equal(l.read(),undefined)
  l.step(15);assert.match(l.read(),/叉号/)
  const m=setup('merge','switch')
  m.press('action');m.press('right')
  assert.equal(m.read(),'已选 柠檬 1，当前 桃子 2')
  m.press('action')
  assert.equal(m.s().score,0)
  assert.doesNotMatch(m.read(),/已选/)
})
test('expedition ship inventory and pouch are distinct until actual delivery; empty tide and oxygen priorities',()=>{
  const {s,read,c,step}=setup('expedition','switch')
  const nav=createGestures(c)
  function tap(pt){
    assert.equal(nav.tap(pt.x,pt.y,s()),true)
    for(let t=0;t<500&&nav.pending();t++)step(1,nav.step(s())||{})
    assert.equal(nav.pending(),false)
  }
  tap(s().sites[0]);assert.equal(read(),'带 日0 月1，存 日0 月0')
  tap(s().home);assert.match(read(),/停靠/);assert.equal(s().stock.moon,0)
  step(s().unloadFrames)
  assert.equal(read(),'带 日0 月0，存 日0 月1');assert.equal(s().score,0)
  const t=setup('expedition','pulse')
  assert.match(t.read(),/右开/);t.step(t.s().period*60+1);assert.match(t.read(),/左开/)
  t.step(270,{down:true})
  assert.ok(t.s().air<2.6);assert.match(t.read(),/氧气不足/)
  t.step(240)
  assert.equal(t.s().rescues,1);assert.doesNotMatch(t.read(),/氧气不足/)
})
test('three-dimensional fork labels clear on actual spring use. No permanent free canvas area in either motion game',()=>{
  const {step,read,aid,s}=setup('traverse','sweep')
  assert.equal(aid.inline,false);assert.match(read(),/左岔 · 泉/)
  for(const key of ['up','left','up','up']){step(45,{[key]:true});step(20)}
  assert.equal(s().springs[0],true);assert.match(read(),/泉已用/)
  const m=setup('survive','switch')
  assert.equal(m.aid.inline,false);assert.match(m.read(),/右 · 护盾/)
  for(let i=0;i<120&&!m.s().score;i++){
    const {x,y,cores:[p]}=m.s()
    m.step(1,{right:x<p.x-4,left:x>p.x+4,up:y>p.y+4,down:y<p.y-4})
  }
  assert.equal(m.s().score,1);assert.match(m.read(),/上 · 护盾.*下 · 加速/)
  m.press('action');assert.match(m.read(),/冷却/)
})
test('two desks use the highlighted host column; covered items, wait and invalid sites are distinct',()=>{
  const a=setup('collect','sweep')
  assert.equal(a.s().board.filter(x=>x==='table').length,2)
  assert.equal(a.read(),'放茶壶，第7列茶桌')
  const b=setup('collect','pulse')
  b.press('up')
  assert.ok(!b.s().available.includes(b.s().cursor));assert.match(b.read(),/被挡/)
  const t=setup('tactics','pulse')
  assert.match(t.read(),/可布灯/)
  t.press('action');assert.match(t.read(),/不可选/)
  assert.match(setup('tactics','switch').read(),/等待/)
})
test('circuit reports two wrong connections only after animation, not the colour of an arbitrary cell',()=>{
  const {step,s,read}=setup('circuit','pulse')
  assert.match(read(),/星灯 0\/3，月灯 0\/2/)
  step(1,{action:true});assert.ok(s().animating);assert.equal(read(),undefined)
  step(30)
  assert.equal(read(),'星灯 2/3，月灯 0/2，错接 2 处')
  const text=read()
  step(1,{right:true});step(20);assert.equal(read(),text)
})

test('counterexample: a wrong placement really ends a one-heart round, no residual advice over the end screen',()=>{
  const {step,s,read}=setup('collect','sweep',{seed:1,target:7,difficulty:'hard',look:null,world:'ink'})
  assert.equal(s().hp,1)
  step(6,{right:true});step(3);step(1,{action:true})
  assert.equal(s().event,'miss')
  assert.equal(s().status,'lost')
  assert.equal(read(),undefined)
})
