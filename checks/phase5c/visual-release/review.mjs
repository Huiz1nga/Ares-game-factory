import {createRequire} from 'node:module'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {available,plan,presets,defaults} from '../../../studio/forge/all.mjs'
import {geometry,observe} from './measure.mjs'
import {createGestures} from '../../../studio/forge/gestures/index.mjs'
import {inline} from './inline.mjs'
import {target,exercise} from './probe.mjs'

const self=new URL('.',import.meta.url),base=new URL('../../../',self),home='http://127.0.0.1:47361'
const hash=b=>createHash('sha256').update(b).digest('hex')
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const opts=process.argv.slice(2)
const choice=k=>opts.find(a=>a.startsWith('--'+k+'='))?.split('=')[1]
const label=choice('out')||new Date().toISOString().replace(/[:.]/g,'-')
assert.match(label,/^[\w-]+$/)
const out=new URL('.local/visual-release/'+label+'/',base)
await mkdir(out)
const widths={360:780,390:844,1440:900,780:360,844:390,667:375,640:320,568:320}
const extra=opts.includes('--extras')?{
  story:'west-cyberpunk-2077',workshop:'E4',tactics:'D1',collect:'steam-4380490',
  logic:'console-the-last-guardian',settle:'G3',merge:'C3'
}:null
const modes=choice('modes')?.split(',')||(extra?Object.keys(extra):available)
const sizes=choice('widths')?.split(',').map(Number)||[360,780,390,1440,844]
for(const k of sizes)assert.ok(widths[k])
for(const e of modes)assert.ok(available.includes(e)&&presets[e],e)
const browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',headless:true,args:['--disable-gpu','--disable-background-networking']})
const report={label,start:new Date().toISOString(),synthetic:true,browser:browser.version(),head:execFileSync('git',['rev-parse','HEAD'],{cwd:fileURLToPath(base),encoding:'utf8'}).trim(),home,
  sizes,modes,assets:{},errors:[],cases:[]}
const bundles=[{out,report}]
const offset=opts.includes('--offset')?await readFile(new URL('offset-only.css',self),'utf8'):null
if(offset){
  assert.ok(opts.includes('--double'))
  report.offsetCandidate=hash(offset)
}
const cache=new Map()
async function route(r){
  const req=r.request(),url=new URL(req.url())
  if(req.method()!=='GET'||url.origin!==home||url.pathname.startsWith('/checks/')||url.pathname.startsWith('/research/')){
    report.errors.push({blocked:url.pathname,method:req.method()})
    return r.abort()
  }
  // Pin each GET to the first response during this run. No service or files are changed.
  const id=url.pathname==='/studio/forge/'?url.pathname:url.pathname+url.search
  if(!cache.has(id))cache.set(id,(async()=>{
    const response=await r.fetch({maxRedirects:0})
    const body=await response.body(),type=response.headers()['content-type']||'application/octet-stream'
    if(!type.startsWith('image/'))report.assets[id]={hash:hash(body),status:response.status(),time:new Date().toISOString()}
    const rec={status:response.status(),contentType:type,body}
    await response.dispose()
    return rec
  })())
  try{return await r.fulfill(await cache.get(id))}catch(e){
    cache.delete(id)
    if(!/closed|cancel|abort|detached/i.test(e.message))report.errors.push({id,message:e.message.slice(0,240)})
    await r.abort().catch(()=>{})
  }
}
const firstKey={jump:'action',deck:'right',story:'right',workshop:'right',duel:'right',collect:'action',merge:'action',settle:'action',tactics:'right',circuit:'action',pulse:'action',sport:'left',logic:'left',idle:'action',stealth:'right',aim:'right'}
async function one(p,width,engine,{out,report}){
  const ids=extra?[extra[engine],'SKY','F2']:presets[engine]
  const url=home+'/studio/forge/?'+(extra?'ids='+ids.join(','):'mode='+engine),touch=width!==1440,land=touch&&width>widths[width]
  const meta=plan(ids,defaults)
  const entry={width,height:widths[width],engine,url,config:meta.config,title:meta.title,open:new Date().toISOString()}
  report.cases.push(entry)
  assert.equal(meta.config?.engine,engine)
  const wait=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  const tap=async(x,y)=>touch?p.touchscreen.tap(x,y):p.mouse.click(x,y)
  await p.goto(url,{waitUntil:'domcontentloaded',timeout:18000})
  await p.waitForSelector('#player .zcplay[data-state=ready] [data-start]',{timeout:8000})
  if(offset)await p.addStyleTag({content:offset})
  await wait()
  const first=await p.evaluate(geometry)
  entry.firstView={player:first.player,canvas:first.canvas,items:first.items,scroll:first.scroll,viewport:first.viewport}
  const state=()=>p.locator('.zcplay').getAttribute('data-state')
  if(opts.includes('--inline'))return inline({p,entry,tap,wait,hash,out,touch})
  if(land){
    const full=p.locator('.zcplay [data-full]')
    await full.scrollIntoViewIfNeeded()
    await full.tap({timeout:2500})
    await p.waitForFunction(()=>!!document.fullscreenElement||document.querySelector('.zcplay.zcmobile'),null,{timeout:2000})
    await wait()
  }
  const take=async name=>{
    const before=await p.evaluate(geometry)
    if(before.player.y<0||before.player.y+before.player.h>before.viewport.h){
      entry[name+'BeforeScroll']={player:before.player,items:before.items,scroll:before.scroll}
      await p.locator('.zcplay').scrollIntoViewIfNeeded()
      await wait()
    }
    const snap=await p.evaluate(geometry)
    const frame=engine+'-'+width+'-'+name+'.png'
    const bytes=await p.locator('.zcplay').screenshot({timeout:4500})
    Object.assign(snap,{frame,time:new Date().toISOString(),hash:hash(bytes)})
    await writeFile(new URL(frame,out),bytes)
    entry[name]=snap
    return snap
  }
  await take('ready')
  const a=await p.evaluate(geometry)
  assert.equal(a.title,entry.title)
  const start=a.items.find(i=>i.key==='start')
  assert.ok(start,'no start')
  // Confirm overlap by actually tapping the visible intersection, before the centre.
  if(land&&a.startBlockers.length){
    const blocker=a.items.find(i=>i.key===a.startBlockers[0])
    const x=(Math.max(start.x,blocker.x)+Math.min(start.x+start.w,blocker.x+blocker.w))/2
    const y=(Math.max(start.y,blocker.y)+Math.min(start.y+start.h,blocker.y+blocker.h))/2
    await tap(x,y);await wait()
    const probe=await p.evaluate(geometry)
    entry.blockedProbe={state:probe.status,input:probe.inputs.at(-1)}
  }
  // Try the visual centre first, then any reachable point. Preserve the failure.
  const startPoint=[start.x+start.w/2,start.y+start.h/2]
  await tap(...startPoint)
  if(opts.includes('--double')){
    await p.waitForTimeout(95)
    await tap(...startPoint)
    await p.waitForTimeout(510)
  }
  await wait()
  entry.firstTap=await state()
  if(entry.firstTap==='ready'){
    if(start.point)await tap(...start.point)
    else{
      entry.unreachable=true
      await p.locator('[data-start]').focus()
      await p.keyboard.press('Enter')
    }
    await wait()
  }
  assert.equal(await state(),'playing')
  const initial=await p.evaluate(geometry)
  const atStart=[start.x+start.w/2,start.y+start.h/2]
  entry.initial={...initial,oldCenter:await p.evaluate(([x,y])=>{
    const e=document.elementFromPoint(x,y),b=e?.closest('button')
    return b?b.dataset.key||Object.keys(b.dataset)[0]:e?.tagName
  },atStart)}
  const hit=async b=>{await tap(b.x+b.w/2,b.y+b.h/2);await wait()}
  if(opts.includes('--double')){
    await take('repeat')
    if(offset&&land){
      const button=entry.repeat.items.find(i=>i.key==='action')
      await hit(button)
      await p.waitForTimeout(410)
      await take('intended')
    }
    if(land)await p.evaluate(()=>document.fullscreenElement?document.exitFullscreen():undefined)
    return
  }
  if(opts.includes('--terminal'))return exercise({p,width,engine,meta,entry,hit,take,tap,wait,state,touch})
  if(initial.direct){
    const [x,y]=await target(meta.config,createGestures),c=initial.canvas
    const point=[c.x+x*c.w/960,c.y+y*c.h/540]
    await tap(...point);await wait()
    const t=await p.evaluate(geometry),r=t.marker
    entry.direct={goal:[x,y],point,actual:t.inputs.at(-1),delta:r?Math.round(Math.hypot(r.x+r.w/2-point[0],r.y+r.h/2-point[1])*10)/10:null}
    await p.waitForTimeout(320)
    entry.direct.hint=(await p.evaluate(geometry)).hint
  }
  const key=firstKey[engine]||'right'
  entry.key=key
  if(touch){
    const b=initial.items.find(i=>i.key===key)||initial.items.find(i=>i.key==='action')
    entry.key=b.key
    if(!b.hits){
      entry.scrollForInput=true
      await p.locator('.zcplay [data-key='+b.key+']').scrollIntoViewIfNeeded()
      await wait()
    }
    await hit((await p.evaluate(geometry)).items.find(i=>i.key===b.key))
  }else{
    const code={right:'ArrowRight',left:'ArrowLeft',action:'Space'}[key]
    await p.keyboard.down(code)
    await wait()
    await p.keyboard.up(code)
  }
  await wait()
  const after=await take('run')
  assert.equal(after.status,'playing')
  assert.ok(after.inputs.some(i=>i.source===(touch?'touch':'keyboard')&&i.key===(touch?entry.key:{right:'ArrowRight',left:'ArrowLeft',action:'Space'}[entry.key])),'no input dispatched')
  const pause=after.items.find(i=>i.key==='pause')
  await hit(pause)
  entry.paused=await p.evaluate(geometry)
  if(['story','deck','logic','settle'].includes(engine))await take('paused')
  if(entry.paused.status==='paused'){
    await hit(entry.paused.items.find(i=>i.key==='start'))
    const resumed=await p.evaluate(geometry)
    entry.resume={status:resumed.status,inputs:resumed.inputs,score:resumed.items.find(i=>i.key==='score')?.str}
  }
  assert.ok(report.assets['/production/forge/'+engine+'/index.mjs'],'wrong module')
  if(land)await p.evaluate(()=>document.fullscreenElement?document.exitFullscreen():undefined)
}
async function save({out,report}){
  report.end=new Date().toISOString()
  await writeFile(new URL('review.json',out),JSON.stringify(report,null,2)+'\n')
}
async function inspect(batch){
  const {report,out}=batch
  for(const width of sizes){
    const context=await browser.newContext({viewport:{width,height:widths[width]},deviceScaleFactor:1,isMobile:width!==1440,hasTouch:width!==1440,locale:'zh-CN',serviceWorkers:'block'})
    await context.route('**/*',route)
    await context.addInitScript(observe)
    const p=await context.newPage()
    p.on('pageerror',e=>report.errors.push({width,message:e.message.slice(0,200)}))
    for(const engine of modes){
      try{await one(p,width,engine,batch)}
      catch(e){
        const entry=report.cases.at(-1)
        entry.failure=e.message.slice(0,390)
        console.log('FAIL',width,engine,entry.failure)
        await p.locator('.zcplay').screenshot({timeout:1800,path:fileURLToPath(new URL('error-'+width+'-'+engine+'.png',out))}).catch(()=>{})
        if(entry.unreachable!==true&&report.cases.filter(v=>v.failure).length>=2)throw e
      }
    }
    await Promise.allSettled([...cache.values()])
    await context.close()
    await save(batch)
    console.log(report.label,width,'done',report.cases.length,'errors',report.errors.length,report.end)
  }
}
try{
  const outcomes=await Promise.allSettled(bundles.map(inspect))
  for(const status of outcomes)if(status.status==='rejected')throw status.reason
}finally{
  await browser.close()
  for(const batch of bundles)await save(batch)
}
console.log(fileURLToPath(out))


