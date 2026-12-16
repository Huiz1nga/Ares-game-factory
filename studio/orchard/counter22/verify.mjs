// node studio/orchard/counter22/verify.mjs [--browser] [--record]
import assert from 'node:assert/strict'
import {readFile, writeFile} from 'node:fs/promises'
import {plan,compact,readRecipe} from '../../forge/all.mjs'
import {buttons,factory,apply} from '../../../checks/phase5c/playback.mjs'
import {batonKit} from '../../highlights/portable/baton.mjs'
import * as api from './compare.mjs'

assert.deepEqual(Object.keys(api),['compare'])
const src=api.compare.toString()
assert(!/<\/script/i.test(src))
const standalone=(await import('data:text/javascript;charset=utf-8,'+encodeURIComponent('export '+src))).compare
const kit=batonKit()
const clone=v=>JSON.parse(JSON.stringify(v))
function freeze(o){
  if(o && typeof o==='object') {
    for(const v of Object.values(o)) freeze(v)
    Object.freeze(o)
  }
  return o
}
function check(c,a,b){
  const values=freeze(clone([c,a,b]))
  const out=api.compare(...values)
  assert.deepEqual(standalone(...values),out)
  if (out!==null) {
    assert.deepEqual(Object.keys(out).sort(),['detail','headline'])
    assert(out.headline.length>0 && out.headline.length<=22 && out.detail.length>0 && out.detail.length<=46)
  }
  return out
}
const ticks=runs=>runs.flatMap(([m,n])=>Array(n).fill(m))
function pack(list){
  const runs=[]
  for (const m of list) {
    if(runs.at(-1)?.[0]===m) runs.at(-1)[1]++
    else runs.push([m,1])
  }
  return runs
}
const snapshot=(scene,runs)=>{apply(scene,runs);return scene.snapshot()}
const step=(scene,m)=>{scene.step(1/60,buttons(m));return scene.snapshot()}
const ledger=s=>[s.score,s.coins,s.goods,s.raw,s.rejected,s.penalty]
const view=s=>Object.fromEntries(['time','remaining','score','coins','goods','raw','shipped','revenue',
  'rejected','penalty','event','level'].map(k=>[k,['time','remaining'].includes(k)?+s[k].toFixed(4):s[k]]))
const notes={bytes:Buffer.byteLength(src),cases:[]}
const pictures=[]
const targets={
  example:{
    first:[[1,17,0,0,0,0],[1,10,1,0,0,0]],
    final:[[1,17,0,0,0,0],[2,15,0,0,0,0]],
    forward:'这次多交1单，手里少2币', reverse:'这次少交1单，手里多2币'
  },
  alternate:{
    first:[[1,5,0,1,0,0],[0,1,1,1,1,4]],
    final:[[1,5,0,1,0,0],[1,8,0,1,1,4]],
    forward:'这次手里多3币，多扣4秒', reverse:'这次手里少3币，少扣4秒'
  }
}
let main
for(const [name,expected] of Object.entries(targets)) {
  const data=JSON.parse(await readFile(new URL(name+'.json',import.meta.url),'utf8'))
  assert.deepEqual(Object.keys(data).sort(),['alternative','clip','fork','lead','recipe'])
  const {recipe,lead,clip,alternative,fork}=data
  const p=plan(recipe.ids,recipe.options)
  assert.equal(p.status,'ready')
  assert.equal(new Set(recipe.ids).size,3)
  assert.deepEqual(compact(p),recipe)
  const c=readRecipe(recipe).config
  assert.deepEqual(c,p.config)
  assert.equal(c.engine,'workshop')
  assert.equal(c.pattern,name==='example'?'pulse':'switch')
  const make=await factory(c)
  for(const runs of [lead,clip,alternative,[...lead,...clip],[...lead,...alternative]]) {
    assert(kit.valid(runs)>0 && runs.every(([m])=>[0,1,2,4,8,16].includes(m)))
  }
  const a=ticks(clip), b=ticks(alternative)
  assert(a.length===b.length && a.length>=180 && a.length<=360)
  assert(ticks(lead).length+a.length+b.length<=3600)
  const different=a.flatMap((m,i)=>m===b[i]?[]:[i])
  assert(fork>=60 && fork<=150)
  assert.deepEqual(different,[fork,fork+1,fork+2,fork+3,fork+4,fork+5])
  assert.deepEqual([a[fork],b[fork]].sort(),[4,8])

  // 同一新局的前段，接手前只消费 [0,fork)，保留第一次不同的输入给玩家。
  const start=kit.seal(make,c,lead,54)
  const prefix=pack([...ticks(lead),...a.slice(0,fork)])
  const point=kit.seal(make,c,prefix,54)
  assert(start && point)
  const fromStart=()=>kit.open(make,c,start).scene
  const resume=()=>kit.open(make,c,point).scene
  const atFork=resume().snapshot()
  assert.deepEqual(atFork,snapshot(fromStart(),pack(b.slice(0,fork))))
  assert.equal(atFork.selected,2)
  assert.equal(atFork.pending,false)
  assert.equal(atFork.move,0)
  assert(atFork.goods>0 && atFork.produced>0 && atFork.serial>fromStart().snapshot().serial)
  const stages=[]
  const original=resume(), trial=resume(), same=resume()
  for(let i=fork;i<a.length;i++){
    const x=step(original,a[i]), y=step(trial,b[i])
    const equal=step(same,a[i])
    assert.deepEqual(x,equal)
    assert.equal(check(c,x,equal),null)
    assert.equal(x.time,y.time)
    const forward=check(c,x,y), reverse=check(c,y,x)
    if(i<144) {
      assert.notDeepEqual(x.order,y.order)
      assert.equal(forward,null)
      assert.equal(reverse,null)
    } else {
      const target=i<240?expected.first:expected.final
      assert.deepEqual([ledger(x),ledger(y)],target)
      assert(forward && reverse)
    }
    if(i===173 || i===a.length-1) {
      stages.push({elapsed:i+1,original:view(x),trial:view(y),forward,reverse})
      pictures.push({name,elapsed:i+1,x,y})
    }
  }

  const x=original.snapshot(), y=trial.snapshot()
  assert.equal(check(c,x,y).headline,expected.forward)
  assert.equal(check(c,y,x).headline,expected.reverse)
  assert.equal(x.status,'playing')
  assert.equal(y.status,'playing')
  assert.equal(x.event,'blocked')
  assert.equal(y.event,'sold')
  for (const [full,end] of [[clip,x],[alternative,y]]){
    assert.deepEqual(snapshot(make(c),[...lead,...full]),end)
    const sealed=kit.seal(make,c,[...lead,...full],54)
    assert.deepEqual(kit.open(make,c,sealed).s,end)
    const later=snapshot(resume(),[[0,54],...pack(ticks(full).slice(fork))])
    assert.deepEqual(ledger(later),ledger(end))
    assert.equal(check(c,end,later),null)
  }
  // 错开一个逻辑步也不能报成同一时刻的对照。
  assert.equal(check(c,x,step(trial,0)),null)
  assert.equal(check(c,x,atFork),null)
  assert.equal(check(c,x,null),null)
  assert.equal(check(c,x,{}),null)
  assert.equal(check({...c,engine:'drive'},x,y),null)
  assert.equal(check(c,x,snapshot(make({...c,seed:c.seed+1}),[...lead,...alternative])),null)
  // 残缺对象只用于测试拒绝路径，不写回引擎。
  for (const patch of [{coins:y.coins+1},{goods:-1},{available:null,upgrade:null},{remaining:0},{shipped:999},{seed:null}])
    assert.equal(check(c,x,{...y,...patch}),null)

  notes.cases.push({name,config:c,lead:kit.valid(lead),steps:a.length,fork,different,
    leadHash:start.end,prefixHash:point.end,atFork:view(atFork),stages})
  if(name==='example') main={recipe,c,make}
  console.log(name,a.length,'步，首次不同',fork,stages.at(-1).forward,stages.at(-1).reverse)
}

// 相同存货，只有一侧的树已恢复。两边都还在等待时不强调微小秒差。
const {recipe,c,make}=main
const early=snapshot(make(c),[[16,6],[0,120]])
const late=snapshot(make(c),[[0,96],[16,6],[0,24]])
const middle=snapshot(make(c),[[0,86],[16,6],[0,34]])
assert.deepEqual(ledger(early),ledger(late))
assert.equal(check(c,middle,late),null)
assert.equal(check(c,late,early).headline,'这次可以采果')
assert.equal(check(c,early,late).headline,'这次还要等果树恢复')
notes.regrowth=check(c,late,early)

// 同一份木料，用来建仓或锯板。库存、作坊等级和现金同步比较。
const timber=plan(recipe.ids,{...recipe.options,picks:['~workshop.sweep',...recipe.options.picks.slice(1)]})
assert.equal(timber.status,'ready')
const mill=await factory(timber.config)
const wood=direction=>snapshot(mill(timber.config),[[16,6],[0,54],[direction,6],[0,54],[16,6],[0,54]])
const built=wood(1), cut=wood(2)
assert.deepEqual([built.level,built.coins,built.goods,cut.level,cut.coins,cut.goods],[1,0,0,0,5,1])
notes.mill=check(timber.config,built,cut)
assert.equal(notes.mill.headline,'这次手里多5币，作坊低1级')
assert.equal(check(timber.config,cut,built).headline,'这次手里少5币，作坊高1级')
assert.equal(check(c,early,built),null)
const record=process.argv.includes('--record')
if(record || process.argv.includes('--browser')){
  const {capture}=await import('./capture.mjs')
  const {png,summary}=await capture(pictures)
  notes.browser=summary
  if(record) await writeFile(new URL('frames.png',import.meta.url),png,{flag:'wx'})
}
if(record) await writeFile(new URL('evidence.json',import.meta.url),JSON.stringify(notes,null,2)+'\n',{flag:'wx'})
console.log('通过：同点重播、反向、相同输入、无有效交易、缺字段、错时、错局、采果等待、木料取舍及单函数独立载入。')
if(notes.browser) console.log(notes.browser)
