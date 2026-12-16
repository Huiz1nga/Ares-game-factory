import assert from 'node:assert/strict'
import test from 'node:test'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import * as api from '../index.mjs'

const read=p=>readFile(new URL(p,import.meta.url))
const sha=async p=>createHash('sha256').update(await read(p)).digest('hex')
const json=async p=>JSON.parse(await read('../evidence/'+p))
const list=['story','workshop','idle','settle','circuit','merge','tactics','deck']
const worlds=['ink','alpine','neon','dusk']
const variants=['sweep','switch','pulse']
test('交付模块无需 DOM 即可导入，唯一导出，无网络、计时、读屏与随机逻辑',async()=>{
  assert.deepEqual(Object.keys(api),['worldLayer'])
  const source=(await read('../index.mjs')).toString()
  assert.doesNotMatch(source,/\b(import|fetch|eval|document|Image|Audio|Date|performance|getImageData|random|localStorage|requestAnimationFrame)\b/)
  for(const args of [null,{},'bad',{engine:'sport',world:'ink'},{engine:'story',world:'sea'},{engine:'story',world:'ink',pattern:'other'}])
    assert.equal(api.worldLayer(args),null)
})
test('8 类 3 变体 4 世界都能创建。无背景缓存时保留原绘制和状态',()=>{
  for(const engine of list)for(const pattern of variants)for(const world of worlds){
    const c=Object.freeze({engine,pattern,world,feel:'flow',difficulty:'normal',seed:4317,target:5})
    let paints=0
    const raw={draw(){paints++}}
    const layer=api.worldLayer(c,raw)
    assert.ok(layer.summary)
    assert.equal(layer.draw({},Object.freeze({}),0),false)
    assert.equal(paints,1)
  }
})
test('留档画面可校验，H 版 252 个基础截帧和 84 个画法样本齐全',async()=>{
  const data=await json('survey.json')
  const rows=data.shots.flatMap(s=>s.traces)
  assert.equal(rows.filter(s=>!s.look).length,63)
  assert.equal(rows.filter(s=>s.look).length,21)
  assert.equal(new Set(rows.filter(t=>!t.look).map(t=>t.engine+t.pattern)).size,63)
  for(const r of rows)assert.equal(r.results.length,4)
  for(const x of data.shots)assert.equal(await sha('../evidence/'+x.file),x.sha256)
  const contact=await json('frames.json'),page=await json('page.json')
  assert.equal(await sha('../index.mjs'),contact.sources['../index.mjs'])
  assert.equal(contact.shots.length,4)
  for(const p of contact.shots)assert.equal(await sha('../evidence/'+p.file),p.sha256)
  for(const p of page.pages)assert.equal(await sha('../evidence/'+p.image),p.sha256)
  for(const p of page.renders){
    assert.equal(await sha('../evidence/'+p.full),p.sha256)
    assert.equal(p.rows.length,16)
    for(const r of p.rows)assert.match(r.text,/两版当前读数相同/)
  }
  assert.equal(page.renders.length,8)
  assert.deepEqual([...page.errors,...page.outside],[])
})
test('默认与软件渲染的前景、透明避让和合成像素分别验明',async()=>{
  const contact=await json('frames.json')
  for(const mode of ['default','software']){
    const report=await json(mode+'.json')
    assert.equal(report.cpu,mode==='software')
    assert.deepEqual(report.sources,contact.sources)
    assert.deepEqual([...report.errors,...report.outside],[])
    for(const e of list){
      const group=report.results[e]
      assert.equal(group.rows.length,12)
      assert.deepEqual(group.failures,[])
      for(const sample of group.rows){
        assert.equal(sample.stages.length,3)
        for(const f of sample.stages){
          assert.ok(f.fg.visible>0)
          assert.equal(f.fg.different,0)
          assert.equal(f.region.overdraw,0)
          if(report.cpu)assert.equal(f.region.changed,0)
        }
      }
    }
  }
})
