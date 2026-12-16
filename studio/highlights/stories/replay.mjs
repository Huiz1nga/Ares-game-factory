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
  const points=arr=>arr.findIndex(x=>x.score>arr[0].score)
  assert.ok(different>0)
  switch(id){
    case 'clip-09':
      assert.ok(!u.some(x=>x&16)&&v.every(x=>x&16))
      assert.deepEqual([A.score,B.score,A.misses,B.misses,A.aligned,B.aligned],[2,2,0,0,false,true])
      assert.equal(points(a)-points(b),69)
      return [A,B].map((s,j)=>({secondGateStep:points(states[j]),thirdAligned:s.aligned,z:s.z}))
    case 'clip-13':
      assert.deepEqual([A.score,B.score,A.hp,B.hp,A.shield,B.shield],[4,4,3,3,1,1])
      assert.ok(A.blocks===a[0].blocks+1&&B.blocks===a[0].blocks&&B.speed>A.speed)
      assert.deepEqual([A.gold,A.wind,B.gold,B.wind],[4,0,3,1])
      return [A,B].map(s=>({shield:s.shield,blocks:s.blocks,gold:s.gold,wind:s.wind,speed:s.speed}))
    case 'clip-16':
      assert.deepEqual([A.score,B.score,A.visited,B.visited],[2,3,3,2])
      assert.ok(a.some(x=>x.blocked)&&!b.some(x=>x.blocked))
      assert.deepEqual([Math.round(A.fuel),Math.round(B.fuel)],[58,33])
      return [A,B].map((s,j)=>({fuel:s.fuel,springs:s.visited,blockedSteps:states[j].filter(x=>x.blocked).length}))
    case 'clip-21':
      assert.deepEqual([different,A.combo,B.combo,A.hp,B.hp,A.score,B.score],[1,4,0,3,2,4,3])
      assert.ok(a[138].quality==='perfect'&&B.reason==='aim')
      assert.ok(u[100]===16&&v[100]===16)
      return [A,B].map((s,i)=>({aim:states[i][28].aim,hp:s.hp,combo:s.combo,reason:s.reason,quality:states[i][138].quality}))
    case 'clip-23':
      assert.deepEqual([A.score,B.score,A.last.completed,B.last.completed],[3,3,[3,2],[0,4]])
      assert.deepEqual([a[46].held,b[46].held,a[0].board[A.last.to],b[0].board[B.last.to]],['lamp','books','tea','cake'])
      return [A,B].map((s,i)=>({exchange:s.last,held:states[i][46].held,board:s.board}))
    case 'clip-29':
      assert.deepEqual([different,A.land.length,B.land.length,A.cut,B.faded],[1,8,1,2,7])
      assert.deepEqual([A.score,B.score,A.hp,B.hp],[4,4,2,2])
      return [A,B].map(s=>({land:s.land,shadow:s.shadow,cut:s.cut,faded:s.faded}))
    case 'clip-30':
      assert.deepEqual([A.score,B.score,A.remaining,B.remaining,A.moves-a[0].moves,B.moves-b[0].moves],[4,0,6,6,3,3])
      assert.deepEqual([A,B].map(s=>s.tiles.filter(t=>t.power).length),[14,1])
      return [A,B].map(s=>({moves:s.moves,remaining:s.remaining,powered:s.tiles.flatMap((x,i)=>x.power?[i]:[])}))
    case 'clip-31':
      assert.deepEqual([different,A.last.reason,B.last.reason,A.score,B.score,A.hp,B.hp],[1,'caught','winner',1,2,1,2])
      assert.deepEqual([A.last.reply,B.last.reply],[-1,1])
      return [A.last,B.last]
    case 'clip-32':
      assert.deepEqual([A.score,B.score,A.coins,B.coins,A.level,B.level],[4,4,18,20,1,0])
      const sale=arr=>arr.findIndex(s=>s.score===4)
      assert.ok(sale(b)-sale(a)===36&&a[73].amount===2&&b[55].amount===1&&b[127].amount===1)
      return [A,B].map((s,i)=>({fourthSaleStep:sale(states[i]),coins:s.coins,level:s.level}))
    case 'clip-33':
      assert.deepEqual([A.lives,B.lives,A.score,B.score],[2,3,1,2])
      assert.ok(a[72].event==='wake'&&a[72].x===8&&b[138].event==='mail'&&b[138].x===0)
      return [A,B].map(s=>({event:s.event,lives:s.lives,mail:s.mail,steps:s.steps}))
    case 'clip-35':
      assert.ok(a[0].clue.reversed&&a[0].clue.mark==='白羽')
      assert.deepEqual([different,A.verdict,B.verdict,A.clues,B.clues,A.stock.oil,B.stock.oil],[1,false,true,1,2,0,1])
      assert.ok(A.context.includes('西窗')&&B.context.includes('金羽'))
      return [A,B].map(s=>({clues:s.clues,verdict:s.verdict,stock:s.stock,context:s.context}))
    case 'clip-38':
      assert.deepEqual([A.mission.decision,B.mission.decision],['train','rest'])
      assert.deepEqual([A.stars,B.stars,A.fruits,B.fruits,A.stamina,B.stamina],[3,1,1,2,3,6])
      assert.ok(a[87].event==='both'&&b[87].event==='fruit')
      return [A,B].map(s=>({choice:s.mission.decision,stars:s.stars,fruit:s.fruits,stamina:s.stamina}))
    case 'clip-41':
      assert.deepEqual([A.homes,B.homes,A.money,B.money,A.population,B.population],[2,4,12,9,4,4])
      assert.ok(A.tiles.includes('park')&&!B.tiles.includes('park'))
      return [A,B].map(s=>({homes:s.homes,materials:s.money,population:s.population,tiles:s.tiles}))
    default:assert.fail(id)
  }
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
  const states=[],inputs=[]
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
    scene.reset()
    assert.deepEqual(scene.snapshot(),zero)
  }
  const step=inputs[0].findIndex((x,i)=>x!==inputs[1][i])+1
  assert.equal(step,p.firstDifferentInput)
  for(let j=0;j<step;j++)assert.deepEqual(states[0][j],states[1][j])
  assert.notDeepEqual(states[0].at(-1),states[1].at(-1))
  const results=evidence(id,states,inputs)
  return {id,sourceFrame:p.frame,tick:p.tick,startScore:p.score,firstDifferentInput:step,
    a:{score:states[0].at(-1).score,...results[0]},b:{score:states[1].at(-1).score,...results[1]}}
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
