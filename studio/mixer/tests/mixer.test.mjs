import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {games,compile} from '../../../library/database.mjs'
import {validate} from '../../../production/pipeline/input.mjs'
import {decide} from '../../../production/pipeline/decision.mjs'
import {decide as browserDecide} from '../decision.browser.mjs'
import {browserSource,output} from './bundle.mjs'
import {draw,exchange,poolsFor,inspect} from '../selection.mjs'

const pools=poolsFor(games)
const byTag=(i,tag,exclude)=>pools[i].flatMap(g=>g.items).find(r=>r.moment.tag===tag && r.game.id!==exclude)
const byId=id=>games.find(g=>g.id===id)
const baseline=['console-forza-horizon','steam-1139900','cod-roads-to-victory']
const subset=ids=>poolsFor(ids.map(byId))
const ids=rows=>rows.map(r=>r.game.id)
function seed(n=1) {
  return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/2**32)
}
function check(rows) {
  const checked=inspect(rows)
  assert.ok(checked,ids(rows).join('/'))
  validate(checked.input)
  assert.equal(checked.input.text,'')
  assert.ok(checked.input.picks.every(p=>p.priority==='must'))
  assert.equal(new Set(ids(rows)).size,3)
  const original=decide(checked.input,{games,compile})
  assert.equal(original.status,'candidate')
  assert.deepEqual(original.reasons,[])
  assert.deepEqual(original.questions,[])
  assert.deepEqual(original.config,checked.config)
  assert.deepEqual(browserDecide(checked.input,{games,compile}),original)
  return checked
}

test('浏览器入口与正式 decide、校验函数逐字一致',()=>{
  assert.equal(readFileSync(output,'utf8').replaceAll('\r\n','\n'),browserSource(),
    '生产入口已变化，请运行 node studio/mixer/tests/bundle.mjs 并重验')
  assert.equal(browserDecide.toString().replaceAll('\r\n','\n'),decide.toString().replaceAll('\r\n','\n'))
})

test('复审 06 指定三款和实际参数',()=>{
  const rows=draw(subset(baseline),null,seed())
  assert.deepEqual(ids(rows),baseline)
  const {config,effects}=check(rows)
  assert.deepEqual(config,{engine:'route',params:{palette:'neon',pace:'brisk',forgiving:true,target:5}})
  assert.match(effects[1],/暮色 → 霓虹/)
  assert.match(effects[2],/5\.1 → 3\.2 秒/)
})

test('3 种玩法 × 3 种配色 × 2 种手感逐组与正式决策核对',()=>{
  for (const engine of ['route','garden','grid']) for (const color of ['ink','mint','neon']) for (const tag of ['brisk','strict']) {
    const rows=[byTag(0,engine),byTag(1,color),byTag(2,tag)]
    const {config,effects}=check(rows)
    assert.equal(config.engine,engine)
    assert.equal(config.params.palette,color)
    const value=tag==='strict'?'2 → 0 次':{route:'5.1 → 3.2 秒',garden:'18 → 8.5 秒',grid:'18 → 15 步'}[engine]
    assert.ok(effects[2].includes(value))
  }
})

test('每个可抽时刻至少单独置于一组，核对正式管线与浏览器判定',t=>{
  let count=0
  const rng=seed(7)
  for (const [i,pool] of pools.entries()) for (const group of pool) for (const item of group.items) {
    const narrowed=pools.map((all,n)=>i===n?[{id:group.id,items:[item]}]:all)
    const rows=draw(narrowed,null,rng)
    assert.equal(rows[i],item)
    check(rows)
    count++
  }
  t.diagnostic(`作品池 ${pools.map(group=>group.length).join('/')}，逐时刻核对 ${count} 组`)
})

test('单换只动一款且优先不同效果，整组重抽不保留原位作品',()=>{
  const rng=seed(12)
  let current=draw(pools,null,rng)
  for (let n=0;n<60;n++) {
    const i=n%3
    const next=exchange(pools[i],current,i,rng)
    assert.notEqual(next[i].moment.tag,current[i].moment.tag)
    assert.notEqual(next[i].game.id,current[i].game.id)
    for (let j=0;j<3;j++) if (j!==i) assert.equal(next[j],current[j])
    check(next)
    current=draw(pools,next,rng)
    assert.ok(ids(current).every((id,j)=>id!==next[j].game.id))
    check(current)
  }
})

test('不补入传入范围以外的游戏或时刻，重复、无法凑齐与仅剩一组均可退出',()=>{
  assert.equal(draw(poolsFor([])),null)
  assert.equal(draw(subset(['F1','F1','F1'])),null)
  const small=subset([...baseline,baseline[0]])
  const only=draw(small)
  assert.equal(draw(small,only),null)
  assert.equal(exchange(small[0],only,0),null)
  const two=subset([...baseline,'E6'])
  assert.deepEqual(ids(draw(two,only,seed())),['E6',...baseline.slice(1)])
  const overlap=subset(['F1','A2','E6'])
  assert.deepEqual(ids(draw(overlap,null,seed())),['E6','F1','A2'])
  assert.equal(inspect([only[0],only[0],only[2]]),null)
  assert.equal(inspect([...only].reverse()),null)
})

test('过滤默认、规则、未支持、伪造及过期时刻，决策未通过不返回可提交输入',()=>{
  const rejects=games.map(g=>({...g,moments:g.moments.filter(m=>m.kind==='rule'||['calm','dusk','forgiving','long','unsupported'].includes(m.tag))}))
  assert.deepEqual(poolsFor(rejects).map(pool=>pool.length),[0,0,0])
  const changed=structuredClone(draw(subset(baseline)))
  const excluded={...changed[1].moment,priority:'exclude'}
  const descriptive={...changed[1].moment,sourceTag:true}
  assert.deepEqual(poolsFor([{...changed[1].game,moments:[excluded,descriptive]}]),[[],[],[]])
  changed[1].moment.tag='mint'
  assert.equal(inspect(changed),null)
  changed[1].moment.id='removed'
  assert.equal(inspect(changed),null)
  assert.deepEqual(poolsFor([{...changed[1].game,moments:[changed[1].moment]}]),[[],[],[]])
  const input={text:'必须多人联机',picks:inspect(draw(subset(baseline))).input.picks}
  const bad=decide(input,{games,compile})
  assert.notEqual(bad.status,'candidate')
  assert.deepEqual(browserDecide(input,{games,compile}),bad)
})
