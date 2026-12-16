// Both branches use identical valid buttons. A one-sided rejection is NOT a loss.
import {marketEngine} from '../../market16/market.mjs'
import {twoShifts} from '../shifts.mjs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
export const fast='a2-s-1-2-',regular='2a-s-1-2-'
export const small='2s1a2----',big='2s1s2----'
export function play(shop,keys){
  for(const k of keys)assert.equal(shop.act(k).ok,true,k+' not accepted')
}
export function open(first,price){
  const shop=twoShifts(marketEngine)
  play(shop,first)
  assert.equal(shop.decide(price),true)
  assert.equal(shop.advance(),true)
  return shop
}
export function census(first){
  const a=open(first,3),b=open(first,5)
  const rows={first,delay:a.view().s.delay,paired:0,schoolOnly:0,fairOnly:0,both:0,neither:0,blockedPrefixes:0}
  const outcomes={schoolOnly:null,fairOnly:null,both:null,neither:null,blocked:null}
  function visit(keys,prices){
    if(keys.length===9){
      const s=a.view().s,t=b.view().s
      const x=s.status==='won',y=t.status==='won'
      const bucket=x?(y?'both':'schoolOnly'):(y?'fairOnly':'neither')
      rows[bucket]++
      rows.paired++
      outcomes[bucket]??={keys,prices,school:[s.sold,s.funds,s.fruit],fair:[t.sold,t.funds,t.fruit]}
      return
    }
    const options=!keys.length?[0]:[3,6].includes(keys.length)?[0,2]:[Number(prices.at(-1))]
    for(const p of options)for(const k of '12as-'){
      const x=a.act(k,p),y=b.act(k,p)
      const rates=keys.length%3?prices:prices+p
      if(x.ok&&y.ok)visit(keys+k,rates)
      else if(x.ok!==y.ok){
        rows.blockedPrefixes++
        outcomes.blocked??={keys:keys+k,prices:rates,branch:x.ok?'fair':'school',why:x.ok?y.why:x.why}
      }
      if(x.ok)assert.ok(a.undo())
      if(y.ok)assert.ok(b.undo())
    }
  }
  visit('','')
  return {...rows,outcomes}
}

export function receipts(){
  const runs=[]
  for(const [first,second]of [[fast,small],[fast,big],[regular,'2s--21a-2'],[regular,'2s-a21a-2'],[fast,'2s--21a-2']]){
    const shop=open(first,3)
    play(shop,second)
    const {s,yesterday}=shop.view()
    const {pairs,alternate,blocked}=shop.compare()
    const brief=x=>x&&({status:x.status,sold:x.sold,funds:x.funds,fruit:x.fruit})
    runs.push({first,second,day1:brief(yesterday),delivery:s.delay,quote3:brief(s),quote5:brief(alternate),blocked,pairs})
  }
  return runs
}
export function report(){return {census:[fast,regular].map(census),receipts:receipts()}}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)console.log(JSON.stringify(report(),null,2))
