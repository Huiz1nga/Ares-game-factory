// node examples.mjs。只读独立算法，所有输入均为公开合成样本。
import {analog,edges,touches,wheel,jumps,cues,yieldsFor,deal,replay} from './index.mjs'

const noisy=[0,.33,.31,.34,.30,.35,.29,.20,0]
const physical=[{kind:'down',id:1,button:'right'},{kind:'down',id:2,button:'right'},
  {kind:'up',id:1},{kind:'cancel',id:2}]
const reverse=[...Array(30).fill(1),...Array(30).fill(-1)]
const response=rate=>{
  const t=wheel(reverse,{rate})
  return {reach:t.indexOf(.4)+1,reverse:t.indexOf(-.4)-29}
}
const probes=offset=>{
  const frame=12
  return Array.from({length:25},(_,i)=>({
    on:offset<=0 ? i>=frame : i<frame,
    down:i===frame+offset
  }))
}
const offsets=Array.from({length:21},(_,i)=>i-10)
const allowed=windows=>offsets.filter(i=>jumps(probes(i),windows).length)
const foot=[[.2,1],[.01,.1],[.2,1],[.01,.1],[.02,.2],[.04,.6],[.02,.1],[.2,1]]
const pieces=Array.from({length:10},()=>({item:'leaf',amount:1}))

function* orders(cards, front=[]) {
  if (!cards.length) { yield front; return }
  for (let i=0;i<cards.length;i++)
    yield* orders(cards.filter((_,j)=>j!==i), front.concat(cards[i]))
}
const deck=[1,2,3,4,5,6].map((cost,i)=>({id:'c'+i,cost}))
const count={total:0,unaffordableA:0,unaffordableB:0,swapped:0}
for (const cards of orders(deck)) {
  const a=deal(cards,3,3,false), b=deal(cards)
  count.total++
  count.unaffordableA+=Number(!a.affordable)
  count.unaffordableB+=Number(!b.affordable)
  count.swapped+=Number(b.swapped)
}

const trial=changes=>({complete:true,attempt:{at:8,manual:true,assisted:false,
  decisions:1,seedSame:true,rulesSame:true,savedCopy:false,...changes}})
const common=[{complete:true},trial({manual:false}),trial({decisions:0}),
  trial({assisted:true}),trial({at:34}),trial({}),{complete:false}]
const control=replay([...common,{complete:true}])
const variant=replay([...common,trial({rulesSame:false,savedCopy:true})])

export const examples={
  axis:{single:edges(noisy,.32,.32).presses,dual:edges(noisy).presses,
    equalResidual:[analog(.15+.85/2,.15),analog(.06+.94/2,.06,.6)].map(v=>+v.toFixed(3))},
  fingers:{global:touches(physical,false),owned:touches(physical)},
  steering:{instant:response(null),limited:response(2.5)},
  jump:{direct:allowed({lateMs:0,earlyMs:0}),buffered:allowed({})},
  cue:{instant:cues(foot,{hold:1,stay:[.03,.45]}),stable:cues(foot)},
  resource:{splitA:yieldsFor(pieces,1100,false).leaf.total,splitB:yieldsFor(pieces).leaf.total,
    batch:yieldsFor([{item:'leaf',amount:10}]).leaf.total},
  deal:count,
  retry:{syntheticOnly:true,control,variant}
}
console.log(JSON.stringify(examples,null,2))
