// Same-tab transfer only. The fragment is stripped on arrival, never sent to the server,
// never part of a saved recipe, never parsed as code. It carries no title or user text.
import {batonKit} from './baton.mjs'
const kit=batonKit()
export function encodeStep(point,config){
  const data=kit.clean(point,config)
  if(!data)return ''
  // Two bytes per run. The five command bits leave eleven for the length.
  // A run longer than 2047 is split, then merged before validation.
  let bytes=''
  for(let [m,n] of data.runs){
    while(n>0){
      const count=Math.min(n,2047)
      const w=(m<<11)|count
      bytes+=String.fromCharCode(w>>8,w&255)
      n-=count
    }
  }
  return '#step1-'+data.code+'-'+data.end+'-'+btoa(bytes).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}
export function decodeStep(hash,config){
  if(typeof hash!=='string'||hash.length>9640)return null
  const m=/^#step1-([0-9a-f]{8})-([0-9a-f]{8})-([\w-]+)$/.exec(hash)
  if(!m||m[1]!==kit.tag(config))return null
  let bits
  try{bits=atob(m[3].replaceAll('-','+').replaceAll('_','/'))}catch{return null}
  if(bits.length%2||bits.length>7200)return null
  const runs=[]
  for(let i=0;i<bits.length;i+=2){
    const w=(bits.charCodeAt(i)<<8)+bits.charCodeAt(i+1),count=w&2047,mask=w>>11
    if(!count)return null
    if(runs.at(-1)?.[0]===mask)runs.at(-1)[1]+=count
    else runs.push([mask,count])
  }
  const p=kit.clean({v:1,code:m[1],end:m[2],runs},config)
  return p&&encodeStep(p,config)===hash?p:null
}
export function liveCapture(create,c,link,button,goal,pause){
  if(!kit.supported(c))return {create,follow(){}}
  let tracker
  function watch(config){
    tracker=kit.track(create(config))
    return tracker.scene
  }
  // Read only the original film prefix before afterPrefix clears it for
  // recording the viewer's own moves. A share needs the exact selected state,
  // never pin()'s safe fallback, which may add a release or roll back a tick.
  function offer(node,recommended){
    const fallback=recommended&&kit.open(create,c,recommended)
    const recorded=tracker?.capture()
    const exact=recorded&&kit.open(create,c,{v:1,code:kit.tag(c),runs:recorded.runs,end:recorded.end})
    if(exact){
      const dest=new URL(link.href)
      const hash=encodeStep(exact.point,c)
      if(hash){
        node.hidden=false
        node.textContent='带走这一刻 · '+exact.s.score+'/'+exact.s.target+' ↗'
        node.title='在创作室保留现在的局面，再选择是否出题或改版'
        node.onclick=()=>{pause();dest.hash=hash;location.assign(dest)}
      }
    }
    const same=!!exact&&!!fallback&&exact.end===fallback.end&&JSON.stringify(exact.point.runs)===JSON.stringify(fallback.point.runs)
    return {fallback:fallback?.s,same}
  }
  function follow(){
    tracker.afterPrefix()
    button.hidden=true
    button.onclick=()=>{
      pause()
      let point
      try{point=tracker.pin(create,c)?.point}catch{}
      if(!point){
        goal.textContent=tracker.reason()||'这一步无法继续。请重试或直接做一个从头玩的版本。'
        return
      }
      const path=new URL(link.href)
      path.hash=encodeStep(point,c)
      if(!path.hash)return
      location.assign(path)
    }
    return ()=>{
      const hidden=!!tracker.reason()
      if(button.hidden!==hidden)button.hidden=hidden
    }
  }
  return {create:watch,follow,offer}
}
