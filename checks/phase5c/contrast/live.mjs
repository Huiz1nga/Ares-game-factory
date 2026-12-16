// 离线装入原版运行壳和场景。使用浏览器键盘事件与受控时钟，记录公开数值，无状态注入。
import {createRequire} from 'node:module'
import {readFile,writeFile,mkdir,mkdtemp,rm} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {profiles} from '../../../studio/forge/all.mjs'
import {compile,seeds} from './study.mjs'

const record=process.argv.includes('--record')
const shared=new URL('../../../.local/contrast/',import.meta.url)
await mkdir(shared,{recursive:true})
const tmp=await mkdtemp(fileURLToPath(new URL('edge-',shared)))
for(const k of ['TMP','TEMP','TMPDIR'])process.env[k]=tmp
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const resource=async f=>readFile(new URL('../../../'+f,import.meta.url))
const moduleURL=async f=>'data:text/javascript;base64,'+(await resource(f)).toString('base64')
const css=await resource('studio/forge/player.css'),shell=await moduleURL('studio/forge/runtime.mjs')
const stats={
  drive:'time speed kmh steering distance roadLimit curvature offset nextGate offRoad',
  story:'phase selected stock committed clues actor revisions',
  workshop:'selected raw goods coins produced shipped rejected level',
  deck:'plays energy light spent generated chains recovered',
  idle:'coins ore crystals quarry furnace warehouse double',
  logic:'turn player remaining boxes lit closed gates current rewinds'
}
const seed=seeds[0]
const specs=['story.sweep','story.sweep','story.switch','drive.sweep','drive.switch','drive.pulse',
  'logic.sweep','logic.switch','workshop.switch','deck.pulse','idle.sweep']
const refs=[]
for(const key of specs){
  const row=profiles.find(r=>!refs.includes(r)&&r.available[0][0]?.key===key&&r.available[0][0]?.proof.decision==='pass')
  assert.ok(row,key)
  refs.push(row)
}
const plans=refs.map(r=>compile(r,seed,refs))
for(const plan of plans)assert.deepEqual(plan.ids.slice(1),plans[0].ids.slice(1))
const out={synthetic:true,seed,tail:plans[0].ids.slice(1),results:[]}
let browser
try{
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking','--disable-sync']})
  console.log('Edge',browser.version())
  for(const [j,row] of refs.entries()){
    const config=plans[j].config,engine=row.engine
    const page=await browser.newPage({offline:true,viewport:{width:960,height:710},deviceScaleFactor:1,
      reducedMotion:'reduce',serviceWorkers:'block'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    const t=Date.UTC(2026,0,1)
    await page.clock.install({time:new Date(t)})
    await page.clock.pauseAt(new Date(t+1024))
    await page.setContent('<style>body{margin:0;background:#182332;color:white}'+css+'</style><main></main>')
    await page.evaluate(async({shell,scene,config})=>{
      const {mountPlayer}=await import(shell),{createScene}=await import(scene)
      window.game=mountPlayer(document.querySelector('main'),createScene,config)
    },{shell,scene:await moduleURL('production/forge/'+engine+'/index.mjs'),config})
    await page.locator('[data-start]').focus()
    await page.keyboard.press('Enter')
    const trace=[]
    let now=0
    const wait=async ms=>{await page.clock.runFor(ms);now+=ms}
    const read=async()=>{
      const s=await page.evaluate(()=>window.game.snapshot())
      const state={ms:now,mode:s.mode,score:s.score,status:s.status}
      for(const key of stats[engine].split(' ')){
        const v=s[key]
        if(v!==undefined)state[key]=typeof v==='number'?+v.toFixed(6):v
      }
      trace.push(state)
      return state
    }
    const still=async()=>{
      if(!record||j===1)return
      await page.screenshot({path:fileURLToPath(new URL('./'+specs[j]+'.jpg',import.meta.url)),
        type:'jpeg',quality:86,clip:{x:0,y:0,width:960,height:540}})
    }
    assert.equal((await read()).mode,'playing')
    if(engine==='drive'){
      for(const [key,ms] of [['ArrowRight',192],[null,256],['Space',304],['ArrowLeft',128]]){
        if(key)await page.keyboard.down(key)
        await wait(ms)
        if(key)await page.keyboard.up(key)
        await read()
      }
      await still()
    }else if(engine==='logic'){
      for(const key of ['ArrowUp','ArrowUp','Space','ArrowUp','ArrowRight']){
        await page.keyboard.press(key);await wait(320);await read()
      }
      await still()
    }else{
      // 每隔32个60Hz逻辑帧点一次空格。取第一个不早于该时刻的浏览器绘制帧。
      const right=engine!=='story'
      if(right)await page.keyboard.down('ArrowRight')
      for(let i=1;i<=112;i++){
        await page.keyboard.press('Space')
        await wait(Math.ceil(i*32*1000/60/16)*16-now)
        const s=await read()
        if(i===(right?11:2))await still()
        if(s.status!=='playing')break
      }
      if(right)await page.keyboard.up('ArrowRight')
    }
    assert.deepEqual(errors,[])
    out.results.push({source:row.id,title:row.title,config,trace})
    console.log(specs[j],row.title,trace.at(-1))
    await page.close()
  }
}finally{
  await browser?.close()
  await rm(tmp,{recursive:true,force:true})
}
const [a,b,c,d,e,f,g,h,...rest]=out.results.map(r=>r.trace)
assert.deepEqual(a,b)
assert.notDeepEqual(a.at(-1).committed,c.at(-1).committed)
assert.equal(new Set([d,e,f].map(x=>x[0].nextGate)).size,3)
for(const v of [e,f])for(const field of ['speed','steering','roadLimit'])assert.deepEqual(d.map(x=>x[field]),v.map(x=>x[field]))
for(const field of ['curvature','offset','distance'])assert.equal(new Set([d,e,f].map(x=>x.at(-1)[field])).size,3)
assert.ok(g[0].boxes.length&&h[0].gates.length)
assert.deepEqual(g.map(x=>x.score),h.map(x=>x.score))
assert.deepEqual(g.map(x=>x.score),[0,0,1,0,1,1])
assert.equal(g[2].boxes.length,g[1].boxes.length-1)
assert.notEqual(h[2].closed,h[1].closed)
assert.equal(h[3].closed,h[1].closed)
assert.deepEqual(g[3].boxes,g[1].boxes)
for(const trace of rest)assert.equal(trace.at(-1).mode,'won')
const dest=new URL('./live.json',import.meta.url)
if(record)await writeFile(dest,JSON.stringify(out,null,2)+'\n')
else assert.ok(JSON.stringify(out)===JSON.stringify(JSON.parse(await readFile(dest,'utf8'))),'浏览器按键记录有变化，请核对当前构建')
