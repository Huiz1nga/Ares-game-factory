// Read-only cross-check of the captured local, synthetic batch. Never redraw.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const bytes=name=>{
  assert(/^review08-[a-z0-9-]+\.(?:jpg|html|json)$/.test(name))
  return readFileSync(new URL(name,import.meta.url))
}
const report=JSON.parse(bytes('review08-run.json'))
const sha=buf=>createHash('sha256').update(buf).digest('hex')
assert(report.synthetic)
assert.deepEqual(report.errors,[])
for(const {filename,hash} of Object.values(report.images))assert.equal(sha(bytes(filename)),hash)
const cases=[]
for(const key of ['desktop','phone']){
  const r=report.results[key]
  assert(!r.issue && !r.blocked)
  // Changing the engine can also change the explanation of an unchanged feel reference.
  const replacements=r.before.filter(({label},i)=>label!==r.after[i].label)
  assert.deepEqual(replacements.map(x=>x.role),[r.swap])
  assert.equal(new Set(r.after.map(x=>x.title)).size,3)
  assert(r.asShown && r.allLocked)
  assert.equal(r.history.length,2)
  assert.deepEqual(r.reopened.state,r.second.state)
  assert.deepEqual(r.restored.state,r.first.state)
  assert.deepEqual(r.back.html,r.initialPair.html)
  assert.deepEqual(r.back.design,r.initialPair.design)
  assert.notEqual(r.initialPair.html.sha256,r.editedPair.html.sha256)
  assert.deepEqual({...r.first.state.params,target:3},r.second.state.params)
  for(const [v,pair,initial,tried,goal] of [[1,r.initialPair,r.first,r.tried,5],[2,r.editedPair,r.second,r.retried,3]]){
    assert.equal(initial.state.score,0)
    assert.equal(initial.state.target,goal)
    assert.equal(tried.state.score,1)
    assert.equal(tried.state.target,goal)
    assert(initial.controls.some(([field,name,active,disabled])=>field==='target'&&name===String(goal)&&active&&!disabled))
    assert.equal(initial.controls.filter(([field,,active,disabled])=>['pace','palette'].includes(field)&&!active&&disabled).length,4)
    const html=bytes(pair.evidence+'.html'),json=bytes(pair.evidence+'.json'),d=JSON.parse(json)
    assert.equal(sha(html),pair.html.sha256)
    assert.equal(sha(json),pair.design.sha256)
    assert.equal(pair.html.name.replace(/\.html$/,'.json'),pair.design.name)
    assert(pair.html.name.endsWith(sha(html).slice(0,8)+'.html'))
    assert.deepEqual(d.picks,r.picks)
    assert.deepEqual(d.references.map(x=>x.title+' · '+x.label),r.after.map(x=>x.label))
    assert.equal(d.references.filter(x=>x.priority==='must').length,3)
    assert.deepEqual(d.prototype.gaps,[])
    const config={engine:initial.state.engine,params:initial.state.params}
    assert.deepEqual(d.prototype.params,config.params)
    assert.equal(d.prototype.engine,config.engine)
    for(const run of [pair.cli,pair.built]){
      assert.equal(run.exit,0)
      assert.equal(run.humanEvidence,false)
      assert.deepEqual(run.config,config)
      assert.equal(run.standalone.sha256,sha(html))
    }
    assert(pair.byteEqual && pair.matches && pair.sameInput)
    const o=pair.offline
    assert(o.ok && o.disconnected)
    assert.deepEqual(o.start.state,initial.state)
    assert.equal(o.finish.state.status,'won')
    assert.equal(o.finish.state.score,goal)
    assert.equal(o.reset.state.score,0)
    assert.equal(o.replay.state.score,1)
    cases.push({session:key,version:v,goal,html:pair.html.name,win:o.finish.score,replay:o.replay.score})
  }
}
console.log(JSON.stringify({synthetic:true,cases,images:Object.keys(report.images).length}))
