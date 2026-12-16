// Only the visible controls, configuration and an input frame travel with a
// challenge. Progress, statistics, personal records and render state are derived.
import {enter,step} from './src/rules.js'
import {configure} from './src/course.js'
const guard=(ok)=>{if(!ok)throw Error('接力挑战记录无效')}
export const pilot=(s)=>{const g=s.next, k=s.sport,dx=g?g.x-s.x:0,dist=g?g.d-s.d:0
 const delay=k==='board'?(s.zone===1?17:13):40
 let steer=dist<delay?(dx-.105*s.v)*.285:0
 if(k==='ski'&&s.air&&s.air.start+s.air.length-s.d<10)steer=0
 const act=k==='bike'||k==='wing'&&g?.i%3===1&&dist<15||k==='ski'&&!s.air
 return [Math.round(Math.max(-1,Math.min(1,steer))*8)/8,act]}
export function teamRun(options){
 const s=enter({...options,course:'tour'})
 let buttons
 while(!s.done&&s.tick<12000){
    if(s.tick%5===0)buttons=pilot(s)
    step(s,...buttons)
 }
 guard(s.win)
 return s
}
export function tickReader(log){
 let i=0,a=0,b=false
 return (s)=>{
    if(log[i]?.[0]===s.tick+1){
      a=log[i][1]/100;b=!!log[i][2];i++
    }
    step(s,a,b)
 }
}
export function playTo(cfg,log,tick){
 const s=enter(cfg),read=tickReader(log)
 while(s.tick<tick&&!s.done)read(s)
 guard(s.tick===tick&&!s.done)
 return s
}
const stamp=(s)=>({tick:s.tick,d:s.d,score:s.passed,style:s.style,penalty:s.penalty,
 x:s.x,v:s.v,sport:s.sport,zone:s.zone,index:s.index,marks:s.marks})
const elapsed=(a,b)=>10*Math.round(100*((b.tick-a.tick)/60+b.penalty-a.penalty))
export const record=(a,b)=>({score:b.passed-a.score,style:b.style-a.style,ms:elapsed(a,b)})
export function contest(raw){
 guard(raw&&raw.version===1&&['team','local'].includes(raw.from))
 guard(Object.keys(raw).sort().join(',')==='at,cfg,from,log,version')
 const cfg=configure(raw.cfg)
 guard(cfg.course==='tour'&&Object.keys(raw.cfg).length===6)
 guard(Number.isSafeInteger(raw.at)&&raw.at>0&&raw.at<=12000)
 guard(Array.isArray(raw.log)&&raw.log.length>0&&raw.log.length<=12000)
 let prev=0
 for(const a of raw.log){
   guard(Array.isArray(a)&&a.length===3&&a.every(Number.isSafeInteger)&&a[0]>prev&&a[0]<=12000&&Math.abs(a[1])<=100&&[0,1].includes(a[2]))
   prev=a[0]
 }
 const s=enter(cfg),read=tickReader(raw.log)
 while(!s.done&&s.tick<raw.at)read(s)
 guard(!s.done&&s.tick===raw.at&&s.index+3<=s.c.gates.length)
 const source=stamp(s),end=source.index+3
 while(s.index<end&&!s.done&&s.tick<12000)read(s)
 guard(s.index===end)
 const entry={version:1,from:raw.from,cfg,at:raw.at,log:s.log}
 return {entry,source,end,opponent:record(source,s)}
}
// Only in the run-out lane with fewer than three gates does the button say
// "挑战最后三门". That path picks the start of the run-out, before gate 34.
export function cut(run,frame,from){
 const tooLate=run.c.gates.length-3
 const clip=run.c.gates[tooLate-1].d
 const s=enter(run.cfg),read=tickReader(run.log)
 let guardTick=0
 while(s.tick<frame&&!s.done){
   read(s)
   if(!guardTick&&s.d>=clip+3)guardTick=s.tick
 }
 let at=Math.max(1,s.tick)
 if(s.index>tooLate||s.done)at=guardTick
 return contest({version:1,from,cfg:run.cfg,at,log:run.log})
}
export function comeback(trial){
 const s=playTo(trial.entry.cfg,trial.entry.log,trial.entry.at)
 guard(JSON.stringify(stamp(s))===JSON.stringify(trial.source))
 return s
}
export function shareReply(trial,run){
 guard(run.index===trial.end)
 const next=contest({...trial.entry,from:'local',log:run.log})
 guard(JSON.stringify(next.source)===JSON.stringify(trial.source))
 guard(JSON.stringify(next.opponent)===JSON.stringify(record(trial.source,run)))
 return next
}
export function readGift(){
 const node=document.getElementById('trail-run')
 guard(node.textContent.length<360000)
 const raw=JSON.parse(node.textContent)
 if(raw&&Object.keys(raw).length===0)return null
 return contest(raw)
}
export function giftHTML(raw,doc=document){
 const trial=contest(raw)
 const val=k=>doc.getElementById('trail-'+k).textContent
 const tokens={SHELL:val('shell'),STYLE:val('style'),CODE:val('engine'),PASS:JSON.stringify(trial.entry)}
 const shell=new TextDecoder().decode(Uint8Array.from(atob(tokens.SHELL),x=>x.charCodeAt(0)))
 return shell.replace(/%%(SHELL|STYLE|CODE|PASS)%%/g,(_,name)=>tokens[name])
}
export async function exportGift(trial){
 let doc=document
 if(!window.ALPINE_PACKED){
   const reply=await fetch('./trail-offline.html',{mode:'same-origin',cache:'no-store'})
   if(!reply.ok)throw Error('无法取得离线模板')
   doc=new DOMParser().parseFromString(await reply.text(),'text/html')
 }
 const data=giftHTML(trial.entry,doc)
 const url=URL.createObjectURL(new Blob([data],{type:'text/html;charset=utf-8'}))
 const a=document.createElement('a');a.download='燃雪山脊-三门挑战-'+(trial.source.index+1)+'-'+trial.entry.at+'.html'
 a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),10000)
}
