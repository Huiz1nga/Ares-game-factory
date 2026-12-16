import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {start,replay,step,resume,designs,example,need,plan,value,stamps,done,actions} from './rules.mjs'
import {optionsFor} from './author.mjs'
import {enumerate} from './enumerate.mjs'
const read=n=>readFileSync(new URL(n,import.meta.url),'utf8').replaceAll('\r\n','\n')
const data=n=>JSON.parse(read(n+'.json'))
const sha=s=>createHash('sha256').update(s).digest('hex')
test('穷举合法路径，独立核算每条终局和所有候选集',()=>{
  const actual=enumerate()
  assert.deepEqual(actual,data('paths'))
  assert.equal(actual.total,21235)
  assert.deepEqual(actual.proof.byBudget.map(x=>x.unresolved),[20,0])
  assert.deepEqual(actual.summary.map(x=>x.max),[10,15,3,3,3,3,28,45])
})
test('旧路线重放止于首个容量冲突，恢复档位时原路线不变',()=>{
  const {path}=example('store',1,'b')
  const a=resume('store',0,path),b=resume('store',1,path)
  assert.equal(a.blocked,2)
  assert.equal(a.state.wood,2)
  assert.equal(b.blocked,null)
  assert.equal(value(b.state),15)
  assert.throws(()=>step(a.state,1))
  assert.deepEqual(resume('store',1,path),b)
})
test('印章不是交付，绿泉不重复恢复',()=>{
  const a=example('map',0,'a').state,b=example('map',0,'b').state
  assert.equal(stamps(a),stamps(b))
  assert.deepEqual([value(a),value(b)],[0,3])
  const round=replay('map',0,[1,2,3,2]).state
  assert.equal(round.water,2)
  assert(!actions(start('map')).some(x=>x.key===5))
})
test('回流不增牌，两条路线仅第八手不同',()=>{
  const a=example('queue',0,'a'),b=example('queue',0,'b')
  assert.deepEqual(a.path.map((k,i)=>k===b.path[i]?0:i+1).filter(Boolean),[8])
  const next=example('queue',1,'a')
  assert.deepEqual(a.events.slice(0,4).map(e=>e.state.hand),next.events.slice(0,4).map(e=>e.state.hand))
  assert.notEqual(a.events[4].state.hand,next.events[4].state.hand)
  for(const v of [0,1])assert.deepEqual(['a','b'].map(side=>value(example('queue',v,side).state)),v?[2,3]:[3,2])
})
test('推理策略不读隐藏答案，防止矛盾或重复核验',()=>{
  const s=start('proof')
  assert.equal(need(s.pool),3)
  assert.deepEqual(plan(s).branches.map(b=>b.result),[3,3,3,4])
  const lone=step(s,3,0).state
  assert.ok(done(lone)&&value(lone)===1)
  const many=step(s,3,4).state
  assert.equal(need(many.pool),3)
  assert.throws(()=>step(many,0,0))
  assert.throws(()=>step(many,3,4))
  assert.throws(()=>need(0))
  assert.throws(()=>step(s,2))
})
test('开窑和预热日均无新增收入，同样的最后三步带来回本反转',()=>{
  const cold=replay('pay',0,[2,0,1])
  assert.deepEqual(cold.events.map(e=>e.state.rent),[0,0,2])
  for(const v of [0,1]){
    const a=example('pay',v,'a'),b=example('pay',v,'b')
    assert.deepEqual([value(a.state),value(b.state)],v?[45,42]:[25,28])
    assert.deepEqual(a.path.flatMap((x,i)=>x===b.path[i]?[]:[i+1]),[4])
  }
})
test('作者接口只给可解释的建议，未映射的入口不造能力，调用互不污染',()=>{
  const {rows}=data('bridge')
  assert.equal(new Set(rows.map(x=>x.engine)).size,23)
  for(const fit of ['direct','partial','none'])assert.equal(rows.filter(r=>r.fit===fit).length,({direct:9,partial:7,none:7})[fit])
  for(const row of rows){
    const opts=optionsFor(row)
    assert.equal(opts.length,row.fit==='direct'?row.axes.length:0)
    for(const pattern of ['sweep','switch','pulse','bad']){
      assert.equal(optionsFor({engine:row.engine,pattern}).length,row.patterns?.includes(pattern)?row.axes.length:0)
    }
    assert.equal(new Set(opts.map(o=>o.current.input)).size,opts.length)
    for(const [i,o] of opts.entries()){
      assert.ok(o.current.input&&o.current.expect&&o.input&&o.expect&&o.limit&&o.observed&&o.watch.length)
      assert.equal(o.id,'constraints-'+row.axes[i])
      assert.equal(o.fit,row.fit)
      assert.equal(o.variants.length,2)
      assert.ok(o.sources.every(link=>read('SOURCES.md').includes(link)))
      o.variants.length=0;o.watch.length=0;o.sources.length=0
      assert.equal(optionsFor(row)[i].variants.length,2)
      assert.ok(optionsFor(row)[i].watch.length&&optionsFor(row)[i].sources.length)
    }
  }
  for(const v of [null,{}, {engine:'constructor'},{engine:'__proto__'}])assert.deepEqual(optionsFor(v),[])
})
test('29 仓、92 个固定文件、5 组可复算示例与独立制作单',()=>{
  const rows=data('records').candidates,report=data('report')
  assert.equal(rows.length,29)
  assert.equal(report.verified,92)
  assert.equal(report.sha256,sha(read('records.json')))
  const doc=read('SOURCES.md')
  for(const row of rows){
    for(const f of [row.overview,row.license.evidence,...row.files])assert.ok(f.links.every(link=>doc.includes(link)))
  }
  const recipes=data('recipes')
  assert.equal(recipes.length,designs.length)
  for(const r of recipes){
    for(const [side,trace] of [['a',r.first],['b',r.second]]){
      const run=example(r.id,r.variant,side)
      assert.deepEqual(run.state,trace.end)
      assert.equal(run.blocked,null)
      assert(done(run.state))
      assert.equal(run.events.length,trace.steps.length)
    }
  }
})
test('离线页和制作单不含外部资源、网络或动态执行入口',()=>{
  for(const file of ['lab.html','author.mjs']){
    const src=read(file)
    assert.doesNotMatch(src,/(?:\bsrc\s*=|\bhref\s*=|url\(|\bfetch\(|\beval\(|new Function|XMLHttpRequest|WebSocket|\bimport\s*\(|\/\*(RULES|ART|UI|REFERENCES)\*\/)/i)
  }
  assert.ok(read('lab.html').includes("default-src 'none'"))
  assert.equal(read('lab.html').match(/<script>/g).length,1)
})
