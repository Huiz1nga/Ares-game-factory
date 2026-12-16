// Independent receipt check: each letter denotes one diner, not one action.
// Compare every legal and rejected choice with the public model and all undo states.
import {makeLunch,replay} from '../market.mjs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'

const windows=['A.CC.EE..','BBBDDD.FF']
const sizes={A:1,B:2,C:2,D:3,E:1,F:2}
function book(s,i,k,delay){
  const n={...s}
  if(k==='1'||k==='2'){
    const guest=windows[Number(k)-1][i]
    const size=sizes[guest]
    if(!size||s.served.includes(guest)||size>s.fruit)return
    n.served+=guest
    n.fruit-=size
    n.money+=[0,3,5,8][size]
    n.orders++
  }else if(k!=='-'){
    const [amount,cost]=k==='a'?[2,3]:[4,5]
    if(s.due||i+delay>=9||s.fruit+amount>6||s.money<cost)return
    n.money-=cost
    n.cargo=amount
    n.due=i+delay
  }
  if([2,5,8].includes(i)&&n.fruit>0){
    n.fruit--;n.orders++;n.money+=3
  }
  if(n.due===i+1){
    n.fruit+=n.cargo
    n.cargo=n.due=0
  }
  return n
}

export function enumerate(delay){
  const game=makeLunch(delay)
  const count={delay,complete:0,won:0,lacksMoneyOnly:0,lacksOrdersOnly:0,lacksBoth:0,rejected:0}
  function walk(s,path){
    const actual=game.snapshot()
    const i=path.length
    assert.deepEqual([actual.fruit,actual.funds,actual.sold,actual.van?.due||0,actual.van?.amount||0],
      [s.fruit,s.money,s.orders,s.due?s.due+1:0,s.cargo],path)
    assert.ok(s.fruit>=0&&s.fruit<=6&&s.money>=0)
    assert.equal(actual.history.length,i)
    if(i===9){
      count.complete++
      const bucket=s.orders>=5?(s.money>=15?'won':'lacksMoneyOnly'):(s.money>=15?'lacksOrdersOnly':'lacksBoth')
      count[bucket]++
      assert.equal(actual.status,bucket==='won'?'won':'lost',path)
      return
    }
    assert.equal(actual.status,'playing')
    for(const k of '12as-'){
      const next=book(s,i,k,delay)
      assert.equal(game.act(k).ok,!!next,path+k)
      if(next){
        walk(next,path+k)
        game.undo()
      }else count.rejected++
      assert.deepEqual(game.snapshot(),actual,'change after rejection or undo '+path+k)
    }
  }
  walk({fruit:2,money:4,orders:0,due:0,cargo:0,served:''},'')
  return count
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const totals=[1,2,3].map(enumerate)
  const routes=[]
  for(const [delay,keys] of [[2,'a2-s-2---'],[2,'2a-s-2---'],[2,'a2-a-1---'],[3,'a2-a-1---'],
    [2,'1a--a1---'],[1,'1a--a1-2-'],[2,'1a--a1-2-'],[3,'1a--a1-2-'],[3,'2a-a-1---']]){
    const {status,sold,funds,fruit,history,rejected,at}=replay(makeLunch,delay,keys)
    routes.push({keys,delay,status,sold,funds,fruit,rejected,at,history})
  }
  console.log(JSON.stringify({totals,routes},null,2))
}
