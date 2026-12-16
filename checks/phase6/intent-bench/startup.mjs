// Read-only local startup probe, isolated from the locked study and the user's browser.
import {isolated,origin,scratch,loc} from './common.mjs'
import {writeFileSync} from 'node:fs'
const browser=await isolated()
const trace={when:new Date().toISOString(),failed:[],console:[]}
try{
  const ctx=await browser.newContext({serviceWorkers:'block',viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  const page=await ctx.newPage()
  await ctx.route('**/*',r=>{
    const u=new URL(r.request().url())
    if(u.origin===origin&&r.request().method()==='GET'&&/^\/(?:studio|library|production|fusion|media|research|covers|api|lab)\//.test(u.pathname))return r.continue()
    return r.abort()
  })
  page.on('requestfailed',r=>trace.failed.push([new URL(r.url()).pathname,r.failure()?.errorText]))
  page.on('response',r=>{if(!r.ok())trace.failed.push([new URL(r.url()).pathname,r.status()])})
  page.on('pageerror',e=>trace.console.push(e.message.slice(0,140)))
  page.on('console',e=>{if(e.type()==='error')trace.console.push(e.text().slice(0,140))})
  await page.goto(origin+'/studio/forge/',{waitUntil:'domcontentloaded',timeout:15000})
  await page.waitForTimeout(1350)
  trace.page=await page.evaluate(()=>({
    preview:document.querySelector('#name')?.innerText,
    canvas:document.querySelectorAll('#player canvas').length,
    ready:typeof document.querySelector('#idea').onclick==='function',
    notice:document.querySelector('#notice')?.innerText
  }))
  const idea=page.locator('#idea')
  async function at(){
    return idea.evaluate(e=>{
      const r=e.getBoundingClientRect(),x=Math.round(r.x+r.width/2),y=Math.round(r.y+r.height/2),t=document.elementFromPoint(x,y)
      return {x,y,hit:e.contains(t),covered:t?.outerHTML?.slice(0,160),bounds:[r.left,r.right],scroll:e.parentElement.scrollLeft,scrollSize:e.parentElement.scrollWidth}
    })
  }
  if(trace.page.ready){
    trace.before=await at()
    await idea.scrollIntoViewIfNeeded()
    trace.after=await at()
    await page.waitForTimeout(500)
    trace.settled=await at()
    await page.screenshot({path:loc('evidence/startup.jpg'),quality:85})
    if(!trace.settled.hit){
      await idea.evaluate(e=>e.scrollIntoView({block:'nearest',inline:'center',behavior:'instant'}))
      await page.waitForTimeout(320)
      trace.center=await at()
    }
  }
  await ctx.close()
}finally{
  writeFileSync(scratch+'startup-'+Date.now()+'.json',JSON.stringify(trace,null,2))
  console.log(trace)
  await browser.close()
}
