// Local browser integration. No scene imports, rule hooks or injected player state.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath, pathToFileURL} from 'node:url'
import {mkdir,readFile,writeFile,mkdtemp} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'

const root=fileURLToPath(new URL('./',import.meta.url))
const temp=fileURLToPath(new URL('../../../.local/15-3/',import.meta.url))
await mkdir(temp,{recursive:true})
process.env.TEMP=process.env.TMP=temp
const files=await mkdtemp(join(temp,'share-'))
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_DIR || 'playwright')
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true})
const origin='http://127.0.0.1:47361'
const url=origin+'/studio/highlights/?clip=clip-90'
const report={url,browser:browser.version(),runs:{},exports:[],errors:[],unexpectedRequests:[]}
const out=process.argv.includes('--evidence')?root:files
await mkdir(join(out,'images'),{recursive:true})
console.log('Evidence:',out)
const at=(p,sel)=>p.locator(sel)
async function open(target,{mobile=false,offline=false}={}){
  const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1366,height:900},
    hasTouch:mobile,isMobile:mobile,offline,serviceWorkers:'block',acceptDownloads:true,reducedMotion:'reduce'})
  context.on('page',p=>p.on('pageerror',e=>report.errors.push(e.message)))
  context.on('request',r=>{
    if(/^https?:/.test(r.url())&&(offline||new URL(r.url()).origin!==origin))
      report.unexpectedRequests.push(r.url().split('?')[0])
  })
  await context.route(/^https?:/,r=>!offline&&new URL(r.request().url()).origin===origin?r.continue():r.abort())
  const p=await context.newPage()
  p.setDefaultTimeout(12000)
  // Playwright's paused clock delivers RAF callbacks. Running/holding/ms are
  // browser times, not simulated score, physics writes or wall-time reaction tests.
  await p.clock.install({time:new Date('2026-12-15T00:00:00Z')})
  await p.clock.pauseAt(new Date('2026-12-15T00:01:00Z'))
  await p.goto(target,{waitUntil:'domcontentloaded'})
  if(offline){
    await at(p,'#game [data-start]').waitFor()
    assert.equal(await p.evaluate(()=>navigator.onLine),false)
    assert.equal(new URL(p.url()).protocol,'file:')
  }
  return p
}
async function shot(p,id){
  await p.screenshot({path:join(out,'images',id+'.jpg'),type:'jpeg',quality:87})
}
const hud=p=>p.evaluate(()=>{
  const el=document.querySelector('.zcplay'),s=el.querySelector('[data-score]'),h=el.querySelector('[data-hint]')
  return {mode:el.dataset.state,score:s.innerText,advice:h.dataset.advice||null,
    hint:h.offsetWidth?h.innerText:el.querySelector('.zccurtain strong').innerText}
})
async function monitor(p,name){
  // Read only the rendered text. Track short transitions even between input samples.
  const run=report.runs[name]={inputs:[],samples:[]}
  const rows=await p.evaluateHandle(()=>{
    const el=document.querySelector('.zcplay'),h=el.querySelector('[data-hint]'),score=el.querySelector('[data-score]')
    const history=[],start=performance.now()
    const sample=()=>{
      if(el.dataset.state!=='playing'||!h.offsetWidth)return
      const box=h.getBoundingClientRect()
      const center=document.elementFromPoint(box.left+box.width/2,box.top+box.height/2)
      const row={ms:Math.round(performance.now()-start),score:score.innerText,
        phase:h.dataset.advice||null,text:h.innerText,
        inView:box.left>=0&&box.top>=0&&box.right<=innerWidth&&box.bottom<=innerHeight&&
          h.scrollWidth<=h.clientWidth+1&&h.scrollHeight<=h.clientHeight+1&&el.contains(center)}
      if(row.text!==history.at(-1)?.text||row.score!==history.at(-1)?.score)history.push(row)
    }
    const observer=new MutationObserver(sample)
    for(const node of [h,score])observer.observe(node,{childList:true,subtree:true,characterData:true})
    sample()
    return {history,observer}
  })
  let ms=0,held=[]
  async function set(next){
    if(held.join()===next.join())return
    for(const k of held)if(!next.includes(k))await p.keyboard.up(k)
    for(const k of next)if(!held.includes(k))await p.keyboard.down(k)
    held=next
    run.inputs.push({ms,keys:next})
  }
  async function advance(t){
    assert.ok(t>=ms)
    if(t>ms)await p.clock.runFor(t-ms)
    ms=t
  }
  async function mark(id){
    const s={ms,...await hud(p),...(id?{image:id+'.jpg'}:{})}
    run.samples.push(s)
    if(id)await shot(p,id)
    return s
  }
  async function end(){
    await set([])
    run.changes=await rows.evaluate(({observer,history})=>{observer.disconnect();return history})
    await rows.dispose()
    run.end=await hud(p)
    console.log(name,ms,run.end.mode,run.end.score,'offscreen:',run.changes.filter(r=>!r.inView).length)
    return run
  }
  return {run,set,advance,mark,end}
}

const keyMap={'↑':'ArrowUp','↓':'ArrowDown','←':'ArrowLeft','→':'ArrowRight'}
const forward=[
  [0,['ArrowUp','ArrowLeft']],[1520,['ArrowUp']],[2400,['ArrowUp','ArrowRight']],
  [5440,['ArrowUp']],[5920,[]]
]
async function fromClip(p){
  await at(p,'#clutch').click()
  await at(p,'#stage [data-start]').waitFor()
  const checkpoint=async()=>{
    await at(p,'#stage .zcplay[data-state=ready][data-join]').waitFor()
    assert.equal(await at(p,'#stage').getAttribute('data-tick'),'360')
    assert.match(await at(p,'#goal').innerText(),/0 \/ 5.*下.*松手/)
  }
  await checkpoint()
  await shot(p,'01-join')
  const miss=await monitor(p,'overshoot')
  await miss.set(['ArrowDown','Space'])
  await miss.advance(480)
  assert.equal((await miss.mark()).advice,'stop')
  await miss.advance(880)
  await miss.set([])
  await miss.advance(1520)
  const bad=await miss.mark('02-miss')
  assert.equal(bad.score,'0 / 5')
  assert.match(bad.hint,/↑/)
  // Losing control: keep leaving the trail instead of correcting towards the lamp.
  await miss.set(['ArrowUp','ArrowRight'])
  for(let t=2000;t<=28000;t+=480){
    await miss.advance(t)
    if(t===11120)await miss.mark('02b-low')
    if((await hud(p)).mode==='lost')break
  }
  const empty=await miss.mark('03-lost')
  assert.equal(empty.mode,'lost')
  assert.equal(empty.score,'0 / 5')
  assert.match(empty.hint,/燃尽|耗尽/)
  await miss.end()
  await at(p,'#retry-cut').click()
  await checkpoint()
  const walk=await monitor(p,'takeover')
  await walk.set(['ArrowDown'])
  await walk.advance(640)
  assert.equal((await walk.mark('04-walk')).advice,'return')
  await walk.advance(880)
  assert.equal((await walk.mark('05-stop')).advice,'stop')
  await walk.set([])
  await walk.advance(1088)
  assert.equal((await walk.mark('06-wait')).advice,'lighting')
  await walk.advance(1520)
  assert.equal((await walk.mark('07-score')).score,'1 / 5')
  // After the recovery follow ONLY the displayed arrows, sampled every 160 ms.
  for(let t=1680;t<=55000;t+=160){
    const s=await hud(p)
    if(s.mode!=='playing')break
    const arrows=s.hint.match(/按([↑←→↓＋]+)/)?.[1]||''
    await walk.set([...arrows].map(k=>keyMap[k]).filter(Boolean))
    await walk.advance(t)
  }
  await walk.mark('08-finish')
  const finish=await walk.end()
  assert.equal(finish.end.mode,'won')
  assert.equal(finish.end.score,'5 / 5')
}


async function firstLamp(p,name,save=false){
  await at(p,'.zcplay [data-start]').click()
  const m=await monitor(p,name)
  for(const [t,keys] of forward){
    if(t===5920){
      await m.advance(5664)
      assert.equal((await m.mark(save?name+'-approach':null)).advice,'approach')
    }
    await m.advance(t)
    await m.set(keys)
  }
  await m.mark(save?name+'-release':null)
  await m.advance(6128)
  await m.mark(save?name+'-wait':null)
  await m.advance(6720)
  assert.equal((await m.mark(save?name+'-lit':null)).score,'1 / 5')
  const r=await m.end()
  assert.deepEqual(r.inputs,forward.map(([ms,keys])=>({ms,keys})))
  const stop=r.changes.find(e=>e.phase==='stop'),wait=r.changes.find(e=>e.phase==='lighting')
  const scored=r.changes.find(e=>e.score==='1 / 5')
  assert.ok(stop?.ms<wait?.ms&&wait?.ms<scored?.ms,name+' missing stop → lighting → score')
  r.firstLampMs={stop:stop.ms,lighting:wait.ms,score:scored.ms}
  console.log(name,r.firstLampMs)
  return r
}
async function download(p,sel){
  const [file]=await Promise.all([p.waitForEvent('download'),at(p,sel).click()])
  const path=join(files,'edition-'+report.exports.length+'.html')
  await file.saveAs(path)
  const bytes=await readFile(path)
  const config=JSON.parse(bytes.toString().match(/<script type="application\/json" id="zc-config">([^<]+)<\/script>/)[1])
  report.exports.push({name:file.suggestedFilename(),bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),config})
  return pathToFileURL(path).href
}
async function studio(p){
  await at(p,'#after').click()
  await at(p,'#player [data-start]').waitFor()
  assert.match(await at(p,'#change').innerText(),/原版/)
  assert.equal((await hud(p)).score,'0 / 5')
  await shot(p,'09-fresh')
  const a=await firstLamp(p,'flow',true)
  await at(p,'[data-quick=feel]').click()
  await at(p,'#player [data-start]').waitFor()
  assert.match(await at(p,'#change').innerText(),/已改 手感/)
  assert.equal((await hud(p)).score,'0 / 5')
  await at(p,'#keep').click()
  await at(p,'#keep:disabled').waitFor()
  await shot(p,'10-remix')
  const b=await firstLamp(p,'weight',true)
  assert.ok(b.firstLampMs.lighting>a.firstLampMs.lighting)
  // Verify the guest file really carries only the intended one-field delta.
  const file=await download(p,'#portable')
  assert.deepEqual(report.exports[0].config,{engine:'traverse',pattern:'sweep',world:'alpine',feel:'weight',seed:171,target:5,difficulty:'normal'})
  return file
}
async function recipient(file){
  const p=await open(file,{offline:true})
  const feel=at(p,'[data-change=feel]')
  assert.equal(await feel.inputValue(),'weight')
  assert.equal((await hud(p)).score,'0 / 5')
  await shot(p,'11-offline')
  await firstLamp(p,'offline-weight')
  await feel.selectOption('flow')
  assert.equal((await hud(p)).mode,'ready')
  assert.equal((await hud(p)).score,'0 / 5')
  assert.match(await at(p,'#state').innerText(),/平顺/)
  await firstLamp(p,'offline-flow')
  await shot(p,'12-guest-changed')
  const next=await download(p,'#download')
  assert.deepEqual(report.exports[1].config,{...report.exports[0].config,feel:'flow'})
  assert.notEqual(report.exports[0].sha256,report.exports[1].sha256)
  await p.context().close()
  return next
}
async function touch(file){
  const p=await open(file,{mobile:true,offline:true})
  assert.equal(await at(p,'[data-change=feel]').inputValue(),'flow')
  assert.equal((await hud(p)).score,'0 / 5')
  await at(p,'[data-start]').tap()
  await at(p,'[data-steer]').waitFor()
  const box=await at(p,'canvas').boundingBox(),client=await p.context().newCDPSession(p)
  // Single physical pointer enters on the canvas and holds the same 8-way stick.
  const x=Math.round(box.x+box.width/2),y=Math.round(box.y+box.height/2)
  const send=(type,dx=0,dy=0)=>client.send('Input.dispatchTouchEvent',
    {type,touchPoints:type==='touchEnd'?[]:[{id:1,x:x+dx,y:y+dy}]})
  const m=await monitor(p,'guest-touch')
  await send('touchStart')
  for(const [ms,keys] of forward){
    if(ms===5920){
      await m.advance(5664)
      await m.mark('13-touch-forward')
    }
    await m.advance(ms)
    const dx=keys.includes('ArrowLeft')?-45:keys.includes('ArrowRight')?45:0
    const type=keys.length?'touchMove':'touchEnd'
    m.run.inputs.push({ms,type,dx,dy:keys.length?-45:0})
    await send(type,dx,-45)
    if(keys.length)assert.ok(await at(p,'.zc-steer').isVisible())
  }
  assert.ok(await at(p,'.zc-steer').isHidden())
  await m.mark('14-touch-stop')
  await m.advance(6144)
  assert.equal((await m.mark('15-touch-wait')).advice,'lighting')
  await m.advance(6720)
  assert.equal((await m.mark('16-touch-score')).score,'1 / 5')
  await m.end()
  await at(p,'[data-reset]').tap()
  await p.clock.runFor(320)
  const reset=report.reset=await hud(p)
  assert.equal(reset.score,'0 / 5')
  assert.equal(reset.mode,'playing')
  await p.context().close()
}

try{
  const p=await open(url)
  await fromClip(p)
  const first=await studio(p)
  await p.context().close()
  const second=await recipient(first)
  await touch(second)
  assert.deepEqual(report.unexpectedRequests,[])
  assert.deepEqual(report.errors,[])
  for(const [name,run] of Object.entries(report.runs)){
    assert.ok(run.changes.length&&run.changes.every(c=>c.inView),name+' has a clipped/offscreen cue')
  }
  for(const feel of ['flow','weight']){
    const web=report.runs[feel], local=report.runs['offline-'+feel]
    assert.deepEqual(local.inputs,web.inputs)
    for(const [phase,t] of Object.entries(web.firstLampMs))
      assert.ok(Math.abs(local.firstLampMs[phase]-t)<=48,feel+' offline timing drift at '+phase)
  }
  report.completed=true
} catch(error){
  report.completed=false
  report.failure=error.message
  throw error
} finally {
  await writeFile(join(out,'report.json'),JSON.stringify(report,null,2)+'\n')
  await browser.close()
}
