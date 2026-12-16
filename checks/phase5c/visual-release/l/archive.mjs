import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {hash,place} from './session.mjs'
const suffix=process.argv[2]||''
const out=place('evidence'+suffix)
const css=hash(await readFile(new URL('../../../../studio/forge/forge.css',import.meta.url)))
const data={},meta={},images={},copies=[]
const keep=new Set([
 'before-intro390x844','before-intro320x568','before-keyboard667x218','before-long',
 'final-intro390x844','final-intro320x568','final-keyboard667x218','final-long','final-replace390x844',
 'landscape-swap667','portrait-scrolled320','portrait-pick320','catalog-last',
 'share-share280','share-normal320','answers-questions390','answers-edit1320','player-pair320','player-goal667'])
const main=['final','portrait','landscape','desktop','catalog','answers','player','share']
for(const id of suffix?main:[...main,'before','control','current']){
  const label=id+suffix,dir=place(label)
  const bytes=await readFile(new URL('report.json',dir))
  const d=data[id]=JSON.parse(bytes)
  assert.ok(d.completed&&!d.failure,label)
  assert.deepEqual(d.errors,[],label)
  assert.deepEqual(d.console,[],label)
  if(!['before','control'].includes(id))assert.equal(d.sources['/studio/forge/forge.css'],css,label)
  for(const [key,img] of Object.entries(d.images)){
    assert.match(key,/^[a-z0-9-]+$/i)
    const png=await readFile(new URL(key+'.png',dir))
    assert.equal(hash(png),img.sha256)
    const name=id+'-'+key
    if(keep.has(name)){
      copies.push([name+'.png',png])
      images[name+'.png']={label,...img}
    }
  }
  for(const file of Object.values(d.files)){
    assert.match(file.name,/^[a-z0-9-]+\.(html|json)$/i)
    assert.equal(hash(await readFile(new URL(file.name,dir))),file.sha256)
  }
  meta[id]={label,version:d.version,started:d.started,ended:d.ended,sha256:hash(bytes),sources:d.sources,errors:d.errors,console:d.console,files:d.files}
}
const form=d=>Object.fromEntries(d.sizes.map(({key,state:s,problems})=>[key+s.size.join('x'),{theme:s.theme,
  fieldHit:s.field.hit,bar:s.strip.h,count:s.count,ink:s.filters[0].ink,inkVisible:s.filters[0].inkVisible,
  buttonMin:Math.min(...s.filters.map(b=>b.h)),list:s.list.inside,firstHit:s.first.hit,problems}]))
const probes={final:form(data.final)}
assert.ok(data.final.sizes.every(x=>!x.problems.length))
assert.equal(data.final.steps.long.layout.title.lines,1)
if(!suffix){
  assert.equal(copies.length,keep.size)
  for(const label of ['before','control','current'])probes[label]=form(data[label])
  for(const name of ['app.mjs','picker.mjs'])assert.equal(data.control.sources['/studio/forge/'+name],data.current.sources['/studio/forge/'+name])
  assert.equal(data.before.sources['/studio/forge/forge.css'],data.control.sources['/studio/forge/forge.css'])
  assert.ok(data.current.sizes.every(x=>!x.problems.length))
}
const rounds=['portrait','landscape','desktop'].flatMap(id=>data[id].runs.map(r=>({id,...r})))
assert.equal(rounds.length,8)
for(const r of rounds){
  assert.ok(r.views.every(v=>!v.problems.length&&v.selected.h>=44&&v.selected.w>=44),String(r.w))
  assert.ok(r.views.filter(v=>v.key.startsWith('match')).every(v=>v.firstName.ink===v.firstName.inkVisible))
  assert.ok(r.taps.every(t=>t.hit)&&r.swap.ok.hit&&r.swap.back.hit&&r.trait.firstTrait.hit)
  assert.ok(r.swapText.hidden<=1&&!r.swapText.parent&&!r.swapText.scroll)
  assert.ok(r.prior.includes('1 / 3'))
  assert.deepEqual(r.items,['光遇','宣誓','无人深空'])
}
for(const d of [data.share,data.answers]){
  for(const group of Object.values(d.views)){
    if(Array.isArray(group))for(const r of group)assert.ok(r.page<=1&&r.extra<=1&&r.buttons.every(b=>b.over<=1))
    else assert.equal(group.current.length,1)
  }
}
const full=data.player.full
assert.ok(full.length===4&&full.every(r=>r.full.every(b=>b.hit&&b.inside)))
const pairs=full.map(({width})=>{
  const v=data.player.steps['pair'+width].preview
  assert.ok(v.after.progress>v.before.progress&&!v.layout.compareOverflow)
  return {width,start:v.before.progress,end:v.after.progress}
})
const metrics={
  probeCount:Object.keys(probes.final).length,
  sizes:rounds.map(r=>[r.w,r.h,r.short]),stages:rounds.reduce((n,r)=>n+r.views.length,0),
  centeredTaps:rounds.reduce((n,r)=>n+r.taps.length,0),horizontalGestures:rounds.filter(r=>r.offset>0).length,
  slots:data.catalog.groups.map(g=>g.choices.length),custom:data.answers.picks,
  full:full.length,paired:pairs.length,
  minListHeight:Math.min(...rounds.flatMap(r=>r.views).map(v=>v.list.inside)),
  beforeLines:data.before?.steps.long.layout.title.lines,afterLines:data.final.steps.long.layout.title.lines}
const trace={synthetic:true,css,metrics,meta,images,probes,rounds:rounds.map(r=>({
  id:r.id,w:r.w,h:r.h,short:r.short,theme:r.theme,offset:r.offset,taps:r.taps,items:r.items,swap:r.swapText,swapped:r.swapped,
  views:r.views.map(v=>[v.key,v.focus,v.stage,v.selected.text,v.list.inside,v.first.hit,v.firstName.inkVisible])})),
  groups:data.catalog.groups,answers:data.answers.views,share:data.share.views,full,pairs,
  canvases:[...data.player.canvases,...data.share.canvases,...data.answers.canvases]}
await mkdir(out)
for(const [name,bytes] of copies)await writeFile(new URL(name,out),bytes,{flag:'wx'})
await writeFile(new URL('trace.json',out),JSON.stringify(trace,null,2)+'\n',{flag:'wx'})
console.log(metrics,out.href)
