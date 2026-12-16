import {readFile,writeFile,copyFile,mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {destination,hash} from './browser.mjs'
const tag=process.argv[2]||'',dir=k=>destination(k+tag)
const evidence=dir('evidence'),seen=new Map(),records={},meta={}
const count=(rows,test)=>rows.filter(test).length
const sets={exports:4,build:28,local:28,oldtap:2,oldbar:6,candidate:16,fixedlive:16,
  'exit-live':4,'exit-pack':4,'fix-exit-live':4,'fix-exit-pack':4,
  'growth-online':4,'growth-offline':4,'portrait-v2':8,'land-v2':12,testportrait:8,testland:12,
  guard:5,fresh:4,shipped:8,'latest-guard':5,feel:8}
const css={}
for(const style of ['goals.css','compare.css'])css[style]=hash(await readFile(new URL(style,import.meta.url)))
for(const [name,expected] of Object.entries(sets)){
  const folder=dir(name)
  const d=JSON.parse(await readFile(new URL('report.json',folder)))
  assert.equal(d.cases.length,expected,name)
  const scripts=Object.fromEntries(Object.entries(d.assets).filter(([k])=>/\/(runtime|compare|export)\.mjs$|\/(player|forge)\.css$/.test(k))
    .map(([k,list])=>[k.split('/').at(-1),list]))
  meta[name]={from:d.started,to:d.ended,browser:d.version,errors:d.errors,console:d.console,cases:expected,scripts,
    candidate:d.candidate||d.patch}
  if(d.candidate)assert.equal(d.candidate,css['goals.css'])
  if(d.patch)assert.equal(d.patch,css['compare.css'])
  records[name]=d.cases
  for(const c of d.cases){
    assert.ok(!c.failure,name+' '+c.failure)
    if(c.filename)assert.equal(hash(await readFile(new URL(c.filename,folder))),c.sha256)
    for(const item of c.images||[]){
      const frame=item.frame||item.name
      assert.match(frame,/^[a-z0-9-]+\.png$/)
      const path=new URL(frame,folder)
      assert.equal(hash(await readFile(path)),item.sha256,frame)
      seen.set(name+'/'+frame,{path,sha256:item.sha256,time:item.time})
    }
  }
}
const list=(...keys)=>keys.flatMap(k=>records[k].map(c=>({...c,batch:k})))
const current=list('build','local'),candidate=list('candidate','fixedlive')
const clip=s=>!s.progress||s.progress.visible<99.9||s.progress.clip||s.progress.overlaps.length
const stages=['ready','repeated','play','paused','reset']
const active=c=>c.ready.progress?.text===c.expected&&c.reset.progress?.text===c.expected
function checks(rows){
  return {cases:rows.length,activated:count(rows,c=>c.repeated.status==='playing'&&c.ready.buttons.start.center&&!c.accidental),
    goalRowVisible:count(rows,c=>stages.every(k=>!clip(c[k]))),sameGoalAndReset:count(rows,active),
    direct:count(rows,c=>Number.isFinite(c.direct.delta)&&c.direct.contact.role==='CANVAS'),
    pausedResume:count(rows,c=>c.paused.status==='paused'&&c.paused.score===c.resumed.score&&c.resumed.status==='playing'),
    readyExitBlocked:count(rows,c=>!c.ready.buttons.full.center),
    playCanvasClipped:count(rows,c=>c.play.frame.visible<99.9),
    exits:count(rows,c=>c.exited?.full==='inline'),touch:count(rows,c=>c.width!==1440)}
}
function compare(rows){
  const pair=(a,b)=>a.sides.every((s,i)=>s.frame!==b.sides[i].frame)
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
  return {cases:rows.length,fullPairAtOpen:count(rows,c=>c.head.sides.every(s=>s.canvas.visible>=99.9)),
    bothMoving:count(rows,c=>pair(c.head,c.moving)&&pair(c.world,c.worldNext)),
    pauseResume:count(rows,c=>c.hold.toggle==='继续'&&c.hold.time===c.frozen.time&&c.hold.sides.every((s,i)=>s.frame===c.frozen.sides[i].frame)&&c.running.time>c.frozen.time),
    noCollisions:count(rows,c=>[c.head,c.hold,c.chosen,c.world].every(s=>!s.xOverflow&&!s.collisions.length)),
    reached:count(rows,c=>c.clicks.every(i=>i.reachable)),
    chosen:count(rows,c=>c.pickFeel==='tap-keyboard'&&c.pickWorld==='tap-keyboard'&&c.chosen.selected>0&&c.world.selected>0),
    keptOriginal:count(rows,c=>c.closed.game==='paused'&&same(c.original.roles,c.closed.roles)),
    adopted:count(rows,c=>c.adopted.roles.every((name,i)=>i===(c.slot||1)?name===c.world.sides[1].name&&name!==c.original.roles[i]:name===c.original.roles[i])),
    undo:count(rows,c=>same(c.original.roles,c.undone.roles)&&c.original.goal===c.adopted.goal&&c.original.goal===c.undone.goal),
    scrollCSS:[Math.min(...rows.map(c=>c.head.travel)),Math.max(...rows.map(c=>c.head.travel))]}
}
const overview={primary:checks(current),withGoalsCSS:checks(candidate),latestExport:checks(records.shipped),
  comparison:compare(list('portrait-v2','land-v2')),withCompareCSS:compare(list('testportrait','testland')),feel:compare(records.feel)}
const exit=list('exit-live','exit-pack','fix-exit-live','fix-exit-pack').map(c=>({
  batch:c.batch,width:c.width,engine:c.engine,xy:c.exitPoint,hit:c.afterExit.history.filter(i=>i.type==='pointerdown').at(-1).role,after:c.afterExit.full}))
const regression=list('oldtap','oldbar').map(c=>({batch:c.batch,width:c.width,engine:c.engine,
  second:c.repeated?.history.filter(i=>i.type==='pointerdown').at(-1)?.role,accidental:c.accidental,
  readyReset:c.atReset?.status,exit:c.afterExit?.full}))
const growth=list('growth-online','growth-offline').map(c=>({batch:c.batch,engine:c.engine,delay:c.delay,first:c.first,
  initial:c.before,changed:c.after.text,paused:c.stopped.progress.text}))
const samples={}
await mkdir(evidence)
for(const file of [
  'build/story-320x568-ready.png','local/deck-844x390-ready.png','candidate/deck-844x390-ready.png',
  'growth-offline/story.png','growth-offline/deck.png','growth-offline/workshop.png','growth-offline/idle.png',
  'portrait-v2/story-320-open.png','testportrait/story-320-open.png','land-v2/story-480-open.png',
  'testland/story-480-open.png','land-v2/story-667-pause.png']){
  const {path,sha256,time}=seen.get(file),key=file.replace('/','-')
  await copyFile(path,new URL(key,evidence))
  samples[key]={sha256,time}
}
const matrix=['batch\tengine\twidth\theight\treadyStart\treadyExit\tcanvasTop\tgoalAtAllStages\tpause\tresume\texit\tsha256']
for(const c of [...current,...candidate,...list('shipped')]){
 matrix.push([c.batch,c.engine,c.width,c.height,c.ready.buttons.start.center,c.ready.buttons.full.center,c.ready.frame.y,stages.every(k=>!clip(c[k])),c.paused.status,
  c.resumed.status,c.exited?.full,c.images[0].sha256].join('\t'))
}
const pairs=list('portrait-v2','land-v2','testportrait','testland','feel').map(c=>({batch:c.batch,width:c.width,
  engine:c.engine,visiblePct:c.head.sides.map(s=>s.canvas.visible),scroll:c.head.travel,
  firstTime:c.head.time,next:c.moving.time,stop:c.hold.time,resume:c.running.time,slot:c.slot||1,
  A:c.original.roles,B:c.adopted.roles,undo:c.undone.roles}))
const report={overview,css,meta,growth,exit,regression,pairs,guard:records.guard,latestGuard:records['latest-guard'],
  exports:records.exports,fresh:records.fresh,samples,verifiedPNGs:seen.size}
await writeFile(new URL('summary.json',evidence),JSON.stringify(report,null,2)+'\n')
await writeFile(new URL('matrix.tsv',evidence),matrix.join('\n')+'\n')
console.log(fileURLToPath(evidence),overview,seen.size)
