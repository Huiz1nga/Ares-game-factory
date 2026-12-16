// Traverse every completed run of market16 under the one-quote opening rule.
// Count effective price schedules, including repeated prices, not raw click events.
import {marketEngine} from '../../market16/market.mjs'
import {decisionDay} from '../day.mjs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const model=marketEngine()
const profiles=decisionDay(marketEngine)

export function recount(){
  const totals=[]
  for(const opening of [0,2]){
    const row={quote:3+opening,routes:0,capital:0,volume:0,both:0,neither:0,second:{}}
    const sim=model.createMarket(profiles.config('volume'))
    function walk(){
      const s=sim.snapshot()
      if(s.status!=='playing'){
        row.routes++
        const cash=s.sold>=5&&s.funds>=24,orders=s.sold>=6&&s.funds>=15
        const k=s.history[1].key
        const next=row.second[k]??={routes:0,capital:0,volume:0}
        next.routes++
        if(cash){row.capital++;next.capital++}
        if(orders){row.volume++;next.volume++}
        if(cash&&orders)row.both++
        if(!cash&&!orders)row.neither++
        assert.equal(s.status==='won',orders)
        return
      }
      for(const price of s.canPrice?[0,2]:[s.markup]){
        for(const key of '12as-'){
          if(!sim.act(key,price).ok)continue
          walk()
          sim.undo()
        }
      }
    }
    assert.equal(sim.act('1',opening).ok,true)
    walk()
    totals.push(row)
  }
  return totals
}

export function examples(){
  return [
    ['volume','1s-1s1-2-',[0,0,0]],
    ['capital','1s-1s1-2-',[0,0,0]],
    ['capital','12s-2s-2-',[2,2,2]],
    ['volume','12s-2s-2-',[2,2,2]],
    ['capital','12s-2s-2-',[2,0,0]],
    ['volume','1a-1s-12-',[2,0,0]]
  ].map(([goal,keys,prices])=>{
    const game=profiles.start(goal)
    for(const [i,key] of [...keys].entries())assert.equal(game.choose(key,prices[Math.floor(i/3)]).ok,true)
    const s=game.view()
    const {here,there,blocked,alternate}=game.compare()
    return {goal,keys,prices,status:s.status,sold:s.sold,fruit:s.fruit,funds:s.funds,here,there,blocked,
      alternate:blocked?null:{status:alternate.status,sold:alternate.sold,funds:alternate.funds},
      history:s.history}
  })
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)
  console.log(JSON.stringify({totals:recount(),examples:examples()},null,2))
