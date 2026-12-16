// 可独立复算的演练和资料检查。启动服务、网上复核均不属于本命令。
import {strict as assert} from 'node:assert'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {revision} from './examples.mjs'
import {checkGrid,labData,evidence} from './experiments.mjs'
import {createSearch} from '../verified-search/complete/index.mjs'
const local=file=>new URL(file,import.meta.url)
const read=file=>readFileSync(local(file),'utf8').replaceAll('\r\n','\n')
const sha=file=>createHash('sha256').update(read(file)).digest('hex')
const json=file=>JSON.parse(read(file))
const records=json('records.json').records,proof=json('proof.json'),sources=json('sources.json')
const prior=['transfer-controls','decision-inputs15','causal-replay16','roster17','choices18','decision19'].flatMap(d=>json('../'+d+'/records.json').records)
const seen=new Set(json('../verified-search/complete/catalog.json').entries.concat(prior).map(x=>x.repo.toLowerCase()))
const before=createSearch({version:1,records:prior}).summary,after=createSearch({version:1,records:prior.concat(records)}).summary
assert.deepEqual([seen.size,before.repos,after.repos,after.entries-before.entries],[482,482,485,5])
assert.equal(proof.length,3)
assert.equal(records.length,3)
const links=new Set()
for(const [i,p] of proof.entries()){
  const rec=records[i]
  assert.ok(!seen.has(rec.repo.toLowerCase()))
  seen.add(rec.repo.toLowerCase())
  for(const field of ['repo','commit','tree','by','committed','author','commitUrl'])assert.deepEqual(rec[field],p[field])
  assert.match(p.commit,/^[a-f0-9]{40}$/)
  assert.equal(p.commitUrl,'https://github.com/'+p.repo+'/commit/'+p.commit)
  assert.equal(rec.license,'MIT')
  assert.ok(rec.licenseScope&&rec.licenseProof.path.startsWith('LICENSE'))
  const evidence=[rec.licenseProof,...rec.evidence,...rec.lessons.flatMap(l=>l.files)]
  for(const l of rec.lessons){
    assert.ok(l.parameter&&l.boundary&&l.risk&&l.experiment&&l.principle)
    assert.ok(l.files[0].links.includes(l.url)&&l.files[0].blob===l.blob&&l.files[0].path===l.path)
  }
  assert.equal(new Set(evidence.map(e=>e.path)).size,p.files.length)
  for(const {links:lines,...file} of evidence){
    assert.deepEqual(file,p.files.find(x=>x.path===file.path))
    assert.equal(file.url,'https://github.com/'+p.repo+'/blob/'+p.commit+'/'+encodeURI(file.path))
    assert.match(file.sha256,/^[0-9a-f]{64}$/)
    assert.match(file.blob,/^[0-9a-f]{40}$/)
    for(const link of lines){
      assert.ok(link.startsWith(file.url+'#L'))
      const [start,end=start]=link.slice(file.url.length+2).split('-L').map(Number)
      assert.ok(1<=start&&start<=end&&end<=file.lines)
      links.add(link)
    }
  }
}
assert.equal(sources.social.accepted,0)
assert.equal(sources.official.length,3)
const sourceStats={before,after,fixedTexts:proof.flatMap(x=>x.files).length,locations:links.size,verifiedX:sources.social.accepted}
assert.deepEqual(sources.admitted,proof.map(p=>p.commitUrl))
assert.equal(sourceStats.fixedTexts,14)
const engine='../../../production/forge/relay/index.mjs'
assert.equal(sha(engine),revision,'既有组件版本发生变化，另行复测，不重写旧证据')
const grid=checkGrid(),experiment=evidence(),ui=labData()
const count=k=>grid.filter(row=>row[k]).length
const results={total:grid.length,strict:count('strict'),uniform4:count('uniform'),untilLanding:count('full'),lateAccepted:count('earlyCut'),emptyAccepted:count('empty'),
  short:count('less'),shortTotal:grid.filter(x=>x.less!==null).length}
assert.deepEqual(results,{total:90,strict:30,uniform4:60,untilLanding:90,lateAccepted:0,emptyAccepted:0,short:0,shortTotal:60})
assert.ok(grid.every(r=>r.actual===r.finish&&r.actual===r.press[1]+r.windup&&r.used===r.windup))
assert.deepEqual(Object.values(experiment.duels).map(d=>d.verdict),['kept','kept','new-best','unranked','kept'])
assert.equal(experiment.duels.close.challenger.finish,50)
assert.ok(Object.values(experiment.failures).every(r=>!r.ok))
const template=read('shell.in')
assert.equal(template.split('/*DATA*/').length,2)
const page=template.replace('/*DATA*/',()=>JSON.stringify(ui).replaceAll('<','\\u003c'))
assert.doesNotMatch(page,/\b(?:src|href)\s*=|https?:|\bfetch\s*\(/i)
const inputs=['index.mjs','examples.mjs','experiments.mjs','index.test.mjs','shell.in','records.json','proof.json','sources.json','source.py','verify.mjs']
const hashes=Object.fromEntries([...inputs,engine].map(f=>[f,sha(f)]))
const output={sourceStats,hashes,results,rows:ui.policies.reduce((n,p)=>n+p.rows.length,0),experiment,grid}
const store=(name,content)=>{
  if(process.argv.length===3&&process.argv[2]==='--build')writeFileSync(local(name),content)
  assert.ok(read(name)===content,name+' 与复算不一致')
}
store('verification.json',JSON.stringify(output,null,2)+'\n')
store('index.html',page)
console.log(JSON.stringify({sourceStats,results,uiRows:output.rows},null,2))
