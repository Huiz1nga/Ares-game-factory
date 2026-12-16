import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {hash,destination,tested} from './browser.mjs'
const suffix=process.argv[2]||''
const out=destination('evidence'+suffix)
const sets={originals:4,online:24,pack:24,leaveweb:6,leavepack:6,portrait:8,landscape:12,small:6,wide:9,desktop:3,swipe:6,labeltouch:2}
const select=new Set([
  'online-story-667x375-ready','pack-deck-844x390-ready','pack-workshop-320x568-play',
  'portrait-story-320-open','landscape-story-480-open','landscape-story-480-pause',
  'small-guide-320-home','small-guide-390-arrival','wide-guide-480-arrival','wide-guide-667-arrival',
  'swipe-guide-667-after','small-idea-320-apply','small-library-320-detail','small-library-320-build',
  'labeltouch-library-480-after','labeltouch-library-480-label','swipe-pack-667-after'
].map(s=>s+'.png'))
const raw={},meta={},samples={},copies=[],files={},versions={}
const counts={exports:0,fullRounds:0,readyExit:0,compare:0,firstVisits:0,roles:0,buttonHits:0,swipeChecks:0,verifiedImages:0}
for(const [id,n] of Object.entries(sets)){
  const label=id+suffix,folder=destination(label)
  const bytes=await readFile(new URL('report.json',folder))
  const d=JSON.parse(bytes)
  assert.equal(d.label,label)
  assert.equal(d.cases.length,n,id)
  assert.equal(new Set(d.cases.map(c=>[c.engine||c.route,c.width,c.height].join('|'))).size,n,id)
  assert.deepEqual(d.console,[],label)
  assert.deepEqual(d.errors,[],label)
  meta[id]={label,started:d.started,ended:d.ended,version:d.version,sha256:hash(bytes),cases:n}
  raw[id]=d.cases
  for(const [path,val] of Object.entries(d.assets)){
    if(!/\/(forge.css|player.css|runtime.mjs|app.mjs|studio.mjs|atlas.mjs)$/.test(path))continue
    const keys=Object.keys(val)
    assert.equal(keys.length,1,path)
    versions[path]??=keys[0]
    assert.equal(keys[0],versions[path],path)
  }
  for(const c of d.cases){
    assert.ok(!c.failure,c.failure)
    if(id==='originals'){
      assert.ok(tested.includes(c.engine))
      assert.equal(c.filename,c.engine+'.html')
      const html=await readFile(new URL(c.filename,folder))
      assert.equal(hash(html),c.sha256)
      assert.equal(c.css,versions['/studio/forge/player.css'])
      files[c.engine]=c
      counts.exports++
    }
    for(const img of c.images||[]){
      const path=img.frame||img.name
      assert.match(path,/^[a-z0-9-]+\.png$/i)
      const key=id+'-'+path
      const png=await readFile(new URL(path,folder))
      assert.equal(hash(png),img.sha256,key)
      counts.verifiedImages++
      if(select.has(key)){
        samples[key]={label,path,sha256:img.sha256,time:img.time}
        copies.push([key,png])
      }
    }
  }
}
assert.equal(copies.length,select.size)
const goals=[],pairs=[],entry=[],touch=[]
for(const id of ['online','pack','leaveweb','leavepack'])for(const c of raw[id]){
  const {engine,width,height,ready}=c,kind={id,engine,width,height}
  assert.equal(c.expected,files[engine].target)
  if(id.endsWith('pack'))assert.equal(c.sha256,files[engine].sha256)
  assert.equal(ready.progress.text,c.expected)
  assert.ok(ready.buttons.start.center&&ready.buttons.full.center&&ready.full==='native'&&ready.status==='ready')
  if(id.startsWith('leave')){
    assert.deepEqual(c.exitPoint,ready.buttons.full.xy)
    assert.equal(c.afterExit.full,'inline')
    assert.equal(c.afterExit.status,'ready')
    goals.push({...kind,tapExit:c.exitPoint,result:c.afterExit.full})
    counts.readyExit++
    continue
  }
  const stages=['ready','repeated','play','beforePause','paused','resumed','reset']
  for(const s of stages.map(k=>c[k])){
    assert.ok(s.frame.visible===100&&!s.frame.clip&&s.progress.visible===100&&!s.progress.clip&&!s.progress.overlaps.length,JSON.stringify(kind))
    assert.ok(s.buttons.full.center&&s.buttons.reset.center)
  }
  assert.ok(c.repeated.status==='playing'&&!c.accidental&&c.delay<235)
  assert.ok(c.direct.contact.role==='CANVAS'&&c.direct.contact.trusted&&c.direct.delta!==null&&c.direct.delta<1)
  assert.ok(c.keys.length===2&&c.keys.every(x=>x.history.some(m=>m.type==='held'&&m.role===x.key)))
  assert.ok(c.paused.status==='paused'&&c.resumed.status==='playing'&&c.reset.score==='0 / 5')
  assert.equal(c.reset.progress.text,c.expected)
  assert.equal(c.exited.full,'inline')
  counts.fullRounds++
  goals.push({...kind,inlineStartCenter:c.opening.buttons.start.center,frame:ready.frame,exit:ready.buttons.full.xy,
    goal:ready.progress.text,delay:c.delay,markerError:c.direct.delta,reset:c.reset.score,exitState:c.exited.full})
}
for(const id of ['portrait','landscape'])for(const c of raw[id]){
  const {width,height,engine,head,moving,hold,frozen,running,world,worldNext}=c
  for(const s of [head,hold,c.chosen,world]){
    assert.ok(!s.xOverflow&&!s.collisions.length&&s.sides.length===2)
    assert.ok(s.sides.every(t=>!t.canvas.clipped))
  }
  for(const s of [head,c.chosen,world])assert.ok(s.sides.every(t=>t.canvas.visible===100))
  assert.ok(moving.time>head.time&&hold.time===frozen.time&&running.time>frozen.time)
  for(const i of [0,1]){
    assert.notEqual(head.sides[i].frame,moving.sides[i].frame)
    assert.equal(hold.sides[i].frame,frozen.sides[i].frame)
    assert.notEqual(world.sides[i].frame,worldNext.sides[i].frame)
  }
  assert.ok(c.clicks.every(b=>b.reachable)&&c.closed.game==='paused')
  assert.ok(c.chosen.selected>0&&world.selected>0&&c.pickFeel==='tap-keyboard'&&c.pickWorld==='tap-keyboard')
  assert.equal(c.adopted.roles[1],world.sides[1].name)
  assert.notEqual(c.original.roles[1],c.adopted.roles[1])
  assert.equal(c.original.goal,c.adopted.goal)
  assert.equal(c.original.goal,c.undone.goal)
  assert.deepEqual(c.original.roles,c.undone.roles)
  counts.compare++
  pairs.push({id,engine,width,height,visible:head.sides.map(s=>s.canvas.visible),whenScrolled:hold.sides.map(s=>s.canvas.visible),
    adoptInFirstView:head.boxes.adopt.visible,selected:c.adopted.roles[1],undo:c.undone.roles[1],frames:[head,moving,hold,frozen].map(s=>s.sides.map(x=>x.frame))})
}
for(const id of ['small','wide','desktop'])for(const c of raw[id]){
  const {width,height,route,links,taps,roles,info}=c
  assert.ok(c.clean&&c.started&&c.paused&&c.stage==='done'&&roles.length===3)
  assert.ok(taps.every(t=>t.tapped&&t.natural.center&&t.after.center))
  counts.firstVisits++
  counts.buttonHits+=taps.length
  if(route==='library'){
    const picks=taps.filter(t=>/^use/.test(t.key))
    assert.ok(info.length===3&&info.every(i=>i.close.center&&i.picks.length===3))
    assert.ok(picks.length===3&&picks.every(t=>t.after.hit===15))
    counts.roles+=picks.length
  }
  entry.push({id,width,height,route,roles,visiblePct:links[route].pct,idea:c.idea,suggestion:c.suggestion,
    filterBar:c.groups?.[0].bar,firstFilter:c.groups?.[0].active,scrollTo:taps.filter(t=>!t.before.center).map(t=>t.key),
    points:taps.map(t=>[t.key,...t.after.point]),details:info?.map(i=>[i.heading,i.close.point])})
}
for(const id of ['swipe','labeltouch'])for(const c of raw[id]){
  assert.ok(c.ok&&c.after.hit)
  if(id==='labeltouch')assert.ok(c.labelAfter.hit)
  counts.swipeChecks++
  const {images,...record}=c
  touch.push({id,...record})
}
const summary={synthetic:true,counts,versions,meta,files,goals,pairs,entry,touch,samples}
await mkdir(out)
for(const [key,png] of copies)await writeFile(new URL(key,out),png,{flag:'wx'})
await writeFile(new URL('summary.json',out),JSON.stringify(summary,null,2)+'\n',{flag:'wx'})
console.log(counts,'samples',copies.length,out.href)
