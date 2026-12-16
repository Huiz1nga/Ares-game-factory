// Check only that the user-initiated link opens an empty, local idea dialog. Never cast a personal vote.
import {pathToFileURL} from 'node:url'
import {isolated,point,loc,save,read,sha,origin} from './common.mjs'
import assert from 'node:assert/strict'
const browser=await isolated()
try{
  const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'zh-CN',serviceWorkers:'block'})
  const actions=[],blocked=[],navigations=[]
  await ctx.route('**/*',r=>{
    const request=r.request(),u=new URL(request.url())
    if(['blob:','file:','data:'].includes(u.protocol))return r.continue()
    if(request.isNavigationRequest())navigations.push(u.href)
    if(request.method()==='GET'&&u.origin===origin&&(/^\/(studio|library|media|covers|production|lab|research|fusion)\//.test(u.pathname)||u.pathname==='/api/forge/ideas'))return r.continue()
    blocked.push(request.method());return r.abort()
  })
  const page=await ctx.newPage()
  await page.goto(pathToFileURL(loc('offline.html')).href)
  const tap=async sel=>actions.push(await point(page.locator(sel),true))
  await tap('#self')
  await tap('#menu')
  await tap('#own')
  await page.locator('#custom').fill('测试占位，链接不得携带正文')
  await page.screenshot({path:loc('evidence/hand-offer.jpg'),quality:85})
  const [pop]=await Promise.all([ctx.waitForEvent('page',{timeout:7000}),tap('#openStudio')])
  await pop.locator('#brief[open] #words').waitFor({timeout:11000})
  const info=await pop.evaluate(()=>({location:location.pathname,empty:document.querySelector('#words').value==='',referrer:document.referrer,hasOpener:!!window.opener}))
  await pop.waitForTimeout(230)
  await pop.screenshot({path:loc('evidence/hand-received.jpg'),quality:85})
  assert.deepEqual(info,{location:'/studio/forge/',empty:true,referrer:'',hasOpener:false})
  assert.deepEqual(blocked,[])
  assert.deepEqual(navigations,[origin+'/studio/forge/?idea=1'])
  assert.equal(await page.locator('#total').innerText(),'0')
  const data={browser:browser.version(),offlineHash:sha(read('offline.html')),actions,navigations,info,blocked,personalCount:0}
  save('handoff.json',data)
  console.log(data)
  await ctx.close()
}finally{await browser.close()}
