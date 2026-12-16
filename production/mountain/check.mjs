// Browser acceptance for the shipped editor and actual downloads from the creator's desk.
import {resolve,dirname} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const project=resolve(dirname(fileURLToPath(import.meta.url)),'../..')
const alpine=resolve(project,'../燃雪山脊')
const req=createRequire(import.meta.url)
const {chromium}=req(process.env.MOUNTAIN_PW||resolve(alpine,'node_modules/playwright'))
const home=resolve(project,'output/交付/技术对齐-1216/一山四项-赛事工坊.html')
const tag=process.argv[2]||'editor-live'
const digest=b=>createHash('sha256').update(b).digest('hex')
const isChrome=process.env.GAME_CHROME?.includes('chrome.exe')
const executablePath=process.env.GAME_CHROME||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const sha='683f5f5967903e3202d2ebaeb5d3ac6b8744953a2070b6084bd268d5bcf9973d'
const base={course:'summit',sport:'ski',speed:22,gateWidth:9,target:12,scene:'sunset'}
const names={ski:'双板',board:'单板',bike:'越野摩托',wing:'翼装'}
const tracks={summit:'越峰联赛',glide:'翼装穿峡',dash:'山脊闪降',skyline:'凌空终点',free:'自由滑行'}
const waitForReady=async p=>p.waitForFunction(()=>document.getElementById('state').textContent==='试玩已就绪'&&!document.getElementById('download').disabled,null,{timeout:17000})
const readJSON=f=>JSON.parse(read(f,'utf-8'))
const text=(p,id)=>p.locator('#'+id).innerText({timeout:4800})
for(const device of (process.argv[3]?[process.argv[3]]:['desktop','phone'])){
 const phone=device==='phone'
 const out=resolve(alpine,'qa',tag,device)
 mkdirSync(out,{recursive:true})
 const dpr=Number(process.env.MOUNTAIN_DPR||(phone?2:1))
 const browser=await chromium.launch({executablePath,headless:true,args:['--force-device-scale-factor='+dpr,'--no-first-run','--disable-component-update','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 const ctx=await browser.newContext({acceptDownloads:true,viewport:phone?{width:390,height:844}:{width:1440,height:850},hasTouch:phone,isMobile:phone,deviceScaleFactor:dpr,locale:'zh-CN'})
 const e=await ctx.newPage(),frame=e.frameLocator('iframe')
 const evidence={device,dpr,browser:isChrome?'Chrome':'Edge',source:digest(read(home)),external:[],fails:[],imports:[],stages:[],events:[],sizes:[],downloads:[],runs:[]}
 const logErrors=p=>p.on('pageerror',err=>evidence.fails.push(err.message))
 logErrors(e)
 await ctx.route(/^https?:/,r=>{evidence.external.push(r.request().url().split('?')[0]);return r.abort()})
 const hit=async (s,root=e)=>root.locator(s)[phone?'tap':'click']({timeout:5500})
 const snap=async (key,root=e)=>root.screenshot({path:resolve(out,key+'.jpg'),quality:92,fullPage:true,type:'jpeg',timeout:20000})
 const getFile=async (selector,name)=>{
   const [download]=await Promise.all([e.waitForEvent('download',{timeout:6200}),hit(selector)])
   const f=resolve(out,name)
   await download.saveAs(f)
   const b=read(f)
   evidence.downloads.push({name:download.suggestedFilename(),bytes:b.length,sha256:digest(b)})
   return f
 }
 const setRange=async (key,n)=>{
   const slider=e.locator('#'+key)
   await slider.focus();await slider.press('Home')
   for(let i=Number(await slider.getAttribute('min'));i<n;i++)await slider.press('ArrowRight')
   assert.equal(Number(await slider.inputValue()),n)
 }
 const kit=async k=>hit('#sports [data-key='+k+']')
 const track=async k=>hit('#routes [data-key='+k+']')
 const play=async (cfg,key)=>{
  await waitForReady(e)
  const sport=cfg.course==='glide'?'wing':cfg.sport
  assert.equal(await text(frame,'courseName'),tracks[cfg.course])
  assert.equal(await frame.locator('#garage [aria-pressed=true]').getAttribute('data-sport'),sport)
  assert.equal((await text(frame,'weather')).includes('蓝调夜场'),cfg.scene==='blue')
  assert.equal(await e.locator('#download').isEnabled(),true)
  assert.equal(await e.locator('iframe').count(),1)
  const child=await frame.locator('body').evaluate(()=>[innerWidth,innerHeight,devicePixelRatio])
  const holder=await e.locator('iframe').boundingBox()
  assert.equal(child[2],dpr)
  assert.ok(Math.abs(child[0]-holder.width)<1.6&&Math.abs(child[1]-holder.height)<1.6)
  assert.equal(await e.locator('iframe').getAttribute('sandbox'),'allow-scripts')
  const json=await getFile('#json',key+'.json')
  assert.deepEqual(readJSON(json),cfg)
  evidence.stages.push({key,config:readJSON(json),visible:await text(e,'name'),gates:await text(e,'gates'),length:await text(e,'distance')})
  await snap(key)
  return json
 }
 const sampleExport=async (key,c,finish=false)=>{
  const loc=await getFile('#download',key+'.html')
  if(key==='original')assert.equal(digest(read(loc)),sha)
  const p=await ctx.newPage();logErrors(p)
  try{
    await p.goto(pathToFileURL(loc).href)
    await p.waitForSelector('body[data-state=lobby]',{timeout:14000})
    assert.equal(await text(p,'courseName'),tracks[c.course])
    assert((await text(p,'weather')).includes(c.scene==='blue'?'蓝调夜场':'暮光'))
    await hit('#start',p)
    await p.waitForSelector('body[data-state=play]',{timeout:4500})
    await p.waitForTimeout(620)
    assert.equal(await text(p,'sportLabel'),names[c.course==='glide'?'wing':c.sport])
    const d={key,mode:await text(p,'sportLabel'),gateCount:await text(p,'count'),km:await text(p,'km')}
    await snap(key+'-played',p)
    if(finish){
      await p.waitForSelector('body[data-state=won]',{timeout:17500})
      const recap=await p.locator('#details').innerText()
      d.result=recap
      assert.match(recap,/8 \/ 8/)
      await snap(key+'-finish',p)
    }
    evidence.runs.push(d)
  }finally{await p.close()}
 }
 try{
   await e.addInitScript(()=>{
     if(parent!==window)return
     window.eventsFromPreview=[]
     window.addEventListener('message',ev=>{
       if(ev.source===document.querySelector('iframe')?.contentWindow&&ev.origin==='null'&&ev.data?.slug==='alpine-line')window.eventsFromPreview.push(ev.data.type)
     })
   })
   await e.goto(pathToFileURL(home).href)
   await waitForReady(e)
   await snap('first-ready')
   await play(base,'original')
   await sampleExport('original',base)
   const sizes=phone?[[320,568],[360,640],[568,320],[844,390],[390,844]]:[[1024,768],[1280,720],[1366,768],[1920,1080],[1440,850]]
   for(const [width,height] of sizes){
     await e.setViewportSize({width,height});await e.waitForTimeout(180)
     const data=await e.evaluate(()=>({
       width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,
       clipped:[...document.querySelectorAll('button,h1,h2,summary')].filter(el=>el.clientWidth>0&&(el.scrollWidth>el.clientWidth+3||el.getBoundingClientRect().right>innerWidth+1)).map(el=>el.id||el.textContent.trim())
     }))
     evidence.sizes.push(data)
     if([320,568,1024].includes(width))await snap('size-'+width)
     assert.ok(!data.overflow&&!data.clipped.length,JSON.stringify(data))
   }
   if(!phone){
     await hit('#tall');await e.waitForTimeout(280);await snap('portrait')
     await hit('#wide')
   }
   await hit('#expand');await e.waitForTimeout(260);await snap('expanded')
   await hit('#expand')
   await kit('board');await track('dash');await hit('#light [data-key=blue]')
   assert.ok(await e.locator('#download').isDisabled())
   await hit('#fine summary')
   for(const [id,val] of [['speed',31],['gateWidth',16],['target',8]])await setRange(id,val)
   const short={sport:'board',course:'dash',scene:'blue',speed:31,gateWidth:16,target:8}
   await hit('#make')
   const restore=await play(short,'blue')
   assert.equal(await e.locator('#stage').getAttribute('data-last-disposal'),'released')
   await sampleExport('blue',short,true)
   await hit('#make')
   await frame.locator('body[data-state=play]').waitFor({timeout:5500})
   await hit('#pause',frame)
   await frame.locator('body[data-state=paused]').waitFor({timeout:5500})
   await kit('bike');await hit('#levels [data-key=easy]');await track('free')
   await hit('#make')
   await e.waitForSelector('#confirm[open]')
   await hit('#confirm [value=cancel]')
   assert.equal(await frame.locator('body').getAttribute('data-state'),'paused')
   assert.equal(await e.locator('#download').isDisabled(),true)
   await hit('#make');await hit('#confirm [value=apply]')
   const free={...short,sport:'bike',course:'free',speed:18,gateWidth:13}
   await play(free,'moto')
   await sampleExport('moto',free)
   await kit('wing')
   assert.equal(await e.locator('#routes button:visible').count(),1)
   assert.equal(await e.locator('#targetRow').isVisible(),false)
   await hit('#make')
   const air={...free,course:'glide'}
   await play(air,'wing')
   await sampleExport('wing',air)
   await hit('#reset')
   await waitForReady(e)
   const original=await getFile('#download','reset.html')
   assert.equal(digest(read(original)),sha)
   for(const v of [{...base,speed:105},{...base,scene:'</script>'},{...base,extra:123},{sport:'bike'},null]){
     await e.locator('#file').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(v))})
     await e.waitForFunction(()=>document.querySelector('#toast').textContent.includes('导入失败'))
     assert.equal(await text(e,'name'),'双板 · 越峰联赛')
     evidence.imports.push('rejected')
   }
   await e.locator('#file').setInputFiles(restore)
   await e.waitForFunction(()=>document.getElementById('make').innerText.includes('生成新试玩'))
   assert.ok(await e.locator('#download').isDisabled())
   await hit('#make');await play(short,'imported')
   const imported=await getFile('#download','imported.html')
   assert.equal(digest(read(imported)),digest(read(resolve(out,'blue.html'))))
   evidence.imports.push('restored byte-for-byte')
   await hit('#start',frame);await frame.locator('body[data-state=won]').waitFor({timeout:19000})
   const result=await text(e,'result')
   assert.match(result,/完成挑战.*通过 8 个/)
   await snap('finish')
   evidence.events=await e.evaluate(()=>window.eventsFromPreview)
   assert.ok(evidence.events.filter(k=>k==='ZAOCHANG_DISPOSED').length>=5)
   assert.deepEqual(evidence.external,[]);assert.deepEqual(evidence.fails,[])
   evidence.ok=true
   console.log(device,'pass',evidence.stages.length,evidence.downloads.length,result)
 }finally{
   write(resolve(out,'workshop.json'),JSON.stringify(evidence,null,2)+'\n')
   await browser.close()
 }
}
