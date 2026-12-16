// Independent schedule and prices. Symbols A..H mean unique diners, not inputs.
import {createMarket,replay} from '../market.mjs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const flows={
  fair:{queue:['A.CC.EE..','BBBDDD.FF'],size:'122312',premium:'BCDF'},
  school:{queue:['A.C.EEGG.','BB.DDFFHH'],size:'11211211',premium:'CDFH'}
}
const goals={lunch:[5,16],volume:[6,15],capital:[5,24]}

// A prefix may be merged only with one at the same turn with all state relevant
// to later play identical. Keep first price separate to test opening strategies.
function signature(s){
  return [s.fruit,s.cash,s.sold,s.due,s.cargo,s.gone,s.prices[0],s.prices.at(-1)].join('/')
}
function next(s,t,k,p,delay,flow){
  let {fruit,cash,sold,due,cargo,gone}=s
  const guests=flow.queue.map(q=>q[t-1]).filter(x=>x!=='.'&&!gone.includes(x))
  const skip=p?guests.filter(g=>!flow.premium.includes(g)):[]
  if(k==='1'||k==='2'){
    const g=flow.queue[Number(k)-1][t-1]
    if(!guests.includes(g))return
    if(!skip.includes(g)){
      const need=Number(flow.size[g.charCodeAt(0)-65])
      if(fruit<need)return
      cash+=[0,3,5,8][need]+p
      fruit-=need
      sold++
      gone+=g
    }
  }else if(k!=='-'){
    const [qty,price]=k==='a'?[2,3]:[4,5]
    if(cash<price||cargo||t+delay>9||fruit+qty>6)return
    cash-=price
    cargo=qty
    due=t+delay
  }
  gone+=skip.join('')
  // Clear diners whose time slot has ended. Only current occupants can block later actions.
  gone=[...gone].filter(g=>flow.queue.some(q=>q[t]===g)).sort().join('')
  if([3,6,9].includes(t)&&fruit>0){sold++;fruit--;cash+=3}
  if(t+1===due){fruit+=cargo;cargo=due=0}
  return {fruit,cash,sold,due,cargo,gone,keys:s.keys+k,prices:t%3===1?[...s.prices,p]:s.prices,count:s.count}
}
function fields(s){return [s.fruit,s.funds,s.sold,s.van?.due||0,s.van?.amount||0]}
function inspect(crowd,delay){
  const first={fruit:2,cash:4,sold:0,due:0,cargo:0,gone:'',keys:'',prices:[],count:1}
  let layer=new Map([['',first]]),checked=0
  const config={crowd,delay}
  for(let t=1;t<=9;t++){
    const after=new Map()
    for(const s of layer.values()){
      const game=createMarket(config)
      for(const [i,k] of [...s.keys].entries())assert.ok(game.act(k,s.prices[Math.floor(i/3)]).ok)
      for(const p of t%3===1?[0,2]:[s.prices.at(-1)]){
        for(const k of '12as-'){
          const n=next(s,t,k,p,delay,flows[crowd])
          const result=game.act(k,p)
          checked++
          assert.equal(result.ok,!!n,crowd+delay+' '+s.keys+k+' '+p)
          if(!n)continue
          const actual=game.snapshot()
          assert.deepEqual(fields(actual),[n.fruit,n.cash,n.sold,n.due,n.cargo])
          assert.ok(n.fruit>=0&&n.fruit<=6&&n.cash>=0)
          game.undo()
          const id=signature(n)
          if(after.has(id))after.get(id).count+=s.count
          else after.set(id,n)
        }
      }
    }
    layer=after
  }
  const rows=[]
  for(const [goal,[orders,min]] of Object.entries(goals)){
    const row={config:{...config,goal},complete:0,won:0,openingBase:0,openingPlus:0}
    for(const s of layer.values()){
      const yes=s.cash>=min&&s.sold>=orders
      row.complete+=s.count
      const r=replay(row.config,s.keys,s.prices)
      assert.equal(r.status,yes?'won':'lost')
      if(yes){
        row.won+=s.count
        row[s.prices[0]?'openingPlus':'openingBase']+=s.count
      }
      const sample=yes?'win':'loss'
      row[sample]??={keys:s.keys,prices:s.prices,sold:s.sold,funds:s.cash,fruit:s.fruit}
    }
    assert.ok(row.won>0&&row.won<row.complete)
    rows.push(row)
  }
  return {checked,rows}
}

export function census(){
  const runs=Object.keys(flows).flatMap(crowd=>[1,2,3].map(d=>inspect(crowd,d)))
  const profiles=runs.flatMap(r=>r.rows)
  const slow=profiles.filter(p=>p.config.crowd==='fair'&&p.config.delay===3)
  assert.equal(slow.find(p=>p.config.goal==='volume').openingPlus,0)
  assert.equal(slow.find(p=>p.config.goal==='capital').openingBase,0)
  return {transitionsChecked:runs.reduce((n,r)=>n+r.checked,0),profiles}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)
  console.log(JSON.stringify(census(),null,2))
