// 穷举合法路径，独立累加资源账和得分，复核规则模块的最优提示。
import assert from 'node:assert/strict'
import {start,step,value,actions,plan,need,done,designs,flags} from './rules.mjs'
export function enumerate(){
  const summary=[]
  for(const {id} of designs)for(const v of [0,1]){
    if(id==='proof')continue
    const stat={id,variant:v,paths:0,decisions:0,histogram:{}}
    function walk(s,path){
      if(done(s)){
        let check
        if(id==='pay'){
          check=5
          path.forEach((k,i)=>{
            if(k===2)check+=Math.max(0,path.length-i-2)*2-5
            else check+=k===1?2:path[i-1]===0?1:4
          })
        }
        if(id==='queue'){
          check=(path.length-s.waste-2*s.tint-s.paper)/3
        }
        if(id==='store')check=path.filter(n=>n===2).length*5
        if(id==='map'){
          const visits=new Set(path.filter(n=>[1,3,4].includes(n)))
          check=path.at(-1)===5?visits.size:0
          const spring=path.indexOf(2)
          const extra=spring<0?0:Math.min(4,2*(spring+1))
          assert.equal(s.water,s.cap+extra-path.length*2)
          if(check)assert.ok(check>=2)
        }
        assert.equal(check,value(s),id+' '+path.join(''))
        stat.paths++
        stat.histogram[check]=(stat.histogram[check]||0)+1
        return check
      }
      stat.decisions++
      const branches=actions(s).filter(a=>a.ok).map(a=>{
        const x=step(s,a.key).state
        if(id==='store')assert.ok(x.wood>=0&&x.bloom>=0&&x.bloom+x.wood<=x.cap)
        if(id==='map')assert.ok(x.water>=0&&x.water<=x.cap)
        if(id==='pay')assert.ok(x.cash>=0&&x.kilns+x.warm<=2)
        if(id==='queue'){
          assert.equal((x.hand+x.draw+x.bin).split('').sort().join(''),'001122')
          assert.ok(x.tint>=0&&x.paper>=0&&x.hand.length===2)
        }
        return {key:a.key,result:walk(x,[...path,a.key])}
      })
      const best=Math.max(...branches.map(b=>b.result))
      assert.deepEqual(plan(s).branches,branches)
      assert.equal(best,plan(s).result)
      return best
    }
    stat.max=walk(start(id,v),[])
    summary.push(stat)
  }
  // 独立用候选编号数组划分所有非空子集，避免复用模型的位掩码划分函数。
  function depth(ids){
    if(ids.length===1)return 0
    let best=Infinity
    for(const q of [1,2,4,8]){
      const yes=ids.filter(n=>flags[n]&q)
      const no=ids.filter(n=>!(flags[n]&q))
      if(yes.length&&no.length)best=Math.min(best,1+Math.max(depth(yes),depth(no)))
    }
    return best
  }
  for(let mask=1;mask<=63;mask++){
    const a=flags.map((_,i)=>i).filter(i=>(1<<i)&mask)
    assert.equal(need(mask),depth(a))
  }
  const proof={subsets:63,minimax:depth([0,1,2,3,4,5]),byBudget:[]}
  for(const v of [0,1]){
    const tally={budget:v+3,paths:0,confirmed:0,unresolved:0,bestPaths:0}
    function check(s,answer,kept){
      if(done(s)){
        tally.paths++
        if(value(s))tally.confirmed++
        else tally.unresolved++
        if(kept){tally.bestPaths++;assert.equal(s.pool,1<<answer)}
        return
      }
      for(const a of actions(s).filter(a=>a.ok)){
        const next=step(s,a.key,answer).state
        assert.ok(next.pool!==s.pool&&next.pool&(1<<answer))
        check(next,answer,kept&&plan(s).best.includes(a.key))
      }
    }
    for(let answer=0;answer<6;answer++)check(start('proof',v),answer,true)
    proof.byBudget.push(tally)
  }
  return {summary,proof,total:summary.reduce((n,row)=>n+row.paths,0)+proof.byBudget.reduce((n,row)=>n+row.paths,0)}
}
