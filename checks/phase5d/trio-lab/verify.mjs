// Evidence consistency only. No pass/fail assumptions about what the next UI must do.
import {readFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const path=n=>new URL(n,import.meta.url)
const read=name=>JSON.parse(readFileSync(path('./'+name+'.json'),'utf8'))
const packet=read('summary'),pop=read('population'),side=read('exposure')
assert.equal(side.catalog,pop.checksum)
assert.equal(pop.strata.reduce((s,v)=>s+v.freq,0),pop.total)
assert.equal(pop.total,pop.n*(pop.n-1)*(pop.n-2))
const stats={paths:0,snapshots:0,downloads:0,pictures:0,localHTML:0,missingFiles:[],changedDuring:[]}
for(const [name,x] of Object.entries(packet.observations)){
  assert.ok(/^[a-z]+$/.test(name))
  const d=read(name)
  assert.equal(d.catalog,pop.checksum)
  assert.deepEqual(d.example,pop.examples[name])
  assert.equal(d.started,x.start)
  assert.equal(d.ended,x.end)
  stats.paths++
  stats.snapshots+=Object.keys(d.states).length
  stats.downloads+=Object.keys(d.receipts).length
  for(const f of d.pictures){
    assert.match(f,/^[a-zA-Z0-9-]+\.jpg$/)
    const jpg=readFileSync(path('./'+f))
    assert.equal(jpg.readUInt16BE(0),0xffd8)
    stats.pictures++
  }
  if(d.editedDuring.length||x.differentResponse.length)stats.changedDuring.push(name)
  if(d.offline.hash){
    const f=path('../../../.local/trio-lab/'+name+'-offline.html')
    if(existsSync(f)){
      assert.equal(createHash('sha256').update(readFileSync(f)).digest('hex'),d.offline.hash)
      stats.localHTML++
    }else stats.missingFiles.push(name)
    assert.equal(d.offline.hash===d.receipts.undone.hash,x.play.hashMatch)
    if(x.play.configMatch)assert.deepEqual(d.offline.config,d.receipts.undone.config)
  }
}
console.log(stats)
