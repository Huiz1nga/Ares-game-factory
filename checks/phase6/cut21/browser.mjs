import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {decodeReturn} from '../../../studio/highlights/portable/return.mjs'
import {virtualClock} from '../../phase5c/playback.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
export const pathOf=f=>pathToFileURL(resolve(f)).href
export const sha=s=>createHash('sha256').update(s).digest('hex')
export const local=process.env.ZC_BASE||'http://127.0.0.1:47361'
export async function harness(dir){
  mkdirSync(dir,{recursive:true})
  const browser=await chromium.launch({executablePath:process.env.GAME_CHROME,headless:true})
  const path=f=>join(dir,f)
  const report={human:0,realMobileDevices:0,synthetic:true,browser:browser.version(),errors:[],outbound:[],offlineRequests:0,files:[],checks:[]}
  const save=(f,data)=>writeFileSync(path(f),data)
  let last
  async function open(href,width=390,height=844,clock=true,motion='reduce'){
    const offline=href.startsWith('file:')
    const p=await browser.newPage({viewport:{width,height},offline,hasTouch:width<600,isMobile:width<600,deviceScaleFactor:1,
      acceptDownloads:true,serviceWorkers:'block',reducedMotion:motion})
    p.on('pageerror',err=>report.errors.push(String(err).slice(0,210)))
    p.on('request',q=>{if(/^https?:/.test(q.url())){
      if(offline)report.offlineRequests++
      if(new URL(q.url()).origin!==new URL(local).origin)report.outbound.push(q.url().slice(0,140))
    }})
    await p.route(/^https?:/,route=>!offline&&new URL(route.request().url()).origin===new URL(local).origin?route.continue():route.abort())
    p.setDefaultTimeout(9000)
    if(clock)await p.addInitScript(virtualClock)
    last=p
    await p.goto(href,{waitUntil:'domcontentloaded'})
    return p
  }
  async function capture(p,s,f){
    const [d]=await Promise.all([p.waitForEvent('download'),p.locator(s).click()])
    await d.saveAs(path(f))
    const raw=readFileSync(path(f),'utf8'),game=decodeReturn(raw)
    const rec={file:f,source:d.suggestedFilename(),sha:sha(raw),bytes:Buffer.byteLength(raw),
      point:game.point?.end||null,task:game.ticket?.key||null,take:game.take?.end||null}
    assert(!game.discarded)
    report.files.push(rec)
    return {...game,url:pathOf(path(f)),raw}
  }
  async function load(p,file){
    await p.locator('#receive:enabled').waitFor({state:'attached'})
    await p.locator('#file').setInputFiles(file)
  }
  async function shot(p,f,sel){
    const dest=(sel?p.locator(sel):p)
    await dest.screenshot({type:'jpeg',quality:92,path:path(f+'.jpg'),animations:'disabled',timeout:5500})
  }
  async function fit(p,selector){
    const faults=await p.evaluate(sel=>{
      const w=document.documentElement.clientWidth,doc=document.documentElement
      const scope=document.querySelector(sel)
      const errors=doc.scrollWidth>w+1?['root '+doc.scrollWidth+'/'+w]:[]
      if(!scope)return [sel+' missing']
      if(scope.scrollWidth>scope.clientWidth+1)errors.push(sel+' '+scope.scrollWidth+'/'+scope.clientWidth)
      for(const node of scope.querySelectorAll('button,input,canvas')){
        const r=node.getBoundingClientRect()
        if(!r.width||!r.height)continue
        if(r.left< -1||r.right>w+1)errors.push([node.textContent||node.tagName,r.x,r.right])
      }
      return errors
    },selector)
    assert.deepEqual(faults,[],selector+' '+JSON.stringify(faults))
  }
  async function close(err){
    if(err)try{await shot(last,'failed')}catch{}
    await browser.close()
    save('report.json',JSON.stringify(report,null,2)+'\n')
    assert.deepEqual(report.errors,[])
    assert.deepEqual(report.outbound,[])
    assert.equal(report.offlineRequests,0)
    if(err)throw err
    console.log('verified',report.checks.length,report.files.length,'downloads',dir)
  }
  return {open,capture,load,fit,close,shot,report,path,save}
}
export function act({schedule,selector='.zcplay',start=true}){
  const game=document.querySelector(selector)
  const controls=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space']
  if(start)game.querySelector('[data-start]').click()
  let last=0
  const press=m=>{
    for(let i=0;i<5;i++)if((m^last)&(1<<i))window.dispatchEvent(new KeyboardEvent(m&(1<<i)?'keydown':'keyup',{code:controls[i],bubbles:true}))
    last=m
  }
  for(const [m,,ms] of schedule){press(m);window.advanceDisplay(ms)}
  press(0)
  return {score:game.querySelector('[data-score]').textContent,state:game.dataset.state}
}
export function frames(n){
  for(let i=0;i<n;i++)window.advanceDisplay(1000/60)
}
