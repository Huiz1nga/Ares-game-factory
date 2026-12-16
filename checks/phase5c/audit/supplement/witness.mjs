// Independent comparisons on consecutive observable states. No production tests, tips, guides or high-level verdicts.
import {must} from '../bridge/plan.mjs'
const resources=['oil','rope','fox','owl']
const loc=(a,b)=>a.x===b.x&&a.y===b.y
const between=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b
const flightPt=(s,k)=>Math.round(s.ball[k]*1000)/1000
const center=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const kinds=['pulse','stealth','quest','idle','sport','story']
export function witness(engine,initial){
  must(kinds.includes(engine)&&initial.status==='playing'&&!initial.score&&initial.target===5,'invalid observation opening')
  const records=[]
  let intent=null,launch=null,held=null,prior=0,tick=0
  const counts={}
  function step(a,b,m){
    tick++
    const down=m&~prior,up=prior&~m,d=b.score-a.score,press=!!(down&16)
    const put=(kind,...data)=>{
      counts[kind]=(counts[kind]??0)+1
      records.push([tick,kind,b.score,...data])
    }
    must(a.status==='playing'&&['playing','won','lost'].includes(b.status)&&Number.isInteger(d)&&(d===0||d===1)&&b.target===5&&b.score<=5,'illegal score change')
    if(b.status==='won')must(d===1&&b.score===5,'unearned win')
    let earned=false
    if(engine==='pulse'){
      must(a.period===36&&a.bpm===100&&b.period===a.period&&b.bpm===a.bpm,'unexpected normal bpm')
      const n=a.next,key={left:1,right:2,action:16}[n.key]
      const mask=n.key==='action'?16:3
      must(b.tick===a.tick+1&&b.score===Math.floor(b.hits/b.phrase)&&b.goal===b.phrase*5,'invalid phrase')
      const inWindow=at=>between(b.tick-at,-a.earlyTicks,a.lateTicks)
      if(!a.holding&&b.holding){
        must((down&key)&&n.end>n.start&&inWindow(n.start),'untimed head')
        held=n.id;put('hold',n.id,b.tick-n.start)
      }
      if(b.hits>a.hits){
        if(n.end>n.start)must(held===n.id&&a.holding&&(up&key)&&inWindow(n.end),'untimed tail')
        else must((down&key)&&(m&mask)===key&&inWindow(n.start),'untimed tap')
        must(b.hits===a.hits+1&&b.combo===a.combo+1&&b.misses===a.misses,'beat reuse')
        held=null;put('note',n.id,key,b.tick-n.end,b.hits)
        earned=b.hits%b.phrase===0
      }
    }else if(engine==='story'){
      if(press&&!a.confirming)intent={index:a.selected,tick}
      if(a.confirming&&!b.confirming&&b.cancelled&&a.phase===b.phase&&b.selected!==a.selected){
        put('cancel',a.pendingSelection,b.selected);intent=null
      }
      if(a.phase!==b.phase){
        must(intent&&(press||a.confirming&&a.pendingSelection===intent.index)&&
          tick-intent.tick===a.confirmWindow,'no bound confirmation')
        if(a.phase==='choice'){
          must(b.phase==='reply'&&b.actor===a.options[intent.index].actor&&!d&&
            resources.every(k=>b.committed[k]===a.committed[k]),'preview changed ledger')
          put('preview',b.actor,tick-intent.tick)
        }else if(b.revisions<a.revisions){
          must(!d&&a.selected===0&&a.history.length===b.history.length,'invalid undo')
          put('undo')
        }else{
          const entry=b.history.at(-1)
          must(a.phase==='reply'&&a.selected===1&&b.history.length===a.history.length+1&&entry.actor===a.actor&&
            resources.every(k=>b.committed[k]===a.committed[k]+entry.delta[k]&&b.committed[k]===a.stock[k])&&
            resources.some(k=>entry.delta[k]!==0),'unbound story ledger')
          put('commit',entry.actor,tick-intent.tick,...resources.map(k=>b.committed[k]),b.clues)
          earned=b.status!=='lost'
        }
        intent=null
      }else must(b.history.length===a.history.length&&resources.every(k=>a.committed[k]===b.committed[k]),'silent story commit')
    }else if(engine==='stealth'){
      if(b.steps!==a.steps){
        must(b.steps===a.steps+1&&a.next&&a.cells[a.next.y*a.cols+a.next.x]!=='wall'&&
          Math.abs(a.next.x-a.x)+Math.abs(a.next.y-a.y)===1,'through wall')
        put('step',a.next.x,a.next.y)
      }
      if(b.lives<a.lives)put('caught',b.lives)
      for(const [i,p] of b.pads.entries())if(p.marked&&!a.pads[i].marked){
        must(loc(b,p)&&!(m&15)&&!b.moving&&a.rest+1===b.restFrames,'unearned stamp');put('stamp',i)
      }
      if(d){
        must(press&&!a.stunned&&!a.moving&&loc(a,a.mail)&&a.pads.every(p=>p.marked)&&
          loc(b.anchor,a.mail)&&b.lives===a.lives,'undelivered letter')
        put('post',a.mail.x,a.mail.y,a.steps,a.exposed);earned=true
      }
    }else if(engine==='quest'){
      if(a.phase!=='run'&&b.phase==='run'){
        must(press&&b.mission&&b.active.length===2&&new Set(b.active.map(o=>o.id)).size===2&&
          b.nodes.length===b.mission.count,'no accepted contract')
        put('depart',...b.active.map(o=>o.id),b.mission.stars,b.mission.fruit)
      }
      if(a.phase==='run'&&b.cursor>a.cursor){
        const n=a.next
        must(n&&a.x<n.x&&b.x>=n.x&&b.cursor===a.cursor+1,'skipped fork')
        const h=a.height+(b.height-a.height)*(n.x-a.x)/(b.x-a.x)
        const got=b.nodes[a.cursor].taken,both=got==='both'
        must(both?b.casts===a.casts+1:got===(h>=42?'star':'fruit'),'wrong fork result')
        must(b.fruits-a.fruits===Number(both||h<42)&&b.stars-a.stars===(both||h>=42?1+a.link:0),'fabricated item')
        put('fork',a.cursor,Math.round(h),b.stars,b.fruits,b.stamina)
      }
      if(d){
        const entry=b.history.at(-1)
        must(a.phase==='run'&&b.phase==='report'&&a.x<a.finish&&b.x>=a.finish&&a.cursor===a.nodes.length&&
          a.stars>=a.mission.stars&&a.fruits>=a.mission.fruit&&b.history.length===a.history.length+1&&
          entry.stars===a.stars&&entry.fruit===a.fruits&&entry.team.every((id,i)=>id===a.active[i].id)&&
          entry.path.length===a.nodes.length&&entry.path.every((v,i)=>v&&v===a.nodes[i].taken),'invalid mission')
        put('delivery',a.stars,a.fruits,entry.bond);earned=true
      }
    }else if(engine==='idle'){
      const transit=k=>b.cargo.filter(p=>p.type===k).reduce((sum,p)=>sum+p.units,0)
      must(b.ore===b.oreArrived-2*b.refined&&b.oreArrived+transit('ore')===b.mined&&b.ore>=0,'ore balance')
      must(b.produced===b.crystalArrived+transit('crystal')&&b.crystals+b.consumed+b.sold===b.crystalArrived&&
        between(b.crystals,0,b.capacity),'crystal balance')
      must(b.coins>=0&&b.coins+b.invested+b.builtCost===initial.coins+b.income+b.passive,'cash balance')
      const applied=press||a.pending
      if(b.invested>a.invested){
        must(applied&&b.capacity>a.capacity,'passive upgrade')
        put('upgrade',b.selected,b.invested,b.capacity)
      }
      if(b.sold>a.sold){must(applied&&b.income-a.income===b.price,'invalid sale');put('sell',b.price)}
      if(b.bursts>a.bursts){must(applied&&a.charge>=2&&b.heat>a.heat,'free boost');put('burst',a.charge)}
      if(d){
        must(applied&&b.selected===3&&b.consumed-a.consumed===a.buildCrystals&&
          b.builtCost-a.builtCost===a.buildCash&&a.capacity>=a.buildCrystals,'unpaid build')
        put('build',b.consumed,b.builtCost,b.crystals,b.coins);earned=true
      }
    }else if(engine==='sport'){
      if(b.shots>a.shots){
        if(a.receive){
          must(press&&a.phase==='receive'&&b.phase==='return'&&between(a.age+1/60-a.receive.duration,-a.receive.window,a.receive.window)&&
            Math.abs(b.player-b.ball.x)<=a.receive.radius,'outside volley')
        }else must((up&16)&&a.phase==='charge'&&b.phase==='swing'&&a.power===b.power,'charge without release')
        launch={tick,shots:b.shots};put('shot',Math.round(b.aim*1000),Math.round(b.power*1000),b.reply)
      }
      if(d){
        must(launch&&launch.shots===b.shots&&launch.tick<tick&&b.attempt===a.attempt+1&&
          b.phase==='result'&&b.hp===a.hp,'no flight')
        if(a.goal)must(a.phase==='flight'&&Math.abs(b.ball.x)<=b.goal.half-.12&&b.ball.y<=b.goal.height-.12&&
          Math.abs(b.ball.z-a.distance)<1e-5,'outside goal')
        else if(a.hole)must(a.phase==='flight'&&center(b.ball,a.hole)<1e-6&&b.ball.y<0&&
          center(a.ball,a.hole)<a.hole.radius+.5,'outside cup')
        else must(a.phase==='return'&&Math.abs(b.ball.x)<=4.99&&Math.abs(b.ball.x-b.rival)>1.16&&
          Math.abs(b.ball.z-20.35)<1e-5,'no legal return')
        put('point',flightPt(b,'x'),flightPt(b,'z'),tick-launch.tick);launch=null;earned=true
      }
    }
    must(Boolean(d)===earned,'unattributed point')
    prior=m
  }
  return {step,records,counts}
}
