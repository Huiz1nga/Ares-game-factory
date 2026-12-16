// 核对既有留证，不调用浏览器或媒体工具，不依赖外壳版本。
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const digest=data=>createHash('sha256').update(data).digest('hex')
const source=digest(await readFile(new URL('../index.mjs',import.meta.url)))
const bytes=name=>readFile(new URL('../evidence/'+name,import.meta.url))
const docs={}
for(const stem of ['matrix','screens','live','preview']){
  const report=JSON.parse(await bytes(stem+'.json'))
  assert.equal(report.engineSha256,source)
  assert.equal(report.synthetic,true)
  assert.equal(report.humanEvidence,false)
  if(stem!=='matrix')assert.deepEqual(report.errors,[])
  docs[stem]=report
}
const {matrix,screens,live,preview}=docs
assert.deepEqual([matrix.wins,matrix.idleLosses,matrix.noReturnLosses,matrix.delayedFiveWins],[324,324,324,108])
for(const key of ['pulse','switch','sweep']){
  const demo=matrix.examples[key]
  assert.equal(demo.success.status,'won')
  assert.equal(demo.idle.status,'lost')
  assert.equal(demo.idle.score,0)
  assert.equal(demo.noReturn.score,0)
  const p=live.plays.find(x=>x.config.pattern===key)
  assert.equal(p.final.status,'won')
  assert.equal(p.final.score,5)
  assert.ok(p.wallSeconds>0&&p.wallSeconds<60&&p.restarted)
  console.log(key,p.control,p.wallSeconds.toFixed(2)+'s',p.final.score,'points,',p.final.misses,'misses')
}
const list=[...screens.shots,...live.plays.map(x=>x.shot)]
assert.equal(new Set(list.map(x=>x.file)).size,17)
for(const {file,sha256} of list){
  assert.match(file,/^[a-z-]+(352|960)\.png$/)
  const buffer=await bytes(file)
  assert.equal(digest(buffer),sha256,file)
  const width=file.endsWith('352.png')?352:960
  assert.equal(buffer.readUInt32BE(16),width)
  assert.equal(buffer.readUInt32BE(20),width*9/16)
}
assert.equal(digest(await bytes('preview.mp4')),preview.sha256)
assert.equal(preview.slices.reduce((n,s)=>n+s.frames,0),Number(preview.video.nb_read_frames))
console.log('Checked',list.length,'PNGs, preview, source and reports.')
