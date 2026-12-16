// 复验「第二种走法」的差异。每条都先在同一新局产生分歧，再只用点按打完。
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {desk,drivers,config,island,ticket,note,planTap,engines,patterns,levels} from './harness.mjs'
import {decisionFor} from '../tips.mjs'

function branch(c,other){
  const d=desk(c)
  let s=d.snap(),proof=[]
  const record=()=>{
    const {phase,proof:marks,score,stock,available,misses,tick,errors,lanes,lives,window:w}=s
    proof.push(c.engine==='dispatch'?
      {tick,score,misses,lives,stock,available,assigned:lanes.map(l=>l.assigned),open:w?.id??null}:
      {tick,phase,score,marks,errors})
  }
  const to=i=>{s=d.tap(island(i))}
  const wait=fn=>{
    for(let i=0;i<1000&&!fn();i++)s=d.tick()
    assert.ok(fn())
  }
  if(c.engine==='deduce'){
    const answer=drivers.deduce(c)
    const check=()=>{s=d.tap(planTap(c,s,answer(s,s.tick+1)));record()}
    if(c.pattern!=='pulse'){
      if(other)s=d.tap(note(1))
      check()
      assert.equal(s.phase,other?0:1)
      check()
      assert.equal(s.phase,2)
      check()
    }else{
      check();check()
      const first=s.proof[0],id=other?0:1
      s=d.tap(note(id))
      s=d.tap(ticket(s.proof[id]))
      record()
      assert.deepEqual(s.proof,[other?-1:first,-1])
      check()
      if(other)check()
      check()
    }
    assert.equal(s.errors,0);assert.equal(s.score,1)
  }else if(c.pattern==='sweep'){
    const tasks=s.lanes.filter(l=>l.need===(other?1:2))
    to(tasks[0].id);to(tasks.at(-1).id)
    record()
    wait(()=>s.history.some(ev=>ev.line===tasks[0].id))
    wait(()=>s.misses>0||!other)
    assert.equal(s.misses,other?1:0);record()
  }else if(c.pattern==='switch'){
    to(0);to(other?1:0)
    wait(()=>other?s.stock.every(v=>v>0):s.stock[0]===3)
    record()
    if(!other){
      assert.deepEqual(s.stock,[3,0]);assert.equal(s.lanes[0].stage,'full')
      to(1);to(1)
      wait(()=>s.stock[1]>0)
    }
    to(2);to(2)
    wait(()=>s.score===1)
    record()
  }else{
    // 先遇双艇班则两边都正常完成，再比较第一班只需一艇时的预派与留港。
    if(s.window.need===2){
      to(s.window.id);to(s.window.id)
      wait(()=>s.score===1)
      for(const p of s.crew)s=d.tap([p.x,p.y])
      wait(()=>s.available===2)
    }
    assert.equal(s.window.need,1)
    const first=s.window.id,next=s.upcoming.id,points=s.score
    to(first)
    if(!other)to(next)
    wait(()=>s.lanes[first].workers===1&&(other||s.lanes[next].workers===1))
    assert.equal(s.available,other?1:0);record()
    wait(()=>s.score>points)
    record()
  }
  const opening=d.keys.slice()
  const end=d.finish()
  d.replay()
  return {proof,opening,end:{score:end.score,tick:end.tick,misses:end.misses??null,errors:end.errors??null,lives:end.lives}}
}

const result={synthetic:true,runs:[]}
for(const engine of engines)for(const pattern of patterns)for(const difficulty of levels){
  const c=config(engine,pattern,{difficulty})
  const first=branch(c,false),alternative=branch(c,true)
  assert.notDeepEqual(first.opening,alternative.opening)
  assert.notDeepEqual(first.proof,alternative.proof)
  result.runs.push({c,advice:decisionFor(c),first,alternative})
}
const file=new URL('../evidence/branches.json',import.meta.url)
if(process.argv.includes('--record'))await writeFile(file,JSON.stringify(result,null,2)+'\n')
else assert.deepEqual(result,JSON.parse(await readFile(file,'utf8')))
console.log(result.runs.length,'组同局分歧，均可用公开输入完成')
