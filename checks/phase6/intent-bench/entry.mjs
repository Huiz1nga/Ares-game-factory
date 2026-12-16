// Actual center tap in throw-away local contexts, no forced locator clicks.
import {isolated,origin,save,loc,sha} from './common.mjs'
import {existsSync,mkdirSync} from 'node:fs'
const out=existsSync(loc('entry.json'))?'../../../.local/intent-bench/entry-'+Date.now()+'/':''
mkdirSync(loc(out+'evidence'),{recursive:true})
console.log('Capture',loc(out||'./'))
const browser=await isolated()
const proof={at:new Date().toISOString(),cases:[]}
try{
  for(const width of [390,320,430,768]){
    const row={width,files:{}}
    const context=await browser.newContext({viewport:{width,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'})
    await context.route('**/*',r=>{
      const u=new URL(r.request().url())
      if(u.origin===origin&&r.request().method()==='GET'&&/^\/(?:studio|library|production|fusion|media|research|covers|api|lab)\//.test(u.pathname))return r.continue()
      return r.abort()
    })
    const page=await context.newPage()
    page.on('response',async r=>{
      const path=new URL(r.url()).pathname
      if(/^\/studio\/forge\/(app\.mjs|forge\.css)?$/.test(path))try{row.files[path]=sha(await r.body())}catch{}
    })
    await page.goto(origin+'/studio/forge/',{waitUntil:'domcontentloaded'})
    await page.locator('#player canvas').first().waitFor({timeout:6500})
    await page.waitForTimeout(260)
    row.layout=await page.evaluate(()=>{
      const el=document.querySelector('#idea'),b=el.getBoundingClientRect()
      const x=Math.round(b.left+b.width/2),y=Math.round(b.top+b.height/2)
      const info=s=>{const e=document.querySelector(s),cs=getComputedStyle(e);return [cs.display,cs.width,cs.flexWrap,cs.gridTemplateColumns]}
      window.addEventListener('click',e=>{window.clickTarget=e.target.closest('button')?.id},{once:true,capture:true})
      return {x,y,width:b.width,hit:document.elementFromPoint(x,y)?.closest('button')?.id,lead:info('.lead'),bar:info('.tools')}
    })
    await page.screenshot({path:loc(out+'evidence/entry-'+width+'.jpg'),quality:85})
    await page.touchscreen.tap(row.layout.x,row.layout.y)
    await page.waitForTimeout(200)
    row.result=await page.evaluate(()=>({clicked:window.clickTarget,opened:document.querySelector('#brief').open,notice:document.querySelector('#notice').innerText}))
    proof.cases.push(row)
    console.log(width,row.layout.width,row.layout.hit,row.result)
    await context.close()
  }
}finally{
  await browser.close()
  save(out+'entry.json',proof)
}
