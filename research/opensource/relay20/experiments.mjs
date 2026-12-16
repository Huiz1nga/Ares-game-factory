import {createScene,base,spec,keys,record,compare,reference} from './examples.mjs'
import {judge,tape,race} from './index.mjs'
export const policies=[
  {deadline:46,settle:0,title:'立即停'},
  {deadline:46,settle:3,title:'等 3 步'},
  {deadline:46,settle:4,title:'等 4 步'},
  {deadline:47,settle:4,title:'晚关 1 步'}
]
export function checkGrid(){
  const rows=[]
  for(const feel of ['snap','flow','weight'])for(const difficulty of ['easy','normal','hard'])
  for(const seed of [1,2,3,4,9,31,76,822,4013,9999]){
    const config={...base,feel,difficulty,seed}
    const {press,windup,finish}=reference(config)
    const deadline=press[1]
    const test=(settle,stop=deadline)=>record(spec({config,deadline:stop,settle}),press)
    const strict=test(0),full=test(windup),before=test(windup,deadline-1),less=windup?test(windup-1):null
    const uniform=test(4),large=test(12)
    const empty=record(spec({config,deadline,settle:12}),[])
    rows.push({feel,difficulty,seed,press,windup,finish,strict:strict.ok,full:full.ok,earlyCut:before.ok,less:less?.ok??null,uniform:uniform.ok,
      actual:full.finish,used:large.extra,empty:empty.ok})
  }
  return rows
}
function compact(r){
  return [r.ok,r.reason,r.finish,r.extra,r.atCut?.pending??0,r.perfect,r.energy,r.strokes,r.contacts,r.opened]
}
// UI 的有限组合全部交给本地原引擎，不用展示逻辑自行推断成绩。
export function labData(){
  const columnNames=['ok','reason','finish','extra','pendingAtCut','perfect','energy','strokes','contacts','opened']
  return {
    columnNames,
    reference:[27,44],
    first:27,
    values:Array.from({length:17},(_,i)=>33+i),
    policies:policies.map(({deadline,settle,title})=>{
      const ranks=['quality','speed'].map(order=>{
        const c=spec({deadline,settle,order}),a=keys(c,[27,44])
        const rows=[]
        for(let n=33;n<=49;n++)rows.push(keys(c,[27,n]))
        rows.push(keys(c,[]),tape(c,Array.from({length:c.deadline},(_,i)=>i>=26?16:0)),tape(c,[8,...Array(c.deadline-1).fill(0)]))
        return rows.map(entry=>race(createScene,c,a,entry))
      })
      return {deadline,settle,title,a:compact(ranks[0][0].reference),rows:ranks[0].map((duel,i)=>{
        const other=ranks[1][i]
        if(JSON.stringify(duel.challenger)!==JSON.stringify(other.challenger))throw Error('排序不该影响过关')
        return {b:compact(duel.challenger),byOrder:[duel.verdict,other.verdict]}
      })}
    })
  }
}
export function evidence(){
  const c=spec()
  const close=compare(c,[27,46])
  const worse=compare(c,[27,37])
  const faster=compare(spec({order:'speed'}),[27,37])
  const overrun=compare(c,[27,47])
  const relaxed=compare(spec({deadline:47}),[27,47])
  const held=tape(c,Array.from({length:c.deadline},(_,i)=>i>=26?16:0))
  const badSeed=keys(spec({config:{...base,seed:base.seed+1}}),[27,44])
  return {challenge:c,inputs:{reference:keys(c,[27,44]),last:keys(c,[27,46]),held},duels:{close,worse,faster,overrun,relaxed},
    failures:{
      strict:record(spec({settle:0}),[27,46]),
      short:record(spec({settle:3}),[27,46]),
      tooSoon:record(c,[27,36]),
      empty:record(c,[]),
      held:judge(createScene,c,held),
      restOnly:judge(createScene,c,tape(c,[8,...Array(c.deadline-1).fill(0)])),
      badSeed:judge(createScene,c,badSeed),
      extraInput:judge(createScene,c,tape(c,[...held.inputs,16])),
      claimedScore:judge(createScene,c,{...held,score:100})
    }}
}
