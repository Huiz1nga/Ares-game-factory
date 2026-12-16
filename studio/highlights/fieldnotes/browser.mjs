// 一次性本地 Chrome，调试管道只连子进程。页面请求由仓库文件直接应答，无监听端口。
import {spawn} from 'node:child_process'
import {join,resolve,dirname,basename,extname,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {existsSync,readFileSync,realpathSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs'
import {once} from 'node:events'
import assert from 'node:assert/strict'
export const dir=fileURLToPath(new URL('../../../.local/fieldnotes/',import.meta.url))
const root=realpathSync(fileURLToPath(new URL('../../../',import.meta.url))).replace(/[\\/]$/,'')
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json',
  '.jpg':'image/jpeg','.svg':'image/svg+xml','.png':'image/png','.mp4':'video/mp4','.webp':'image/webp','.woff2':'font/woff2'}
const host='http://127.0.0.1'
const delay=t=>new Promise(r=>setTimeout(r,t))
export async function isolated(run){
  mkdirSync(dir,{recursive:true})
  const profile=mkdtempSync(join(dir,'chrome-'))
  const chrome=process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'
  assert.ok(existsSync(chrome),'请设置 CHROME_PATH')
  const child=spawn(chrome,['--headless=new','--remote-debugging-pipe','--user-data-dir='+profile,'--no-first-run','--no-default-browser-check',
    '--disable-extensions','--disable-sync','--disable-gpu','--disable-background-networking','--disable-component-update','about:blank'],
    {windowsHide:true,env:{...process.env,TMP:profile,TEMP:profile},stdio:['ignore','ignore','ignore','pipe','pipe']})
  const pending=new Map(),errors=[],served=new Set()
  let seq=0,sessionId
  function request(method,params={},target=sessionId){
    return new Promise((res,rej)=>{
      const id=++seq
      const timer=setTimeout(()=>{pending.delete(id);rej(Error('超时 '+method))},60000)
      pending.set(id,{res,rej,timer})
      child.stdio[3].write(JSON.stringify({id,method,params,sessionId:target||undefined})+'\0')
    })
  }
  async function handle({requestId,request:r}){
    const u=new URL(r.url)
    const rel=decodeURIComponent(u.pathname).slice(1)+(u.pathname.endsWith('/')?'index.html':'')
    const fulfill=(code,type,b=Buffer.alloc(0),headers={})=>request('Fetch.fulfillRequest',{requestId,responseCode:code,body:b.toString('base64'),
      responseHeaders:Object.entries({'Content-Type':type,'Content-Length':String(b.length),...headers}).map(([name,value])=>({name,value}))})
    if(u.origin!==host||r.method!=='GET'){errors.push('非本地请求已拒绝');return request('Fetch.failRequest',{requestId,errorReason:'BlockedByClient'})}
    if(rel==='favicon.ico')return fulfill(204,'image/png')
    if(rel==='render.html')return fulfill(200,mime['.html'],Buffer.from('<!doctype html><meta charset="utf-8"><body style="margin:0">'))
    let file
    if(rel==='movie.mp4')file=join(dir,'fieldnotes.mp4')
    else{
      assert.ok(/^(studio|production|library|fusion|covers)\/[\w./-]+$/.test(rel)&&!/(^|\/)\.|audit|benchmark|first-draw/i.test(rel)&&mime[extname(rel)],'非页面资源 '+rel.split('/').slice(0,2).join('/')+' '+extname(rel))
      file=resolve(root,rel)
      if(rel==='covers/index.json'&&!existsSync(file))return fulfill(404,'text/plain')
      assert.ok(existsSync(file)&&realpathSync(file).startsWith(root+sep),'资源不可读 '+rel)
    }
    const bytes=readFileSync(file),type=mime[extname(file)]
    served.add(rel)
    const range=/^bytes=(\d+)-(\d*)$/.exec(r.headers.Range||r.headers.range||'')
    if(range){
      const from=Number(range[1]),to=Math.min(range[2]?Number(range[2]):bytes.length-1,bytes.length-1)
      return fulfill(206,type,bytes.subarray(from,to+1),{'Accept-Ranges':'bytes','Content-Range':'bytes '+from+'-'+to+'/'+bytes.length})
    }
    return fulfill(200,type,bytes)
  }
  function message(msg){
    if(msg.id){
      const p=pending.get(msg.id)
      if(!p)return
      pending.delete(msg.id);clearTimeout(p.timer)
      if(msg.error)p.rej(Error(msg.error.message))
      else p.res(msg.result)
    }else if(msg.method==='Fetch.requestPaused'){
      handle(msg.params).catch(e=>{
        if(!/Invalid InterceptionId|not found|Invalid interception/i.test(e.message))errors.push(e.message)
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
  async function wait(fn,arg){
    for(let i=0;i<300;i++){
      if(errors.length)throw Error(errors.join('\n'))
      try{if(await evaluate(fn,arg))return}catch(e){if(!/context|navigating/.test(e.message))throw e}
      await delay(50)
    }
    throw Error('页面超时 '+fn.toString().slice(0,130)+' '+await evaluate(()=>document.body?.innerText?.slice(0,240)))
  }
  async function go(path){
    assert.ok(path.startsWith('/')&&!path.startsWith('//'))
    const r=await request('Page.navigate',{url:host+path})
    if(r.errorText)throw Error(r.errorText)
    await wait(p=>location.pathname===p&&document.readyState!=='loading',new URL(path,host).pathname)
  }
  try{
    const {product}=await request('Browser.getVersion')
    const {targetId}=await request('Target.createTarget',{url:'about:blank'})
    ;({sessionId}=await request('Target.attachToTarget',{targetId,flatten:true}))
    await request('Page.enable')
    await request('Runtime.enable')
    await request('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true})
    await request('Fetch.enable',{patterns:[{urlPattern:'*'}]})
    const result=await run({go,evaluate,wait,request,product,served})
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
