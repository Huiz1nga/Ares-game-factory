import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {createScene,revision,branch,clip,lab,lastNote,matrix} from './examples.mjs'
import {openCut} from './index.mjs'
const local=f=>new URL(f,import.meta.url)
const read=f=>readFileSync(local(f),'utf8').replaceAll('\r\n','\n')
const json=f=>JSON.parse(read(f))
const hash=f=>createHash('sha256').update(read(f)).digest('hex')
const build=process.argv.length===3&&process.argv[2]==='--build'
function check(f,x){
  if(build)writeFileSync(local(f),x)
  assert.ok(read(f)===x,'复算差异 '+f)
}
const prior=['transfer-controls','decision-inputs15','causal-replay16','roster17','choices18','decision19','relay20'].flatMap(d=>json('../'+d+'/records.json').records)
const old=json('../verified-search/complete/catalog.json').entries.concat(prior)
const seen=new Set(old.map(x=>x.repo.toLowerCase()))
const before=seen.size
const proof=json('proof.json'),records=json('records.json').records,sources=json('sources.json')
assert.equal(before,485);assert.equal(proof.length,3);assert.equal(records.length,3)
const refs=new Set(),reused=[],newRepos=[]
for(const [i,p] of proof.entries()){
  const r=records[i]
  const {files,...header}=p
  for(const [k,v] of Object.entries(header))assert.deepEqual(r[k],v)
  assert.match(p.commit,/^[0-9a-f]{40}$/)
  assert.equal(p.commitUrl,'https://github.com/'+p.repo+'/commit/'+p.commit)
  assert.equal(r.license,'MIT')
  assert.equal(r.licenseProof.path,files[0].path)
  assert.equal(r.previous,seen.has(r.repo.toLowerCase()))
  if(r.previous){
    assert.ok(old.some(x=>x.repo===r.repo&&x.commit===r.commit))
    reused.push(r.repo)
  }else newRepos.push(r.repo)
  seen.add(r.repo.toLowerCase())
  const all=[r.licenseProof,...r.evidence,...r.lessons.flatMap(l=>l.files)]
  assert.equal(new Set(all.map(f=>f.path)).size,files.length)
  for(const {links,...f} of all){
    assert.deepEqual(f,files.find(x=>x.path===f.path))
    assert.match(f.sha256,/^[a-f0-9]{64}$/)
    assert.match(f.blob,/^[a-f0-9]{40}$/)
    assert.equal(f.url,'https://github.com/'+r.repo+'/blob/'+r.commit+'/'+encodeURI(f.path))
    for(const u of links){
      assert.ok(u.startsWith(f.url+'#L'))
      const [a,b=a]=u.slice(f.url.length+2).split('-L').map(Number)
      assert.ok(1<=a&&a<=b&&b<=f.lines)
      refs.add(u)
    }
  }
  for(const l of r.lessons){
    assert.equal(l.files[0].links[0],l.url)
    assert.ok(l.principle&&l.parameter&&l.risk&&l.boundary&&l.experiment)
  }
}
assert.equal(seen.size,487);assert.equal(sources.social.accepted,0)
assert.equal(sources.official.length,3)
const sourceStats={before,newRepos,reused,after:seen.size,texts:proof.reduce((a,r)=>a+r.files.length,0),locations:refs.size,x:0}
const engine='../../../production/forge/pulse/index.mjs'
assert.equal(hash(engine),revision,'本机组件已变化，请另做复核')
const p=lastNote(),{demo,file}=await lab(),rows=await matrix()
const outcome={cases:rows.length,autoFail:0,autoWin:0,paused:0,earlyPerfect:0,timeout:0,branchChecks:0}
for(const r of rows){
  assert.deepEqual(r.zeroDefault,['lost','won'])
  assert.deepEqual(r.paused,[[r.cut,'playing'],[r.cut+1,'playing']])
  assert.equal(r.heldForever,'over')
  assert.deepEqual(r.deliberate.map(x=>x[1]),['lost','won','won','won','lost'])
  if(r.deliberate[1][2]==='perfect')outcome.earlyPerfect++
  outcome.autoFail++;outcome.autoWin++;outcome.timeout++;outcome.paused+=2;outcome.branchChecks+=5
}
assert.deepEqual(outcome,{cases:27,autoFail:27,autoWin:27,paused:54,earlyPerfect:3,timeout:27,branchChecks:135})
assert.deepEqual([demo.cut,demo.lo,demo.hi,demo.end,demo.answers.length],[712,714,725,720,14])
const later=await clip(p,1)
for(const row of demo.answers.slice(1))assert.deepEqual(await branch(p,later,row.tick),row)
const s=await openCut(createScene,p.rule,file)
assert.equal(s.preview().length,demo.show)
s.close()
check('clip.json',file+'\n')
const template=read('shell.in')
assert.equal(template.split('/*DEMO*/').length,2)
const page=template.replace('/*DEMO*/',()=>JSON.stringify(demo).replaceAll('<','\\u003c'))
assert.doesNotMatch(page,/\b(?:src|href)\s*=|https?:|\bfetch\s*\(/i)
check('index.html',page)
const names=[engine,'try.mjs','edge.py','examples.mjs','index.mjs','index.test.mjs','verify.mjs','source.py','records.json','proof.json','sources.json','shell.in','index.html','clip.json']
const hashes=Object.fromEntries(names.map(k=>[k,hash(k)]))
check('verification.json',JSON.stringify({sourceStats,outcome,clipBytes:Buffer.byteLength(file),demo,rows,hashes},null,2)+'\n')
console.log(JSON.stringify({sourceStats,outcome,clipBytes:Buffer.byteLength(file)},null,2))
