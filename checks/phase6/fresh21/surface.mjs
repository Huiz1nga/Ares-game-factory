import {packagePath,digest} from '../fresh20/browser.mjs'
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {fileURLToPath,pathToFileURL} from 'node:url'
const base=path.dirname(fileURLToPath(import.meta.url))
const bundle=path.resolve(base,'../../../output/交付/第20轮')
const entries={start:path.join(bundle,'先看这里.html'),pick:path.join(bundle,'挑玩法与接力/index.html')}
export async function visit(name){
  if(!/^[a-z0-9-]+$/.test(name))throw Error('name')
  const out=path.join(base,name)
  fs.mkdirSync(out,{recursive:true})
  const tmp=fs.mkdtempSync(path.join(out,'pw-'))
  for(const k of ['TMPDIR','TEMP','TMP'])process.env[k]=tmp
  const {chromium}=createRequire(import.meta.url)(packagePath())
  const executablePath=[process.env.GAME_CHROME,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',chromium.executablePath()].find(x=>x&&fs.existsSync(x))
  const browser=await chromium.launch({headless:true,executablePath,downloadsPath:tmp,args:['--disable-background-networking','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']})
  const audit={entries:Object.fromEntries(Object.entries(entries).map(([k,v])=>[k,digest(v)])),version:browser.version(),contexts:[],files:[],events:[],faults:[],blocked:[],dialogs:[]}
  let p,ctx,mobile,n=0,decision='dismiss'
  const pause=ms=>p.waitForTimeout(ms)
  const local=f=>path.join(out,f)
  const write=()=>fs.writeFileSync(local('observations.json'),JSON.stringify(audit,null,2)+'\n')
  const go=async (file='start',m=true)=>{
    mobile=m
    if(!Object.hasOwn(entries,file)&&(!/^[a-z0-9-]+\.html$/.test(file)||!fs.existsSync(local(file))))throw Error('expected a downloaded file')
    ctx=await browser.newContext({viewport:m?{width:390,height:844}:{width:1366,height:850},isMobile:m,hasTouch:m,deviceScaleFactor:1,offline:true,acceptDownloads:true,locale:'zh-CN'})
    n++
    const i=n
    audit.contexts.push({n,file,offline:true,width:m?390:1366})
    ctx.setDefaultTimeout(4900)
    await ctx.route(/^https?:/i,r=>{
      const q=r.request()
      audit.blocked.push({i,method:q.method()});return r.abort()
    })
    ctx.on('page',page=>{
      page.on('pageerror',e=>audit.faults.push({i,message:e.message.slice(0,150)}))
      page.on('dialog',async d=>{
        audit.dialogs.push({i,message:d.message().slice(0,140),decision})
        if(decision==='accept')await d.accept()
        else await d.dismiss()
      })
    })
    p=await ctx.newPage()
    await p.goto(pathToFileURL(entries[file]||local(file)).href,{waitUntil:'domcontentloaded',timeout:17000})
    await pause(860)
  }
  const view=async()=>{await pause(950);p=ctx.pages().at(-1);await pause(410)}
  const read=()=>p.locator('body').innerText()
  const button=name=>p.getByRole('button',{name,exact:typeof name==='string'})
  const hit=async b=>{
    if(mobile)await b.tap()
    else await b.click()
    await pause(290)
  }
  const btn=async q=>{audit.events.push({n,button:String(q)});await hit(button(q))}
  const txt=async q=>{audit.events.push({n,text:String(q)});await hit(p.getByText(q,{exact:typeof q==='string'}).first())}
  const tap=async (x,y)=>{audit.events.push({n,x,y});if(mobile)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);await pause(300)}
  const keys=async(...keys)=>{audit.events.push({n,keys});for(const key of keys){await p.keyboard.press(key,{delay:76});await pause(180)}}
  const shot=async name=>{
    await p.screenshot({path:local(name+'.jpg'),quality:88,type:'jpeg'})
    const words=await read()
    audit.events.push({n,screen:path.basename(decodeURIComponent(new URL(p.url()).pathname)),photo:name+'.jpg',visible:words.split('\n').map(s=>s.trim()).filter(l=>l.length<120&&/试玩|目标|接力|收到|版本|改动|下载|起点|移除|留给|保留|完成|过关|接手|亲自|挑战|重试|重开|出题|^[0-9] \/ [0-9]$/.test(l)).slice(0,24)})
    write()
    return words
  }
  const dl=async (q,f)=>{
    if(!/^[a-z0-9-]+\.html$/.test(f)||fs.existsSync(local(f)))throw Error('new filename expected')
    const [d]=await Promise.all([p.waitForEvent('download',{timeout:7500}),btn(q)])
    await d.saveAs(local(f))
    audit.files.push({n,file:f,suggested:d.suggestedFilename(),sha256:digest(local(f))})
    write()
  }
  const close=async()=>{
    write()
    await browser.close()
    if(path.dirname(fs.realpathSync(tmp))===fs.realpathSync(out)&&path.basename(tmp).startsWith('pw-'))fs.rmSync(tmp,{force:true,recursive:true,maxRetries:3,retryDelay:240})
  }
  return {go,view,local,read,button,btn,txt,tap,keys,pause,shot,dl,write,close,audit,page:()=>p,dialogs:value=>{decision=value}}
}
