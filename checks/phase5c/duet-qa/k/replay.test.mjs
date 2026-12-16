import test from 'node:test'
import assert from 'node:assert/strict'
import {available,patterns,engines,example,feels} from '../../../../studio/forge/lens/tests/player.mjs'
import {paired} from '../../../../studio/forge/compare.mjs'
import {explainFeel} from '../../../../studio/forge/guidance.mjs'
import {draw} from './samples.mjs'

const run=(a,b,slot=2)=>paired(engines[a.engine],a,b,slot)
const tempos=['steady','strike','think','watch','quick','relaxed']
const levels=['easy','normal','hard']
const seeds=[1,6732,9999]
const board=s=>JSON.stringify([s.player,s.turn,s.boxes,s.lit,s.status])
const judge=s=>JSON.stringify([s.last,s.hits,s.misses,s.holding])
const pressed=pair=>Object.values(pair.demo.keys(pair.tick-1)).some(Boolean)

test('拍点只看判定，未按下时不报告时间差。同判和不同判均有覆盖',t=>{
  let count=0,equal=0,earliest=Infinity
  for(const seed of seeds)for(const pattern of patterns)for(const difficulty of levels)
    for(const [i,feel] of feels.entries()){
      const a=example('pulse',{seed,pattern,difficulty,feel,tempo:'think'})
      const b={...a,feel:feels[(i+1)%3],tempo:'quick'}
      const pair=run(a,b)
      const [left,right]=pair.sides
      assert.notEqual(left.s.earlyTicks,right.s.earlyTicks)
      assert.equal(left.metric,right.metric)
      for(const side of pair.sides){
        const g=explainFeel(side.c)
        assert.match(g.label,/固定拍速/)
        assert.match(g.limit,/节奏档不生效/)
        for(const v of [side.s.earlyTicks,side.s.lateTicks])assert.ok(g.how.includes(Math.round(v*1000/60)+' 毫秒'))
      }
      let key=0,first=null
      while(pair.step()){
        if(!key&&pressed(pair))key=pair.tick
        if(!first&&judge(left.s)!==judge(right.s))first=pair.tick
        assert.equal(pair.first?.tick??null,first)
        if(!key||!left.s.attempts||!right.s.attempts)assert.equal(pair.first,null)
        if(first)assert.ok(first>=key&&key>0)
      }
      if(first)earliest=Math.min(earliest,first)
      else equal++
      if(pattern==='pulse'&&difficulty==='hard'&&feel==='weight'){
        assert.equal(key,115)
        assert.equal(pair.first,null)
        for(const side of pair.sides){
          assert.equal(side.s.attempts,1)
          assert.equal(side.s.last,'early')
          assert.equal(side.s.hits,0)
        }
      }
      count++
    }
  assert.ok(equal&&equal<count)
  t.diagnostic(JSON.stringify({count,equal,earliest}))
})

test('三种离地动作使用相同输入，各节奏、难度、变体在两侧结束前落地',t=>{
  const rows={}
  for(const engine of ['jump','quest','duel']){
    const row=rows[engine]={pairs:0,lastLanding:0}
    for(const pattern of patterns)for(const [n,difficulty] of levels.entries())for(const tempo of tempos)
      for(const [i,feel] of feels.entries()){
        const a=example(engine,{pattern,difficulty,tempo,feel,seed:seeds[n],target:[3,5,7][n]})
        const b={...a,feel:feels[(i+1)%3],tempo:'think'}
        const p=run(a,b)
        row.frames=p.demo.frames
        const airborne=[false,false],landed=[0,0]
        while(p.step())for(const [j,{s}] of p.sides.entries()){
          const air=engine==='duel'?!!s.airborne:engine==='jump'?!s.grounded:s.phase==='run'&&!s.grounded
          if(airborne[j]&&!air)landed[j]=p.tick
          airborne[j]=air
        }
        for(const [j,{s,c}] of p.sides.entries()){
          assert.ok(landed[j]>0&&!airborne[j],JSON.stringify({c,landed,airborne}))
          assert.equal(s.status,'playing')
          assert.ok(explainFeel(c).how.includes(Number((p.demo.frames/60).toFixed(2))+' 秒'))
        }
        row.lastLanding=Math.max(row.lastLanding,...landed)
        row.pairs++
      }
  }
  t.diagnostic(JSON.stringify(rows))
})

test('棋盘的碰壁、动作时间和真实移动分别验证',t=>{
  let timing=0,count=0
  for(const seed of seeds)for(const pattern of patterns)for(const difficulty of levels)
    for(const [i,feel] of feels.entries()){
      const a=example('logic',{seed,pattern,feel,difficulty,tempo:'steady'})
      const p=run(a,{...a,feel:feels[(i+1)%3]})
      let first=null,display=false
      const [l,r]=p.sides
      while(p.step()){
        if(!first&&board(l.s)!==board(r.s))first=p.tick
        if(l.metric!==r.metric)display=true
      }
      assert.equal(p.first?.tick??null,first)
      assert.equal(p.timingOnly,display&&!first)
      assert.equal(p.sameEnd,board(l.s)===board(r.s))
      if(p.timingOnly)timing++
      count++
    }
  assert.ok(timing&&timing<count)
  t.diagnostic(JSON.stringify({count,timing}))
})

test('目录重新抽取，各玩法三种路线分别只换手感或画面。画面不能导致操作偏差',t=>{
  const {seed,cases}=draw(1905163197)
  let count=0,equal=0
  assert.equal(cases.length,available.length*patterns.length)
  for(const x of cases)for(const [i,slot] of [2,1].entries()){
    const b=x.options[i][x.choice[i]].config
    const p=run(x.config,b,slot)
    let seen=false
    while(p.step()){
      if(pressed(p))seen=true
      if(!seen)assert.equal(p.first,null)
      if(slot===1){
        assert.equal(p.sides[0].metric,p.sides[1].metric)
        assert.equal(p.sides[0].s.score,p.sides[1].s.score)
      }
    }
    assert.ok(seen)
    if(slot===1){assert.equal(p.first,null);assert.ok(!p.timingOnly&&p.sameEnd)}
    else if(!p.first)equal++
    count++
  }
  t.diagnostic(JSON.stringify({seed,count,equalFeel:equal}))
})
