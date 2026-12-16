import test from 'node:test'
import assert from 'node:assert/strict'
import {classify,cohorts,choose,compute,denominator,distinct,options,weight} from './counts.mjs'

test('按最终判定分类，作者指派和未知值不可混入',()=>{
  const value=(decision,confidence)=>({mode:'rule',proof:{decision},confidence})
  assert.equal(classify(value('confirm','strong')),'W')
  assert.equal(classify(value('pass','partial')),'S')
  assert.equal(classify(value('pass','partial'),true),'W')
  assert.equal(classify(value('pass','measured'),true),'S')
  assert.equal(classify(null),'G')
  assert.throws(()=>classify({mode:'custom',proof:{decision:'pass'}}))
  assert.throws(()=>classify(value('veto','strong')))
  assert.throws(()=>classify(value('other','partial')))
})

test('同类可含多款且每个位置只能用一次，权重不会溢出或截为 32 位',()=>{
  assert.equal(denominator(3341),37259700660)
  assert.throws(()=>denominator(2))
  assert.throws(()=>denominator(300000))
  const f={SSS:4,GGG:1}
  assert.equal(weight(f,['SSS','SSS','SSS']),24)
  assert.equal(weight(f,['SSS','GGG','SSS']),12)
  assert.equal(weight(f,['GGG','GGG','SSS']),0)
  assert.equal(distinct(f,'SGS'),12)
  assert.equal(compute({SSS:3341}).stats.original.cost[0],37259700660)
  assert.throws(()=>compute({SSS:3.1}))
  assert.throws(()=>compute({SXG:4}))
})

test('按身份逐项排列的小池，独立核对预授权、换位另询、缺口上限与交集',()=>{
  const data=['SSS','SSS','GWG','WSG','SWG','GSS','GSW','WGW','GGS']
  const {size,stats,feasible}=compute(cohorts(data))
  const hist=()=>[0,0,0,0]
  const reference={original:hist(),permitted:hist(),keepPlay:hist(),askMove:hist(),protected:hist(),fewestGaps:hist()}
  const cap=hist().map(hist)
  const first={}
  let n=0
  for(let a=0;a<data.length;a++)for(let b=0;b<data.length;b++)for(let c=0;c<data.length;c++){
    if(new Set([a,b,c]).size!==3)continue
    n++
    const labels=[a,b,c]
    const shape=data[a][0]+data[b][1]+data[c][2]
    first[shape]=(first[shape]??0)+1
    const costs=[]
    for(const i of labels)for(const j of labels)for(const k of labels){
      if(i===j||j===k||i===k)continue
      const chars=[data[i][0],data[j][1],data[k][2]]
      const g=chars.filter(q=>q==='G').length
      const w=chars.filter(q=>q==='W').length
      const moved=i!==a||j!==b||k!==c
      const protect=[i,j,k].every((v,x)=>v===labels[x]||shape[x]!=='S')&&g<=[...shape].filter(q=>q==='G').length
      costs.push({g,w,slots:g+w,decisions:g+w+Number(moved),keep:i===a,protect})
    }
    reference.original[[...shape].filter(q=>q!=='S').length]++
    reference.permitted[Math.min(...costs.map(q=>q.slots))]++
    reference.keepPlay[Math.min(...costs.filter(q=>q.keep).map(q=>q.slots))]++
    reference.askMove[Math.min(...costs.map(q=>q.decisions))]++
    reference.protected[Math.min(...costs.filter(q=>q.protect).map(q=>q.decisions))]++
    reference.fewestGaps[Math.min(...costs.map(q=>q.g))]++
    for(let g=0;g<4;g++)for(let w=0;w<4;w++){
      if(costs.some(v=>v.g<=g&&v.w<=w))cap[g][w]++
    }
  }
  assert.equal(n,size)
  assert.deepEqual(first,stats.original.shape)
  assert.deepEqual(feasible,cap)
  for(const [k,v] of Object.entries(reference))assert.deepEqual(k==='fewestGaps'?stats[k].missing:stats[k].cost,v)
})

test('一次换位需单独同意，成本持平留原序。作者锁定优先',()=>{
  const single=['WSS','SSS','SSS']
  const x=choose(single)
  assert.equal(x.original.fields,1)
  assert.equal(x.permitted.fields,0)
  assert.equal(x.permitted.withConsent,1)
  assert.equal(x.askMove.moved,0)
  assert.equal(choose(single,[0]).permitted.fields,1)
  const swap=choose(['GSG','SGG','GGS'])
  assert.equal(swap.askMove.fields,0)
  assert.equal(swap.askMove.moved,2)
  assert.equal(swap.askMove.withConsent,1)
  assert.equal(swap.protected.withConsent,1)
  const cycle=choose(['GSG','GGS','SGG'])
  assert.equal(cycle.askMove.moved,3)
  assert.equal(cycle.askMove.withConsent,1)
  assert.equal(options(single,[0,2]).length,1)
  assert.throws(()=>options(single,[3]))
})

test('确认和缺项分账，重排不得重复计入上限，多个最优解仍只算一组',()=>{
  const full=compute({SSS:8}),blank=compute({GGG:8}),soft=compute({WWW:8})
  assert.equal(full.feasible[0][0],8*7*6)
  assert.equal(full.stats.permitted.consentIfNotGranted,0)
  assert.equal(blank.stats.permitted.mix[3][0],blank.size)
  assert.equal(soft.stats.permitted.mix[0][3],soft.size)
  assert.equal(soft.stats.original.previewWithoutGap,soft.size)
  assert.equal(soft.stats.original.cost[0],0)
  assert.equal(soft.stats.original.decisions,soft.size*3)
  const risky=choose(['WSG','GWW','WWS'])
  assert.equal(risky.permitted.gaps,1)
  assert.equal(risky.original.gaps,0)
  assert.equal(risky.protected.gaps,0)
})

import {request} from './request.mjs'
test('不默认代答或代换，拒绝候选后仍可按原序逐项补选',()=>{
  const codes=['GSG','SGG','GGS']
  const keep=request(codes)
  assert.deepEqual(keep.active.sourceBySlot,[0,1,2])
  assert.equal(keep.proposal,null)
  const ask=request(codes,{order:'suggest'})
  assert.equal(ask.needsReorderApproval,true)
  assert.equal(ask.active.fields.length,2)
  assert.equal(ask.proposal.fields.length,0)
  assert.deepEqual(ask.active,keep.active)
  assert.deepEqual(request(codes,{order:'permitted'}).active.sourceBySlot,[1,0,2])
  assert.equal(request(codes,{order:'permitted',locked:[0]}).active.sourceBySlot[0],0)
})
test('已回答的槽位不再追问、不移动、不转成参考命中',()=>{
  const codes=['WSS','SGG','GGS']
  assert.deepEqual(request(codes).active.fields.map(x=>x.kind),['specify','confirm'])
  const locked=request(codes,{order:'permitted',resolved:['confirmed','custom',null]})
  assert.deepEqual(locked.active.fields,[])
  assert.equal(locked.active.evidence,'WGS')
  assert.deepEqual(locked.active.sourceBySlot,[0,1,2])
  assert.throws(()=>request(codes,{resolved:[null,'confirmed',null]}))
})
import {readFileSync} from 'node:fs'
import {calculate} from './catalog.mjs'
import {report} from './report.mjs'
test('匿名全库快照能复算，按原序交叉检查字段、角色边际、换位同意与汇总表',()=>{
  const read=n=>readFileSync(new URL(n,import.meta.url),'utf8').replaceAll('\r\n','\n')
  const snapshot=JSON.parse(read('snapshot.json'))
  const output=calculate(snapshot)
  const {stats,size,n}=output.main
  assert.equal(n,3341)
  assert.equal(size,3341*3340*3339)
  assert.deepEqual(output,JSON.parse(read('totals.json')))
  assert.equal(report(snapshot,output),read('REPORT.md'))
  for(const d of snapshot.aggregate.slots){
    assert.equal(d.W,d.withQuestion.W)
    assert.equal(d.G,d.withQuestion.G)
  }
  for(const s of Object.values(stats)){
    assert.equal(s.firstAsk.none,s.fields[0])
    assert.equal(s.needsAuthor,size-s.atMost[0])
    for(let k=0;k<4;k++){
      assert.equal(s.transition[k].reduce((a,b)=>a+b,0),stats.original.fields[k])
      assert.equal(s.transition.reduce((n,row)=>n+row[k],0),s.fields[k])
    }
  }
  for(const k of ['askMove','protected']){
    const s=stats[k]
    for(let i=0;i<4;i++){
      assert.equal(s.cost[i],s.fields[i]-s.movedByFields[i]+(s.movedByFields[i-1]??0))
    }
    assert.equal(s.movedByFields[3],0)
    assert.equal(s.unapprovedNeedsAuthor,s.needsAuthor)
  }
})
