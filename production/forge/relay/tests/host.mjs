// 本机隔离 Chrome，只开匿名管道。只允许 file: 文档及其内联脚本。
import {spawn} from 'node:child_process'
import {mkdir,mkdtemp,realpath,rm} from 'node:fs/promises'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
export async function browser(test){
  const root=fileURLToPath(new URL('./tmp/',import.meta.url))
  await mkdir(root,{recursive:true})
  const base=await realpath(root)
  const profile=await mkdtemp(join(base,'relay-'))
  assert.equal(dirname(await realpath(profile)),base)
  const exe=process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'
  const flags=['--headless','--mute-audio','--disable-background-networking','--no-first-run','--disable-default-apps',
    '--disable-extensions','--disable-sync','--disable-gpu','--disable-component-update','--no-default-browser-check',
    '--remote-debugging-pipe','--host-resolver-rules=MAP * ~NOTFOUND','--user-data-dir='+profile,'about:blank']
  const proc=spawn(exe,flags,{cwd:profile,stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true,
    env:{...process.env,TEMP:profile,TMP:profile}})
  const exit=new Promise(resolve=>{proc.once('error',resolve);proc.once('exit',resolve)})
  let sessionId,serial=0,buf=''
  const pending=new Map(),exceptions=[]
  function call(method,params={}){
    return new Promise((resolve,reject)=>{
      const id=++serial
      const timer=setTimeout(()=>{pending.delete(id);reject(Error('Chrome 未返回 '+method))},20000)
      pending.set(id,m=>{clearTimeout(timer);if(m.error)reject(Error(m.error.message));else resolve(m.result)})
      proc.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0')
    })
  }
  proc.stdio[3].on('error',e=>exceptions.push(e.message))
  proc.stdio[4].setEncoding('utf8').on('data',chunk=>{
    buf+=chunk
    while(buf.includes('\0')){
      const i=buf.indexOf('\0'),m=JSON.parse(buf.slice(0,i))
      buf=buf.slice(i+1)
      if(m.id){pending.get(m.id)?.(m);pending.delete(m.id);continue}
      if(m.method==='Runtime.exceptionThrown')exceptions.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)
      if(m.method==='Network.requestWillBeSent'&&/^https?:/.test(m.params.request.url))exceptions.push('外部请求')
    }
  })
  async function js(expression){
    const out=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
    if(out.exceptionDetails)throw Error((out.exceptionDetails.exception?.description||out.exceptionDetails.text).slice(0,350))
    return out.result.value
  }
  try{
    const {targetId}=await call('Target.createTarget',{url:'about:blank'})
    sessionId=(await call('Target.attachToTarget',{targetId,flatten:true})).sessionId
    for(const name of ['Runtime','Page','Network'])await call(name+'.enable')
    await test({js,call})
    assert.deepEqual(exceptions,[])
  }finally{
    if(proc.exitCode===null){
      sessionId=undefined
      try{await call('Browser.close')}catch{if(proc.exitCode===null)proc.kill()}
    }
    await exit
    assert.equal(dirname(await realpath(profile)),base)
    await rm(profile,{recursive:true,maxRetries:3})
  }
}
