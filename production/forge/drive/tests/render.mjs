// 仅在临时断网 Edge 内运行本目录源码，模拟外壳的闭包打包，不生成网页。
import {readFile,writeFile,mkdir,mkdtemp,rm} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {createScene} from '../index.mjs'
import {base as preset,run,worlds} from './driver.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const base=fileURLToPath(new URL('.',import.meta.url))
const path=join(base,'frames')
await mkdir(path,{recursive:true})
const tmp=await mkdtemp(join(base,'profile-drive-'))
process.env.TMP=process.env.TEMP=tmp
const src=(await readFile(new URL('../index.mjs',import.meta.url),'utf8')).replaceAll('\r\n','\n')
const hash=data=>createHash('sha256').update(data).digest('hex')
let browser
try{
 browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',headless:true,args:['--disable-background-networking']})
 const page=await browser.newPage({offline:true,viewport:{width:960,height:540}})
 const issues=[]
 page.on('pageerror',error=>issues.push(error.message))
 page.on('request',r=>issues.push(r.url()))
 await page.addScriptTag({content:'globalThis.drive=(()=>{\n'+src.replace('export function createScene','function createScene')+'\nreturn createScene})()'})
 // 先在 Node 生成只含方向、加速与持续帧数的指令，在浏览器用真实键盘事件复播。
 const initial=createScene(preset).snapshot()
 const replay=[]
 await page.evaluate(config=>{
   const input={left:false,right:false,action:false,up:false,down:false}
   const scene=drive(config)
   const keys={ArrowLeft:'left',ArrowRight:'right',Space:'action'}
   const canvas=document.createElement('canvas')
   canvas.width=960;canvas.height=540
   const c=canvas.getContext('2d',{willReadFrequently:true})
   window.addEventListener('keydown',e=>{
     if(e.code==='KeyR')scene.reset()
     if(keys[e.code])input[keys[e.code]]=true
   })
   window.addEventListener('keyup',e=>{if(keys[e.code])input[keys[e.code]]=false})
   window.advance=frames=>{
     for(let i=0;i<frames;i++)scene.step(1/60,input)
     scene.draw(c)
     return scene.snapshot()
   }
 },preset)
 for(const mode of ['reverse','win']){
   const expected=run(createScene(preset),preset,mode)
   const held=new Set()
   const scores=[]
   let actual=initial
   for(const {dir,boost,frames} of expected.runs){
     const next=new Set()
     if(dir)next.add(dir<0?'ArrowLeft':'ArrowRight')
     if(boost)next.add('Space')
     for(const key of held)if(!next.has(key)){await page.keyboard.up(key);held.delete(key)}
     for(const key of next)if(!held.has(key)){await page.keyboard.down(key);held.add(key)}
     const state=await page.evaluate(n=>advance(n),frames)
     if(state.score!==actual.score)scores.push(state.score)
     actual=state
   }
   for(const key of held)await page.keyboard.up(key)
   assert.equal(actual.status,mode==='reverse'?'lost':'won')
   assert.deepEqual(scores,expected.scores)
   assert.equal(actual.reason,expected.state.reason)
   for(const k of ['distance','offset','time','speed'])assert.ok(Math.abs(actual[k]-expected.state[k])<1e-7)
   await page.keyboard.press('KeyR')
   assert.deepEqual(await page.evaluate(()=>advance(0)),initial)
   const frames=expected.runs.reduce((t,v)=>t+v.frames,0)
   console.log('Edge',mode,frames,actual.status,actual.score,'reset OK')
   replay.push({mode,frames,scores,state:actual,reset:true,runs:expected.runs})
 }
 const shots=[],resetChecks={}
 const examples={alpine:'gate',dusk:'turn',neon:'cross',ink:'bend'}
 for(const world of worlds){
   const config={...preset,world}
   const results=await page.evaluate(config=>{
    const g=drive(config)
    const canvas=document.createElement('canvas')
    canvas.width=960;canvas.height=540
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    const frames=[]
    function capture(name){
      g.draw(ctx)
      frames.push({name,state:g.snapshot(),png:canvas.toDataURL().split(',')[1]})
    }
    capture('start')
    const first=ctx.getImageData(0,0,960,540).data
    g.draw(ctx)
    const repeat=ctx.getImageData(0,0,960,540).data
    const before=performance.now()
    for(let i=0;i<85;i++){
      g.step(1/60,{right:i>62,action:i>22})
      g.draw(ctx)
    }
    const avg=(performance.now()-before)/85
    capture('turn')
    g.reset();capture('reset')
    const last=ctx.getImageData(0,0,960,540).data
    let changed=0,repeated=0
    for(let j=0;j<last.length;j++){
      if(first[j]!==last[j])changed++
      if(first[j]!==repeat[j])repeated++
    }
    for(let j=0;j<600;j++){
      const s=g.snapshot()
      if(s.status!=='playing')break
      if(s.distance>=61&&!frames.some(f=>f.name==='bend'))capture('bend')
      if(s.nextGate<17&&s.score===0&&!frames.some(f=>f.name==='gate'))capture('gate')
      if(s.score===1&&s.nextGate>0){capture('cross');break}
      const d=s.curvature*s.speed*s.speed*.3-1.8*s.offset-s.lateralSpeed-.084*s.speed*s.steering
      g.step(1/60,{left:d<-.8,right:d>.8})
    }
    return {frames,avg,changed,repeated}
   },config)
   assert.deepEqual(results.frames[0].state,results.frames[2].state)
   assert.equal(results.changed,0,world+' reset')
   assert.equal(results.repeated,0,world+' repeat')
   assert.deepEqual(results.frames.map(f=>f.name),['start','turn','reset','bend','gate','cross'])
   assert.equal(results.frames.at(-1).state.score,1)
   resetChecks[world]={differentChannels:results.changed,redrawDifferences:results.repeated,identicalState:true}
   for(const {name,state,png} of results.frames.filter(f=>f.name==='start'||f.name===examples[world])){
     const file=world+'-'+name+'.png'
     const bytes=Buffer.from(png,'base64')
     await writeFile(join(path,file),bytes)
     shots.push({file,sha256:hash(bytes),state})
   }
   console.log(world,results.avg.toFixed(2),'ms')
 }
 // 降级路径不依赖浏览器提供的离屏画布。窗口仅用于测试，运行时无 DOM 访问。
 await page.addScriptTag({content:'globalThis.direct=((OffscreenCanvas)=>{\n'+src.replace('export function createScene','function createScene')+'\nreturn createScene})(undefined)'})
 const fallback=await page.evaluate(({preset,worlds})=>{
   const cv=document.createElement('canvas')
   cv.width=480;cv.height=270
   const c=cv.getContext('2d',{willReadFrequently:true})
   c.scale(.5,.5)
   return worlds.map(world=>{
     const game=direct({...preset,world,pattern:'switch',feel:'weight',seed:9998,difficulty:'hard'})
     game.draw(c)
     const start=game.snapshot()
     for(let i=0;i<300&&game.snapshot().status==='playing';i++)game.step(1/60,{right:true})
     game.draw(c)
     const status=game.snapshot().status
     game.reset()
     game.draw(c)
     return {world,status,restored:JSON.stringify(start)===JSON.stringify(game.snapshot()),
       preserved:c.getTransform().a===.5&&cv.width===480&&cv.height===270,
       painted:c.getImageData(240,210,1,1).data[3]===255}
   })
 },{preset,worlds})
 for(const result of fallback)assert.ok(result.preserved&&result.painted&&result.restored&&result.status==='lost')
 assert.deepEqual(issues,[])
 assert.equal(new Set(shots.map(s=>s.sha256)).size,8)
 await writeFile(join(path,'evidence.json'),JSON.stringify({synthetic:true,browser:browser.version(),source:hash(src),config:preset,resetChecks,fallback,replay,shots},null,2)+'\n')
}finally{
 await browser?.close()
 await rm(tmp,{recursive:true,force:true})
}
