// Reads only the stored public journeys, the preceding group's own Q record and R downloads.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,existsSync,readdirSync} from 'node:fs'
const url=p=>new URL(p,import.meta.url)
const json=p=>JSON.parse(readFileSync(url(p),'utf8'))
const sha=p=>createHash('sha256').update(readFileSync(url(p))).digest('hex')
const q=json('before.json')
assert.deepEqual(Object.keys(q).sort(),readdirSync(url('../trio-lab/')).sort())
for (const [file,digest] of Object.entries(q)){
  assert.match(file,/^[\w.-]+$/)
  assert.equal(sha('../trio-lab/'+file),digest,file)
}
const {examples,checksum}=json('../trio-lab/population.json')
const cases=Object.keys(examples).map(name=>json(name+'.json'))
assert.equal(cases.length,5)
assert.deepEqual(cases.map(d=>d.name),Object.keys(examples))
const totals={receipts:0,aliases:0,outside:0,hits:0,pictures:0,html:0}
const stripArt=({world,look,grade,...rest})=>rest
const eq=assert.deepEqual
const view=e=>assert.ok(e?.full&&!e.cut,JSON.stringify(e))
for(const d of cases){
  const {name,example,states:s,receipts:r,actions}=d
  const {rows,width,height}=example
  const clicked=a=>{
    const act=actions.find(x=>x.action===a)
    assert.ok(act?.point?.hit,name+' '+a)
    return act
  }
  console.log(name,width+'x'+height,d.started,d.ended)
  eq(example,examples[name])
  eq(d.catalog,checksum)
  eq(d.errors,[])
  eq(d.limits,[])
  eq(d.editedDuring,[])
  eq(d.versions,cases[0].versions,'different product versions')
  for(const [f,hash] of Object.entries(d.versions))eq(d.observed[f],[hash],f)
  for(const f of d.pictures){
    assert.match(f,/^[\w-]+\.jpg$/)
    assert.ok(readFileSync(url(f)).length>1000,f)
    totals.pictures++
  }
  for(const [k,state] of Object.entries(s))assert.ok(state.width<=width,name+' overflow '+k)
  for(const {action,point,at} of actions){
    if(!point){assert.match(action,/^(trial|offline)\.ArrowRight$/);continue}
    assert.ok(at.inView&&at.clear&&point.hit&&point.x>=0&&point.x<width&&point.y>=0&&point.y<height,action)
    totals.hits++
  }
  eq(s.start.dockNames.map(b=>b.text),Array(3).fill('挑一款'))
  for(const {title,slot:i,tier} of rows){
    eq(s['detail'+i].dialog.text,title)
    clicked('atlas.assign'+i)
    if(tier==='missing'&&['fix','double'].includes(name)){
      const b=s['exact'+i].outside
      view(b)
      assert.ok(b.text.includes(title)&&b.text.includes('没有符合条件'))
      assert.ok(clicked('atlas.outside'+i).before.clear)
      totals.outside++
    }else clicked('atlas.result'+i)
    for(const step of [s.arrival,s.firstResume,s.redone]){
      assert.ok(step.roles[i].text.includes(title),name+' '+i)
    }
  }
  for(const [i,a] of d.aliases.entries()){
    eq(a.button,true)
    eq(a.opened,rows[a.slot].title)
    assert.notEqual(a.probe,a.opened)
    assert.ok(a.message.includes(a.opened))
    assert.ok(clicked('alias.open'+i).before.clear)
    clicked('alias.close'+i)
    totals.aliases++
  }
  assert.ok(!actions.some(x=>/atlas\.(clear|cancelFilter)/.test(x.action)))
  for(const [label,receipt] of Object.entries(r)){
    clicked('receipt.'+label)
    eq(receipt.ids,rows.map(x=>x.id))
    eq(receipt.status,'ready')
    assert.match(receipt.hash,/^[a-f0-9]{64}$/)
    totals.receipts++
  }
  const {initial,changed}=r
  for(const tag of ['undone','resume','back'])eq(r[tag],initial,tag)
  for(const tag of ['beforeReturnRedo','redone'])eq(r[tag],changed,tag)
  assert.notEqual(changed.hash,initial.hash)
  assert.notDeepEqual(changed.config,initial.config)
  assert.notEqual(changed.source[1][0],initial.source[1][0])
  eq(stripArt(initial.config),stripArt(changed.config))
  for(const i of [0,2]){
    eq(initial.picks[i],changed.picks[i])
    eq(initial.source[i],changed.source[i])
  }
  for(const dock of [s.assembled,s.firstDock])eq(dock.dockNames.map(b=>b.text),rows.map(x=>x.title))
  view(s.firstDock.dockAction)
  assert.match(s.firstDock.dockAction.text,/继续草稿/)
  clicked('first.dock')
  view(s.firstResume.notice);view(s.firstResume.copy)
  assert.match(s.firstResume.notice.text,/还有 1 个版本可以重做/)
  eq(s.firstResume.saved,s.undone.saved)
  eq(s.firstResume.canRedo,true)
  eq(s.firstResume.exportEnabled,true)
  eq(s.redone.saved,s.changed.saved)
  eq(s.redone.canRedo,false)
  clicked('return.redo');clicked('return.undo')
  for(const [kind,play] of [['trial',d.play],['offline',d.offline]]){
    eq(play.state,'playing');eq(play.stopped,'paused')
    clicked(kind+'.start');clicked(kind+'.pause')
    assert.ok(actions.some(x=>x.action.startsWith(kind+'.input.')||x.action===kind+'.ArrowRight'))
  }
  clicked('export.html')
  eq(d.offline.hash,initial.hash);eq(d.offline.config,initial.config)
  const disk='../../../.local/trio-retest/'+name+'-offline.html'
  if(existsSync(url(disk))){eq(sha(disk),initial.hash);totals.html++}
  if(name==='direct'||name==='check'){
    assert.match(s.detail0.sourceTag[0].text,/联想/)
    assert.match(s.arrival.scope.text,/联想/)
    view(s.question.answer[0])
    clicked('check.open');clicked('check.cancel')
  }else{
    eq(s.arrival.exportEnabled,false)
    const committed=s.committed||s.replied0
    view(committed.notice)
    assert.match(committed.scope.text,/你的改编/)
    for(const row of rows.filter(x=>x.tier==='missing'))eq(initial.source[row.slot][2],'custom')
  }
  if(['double','mixed'].includes(name)){
    eq(s.replied0.readyToApply,false)
    eq(s.replied1.readyToApply,true)
    eq(s.replied1.filled.length,2)
    view(s.replied1.commit)
    assert.ok(clicked('repair.confirm').before.clear)
  }
  if(name==='mixed'){
    const note=s.replied1.asked.find(x=>x.text.includes('保留当前响应和节奏'))
    view(note)
    assert.match(note.text,/其他选项采用默认节奏/)
    const key=rows[2].first
    assert.match(clicked('repair.'+key).point.label,/沿用/)
    eq(initial.picks[2],'~'+key)
    eq(initial.source[2][2],'custom')
    eq([initial.config.feel,initial.config.tempo],key.split('.'))
  }
  if(name==='fix'){
    eq(s.secondResume.saved,s.undone.saved)
    eq(s.secondDock.dockNames.map(b=>b.text),rows.map(x=>x.title))
    assert.match(s.secondDock.dockAction.text,/继续草稿/)
    eq(s.secondResume.canRedo,true)
    view(s.secondResume.copy)
    clicked('copy.create');clicked('copy.return');clicked('copy.masterRedo')
    clicked('copy.newSeed');clicked('copy.returnFinal');clicked('copy.masterUndo')
    for(const k of ['freshCopy','copyReload','copyAgain']){
      assert.ok(s[k].sample&&!s[k].sample.cut)
      if(k==='freshCopy')view(s[k].sample)
      else if(!s[k].sample.full)console.warn('Visibility note',k,'scrollY',s[k].y,'copy banner top',s[k].sample.top)
      assert.match(s[k].sample.text,/独立副本.*本标签页/)
    }
    eq(s.freshCopy.exportEnabled,false)
    eq(s.freshCopy.canRedo,false)
    eq(s.backMaster.saved,s.undone.saved)
    eq(s.backMaster.canRedo,true)
    eq(s.masterRedo.saved,s.changed.saved)
    eq(s.masterFinal.saved,s.changed.saved)
    for(const k of ['backMaster','masterRedo','masterFinal'])eq(s[k].sample,null)
    for(const k of ['backMaster','masterUndo'])eq(r[k],initial,k)
    for(const k of ['masterRedo','masterFinal'])eq(r[k],changed,k)
    assert.notEqual(r.copyBefore.config.engine,initial.config.engine)
    eq(r.copyBefore.source.slice(1),initial.source.slice(1))
    eq(r.copyAfter.config,{...r.copyBefore.config,target:7,difficulty:'hard'})
    assert.notEqual(r.copyAfter.hash,r.copyBefore.hash)
    eq(r.copyAfter,r.copyReload);eq(r.copyAfter,r.copyAgain)
    eq(s.copyReload.saved,s.copyAgain.saved)
    eq(r.copyFinal.config,{...r.copyAfter.config,seed:r.copyAfter.config.seed+1})
    assert.notEqual(r.copyAfter.hash,r.copyFinal.hash)
    eq(r.copyFinal.source,r.copyBefore.source)
  }
}
assert.equal(totals.receipts,44)
assert.equal(totals.outside,3)
assert.equal(totals.aliases,9)
if(process.argv.includes('--require-html'))assert.equal(totals.html,cases.length)
console.log('PASS',cases.length,'returns, 1 copy, old Q files unchanged',Object.keys(q).length,totals)
console.log('app',cases[0].versions['studio/forge/app.mjs'])
