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
  assert.ok(different===1&&u.some(Boolean)&&v.some(Boolean))
  switch(id){
    case 'clip-54':
      assert.deepEqual([u[56],v[56],a[57].crew.map(c=>c.line),b[57].crew.map(c=>c.line)],[0,8,[2,1],[2,2]])
      assert.deepEqual([a[0].order,a[0].packSlots],[[2,1],1])
      assert.deepEqual([A.stock,B.stock,A.order,B.order],[[1,1],[3,1],[1,2],[2,1]])
      assert.deepEqual([A.history[1].tick,B.history.length],[876,1])
      assert.deepEqual([a[244].score,b[244].score,a[244].event,b[244].lanes[2].stage],[2,1,'delivered','crowded'])
      assert.ok(b.slice(190).every(s=>s.lanes[2].stage==='crowded'&&s.lanes[2].work===0))
      return [A,B].map(s=>({delivered:s.history[1]?.tick??null,stock:s.stock,order:s.order,
        crew:s.crew.map(c=>c.line),packSlots:s.packSlots,packing:s.lanes[2].stage}))
    case 'clip-57':
      assert.deepEqual([a[0].phase,a[0].selected,a[0].proof],[2,2,[1,2]])
      assert.deepEqual(a[0].options.map(v=>v.town),['茶山','月湾','竹里'])
      assert.deepEqual(a[0].options[2].to,[1,0])
      assert.deepEqual([u[52],v[52],a[53].selected,b[53].selected,u[94],v[94]],[2,1,0,1,16,16])
      assert.deepEqual([a[95].score,b[95].score,A.lives,B.lives],[2,1,3,2])
      assert.equal(A.lastDelivery.why,'茶山→月湾→竹里→茶山')
      assert.equal(B.feedback,'再看海线的箭头')
      return [A,B].map(s=>({selected:s.options[s.selected].town,lives:s.lives,feedback:s.feedback,
        delivered:s.score>1?s.lastDelivery.why:null}))
  }
  throw Error('没有对应镜头')
}

async function continuePlay(scene,config,clock){
  const {engine}=config
  const {makeDriver}=await import('../../../production/forge/'+engine+'/tests/replay.mjs')
  const bot=makeDriver(config)
  let s=scene.snapshot(),steps=0
  // 仅在影片结束后，按游戏给出的冷箱提示撤回一艇。此操作不进入 B 片内轨迹。
  let rescue
  if(engine==='dispatch'&&s.lanes[2].stage==='crowded'){
    assert.equal(s.selected,2)
    const recalls=s.recalls
    scene.step(1/hz,decode(4))
    steps++
    s=scene.snapshot()
    assert.deepEqual([s.lanes[2].assigned,s.recalls],[1,recalls+1])
    rescue={tick:clock+steps,input:'up',assigned:s.lanes[2].assigned}
  }
  while(s.status==='playing'&&steps<3600){
    scene.step(1/hz,bot(s,clock+steps++))
    s=scene.snapshot()
  }
  assert.ok(steps>0)
  assert.deepEqual([s.status,s.score],['won',config.target],engine+' 片尾续打未通关')
  return {status:s.status,score:s.score,after:steps,finalHash:hash(s),...(rescue?{rescue}: {})}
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
  assert.deepEqual(inputs[0],masks.slice(p.tick,p.tick+p.steps))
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
