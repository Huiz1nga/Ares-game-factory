import {join,dirname,basename} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdtempSync,writeFileSync,realpathSync,rmSync} from 'node:fs'
import {spawn} from 'node:child_process'
import assert from 'node:assert/strict'
import {here,bytes} from './closure.mjs'
import {read,js,bind} from '../paired-protocol/offline.mjs'
import {vision} from '../paired-protocol/vision.mjs'
import {registry,tape,worlds,patterns,limits} from '../paired-protocol/register.mjs'
export const maxFrames=2700
function excerpt(src,a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i+1)
  assert.ok(i>=0&&j>i)
  return src.slice(i,j)
}
// Keep the V short probe unchanged. Use only the public extra controller function for the
// four additions, with V's separate logical-selection correction applied ahead of the run.
const short=excerpt(read('probe.mjs'),'function probe(','export async function observe(')
const guide=excerpt(read('guided.mjs'),'function steer(','function guide(').replaceAll('s.cursorX','col(s.selected)').replaceAll('s.cursorY','row(s.selected)')
const policies=bytes(join(here,'strategies.mjs')).toString().replace('export function decide(','function decide(')
function longTrial(app,c,budget){
  const keys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space']
  const pack=v=>+v.left+2*v.right+4*v.up+8*v.down+16*v.action
  const unpack=m=>({left:!!(m&1),right:!!(m&2),up:!!(m&4),down:!!(m&8),action:!!(m&16)})
  const root=document.createElement('div')
  document.body.append(root)
  let scene,presses=[],frames=0,paints=0,render=true
  const player=app.mountPlayer(root,cfg=>{
    scene=app.factory(cfg)
    return {...scene,step(dt,input){
      if(Math.abs(dt-1/60)>1e-9)throw Error('step')
      presses.push(pack(input));scene.step(dt,input)
    },draw(g){
      if(!render||frames%120!==0&&scene.snapshot().status==='playing')return
      const raw=JSON.stringify(scene.snapshot())
      scene.draw(g);paints++
      if(raw!==JSON.stringify(scene.snapshot()))throw Error('draw')
    }}
  },c)
  try{
    const command=[],snap=[],steps=[],progress=[],memory={}
    let drift=0,reset=true
    function run(mode){
      frames=0;presses=[];render=mode==='guide'
      playerStart(mode)
      let last=0,age=0,debt=0,peak=0
      const initial=scene.snapshot()
      if(initial.score!==0||initial.status!=='playing'||initial.target!==5)throw Error('initial')
      if(mode==='guide')snap[0]=JSON.stringify(initial)
      else if(snap[0]!==JSON.stringify(initial))reset=false
      const max=mode==='guide'?budget:command.length
      const scores=[]
      for(let i=0;i<max;i++){
        const before=scene.snapshot()
        if(before.status!=='playing')break
        const mask=mode==='guide'?decide(c,before,i,memory):mode==='repeat'?command[i]:0
        if(!Number.isInteger(mask)||mask<0||mask>31)throw Error('policy')
        if(mode==='guide')command.push(mask)
        for(let b=0;b<keys.length;b++)if((mask^last)&1<<b)
          window.dispatchEvent(new KeyboardEvent(mask&1<<b?'keydown':'keyup',{code:keys[b],cancelable:true}))
        last=mask
        const prior=presses.length
        let n=0
        debt=app.advanceClock(debt,1000/60*app.clockRate(c,!!mask,age)/1000,()=>n++)
        age=Math.max(0,age-1000/60)
        frames++;app.next()
        const s=scene.snapshot(),ticks=presses.length-prior
        if(!['playing','lost','won'].includes(s.status)||!Number.isInteger(s.score))throw Error('status')
        if(s.score>before.score)age=124
        if(ticks!==n)drift++
        if(mode==='guide'){snap.push(JSON.stringify(s));steps.push(ticks)}
        if(mode==='repeat'&&(steps[i]!==ticks||snap[i+1]!==JSON.stringify(s)))reset=false
        scores.push(s.score);peak=Math.max(peak,s.score)
      }
      const end=scene.snapshot()
      return {frames,status:end.status,score:end.score,peak,scores,events:presses}
    }
    function playerStart(mode){
      root.querySelector(mode==='guide'?'[data-start]':'[data-reset]').click()
    }
    const a=run('guide'),b=run('repeat'),idle=run('idle')
    reset=reset&&b.frames===a.frames&&JSON.stringify(a.events)===JSON.stringify(b.events)
    const game=app.factory(c),zero=app.factory(c),quiet=unpack(0)
    let replay=JSON.stringify(game.snapshot())===snap[0],at=0,lead=null,nonzero=0
    for(let i=0;i<a.frames;i++){
      for(let j=0;j<steps[i];j++){
        const k=a.events[at++]
        if(k)nonzero++
        game.step(1/60,unpack(k))
        if(zero.snapshot().status==='playing')zero.step(1/60,quiet)
      }
      if(JSON.stringify(game.snapshot())!==snap[i+1])replay=false
      if(lead==null&&i<idle.frames&&a.scores[i]>idle.scores[i]&&a.scores[i]>zero.snapshot().score)lead=i+1
    }
    const clock=drift===0,verified=clock&&replay&&reset&&!!nonzero&&paints>0
    const idleWin=idle.status==='won'||zero.snapshot().status==='won'
    return {frames:a.frames,steps:at,nonzero,paints,clock,reset,replay,verified,status:a.status,
      peak:a.peak,score:a.score,lead,idleWin,gain:verified&&lead!==null,win:verified&&!idleWin&&a.status==='won'&&a.score===5}
  }finally{player.destroy();root.remove()}
}
function wrapper(app,c,instructions,options,definition,patterns,worlds,budget){
  // No pixel, text, per-frame trajectory, source identity or answer leaves the page.
  const result={}
  try{
    const row=probe(app,[{config:c,input:instructions}],options,definition,patterns,worlds)[0]
    result.action=row.action.error?{error:'action'}:row.action
    const v=row.visual
    result.visual=v.error?{error:'visual'}:{strict:v.strict,legacy:v.legacy,reason:v.reason}
  }catch{result.error='short'}
  try{result.long=longTrial(app,c,budget)}catch{result.long={error:'long'}}
  return result
}
async function browser(code){
  assert.equal(realpathSync(here),here)
  assert.ok(!/<\/script/i.test(code))
  const chrome=join(process.env.ProgramFiles,'Google/Chrome/Application/chrome.exe')
  const tmp=mkdtempSync(join(here,'public-render-'))
  try{
    const html=join(tmp,'scene.html')
    writeFileSync(html,'<!DOCTYPE html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; connect-src \'none\'"><body><script>try{const row=(()=>{\n'+code+'\n})();document.body.textContent=JSON.stringify(row)}catch{document.body.textContent="{}"}</script>')
    const args=['--headless=new','--disable-sync','--disable-gpu','--no-first-run','--disable-background-networking',
      '--no-default-browser-check','--disable-component-update','--disable-extensions','--disable-pings','--disable-breakpad',
      '--host-resolver-rules=MAP * ~NOTFOUND','--renderer-process-limit=1','--user-data-dir='+join(tmp,'profile'),
      '--screenshot='+join(tmp,'capture.png'),'--dump-dom',pathToFileURL(html).href]
    const out=await new Promise((ok,bad)=>{
      const p=spawn(chrome,args,{cwd:tmp,timeout:120000,windowsHide:true,env:{SystemRoot:process.env.SystemRoot,
        USERPROFILE:tmp,TEMP:tmp,TMP:tmp,LOCALAPPDATA:tmp,APPDATA:tmp},stdio:['ignore','pipe','ignore']})
      let buf='',over=false
      p.stdout.setEncoding('utf8')
      p.stdout.on('data',chunk=>{if(buf.length<65536)buf+=chunk;else over=true})
      p.on('error',bad)
      p.on('close',code=>code===0&&!over?ok(buf):bad(Error('process-failure')))
    })
    const json=out.match(/<body>([^<]+)<\/body>/)?.[1]
    if(!json||json.length>8000)throw Error('bad-envelope')
    const obj=JSON.parse(json)
    if(!obj.long)throw Error('missing-observation')
    return obj
  }finally{
    assert.ok(realpathSync(tmp)===tmp&&dirname(tmp)===here&&/^public-render-[0-9a-z]+$/i.test(basename(tmp)))
    rmSync(tmp,{recursive:true,maxRetries:5,retryDelay:250})
  }
}
export async function capture(sources,c){
  const code=bind(sources,c.engine)+'\n'+[guide,policies,short,vision.toString(),longTrial.toString()].join('\n')+
    '\nreturn ('+wrapper.toString()+')(app,'+[c,tape(c.engine,c.pattern),limits,registry[c.engine],patterns,worlds,maxFrames].map(js).join(',')+')'
  return browser(code)
}
