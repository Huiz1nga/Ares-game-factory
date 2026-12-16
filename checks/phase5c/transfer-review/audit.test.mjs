import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import * as advice from './guidance.mjs'
import {names,feels,rates,patterns,recipe,play,coast,scene,review} from './audit.mjs'
import {makeDemo} from '../../../studio/forge/lens/index.mjs'
import {clockRate} from '../../../studio/forge/runtime.mjs'
const {explainFeel}=advice
const ms=f=>Math.round(f*1000/60)+' 毫秒'
const base=(engine,feel)=>recipe(engine,feel).config

test('独立模块只输出三项中文文案。未知配置不编造对照',()=>{
  assert.deepEqual(Object.keys(advice),['explainFeel'])
  assert.doesNotMatch(readFileSync(new URL('./guidance.mjs',import.meta.url),'utf8'),
    /\b(import|fetch|document|localStorage|window|eval|Date|Math\.random)\b/)
  for(const c of [null,{}, {engine:'new',feel:'snap'},{engine:'story',feel:'bad'},
    {engine:'jump',feel:'weight',tempo:'fixed'}])assert.equal(explainFeel(c).label,'暂无对照')
  assert.equal(names.length,21)
})
test('21 类 × 3 档 × 3 路线 × 3 难度 × 7 种时钟，时长对齐真实脚本',()=>{
  let count=0
  for(const e of names)for(const f of feels){
    const start=base(e,f)
    assert.equal(start.engine,e);assert.equal(start.feel,f)
    for(const pattern of patterns)for(const difficulty of ['normal','easy','hard'])for(const tempo of [undefined,...rates]){
      const c=Object.freeze({...start,pattern,difficulty,tempo}),d=makeDemo(c)
      const g=explainFeel(c)
      assert.deepEqual(Object.keys(g),['label','how','limit'])
      for(const value of Object.values(g)){
        assert.match(value,/[\u4e00-\u9fff]/)
        assert.doesNotMatch(value,/NaN|undefined|frame|tick|毫秒后必|必胜|保证/)
      }
      assert.ok(g.how.includes(Number((d.frames/60).toFixed(2))+' 秒'),JSON.stringify(c))
      assert.equal((g.how.match(/。/g)||[]).length,1)
      assert.deepEqual(g,explainFeel({...c,world:'alpine',seed:772,look:'tech'}))
      if(e==='pulse'){
        assert.equal(clockRate(c,false,124),1);assert.equal(clockRate(c,true,0),1)
        assert.deepEqual(g,explainFeel({...c,tempo:undefined}))
      }else{
        assert.equal(clockRate(c,false,0),({watch:.64,think:.38,quick:1.12,relaxed:.82})[tempo]??1)
        assert.equal(clockRate(c,true,124),({strike:.44,quick:1.12,relaxed:.82})[tempo]??1)
        if(tempo)assert.match(g.limit,({steady:/与原速相同/,watch:/64%/,think:/38%/,strike:/加分.*0\.12/,quick:/1\.12/,relaxed:/0\.82/})[tempo])
      }
      count++
    }
  }
  assert.equal(count,3969)
})

test('方向键长按门槛与原生第二次响应一致，选中格子和确认分开',()=>{
  for(const engine of ['workshop','deck','idle','circuit','collect','logic','merge','settle','tactics'])
    for(const feel of feels){
      const c=base(engine,feel),g=scene(c),s=g.snapshot()
      const delay=s.repeatDelay??s.initialDelay??s.delay
      const v=explainFeel(c)
      assert.ok(v.how.includes(ms(delay)),engine)
      const value=x=>engine==='logic'?x.presses:(x.cursor??x.selected)
      const dir=s.cols&&s.cursor%s.cols>=s.cols-2?'left':'right'
      const begin=value(s)
      let moved
      for(let i=0;i<=delay;i++){
        g.step(1/60,{[dir]:true})
        const p=g.snapshot()
        if(!i){moved=value(p);assert.notEqual(moved,begin,engine)}
        if(i<delay)assert.equal(value(p),moved,engine)
        else assert.notEqual(value(p),moved,engine)
        if(engine!=='logic')assert.equal(p.turn??p.serial,0,engine)
      }
    }
})

test('走格、跳台、改向与容许抢拍窗口都由实际快照验证',()=>{
  for(const feel of feels){
    for(const e of ['duel','stealth']){
      const c=base(e,feel),g=scene(c),s=g.snapshot(),n=s.jumpFrames??s.stepFrames
      assert.ok(explainFeel(c).how.includes(ms(n)))
      const dir=e==='stealth'?'up':s.lane===s.pads.length-1?'left':'right'
      for(let j=0;j<n;j++){
        g.step(1/60,j?{}:{[dir]:true})
        const p=g.snapshot()
        assert.equal(p.airborne??p.moving,j<n-1)
      }
    }
    const c=base('story',feel),g=scene(c),n=g.snapshot().confirmWindow
    assert.ok(explainFeel(c).how.includes(n?ms(n):'按下就确认'))
    g.step(1/60,{action:true})
    for(let j=0;j<n;j++){assert.equal(g.snapshot().confirming,true);g.step(1/60,{})}
    assert.equal(g.snapshot().phase,'reply')
    for(const pattern of patterns)for(const difficulty of ['normal','easy','hard']){
      const a={...base('pulse',feel),pattern,difficulty}
      const opened=play(a),s=opened.initial
      const text=explainFeel(a).how
      assert.ok(text.includes('早约 '+ms(s.earlyTicks))&&text.includes('晚约 '+ms(s.lateTicks)))
      const switched=play({...a,tempo:'quick'})
      assert.deepEqual(switched.s,opened.s)
      assert.ok(opened.s.status==='playing'&&opened.s.attempts>=1)
    }
  }
})

test('按住右再松手 0.2 秒，转向回正和位移不混用，起步慢也可能移得近',()=>{
  for(const e of ['drive','fly','aim','sport','survive']){
    const [snap,flow,weight]=feels.map(f=>coast(base(e,f)))
    assert.ok(snap.remainingPct<flow.remainingPct&&flow.remainingPct<weight.remainingPct,e)
    if(e==='drive')assert.ok(snap.extra>weight.extra)
  }
  for(const e of ['jump','quest','traverse']){
    const [snap,flow,weight]=feels.map(f=>coast(base(e,f)))
    assert.ok(snap.release>flow.release&&flow.release>weight.release)
    assert.ok(weight.extra<flow.extra)
  }
})

test('用真实三款构成 63 个基准和同手感不同节奏的对照，锁定前两项',()=>{
  const r=review()
  assert.equal(r.rows.length,21)
  let pairs=0
  for(const {engine,records} of r.rows){
    assert.equal(records.length,3)
    assert.equal(new Set(records.map(t=>t.guidance.label)).size,3)
    for(const row of records){
      const noTempo=recipe(engine,row.config.feel)
      assert.equal(noTempo.status,'ready')
      assert.equal(row.opening.status,'playing')
      assert.equal(row.config.tempo,undefined)
      assert.deepEqual(row.ids.slice(0,2),records[0].ids.slice(0,2))
      for(const [tempo,v]of Object.entries(row.comparisons)){
        const p=recipe(engine,row.config.feel,tempo)
        assert.equal(p.status,'ready')
        assert.deepEqual(p.config,{...row.config,tempo})
        assert.deepEqual(v.ids.slice(0,2),row.ids.slice(0,2))
        if(tempo==='steady'||engine==='pulse'||(tempo==='strike'&&!row.opening.awards))
          assert.equal(v.firstDifferent,-1)
        pairs++
      }
    }
  }
  assert.ok(pairs>=21*6)
})

test('加分减速的阳性与阴性对照都用同一段公开方向输入',()=>{
  const c=recipe('logic','snap','strike').config,demonstration=makeDemo(c)
  let none=0,triggered=0
  for(let seed=1;seed<=24;seed++){
    const r=play({...c,seed},demonstration)
    if(r.slow){assert.ok(r.awards>0);assert.ok(r.steps<demonstration.frames);triggered++}
    else {assert.equal(r.awards,0);none++}
  }
  assert.ok(triggered>0&&none>0)
})
