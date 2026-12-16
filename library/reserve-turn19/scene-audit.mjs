// Actual unmodified local short games. No display needed. Start each fork anew.
// A dot in a tap script means waiting one tap interval (30 simulation frames).
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {mappings} from './mapping.mjs'

const observations={}
async function start(key,seed=73){
  const [engine,pattern]=key.split('.')
  const {createScene}=await import('../../production/forge/'+engine+'/index.mjs')
  const g=createScene({engine,pattern,world:'dusk',feel:'flow',difficulty:'normal',seed,target:5})
  function frames(n,input={}){for(let i=0;i<n;i++)g.step(1/60,input)}
  function taps(...keys){
    for(const k of keys){
      frames(1,k==='.'?{}:{[k]:true})
      frames(29)
    }
    return g.snapshot()
  }
  return {s:()=>g.snapshot(),frames,taps}
}
function compare(key,reason,a,b,fields){
  const summary=s=>Object.fromEntries(fields.split(' ').map(field=>{
    const value=s[field]
    assert.notEqual(value,undefined,field)
    return [field,typeof value==='number'?+value.toFixed(4):value]
  }))
  const left=summary(a),right=summary(b)
  assert.notDeepEqual(left,right)
  ;(observations[key]??=[]).push({reason,a:left,b:right})
}
for(const key of ['idle.sweep','idle.switch']){
  const a=(await start(key)).taps('action'),b=(await start(key)).taps('.')
  assert.ok(a.mineRate>b.mineRate&&a.coins<b.coins)
  compare(key,'立即升级 / 暂存币',a,b,'coins quarry mineRate')
}
{
  const key='idle.switch'
  const a=(await start(key)).taps('up'),b=(await start(key)).taps('down')
  assert.ok(a.mineRate>b.mineRate&&a.forgeRate<b.forgeRate)
  compare(key,'矿井优先 / 熔炼优先',a,b,'power mineRate forgeRate')
  async function spend(sell){
    const g=await start(key)
    g.frames(390)
    const ready=g.taps('right','right')
    assert.ok(ready.available[2]&&ready.available[3]&&ready.crystals===ready.buildCrystals)
    return g.taps(sell?'action':'.','right','action')
  }
  const c=await spend(true),d=await spend(false)
  assert.equal(c.event,'blocked')
  assert.ok(c.sold===1&&c.coins>d.coins&&d.score>c.score)
  compare(key,'出售一晶再建楼 / 留下晶石建楼',c,d,'event sold crystals coins score')
}
{
  const key='workshop.switch'
  const order=async price=>{
    const g=await start(key,42)
    const quote=g.taps('action','right','action','right',price)
    assert.equal(quote.order.budget,4)
    return g.taps('action')
  }
  const a=await order('up'),b=await order('down')
  assert.ok(a.rejected===1&&b.rejected===0&&a.revenue<b.revenue&&b.shipped===1)
  compare(key,'同一预算，高价 / 低价',a,b,'rejected goods revenue coins shipped')
  async function afterSale(upgrade){
    const g=await start(key,42)
    const sales=g.taps('action','right','action','action','right','down','action','down','action','right')
    assert.ok(sales.shipped===2&&sales.available[3])
    const next=g.taps(upgrade?'action':'.')
    // Workshop explicitly protects one restock. The second restock reveals liquidity.
    assert.ok(next.available[0])
    return g.taps('right','action','action')
  }
  const c=await afterSale(true),d=await afterSale(false)
  assert.ok(c.coins<d.coins&&c.batch>d.batch&&c.raw<d.raw&&c.event==='blocked')
  compare(key,'售后添炉 / 留钱，随后都尝试两次进货',c,d,'coins level batch event raw')
}
{
  const key='story.pulse'
  const a=(await start(key)).taps('left','action','action'),b=(await start(key)).taps('right','action','action')
  assert.ok(a.phase==='choice'&&b.phase==='choice'&&a.history.length===1&&b.history.length===1&&a.committed.oil<b.committed.oil&&a.committed.rope>b.committed.rope)
  compare(key,'花油换绳 / 花绳换油，进入下一站',a.committed,b.committed,'oil rope')
}
{
  const key='expedition.sweep'
  async function collect(leave){
    const g=await start(key)
    assert.deepEqual([...new Set(g.s().sites.map(x=>x.mass))].sort(),[1,2])
    g.frames(28,{left:true,down:true});g.frames(27,{left:true});g.frames(12)
    const packed=g.taps('action')
    assert.ok(packed.load===1&&packed.score===0&&packed.capacity===2)
    g.frames(28,leave?{right:true,up:true}:{})
    g.frames(27,leave?{right:true}:{})
    g.frames(336)
    return g.s()
  }
  const a=await collect(true),b=await collect(false)
  assert.equal(a.score,1)
  assert.ok(a.returns===1&&b.rescues===1&&b.dropped===1&&b.score===0)
  compare(key,'采后返船 / 水下停到缺氧',a,b,'returns score rescues dropped penalty')
}
{
  const key='deck.pulse'
  const a=(await start(key)).taps('action','right','action','right','action','.','.')
  const b=(await start(key)).taps('right','action','left','action','right','right','action')
  assert.ok(a.plays===3&&b.plays===3&&a.bonus>b.bonus&&a.chains===1&&b.chains===0&&a.score>b.score)
  compare(key,'相同三牌，按槽 1→2→3 / 2→1→3',a,b,'plays chains bonus score light energy')
}
{
  const key='deck.sweep'
  const a=(await start(key)).taps('action','right','down','action')
  const b=(await start(key)).taps('action','right','up','action')
  assert.ok(a.event==='recycle'&&a.energy>b.energy&&a.light<b.light)
  compare(key,'同一手牌，回收 / 立即打出',a,b,'event energy light')
}
{
  // Mechanically valid but no matching source relationship in this scan.
  const key='traverse.pulse'
  async function route(branch){
    const g=await start(key)
    const target=g.s().next[branch]
    for(let i=0;i<156;i++){
      const {x}=g.s()
      g.frames(1,{up:true,right:x<target.x-.5,left:x>target.x+.5})
    }
    return g.s()
  }
  const a=await route('spring'),b=await route('near')
  assert.ok(a.branches[0]==='spring'&&b.branches[0]==='near'&&a.visited>b.visited&&a.fuel>b.fuel)
  compare(key,'合成机制检查，经过补给泉 / 走捷径',a,b,'visited fuel')
}
assert.deepEqual(Object.keys(observations).sort(),[...new Set(Object.values(mappings).map(x=>x[0]))].sort())
if(process.argv.includes('--verify')){
  const saved=JSON.parse(readFileSync(new URL('scene-deltas.json',import.meta.url),'utf8'))
  assert.deepEqual(observations,saved)
  console.log('Verified',Object.values(observations).flat().length,'local A/B cases in',Object.keys(observations).length,'variants')
}else console.log(JSON.stringify(observations,null,2))
