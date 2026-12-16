// Checks the retained package. An optional live comparison is provided separately
// by verify-current.mjs so newer production versions cannot invalidate old evidence.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {script,plates} from './plates.mjs'
const bytes=file=>readFileSync(new URL('./evidence/'+file,import.meta.url))
const read=name=>JSON.parse(bytes(name+'.json'))
const cpu=read('readings'),normal=read('default'),contact=read('contact')
const colors=read('colors'),screens=read('screens'),viewer=read('viewer')
function verify({name,sha256}){
  assert.match(name,/^[a-z0-9-]+\.(png|webp|jpg)$/)
  const img=bytes(name)
  assert.equal(createHash('sha256').update(img).digest('hex'),sha256,name)
  if(name.endsWith('.webp'))assert.equal(img.subarray(8,12).toString(),'WEBP')
  if(name.endsWith('.png'))assert.equal(img.subarray(1,4).toString(),'PNG')
}
const median=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)]
test('同一组生产源，无浏览器异常或页面网络请求',()=>{
  for(const run of [cpu,normal,contact,screens,colors,viewer]){
    assert.deepEqual(run.outside,[])
    assert.deepEqual(run.errors,[])
    assert.equal(run.version,cpu.version)
    if(run.sources)assert.deepEqual(run.sources,cpu.sources)
  }
  assert.ok(cpu.inlined&&normal.inlined&&cpu.cpu&&!normal.cpu&&contact.cpu)
  assert.equal(Object.keys(cpu.sources).filter(p=>p.includes('/production/forge/')).length,23)
  assert.deepEqual(normal.modes,cpu.modes)
})
for(const run of [cpu,normal]){
  const name=run.cpu?'关闭 GPU':'浏览器默认'
  const {results,variants}=run,all=[...results,...variants]
  test(name+' · 输入、快照、重置与重复绘制的覆盖',()=>{
    assert.equal(new Set(results.map(r=>r.cfg.engine)).size,23)
    assert.equal(Object.keys(run.modes).length,31)
    assert.equal(all.flatMap(r=>r.trace).length,323)
    assert.equal(all.reduce((s,r)=>s+r.states,0),627)
    assert.equal(variants.length,8)
    for(const row of all){
      assert.equal(row.status,'playing')
      assert.ok(row.t>0)
      assert.equal(row.states,2*row.trace.length-1+Number(!!row.focus))
      if(row.focus)assert.ok(run.cpu?row.same.changed===0:row.same.peak<=2)
      assert.equal(row.trace[0].id,'base')
      assert.equal(row.trace[0].effect.changed,0)
    }
    const protectedRows=all.flatMap(r=>r.trace).filter(x=>x.guard)
    assert.equal(protectedRows.length,257)
    assert.ok(protectedRows.every(x=>x.effect.changed>0))
  })
  test(name+' · 同步暗色帧的文字和黑白帧的关键色',()=>{
    const n=results.map(r=>r.trace.find(k=>k.id==='night'))
    const text=n.filter(x=>x.before.text!==null)
    assert.equal(text.length,15)
    assert.equal(n.filter(x=>x.production.text===null).length,8)
    assert.ok(text.every(x=>x.before.text<x.production.text))
    const pair=['before','production'].map(k=>median(text.map(x=>x[k].text)))
    assert.deepEqual(pair,run.cpu?[.412,.961]:[.414,.96])
    const mono=results.map(r=>r.trace.find(k=>k.id==='mono'))
    assert.equal(mono.filter(x=>x.production.center-x.before.center>.1).length,9)
  })
}
test('留存的 11 张拼版在原坐标重绘，96 个裁区和全部文件摘要一致',()=>{
  assert.equal(contact.data.length,11)
  assert.equal(contact.data.flatMap(x=>x.crops).length,96)
  for(const sheet of contact.data){
    assert.equal(sheet.previous,sheet.current)
    const row=cpu.results.find(r=>r.cfg.engine+'-trial.png'===sheet.file)
    assert.equal(row.prior,sheet.previous)
    assert.equal(sheet.crops.length,3*row.trace.filter(t=>t.old).length)
    assert.ok(sheet.crops.every(c=>!c.count&&!c.mean&&!c.peak))
  }
})
test('四对关键色的独立取样，黑白处理后保留部分色差',()=>{
  assert.equal(Object.values(colors.groups).length,4)
  for(const group of Object.values(colors.groups)){
    verify(group)
    assert.ok(group.swatches.every(s=>s.n>0))
    const [a,b,c]=group.gap
    assert.ok(a>c&&c>b)
    for(let col=0;col<3;col++){
      const delta=group.swatches[0].means[col].map((v,k)=>v-group.swatches[1].means[col][k])
      const gray=(delta[0]+delta[1]+delta[2])/3
      assert.equal(group.gap[col],Math.round(Math.hypot(...delta.map(n=>n-gray))*10)/10)
    }
  }
})
test('播放器 54 个视口场景，351 个可见控件，12 次触摸和 4 次按键',()=>{
  const all=screens.records,buttons=all.flatMap(v=>v.buttons)
  assert.equal(all.length,54)
  assert.equal(buttons.length,351)
  assert.ok(all.every(v=>v.overflow<=0&&v.status==='playing'))
  assert.ok(buttons.every(b=>b.inside&&b.fits&&b.hit&&!b.overlap))
  const used=all.filter(v=>'after'in v)
  assert.equal(used.length,16)
  assert.equal(used.filter(v=>v.held).length,12)
  assert.ok(used.every(v=>v.selected!==null&&v.after!==null&&v.after!==v.selected))
  assert.equal(screens.photos.length,16)
  screens.photos.forEach(verify)
})
test('双击包 12 组对照，4 种视口均切换全部 3 个版本',()=>{
  assert.equal(script,readFileSync(new URL('./plates.js',import.meta.url),'utf8'))
  assert.equal(plates.length,12)
  assert.equal(viewer.views.length,4)
  for(const view of viewer.views){
    assert.deepEqual(view.list.map(x=>x.key),plates.map(x=>x.key))
    assert.ok(view.list.every(x=>x.width>0&&x.zoom>0))
  }
  const images=cpu.results.flatMap(x=>x.images)
  assert.equal(images.length,24)
  assert.equal(cpu.overview.length,5)
  assert.equal(viewer.photos.length,4)
  ;[...images,...cpu.overview,...viewer.photos].forEach(verify)
})
