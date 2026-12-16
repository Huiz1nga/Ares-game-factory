// Isolated Chrome, local modules only. The DevTools pipe never binds a port.
import {spawn} from 'node:child_process'
import {mkdtemp,rm,readFile,mkdir,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const here=fileURLToPath(new URL('../evidence/',import.meta.url))
await mkdir(here,{recursive:true})
export const hash=b=>createHash('sha256').update(b).digest('hex')
export async function launch(callback,candidate=false){
const sources={}
let comparison
// Only authorized modules. No server, shell edits or imports from a sandbox.
const allow=['../index.mjs','../../finish.mjs','../../runtime.mjs',
  ...["story","quest","traverse","collect","dispatch","deduce","construct","expedition","idle","settle","deck","workshop","merge","tactics","logic","circuit","aim","duel","stealth","sport","pulse","survive","jump","fly","drive"].map(e=>'../../../../production/forge/'+e+'/index.mjs')]
const files=new Map(allow.map(p=>[new URL(p,import.meta.url).href,p]))
async function uri(p,base=import.meta.url){
  const abs=new URL(p,base)
  const id=files.get(abs.href)
  if(!id)throw Error('not a public component: '+p)
  const bytes=await readFile(abs)
  sources[id]=hash(bytes)
  let source=bytes.toString()
  if(candidate&&id==='../../finish.mjs'){
    const hook='const vista=placesFor(core,layered)'
    assert.equal(source.split(hook).length,2)
    const local=source.replace(hook,'const vista=(layered===true && globalThis.chooseArt(config))||placesFor(core,layered)')
    comparison='data:text/javascript;base64,'+Buffer.from(local).toString('base64')
  }
  for(const match of source.matchAll(/\bfrom\s+['"]([.][^'"]+)['"]/g)){
    const path=match[1]
    source=source.replace(match[0],match[0].replace(path,await uri(path,abs)))
  }
  return 'data:text/javascript;base64,'+Buffer.from(source).toString('base64')
}
const profile=await mkdtemp(path.join(here,'profile-'))
const child=spawn(process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  ['--headless',...process.argv.includes('--cpu')?['--disable-gpu']:[],'--no-first-run','--disable-background-networking','--disable-extensions','--disable-sync',
    '--disable-component-update','--disable-default-apps','--no-default-browser-check','--remote-debugging-pipe',
    '--user-data-dir='+profile,'about:blank'],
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

    const meta=document.createElement('meta')
    meta.name='viewport';meta.content='width=device-width,initial-scale=1'
    document.head.append(meta)
    window.games={
      story:(await import("${await uri('../../../../production/forge/story/index.mjs')}")).createScene,
      quest:(await import("${await uri('../../../../production/forge/quest/index.mjs')}")).createScene,
      traverse:(await import("${await uri('../../../../production/forge/traverse/index.mjs')}")).createScene,
      collect:(await import("${await uri('../../../../production/forge/collect/index.mjs')}")).createScene,
      dispatch:(await import("${await uri('../../../../production/forge/dispatch/index.mjs')}")).createScene,
      deduce:(await import("${await uri('../../../../production/forge/deduce/index.mjs')}")).createScene,
      construct:(await import("${await uri('../../../../production/forge/construct/index.mjs')}")).createScene,
      expedition:(await import("${await uri('../../../../production/forge/expedition/index.mjs')}")).createScene,
      idle:(await import("${await uri('../../../../production/forge/idle/index.mjs')}")).createScene,
      settle:(await import("${await uri('../../../../production/forge/settle/index.mjs')}")).createScene,
      deck:(await import("${await uri('../../../../production/forge/deck/index.mjs')}")).createScene,
      workshop:(await import("${await uri('../../../../production/forge/workshop/index.mjs')}")).createScene,
      merge:(await import("${await uri('../../../../production/forge/merge/index.mjs')}")).createScene,
      tactics:(await import("${await uri('../../../../production/forge/tactics/index.mjs')}")).createScene,
      logic:(await import("${await uri('../../../../production/forge/logic/index.mjs')}")).createScene,
      circuit:(await import("${await uri('../../../../production/forge/circuit/index.mjs')}")).createScene,
      aim:(await import("${await uri('../../../../production/forge/aim/index.mjs')}")).createScene,
      duel:(await import("${await uri('../../../../production/forge/duel/index.mjs')}")).createScene,
      stealth:(await import("${await uri('../../../../production/forge/stealth/index.mjs')}")).createScene,
      sport:(await import("${await uri('../../../../production/forge/sport/index.mjs')}")).createScene,
      pulse:(await import("${await uri('../../../../production/forge/pulse/index.mjs')}")).createScene,
      survive:(await import("${await uri('../../../../production/forge/survive/index.mjs')}")).createScene,
      jump:(await import("${await uri('../../../../production/forge/jump/index.mjs')}")).createScene,
      fly:(await import("${await uri('../../../../production/forge/fly/index.mjs')}")).createScene,
      drive:(await import("${await uri('../../../../production/forge/drive/index.mjs')}")).createScene
    }
    window.runtime=await import("${await uri('../../runtime.mjs')}")
    const fin=await import("${await uri('../../finish.mjs')}")
    window.standard=fin.decorate
    ${candidate?'window.variant=(await import("'+comparison+'")).decorate':''}
    window.chooseArt=c=>window.tools.sceneCraft(c,window.quality)
    ${candidate?'window.tools=await import("'+await uri('../index.mjs')+'")':''}
  })() `)
  const invoke=(fn,...args)=>js('('+fn.toString()+')(...'+JSON.stringify(args)+')')
  const css=await readFile(new URL('../../player.css',import.meta.url),'utf8')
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
