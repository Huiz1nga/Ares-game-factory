// Offline verification of this public study's evidence. No browser, service, participant or account required.
import {cards,seal,sha,read,loc} from './common.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import './matches.js'
const parse=f=>JSON.parse(read(f+'.json'))
const o=parse('observations'),a=parse('diagnosis'),t=parse('traces'),ui=parse('ui'),link=parse('handoff'),diff=parse('contrast')
const digest=sha(JSON.stringify(o))
const ids=arr=>arr.map(x=>x.id)
const same=assert.deepEqual
const pic=f=>{
  assert.match(f,/^evidence\/[\w-]+\.jpg$/)
  const buf=readFileSync(loc(f))
  assert.ok(buf.length>5000&&buf[0]===255&&buf[1]===216&&buf.at(-1)===217,f)
}
assert.equal(o.seal,seal)
assert.equal(o.source,'scripted.first-use')
same(o.versions,o.endVersions)
assert.equal(a.kind,'internal-product-analysis')
assert.equal(a.capture,digest)
assert.equal(intentMatches.capture,digest)
assert.equal(intentMatches.seal,seal)
assert.equal(new Set(cards.map(c=>c.idea)).size,24)
assert.equal(new Set(ids(cards)).size,24)
const cats=new Set(cards.map(c=>c.category))
assert.equal(cats.size,8)
for(const category of cats)assert.equal(cards.filter(c=>c.category===category).length,3)
same(ids(cards),ids(o.items));same(ids(a.items),ids(cards))
same(ids(t),ids(o.items.filter(r=>r.actual)))
const counts=Object.fromEntries(['意图识别','范围','漏问','无机制','错误承诺','保留','说清取舍','待核'].map(k=>[k,0]))
const phases={stopped:0,offered:0,played:0,targets:0,trail:0}
const stops=new Map()
for(const [i,r] of o.items.entries()){
  same(r.sources,o.versions)
  same(r.blocked,[]);same(r.errors,[])
  assert.ok(r.points.every(x=>x.hit))
  phases.targets+=r.points.length
  assert.equal(r.offered,!!r.local.matched)
  assert.ok(r.suggestion)
  const n=a.items[i]
  assert.ok(Object.hasOwn(counts,n.issue)&&n.note)
  counts[n.issue]++
  pic(r.promptShot)
  same(intentMatches.samples[i],{id:r.id,reply:r.suggestion,offered:r.offered,action:r.action||'',scope:r.landed?.scope||''})
  if(!r.offered){
    assert.ok(!r.actual&&!r.plan)
    phases.stopped++
    const msg=r.suggestion.replace(/「[^」]*」/g,'「…」')
    stops.set(msg,(stops.get(msg)||0)+1)
    continue
  }
  phases.offered++
  pic(r.appliedShot)
  assert.equal(new Set(r.plan.titles).size,3)
  for(const [j,title] of r.plan.titles.entries()){
    assert.ok(r.suggestion.includes(title)&&r.landed.roles[j].includes(title))
  }
  if(!r.actual){assert.ok(r.landed.missing);continue}
  phases.played++
  assert.ok(r.actual.paused)
  same(r.plan.keys,r.actual.keys);same(r.plan.titles,r.actual.titles)
  const x=t.find(x=>x.id===r.id)
  same(x.config,r.actual.config)
  assert.match(x.sceneHash,/^[\da-f]{64}$/)
  assert.equal(Object.values(x.runs).length,6)
  for(const trail of Object.values(x.runs)){
    same(trail.map(y=>y.tick),[0,12,30,45,60,90,120])
    assert.equal(trail[0].status,'playing')
    phases.trail++
  }
}
const bundle=read('offline.html').replace(/\r\n/g,'\n')
for(const tag of ['style','script']){
  const s=bundle.split('<'+tag+'>')[1].split('</'+tag+'>')[0]
  const tagHash=createHash('sha256').update(s).digest('base64')
  assert.ok(bundle.includes(tag+'-src \'sha256-'+tagHash+'\''))
}
assert.ok(!bundle.includes(' src=')&&!bundle.includes('<link ')&&bundle.includes("connect-src 'none'"))
assert.ok(bundle.includes(read('desk.js').replace(/\r\n/g,'\n').trim()))
for(const [f,h] of Object.entries(ui.files))assert.equal(sha(read(f)),h)
assert.equal(ui.mode,'practice-only')
assert.deepEqual(ui.cases.filter(r=>r.format!=='loopback').map(r=>r.width).sort((x,y)=>x-y),[320,390,1366])
for(const r of ui.cases){
  if(r.format==='loopback'&&r.status===404){assert.ok(r.warning);console.log('Only the checks URL returned 404. Open offline.html.');continue}
  assert.ok(r.completed&&r.clicks.every(x=>x.hit))
  assert.equal(r.personalCount,0)
  same(r.issues,[])
  if(r.format!=='loopback')same(r.requests,[])
  for(const f of r.screens)pic(f)
  const p=r.practiceExport
  assert.equal(p.kind,'practice')
  same(Object.keys(p).sort(),['capture','entries','kind','schema','set'])
  same(Object.keys(p.entries[0]).sort(),['fidelity','id','reach'])
  assert.equal(p.entries.length,1)
  assert.equal(p.entries[0].fidelity,'unknown')
  assert.equal(p.set,seal)
  assert.equal(p.capture,digest)
}
assert.equal(ui.cases.filter(x=>x.seen===cards.length).length,2)
assert.equal(link.offlineHash,sha(read('offline.html')))
same(link.blocked,[])
assert.equal(link.personalCount,0)
same(link.info,{location:'/studio/forge/',empty:true,referrer:'',hasOpener:false})
same(link.navigations,['http://127.0.0.1:47361/studio/forge/?idea=1'])
pic('evidence/hand-offer.jpg');pic('evidence/hand-received.jpg')
for(const v of diff){
  assert.ok(v.excluded.length)
  const row=o.items.find(x=>x.id===v.id)
  assert.equal(v.before.state,row.plan?.status||'stopped')
  assert.equal(v.before.play,row.actual?.keys[0])
  assert.equal(v.rejoined.state,v.before.state)
}
console.log('First use',phases,'stops',Object.fromEntries(stops))
console.log('Internal qualitative diagnosis',counts)
console.log('Separate clause contrast',diff.length,'stopped to ready',diff.filter(x=>x.before.state==='stopped'&&x.after.state==='ready').length)
console.log('PASS · first-use evidence, offline bundle, screens, practice export, local opt-in handoff. No personal responses.')

const later=parse('direct'),front=parse('entry')
same(later.versions,later.endVersions)
same(ids(later.items),ids(o.items))
assert.equal(later.entry,'direct-dialog')
for(const [i,row] of later.items.entries()){
  same(row.sources,later.versions)
  same(row.blocked,[]);same(row.errors,[])
  same(row.suggestion,o.items[i].suggestion)
  same(row.actual?.hash,o.items[i].actual?.hash)
}
for(const p of front.cases){
  pic('evidence/entry-'+p.width+'.jpg')
  same(p.result.clicked,p.layout.hit)
  same(p.files['/studio/forge/app.mjs'],later.versions['studio/forge/app.mjs'])
}
for(const doc of ['cases.md','RESULT.md'])for(const m of read(doc).matchAll(/\]\(([^)]+)\)/g)){
  assert.ok(!m[1].includes('..')&&readFileSync(loc(m[1])).length>0,m[1])
}
console.log('Same 24 direct replies. Front page center tap did not open dialog at widths',front.cases.filter(p=>!p.result.opened).map(p=>p.width))
