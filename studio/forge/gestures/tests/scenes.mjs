import {createGestures} from '../index.mjs'
export const names=['workshop','idle','deck','story','collect','merge','circuit','tactics']
export const extra=['settle','logic','quest']
export const all=[...names,...extra]
export const patterns=['sweep','switch','pulse']
export const worlds=['ink','dusk','neon','alpine']
export const engines=Object.fromEntries(await Promise.all(all.map(async name=>[
  name,(await import('../../../../production/forge/'+name+'/index.mjs')).createScene])))
export const config=(engine,pattern='sweep',rest={})=>({
  engine,pattern,world:'ink',difficulty:'normal',target:5,feel:'flow',seed:81,...rest})
export const setup=cfg=>({g:engines[cfg.engine](cfg),a:createGestures(cfg)})
export function frames(g,a,n=42){
  const trace=[]
  for(let i=0;i<n;i++){
    const input=a?.step(g.snapshot())
    if(input)trace.push([i,Object.keys(input)[0]])
    g.step(1/60,input||{})
  }
  return {s:g.snapshot(),trace}
}
// Centres on the actual canvas, separate from the adapter's hit testing.
export function center(cfg,s,i){
  const {engine:e,pattern:p}=cfg
  if(e==='workshop')return [[130,362,598,830][i],395]
  if(e==='idle')return [132+232*i,468]
  if(e==='deck')return [199+281*i,332]
  if(e==='story'||e==='quest')return [[247,713][i],470]
  const c=s.cols,r=s.rows,x=i%c,y=Math.floor(i/c)
  if(e==='settle')return [338+(x-2)*[108,115,122][y],[189,296,409][y]]
  if(e==='logic')return [152+x*82,140+y*72]
  if(e==='merge')return [275+x*82,125+y*82]
  if(e==='circuit'){
    const k=p==='switch'?92:p==='pulse'&&c===7?111:119
    return [480-c*k/2+(x+.5)*k,269-r*k/2+(y+.5)*k]
  }
  if(e==='tactics')return [480+(x-3)*(92+y*1.8),132+y*78]
  const pitch=p==='switch'?Math.min(169,746/c):p==='pulse'?135:106
  const px=480+(x-(c-1)/2)*pitch*(p==='switch'?1:.95+.042*y)
  const py=p==='sweep'?173+y*103:p==='switch'?181+y*109:r===4?151+y*70:r===3?157+y*93:189+y*135
  return [px,py]
}
export function cell(cfg,s,second=false){
  const {engine,pattern}=cfg
  if(engine==='workshop')return second?1:0
  if(engine==='idle')return pattern==='pulse'?0:second?0:1
  if(engine==='deck')return second?1:2
  if(engine==='story')return 1
  if(engine==='merge')return 29
  if(engine==='circuit')return pattern==='pulse'?s.cols*3-1:
    s.tiles.findLastIndex(t=>t.ports&&t.ports!==15&&!t.source)
  if(engine==='tactics')return s.legal.findLast(k=>k!==s.waitCell)
  if(engine==='collect'){
    if(pattern==='sweep'){
      if(second)return s.decor[0].cell
      const j=s.request.at
      return s.available.find(i=>Math.abs(i%7-j%7)+Math.abs(Math.floor(i/7)-Math.floor(j/7))===1)
    }
    return second?s.selected:s.available.at(-1)
  }
}
export const examples=names.flatMap((e,n)=>patterns.map((p,k)=>config(e,p,{
  world:worlds[(n+k)%4],feel:['flow','snap','weight'][k],difficulty:['normal','easy','hard'][k],
  seed:117+n*33+k,target:[3,5,7][k]})))
