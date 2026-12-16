// In-memory comparison fixture; no web server or profile reuse.
import {spawn} from 'node:child_process'
import {mkdtemp,rm,readFile,mkdir,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {available,actions,example,feels,run,player} from './player.mjs'

const here=fileURLToPath(new URL('../',import.meta.url))
const save=process.argv.find(v=>v.startsWith('--save='))?.slice(7)
if(save&&!/^[a-z0-9-]+$/.test(save))throw Error('Choose a new evidence folder')
const folder=save&&path.join(here,'evidence',save)
if(folder)await mkdir(folder)
const hash=b=>createHash('sha256').update(b).digest('hex')
const sources={}
async function mod(p){
  const bytes=await readFile(new URL(p,import.meta.url))
  sources[p]=hash(bytes)
  return 'data:text/javascript;base64,'+bytes.toString('base64')
}

const profile=await mkdtemp(path.join(here,'profile-'))
const child=spawn(process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  ['--headless','--no-first-run','--disable-background-networking','--disable-extensions','--disable-sync',
    '--disable-component-update','--disable-default-apps','--no-default-browser-check','--remote-debugging-pipe',
    '--host-resolver-rules=MAP * ~NOTFOUND','--user-data-dir='+profile,'about:blank'],
  {cwd:here,windowsHide:true,env:{...process.env,TEMP:profile,TMP:profile},stdio:['ignore','ignore','ignore','pipe','pipe']})
const exit=new Promise(resolve=>{child.once('error',resolve);child.once('exit',resolve)})
const pending=new Map(),errors=[],outside=[]
let sessionId,serial=0,buf=''
function call(method,params={}){
  return new Promise((resolve,reject)=>{
    const id=++serial
    const timer=setTimeout(()=>{pending.delete(id);reject(Error(method+' timed out'))},15000)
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

function comparison(engine,configs,headings,art){
  const contexts=configs.map(()=>{
    const el=document.createElement('canvas')
    el.width=960;el.height=540
    return el.getContext('2d',{alpha:false})
  })
  const demo=makeDemo(configs[0]),sides=configs.map(c=>player(c,demo))
  const sheet=document.createElement('canvas')
  sheet.width=1088;sheet.height=282
  const ctx=sheet.getContext('2d',{willReadFrequently:true})
  const probes=[]
  const samples=[0,Math.round(demo.frames*.25),Math.round(demo.frames*.45),
    Math.round(demo.frames*.64),Math.round(demo.frames*.82),demo.frames-1]
  const render=(s,i)=>{
    const p=sides[i],g=contexts[i],x=8+360*i
    p.scene.draw(g)
    if(JSON.stringify(s)!==JSON.stringify(p.scene.snapshot()))throw Error(engine+' mutated on draw')
    ctx.drawImage(g.canvas,x,42,352,198)
    ctx.fillStyle='#93e5ca';ctx.font='600 17px Microsoft YaHei'
    ctx.fillText(headings[i]+'    '+demo.name,x+176,23,330)
    ctx.fillStyle='#fffaf0';ctx.font='bold 18px Microsoft YaHei'
    ctx.fillText(demo.metric(s),x+176,260,334)
    const bytes=ctx.getImageData(x,42,352,198).data
    let v=2166136261
    for(let j=0;j<bytes.length;j++)v=Math.imul(v^bytes[j],16777619)
    return v>>>0
  }
  for(let t=0;t<demo.frames;t++){
    const keys=demo.keys(t)
    const states=sides.map(p=>p.screen(keys))
    if(!samples.includes(t))continue
    ctx.fillStyle='#10192b';ctx.fillRect(0,0,1088,282)
    ctx.textAlign='center';ctx.textBaseline='middle'
    const hashes=states.map(render)
    probes.push({t,hashes,metrics:states.map(s=>demo.metric(s))})
  }
  return {art,configs,probes,png:sheet.toDataURL().split(',')[1]}
}
const results=[]
try{
  const version=(await call('Browser.getVersion')).product
  const {targetId}=await call('Target.createTarget',{url:'about:blank'})
  sessionId=(await call('Target.attachToTarget',{targetId,flatten:true})).sessionId
  for(const name of ['Runtime','Page','Network'])await call(name+'.enable')
  await js(`(async()=>{
    const {makeDemo}=await import("${await mod('../index.mjs')}")
    const {decorate}=await import("${await mod('../../finish.mjs')}")
    const {advanceClock,clockRate,edgeBuffer}=await import("${await mod('../../runtime.mjs')}")
    const engines={},actions=${JSON.stringify(actions)}
    ${player.toString()}
    ${comparison.toString()}
    window.probe=async (url,engine,...args)=>{
      const {createScene}=await import(url)
      engines[engine]=decorate(createScene)
      return comparison(engine,...args)
    }
  })()`)
  for(const engine of available){
    const url=await mod('../../../../production/forge/'+engine+'/index.mjs')
    for(const art of [false,true]){
      const cfg=example(engine)
      const configs=art?['ink','alpine','neon'].map((world,i)=>({...cfg,world,look:['paper','aurora','tech'][i]})):
        feels.map(feel=>({...cfg,feel}))
      const names=art?['水墨','雪岭','夜城']:['灵敏','平顺','惯性']
      const {png,...entry}=await js('probe(...'+JSON.stringify([url,engine,configs,names,art])+')')
      const bytes=Buffer.from(png,'base64')
      const node=configs.map(c=>run(c))
      for(const p of entry.probes)assert.deepEqual(p.metrics,node.map(r=>r.trace[p.t]),engine+' @ '+p.t)
      const visual=new Set([0,1,2].map(i=>entry.probes.map(p=>p.hashes[i]).join('-'))).size
      const file=engine+(art?'-art':'-feel')+'.png'
      const keep=!art||['jump','story','deck','traverse','drive'].includes(engine)
      if(folder&&keep)await writeFile(path.join(folder,file),bytes)
      results.push({engine,...entry,visual,file:keep?file:null,sha256:hash(bytes)})
    }
  }
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
  if(folder)await writeFile(path.join(folder,'report.json'),JSON.stringify({version,sources,results,errors,outside},null,2)+'\n')
  console.log(version,results.length,'comparisons',results.length*18,'draws',errors.length,'errors',outside.length,'external requests')
  console.log('less than three image sequences',results.filter(r=>r.visual<3).map(r=>[r.engine,r.art,r.visual]))
}finally{
  sessionId=undefined
  const timeout=setTimeout(()=>{if(child.exitCode===null)child.kill()},4000)
  await Promise.race([call('Browser.close').catch(()=>{}),exit]);await exit;clearTimeout(timeout)
  assert.equal(path.dirname(profile),path.resolve(here))
  assert.match(path.basename(profile),/^profile-[a-zA-Z0-9]+$/)
  await rm(profile,{force:true,recursive:true,maxRetries:5,retryDelay:240})
}
