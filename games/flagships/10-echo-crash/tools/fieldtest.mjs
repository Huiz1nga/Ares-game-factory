import {Race} from '../src/race.js'
import {mkdirSync,writeFileSync} from 'node:fs'
const [dir='qa/field',track='dock',id='3',trial='0']=process.argv.slice(2)
const r=new Race({},false,+id,track==='fast'?2:track!=='std',track==='pack'||track==='fast')
mkdirSync(dir,{recursive:true})
const cars=r.cars.map(m=>({id:m.id,type:m.spec.key,wait:0,stuck:0,flips:0,pass:0})),rescues=[],contacts=[],trace=[]
const recovery=r.recover.bind(r)
r.recover=(m=r.hero)=>{
 const info={id:m.id,t:+r.time.toFixed(2),s:Math.round(m.s),offset:+m.offset.toFixed(1),wrong:m.wrong,flipped:m.flipped,back:m.reverses,speed:+m.b.velocity.length().toFixed(2)}
 const ok=recovery(m)
 if(ok)rescues.push(info)
 return ok
}
const near=r.cars.map(()=>false)
let last=0,lead=0
for(let i=0;!r.finished&&i<20100;i++){
 const lift=trial==='1'&&r.time>2.7&&r.time<3.35||trial==='2'&&r.time>4.1&&r.time<5.3
 r.advance({gas:!lift,brake:false})
 for(const h of r.hits)if(h.t===r.t&&h.b!=null&&h.j>1800)contacts.push({t:+r.time.toFixed(2),a:h.a,b:h.b,j:Math.round(h.j),dv:+(h.deltaV||0).toFixed(2),type:h.type,s:Math.round(r.hero.s)})
 for(const m of r.cars){
   const c=cars[m.id],v=m.b.velocity.length()
   c.wait=r.time>2&&!m.retired&&!m.win&&v<1.85?c.wait+1:0
   c.stuck=Math.max(c.stuck,c.wait)
   if(c.invert!==true&&m.flipped)c.flips++
   c.invert=m.flipped
   if(m.id&&v>2&&m.s<r.hero.s-4&&near[m.id]){cars[0].pass++;near[m.id]=false}
   if(m.id&&m.s>r.hero.s+4)near[m.id]=true
 }
 if(i%60===0){
  const m=r.hero,h=m.b.velocity.length()
  trace.push([+r.time.toFixed(1),r.rank,Math.round(m.s),Math.round(h*3.6),m.gear,Math.round(m.rpm),+m.offset.toFixed(2),+m.health.toFixed(2),...r.cars.slice(1).map(o=>Math.round(o.s-m.s))])
 }
}
for(const m of r.cars){
 const c=cars[m.id]
 delete c.invert;delete c.wait
 Object.assign(c,{stuck:+(c.stuck/120).toFixed(1),reverse:m.reverses,tow:m.rescues,dist:Math.round(m.s),health:+m.health.toFixed(2),retired:m.retired,hubs:m.hubs,hubEvent:m.hubEvent,loss:m.loss,decisions:m.decisions})
}
const summary={track,id:+id,trial:+trial,done:!!r.hero.win,time:+r.time.toFixed(2),rank:r.rank,retired:r.cars.filter(m=>m.retired).length,hits:r.count,peak:Math.round(r.bestSpeed*3.6),health:Math.round(100*r.hero.health),loss:r.hero.loss,side:r.sideHits,chain:r.chain,maxChain:r.maxChain, detached:r.cars.reduce((n,m)=>n+m.hubs.filter(x=>x===1).length,0),bind:r.cars.reduce((n,m)=>n+m.hubs.filter(x=>x>=.65).length,0),pass:cars[0].pass,tow:rescues.length,heroTow:r.hero.rescues,flipTow:rescues.filter(e=>e.flipped).length,maxStuck:Math.max(...cars.map(c=>c.stuck)),flips:cars.reduce((v,c)=>v+c.flips,0)}
writeFileSync(dir+'/'+track+id+'-'+trial+'.json',JSON.stringify({summary,cars,rescues,contacts,trace},null,1))
console.log(JSON.stringify(summary))
