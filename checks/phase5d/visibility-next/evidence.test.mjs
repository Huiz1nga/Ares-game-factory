import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const read=p=>readFileSync(new URL(p,import.meta.url))
const hash=b=>createHash('sha256').update(b).digest('hex')
const evidence=p=>JSON.parse(read('evidence/'+p+'.json'))
const cpu=evidence('comparison'),normal=evidence('default'),motion=evidence('motion')
const repeat=evidence('repeat'),mobile=evidence('phone'),gallery=evidence('gallery')
const q=JSON.parse(read('../visibility-check/evidence/readings.json'))
test('隔离记录和截图：候选、Q 来源与文件摘要对应',()=>{
  const r=cpu.sources
  assert.equal(r.candidate,hash(read('visibility.mjs')))
  assert.equal(r['./compact.mjs'],hash(read('compact.mjs')))
  for(const [name,h] of Object.entries(q.sources))assert.equal(r[name],h)
  for(const info of [cpu,normal,motion,repeat,mobile,gallery]){
    if(info.sources)assert.deepEqual(info.sources,r)
    assert.deepEqual(info.outside,[])
    assert.deepEqual(info.errors,[])
    for(const file of info.images??info.photos??[]){
      assert.match(file.name,/^[a-z0-9-]+\.png$/)
      assert.equal(hash(read('evidence/'+file.name)),file.sha256)
    }
  }
})
test('Q 的四张对照复现，另 19 类关闭 GPU 时无像素变化',()=>{
  const curated=cpu.runs.filter(x=>x.reference)
  assert.equal(curated.length,4)
  for(const x of curated){
    assert.equal(x.prior,hash(read('../visibility-check/evidence/'+x.reference+'.png')))
    assert.equal(x.q.count,0)
    const old=q.results.find(y=>y.cfg.engine===x.cfg.engine)
    assert.deepEqual(old.cfg,x.cfg)
    assert.equal(x.steps,old.t)
    assert.equal(x.ink.current,old.trace.find(t=>t.id===x.mode).production.text)
  }
  const controls=cpu.runs.filter(x=>x.control)
  assert.equal(new Set(controls.map(c=>c.cfg.engine)).size,19)
  assert.ok(controls.every(x=>!x.delta.count))
  assert.equal(repeat.list.length,19)
  for(const r of repeat.list){
    assert.ok(Math.abs(r.AA[0].mean-r.AB[0].mean)<.002)
  }
})
test('三种布局四个世界均检查场景和文字，生存恢复既有标签，19 类另作对照',()=>{
  for(const info of [cpu,normal]){
    assert.equal(info.runs.length,71)
    const changed=info.runs.filter(x=>!x.control)
    for(const key of ['story','idle','workshop','survive']){
      const group=changed.filter(x=>x.cfg.engine===key)
      assert.equal(group.length,13)
      assert.equal(new Set(group.map(x=>x.cfg.pattern+x.cfg.world)).size,12)
      assert.ok(group.every(x=>x.ink.n>0&&x.ink.candidate+0.005>=x.ink.current))
      if(key==='survive')assert.ok(group.every(x=>x.ink.candidate>x.ink.current&&x.reset.peak<=2))
      else assert.ok(group.every(x=>x.exposed.n>0&&x.exposed.candidate<x.exposed.current))
    }
  }
})
test('同实例连续拾取、换位、失败与重置，保留角色与场景',()=>{
  assert.equal(motion.records.length,6)
  for(const row of motion.records){
    const [start,picked,lost,reset]=row.frames
    assert.equal(start.score,0);assert.equal(picked.score,1)
    assert.notDeepEqual(start.cores,picked.cores)
    assert.equal(lost.status,'lost');assert.equal(lost.line,'')
    assert.deepEqual(reset.cores,start.cores)
    assert.equal(reset.line,start.line)
    for(const f of row.frames)assert.ok(f.changed>0&&!f.away&&!f.repeat)
  }
})
test('手机实测有取数，无溢出或按键重叠，桌面不展示附加信息',()=>{
  assert.equal(mobile.views.length,27)
  for(const v of mobile.views){
    for(const d of [v.first,v.final]){
      assert.equal(d.mode,'playing')
      if(v.width===1024){assert.equal(d.writes,0);continue}
      assert.ok(d.ink&&d.ink===d.expected)
      assert.ok(d.overflow<=0&&d.shift<=0&&d.top>=d.canvas&&d.end<=d.padTop)
    }
    if(v.width<500)assert.ok(v.engine==='survive'?v.final.score>0:v.final.pick!==v.first.pick)
  }
  assert.equal(gallery.list.length,3)
  assert.ok(gallery.list.every(x=>x.group.length===4))
})
