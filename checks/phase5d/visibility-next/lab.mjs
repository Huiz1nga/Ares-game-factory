// Isolated Chrome, local modules only. The DevTools pipe never binds a port.
import {spawn} from 'node:child_process'
import {mkdtemp,rm,readFile,mkdir,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const here=fileURLToPath(new URL('../../../.local/visibility-next/',import.meta.url))
await mkdir(here,{recursive:true})
export const worlds=['ink','alpine','dusk','neon']
export const patterns=['sweep','switch','pulse']
export const games=['drive','jump','fly','traverse','survive','circuit','story','workshop','tactics','deck','collect','duel','pulse','stealth','quest','idle','sport','merge','settle','logic','dispatch','deduce','aim']
export const hash=b=>createHash('sha256').update(b).digest('hex')
export async function launch(callback){
const sources={}
async function uri(p){
  const bytes=await readFile(new URL(p,import.meta.url))
  sources[p]=hash(bytes)
  // Resolve the workbench's known relative demo dependency locally. Keep
  // separate hashes of the original module bytes before rewriting data URLs.
  let source=bytes.toString('utf8')
  if(p==='../../../studio/forge/lens/index.mjs'&&source.includes('../extra-controls/lens.mjs')){
    source=source.replace('../extra-controls/lens.mjs',await uri('../../../studio/forge/extra-controls/lens.mjs'))
  }
  return 'data:text/javascript;base64,'+Buffer.from(source).toString('base64')
}
// Build only an in-memory trial wrapper. Verify the inline copy exactly,
 // then replace the protected function and pass the optional snapshot reader.
const prev=(await readFile(new URL('../../../studio/forge/visibility.mjs',import.meta.url),'utf8')).replaceAll('\r','').replace('export function protect','function protect').trim()
const active=(await readFile(new URL('../../../studio/forge/finish.mjs',import.meta.url),'utf8')).replaceAll('\r','')
const next=await readFile(new URL('./visibility.mjs',import.meta.url))
sources.candidate=hash(next)
assert.equal(active.split(prev).length,2)
const candidate=active.replace(prev,()=>next.toString().replace('export function protect','function protect').trim())
  .replace('layered===true?protect(config):null',"layered===true?protect(config,()=>scene.snapshot()):null")
assert.ok(candidate.includes('protect(config,()=>scene.snapshot())'))
const r='data:text/javascript;base64,'+Buffer.from(candidate).toString('base64')
const profile=await mkdtemp(path.join(here,'profile-'))
const child=spawn(process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  ['--headless',...process.argv.includes('--cpu')?['--disable-gpu']:[],'--no-first-run','--disable-background-networking','--disable-extensions','--disable-sync',
    '--disable-component-update','--disable-default-apps','--no-default-browser-check','--remote-debugging-pipe',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--user-data-dir='+profile,'about:blank'],
  {cwd:here,windowsHide:true,env:{...process.env,TEMP:profile,TMP:profile},stdio:['ignore','ignore','ignore','pipe','pipe']})
const exit=new Promise(resolve=>{child.once('error',resolve);child.once('exit',resolve)})
const pending=new Map(),errors=[],outside=[]
let sessionId,serial=0,buf=''
function call(method,params={}){
  return new Promise((resolve,reject)=>{
    const id=++serial
    const timer=setTimeout(()=>{pending.delete(id);reject(Error(method+' timed out'))},45000)
    pending.set(id,m=>{clearTimeout(timer);if(m.error)reject(Error(JSON.stringify(m.error)));else resolve(m.result)})
    child.stdio[3].write(JSON.stringify({method,id,params,sessionId})+'\0')
  })
}
child.stdio[4].setEncoding('utf8').on('data',chunk=>{
  buf+=chunk
  while(buf.includes('\0')){
    const n=buf.indexOf('\0'),m=JSON.parse(buf.slice(0,n));buf=buf.slice(n+1)
    if(m.id){pending.get(m.id)?.(m);pending.delete(m.id);continue}
    if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)
    if(m.method==='Network.requestWillBeSent'&&/^https?:/.test(m.params.request.url))outside.push(m.params.request.url)
  }
})
async function js(expression){
  const result=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
  if(result.exceptionDetails)throw Error((result.exceptionDetails.exception?.description||result.exceptionDetails.text).slice(0,320))
  return result.result.value
}

try{
  const version=(await call('Browser.getVersion')).product
  const {targetId}=await call('Target.createTarget',{url:'about:blank'})
  sessionId=(await call('Target.attachToTarget',{targetId,flatten:true})).sessionId
  for(const name of ['Runtime','Page','Network'])await call(name+'.enable')
  await js(`(async()=>{
    window.games={}
    window.make=(width=960,height=540,read=false)=>{
      const canvas=document.createElement('canvas')
      canvas.width=width;canvas.height=height
      return canvas.getContext('2d',{alpha:false,willReadFrequently:read})
    }
    window.png=g=>g.canvas.toDataURL().split(',')[1]
    window.trial=(await import("${r}")).decorate
    window.compactStatus=(await import("${await uri('./compact.mjs')}")).compactStatus
    window.visibility=(await import("${await uri('../../../studio/forge/visibility.mjs')}")).protect
    window.mountPlayer=(await import("${await uri('../../../studio/forge/runtime.mjs')}")).mountPlayer
    window.makeDemo=(await import("${await uri('../../../studio/forge/lens/index.mjs')}")).makeDemo
    window.decorate=(await import("${await uri('../../../studio/forge/finish.mjs')}")).decorate
  })()`)
  for(const name of games)await js('import("'+await uri('../../../production/forge/'+name+'/index.mjs')+'").then(m=>{games.'+name+'=m.createScene})')
  const invoke=(fn,...args)=>js('('+fn.toString()+')(...'+JSON.stringify(args)+')')
  const css=await readFile(new URL('../../../studio/forge/player.css',import.meta.url),'utf8')
  sources.playerCss=hash(css)
  await invoke(css=>{const s=document.createElement('style');s.textContent=css;document.head.append(s)},css)
  await callback({version,invoke,js,call,errors,outside,sources})
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
}finally{
  sessionId=undefined
  const timeout=setTimeout(()=>{if(child.exitCode===null)child.kill()},4000)
  await Promise.race([call('Browser.close').catch(()=>{}),exit]);await exit;clearTimeout(timeout)
  assert.equal(path.dirname(profile),path.resolve(here))
  assert.match(path.basename(profile),/^profile-[a-zA-Z0-9]+$/)
  await rm(profile,{force:true,recursive:true,maxRetries:5,retryDelay:240})
}
}
export async function output(defaultName){
  const folder=process.argv.find(a=>a.startsWith('--save='))?.slice(7)??defaultName
  if(!/^[a-z0-9-]+$/.test(folder))throw Error('Use a fresh folder name')
  const root=here
  const dir=path.join(root,folder)
  await mkdir(dir)
  return async (file,data)=>{
    if(!/^[a-zA-Z0-9.-]+$/.test(file)||file.startsWith('.'))throw Error('Invalid file')
    const bytes=/\.(png|jpg|webp)$/.test(file)?Buffer.from(data,'base64'):Buffer.from(JSON.stringify(data,null,2)+'\n')
    await writeFile(path.join(dir,file),bytes,{flag:'wx'})
    return hash(bytes)
  }
}
