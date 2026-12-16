import {engines,patterns,seeds,settings,limit,setup,follow,replay,base,outcome,blind,drops,dt,pad} from './play.mjs'
import {goalsFor} from '../../../production/goals/index.mjs'
import {games} from '../../../fusion/weave/components.mjs'
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'

function trial(m,c){
  const r=follow(m,c),t=r.tape
  const native=replay(m.createScene(c),t)
  const wrapped=replay(m.create(c),t)
  assert.deepEqual(wrapped,r.s)
  assert.equal(native.status,base(wrapped))
  assert.equal(native.score,wrapped.score)
  if(wrapped.goal?.baseStatus){
    const {status,hint,goal,...actual}=wrapped,{status:_,hint:__,...original}=native
    assert.deepEqual(actual,original)
  }
  const row={reference:outcome(r.s),frames:t.length}
  const play=(tape,options)=>outcome(replay(m.create(c),tape,options))
  if(wrapped.goal?.baseStatus){
    const advanced=follow(m,c,{advanced:true})
    row.advanced=outcome(advanced.s)
    assert.equal(row.advanced,play(advanced.tape))
    const stock=replay(m.createScene(c),advanced.tape)
    assert.equal(base(advanced.s),stock.status)
    assert.equal(advanced.s.score,stock.score)
    for(const [key,remove] of Object.entries(drops)){
      if(advanced.tape.some(x=>x&remove))row['goal_'+key]=play(advanced.tape,{remove})
    }
  }
  for(const [name,tape] of Object.entries(blind))row[name]=play(tape)
  assert.ok(row.still.startsWith('P0')||row.still.startsWith('L0'))
  if(native.status==='won'){
    for(const [key,remove] of Object.entries(drops)){
      if(t.some(x=>x&remove))row[key]=play(t,{remove})
    }
    // 从首次非空操作开始错过 18 帧。先试照旧按，再按现况重做决策。
    // 两边都允许 100 秒，原带结束后保持松键，不缩短原样回放的时间。
    const tail=limit-t.length
    const first=t.findIndex(x=>x)
    if(first>=0&&first+18<t.length){
      const skip=new Array(first+18).fill(0)
      row.missed=play([...skip,...t.slice(skip.length)],{tail})
      const fresh=follow(m,c,{prefix:skip})
      row.adapt=outcome(fresh.s)
      assert.equal(row.adapt,play(fresh.tape))
    }
    // 第二次独立演练从首次得分后的下一个新指令开始，共用实际走过的前半局。
    const running=m.createScene(c)
    for(let i=0;i<t.length-18;i++){
      if(t[i]&&t[i]!==t[i-1]&&running.snapshot().score>0){
        const skip=t.slice(0,i).concat(Array(18).fill(0))
        row.midFrame=i
        row.detour=play([...skip,...t.slice(skip.length)],{tail})
        const fresh=follow(m,c,{prefix:skip})
        row.replan=outcome(fresh.s)
        assert.equal(row.replan,play(fresh.tape))
        break
      }
      running.step(dt,pad[t[i]])
    }
  }
  return row
}
export function summarize(rows,advanced=false){
  const won=v=>advanced?v?.endsWith('+'):v?.startsWith('W')
  const out={},blindKeys=Object.keys(blind).filter(k=>k!=='still')
  const fields=['reference','advanced',...Object.keys(blind),...Object.keys(drops),...Object.keys(drops).map(k=>'goal_'+k),'missed','adapt','detour','replan']
  for(const k of fields){
    const applicable=rows.filter(r=>r[k]!==undefined)
    if(applicable.length)out[k]=[applicable.filter(r=>won(r[k])).length,applicable.length]
  }
  out.repeat=blindKeys.reduce((best,k)=>out[k][0]>out[best][0]?k:best,blindKeys[0])
  if(!out[out.repeat][0])out.repeat=null
  const fail=rows.filter(r=>won(r.reference)&&r.missed&&!won(r.missed))
  out.repair=[fail.filter(r=>won(r.adapt)).length,fail.length]
  const middle=rows.filter(r=>won(r.reference)&&r.detour&&!won(r.detour))
  out.midRepair=[middle.filter(r=>won(r.replan)).length,middle.length]
  return out
}
export async function analyze(){
  const data={settings,seeds,limit,notation:'W 原胜，L 原负，P 仍在局内。数字为分数。+ 同局进阶达成，- 进阶未达成。',cells:{}}
  for(const engine of engines){
    const m=await setup(engine)
    for(const pattern of patterns){
      const c={...settings,engine,pattern}
      const goal=goalsFor(c)
      const rows=seeds.map(seed=>trial(m,{...c,seed}))
      const row={task:games[engine].variants[pattern],rows,normal:summarize(rows)}
      if(goal){row.goal=goal.title;row.challenge=summarize(rows,true)}
      data.cells[engine+'.'+pattern]=row
    }
  }
  return data
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const data=await analyze()
  const dest=new URL('./grid.json',import.meta.url)
  if(process.argv.includes('--record'))await writeFile(dest,JSON.stringify(data,null,2)+'\n')
  else assert.deepEqual(data,JSON.parse(await readFile(dest,'utf8')))
  console.log(Object.keys(data.cells).length,'个变体',Object.values(data.cells).filter(x=>x.goal).length,'个进阶目标')
}
