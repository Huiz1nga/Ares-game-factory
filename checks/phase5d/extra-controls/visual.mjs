// Replay only the previously public invented mechanical configurations, with the unchanged I display routine.
import {load,base,record,rehearsal} from './setup.mjs'
import assert from 'node:assert/strict'
const {validator,digest,verifyH}=await load('paths')
const {supported,graph,openRestricted}=await validator(base,'commons/isolate')
const {render,reason}=await load('screen')
const {fixture}=await load('recipe')
const items=[],stats={},empty=()=>({n:0,measured:0,geometry:0,structural:0,edges:0,pixelsWithoutStructure:0,
  structureBelow:0,edgesBelow:0,short:0,lost:0,unfinished:0,other:0,fixedGeometry:0})
const totals=empty(),per=Object.fromEntries(supported.map(k=>[k,empty()]))
for(let j=0;j<6;j++){
  const c=openRestricted(graph())
  try{
    assert(await c.ready())
    for(const [i,k] of supported.entries())items.push({k,r:await c.exercise(fixture(k,i,j))})
  }finally{await c.close()}
}
for(let i=0;i<items.length;i+=rehearsal.width){
  const batch=items.slice(i,i+rehearsal.width)
  render(base,batch.map(x=>x.r))
  for(const {k,r} of batch){
    const why=reason(r)
    stats[why]=(stats[why]??0)+1
    const a=r.E?.art?.screenWorld
    for(const s of [totals,per[k]]){
      s.n++
      if(a&&!a.error){
        s.measured++
        if(a.structural.changed)s.structural++
        if(a.pixels.changed)s.edges++
        if(a.pixels.changed&&!a.structural.changed)s.pixelsWithoutStructure++
      }
      if(r.E?.art?.lockedWorld?.geometryEffect)s.fixedGeometry++
      const field={geometry:'geometry',structure_below:'structureBelow',edges_below:'edgesBelow',
        short_tape:'short',lost_no_tape:'lost',unfinished_no_tape:'unfinished'}[why]??'other'
      s[field]++
    }
  }
  if((i+5)%30===0)console.log('synthetic',i+5)
}
verifyH()
assert.equal(totals.n,126)
assert.equal(digest(stats),digest(rehearsal.display))
assert.equal(items.filter(({r})=>r.E?.status==='observed').length,rehearsal.motion)
assert(Object.values(per).every(x=>x.n===6))
const ranked=Object.entries(per).sort((a,b)=>b[1].structureBelow-a[1].structureBelow||b[1].pixelsWithoutStructure-a[1].pixelsWithoutStructure||a[0].localeCompare(b[0],'en'))
const table=['# 126 组公开人造预演按引擎复核','','每类 6 组。与 I 批公开总量核对一致。按显示时钟下结构差异未达标数排序，同数时优先列出强边变化却无结构变化的类别。缺证不计入结构未达标。','',
  '| 引擎 | 可比 | 结构未达 | 其中强边已变 | 仅强边未达 | 几何成立 | 短帧 | 失利无带 | 未完成无带 | 固定时钟几何成立 |',
  '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |']
for(const [k,s] of [...ranked,['合计',totals]])table.push('| '+[k,s.measured,s.structureBelow,s.pixelsWithoutStructure,s.edgesBelow,s.geometry,s.short,s.lost,s.unfinished,s.fixedGeometry].join(' | ')+' |')
table.push('','“几何成立”沿用画面可复演、强边变化和结构点变化共同成立的判据。固定时钟单列，不能替换显示时钟。此表只描述公开人造配置，不推断正式盲评、作品美术质量或用户偏好。','')
console.log(table.join('\n'))
record('visual.json',{syntheticOnly:true,matchedPublishedTotals:true,totals,per})
record('visual.md',table.join('\n'))
