import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const browser=await chromium.launch({channel:'msedge',headless:true})
const dir='.local/p17/choice-cinema',files=f=>dir+'/'+f
const launch=pathToFileURL(resolve(files('index.html'))).href
const proof=JSON.parse(await readFile(files('proof.json'),'utf8'))
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const report={humanEvidence:false,physicalMobile:false,sha256:proof.sha256,runs:[],friends:[],errors:[],external:[]}
const errors=report.errors
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const check=async p=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+p.url().slice(-30))
const shot=(p,tag)=>p.screenshot({path:files(tag+'.jpg'),quality:92,type:'jpeg'})
const input=(p,mobile,selector)=>p.locator(selector)[mobile?'tap':'click']()
async function open(w,h,url){
  const touch=w<1000
  const p=await browser.newPage({offline:true,viewport:{width:w,height:h},isMobile:touch,hasTouch:touch,acceptDownloads:true,reducedMotion:w===320?'reduce':'no-preference'})
  p.setDefaultTimeout(10000)
  p.on('pageerror',e=>errors.push(String(e.message).slice(0,130)))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,130))})
  await p.route(/^https?:/,route=>{report.external.push('external');return route.abort()})
  await p.goto(url,{waitUntil:'domcontentloaded'})
  return p
}
async function save(p,parent,touch,s,name){
  const [d]=await Promise.all([p.waitForEvent('download'),input(parent,touch,s)])
  const dest=files(name+'.html')
  await d.saveAs(dest)
  const html=await readFile(dest,'utf8')
  const get=key=>JSON.parse(html.split('id="zc-'+key+'">')[1].split('</script>')[0])
  return {url:pathToFileURL(resolve(dest)).href,sha:sha(html),config:get('config'),point:get('baton')}
}
try{
  await mkdir(dir,{recursive:true})
  assert.equal(sha(await readFile(files('index.html'))),proof.sha256)
  for(const [w,h] of [[390,844],[1366,925],[320,700],[768,1000],[844,390]]){
    const p=await open(w,h,launch),touch=w<1000
    for(const [i,e] of proof.sources.entries()){
      const label=w+'-'+e.n
      await input(p,touch,'#list button:nth-child('+(i+1)+')')
      await p.waitForFunction(()=>document.querySelector('video').readyState>=2)
      if(i===0&&w!==320)await p.waitForFunction(()=>document.querySelector('video').currentTime>0.05)
      if(w===320&&i===0)assert(await p.locator('#film').evaluate(v=>v.paused))
      await input(p,touch,'#freeze')
      await p.waitForFunction(t=>{const v=document.querySelector('video');return v.paused&&!v.seeking&&Math.abs(v.currentTime-t)<.01},e.time)
      await check(p)
      const sample=await p.locator('#film').evaluate(v=>[v.currentTime,v.duration,v.videoWidth,v.videoHeight])
      assert.ok(sample[1]>sample[0]&&sample[2]>900)
      assert((await p.innerText('#series')).includes(e.title))
      if(h>400)await shot(p,label+'-cut')
      const file=await save(p,p,touch,'#keep',label+'-game')
      assert.equal(file.sha,e.game)
      await input(p,touch,'#enter')
      assert(!(await p.isVisible('#tip')))
      await input(p,touch,'#hint')
      assert(await p.isVisible('#tip'))
      await check(p)
      await input(p,touch,'#hint')
      const f=p.frameLocator('#host iframe:not([hidden])')
      const move=key=>touch?input(f,true,'[data-key="'+key+'"]'):p.keyboard.press(({down:'ArrowDown',action:'Space',left:'ArrowLeft',right:'ArrowRight'})[key],{delay:44})
      const start=f.locator('.zcplay [data-start]')
      await start.waitFor()
      assert.match(await start.innerText(),/接手/)
      const score=async()=>(await f.locator('[data-score]').innerText()).replace(/\s/g,'')
      assert.equal(await score(),e.score+'/'+file.config.target)
      assert.equal(JSON.parse(await f.locator('#zc-baton').textContent()).end,e.end)
      await check(p)
      assert.equal(await f.locator('html').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true)
      if(w===390||w===1366)await shot(p,label+'-entry')
      if(i===2){
        await input(f,touch,'[data-start]')
        await delay(300)
        for(const key of ['down','action','left','action']){
          await move(key)
          await delay(175)
        }
        await f.locator('[data-score]').filter({hasText:/1\s*\/\s*5/}).waitFor()
        if(w===390||w===1366)await shot(p,label+'-scored')
      }else{
        await input(f,touch,'[data-start]')
        await delay(340)
        await move(i?'left':'right')
      }
      await input(p,touch,'#back')
      assert(await p.isVisible('#browse'))
      await input(p,touch,'#enter')
      await f.locator('.zcplay:not([data-state=playing])').waitFor()
      if(i===2){
        assert.equal(await score(),'1/5')
        await input(f,touch,'[data-target="3"]')
        const revised=await save(p,f,touch,'#download',label+'-revision')
        assert.equal(revised.point,null);assert.deepEqual(revised.config,{...file.config,target:3})
        const q=await open(w,h,revised.url)
        await q.waitForSelector('[data-start]')
        assert.equal((await q.innerText('[data-score]')).replace(/\s/g,''),'0/3')
        await input(q,touch,'[data-target="7"]')
        const next=await save(q,q,touch,'#download',label+'-next')
        assert.equal(next.point,null);assert.deepEqual(next.config,{...file.config,target:7})
        await q.close()
        const r=await open(w,h,next.url)
        await r.waitForSelector('[data-start]')
        assert.equal((await r.innerText('[data-score]')).replace(/\s/g,''),'0/7')
        await check(r);await r.close()
        report.friends.push({w,received:3,next:7,revision:revised.sha,another:next.sha})
      }
      await input(p,touch,'#back')
      report.runs.push({w,n:e.n,sample,post:e.end,opened:e.score,retained:true})
      console.log('OK',w,e.n,'real clip, cue, download, play, return',i===2?'1/5, new receiver 0/3 → 0/7':'')
    }
    await p.close()
  }
  assert.deepEqual(report.external,[]);assert.deepEqual(errors,[])
  report.pass=true
}finally{
  await browser.close()
  await writeFile(files('verified.json'),JSON.stringify(report,null,2)+'\n')
}
