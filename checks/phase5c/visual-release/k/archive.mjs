import {place,hash} from './session.mjs'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const tag=process.argv[2]||''
const reports={},meta={},versions={},images={},copies=[],out=place('evidence'+tag)
const include=new Set(['main-saved','main-short','main-artPair','main-imported','main-invalid','main-standalone','revisit-draft','revisit-mine','offline-child-child','layout-item0w390','layout-pairitem1w320','styled-style','balanced-candidate'])
for(const id of ['main','revisit','offline','offline-child','layout','styled','balanced']){
  const label=id==='offline-child'?'offline'+tag+'-child':id+tag
  const dir=place(label),bytes=await readFile(new URL('report.json',dir)),d=JSON.parse(bytes)
  assert.ok(d.completed&&!d.failure,label)
  assert.deepEqual(d.errors,[],label)
  assert.deepEqual(d.console,[],label)
  assert.ok(Object.values(d.checks||{}).every(Boolean),label+': see checks in report')
  for(const [k,v] of Object.entries(d.sources)){
    versions[k]??=v
    assert.equal(versions[k],v,'version drift '+k)
  }
  for(const f of Object.values(d.files)){
    assert.match(f.name,/^[a-z0-9-]+\.(html|json)$/i)
    assert.equal(hash(await readFile(new URL(f.name,dir))),f.sha256)
  }
  for(const [k,v] of Object.entries(d.images)){
    assert.match(k,/^[a-z0-9-]+$/i)
    const key=id+'-'+k
    const png=await readFile(new URL(k+'.png',dir))
    assert.equal(hash(png),v.sha256,key)
    if(include.has(key)){
      copies.push([key+'.png',png])
      images[key+'.png']={label,...v}
    }
  }
  reports[id]=d
  meta[id]={label,sha256:hash(bytes),version:d.version,started:d.started,ended:d.ended,day:d.day,prior:d.prior,simulatedNextDay:d.tomorrow,offline:d.offline,files:d.files,received:d.received,checks:d.checks,errors:d.errors,console:d.console}
}
assert.equal(copies.length,include.size)
const {main:a,revisit:b,offline:f,layout:l,styled:g,balanced:h}=reports
const child=reports['offline-child']
assert.equal(a.files.linked.sha256,a.files.detached.sha256)
assert.equal(a.files.linked.sha256,b.files.shelf.sha256)
assert.equal(a.files.v1.sha256,f.received)
assert.equal(f.files.v2.sha256,child.received)
assert.equal(l.files.styled.sha256,g.received)
assert.ok(f.renamed&&f.variantNamesDiffer)
assert.notEqual(f.files.v2.sha256,f.received)
assert.deepEqual(f.steps.changed.controls,child.steps.revisit.controls)
assert.ok([child,f,g].every(r=>r.offline))
assert.notDeepEqual(f.steps.opened.controls,g.steps.first.controls)
const layout=[],candidate=[]
for(const i of [0,1]){
  for(const w of [320,390,667]){
    const prefix='item'+i+'w'+w
    const x=l.steps[prefix].layout,y=l.steps['pair'+prefix].preview.layout
    layout.push({width:w,title:x.title,badge:x.badge,art:x.art,pageOverflow:x.pageOverflow,compareOverflow:y.compareOverflow,names:y.names,features:y.features})
    if(w===667)continue
    const key='case'+i+'w'+w
    const before=h.steps['before'+key].layout,after=h.steps['after'+key].layout
    candidate.push({width:w,title:after.title.text,lines:[before.title.lines,after.title.lines],badgeLines:after.badge.lines,overflow:after.pageOverflow,badgeOverflow:after.badge.overflow})
  }
}
const checks={...a.checks,...b.checks,differentGenerations:f.renamed,differentReedits:f.variantNamesDiffer,
  sameFirstGenerationNames:a.files.v1.filename===l.files.styled.filename,styleToggle:g.option,
  titleWraps:layout.filter(x=>x.title.lines>1).length,candidateWraps:candidate.filter(x=>x.lines[1]>1).length}
const compact=r=>Object.fromEntries(Object.entries(r.steps).map(([key,{layout,preview,...other}])=>{
  if(r.offline)for(const k of ['undo','redo','restore','keep','linked','detach'])delete other[k]
  if(preview)other.comparison={before:preview.before,after:preview.after}
  return [key,other]
}))
const trace={synthetic:true,checks,meta,images,versions,css:hash(await readFile(new URL('title.css',import.meta.url))),
  journey:compact(a),idea:a.idea,suggestion:a.suggestion,design:a.design,revisit:compact(b),mine:b.mine,after:b.shelfAgain,
  offline:compact(f),child:compact(child),styled:compact(g),layout,candidate}
await mkdir(out)
for(const [name,png] of copies)await writeFile(new URL(name,out),png,{flag:'wx'})
await writeFile(new URL('trace.json',out),JSON.stringify(trace,null,2)+'\n',{flag:'wx'})
console.log(checks,out.href)
