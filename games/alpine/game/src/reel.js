// Rebuild a rider's own run from their inputs. Replays never feed the leaderboard.
import {enter,step,selectGear,dt} from './rules.js'
import {TAKE,LAND,clamp,outfits} from './course.js'
export function direct(run){
 if(!run.win||!run.done||!run.log?.length)throw Error('尚未完赛')
 const r=enter(run.cfg,run.c.drop),frames=[],segments=[],jumps=[]
 let cmd=0,change=0,axis=0,button=false
 let best=0,carve=0
 while(!r.done&&r.tick<run.tick){
   const m=run.log[cmd]
   if(m&&m[0]===r.tick+1){axis=m[1]/100;button=!!m[2];cmd++}
   while(run.changes?.[change]?.[0]===r.tick)selectGear(r,run.changes[change++][1])
   const prior=r.air
   step(r,axis,button,false)
   const {log,samples,changes,cuts,events,...visible}=r
   // rules never mutate an air descriptor or event after it has been issued.
   frames.push({...visible,cuts:[],events:events.slice(),samples:[]})
   const angle=Math.abs(r.edge)*.7+Math.abs(r.load)*.3
   if(!r.air&&!r.wing&&r.t>.98&&r.t<2.73&&angle>carve){best=r.tick-1;carve=angle}
   if(!prior&&r.air)jumps.push({in:r.tick-1,gear:r.gear,kind:r.air.trick,rank:0})
   if(prior&&!r.air&&jumps.length){
    const j=jumps.at(-1)
    j.out=r.tick-1
    j.rank=(r.events.find(v=>v.type==='landing')?.val||0)+(prior.top?310:0)
   }
 }
 if(r.marks!==run.marks||!r.done||r.elapsed!==run.elapsed||r.style!==run.style||r.passed!==run.passed||r.x!==run.x||r.stamps!==run.stamps)throw Error('实跑与回放不一致')
 const find=d=>Math.max(0,frames.findIndex(s=>s.d>=d))
 const add=(label,view,start,end,rate=1)=>{
   const first=Math.max(0,Math.round(start),segments.length?segments.at(-1).end+1:0)
   const last=Math.min(r.tick-1,Math.round(end))
   if(last-first<26)return
   const duration=(last-first+1)*dt/rate
   segments.push({label,view,first,end:last,rate,duration})
 }
 const c=r.c,tip=r.tick-1
 const jump=jumps.filter(j=>j.out!==undefined&&j.in<tip-76).sort((a,b)=>b.rank-a.rank)[0]
 if(c.id==='tour'){
    const label=q=>outfits[frames[q].sport].name
    const begin=find(50)
    add(label(begin)+'出发','carve',6,Math.min(begin,135),.89)
    for(const [start,end] of [[0,308],[308,704],[704,1100]]){
      const hit=jumps.find(j=>j.out!==undefined&&frames[j.in].d>=start&&frames[j.in].d<end&&j.out<=find(end)-9)
      if(start===308){
        const q=find(418)
        add(label(q)+'过林道','carve',q-59,q+46,.87)
      }
      const hero=start===704?jumps.find(j=>j.out!==undefined&&Math.abs(frames[j.in].d-895)<1.1)||hit:hit
      if(hero)add(label(hero.in)+' · '+frames[hero.in].stunt.label,'spin',hero.in-10,hero.out+9,.76)
    }
  }else if(c.start<TAKE||c.start>=LAND){
    const end=Math.min(best+46,(jumps[0]?.in??tip)-16,jump?jump.in-30:tip-96)
    const skid=carve>.31&&end>best
    add(skid?outfits[frames[best].gear].name+'压弯':'山脊出发','carve',skid?best-41:3,skid?end:Math.min(118,end),.81)
    if(jump)add(frames[jump.in].stunt.label,'spin',jump.in-11,jump.out+12,.69)
 }
 if(c.end>TAKE&&c.start<LAND){
   add('跃入冰谷','start',find(Math.max(c.start,TAKE-21)),find(TAKE+56),.95)
   add('冰桥穿越','wing',find(1264),find(1352),.87)
 }
 if(c.end>LAND&&c.start<LAND)add('落雪加速','land',find(LAND-31),find(LAND+27),.94)
 if(c.id==='dash'&&c.length>300&&jump?.out<tip-255){
  const last=jumps.find(j=>j.out&&j.in>jump.out+50&&j.out<tip-63)
  if(last)add(frames[last.in].stunt.label,'spin',last.in-13,last.out+14,.81)
 }
 add(c.flyingEnd?'凌空冲线':c.id==='dash'?'山脊冲线':'山麓冲线','finish',tip-109,tip,.86)
 const duration=segments.reduce((a,v)=>a+v.duration,0)
 function at(t){
  let part=0
  for(const shot of segments){
    if(t<shot.duration||part===segments.length-1){
      const phase=clamp(t/shot.duration)
      const index=Math.min(shot.end,shot.first+Math.floor(phase*(shot.end-shot.first+1)))
      return {s:frames[index],shot,part,phase,index}
    }
    part++;t-=shot.duration
  }
 }
 return {segments,at,duration}
}
