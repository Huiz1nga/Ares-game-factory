import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {protect,withProtection} from './protect.mjs'
const read=p=>readFile(new URL(p,import.meta.url))
const sha=async p=>createHash('sha256').update(await read(p)).digest('hex')
const evidence=async n=>JSON.parse(await read('evidence/'+n+'.json'))
const {sources,integrated,results,labels,extra,shots,cross,extended}=await evidence('audit')
test('保护层无外部依赖，未启用、弱处理或错误画幅不会改写原绘制',async()=>{
  const source=(await read('protect.mjs')).toString()
  assert.doesNotMatch(source,/\b(import|fetch|eval|getImageData|random|localStorage|requestAnimationFrame)\b/)
  assert.equal(await sha('protect.mjs'),sources['./protect.mjs'])
  for(const look of [undefined,'paper','manga','clean'])assert.equal(protect({engine:'deck',look}),null)
  const p=protect({engine:'merge',look:'mono'})
  assert.equal(p.capture({canvas:{width:320,height:180}}),false)
  assert.equal(p.finish({}),false)
  const base={draw(){},step(){},reset(){},snapshot(){return {status:'playing'}}}
  assert.equal(withProtection(f=>f,()=>base)({engine:'deduce'}),base)
})
test('生产 M 已在场。23 组件和 22 种画法，原始路径与保护前画面无缩略差异',()=>{
  assert.equal(integrated,true)
  assert.equal(new Set(results.map(r=>r.cfg.engine)).size,23)
  assert.equal(Object.keys(labels).length,22)
  assert.equal(extra.length,8)
  const all=results.concat(extra)
  assert.equal(all.flatMap(r=>r.findings).length,323)
  for(const r of all){
    assert.equal(r.findings[0].name,'base')
    if(extended.includes(r.cfg.engine)&&results.includes(r)){
      for(const look of Object.keys(labels))assert.ok(r.findings.some(f=>f.name===look))
      assert.equal(r.matrix.length,231)
    }else if(results.includes(r))assert.equal(r.findings.length,cross.length)
    for(const f of r.findings)assert.equal(f.nativeDelta,0)
  }
})
test('文字对照拒绝把无文字的样本记作通过。五类重点组件与另外八组变体的暗色对照均有提升',()=>{
  assert.equal(results.filter(r=>r.findings[0].before.textPixels).length,15)
  for(const r of results.concat(extra)){
    const {before,after}=r.findings.find(f=>f.name==='night')
    if(!before.textPixels){assert.equal(before.textSignal,null);assert.equal(after.textSignal,null)}
    if(extended.includes(r.cfg.engine))assert.ok(after.textSignal>before.textSignal)
  }
})
test('素材文件及总览、控制、计时采用同批图层和同批组件',async()=>{
  for(const name of ['overview','controls','software','default']){
    const d=await evidence(name)
    for(const [p,h] of Object.entries(d.sources))assert.equal(h,sources[p],name+' '+p)
    assert.deepEqual([...(d.errors||[]),...(d.outside||[])],[])
  }
  const overview=await evidence('overview')
  assert.equal(overview.reports.flatMap(v=>v.trace).length,23)
  const viewer=await evidence('viewer')
  assert.equal(viewer.n,104)
  for(const p of [...shots,...overview.reports,...(await evidence('controls')).shots,...viewer.shots])
    assert.equal(await sha('evidence/'+p.file),p.sha256)
})
test('原播放器的触控按钮与画布无交叠，原画及暗色处理的 CSS 和命中一致',async()=>{
  const {records}=await evidence('controls')
  assert.equal(records.length,92)
  assert.equal(records.filter(v=>v.held===true).length,8)
  for(const r of records){
    assert.equal(r.status,'playing')
    assert.ok(r.same&&r.overflow===0)
    for(const b of r.buttons)assert.ok(b.hit&&b.fits&&b.onScreen&&!b.overlap)
  }
})
test('双渲染路径均能使用独立适配器，软件路径停止时钟重绘无差异',async()=>{
  for(const name of ['default','software']){
    const d=await evidence(name)
    assert.equal(d.results.length,23)
    assert.equal(d.cpu,name==='software')
    assert.equal(d.results.flatMap(r=>r.timings).length,12)
    for(const r of d.results){
      assert.equal(r.drift.length,2)
      if(d.cpu)for(const p of r.drift)assert.equal(p.guard.count+p.stock.count,0)
    }
  }
})
