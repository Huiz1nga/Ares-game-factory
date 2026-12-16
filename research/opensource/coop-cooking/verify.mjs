import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {buttons,initial,advance,ticket,send,open,fits,hint,last} from './model.mjs'
import {coach,replay,routes,survey} from './survey.mjs'

const root=name=>new URL(name,import.meta.url)
const json=name=>JSON.parse(readFileSync(root(name),'utf8'))
const data=json('records.json'),summary=json('inventory.json'),net=json('online.json')
assert.equal(summary.newRepos,data.records.length)
assert.equal(net.passed,summary.files)
assert.deepEqual(net.issues,{})
assert.equal(net.passed,net.firstPass+Object.values(net.rechecked).filter(v=>v===true).length)
const s=initial(),begin={action:'ready',ticket:ticket(s),player:0}
const after=advance(s,begin).state
assert.equal(after.phase,'act')
assert.equal(after.used,0)
assert.equal(hint(s),hint(after))
for(const old of [send(s,'pear'),advance(s,{...begin,player:1}),advance(after,begin),advance(initial({},2),begin)])assert.equal(old.ok,false)
const bad=send(after,'mix')
assert.equal(bad.state,after);assert.equal(bad.ok,false);assert.equal(hint(bad.state),hint(after))
const command={action:'pear',player:0,ticket:ticket(after)}
const pear=advance(after,command).state
assert.equal(pear.player,1);assert.equal(pear.phase,'invite')
assert.equal(advance(pear,command).ok,false)
assert.equal(advance(send(pear,'ready').state,command).ok,false)
assert.notEqual(hint(pear),hint(after))
assert.equal(fits(['pear'],['pear','pear']),false)
assert.equal(fits(['pear','honey'],['slice','honey']),false)
assert.equal(fits(['honey','slice'],['slice','honey']),true)
const doStep=(s,k)=>{const v=send(send(s,'ready').state,k);assert.ok(v.ok,v.message);return v.state}
const full=doStep(pear,'pear')
for(const key of ['pear','honey','serve'])assert.equal(send(send(full,'ready').state,key).ok,false)
const plated=doStep(full,'mix')
assert.deepEqual([plated.score,plated.dish,plated.tray],[0,'pair',[]])
const sent=doStep(plated,'serve')
assert.deepEqual([sent.used,sent.score,sent.done],[4,3,['pair']])
assert.equal(send(send(sent,'ready').state,'serve').ok,false)
assert.equal(doStep(full,'drop').used,3)
assert.deepEqual(doStep(full,'drop').tray,['pear'])
assert.deepEqual(coach(full),['mix'])
// 独立深搜逐一计数，不合并路径，不使用 survey 的状态键或 coach 的剪枝。
function exhaustive(config){
  let wins=0,losses=0
  const counts={}
  function visit(node){
    assert.ok(node.tray.length<=2&&node.used<=last)
    assert.ok(!node.dish||node.tray.length===0)
    assert.ok(node.orders.filter(o=>open(node,o)).length<=2)
    if(node.status!=='playing'){
      assert.equal(node.used,9)
      if(node.status==='won'){
        wins++
        const name=node.done.join(' > ')
        counts[name]=(counts[name]||0)+1
      }else losses++
      return
    }
    assert.equal(node.player,node.used%2)
    const local=send(node,'ready').state
    for(const action of Object.keys(buttons)){
      const res=send(local,action)
      if(!res.ok){assert.equal(res.state,local);continue}
      assert.equal(res.state.used,local.used+1)
      assert.equal(res.state.score>local.score,action==='serve')
      visit(res.state)
    }
  }
  visit(initial(config))
  return {wins,losses,counts}
}
const grid=[]
for(const sliceDue of [9,8])for(const freshFrom of [5,9]){
  const config={sliceDue,freshFrom}
  const scan=survey(config),brute=exhaustive(config)
  assert.deepEqual([scan.wins,scan.losses],[brute.wins,brute.losses])
  // 两种订单组合成本都是九步。双梨固定一种，蜜梨有三种备料顺序，鲜梨有两种。
  assert.equal(scan.wins,3*Number(sliceDue===9)+6*Number(freshFrom===5))
  assert.equal(coach(initial(config)).length>0,scan.wins>0)
  for(const [key,w] of Object.entries(scan.samples)){
    assert.equal(w.count,brute.counts[key])
    const proof=replay(config,w.route)
    assert.equal(proof.status,'won');assert.equal(proof.score,w.score)
  }
  grid.push({config,scan,unmerged:brute})
}
const early=replay({},routes.early),late=replay({},routes.late),cheap=replay({},routes.cheap)
assert.deepEqual([early.score,late.score,cheap.score],[8,9,7])
assert.deepEqual([early.status,late.status,cheap.status],['won','won','lost'])
const stopped=replay({sliceDue:8},routes.early)
assert.equal(stopped.status,'playing');assert.equal(stopped.history.at(-1).ok,false)
assert.equal(stopped.score,3)
const finished=replay({sliceDue:8},routes.early.slice(0,-1).concat('drop'))
assert.equal(finished.status,'lost')
const experiment={scope:'本地确定性九步实验，独立深搜和分层计数均逐项核对。拒绝动作不计入序列。',grid,
  controls:{early,late,cheap,stopped,finished},behavior:{staleInputBlocked:true,noActionNoCharge:true,fullTrayProtected:true,doubleServeBlocked:true}}
if(process.argv.includes('--save'))writeFileSync(root('experiments.json'),JSON.stringify(experiment,null,2)+'\n')
else assert.deepEqual(json('experiments.json'),experiment)
console.log('已交叉复核',grid.map(x=>[x.config,x.scan.wins,x.scan.losses]),'有效结算序列',grid.reduce((n,x)=>n+x.scan.wins+x.scan.losses,0))
