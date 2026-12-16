import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {entries,settings,make,bits,frames} from './group.mjs'
import {run} from './measure.mjs'
import {expand} from './input.mjs'
import {signal} from './signals.mjs'
const data=JSON.parse(readFileSync(new URL('evidence.json',import.meta.url)))
const row=id=>data.rows.find(r=>r.id===id)
function observe(id,role,n){
  const r=row(id),g=make(r.c),seq=expand(r.tracks[role].keys)
  const start=g.snapshot(),states=[start]
  for(let i=0;i<n;i++){
    if(states.at(-1).status==='playing')g.step(1/60,bits(seq[i]))
    states.push(g.snapshot())
  }
  g.reset()
  assert.deepEqual(g.snapshot(),start)
  return states
}
const patterns=['sweep','switch','pulse']
test('same ordinary opening for 25 × 3, full 720 steps, controls remain independent',()=>{
  assert.equal(new Set(entries.map(x=>x.id)).size,75)
  assert.equal(new Set(entries.map(x=>x.c.engine)).size,25)
  for(const r of data.rows){
    const {engine,pattern,...cfg}=r.c
    assert.deepEqual(cfg,settings)
    for(const t of Object.values(r.tracks))assert.equal(expand(t.keys).length,frames)
    assert.equal(r.tracks.idle.press,null)
    assert.equal(r.tracks.idle.point,null)
    assert.ok(r.tracks.wrong.press)
    assert.notEqual(r.tracks.action.keys,r.tracks.wrong.keys)
    if(r.first){
      assert.ok(r.first>=r.tracks.action.press)
      assert.notDeepEqual(r.atFirst.action,r.atFirst.idle)
      assert.notDeepEqual(r.atFirst.action,r.atFirst.wrong)
    }
  }
})
test('all recorded sequences replay, including wrong keys that also work',()=>{
  const measured=run(data.rows)
  assert.deepEqual(JSON.parse(JSON.stringify(measured)),{stats:data.stats,rows:data.rows})
  assert.ok(measured.stats.wrongScore.length>0)
  assert.ok(measured.stats.firstOnly.length>0)
})
test('cursor, passive income, clock, hint, unconfirmed offer and travel alone earn no first step',()=>{
  for(const {c} of entries){
    const s=make(c).snapshot()
    const cosmetic={...s,hint:'获得一分',cursor:124,selected:30,time:4,x:700,y:85,world:'ink',remaining:1}
    assert.equal(signal(c,s,cosmetic),null,c.engine)
  }
  const r=row('idle.sweep'),history=observe(r.id,'idle',frames)
  assert.ok(history.at(-1).crystals>0&&history.at(-1).coins>history[0].coins)
  assert.ok(history.every(s=>!signal(r.c,history[0],s)))
  for(const [id,role,t] of [['traverse.sweep','wrong',300],['story.switch','action',42],['quest.switch','wrong',74],['dispatch.pulse','action',26],['survive.sweep','wrong',87]]){
    const h=observe(id,role,t)
    assert.equal(signal(row(id).c,h[0],h.at(-1)),null,id)
  }
})
test('workshop • materials enable new choices before a sale, same inputs have real trade-offs',()=>{
  for(const p of patterns){
    const id='workshop.'+p
    const h=observe(id,'action',185)
    assert.equal(h[0].available[1],false)
    assert.ok(h[1].raw>=h[1].recipe&&h[1].available[1])
    assert.ok(h[96].goods===1&&h[96].available[2]&&h[96].score===0)
    assert.equal(h[145].score,1)
    assert.ok(h[185].coins>h[96].coins)
    assert.equal(observe(id,'wrong',96).at(-1).picked,0)
    assert.equal(observe(id,'idle',96).at(-1).picked,0)
  }
  const storage=observe('workshop.sweep','other',185).at(-1)
  assert.ok(storage.level>0&&storage.rawLimit>4&&storage.score===0)
  const expensive=observe('workshop.switch','other',216).at(-1)
  assert.ok(expensive.rejected===1&&expensive.penalty>0&&expensive.goods===1&&expensive.score===0)
})
test('traverse • actual refill and two routes to the first lantern, wrong straight walk pays fuel only',()=>{
  for(const p of patterns){
    const id='traverse.'+p,r=row(id),h=observe(id,'action',r.point),n=observe(id,'other',r.point)
    assert.equal(h[r.first-1].visited,0)
    assert.ok(h[r.first].visited===1&&h[r.first].fuel>h[r.first-1].fuel)
    assert.ok(h[r.first].score===0&&r.first<r.point)
    assert.ok(h.at(-1).score===1&&n.at(-1).score===1)
    assert.ok(h.at(-1).travel>n.at(-1).travel&&h.at(-1).fuel>n.at(-1).fuel)
    assert.equal(n.at(-1).visited,0)
    const w=observe(id,'wrong',r.point)
    assert.ok(w.at(-1).fuel<w[0].fuel&&w.at(-1).score===0&&w.at(-1).visited===0)
  }
})
test('survive • both picks score, one absorbs a hit and the other changes ability values',()=>{
  for(const p of patterns){
    const id='survive.'+p,r=row(id)
    const a=observe(id,'action',145),b=observe(id,'other',145)
    assert.equal(r.first,r.point)
    assert.ok(a[88].score===1&&b[88].score===1)
    assert.ok(a[88].shield===1&&a[88].radius>a[0].radius)
    assert.ok(a[145].blocks===1&&a[145].hp===a[0].hp&&a[145].shield===0)
    assert.ok(b[88].wind===1&&b[88].speed>b[0].speed&&b[88].recharge<b[0].recharge)
    assert.equal(r.atFirst.idle.gold+r.atFirst.wrong.wind,0)
  }
})
test('a solvable step is not a point, a wrong key is not necessarily inert',()=>{
  const r=row('merge.switch')
  assert.ok(r.first>0&&!r.point)
  assert.ok(r.atFirst.action.moves===1&&r.atFirst.action.board.some((v,i)=>v>5&&v!==r.initial.board[i]))
  const event=row('dispatch.pulse')
  const loss=observe(event.id,'wrong',frames).at(-1)
  assert.equal(loss.status,'lost')
  assert.equal(signal(event.c,event.initial,loss),null)
  assert.ok(row('fly.switch').tracks.wrong.point>row('fly.switch').point)
  assert.ok(row('circuit.pulse').tracks.wrong.point>row('circuit.pulse').point)
})
