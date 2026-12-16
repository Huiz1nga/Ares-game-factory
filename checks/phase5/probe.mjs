// This file also runs as a native browser module in a closed, synthetic page.
const ensure=(ok,why)=>{if(!ok)throw Error(why)}
const checkpoints=new Set([1,6,18,30,42,60,90,120,180])
const keys=['left','right','up','down','action']
const movement=['x','y','z','vx','vy','offset','speed','distance','grounded','score']
function q(v){
  if(typeof v==='boolean')return Number(v)
  if(typeof v!=='number')return 0
  ensure(Number.isFinite(v),'非有限数值')
  return Math.round(v*1000)
}
function terrain(s){
  return [q(s.curvature==null?0:s.curvature*100),q(s.roadLimit),q(s.nextGate),
    ...['x','y','z','radius'].map(k=>q(s.gate?.[k])),
    ...(Array.isArray(s.platforms)?s.platforms.flatMap(p=>[q(p.x),q(p.y),q(p.width)]):[])]
}
function state(scene,config){
  const s=scene.snapshot()
  ensure(['playing','won','lost'].includes(s?.status)&&Number.isInteger(s.score)&&s.score>=0&&s.score<=config.target&&
    s.target===config.target&&typeof s.hint==='string'&&s.hint.trim(),'快照缺字段或越界')
  return s
}
function trace(scene,config,mode){
  const opening=state(scene,config)
  ensure(opening.status==='playing'&&opening.score===0,'非零分开局')
  const out={motion:[],layout:[terrain(opening)],path:[]}
  for(let frame=1;frame<=180;frame++){
    const cmd=mode==='mixed'?(frame<=18?'right':frame<=40?'action':frame<=70?'left':frame<=105?'up':'down'):
      frame<=30?mode:'idle'
    const buttons=Object.fromEntries(keys.map(k=>[k,k===cmd]))
    scene.step(1/60,buttons)
    if(!checkpoints.has(frame))continue
    const s=state(scene,config)
    out.motion.push(movement.map(k=>q(s[k])))
    out.layout.push(terrain(s))
    out.path.push([s.status,s.score,s.target])
  }
  return out
}
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
export function simulate(createScene,config){
  const fresh=()=>createScene({...config})
  const scene=fresh()
  const start=JSON.stringify(state(scene,config))
  const again=()=>{
    scene.reset()
    ensure(start===JSON.stringify(state(scene,config)),'复位未返回原始快照')
  }
  const mixed=trace(scene,config,'mixed')
  again()
  ensure(equal(mixed,trace(scene,config,'mixed')),'复位后同一输入轨迹变化')
  const twin=fresh()
  ensure(start===JSON.stringify(state(twin,config))&&equal(mixed,trace(twin,config,'mixed')),'同配置实例轨迹不同')
  again()
  const idle=trace(scene,config,'idle')
  const deltas={},responsive=[]
  for(const key of keys){
    again()
    const traceKey=trace(scene,config,key)
    const delta=traceKey.motion.map((row,i)=>row.map((v,j)=>v-idle.motion[i][j]))
    if(delta.flat().some(v=>v!==0))responsive.push(key)
    deltas[key]=delta
  }
  const required=config.engine==='fly'?keys:['left','right','action']
  ensure(required.every(key=>responsive.includes(key)),'未观测到预期输入的运动差异 '+responsive.join('/'))
  ensure(!equal(deltas.left,deltas.right),'左右输入效果相同')
  if(config.engine==='fly')ensure(!equal(deltas.up,deltas.down),'上下输入效果相同')
  return {responsive,deltas,layout:[idle.layout,mixed.layout],motion:[idle.motion,mixed.motion,mixed.path],
    initialMap:idle.layout[0],rightAfter30:deltas.right[3],actionAfter18:deltas.action[2]}
}

// Record geometry on both visible and offscreen canvases. Colors, shadows, text,
// object identities, gradients and non-drawing metadata never enter this trace.
function capture(scene,config){
  const canvas=document.createElement('canvas')
  canvas.width=960;canvas.height=540
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  const events=[],undo=[]
  const methods=['moveTo','lineTo','arc','ellipse','quadraticCurveTo','bezierCurveTo','roundRect',
    'fillRect','strokeRect','rect','translate','rotate','scale','transform','setTransform','drawImage']
  const original=JSON.stringify(state(scene,config))
  try{
    for(const proto of [globalThis.CanvasRenderingContext2D?.prototype,globalThis.OffscreenCanvasRenderingContext2D?.prototype]){
      if(!proto)continue
      for(const [i,k] of methods.entries()){
        const old=proto[k]
        if(typeof old!=='function')continue
        proto[k]=function(...args){
          const m=k==='rotate'||k==='scale'||k.endsWith('ransform')?100:1
          events.push([i,...args.filter(v=>typeof v==='number').map(v=>Math.round(v*m))])
          return old.apply(this,args)
        }
        undo.push(()=>{proto[k]=old})
      }
    }
    scene.draw(ctx)
  }finally{for(const fn of undo.reverse())fn()}
  ensure(canvas.width===960&&canvas.height===540,'场景改写了画布尺寸')
  ensure(original===JSON.stringify(state(scene,config)),'绘制改变游戏状态')
  const small=document.createElement('canvas')
  small.width=120;small.height=68
  const out=small.getContext('2d',{willReadFrequently:true})
  out.drawImage(canvas,0,0,120,68)
  const pixels=out.getImageData(0,0,120,68).data
  const unique=new Set(new Uint32Array(pixels.buffer)).size
  ensure(unique>1&&events.length>0,'首帧空白或缺少几何证据')
  return {pixels,events,unique}
}
async function sha(v){
  const b=v instanceof Uint8ClampedArray?v:new TextEncoder().encode(JSON.stringify(v))
  const bytes=await crypto.subtle.digest('SHA-256',b)
  return [...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,'0')).join('')
}
export async function probe(createScene,config){
  const s=simulate(createScene,config)
  const first=capture(createScene({...config}),config)
  const second=capture(createScene({...config}),config)
  const geometry=await sha(first.events), frame=await sha(first.pixels)
  const geometry2=await sha(second.events), frame2=await sha(second.pixels)
  let diff=0,sum=0,max=0
  if(frame!==frame2)for(const [i,p] of first.pixels.entries()){
    const delta=Math.abs(p-second.pixels[i])
    if(delta)diff++
    sum+=delta
    max=Math.max(max,delta)
  }
  const replay={samePath:geometry===geometry2,samePixels:frame===frame2,changedChannels:diff,meanAbs:sum/first.pixels.length,max}
  const error=!replay.samePath?'同组首帧几何不同':!replay.samePixels?'同组首帧像素不同':null
  return {...(error?{issue:error}:{}),replay,responsive:s.responsive,geometry,frame,drawCalls:first.events.length,colors:first.unique,
    layout:await sha(s.layout),response:await sha(s.deltas),motion:await sha(s.motion),
    initialMap:s.initialMap,rightAfter30:s.rightAfter30,actionAfter18:s.actionAfter18}
}
