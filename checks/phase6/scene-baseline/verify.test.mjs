import test from 'node:test'
import assert from 'node:assert/strict'
import {join,basename} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {here,bytes,sha} from './sources.mjs'
import {main,guarded,classify,tally,pairs,idOf,stats,hit} from './stats.mjs'
import {build} from './report.mjs'
import {spec} from './spec.mjs'
const good={clock:'screen',locked:true,calibrated:true,stable:true,stateOK:true,structure:[0.25,0.25,null],edges:[0,.25,.25],geometry:true}
test('独立两道阈值，保留稀疏、提前结束、状态漂移和缺版',()=>{
  assert.equal(hit([0,0.25,0.25]),true)
  assert.equal(hit([null,0.24,0.25]),false)
  assert.equal(classify(good),'pass')
  assert.equal(classify({...good,structure:[null,null,1],geometry:false}),'sparse')
  assert.equal(classify({...good,stable:false}),'unstable')
  assert.equal(classify({...good,clockDrift:true}),'clock')
  assert.equal(classify({...good,error:'unmatched visual'}),'short')
  assert.equal(classify({...good,stateOK:false}),'state')
  assert.equal(classify({missing:true}),'absent')
  const sample=['pass','absent','edges','both','structure','short'].map(reason=>({reason}))
  assert.deepEqual(tally(sample),{n:6,eligible:4,pass:1,structure:1,edges:1,both:1,absent:1,unresolved:1})
  assert.deepEqual(pairs(sample,x=>({reason:x.reason==='pass'?'edges':'pass'})),{n:6,passBoth:0,gain:3,loss:1,neither:0,unmatched:2})
})
const folder=join(here,'evidence')
const load=f=>JSON.parse(bytes(join(folder,f)))
test('I 公开副本清单与 131 个字节摘要一致',()=>{
  // Never reconstruct the historical copy in a verification-only test.
  const m=load('manifest.json')
  const p=JSON.parse(bytes(join(here,'../../../docs/pm/evidence/phase5d','candidate-'+m.experiment.id+'.json')))
  assert.equal(Object.keys(p.next).length,131)
  for(const [f,h] of Object.entries(p.next)){
    assert.ok(/^(checks|fusion|production|studio|library)\/[A-Za-z0-9_/.\-]+\.mjs$/.test(f)&&!f.includes('..')&&!f.includes('/.'))
    assert.equal(sha(bytes(join(here,'../../../.local/scene-baseline/I',f))),h)
  }
})
test('本批证据、量尺、完整矩阵、动作及两两配对的分母闭合',()=>{
  const m=load('manifest.json')
  assert.equal(m.kind,'public-synthetic-scenes')
  for(const [root,files] of [[folder,m.artifacts],[here,m.scripts]])
    for(const [name,h] of Object.entries(files)){
      assert.equal(name,basename(name))
      assert.equal(sha(bytes(join(root,name))),h,name)
    }
  const {rows,actions,motion,check}=JSON.parse(gunzipSync(bytes(join(folder,'scenarios.json.gz'))))
  const info=m.experiment
  assert.deepEqual(info.spec,spec)
  const engines=[...new Set(rows.map(x=>x.engine))]
  assert.equal(engines.length,23)
  assert.equal(rows.length,3*23*3*4*(main.length+guarded.length)*2)
  assert.equal(actions.length,(21+23+23)*3*4)
  assert.equal(Object.keys(check.pairs).length,actions.length)
  assert.equal(Object.values(motion).flat().length,actions.length)
  const map=new Map()
  for(const r of rows){
    assert.equal(r.reason,classify(r))
    assert.equal(r.to,spec.worlds[(spec.worlds.indexOf(r.world)+1)%4])
    map.set(idOf(r),r)
  }
  assert.equal(map.size,rows.length)
  const run={rows,info,actions,engines,get:(r,changes)=>map.get(idOf({...r,...changes}))}
  assert.deepEqual(load('stats.json'),{...build(run,stats(run),motion,check),faults:[]})
  const gallery=bytes(join(folder,'index.html')).toString()
  for(const card of load('panels.json')){
    assert.equal(card.rows.length,2)
    for(const line of card.rows){
      assert.ok(gallery.includes(line.filename))
      const r=run.get(card,{side:line.side,style:line.style,clock:'screen'})
      assert.deepEqual(line.edges,r.edges)
      assert.deepEqual(line.structure,r.structure)
      assert.ok(check.pairs[[line.side,card.engine,card.pattern,card.world].join('/')].display)
      assert.ok(check.pairs[[line.side,card.engine,card.pattern,card.world].join('/')].numeric)
    }
  }
})
