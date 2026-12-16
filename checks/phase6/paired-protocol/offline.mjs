import {readFileSync,writeFileSync,realpathSync,lstatSync,mkdtempSync,rmSync,existsSync} from 'node:fs'
import {join,dirname,resolve,basename} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {spawn} from 'node:child_process'
import assert from 'node:assert/strict'
import {registry} from './register.mjs'
export const here=dirname(fileURLToPath(import.meta.url))
const root=resolve(here,'../../..')
export const hash=b=>createHash('sha256').update(b).digest('hex')
export function read(name){
  const p=join(here,name)
  assert.ok(/^[a-z0-9-]+\.mjs$/.test(name)&&realpathSync(p)===p&&lstatSync(p).isFile())
  return readFileSync(p,'utf8')
}
export function production(name){
  const accepted=['studio/forge/runtime.mjs','studio/forge/finish.mjs','studio/forge/arrange.mjs',
    'studio/forge/all.mjs','fusion/weave/components.mjs',...Object.keys(registry).map(engine=>'production/forge/'+engine+'/index.mjs')]
  assert.ok(accepted.includes(name))
  const p=join(root,name)
  assert.ok(lstatSync(p).isFile()&&realpathSync(p)===p)
  return readFileSync(p,'utf8')
}
export function snapshot(){
  const files=['studio/forge/runtime.mjs','studio/forge/finish.mjs','studio/forge/arrange.mjs',
    'studio/forge/all.mjs','fusion/weave/components.mjs',...Object.keys(registry).map(e=>'production/forge/'+e+'/index.mjs')]
  return Object.fromEntries(files.map(name=>[name,production(name)]))
}
export const digests=files=>Object.fromEntries(Object.entries(files).map(([k,v])=>[k,hash(v)]))
function inline(src){
  assert.ok(!/\bimport\s*[\s({]|fetch\s*\(|XMLHttpRequest|WebSocket|<\/script|eval\s*\(|sendBeacon|window\.open|new\s+Worker/i.test(src))
  return src.replace(/\bexport (?=(function|const) )/g,'')
}
export function bind(files,engine){
  assert.ok(Object.hasOwn(registry,engine))
  return 'const app=(()=>{const factory=(()=>{'+inline(files['production/forge/'+engine+'/index.mjs'])+'\nreturn createScene})();\n'+
    inline(files['studio/forge/finish.mjs'])+'\nconst host=(()=>{let now=0,callback;const navigator={getGamepads:()=>[]},performance={now:()=>now},requestAnimationFrame=f=>(callback=f,1),cancelAnimationFrame=()=>callback=null;\n'+
    inline(files['studio/forge/runtime.mjs'])+'\nreturn {mountPlayer,clockRate,advanceClock,next(){now+=1000/60;callback(now)}}})();\n'+
    'return {factory:decorate(factory),...host}})();\n'
}
export const js=v=>JSON.stringify(v).replaceAll('<','\\u003c')
export async function browser(code){
  const chrome=join(process.env.ProgramFiles,'Google/Chrome/Application/chrome.exe')
  assert.ok(existsSync(chrome)&&realpathSync(here)===here&&!/<\/script/i.test(code))
  const scratch=mkdtempSync(join(here,'render-'))
  const page=join(scratch,'open.html')
  try{
    writeFileSync(page,'<!doctype html><meta charset=utf-8><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; connect-src \'none\'"><body><script>try{document.body.textContent=JSON.stringify({value:(()=>{\\n'.replace('\\n','\n')+code+
      '\n})()})}catch(e){document.body.textContent=JSON.stringify({error:String(e.message).slice(0,140)})}</script>')
    const args=['--headless=new','--disable-background-networking','--disable-gpu','--disable-sync','--disable-component-update',
      '--disable-extensions','--disable-breakpad','--no-first-run','--no-default-browser-check','--disable-pings','--renderer-process-limit=1',
      '--host-resolver-rules=MAP * ~NOTFOUND','--user-data-dir='+join(scratch,'user'),'--screenshot='+join(scratch,'capture.png'),'--dump-dom',pathToFileURL(page).href]
    const output=await new Promise((resolve,reject)=>{
      const child=spawn(chrome,args,{cwd:scratch,timeout:150000,windowsHide:true,stdio:['ignore','pipe','ignore'],
        env:{SystemRoot:process.env.SystemRoot,USERPROFILE:scratch,LOCALAPPDATA:scratch,APPDATA:scratch,TMP:scratch,TEMP:scratch}})
      let value='',overflow=false
      child.stdout.setEncoding('utf8')
      child.stdout.on('data',part=>{if(value.length<4e6)value+=part;else overflow=true})
      child.on('error',reject)
      child.on('close',code=>code||code===null||overflow?reject(Error('renderer terminated')):resolve(value))
    })
    const text=output.match(/<body>([^<]+)<\/body>/)?.[1]
    assert.ok(text&&existsSync(join(scratch,'capture.png')),'missing render')
    const row=JSON.parse(text.replaceAll('&gt;','>').replaceAll('&lt;','<').replaceAll('&amp;','&'))
    if(row.error)throw Error(row.error)
    return row.value
  }finally{
    assert.ok(realpathSync(scratch)===scratch&&dirname(scratch)===here&&/^render-[a-z0-9]+$/i.test(basename(scratch)))
    rmSync(scratch,{recursive:true,maxRetries:5,retryDelay:220})
  }
}
