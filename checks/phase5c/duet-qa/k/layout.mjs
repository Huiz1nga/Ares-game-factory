// Real workbench imports in a fresh isolated browser. No scene state or app timers are changed.
import {launch} from './browser.mjs'
import {prepare,draw,defaults,provenance} from './samples.mjs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {plan,compact} from '../../../../studio/forge/all.mjs'
import {alternatives,paired} from '../../../../studio/forge/compare.mjs'
import {engines} from '../../../../studio/forge/lens/tests/player.mjs'

const {seed,cases}=draw()
const {save,folder}=await prepare('layout')
const report={seed,sources:await provenance(),trials:[]}
const trials=[
  [320,568,'pulse','pulse','weight'],
  [390,844,'jump','sweep','flow'],
  [844,390,'quest','switch','flow'],
  [360,740,'duel','pulse','snap'],
  [1366,768,'logic','pulse','flow'],
  [390,844,'pulse','pulse','flow']
]
function position(){
  const dialog=document.querySelector('#compare-dialog'),body=dialog.querySelector('.cmp-body')
  const r=dialog.getBoundingClientRect()
  const boxes={}
  for(const sel of ['[data-compare-slot="1"]','[data-compare-slot="2"]','select','[data-close]','summary',
    'figure:first-child canvas','figure:last-child canvas','figure:first-child output','figure:last-child output',
    '[data-observation]','[data-adopt]','[data-toggle]','#compare-note']){
    const e=dialog.querySelector(sel),b=e.getBoundingClientRect()
    const hit=e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
    boxes[sel]={x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height),hit,
      fully:b.top>=r.y&&b.bottom<=r.bottom&&b.left>=r.x&&b.right<=r.right&&b.top>=0&&b.bottom<=innerHeight&&b.left>=0&&b.right<=innerWidth}
  }
  const text=sel=>dialog.querySelector(sel).textContent
  return {viewport:[innerWidth,innerHeight],theme:document.documentElement.dataset.theme,
    overflow:[dialog.scrollWidth-dialog.clientWidth,dialog.scrollHeight-dialog.clientHeight,
      body.scrollWidth-body.clientWidth,body.scrollHeight-body.clientHeight],
    scroll:[dialog.scrollTop,body.scrollTop],boxes,params:dialog.querySelector('details').open,
    metrics:[...dialog.querySelectorAll('output')].map(o=>o.textContent),
    labels:[...dialog.querySelectorAll('figcaption')].map(o=>o.innerText),
    details:[...dialog.querySelectorAll('[data-note]')].map(o=>o.textContent),
    note:text('#compare-note'),observation:text('[data-observation]'),toggle:text('[data-toggle]'),
    tick:dialog.querySelector('progress').value,max:dialog.querySelector('progress').max}
}
await launch(async({js,invoke,open,call,wait,delay,version,errors,outside})=>{
  report.version=version;report.errors=errors;report.outside=outside
  await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
  await open('?mode=drive')
  const {root}=await call('DOM.getDocument')
  const {nodeId}=await call('DOM.querySelector',{nodeId:root.nodeId,selector:'#file'})
  let i=0
  for(const [width,height,engine,pattern,expected] of trials){
    const mobile=width<1000
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile})
    await call('Emulation.setTouchEmulationEnabled',{enabled:mobile})
    await delay(120)
    const original=cases.find(x=>x.engine===engine&&x.pattern===pattern)
    const {ids,options}=structuredClone(original.recipe)
    const landing=['jump','quest','duel'].includes(engine)
    const pool=defaults.filter(r=>!ids.includes(r.id)&&(landing?
      r.available[2][0].feel==='weight'&&r.available[2][0].tempo==='think':r.available[2][0].feel==='snap'))
    const r=pool[seed%pool.length]
    ids[2]=r.id
    options.picks[2]=r.available[2][0].key
    options.difficulty='hard'
    const p=plan(ids,options)
    const candidates=alternatives(p,2)
    const k=candidates.findIndex(x=>x.plan.config.feel===expected)
    assert.ok(k>=0)
    const b=candidates[k].plan
    const local=paired(engines[engine],p.config,b.config,2)
    while(local.step()){}
    const basename=engine+'-'+width
    const log={basename,recipe:compact(p),a:p.config,b:b.config,first:local.first,timingOnly:local.timingOnly}
    const file=await save(basename+'.json',log.recipe)
    const names=`JSON.stringify([...document.querySelectorAll("#roles .ref b")].map(e=>e.textContent))`
    const ready=async x=>wait('document.querySelector("#more")?.hidden===false && document.querySelector(".zcplay").dataset.state==="ready" && '+names+'==='+JSON.stringify(JSON.stringify(x.rows.map(r=>r.title))))
    await call('DOM.setFileInputFiles',{files:[file],nodeId})
    await ready(p)
    async function hit(sel){
      const point=await invoke(async s=>{
        const e=document.querySelector(s)
        if(!e.closest('dialog'))e.scrollIntoView({block:'center',behavior:'instant'})
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
        const {x,y,width,height}=e.getBoundingClientRect()
        const pt={x:x+width/2,y:y+height/2}
        if(e.disabled||!e.contains(document.elementFromPoint(pt.x,pt.y)))throw Error('Unavailable '+s)
        return pt
      },sel)
      if(mobile){
        await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]})
        await delay(35)
        await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      }else{
        for(const type of ['mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,...point,button:'left',clickCount:1})
      }
      await delay(75)
    }
    async function capture(phase,shot=true){
      await delay(120)
      const row=await invoke(position)
      log[phase]=row
      if(shot){
        const data=Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64')
        row.image=basename+'-'+phase+'.png'
        row.sha256=createHash('sha256').update(data).digest('hex')
        await save(row.image,data)
      }
      const key=basename+' '+phase
      assert.deepEqual(row.viewport,[width,height],key)
      assert.match(row.note,/关闭保留原局.*采用会重新开局.*撤销只恢复配方/)
      if(!row.params)assert.deepEqual(row.overflow,[0,0,0,0],key)
      assert.deepEqual(row.scroll,[0,0],key)
      for(const [sel,x] of Object.entries(row.boxes)){
        if(row.params&&sel.startsWith('figure'))continue
        assert.ok(x.fully&&x.hit&&x.h>0&&x.w>0,key+' '+sel)
      }
      return row
    }
    if(i===3)await hit('#theme')
    await hit('#compare')
    await wait('document.querySelectorAll("#compare-dialog canvas").length===2')
    if(k){
      await js('document.querySelector("#compare-dialog select").focus()')
      for(const type of ['rawKeyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,key:'End',code:'End',windowsVirtualKeyCode:35,nativeVirtualKeyCode:35})
      assert.equal(await js('document.querySelector("#compare-dialog select").selectedIndex'),k)
    }
    const start=await capture('initial')
    assert.equal(start.tick,0);assert.equal(start.toggle,'播放')
    assert.match(start.observation,/尚未播放/)
    assert.equal(start.max,local.demo.frames)
    assert.equal(start.metrics[0],start.metrics[1])
    if(engine==='pulse'){
      assert.ok(start.labels.every(s=>s.includes('固定拍速')))
      assert.ok(start.details.every(s=>s.includes('毫秒')))
      assert.ok(start.metrics.every(s=>!s.includes('毫秒')))
    }
    if(i===0||i===5){
      await hit('#compare-dialog summary')
      assert.ok((await capture('parameters')).params)
    }
    const play=async stage=>{
      await hit('[data-toggle]')
      assert.equal(await js('document.querySelector("#compare-dialog details").open'),false)
      if(i===1&&stage==='done'){
        await delay(210)
        await hit('#compare-dialog summary')
        const paused=await capture('paused',false)
        assert.equal(paused.toggle,'继续')
        assert.ok(paused.tick>0&&paused.tick<paused.max)
        await hit('[data-toggle]')
        assert.equal(await js('document.querySelector("#compare-dialog details").open'),false)
      }
      await wait('document.querySelector("[data-toggle]").textContent==="重播"',12000)
      const end=await capture(stage,stage==='done')
      assert.equal(end.tick,end.max)
      assert.deepEqual(end.metrics,local.sides.map(side=>side.metric))
      return end
    }
    const done=await play('done')
    if(engine==='pulse'&&expected==='weight'){
      assert.deepEqual(done.metrics,['抢拍 · 命中 0 · 失误 1','抢拍 · 命中 0 · 失误 1'])
      assert.match(done.observation,/每拍判定都相同/)
    }
    if(engine==='pulse'&&expected==='flow')assert.match(done.observation,/1\.92 秒时判定首次不同/)
    if(landing)assert.ok(done.metrics.every(m=>/站稳|着地|第 \d 台/.test(m)))
    if(engine==='logic'&&local.timingOnly)assert.match(done.observation,/棋局始终相同/)
    const again=await play('replay')
    assert.deepEqual(again.metrics,done.metrics)
    assert.equal(again.observation,done.observation)
    await hit('[data-adopt]');await ready(b)
    await hit('#undo');await ready(p)
    log.adoptUndo=true
    report.trials.push(log)
    console.log(basename,start.boxes['[data-toggle]'],done.metrics,done.observation)
    i++
  }
  report.finalSources=await provenance()
  await save('layout.json',report)
  console.log(folder)
})
