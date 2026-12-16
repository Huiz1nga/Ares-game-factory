import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {verify,verifyText,measuredInset,rows} from './verify.mjs'
import {scan,read} from './scan.mjs'
import {records} from '../live-catalog.mjs'
import {asLighting} from '../../fusion/weave/color.mjs'
import {advanceClock,clockRate} from '../../studio/forge/runtime.mjs'
import {createScene as jump} from '../../production/forge/jump/index.mjs'
import {createScene as duel} from '../../production/forge/duel/index.mjs'
import {createScene as pulse} from '../../production/forge/pulse/index.mjs'
const config=(engine,feel,seed=77)=>({engine,feel,seed,world:'alpine',difficulty:'normal',target:3,
  pattern:engine==='jump'?'sweep':'pulse',tempo:'steady'})
const times=(n,fn)=>{for(let i=1;i<=n;i++)fn(i)}
const dt=1/60

test('批内身份、公开介绍出处、片段指纹、同作画廊、可选配置均可复核',()=>{
  const v=verify()
  assert.deepEqual(v.sources,{'store-inset':1,'store-text':21,guide:2,unmeasured:3})
  assert.deepEqual(v.roles,{'B / preview':1,'B / withhold':3,'C / preview':6,'C / question':6,'C / withhold':11})
  assert.ok(rows.every(r=>!('proof' in r)&&!('decision' in r)))
  const demos=rows.filter(r=>r.role==='C'&&r.trial).map(r=>r.trial.example)
  assert.deepEqual([...new Set(demos)].sort(),['duel.pulse','jump.sweep','pulse.pulse'])
})
test('错产品、错译名、摘要变化、偏移量移动均拒收',()=>{
  const row=rows.find(v=>v.trial&&v.evidence.kind==='store-text')
  const r=records.find(v=>v.id===row.id)
  const {lang}=row.evidence
  assert.equal(read({...r,steamId:r.steamId+1},lang),null)
  assert.equal(read({...r,title:'无对应名称',en:'unmatched name',aliases:[]},lang),null)
  for(const edit of [e=>e.digest='0'.repeat(64),e=>e.locator.at++,e=>e.source+='/']){
    const copy=structuredClone(row)
    edit(copy.evidence)
    assert.throws(()=>verifyText(copy))
  }
})
test('文字规则只生成待读位置，否定、背景和笼统战略不作为指令',()=>{
  for(const s of ['不必看到提示就马上点击','敌人会看到红光立刻跳开','按计划分线绕行','数秒内局势大变','自动控制角色按住鼠标蓄力再松开','朋友们可以在线协作','城市的冬季','Never tap the button on the beat.']){
    assert.deepEqual(scan(s),[],s)
  }
  for(const s of ['看到绿灯就立刻按下。','按住按键蓄力，松开发出。','Tap the button on the beat.']){
    const [h]=scan(s)
    assert.ok(h&&h.size&&!('code' in h),s)
  }
  assert.ok(rows.filter(r=>r.evidence.rule&&!r.trial).length>=2)
})
test('画廊内框只能用于单独试色，缺帧、混样、偏色或重复时弃权',()=>{
  const item=JSON.parse(readFileSync(new URL('frames.json',import.meta.url),'utf8')).find(v=>v.kind==='store-inset')
  const a=item.frames
  assert.deepEqual(measuredInset(a),measuredInset([...a].reverse()))
  assert.equal(measuredInset(a.slice(0,2)),null)
  for(const change of [{digest:a[0].digest},{url:a[0].url},{light:.49},{temperature:.35},{box:[0,0,306,141]},{colors:['#000000','#000000','#000000']}]){
    assert.equal(measuredInset([a[0],{...a[1],...change},a[2]]),null)
  }
  assert.equal(asLighting({...a[0],kind:item.kind,source:item.source,samples:3}),null)
})
test('相同方向输入，灵敏早到，平顺稍后到，目标相同',()=>{
  for(const seed of [1,77,9999]){
    const run=(feel,ticks)=>{
      const scene=duel(config('duel',feel,seed))
      const {lane,goal}=scene.snapshot()
      const key=goal>lane?'right':'left'
      times(ticks,t=>scene.step(dt,{[key]:t===1}))
      return scene.snapshot()
    }
    const snap=run('snap',12),flow=run('flow',12)
    assert.equal(snap.lane,snap.goal)
    assert.ok(!snap.airborne&&flow.airborne)
    assert.equal(flow.goal,snap.goal)
    assert.equal(run('flow',18).lane,snap.lane)
  }
})
test('短按与按住在两种移动响应下都可分开。不能由长按倒推出灵敏度',()=>{
  for(const seed of [1,77,9999]){
    const run=(feel,ticks)=>{
      const scene=jump(config('jump',feel,seed))
      const replay=()=>{times(14,t=>scene.step(dt,{right:t<=5,action:t<=ticks}));return scene.snapshot()}
      const a=replay()
      scene.reset()
      assert.deepEqual(replay(),a)
      return a
    }
    for(const feel of ['snap','flow']){
      const tap=run(feel,1),hold=run(feel,14)
      assert.ok(tap.y>hold.y+50)
      assert.equal(hold.jumps,1)
      assert.equal(tap.jumps,1)
    }
    assert.ok(run('snap',1).x>run('flow',1).x)
  }
})
test('同一落点提前七帧，灵敏漏拍，平顺命中。正拍两者都中',()=>{
  for(const seed of [1,77,9999]){
    function play(feel,delta){
      const scene=pulse(config('pulse',feel,seed)),first=scene.snapshot().next.start
      times(first+9,t=>scene.step(dt,{action:t===first+delta}))
      return scene.snapshot()
    }
    const a=play('snap',-7),b=play('flow',-7)
    assert.equal(a.period,b.period)
    assert.equal(a.misses,1)
    assert.equal(b.hits,1)
    for(const feel of ['flow','snap'])assert.equal(play(feel,0).hits,1)
  }
})
test('全局变速会影响整个非节拍场景，节拍场景固定。不能宣传原作局部效果',()=>{
  for(const [tempo,n] of [['quick',112],['steady',100],['relaxed',82]]){
    for(const engine of ['jump','pulse']){
      const c={...config(engine,'snap'),tempo}
      const scene=(engine==='jump'?jump:pulse)(c)
      let debt=0
      times(100,i=>{
        debt=advanceClock(debt,dt*clockRate(c,i<15,0),h=>scene.step(h,{action:i<=2}))
      })
      assert.equal(scene.snapshot().tick,engine==='pulse'?100:n)
    }
  }
})
