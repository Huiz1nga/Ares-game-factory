// Browser-only user path. Do not call internal app actions or set product state.
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const source='http://127.0.0.1:47361'
export const hash=b=>createHash('sha256').update(b).digest('hex')
const base=new URL('../../../../.local/visual-release/k/',import.meta.url)
export const place=key=>{assert.match(key,/^[a-z0-9-]+$/i);return new URL(key+'/',base)}
export async function openSession(label,{prior,offline=false,tomorrow=false,width=390,height=844}={}){
  const dir=place(label)
  await mkdir(dir)
  const storageState=prior?JSON.parse(await readFile(new URL('storage.json',place(prior)))):undefined
  if(prior){
    assert.ok(!offline&&storageState.cookies.length===0&&storageState.origins.length===1&&storageState.origins[0].origin===source)
  }
  const browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',headless:true,downloadsPath:fileURLToPath(dir),args:['--disable-gpu','--disable-background-networking']})
  const context=await browser.newContext({storageState,locale:'zh-CN',timezoneId:'Asia/Shanghai',viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block',acceptDownloads:true,offline})
  const p=await context.newPage()
  if(tomorrow)await p.clock.setFixedTime(new Date(Date.now()+86400000))
  const record={label,prior,width,height,synthetic:true,tomorrow,offline,version:browser.version(),started:new Date().toISOString(),
    events:[],steps:{},images:{},files:{},console:[],errors:[],sources:{}}
  const assets=[]
  await context.route('**/*',route=>{
    const r=route.request(),u=new URL(r.url())
    const ok=offline?u.protocol==='file:'&&u.href.startsWith(dir.href):
      r.method()==='GET'&&u.origin===source&&(u.pathname==='/'||u.pathname==='/api/forge/ideas'||/^\/(studio|lab|library|production|media|covers|fusion)\//.test(u.pathname))
    if(ok||['blob:','data:'].includes(u.protocol))return route.continue()
    record.errors.push('denied '+u.pathname.slice(0,130));return route.abort()
  })
  p.setDefaultTimeout(8500)
  p.on('pageerror',e=>record.errors.push(e.message.slice(0,180)))
  p.on('console',m=>{if(['warning','error'].includes(m.type()))record.console.push([m.type(),m.text().slice(0,140)])})
  p.on('response',r=>{
    if(offline)return
    const url=new URL(r.url())
    if(!/^\/studio\/(forge|highlights)\/((app|runtime|feed|compare|picker|export|model|all|portable\/(editor|index))\.mjs|(forge|player)\.css)$/.test(url.pathname))return
    assets.push(r.body().then(bytes=>{
      const val=hash(bytes),prev=record.sources[url.pathname]
      if(prev&&prev!==val)record.errors.push('source changed '+url.pathname)
      record.sources[url.pathname]=val
    }).catch(()=>{}))
  })
  const save=async()=>writeFile(new URL('report.json',dir),JSON.stringify(record,null,2)+'\n')
  const wait=async(ms=140)=>{await p.waitForTimeout(ms)}
  const show=async sel=>{await p.locator(sel).first().waitFor({state:'visible'});await wait()}
  const fresh=async()=>{
    await p.goto(source+'/',{waitUntil:'domcontentloaded',timeout:20000})
    await show('.cta')
    record.day=await p.evaluate(()=>new Date().toLocaleDateString('zh-CN'))
  }
  const action=async(sel,path=null)=>{
    record.last=sel
    const el=p.locator(sel).first()
    await el.scrollIntoViewIfNeeded()
    const text=await el.evaluate(x=>(x.innerText||x.ariaLabel||x.title||'').trim().slice(0,95))
    const row={sel,text,offset:Date.now()-Date.parse(record.started)}
    record.events.push(row)
    if(path)await Promise.all([p.waitForURL(u=>u.pathname===path,{waitUntil:'domcontentloaded',timeout:20000}),el.tap()])
    else await el.tap()
    await wait()
    row.ok=true
  }
  const snap=async(key,sel=null)=>{
    if(sel){await p.locator(sel).first().scrollIntoViewIfNeeded();await wait()}
    const png=await p.screenshot()
    await writeFile(new URL(key+'.png',dir),png)
    record.images[key]={sha256:hash(png),time:new Date().toISOString()}
  }
  const extract=async(key,extra={})=>{
    const values=await p.evaluate(()=>{
      const q=s=>document.querySelector(s),t=s=>q(s)?.innerText?.trim()||'',y=s=>!!q(s)?.getClientRects().length
      return {title:t('#name'),badge:t('#badge'),compare:y('#compare')?t('#compare'):'',compareHint:q('#compare')?.title,linked:y('#remix-panel'),restore:y('#original'),detach:y('[data-independent]'),keep:y('#keep'),undo:y('#undo')&&!q('#undo').disabled,redo:y('#redo')&&!q('#redo').disabled,save:t('#save-state'),notice:y('#notice')?t('#notice'):'',
        roles:Array.from(document.querySelectorAll('#roles [data-slot] b'),b=>b.innerText),
        labels:Array.from(document.querySelectorAll('#roles .ref-top>span'),b=>b.innerText),
        configure:[t('#difficulty [aria-pressed=true]'),t('#target [aria-pressed=true]')],
        mode:t('#active'),subject:y('#scope')?t('#scope'):'',explain:y('#explain details[open]')?t('#explain'):'',
        blocked:t('.missing'),ask:y('#consult')?t('#consult'):'',origin:y('#remix-panel')?t('#edit-label'):'',
        changes:y('#remix-panel')?t('#change'):'',keeper:y('#keep')?t('#keep'):'',download:y('#html')?!q('#html').disabled:null,
        game:q('.zcplay')?.dataset.state,score:t('.zcplay [data-score]'),hint:t('.zcplay [data-hint]'),instructions:t('.zcplay [data-instructions]'),
        summary:y('#state')?t('#state'):'',exportOptions:Array.from(document.querySelectorAll('.exports button,.finish button')).filter(el=>y('#'+el.id)).map(el=>el.innerText)}
    })
    for(const k of Object.keys(values))if(!values[k]&&values[k]!==false||Array.isArray(values[k])&&!values[k].some(Boolean))delete values[k]
    record.steps[key]={...values,...extra}
    await save()
    return record.steps[key]
  }
  const play=async(key,{root='.zcplay',start=true}={})=>{
    await show(root)
    if(start)await action(root+' [data-start]')
    await show(root+'[data-state=playing]')
    const right=p.locator(root+' [data-key=right]').first()
    if(await right.isVisible())await action(root+' [data-key=right]')
    await action(root+' [data-key=action]')
    await wait(260)
    if(await p.locator(root+'[data-state=playing]').count())await action(root+' [data-pause]')
    const status=await extract(key)
    assert.ok(['paused','won','lost'].includes(status.game),key+' '+status.game)
    return status
  }
  const download=async(sel,key,ext='html')=>{
    const [file]=await Promise.all([p.waitForEvent('download',{timeout:18000}),action(sel)])
    const name=key+'.'+ext
    assert.ok(file.suggestedFilename().endsWith('.'+ext))
    const path=new URL(name,dir)
    await file.saveAs(fileURLToPath(path))
    const bytes=await readFile(path)
    record.files[key]={filename:file.suggestedFilename(),name,sha256:hash(bytes),bytes:bytes.length,notice:await p.locator('#notice').first().innerText({timeout:400}).catch(()=>'')}
    await save()
    return bytes
  }
  const portable=async(from,key)=>{
    assert.ok(offline)
    const sourceDir=place(from)
    const f=JSON.parse(await readFile(new URL('report.json',sourceDir))).files[key]
    assert.equal(f.name,key+'.html')
    const html=await readFile(new URL(f.name,sourceDir))
    assert.equal(hash(html),f.sha256)
    const path=new URL(f.name,dir)
    await writeFile(path,html,{flag:'wx'})
    await p.goto(path.href,{waitUntil:'domcontentloaded'})
    await show('.zcplay[data-state=ready]')
    record.received=f.sha256
    assert.equal(await p.evaluate(()=>navigator.onLine),false)
  }
  const finish=async task=>{
    try{
      if(!prior)assert.deepEqual(await context.storageState(),{cookies:[],origins:[]})
      await task()
      if(!offline){
        const storage=await context.storageState()
        assert.equal(storage.cookies.length,0)
        assert.ok(storage.origins.every(row=>row.origin===source))
        await writeFile(new URL('storage.json',dir),JSON.stringify(storage))
      }
      record.completed=true
    }catch(e){
      record.failure=e.message.slice(0,700)
      console.log('failed',record.last,record.failure)
      await snap('error').catch(()=>{})
      await extract('error').catch(()=>{})
      process.exitCode=1
    }finally{
      await Promise.allSettled(assets)
      record.ended=new Date().toISOString();await save()
      await browser.close()
      console.log(record.label,Object.keys(record.steps),record.errors,record.console)
    }
  }
  return {dir,p,record,wait,show,fresh,action,snap,extract,play,download,portable,finish}
}
