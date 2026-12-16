import {destination,hash} from './browser.mjs'
import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
const tag=process.argv[2]||''
const dir=k=>destination(k+tag)
const take=async k=>JSON.parse(await readFile(new URL('report.json',dir(k))))
const evidence=dir('evidence')
const catalog=new Map(),changes={},traces={},batches={},groups={}
const candidate=hash(await readFile(new URL('compact.css',import.meta.url)))
const read=async(k,n,isCSS=false)=>{
  const r=await take(k)
  assert.equal(r.cases.length,n,k)
  assert.deepEqual(r.errors,[],k)
  assert.equal(r.candidate,isCSS?candidate:undefined,k)
  for(const [name,v] of Object.entries(r.assets)){
    changes[name]??=new Set()
    Object.keys(v).forEach(h=>changes[name].add(h))
  }
  const entries=r.cases.map(c=>({...c,source:k}))
  for(const c of entries){
    assert.ok(!c.failure,c.failure)
    for(const image of c.images||[]){
      assert.match(image.frame,/^[a-z0-9-]+\.png$/)
      const src=new URL(image.frame,dir(k))
      assert.equal(hash(await readFile(src)),image.sha256)
      catalog.set(k+'/'+image.frame,{src,sha256:image.sha256,time:image.time})
    }
  }
  batches[k]={start:r.started,end:r.ended,cases:n,version:r.version,
    cssFetches:Object.values(r.assets['/studio/forge/player.css']||{}).reduce((a,b)=>a+b,0)}
  return entries
}
const originals=await read('originals',3)
for(const f of originals)assert.equal(hash(await readFile(new URL(f.filename,dir('originals')))),f.sha256)
for(const mode of ['forge','offline','feed']){
  for(const [prefix,n,css] of [['',27,false],['upper-',2,false],['edge-',mode==='offline'?10:2,false],
    ['shield-',2,true],['fix-',mode==='offline'?10:2,true]]){
    const key=prefix+mode
    const set=await read(key,n,css)
    ;(groups[prefix||'main']??=[]).push(...set)
  }
}
groups.flow=await read('flow',12,true)
const count=(a,test)=>a.filter(test).length
const clicked=(snap,k)=>snap.history.some(i=>i.type==='click'&&i.role===k&&i.trusted)
const keyOK=c=>c.keys.length===2&&c.keys.every(b=>b.history.some(i=>i.type==='held'&&i.role===b.key))
function main(rows){
  const screen=rows.filter(c=>c.width!==1440),feed=rows.filter(c=>c.takeover)
  return {
    cases:rows.length,touch:screen.length,mouse:rows.length-screen.length,
    centerStarted:count(rows,c=>c.repeated.status==='playing'&&clicked(c.repeated,'start')),
    accidental:count(rows,c=>c.accidental),
    delayMS:[Math.min(...rows.map(c=>c.delay)),Math.max(...rows.map(c=>c.delay))],
    directAccepted:count(rows,c=>c.direct.contact?.role==='CANVAS'&&c.direct.contact.trusted&&Number.isFinite(c.direct.delta)),
    maxDelta:Math.max(...rows.map(c=>c.direct.delta)),
    confirmedTouchPairs:count(screen,keyOK),
    pausedResumed:count(rows,c=>c.paused.status==='paused'&&clicked(c.paused,'pause')&&
      c.resumed.status==='playing'&&c.resumed.score===c.paused.score),
    resetZero:count(rows,c=>clicked(c.reset,'reset')&&c.reset.status==='playing'&&c.reset.score==='0 / 5'),
    tapExit:count(screen,c=>c.exited.full==='inline'&&c.exited.history.at(-1)?.role==='full'&&c.exited.history.at(-1)?.trusted),
    feed:feed.length,transferMatch:count(feed,c=>c.takeover.tick===c.takeover.expectedTick&&
      c.ready.score===c.takeover.score+' / '+c.config.target&&c.takeover.score>0),
    closed:count(feed,c=>!c.closed.open&&c.closed.unmounted&&c.closed.history.at(-1)?.role==='close'),
    closeWhenPaused:count(feed,c=>c.closed.history.at(-1)?.state==='paused'),
    readyExitPartlyOffscreen:count(rows,c=>c.ready.buttons.full.visible<99.9),
    readyResetBlocked:count(rows,c=>!c.ready.buttons.reset.center),
    readyGuideNotFullyVisible:count(rows,c=>c.ready.buttons.instructions?.visible<99.9)
  }
}
const handoffs=groups.main.filter(c=>c.takeover).map(c=>({width:c.width,height:c.height,engine:c.engine,
  clip:c.url.split('=').pop(),...c.takeover,displayed:c.ready.score,reset:c.reset.score,closed:c.closed.unmounted,
  ...(c.width===667||c.width===1440?{events:c.closed.history.slice(-3)}:{})}))
for(const name of ['edge-','fix-']){
  traces[name]=groups[name].map(c=>({source:c.source,width:c.width,height:c.height,engine:c.engine,
    fullVisiblePct:c.ready.buttons.full.visible,resetHit:c.atReset.history.filter(e=>e.type==='pointerdown').at(-1).role,
    resetBlocker:c.resetProbe,afterReset:c.atReset.status,exitTap:c.exitPoint,afterExit:c.afterExit.full}))
}
for(const name of ['upper-','shield-']){
  traces[name]=groups[name].map(c=>({source:c.source,width:c.width,point:c.tapAt,before:c.ready.hint,after:c.repeated.hint,
    shift:c.shift,events:c.repeated.history.filter(e=>e.type==='pointerdown').slice(-2),marker:c.repeated.marker?.xy}))
}
const primary=main(groups.main),narrowCandidate=main(groups.flow)
const matrix=['source\tengine\tsize\tstartUTC\treadyResetCenter\treadyExitVisiblePct\tscoreInherited\tdoubleDelayMS\taccidental\tdirectDeltaCSS\tframeShift\tpause\tresume\treset\texit\tclosed\treadyHash\tplayHash']
for(const c of groups.main){
  matrix.push([c.source,c.engine,c.width+'x'+c.height,c.time,c.ready.buttons.reset.center,c.ready.buttons.full.visible,
      c.ready.score,c.delay,c.accidental,c.direct.delta,c.shift,c.paused.status,c.resumed.status,c.reset.score,c.exited?.full,
      c.closed?.unmounted,c.images[0].sha256,c.images[1].sha256].join('\t'))
}
const archive={}
await mkdir(evidence)
for(const path of [
  'forge/story-667x375-ready.png','feed/story-667x375-ready.png','feed/story-667x375-play.png','feed/deck-667x375-paused.png',
  'offline/settle-568x320-play.png','offline/deck-480x320-ready.png','offline/deck-320x240-paused.png',
  'upper-offline/story-320x568-ready.png','upper-offline/story-320x568-double.png','upper-feed/story-360x780-double.png',
  'shield-offline/story-320x568-double.png','fix-offline/deck-480x320-ready.png','flow/deck-320x240-paused.png']){
  const {src,sha256,time}=catalog.get(path)
  const png=path.replace('/','-')
  await copyFile(src,new URL(png,evidence))
  archive[png]={sha256,time}
}
const assets=Object.fromEntries(Object.entries(changes).filter(([name,set])=>set.size>1||/player\.css|runtime\.mjs|feed\.mjs|export\.mjs|gestures\/index\.mjs/.test(name)).map(([k,set])=>[k,[...set]]))
const record={batches,assets,originals,candidate,verifiedPNGs:catalog.size,primary,narrowCandidate,handoffs,traces,archive}
await writeFile(new URL('summary.json',evidence),JSON.stringify(record,null,2)+'\n')
await writeFile(new URL('matrix.tsv',evidence),matrix.join('\n')+'\n')
console.log(fileURLToPath(evidence),{primary,narrowCandidate,png:catalog.size})
for(const [k,v] of Object.entries(traces))console.log(k,v.length,k.endsWith('edge-')||k==='fix-'?
  count(v,c=>c.afterReset==='playing'):count(v,c=>!!c.marker))
