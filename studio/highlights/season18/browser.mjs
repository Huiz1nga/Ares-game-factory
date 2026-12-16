// 一次性本地 Chrome，调试管道只连子进程。只打开空白画布，场景源码直接从管道送入，无监听端口。
import {spawn} from 'node:child_process'
import {join,resolve,dirname,basename} from 'node:path'
import {fileURLToPath} from 'node:url'
import {existsSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs'
import {once} from 'node:events'
import assert from 'node:assert/strict'
export const dir=fileURLToPath(new URL('./',import.meta.url))
const delay=t=>new Promise(r=>setTimeout(r,t))
export async function isolated(run){
  mkdirSync(dir,{recursive:true})
  const profile=mkdtempSync(join(dir,'chrome-'))
  const chrome=process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'
  assert.ok(existsSync(chrome),'请设置 CHROME_PATH')
  const child=spawn(chrome,['--headless=new','--remote-debugging-pipe','--user-data-dir='+profile,'--no-first-run','--no-default-browser-check',
    '--disable-extensions','--disable-sync','--disable-gpu','--disable-background-networking','--disable-component-update','about:blank'],
    {windowsHide:true,env:{...process.env,TMP:profile,TEMP:profile},stdio:['ignore','ignore','ignore','pipe','pipe']})
  const pending=new Map(),errors=[]
  let seq=0,sessionId,localRoute
  function request(method,params={},target=sessionId){
    return new Promise((res,rej)=>{
      const id=++seq
      const timer=setTimeout(()=>{pending.delete(id);rej(Error('超时 '+method))},60000)
      pending.set(id,{res,rej,timer})
      child.stdio[3].write(JSON.stringify({id,method,params,sessionId:target||undefined})+'\0')
    })
  }
  function message(msg){
    if(msg.id){
      const p=pending.get(msg.id)
      if(!p)return
      pending.delete(msg.id);clearTimeout(p.timer)
      if(msg.error)p.rej(Error(msg.error.message))
      else p.res(msg.result)
    }else if(msg.method==='Fetch.requestPaused'&&localRoute){
      localRoute(msg.params).catch(e=>{
        if(!/Invalid InterceptionId|Invalid interception/i.test(e.message))errors.push(e.message)
        request('Fetch.failRequest',{requestId:msg.params.requestId,errorReason:'Aborted'}).catch(()=>{})
      })
    }else if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params.exceptionDetails.exception?.description||msg.params.exceptionDetails.text)
  }
  let chunks=[]
  child.stdio[4].on('data',bytes=>{
    let start=0,end
    while((end=bytes.indexOf(0,start))>=0){
      chunks.push(bytes.subarray(start,end));message(JSON.parse(Buffer.concat(chunks).toString()));chunks=[];start=end+1
    }
    if(start<bytes.length)chunks.push(bytes.subarray(start))
  })
  child.on('exit',()=>{for(const p of pending.values()){clearTimeout(p.timer);p.rej(Error('浏览器提前关闭'))}})
  async function evaluate(fn,arg){
    const result=await request('Runtime.evaluate',{expression:'('+fn.toString()+')('+JSON.stringify(arg)+')',awaitPromise:true,returnByValue:true,userGesture:true})
    if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text)
    return result.result.value
  }
  try{
    const {product}=await request('Browser.getVersion')
    const {targetInfos}=await request('Target.getTargets')
    const {targetId}=targetInfos.find(t=>t.type==='page'&&t.url==='about:blank')||{}
    assert.ok(targetId,'没有可用的临时空白画布')
    ;({sessionId}=await request('Target.attachToTarget',{targetId,flatten:true}))
    await request('Page.enable')
    await request('Runtime.enable')
    async function open(hash=''){
      assert.ok(!hash||/^clip-\d+$/.test(hash))
      const url=new URL('./index.html',import.meta.url)
      url.hash=hash
      const page=await request('Page.navigate',{url:url.href})
      if(page.errorText)throw Error(page.errorText)
    }
    const route=async fn=>{localRoute=fn;await request('Fetch.enable',{patterns:[{urlPattern:'*'}]})}
    const result=await run({evaluate,product,open,request,route})
    assert.deepEqual(errors,[])
    return result
  }finally{
    try{await request('Browser.close',{},null)}catch{}
    if(child.exitCode===null)await Promise.race([once(child,'exit'),delay(1800)])
    if(child.exitCode===null)child.kill()
    if(resolve(dirname(profile))===resolve(dir)&&/^chrome-[A-Za-z0-9]+$/.test(basename(profile))){
      try{rmSync(profile,{recursive:true,maxRetries:5,retryDelay:100})}catch{console.warn('缓存仍被占用',basename(profile))}
    }
  }
}
