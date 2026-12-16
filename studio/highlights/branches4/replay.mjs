// 纯 Node 交叉核验。既核对第七季原始两条输入，也重放发行文件中的等长分岔。
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {root,paths,decode,hash,sha,openSource,prepare,unpack,walk,names} from './source.mjs'
import {continuePlay} from './continue.mjs'
import {stories} from './manifest.mjs'
import {href,toPath} from '../model.mjs'
export const ledger=JSON.parse(readFileSync(root('./replays.json')))
const evidence=JSON.parse(readFileSync(root('./evidence.json')))
const clean=x=>JSON.parse(JSON.stringify(x))
assert.deepEqual(ledger.pairs.map(p=>p.id),stories.map(x=>x.id))
assert.deepEqual(evidence.map(p=>p.id),stories.map(x=>x.id))
assert.deepEqual([ledger.format,ledger.synthetic,ledger.humanEvidence,ledger.hz,ledger.fps,ledger.width,ledger.height,
  ledger.codec,ledger.audio],['zaochang/branches/1',true,false,60,30,1280,720,'h264',false])
function facts(A,B){
  const a=A.at(-1),b=B.at(-1),s=A[0]
  if(s.engine==='construct'){
    if(s.pattern==='sweep'){
      assert.deepEqual(s.origins,[s.selected])
      assert.ok(s.docks.includes(s.selected))
      assert.equal(a.last.route[0],s.selected)
      assert.equal(a.last.id,s.pickup)
      assert.deepEqual([b.selected,b.event],[s.home,'fixed'])
      return {newDock:s.selected,house:a.last.id,oldPost:b.selected,route:a.last.route}
    }
    if(s.pattern==='switch'){
      assert.equal(s.armed,s.pin)
      assert.equal(s.connected.length,s.shape.length+1)
      assert.equal(A.find(x=>x.event==='remove').lastCell,s.pin+1)
      assert.deepEqual([a.lives,b.lives,b.event],[s.lives,s.lives-1,'miss'])
      return {extraCells:s.connected.length-s.shape.length,hearts:[a.lives,b.lives]}
    }
    assert.equal(s.stock,0)
    assert.equal(A.find(x=>x.event==='place').lastCell,s.selected-1)
    assert.deepEqual([s.water.length,a.last.area,a.last.quota,b.water.length,b.event],[4,3,3,4,'empty'])
    return {stock:s.stock,areas:[a.last.area,b.water.length]}
  }
  assert.equal(a.rescues+b.rescues+a.dropped+b.dropped,0)
  if(s.pattern==='sweep'){
    const maxDock=Math.max(...B.map(x=>x.dock))
    assert.ok(maxDock>0&&maxDock<s.unloadFrames)
    assert.ok(B.some(x=>x.air===x.maxAir&&x.dock>0))
    assert.ok(s.capacity-s.load<s.sites[s.near].mass)
    assert.deepEqual([b.load,b.returns,b.event],[1,0,'full'])
    assert.deepEqual(a.history.map(h=>h.points),[1,2])
    return {stop:maxDock,required:s.unloadFrames,banks:a.history.map(h=>h.tick),airAtEnd:b.air}
  }
  if(s.pattern==='switch'){
    assert.deepEqual([s.stock.sun,a.history.at(-1).items,b.history.at(-1).items,a.stock.sun,b.stock.sun],
      [2,['moon','moon'],['moon'],0,1])
    return {initialSun:s.stock.sun,moon:[a.history.at(-1).items.length,b.history.at(-1).items.length],leftSun:[a.stock.sun,b.stock.sun]}
  }
  const opens=A.find(x=>!x.sites[s.near].shut).tick
  const picks=[A,B].map(list=>list.find(x=>x.cargo.length))
  assert.ok(s.sites[s.near].side<0&&s.sites[s.near].shut&&picks[0].tick>=opens&&picks[1].tick<opens)
  assert.deepEqual(picks.map(x=>[x.cargo[0].value,x.cargo[0].cost]),[[2,0],[1,2]])
  return {opens,pick:picks.map(p=>p.tick),prySeconds:picks[1].cargo[0].cost}
}
export async function replay(id){
  const p=ledger.pairs.find(row=>row.id===id)
  const story=stories.find(row=>row.id===id)
  assert.ok(story&&p,'找不到分岔')
  const {segment,notes}=await prepare(story)
  const {media,...published}=p
  assert.deepEqual(published,segment)
  const {luma,openingJpegSha256,...proof}=evidence.find(e=>e.id===id)
  assert.deepEqual(proof,clean(notes))
  const {at,createScene,masks,clip}=await openSource(id)
  const zero=createScene(p.source.config).snapshot(),states=[],continued=[],inputs=[]
  for(const side of paths){
    const {scene,frame,tick}=at(p.frame)
    assert.deepEqual([frame,tick,hash(scene.snapshot())],[p.frame,p.tick,p.startHash])
    const stream=unpack(p.branches[side].runs)
    assert.ok(stream.some(Boolean)&&stream.length===p.steps)
    const run=walk(scene,stream)
    assert.deepEqual(run.branch,p.branches[side])
    inputs.push(stream);states.push(run.states)
    for(const ext of ['jpg','mp4']){
      const name=id+'-'+side+'.'+ext
      const bytes=readFileSync(root('./reels/'+name))
      assert.deepEqual(media[name],{sha256:sha(bytes),bytes:bytes.length})
    }
    // 结尾主动接手。然后彻底重开，重走同一路，再从已保存的按键独立走到目标。
    const win=continuePlay(scene)
    scene.reset()
    assert.deepEqual(scene.snapshot(),zero)
    assert.equal(hash(walk(scene,masks.slice(0,tick)).end),p.startHash)
    assert.deepEqual(walk(scene,stream).branch,p.branches[side])
    const hashes=[hash(scene.snapshot())]
    for(const m of unpack(win.runs)){
      assert.equal(scene.snapshot().status,'playing')
      scene.step(1/60,decode(m))
      hashes.push(hash(scene.snapshot()))
    }
    assert.equal(hash(hashes),win.traceHash)
    assert.equal(hash(scene.snapshot()),win.finalHash)
    assert.equal(scene.snapshot().status,'won')
    continued.push(win)
  }
  const d=p.firstDifferentInput
  assert.deepEqual(states[0].slice(0,d),states[1].slice(0,d))
  assert.notDeepEqual(states[0][d],states[1][d])
  const details=facts(...states)
  const axis=inputs.map(keys=>names.filter((_,i)=>keys[d-1]&(1<<i)))
  const scores=states.map(xs=>xs.at(-1).score)
  return clean({id,href:href(id),recipe:toPath(clip.recipe,id),sourceFrame:p.frame,tick:p.tick,startScore:p.score,
    firstDifferentInput:d,firstDifferentKeys:axis,continued,repeat:true,details,a:{score:scores[0]},b:{score:scores[1]}})
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const one=process.argv.slice(2).find(x=>!x.startsWith('--'))
  const rows=[]
  for(const id of one?[one]:stories.map(s=>s.id)){
    const r=await replay(id)
    rows.push(r)
    console.log(id,'F'+r.sourceFrame,'T'+r.tick,'首次分歧 +'+r.firstDifferentInput,
      r.startScore+' → '+r.a.score+'/'+r.b.score,'两路续玩',r.continued.map(w=>w.status).join('/'),JSON.stringify(r.details))
  }
  const result={internal:true,humanEvidence:false,deviceTest:false,originals:rows.length,manifestHash:hash(stories),
    replaysSha256:sha(readFileSync(root('./replays.json'))),rows}
  if(!one&&process.argv.includes('--record'))writeFileSync(root('./acceptance.json'),JSON.stringify(result,null,2)+'\n')
  else{
    const prior=JSON.parse(readFileSync(root('./acceptance.json')))
    if(one)assert.deepEqual(prior.rows.find(r=>r.id===one),rows[0])
    else assert.deepEqual(prior,result)
  }
}
