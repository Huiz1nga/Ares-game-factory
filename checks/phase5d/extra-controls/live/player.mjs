import assert from 'node:assert/strict'
import {make,mountPlayer,createGestures} from './wiring.mjs'
const keys={left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown',action:'Space'}
const nop=()=>{}
const canvas=new Proxy({createLinearGradient:()=>({addColorStop:nop}),createRadialGradient:()=>({addColorStop:nop})},
  {get:(obj,key)=>obj[key]??nop})
class Element extends EventTarget {
  dataset={}
  style={}
  getBoundingClientRect(){return {left:33,top:61,width:384,height:216}}
  getContext(){return canvas}
  removeAttribute(){}
  setPointerCapture(){}
  focus(){}
  replaceChildren(){}
  fire(type,props={}){this.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),props))}
}

// Event transport only. Production player translates every input, including hit testing.
export function playerRun(config,mode,fn,trace=null){
  let ms=0,step=null
  const el=new Element(),nodes=new Map()
  el.querySelector=s=>{
    if(!nodes.has(s))nodes.set(s,new Element())
    return nodes.get(s)
  }
  const buttons={}
  el.querySelector('.zcplay').querySelectorAll=q=>{
    if(!el.innerHTML)throw Error('未挂载')
    if(!Object.keys(buttons).length){
      for(const [,key] of el.innerHTML.matchAll(/data-key="(\w+)"/g)){
        const b=new Element()
        b.dataset.key=key
        buttons[key]=b
      }
    }
    if(q.includes('data-held'))return Object.values(buttons).filter(b=>b.dataset.held)
    return Object.values(buttons).filter(b=>!q.includes(':not')||b.dataset.key!=='action')
  }
  const env={window:new Element(),document:new Element(),performance:{now:()=>ms},
    matchMedia:q=>({matches:mode!=='keyboard'&&q.includes('pointer:coarse')}),
    requestAnimationFrame:fn=>{assert.equal(step,null);step=fn;return 1},cancelAnimationFrame:()=>{step=null}}
  const saved=new Map(Object.keys(env).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]))
  let player
  try{
    Object.assign(globalThis,env)
    const factory=make[config.engine]
    const traced=c=>{
      const scene=factory(c)
      let last=''
      return {...scene,step(dt,input){
        const key=Object.keys(keys).filter(k=>input[k]).join('+')
        if(last!==key){
          const s=scene.snapshot()
          trace.push([s.tick,key||'release',s.selected,s.pending??''])
          last=key
        }
        scene.step(dt,input)
      }}
    }
    player=mountPlayer(el,trace?traced:factory,config,createGestures)
    el.querySelector('[data-start]').fire('click')
    function keyEvent(key,down){
      if(mode==='keyboard')window.fire(down?'keydown':'keyup',{code:keys[key]})
      else buttons[key].fire(down?'pointerdown':'pointerup',{pointerType:'touch',pointerId:1})
    }
    function wait(n){
      for(let i=0;i<n&&step;i++){
        const frame=step
        step=null
        ms+=1000/60
        frame(ms)
      }
    }
    const panel=el.querySelector('canvas')
    function point(x,y,kind='tap'){
      const r=panel.getBoundingClientRect()
      const event={button:0,pointerType:'touch',pointerId:7,isPrimary:true,
        clientX:r.left+x*r.width/960,clientY:r.top+y*r.height/540}
      panel.fire('pointerdown',event)
      wait(3)
      if(kind==='drag')panel.fire('pointermove',{...event,clientX:event.clientX+24})
      panel.fire(kind==='cancel'?'pointercancel':'pointerup',event)
    }
    const data=fn({point,wait,keyEvent,snapshot:()=>player.snapshot(),active:()=>!!step,
      direct:panel.dataset.direct==='true',instructions:el.querySelector('[data-instructions]').textContent})
    const s=player.snapshot()
    assert.equal(el.querySelector('[data-score]').textContent,s.score+' / '+s.target)
    assert.equal(el.querySelector('[data-hint]').textContent,s.hint)
    assert.equal(s.mode,s.status)
    return data
  }finally{
    player?.destroy()
    for(const [k,descriptor] of saved){
      if(descriptor)Object.defineProperty(globalThis,k,descriptor)
      else delete globalThis[k]
    }
  }
}

export function mounted(config,mode,tape,n,hold=1,trace=null){
  const inputs=new Map(tape)
  return playerRun(config,mode,({keyEvent,wait,active,snapshot})=>{
    for(let i=0;i<n&&active();i++){
      if(inputs.has(i-hold))keyEvent(inputs.get(i-hold),false)
      if(inputs.has(i))keyEvent(inputs.get(i),true)
      wait(1)
    }
    return snapshot()
  },trace)
}
