import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {observedEffect as effect} from './index.mjs'
import {createHarvest} from '../../../production/forge/harvest/index.mjs'
import {frames,pull,tap,grow} from '../../../production/forge/harvest/tests/scenarios.mjs'
import {recipe,expand,input} from '../../../checks/phase6/first-decision/recipes.mjs'

const config=(engine,pattern='sweep')=>({engine,pattern,seed:42,target:5,world:'alpine',feel:'flow',difficulty:'normal'})
const factory=async c=>(await import('../../../production/forge/'+c.engine+'/index.mjs')).createScene
function play(c,create,tape,length=tape.length){
  const g=create(c),a=g.snapshot()
  for(let n=0;n<length;n++)g.step(1/60,input(tape[n]||'.'))
  const b=g.snapshot(),text=effect(c,a,b)
  assert.equal(typeof text,'string')
  assert.ok(text.length<=22&&!/NaN|undefined|Infinity|null|[<>\r\n]/u.test(text),text)
  assert.equal(effect(c,a,a),'')
  assert.equal(effect(c,b,b),'')
  return {a,b,text}
}

test('采收 · 采到、拉断进度、浇水、加工和回售均以已结算物品为准',()=>{
  const c={engine:'harvest',target:5},g=createHarvest(),a=g.snapshot()
  pull(g)
  assert.equal(effect(c,a,g.snapshot()),'袋中果实+1')
  g.reset()
  frames(g,90,{action:true})
  assert.equal(effect(c,a,g.snapshot()),'拉枝过紧，已连续失手1次')
  g.reset()
  tap(g,'water',1)
  assert.equal(effect(c,a,g.snapshot()),'第2格已浇水')
  g.reset()
  grow(g,0);tap(g,'harvest',0);pull(g,0)
  const stock=g.snapshot()
  tap(g,'process')
  assert.equal(effect(c,stock,g.snapshot()),'果汁已上架，袋中剩0枚果实')
  const bottled=g.snapshot()
  tap(g,'deliver')
  assert.equal(effect(c,bottled,g.snapshot()),'交付果汁1瓶，金币+8')
  g.reset();pull(g)
  const fruit=g.snapshot()
  tap(g,'sell')
  assert.equal(effect(c,fruit,g.snapshot()),'袋中果实−1，金币+3')
})

test('两路同分仍能看出不同选择，固定时长并独立开局',async()=>{
  for(const [engine,pattern,expect] of [
    ['traverse','sweep',['在蓝泉补过油，灯油剩64','走了近路，灯油剩54']],
    ['survive','sweep',['拾到1枚提速光团','护盾在身']],
    ['dispatch','switch',['库存有1份果、1张纸','库存有0份果、2张纸']],
    ['story','pulse',['灯油+1，绳索−2，小砚+1心','灯油−2，绳索+1，阿柚+1心']],
    ['deck','sweep',['回收一张牌，能量+1','能量−1，灯光+2']],
    ['tactics','switch',['移到5行4列','移到3行3列']],
    ['settle','sweep',['建好水塔，材料−2','建好住宅，材料−2']]
  ]){
    const c=config(engine,pattern),create=await factory(c)
    const {a,b,settle}=engine==='traverse'?{a:expand('ru152 u48'),b:expand('lu50 u150'),settle:0}:recipe(c,create)
    const ends=[a,b].map(t=>play(c,create,t,Math.max(a.length,b.length)+settle))
    assert.equal(ends[0].b.score,ends[1].b.score,engine)
    assert.deepEqual(ends.map(r=>r.text),expect,engine)
    if(engine==='traverse')assert.deepEqual(ends.map(r=>r.b.visited),[1,0])
    if(engine==='survive')assert.deepEqual(ends.map(r=>[r.b.shield,r.b.wind]),[[0,1],[1,0]])
    if(engine==='dispatch')assert.deepEqual(ends.map(r=>r.b.stock),[[1,1],[0,2]])
  }
})

test('预览、在途和时间变化不冒充结算，不猜测下一步',async()=>{
  const c=config('dispatch','switch'),create=await factory(c)
  assert.equal(play(c,create,['a']).text,'纸坊在途1艇，空闲1艇')
  assert.equal(play(c,create,['a'],60).text,'纸坊已到1艇，空闲1艇')
  for(const [engine,tape] of [['story','.15 a3 .18'],['settle','a3 .18'],['deck','r3 .18'],
    ['harvest','a30'],['idle','.300'],['aim','l12'],['drive','a6'],['survive','r9'],['relay','a2 .20']]){
    const cfg=config(engine)
    const {a,b,text}=play(cfg,engine==='harvest'?createHarvest:await factory(cfg),expand(tape))
    if(engine==='story'){assert.notDeepEqual(a.stock,b.stock);assert.deepEqual(a.committed,b.committed)}
    assert.equal(text,'',engine)
    const noise={...a,hint:'下一步的秘密',cursor:55,selected:101,time:30,velocity:17,speed:888,vx:-50,x:23}
    assert.equal(effect(cfg,a,noise),'',engine)
  }
  const a=create(c).snapshot(),b=play(c,create,['a'],60).b
  for(const invalid of [null,{},a,{...b,target:7},{...b,seed:99},{...b,engine:'deck'},{...b,status:'error'}])
    assert.equal(effect(c,a,invalid),'')
  assert.equal(effect(c,b,a),'')
  assert.equal(effect(null,a,b),'')
  assert.equal(effect({engine:'unknown',pattern:'sweep'},a,b),'')
  assert.equal(effect(c,a,{...b,lanes:[null]}),'')
  assert.equal(effect(c,a,{...b,stock:[NaN,1],lanes:null}),'')
  assert.doesNotMatch(await readFile(new URL('index.mjs',import.meta.url),'utf8'),/\bimport\b|\bdocument\b|\bwindow\b|\bfetch\b/)
})

test('公开输入回归 · 覆盖25种玩法的三种模式和接力玩法',async t=>{
  const engines='traverse survive dispatch story deck quest settle tactics circuit idle workshop merge logic collect construct expedition drive jump fly sport pulse aim duel stealth deduce relay'.split(' ')
  let pairs=0,different=0,sameScore=0,empty=0,max=0
  for(const engine of engines)for(const pattern of ['sweep','switch','pulse']){
    const c=config(engine,pattern),create=await factory(c)
    const {a,b,settle}=engine==='relay'?{a:['r'],b:['l'],settle:15}:recipe(c,create)
    const [left,right]=[a,b].map(tape=>play(c,create,tape,Math.max(a.length,b.length)+settle))
    pairs++
    for(const r of [left,right]){
      if(!r.text)empty++
      max=Math.max(max,r.text.length)
      const copy=structuredClone(r)
      assert.equal(effect(c,r.a,r.b),r.text)
      assert.deepEqual(r,copy)
    }
    if(left.text!==right.text){
      different++
      if(left.b.score===right.b.score&&left.text&&right.text)sameScore++
    }
  }
  assert.equal(pairs,78)
  t.diagnostic(JSON.stringify({pairs,different,sameScore,empty,max}))
})
