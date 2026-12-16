// 隔离 Chrome，匿名管道。本机内联公共播放器、真实组件和候选提示。无 HTTP 服务。
import {spawn} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import {mkdir,mkdtemp,realpath,rm} from 'node:fs/promises'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {openingPrompt} from './index.mjs'
const source=ref=>readFileSync(new URL(ref,import.meta.url),'utf8')
const data=(txt,type='text/javascript')=>'data:'+type+';base64,'+Buffer.from(txt).toString('base64')
const runtime=source('../../../../studio/forge/runtime.mjs')
const css=source('../../../../studio/forge/player.css')
const component=data(source('../index.mjs'))
const author=data(source('./index.mjs').replace("'../adapter.mjs'",JSON.stringify(data(source('../adapter.mjs')))))
const player=data(runtime),prompts=data('export '+openingPrompt.toString())
function mount(config,createScene,mountPlayer,guide,opening){
  let now=1000,id=0,frames=new Map()
  Object.defineProperty(performance,'now',{value:()=>now})
  window.requestAnimationFrame=f=>{frames.set(++id,f);return id}
  window.cancelAnimationFrame=k=>frames.delete(k)
  window.advance=n=>{
    for(let i=0;i<n;i+=5){
      const q=frames
      frames=new Map()
      now+=Math.min(5,n-i)*1000/60
      for(const cb of q.values())cb(now)
    }
  }
  const game=mountPlayer(document.getElementById('box'),createScene,config,guide.createGestures,null,opening)
  const find=q=>document.querySelector(q)
  window.state=()=>{
    const s=game.snapshot(),p=guide.livePrompt(config,s)
    return {mode:s.mode,score:s.score,tick:s.tick,active:s.active,phase:s.phase,pattern:s.pattern,
      opening:find('.zc-opening').hidden?'':find('.zc-opening').textContent,card:opening(config,s),guide:p,travel:s.travel,
      x:s.actors[0].x,platforms:s.platforms,
      overflow:document.documentElement.scrollWidth>innerWidth}
  }
  window.aim=()=>{
    for(let i=0;i<180;i++){
      const s=game.snapshot()
      if(Math.abs(s.landing-s.center)<=s.window*.44)return
      advance(1)
    }
    throw Error('未看到金心')
  }
}
const html=c=>data(`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none';script-src 'unsafe-inline' data:;style-src 'unsafe-inline';connect-src 'none'">
<style>body{margin:0;background:#102236;color:#fff}main{margin:auto;width:min(96vw,960px)}${css}</style>
<main id=box></main><script type=module>
import {createScene} from "${component}"
import {mountPlayer} from "${player}"
import * as guide from "${author}"
import {openingPrompt} from "${prompts}"
;${'('+mount.toString()+')'}(${JSON.stringify(c)},createScene,mountPlayer,guide,openingPrompt)
</script>`,'text/html')
const temp=fileURLToPath(new URL('../../../../.local/ac-relay-author/',import.meta.url))
await mkdir(temp,{recursive:true})
const base=await realpath(temp),profile=await mkdtemp(join(base,'chrome-'))
assert.equal(dirname(await realpath(profile)),base)
const chrome=spawn(process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless','--mute-audio','--disable-background-networking','--disable-component-update','--no-first-run',
  '--disable-default-apps','--disable-extensions','--disable-sync','--disable-gpu','--no-default-browser-check',
  '--remote-debugging-pipe','--host-resolver-rules=MAP * ~NOTFOUND','--user-data-dir='+profile,'about:blank'
],{cwd:profile,windowsHide:true,stdio:['ignore','ignore','ignore','pipe','pipe'],env:{...process.env,TEMP:profile,TMP:profile}})
const exit=new Promise(resolve=>{chrome.once('exit',resolve);chrome.once('error',resolve)})
let id=0,sessionId,stream=''
const pending=new Map(),errors=[],rows=[]
chrome.stdio[4].setEncoding('utf8').on('data',chunk=>{
  stream+=chunk
  for(let cut;(cut=stream.indexOf('\0'))!==-1;){
    const msg=JSON.parse(stream.slice(0,cut))
    stream=stream.slice(cut+1)
    if(msg.id){pending.get(msg.id)?.(msg);pending.delete(msg.id)}
    if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params.exceptionDetails.text)
    if(msg.method==='Network.requestWillBeSent'&&/^https?:/.test(msg.params.request.url))errors.push('外部请求')
  }
})
function call(method,params={}){
  return new Promise((resolve,reject)=>{
    const k=++id,timer=setTimeout(()=>reject(Error(method+' 超时')),15000)
    pending.set(k,m=>{clearTimeout(timer);if(m.error)reject(Error(m.error.message));else resolve(m.result)})
    chrome.stdio[3].write(JSON.stringify({id:k,method,params,sessionId})+'\0')
  })
}
async function js(expression){
  const r=await call('Runtime.evaluate',{expression,returnByValue:true})
  if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description?.slice(0,210)||r.exceptionDetails.text)
  return r.result.value
}
const state=()=>js('state()')
const tick=n=>js('advance('+n+')')
const click=attr=>js('document.querySelector("[data-'+attr+']").click()')
async function key(code){
  await call('Input.dispatchKeyEvent',{type:'rawKeyDown',code,key:code==='Space'?' ':code})
  await tick(1)
  await call('Input.dispatchKeyEvent',{type:'keyUp',code,key:code==='Space'?' ':code})
}
async function tap(x,y){
  const point=await js('(()=>{const r=document.querySelector("canvas").getBoundingClientRect();return {x:r.x+r.width*'+x+'/960,y:r.y+r.height*'+y+'/540}})()')
  await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]})
  await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
}
try{
  const {targetId}=await call('Target.createTarget',{url:'about:blank'})
  sessionId=(await call('Target.attachToTarget',{targetId,flatten:true})).sessionId
  for(const name of ['Runtime','Page','Network'])await call(name+'.enable')
  for(const finger of [false,true]){
    await call('Emulation.setDeviceMetricsOverride',{width:finger?352:1100,height:finger?720:880,deviceScaleFactor:1,mobile:finger})
    if(finger)await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1})
    for(const pattern of ['sweep','switch','pulse']){
      const c={engine:'relay',pattern,seed:7,target:5,feel:'flow',world:'ink',difficulty:'normal'}
      const url=html(c)
      await call('Page.navigate',{url})
      for(let i=0;i<80;i++){
        if(await js('!!window.state&&state().pattern==="'+pattern+'"'))break
        await new Promise(r=>setTimeout(r,40))
      }
      const origin=await state()
      assert.equal(origin.mode,'ready')
      assert.equal(origin.opening,Object.values(origin.card).join(''))
      assert.equal(origin.overflow,false)
      await click('start')
      if(pattern==='pulse'){
        await tick(300)
        const idle=await state()
        assert.equal(idle.opening,origin.opening)
        assert.notEqual(idle.active,origin.active)
        assert.doesNotMatch(idle.opening,/阿栗|团团/)
        assert.match(idle.guide.question,idle.active?/团团/:/阿栗/)
        await click('reset')
      }
      let swaps=0,n=0
      for(;n<26;n++){
        const before=await state()
        if(before.score)break
        const line=before.guide?.check
        assert.ok(line,JSON.stringify(before))
        if(pattern==='pulse')await js('aim()')
        const action=line.includes('空格')
        if(finger){
          if(action)await tap(pattern==='pulse'?480:before.x,pattern==='pulse'?300:264)
          else{
            const [,lane,no]=line.match(/点([上下])排第(\d)岛/)
            const {x,y}=before.platforms[+(lane==='下')][Number(no)-1]
            await tap(x,y)
          }
        }else{
          const arrow=line.match(/按([←→↑↓])/)?.[1]
          await key(action?'Space':({'←':'ArrowLeft','→':'ArrowRight','↑':'ArrowUp','↓':'ArrowDown'})[arrow])
        }
        await tick(pattern==='pulse'?11:finger?92:27)
        const after=await state()
        assert.equal(after.opening,'')
        assert.equal(after.overflow,false)
        if(after.active!==before.active)swaps++
      }
      const end=await state()
      assert.equal(end.score,1)
      assert.ok(swaps>0)
      await click('reset')
      const retry=await state()
      assert.equal(retry.opening,origin.opening)
      assert.equal(retry.tick,0)
      assert.equal(retry.score,0)
      assert.equal(retry.mode,'playing')
      rows.push({pattern,input:finger?'单指':'键盘',first:origin.guide.check,actions:n,swaps,score:end.score,reset:retry.tick})
    }
  }
  assert.deepEqual(errors,[])
  console.table(rows)
  const file=new URL('browser.json',import.meta.url)
  if(process.argv.includes('--record'))writeFileSync(file,JSON.stringify(rows,null,2)+'\n',{flag:'wx'})
  if(!process.argv.includes('--dry'))assert.deepEqual(JSON.parse(readFileSync(file,'utf8')),rows)
}finally{
  sessionId=undefined
  if(chrome.exitCode===null)try{await call('Browser.close')}catch{chrome.kill()}
  await exit
  assert.equal(dirname(await realpath(profile)),base)
  await rm(profile,{recursive:true,maxRetries:3})
}
