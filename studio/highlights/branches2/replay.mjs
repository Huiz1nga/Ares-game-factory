// 无浏览器回放。用已交付的按键记录和共享接手入口重新执行，核对每一步与文案主张。
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {decode,hash,hz,openSource,paths,root,sha,unpack} from './source.mjs'
import {stories} from './manifest.mjs'

function evidence(id,states,inputs){
  const [a,b]=states,[u,v]=inputs
  const A=a.at(-1),B=b.at(-1)
  const different=u.reduce((sum,x,j)=>sum+Number(x!==v[j]),0)
  assert.ok(different>0&&u.some(Boolean)&&v.some(Boolean))
  switch(id){
    case 'clip-10':
      assert.ok(u.every((m,i)=>(m|16)===v[i])&&u.some(m=>m&16)&&u.some(m=>m&3))
      assert.deepEqual([a.some(s=>s.offRoad),b.filter(s=>s.offRoad).length,B.offRoad],[false,18,false])
      assert.deepEqual([a[115].score,b[101].score,b[252].score,A.score,B.score,Math.round(A.nextGate),Math.round(B.distance-A.distance)],[2,2,3,2,3,14,29])
      return states.map(ss=>({offRoadSteps:ss.filter(s=>s.offRoad).length,nextGate:ss.at(-1).nextGate,distance:ss.at(-1).distance}))
    case 'clip-11':
      assert.deepEqual([different,u[18],v[18],a[54].platform,b[54].platform,a[144].platform,b[144].platform,A.score,B.score],[1,1,17,0,2,2,4,2,4])
      assert.ok(u.slice(12,18).every(m=>m&16)&&!(u[11]&16)&&!(v[19]&16))
      assert.equal(A.jumps,B.jumps)
      return states.map((ss,j)=>({holdSteps:6+j,firstLanding:ss[54].platform,nextLanding:ss[144].platform,jumps:ss.at(-1).jumps}))
    case 'clip-27':
      assert.ok(a[35].score===2&&b[162].aligned&&!b[162].ready&&a[168].ready)
      assert.ok(u.every((m,i)=>(m&15)===(v[i]&15))&&u[168]===16&&v[162]===16)
      assert.deepEqual([different,a[169].event,b[163].event,A.score,B.score,A.streak,B.streak,A.remaining,B.remaining,A.clicks,B.clicks],
        [2,'hit','early',3,2,3,0,6,5,3,3])
      return states.map((ss,j)=>({shotStep:j?163:169,event:ss.at(-1).event,combo:ss.at(-1).streak,x:ss[178].subject.x}))
    case 'clip-34':
      assert.deepEqual([different,a[128].combo,a[129].last,b[129].last,a[129].lastDelta,b[129].lastDelta,A.score,B.score,A.lives,B.lives,A.combo,B.combo,A.repairs,B.repairs],
        [1,3,'perfect','wrong',0,0,2,2,3,1,4,0,1,0])
      assert.deepEqual([u[20],v[20],u[92],v[92],u[128],v[128],A.maxLives],[2,2,1,1,2,1,3])
      return [A,B].map(s=>({last:s.last,offset:s.lastDelta,combo:s.combo,energy:s.lives,repairs:s.repairs}))
    case 'clip-47':
      assert.deepEqual([different,a[35].last.name,b[35].last.name,a[85].light,b[85].energy,a[142].last.name,b[142].last.name],[1,'金羽','森冠',6,5,'月贝','星焰'])
      assert.deepEqual([A.score,A.energy,A.phase,B.score,B.energy,B.need-B.light],[2,0,'draft',1,2,1])
      return states.map(ss=>{
        assert.equal(ss.at(-1).plays-ss[0].plays,2)
        return {pick:ss[35].last.name,cards:[ss[85].last.name,ss[142].last.name],light:ss.at(-1).light,energy:ss.at(-1).energy}
      })
    case 'clip-49':
      for(const j of [31,70,109])assert.deepEqual([b[j].event,b[j].amount,b[j].price],['sell',6,6])
      assert.deepEqual([a[130].event,A.score,B.score,A.coins,B.coins,B.sold-b[0].sold,B.income-b[0].income],['build',4,3,7,30,3,18])
      return [A,B].map(s=>({coins:s.coins,houses:s.score,crystals:s.crystals,sold:s.sold-a[0].sold,passive:s.passive-a[0].passive}))
    case 'clip-40':
      assert.deepEqual([a[142].selection,b[142].selection,A.score,B.score,A.wantedName,B.wantedName,A.remaining,B.remaining,A.earned,B.earned],
        [[20,19,13,7],[20,21,15,9,3,4,10],2,3,'青梨','葡萄',6,6,1,2])
      return states.map(ss=>{
        assert.deepEqual(ss.at(-1).lastPick,ss[142].selection)
        assert.equal(ss[157].event,'harvest')
        assert.equal(ss[0].wantedName,'蓝莓')
        return {picked:ss.at(-1).lastPick,earned:ss.at(-1).earned,next:ss.at(-1).wantedName}
      })
    case 'clip-52':
      assert.deepEqual([a[0].remaining,A.score,B.score,A.lit,B.lit,A.boxes,B.boxes,A.remaining,B.remaining,A.player,B.player],
        [28,3,3,[3,38,18],[3,41,17],[16,23],[19,20],23,20,19,16])
      return [A,B].map(s=>({steps:a[0].remaining-s.remaining,remaining:s.remaining,lit:s.lit,boxes:s.boxes}))
    default:assert.fail(id)
  }
}

// 接手后按保存的分支推进至片尾，再读取当前状态决策。无需给场景写入任何资源或分数。
async function continuePlay(scene,config,clock){
  const {engine}=config,dir='../../../production/forge/'+engine+'/tests/'
  let s=scene.snapshot(),steps=0
  if(engine==='drive'){
    const {run}=await import(dir+'driver.mjs')
    const outcome=run(scene,config)
    steps=outcome.runs.reduce((sum,r)=>sum+r.frames,0)
    s=outcome.state
  }else{
    const {makeDriver,controls}=await import(dir+'replay.mjs')
    const bot=engine==='jump'?controls:makeDriver(config)
    while(s.status==='playing'&&steps<3600){
      scene.step(1/hz,bot(s,clock+steps++))
      s=scene.snapshot()
    }
  }
  assert.ok(steps>0)
  assert.deepEqual([s.status,s.score],['won',config.target],engine+' 片尾续打未通关')
  return {status:s.status,score:s.score,after:steps,finalHash:hash(s)}
}

export const ledger=JSON.parse(readFileSync(root('./replays.json')))
assert.deepEqual(ledger.pairs.map(p=>p.id),stories.map(x=>x.id))

export async function replay(id){
  const p=ledger.pairs.find(x=>x.id===id)
  const story=stories.find(x=>x.id===id)
  assert.ok(p&&story,'不在精选中')
  const {source,createScene,at,t,masks}=await openSource(id)
  assert.deepEqual(source,p.source)
  assert.ok(p.frame>0&&p.frame<t.frames&&p.frames*2===p.steps+2)
  assert.equal(p.seconds,p.frame/30)
  assert.equal(p.tick,t.firstTick+p.frame*t.stride)
  const direct=createScene(source.config),zero=direct.snapshot()
  for(let j=0;j<p.tick;j++)direct.step(1/hz,decode(masks[j]))
  const common=direct.snapshot()
  assert.equal(hash(common),p.startHash)
  assert.equal(common.status,'playing')
  assert.ok(common.score===p.score&&p.score>0)
  const states=[],inputs=[],continued=[]
  for(const side of paths){
    const branch=p.branches[side],stream=unpack(branch.runs)
    assert.equal(stream.length,p.steps)
    const {scene,tick,frame}=at(p.frame)
    assert.deepEqual([tick,frame],[p.tick,p.frame])
    const arr=[scene.snapshot()],changes=[]
    assert.deepEqual(arr[0],common)
    for(const m of stream){
      scene.step(1/hz,decode(m))
      const s=scene.snapshot()
      if(s.score!==arr.at(-1).score)changes.push([arr.length,s.score])
      assert.equal(s.status,'playing')
      arr.push(s)
    }
    assert.deepEqual(changes,branch.scoreChanges)
    assert.equal(hash(arr.at(-1)),branch.endHash)
    assert.equal(hash(arr.map(hash)),branch.traceHash)
    assert.equal(arr.at(-1).score,branch.endScore)
    assert.ok(stream.some(Boolean))
    for(const key of ['video','poster']){
      const file=story[side][key]
      const expected=id+'-'+side+(key==='poster'?'.jpg':'.mp4')
      assert.equal(file,'./reels/'+expected)
      const data=readFileSync(root(file))
      assert.deepEqual(p.media[expected],{sha256:sha(data),bytes:data.length})
    }
    states.push(arr)
    inputs.push(stream)
    continued.push(await continuePlay(scene,source.config,p.tick+p.steps))
    scene.reset()
    assert.deepEqual(scene.snapshot(),zero)
    for(let j=0;j<p.tick;j++)scene.step(1/hz,decode(masks[j]))
    assert.deepEqual(scene.snapshot(),common)
    for(const m of stream)scene.step(1/hz,decode(m))
    assert.deepEqual(scene.snapshot(),arr.at(-1))
  }
  const step=inputs[0].findIndex((x,i)=>x!==inputs[1][i])+1
  assert.equal(step,p.firstDifferentInput)
  for(let j=0;j<step;j++)assert.deepEqual(states[0][j],states[1][j])
  assert.notDeepEqual(states[0].at(-1),states[1].at(-1))
  const results=evidence(id,states,inputs)
  return {id,sourceFrame:p.frame,tick:p.tick,startScore:p.score,firstDifferentInput:step,
    continued,repeat:true,a:{score:states[0].at(-1).score,...results[0]},b:{score:states[1].at(-1).score,...results[1]}}
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const only=process.argv[2]
  const ids=only?[only]:stories.map(x=>x.id)
  for(const id of ids){
    const result=await replay(id)
    if(only)console.log(JSON.stringify(result,null,2))
    else console.log(id,'F'+result.sourceFrame,'T'+result.tick,'差异按键 +'+result.firstDifferentInput,
      result.startScore+' 分 → '+result.a.score+' / '+result.b.score)
  }
  console.log('PASS',ids.length,'pairs')
}
