// Verify each stored screenshot before reporting browser findings. Never touch other batches.
import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const root=new URL('../../../.local/visual-release/',import.meta.url)
const tag=process.argv[2]||''
assert.match(tag,/^[a-z0-9_-]*$/i)
const folder=k=>new URL(k+tag+'/',root)
const hash=b=>createHash('sha256').update(b).digest('hex')
const N=(rows,fn)=>rows.filter(fn).length
const el=(s,key)=>s.items.find(i=>i.key===key)
const records={},versions=new Map(),inventory=new Map()
const meta={}
for(const [k,count] of Object.entries({live:105,extra:35,small:21,terminal:3,scroll:15,repeat:15,offset:9})){
  const r=JSON.parse(await readFile(new URL('review.json',folder(k))))
  assert.equal(r.cases.length,count,k)
  assert.deepEqual(r.errors,[],k)
  assert.equal(Boolean(r.offsetCandidate),k==='offset')
  assert.equal(new Set(r.cases.map(c=>c.width+'-'+c.engine)).size,count)
  records[k]=r.cases
  let png=0
  for(const c of r.cases){
    assert.ok(!c.failure,k+' '+c.engine+' '+c.width+' '+c.failure)
    for(const item of Object.values(c).filter(v=>v?.frame)){
      assert.match(item.frame,/^[a-z0-9-]+\.png$/)
      const src=new URL(item.frame,folder(k)),bytes=await readFile(src)
      assert.equal(hash(bytes),item.hash,item.frame)
      inventory.set(k+'/'+item.frame,{src,sha256:item.hash,time:item.time})
      png++
    }
  }
  meta[k]={start:r.start,end:r.end,head:r.head,browser:r.browser,cases:count,png,offset:r.offsetCandidate}
  for(const [file,{hash}] of Object.entries(r.assets)){
    if(!versions.has(file))versions.set(file,new Set())
    versions.get(file).add(hash)
  }
}
const all=[...records.live,...records.extra,...records.small]
const direct=all.filter(c=>c.direct),press=c=>c.inputs.some(i=>i.role==='key'||i.role==='canvas')
const land=c=>c.width!==1440&&c.width>c.height
const matrix={
  cases:all.length,
  firstCenterStarts:N(all,c=>c.firstTap==='playing'),
  nineStartHits:N(all,c=>el(c.ready,'start').good===9&&!c.ready.startBlockers.length),
  guidesFullyVisible:N(all,c=>el(c.ready,'instructions')?.onScreen>=99.9),
  hiddenStartOnArrival:N(all,c=>el(c.firstView,'start').onScreen===0),
  singleStartGameInputs:N(all,c=>press(c.initial)||c.initial.marker||c.initial.held),
  oldStartCenterNowAction:N(all,c=>c.initial.oldCenter==='action'),
  inlineOldCenterNowAction:N(all,c=>!land(c)&&c.initial.oldCenter==='action'),
  HUDOrControlsCoverCanvas:N(all,c=>[...c.run.items,...c.ready.items].some(i=>i.canvasPct>.1)),
  tinyTextUnder10px:N(all,c=>[...c.run.text,...c.ready.text].some(i=>i.px<10)),
  shiftsOver1px:N(all,c=>['x','y','w','h'].some(k=>Math.abs(c.ready.canvas[k]-c.initial.canvas[k])>1)),
  needScrollForPad:N(all,c=>c.scrollForInput),
  needScrollForWholePlayerAfterStart:N(all,c=>c.runBeforeScroll),
  touchKeys:N(all,c=>c.run.inputs.some(i=>i.role==='key'&&i.source==='touch')),
  keyboard:N(all,c=>c.run.inputs.some(i=>i.source==='keyboard')),
  direct:direct.length,acknowledged:N(direct,c=>c.direct.actual.role==='canvas'&&Number.isFinite(c.direct.delta)),
  directMaxDistanceCSS:Math.max(...direct.map(c=>c.direct.delta)),
  pauseScoreAndResume:N(all,c=>c.paused.status==='paused'&&el(c.paused,'score')?.onScreen>=99.9&&
    c.resume?.status==='playing'&&c.resume.score===el(c.paused,'score').str),
  clippedOrCoveredKeyCentersAfterScroll:N(all,c=>c.run.items.some(i=>!['score','hint','instructions'].includes(i.key)&&!i.hits))
}
const byScreen={}
for(const width of new Set(all.map(c=>c.width))){
  const rows=all.filter(c=>c.width===width)
  byScreen[width]={height:rows[0].height,cases:rows.length,canvas:rows[0].ready.canvas.w,
    fullyVisibleOnArrival:N(rows,c=>el(c.firstView,'start').onScreen===100),
    guideAndStart:N(rows,c=>c.firstTap==='playing'&&el(c.ready,'instructions')?.onScreen>=99.9),
    croppedOnStart:N(rows,c=>el(c.initial,'pause').onScreen<99.9),sameXYAction:N(rows,c=>c.initial.oldCenter==='action')}
}
const details=c=>({width:c.width,engine:c.engine,events:c.repeat.inputs.filter(i=>i.role!=='full'),
  hint:c.repeat.hint,intendedHint:c.intended?.hint})
const dbl=records.repeat.filter(land)
const comparisons={
  repeatedTouchActions:N(dbl,c=>press(c.repeat)),landscape:dbl.length,
  repeatedInlineActions:N(records.repeat,c=>!land(c)&&press(c.repeat)),
  repeatedWithOffset:N(records.offset,c=>press(c.repeat)),
  intendedAfterOffset:N(records.offset,c=>press(c.intended)&&c.intended.hint!==c.repeat.hint)
}
const scroll=records.scroll.map(c=>({width:c.width,engine:c.engine,
  initialCanvasTop:c.opening.canvas.y,scrollToStart:c.front.scroll,
  padVisibleAtLaunch:el(c.running,'action')?.onScreen,
  pauseCenterAtLaunch:el(c.running,'pause')?.hits,scrollAfter:c.reachable.scroll,
  accidentalMarker:c.swipes.some(v=>v.marker),expanded:c.expanded.fullscreen,returned:c.returned.status}))
const terminal=records.terminal.map(c=>({width:c.width,paused:el(c.paused,'score').str,
  loss:c.lostMoves.length,win:c.wonMoves.length,lost:el(c.lost,'score').str,won:el(c.won,'score').str,
  restartLoss:c.afterlost.score,restartWin:c.afterwon.score}))
const assets=Object.fromEntries([...versions].filter(([f,set])=>/player\.css|runtime\.mjs|forge\.css|gestures\/index|\/all\.mjs/.test(f)||set.size>1)
  .map(([f,set])=>[f,[...set]]))
const changed=[...versions].filter(([,v])=>v.size>1).map(([f])=>f)
const inputs=Object.fromEntries(records.extra.slice(0,7).map(c=>[c.engine,c.url]))
const evidence=folder('evidence')
await mkdir(evidence)
const proof={}
for(const path of ['repeat/story-667-ready.png','repeat/story-667-repeat.png','repeat/deck-667-repeat.png',
  'offset/story-667-ready.png','offset/story-667-repeat.png','offset/story-667-intended.png',
  'scroll/story-667-running.png','scroll/story-667-reachable.png','scroll/story-1440-running.png',
  'terminal/logic-360-lost.png','terminal/logic-667-paused.png','terminal/logic-667-won.png',
  'small/settle-568-ready.png','live/deck-360-ready.png','live/story-1440-ready.png']){
  const {src,sha256,time}=inventory.get(path)
  const name=path.replace('/','-')
  await copyFile(src,new URL(name,evidence))
  proof[name]={sha256,time}
}
await writeFile(new URL('summary.json',evidence),JSON.stringify({meta,assets,changed,inputs,matrix,byScreen,comparisons,
  repeated:records.repeat.map(details),offset:records.offset.map(details),scroll,terminal,proof},null,2)+'\n')
console.log(fileURLToPath(evidence),{matrix,comparisons,changed,png:inventory.size})

