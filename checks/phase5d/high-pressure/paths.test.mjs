import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {makeDriver} from './driver.mjs'
import {makeDriver as timing} from './timing.mjs'
import {make,run} from './survival.mjs'
import {file,dt,mask,inputs,digest,hashes,append,replay} from './shared.mjs'
const data=JSON.parse(await readFile(file('survival.json'),'utf8'))
const loops=JSON.parse(await readFile(file('loops.json'),'utf8'))
const rows=data.publicGrid.rows
const lost=rows.filter(r=>!r.results.old.playable)

test('源文件与记录一致，八个原失利配置只含两条独立原输入',async()=>{
  for(const proof of [data,loops])assert.deepEqual(proof.source,await hashes(Object.keys(proof.source)))
  assert.equal(rows.length,72)
  assert.equal(lost.length,8)
  assert.equal(new Set(lost.map(r=>r.results.old.inputHash)).size,2)
  assert.ok(lost.every(r=>r.results.old.status==='lost'&&r.results.old.reset&&r.results.old.exact))
  for(const {c,results} of rows){
    assert.ok(results.guide.playable)
    for(const r of Object.values(results)){
      const g=make(c)
      assert.equal(digest(replay(g,r.tape)),r.finalHash)
      g.reset();assert.deepEqual(g.snapshot(),make(c).snapshot())
    }
  }
})

test('删去不可见字段，冷却只给是否就绪，旧方向加新闪避也能独立重演',()=>{
  for(const {c,results} of rows)for(const [key,strategy] of [['guide',makeDriver()],['oldMove',timing(c)]]){
    const g=make(c),tape=[]
    for(let t=0;t<results[key].t;t++){
      const s=g.snapshot()
      const {x,y,hp,shield,status,score}=s
      const input=strategy(key==='guide'?Object.freeze({x,y,hp,shield,status,score,cooldown:Number(s.cooldown>0),
        foes:s.foes.map(({state,x,y})=>({state,x,y})),cores:s.cores.map(({x,y,kind})=>({x,y,kind}))}):s,t)
      append(tape,mask(input));g.step(dt,inputs[mask(input)])
    }
    assert.equal(g.snapshot().status,'won')
    assert.deepEqual(tape,results[key].tape)
  }
})

test('真实失误已触发。仅在挡伤后接手的八个反例都可挽回，掉心后保留反例',()=>{
  for(const {c,results} of lost){
    for(const mode of ['block','stall','wrong','slip','hit','stranded']){
      const r=results[mode]
      assert.ok(r.trigger&&r.resume!==null)
      assert.equal(run(c,mode).status,r.status)
    }
    assert.equal(results.stall.resume-results.stall.trigger.tick,30)
    assert.equal(results.wrong.resume-results.wrong.trigger.tick,18)
    assert.equal(results.slip.resume-results.slip.trigger.tick,24)
    assert.equal(results.freeze.paused,60)
    assert.equal(results.freeze.finalHash,results.guide.finalHash)
    for(const mode of ['block','stall','wrong','slip'])assert.equal(results[mode].status,'won')
    for(const mode of ['idle','hold','noMove','noDash'])assert.notEqual(results[mode].status,'won')
  }
  assert.ok(lost.some(r=>r.results.hit.status==='lost'))
})

test('固定输入成绩与进阶目标各自记录，挑战失败保留原分',()=>{
  for(const sets of Object.values(loops.results))for(const scope of Object.values(sets)){
    for(const {trials:r} of scope.rows){
      assert.equal(r.advanced.score,r.rotate.score)
      assert.equal(r.advanced.base,r.rotate.status)
      assert.equal(r.specialist.status,'won')
      assert.equal(r.old.status,'won')
      assert.notEqual(r.hold.status,'won')
      assert.notEqual(r.idle.status,'won')
    }
  }
})
