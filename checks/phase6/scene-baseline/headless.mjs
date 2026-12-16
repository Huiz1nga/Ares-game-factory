import {spawn} from 'node:child_process'
import {mkdtempSync,writeFileSync,realpathSync,rmSync,existsSync} from 'node:fs'
import {join,basename,dirname,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {local,dir,scene,finish,runtime,source} from './sources.mjs'
import {instrument,evaluate} from './browser.mjs'
import {spec} from './spec.mjs'
const chrome=join(process.env.ProgramFiles,'Google','Chrome','Application','chrome.exe')
const json=x=>JSON.stringify(x).replaceAll('<','\\u003c')
export function program(side,engine){
  const art=source(side,finish)
  const t=source(side,runtime)
  const game=source(side,scene(engine))
  const needle='const guard=layered===true?protect(config):null'
  // Disable only the guard in a disposable, second closure. No change to world or brush selection.
  const bypass=!art.includes('function protect(')?'decorate':
    art.split(needle).length===2?'(function(){'+art.replace(needle,'const guard=null')+'\nreturn decorate})()':'null'
  return 'const env=(()=>{'+art+'\nconst noGuard='+bypass+';\n'+
    'const factory=(()=>{'+game+'\nreturn createScene})();\n'+
    'const runtime=(()=>{let time=0,frame;const performance={now:()=>time},requestAnimationFrame=f=>(frame=f,1),cancelAnimationFrame=()=>{frame=null};\n'+t+
    '\nreturn {mountPlayer,clockRate,advanceClock,tick(){if(!frame)throw Error("missing clock");time+=1000/60;frame(time)}}})();\n'+
    'return {decorate,noGuard,factory,runtime}})();\n'
}
export function measurement(side,engine,geometry,selected,settings=spec){
  return program(side,engine)+geometry+'\n'+instrument.toString()+'\nreturn ('+evaluate.toString()+
    ')(env,'+json(settings)+','+json(engine)+',{measure,sampler,visualDifference},'+json(selected)+',true)'
}
export function browser(code,timeout=180000){
  assert.ok(existsSync(chrome),'需要本机 Chrome')
  const scratch=dir(join(local,'isolated'))
  const job=mkdtempSync(join(scratch,'scene-'))
  const file=join(job,'bench.html')
  writeFileSync(file,'<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; connect-src \'none\'"><body><script>try{const data=(()=>{\n'+code+
    '\n})();document.body.textContent=JSON.stringify({data})}catch(e){document.body.textContent=JSON.stringify({failure:String(e.message).slice(0,150)})}</script>')
  const args=['--headless=new','--disable-gpu','--disable-sync','--disable-pings','--disable-component-update',
    '--disable-background-networking','--no-first-run','--no-default-browser-check','--disable-extensions','--disable-breakpad',
    '--renderer-process-limit=1','--user-data-dir='+join(job,'browser'),'--host-resolver-rules=MAP * ~NOTFOUND',
    '--screenshot='+join(job,'capture.png'),'--dump-dom',pathToFileURL(file).href]
  return new Promise((accept,reject)=>{
    const proc=spawn(chrome,args,{cwd:job,windowsHide:true,timeout,stdio:['ignore','pipe','ignore'],
      env:{SystemRoot:process.env.SystemRoot,TMP:job,TEMP:job,LOCALAPPDATA:job,APPDATA:job,USERPROFILE:job}})
    let result='',overflow=false
    proc.stdout.setEncoding('utf8')
    proc.stdout.on('data',q=>{if(result.length<32*1024*1024)result+=q;else overflow=true})
    proc.on('error',reject)
    proc.on('close',status=>{
      try{
        assert.ok(status===0&&!overflow,'renderer exit or output limit')
        const data=result.match(/<body>([^<]+)<\/body>/)?.[1]
        assert.ok(data&&existsSync(join(job,'capture.png')),'renderer returned no result')
        const obj=JSON.parse(data.replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&'))
        if(obj.failure)throw Error(obj.failure)
        accept(obj.data)
      }catch(e){reject(e)}
      finally{
        if(realpathSync(job)===resolve(job)&&dirname(job)===scratch&&/^scene-[a-z0-9]+$/i.test(basename(job))){
          try{rmSync(job,{recursive:true,maxRetries:4,retryDelay:200})}catch{console.warn('临时浏览器占用，保留该隔离目录。')}
        }
      }
    })
  })
}

