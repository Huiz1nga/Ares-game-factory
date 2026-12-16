// Reconstruct constraints from the two visible sentences and the fields printed on each ticket.
// This file does not import the bot, decode the PRNG or inspect private scene state.
import {createScene} from '../index.mjs'
import {pathToFileURL} from 'node:url'

function ensure(ok,message) { if (!ok) throw Error(message) }
function timeOf(s) {
  const m=s.match(/(\d\d):(\d\d)/)
  return Number(m[1])*60+Number(m[2])
}
export function infer({notes:[a,b],options:cards,pattern,difficulty}) {
  if(pattern==='pulse') {
    let at=cards.findIndex(c=>a.endsWith(c.town))
    const back=a.startsWith('终点')
    const answer=[]
    for(const symbol of b.match(/[山海]/g)) {
      const line=symbol==='山'?0:1
      const valid=[0,1,2].filter(i=>back ? cards[i].to[line]===at : cards[at].to[line]===i)
      ensure(valid.length===1 && valid[0]!==at,'ambiguous or empty hop')
      at=valid[0]
      answer.push(at)
    }
    ensure(answer.length===3,'missing transfer')
    return answer
  }
  let first,second
  if(pattern==='sweep') {
    const skew=Number(a.match(/(\d+)分/)?.[1]??0)
    const entered=timeOf(a)+(a.includes('慢')?1:-1)*skew
    const stamp=timeOf(b)
    first=o=>o.depart>=entered && o.depart<=entered+5
    second=o=>{
      const t=o.depart+o.minutes
      ensure(o.minutes>0 && t<1440,'invalid duration')
      return b.startsWith('最早') ? t>=stamp : b.startsWith('最晚') ? t<=stamp : t===stamp
    }
  } else {
    first=o=>a.includes('非')?!a.includes(o.mark):a.includes(o.mark)
    const n=Number(b.match(/\d+/)?.[0])
    second=o=>b.includes('非') ? o.stripes!==n : b.includes('或') ? b.includes(String(o.stripes)) :
      b.includes('奇') ? [1,3].includes(o.stripes) :
      b.includes('偶') ? [2,4].includes(o.stripes) :
      b.includes('至少') ? o.stripes>=n : b.includes('至多') ? o.stripes<=n : o.stripes===n
    if(difficulty!=='easy') {
      ensure(new Set(cards.map(c=>c.mark)).size===3 && new Set(cards.map(c=>c.stripes)).size===3,'duplicated features')
    }
  }
  const candidates = [0,1,2]
  const x=candidates.filter(i=>first(cards[i]))
  const y=candidates.filter(i=>second(cards[i]))
  const z=x.filter(i=>y.includes(i))
  ensure(x.length===2 && y.length===2 && z.length===1,'clue not necessary or not sufficient')
  return [candidates.find(i=>!x.includes(i)),candidates.find(i=>!y.includes(i)),z[0]]
}

function campaign() {
  const result={runs:0,cases:0,doubleEvidence:0,routeHops:0,clockPairs:0,receiptPairs:0,threeWay:0,sixOrders:0,destinations:[0,0,0]}
  const empty={}
  for(const pattern of ['sweep','switch','pulse']) {
    for(const difficulty of ['easy','normal','hard']) {
      let twins
      for(let seed=1;seed<=9999;seed++){
        const scene=createScene({seed,pattern,difficulty,target:7})
        const variant=(seed-1)%(pattern==='sweep'?3:6)
        if(variant===0) twins=[]
        for(let round=0;round<7;round++) {
          const s=scene.snapshot(), answer=infer(s)
          ensure(s.score===round && s.phase===0 && !s.errors && !s.settling,'invalid case start')
          if(pattern!=='pulse') {
            const fixed=JSON.stringify([s.options,s.selected])
            if(variant===0) twins.push({fixed,notes:s.notes,proof:new Set(),dest:new Set()})
            const group=twins[round]
            ensure(group.fixed===fixed,'card data changed')
            group.proof.add(answer.join())
            group.dest.add(answer[2])
            if(pattern==='sweep' && variant>0) {
              const changed=variant-1
              ensure(s.notes[changed]!==group.notes[changed] && s.notes[1-changed]===group.notes[1-changed],'counterfactual failed')
              if(variant===1) result.clockPairs++
              else {
                result.receiptPairs++
                ensure(group.dest.size===3,'timetable implies an answer')
                result.threeWay++
              }
            }
            if(pattern==='switch' && variant===5) {
              ensure(group.proof.size===6 && group.dest.size===3,'manifest shortcut')
              result.sixOrders++
            }
          }
          result.destinations[answer[2]]++
          if(pattern==='pulse') result.routeHops+=3
          else result.doubleEvidence++
          let pos=s.selected
          for (const next of answer) {
            if(next!==pos) {
              scene.step(1/60,(next-pos+3)%3===1?{right:true}:{left:true})
              scene.step(1/60,empty)
            }
            scene.step(1/60,{action:true})
            scene.step(1/60,empty)
            pos=next
          }
          if(round<6) {
            // A fresh button after release skips the receipt, never solves the next card.
            scene.step(1/60,{action:true})
            scene.step(1/60,empty)
          }
          result.cases++
        }
        const end=scene.snapshot()
        ensure(end.status==='won' && end.score===7 && !end.errors,'public-input replay failed')
        result.runs++
      }
    }
  }
  return result
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(campaign(),null,2))
}
