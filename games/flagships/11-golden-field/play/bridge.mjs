import {validRules} from './loop.mjs'
const slug='tidebreak'
const web=location.protocol==='https:'||location.protocol==='http:'
const packed=document.documentElement.hasAttribute('data-portable')
const original=packed?'<!doctype html>\n'+document.documentElement.outerHTML:''
const parentHost=web&&parent!==window
const send=(k,payload)=>{if(parentHost)parent.postMessage({type:'ZAOCHANG_'+k,payload:{slug,...payload}},location.origin)}
function readHash(){
  try{
    const v=new URLSearchParams(location.hash.slice(1)).get('s')
    if(!v)return null
    const source=v.startsWith('{')?v:atob(v.replaceAll('-','+').replaceAll('_','/'))
    const obj=JSON.parse(source)
    return validRules(obj.rules??obj)
  }catch{return null}
}
export async function bootRules(){
  const base=validRules(JSON.parse(document.getElementById('initial-rules').textContent))
  let r
  if(!packed&&web){
    try{r=validRules(await (await fetch('./rules.json')).json())}catch{}
  }
  return readHash()||r||base
}
export function bridge(game){
  const current=()=>({rules:{...game.rules()},pendingRestartKeys:game.isActive()?['hull','mode'].filter(k=>game.rules()[k]!==game.state().rules[k]):[]})
  const listener=e=>{
    if(!parentHost||e.source!==parent||e.origin!==location.origin||!e.data||!e.data.type)return
    const m=e.data
    switch(m.type){
      case 'ZAOCHANG_APPLY_RULES':{
        const next=validRules(m.rules??m.payload,game.rules())
        const seq=m.requestSeq
        if(!Number.isSafeInteger(seq)||seq<0||!next||!Object.keys(m.rules??m.payload).length){
          send('RULES_REJECTED',{requestSeq:seq,reason:'invalid_rules',...current()})
          return
        }
        game.apply(next)
        send('RULES_CHANGED',{requestSeq:seq,...current()})
        break
      }
      case 'ZAOCHANG_PAUSE':m.paused===false?game.resume():game.pause();break
      case 'ZAOCHANG_RESUME':game.resume();break
      case 'ZAOCHANG_RESTART':game.restart();break
      case 'ZAOCHANG_DISPOSE':window.removeEventListener('message',listener);game.dispose();break
    }
  }
  window.addEventListener('message',listener)
  send('READY',{...current(),version:1})
  return {receipt(s){
    send('PLAY_RECEIPT',{score:s.score,outcome:s.phase,seconds:Math.round(s.elapsed),beacons:s.beacons,parries:s.parries,
      releases:s.releases,full:s.full,chains:s.chains,kills:s.kills,rules:{...s.rules},perks:[...s.perks]})
  }}
}
export async function download(rules){
  const initial=validRules(rules)
  if(!initial)throw Error('规则不完整')
  const template=packed?original:await (async()=>{
    const r=await fetch('../release/Tidebreak.html',{cache:'no-store'})
    if(!r.ok)throw Error('请先打包')
    return r.text()
  })()
  const matcher=/(<script type="application\/json" id="initial-rules">)[\s\S]*?(<\/script>)/
  if(!template.includes('data-portable')||!matcher.test(template))throw Error('离线文件缺少配置')
  const result=template.replace(matcher,(_,a,b)=>a+JSON.stringify(initial)+b)
  const url=URL.createObjectURL(new Blob([result],{type:'text/html;charset=utf-8'}))
  const a=document.createElement('a')
  a.href=url;a.download='潮汐回路-'+(initial.mode==='duel'?'对决-':'')+(initial.sky==='dusk'?'暮霞':'晴昼')+'-'+initial.hull+'-'+initial.chargeMs+'ms.html'
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
  return a.download
}
export const canExit=web&&parent===window&&location.pathname.includes('/lab/tidebreak/')
export const sourceView=!packed
