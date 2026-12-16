import {createStage} from '../play/pixel-stage.mjs'
import {createRun} from '../play/loop.mjs'
import {layout} from '../play/valley.mjs'
import {meadow} from '../play/meadow.mjs'
import {createPilot} from '../play/pilot-stack.mjs'
const canvas=document.querySelector('canvas')
const sorted=a=>a.slice().sort((a,b)=>a-b)
const stats=a=>{
  const q=sorted(a),len=a.length,n=x=>Math.round(x*100)/100
  return {n:len,median:n(q[Math.floor(.50*len)]),p95:n(q[Math.floor(.95*len)]),p99:n(q[Math.floor(.99*len)]),max:n(q[len-1]),over33:a.filter(v=>v>33.4).length}
}
const next=()=>new Promise(r=>requestAnimationFrame(r))
async function measure(draw,n=180,complete=true){
  const intervals=[],time=[]
  let prev
  for(let i=-45;i<n;i++){
    const t=await next(),start=performance.now()
    draw(i)
    if(complete){
      const gl=canvas.getContext('webgl2')
      // Force completion in this isolated comparison only. Includes the same 1x1 readback in every sample.
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
    }
    const d=performance.now()-start
    if(i>=0){time.push(d);intervals.push(t-prev)}
    prev=t
  }
  return {intervalMs:stats(intervals),workMs:stats(time)}
}
window.benchmark=async(lite=false)=>{
  const cfg={lite},g=meadow(canvas,layout(),cfg),leaf=document.createElement('canvas'),f=leaf.getContext('2d',{willReadFrequently:true})
  const portrait=innerHeight>innerWidth,H=portrait?Math.round(310*innerHeight/innerWidth):lite?320:368,W=portrait?310:Math.round(H*innerWidth/innerHeight)
  leaf.width=W;leaf.height=H;f.imageSmoothingEnabled=false
  g.resize(W,H)
  const pilot=createPilot(cfg)
  const gl=canvas.getContext('webgl2'),dbg=gl.getExtension('WEBGL_debug_renderer_info')
  const info={renderer:dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):'not exposed',lite,viewport:[innerWidth,innerHeight],pixel:[W,H]}
  for(const [name,plants,actor]of [['waterGround',false,false],['plusGrass',true,false],['plusStack',true,true]]){
    let blades=0
    const sample=await measure(i=>{
      const t=(i+50)*.016666666,angle=t*2.127
      const unit=portrait?19:Math.round(H/14.34)
      const pose={x:2.6,z:2.6,dx:Math.sin(angle),dz:Math.cos(angle),speed:.81,charge:.71,time:t,forward:1,strafe:.25}
      blades=g.begin({x:1.5,z:0,unit,t,jetA:[1.25,2.6,2.67,1],jetB:[3.85,2.6,2.67,-1],hero:pose,plants})
      f.clearRect(0,0,W,H)
      if(actor)pilot.draw(f,W*.5+unit,H*.5+unit*1.82,1.21*unit/22,pose)
      g.end(leaf,0)
    })
    info[name]={...sample,bladeCandidates:blades}
  }
  g.dispose()
  let mode="valley",game=createRun({mode}),t=0,stage=createStage(canvas,cfg)
  function run(i){
    const frame=(i+45)%296
    if(frame===0){game=createRun({mode});stage.reset()}
    const u=(frame%72)
    game.step({x:frame<40?.87:frame<80?-.8:0,z:.05,fire:u>4&&u<61,guard:frame===195,dash:frame===16})
    t+=1/60;stage.draw(game.s,t,1/60,game.s.events.splice(0))
  }
  info.frame=await measure(run,344)
  info.present=await measure(run,364,false)
  mode='duel';t=0
  info.duel=await measure(run,344)
  info.duelPresent=await measure(run,364,false)
  info.actual=[canvas.width,canvas.height]
  info.glError=gl.getError()
  stage.dispose()
  return info
}
