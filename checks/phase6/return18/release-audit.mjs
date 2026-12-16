// Verify the specific candidate from the unpacked archives. The two ledgers
// describe machine reproduction, never a person's review or a published release.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync as read,readdirSync as list,writeFileSync as write} from 'node:fs'
import {join,resolve} from 'node:path'
import {decodeReturn} from '../../../studio/highlights/portable/return.mjs'
import {batonKit} from '../../../studio/highlights/portable/baton.mjs'
import {readRecipe} from '../../../studio/forge/all.mjs'
import {factory} from '../../phase5c/playback.mjs'
const local=resolve('.local/p18'),author=join(local,'author-release')
const archive=join(author,'extracted/zaochang-author'),src=resolve('.local/authoring-kits/r18-final/zaochang-author')
const review=resolve('.local/weave/review18')
const fileHash=f=>createHash('sha256').update(read(f)).digest('hex')
const json=f=>JSON.parse(read(f,'utf8'))
const same=(a,b)=>assert.equal(fileHash(a),fileHash(b),a)
const store=(f,o)=>{const s=JSON.stringify(o,null,2)+'\n';if(process.argv.includes('--write'))write(f,s);else assert.equal(read(f,'utf8'),s)}
const manifest='SHA256SUMS.txt',members=read(join(archive,manifest),'utf8').trim().split(/\r?\n/)
same(join(src,manifest),join(archive,manifest))
for(const m of members){
  const [,hash,f]=m.match(/^([\da-f]{64})  (.+)$/)
  assert(!f.includes('..')&&!f.startsWith('/')&&!f.includes(':'))
  assert.equal(fileHash(join(archive,f)),hash)
  same(join(archive,f),join(src,f))
}
const total=list(archive,{recursive:true,withFileTypes:true}).filter(d=>d.isFile()).length
assert.equal(total,members.length+1)
const demo=join(author,'demo'),receipt=json(join(demo,'receipt.json')),inspect=json(join(author,'inspect.json'))
assert.equal(receipt.review,inspect.review)
assert.equal(receipt.humanAcceptance,null)
assert.equal(receipt.paidModelCall,false)
assert.equal(receipt.published,false)
assert.equal(receipt.rows[0].quality,'author')
assert.equal(receipt.proof.status,'observed')
for(const [path,hash] of Object.entries(receipt.sha256))assert.equal(fileHash(join(demo,path)),hash)
const p=readRecipe(json(join(demo,'recipe.json')))
const c=p.config
assert.equal(c.engine,'promise')
assert.deepEqual(c,receipt.config)
const letter=join(author,'promise-pass.html'),point=decodeReturn(read(letter,'utf8'))
assert.deepEqual(point.config,c)
const make=await factory(c),kit=batonKit()
const setup=()=>kit.open(make,c,point.point)
assert.equal(setup().s.score,1)
function play(keys){
  const {scene}=setup()
  for(const key of keys){
    const code={l:'left',r:'right',a:'action'}[key]
    for(let i=0;i<12;i++)scene.step(1/60,i<2?{[code]:true}:{})
  }
  return scene.snapshot()
}
const boat=play('la'),land=play('ra'),end=play('ralaralararala')
assert.equal(boat.score,2);assert.equal(land.score,2)
assert.notEqual(boat.hint,land.hint)
assert.equal(end.score,5)
const authorLog={synthetic:true,humanAcceptance:null,paidModelCall:false,published:false,manifestFiles:total,manifestHash:fileHash(join(archive,manifest)),kitHash:fileHash(join(author,'Zaochang-Author-18.zip')),
  review:receipt.review,config:c,proof:receipt.proof.status,authored:true,outputs:receipt.sha256,
  baton:{sha256:fileHash(letter),initial:setup().s.score,point:point.point.end,boat:boat.hint,land:land.hint,
  finish:{input:'ra la ra la ra ra la',score:end.score,status:end.status}}}
store(join(author,'proof.json'),authorLog)
const zip=json('.local/weave/archives/18d/receipt.json'),gallery=json(join(local,'screening-d/proof.json'))
assert.equal(zip.sha256,fileHash(join(local,'dist-d',zip.archive)))
assert(zip.extractMatch&&zip.files===537)
const desk=json(join(review,'receipt.json')),all=json(join(review,'all-openings.json')),screens=json(join(review,'evidence/verified.json'))
for(const report of [all,screens]){
  assert.equal(report.sha256,desk.sha256)
  assert.equal(report.humanEvidence,false)
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.external,[])
}
assert.equal(desk.sha256,fileHash(join(review,'index.html')))
assert.equal(all.checks,desk.files);assert.equal(all.expected,all.checks)
const screening=json(join(local,'premiere-d/result.json')),back=json(join(local,'return-ui-d/result.json'))
assert.equal(screening.sha256,fileHash(join(local,'screening-d/index.html')))
assert.equal(screening.sha256,back.originalOffline)
for(const r of [screening,back]){
  assert(r.complete&&!r.humanEvidence)
  assert.deepEqual(r.outside,[]);assert.deepEqual(r.errors,[])
}
assert.deepEqual(screening.directImportWidths,[320,390,1366])
assert.equal(screening.cuts.length,9)
assert.equal(screening.pocket.length,4)
assert.equal(back.steps.filter(s=>s.finish==='3/3').length,4)
for(const r of back.files)assert.equal(fileHash(join(local,'return-ui-d',r.name)),r.sha256)
for(const r of gallery.sources){
  const found=list(join(local,'screening-d')).filter(f=>f.startsWith(r.n+'-'))
  assert.equal(found.length,2)
  for(const f of found)assert.equal(fileHash(join(local,'screening-d',f)),f.endsWith('.mp4')?r.movie:r.game)
}
const summary={edition:18,internal:true,synthetic:true,physicalDevice:false,humanAcceptance:null,published:false,archive:zip,
  gallery:screening.sha256,workbench:fileHash(join(local,'dist-d/造场-离线工作台.html')),desk:desk.sha256,openings:all.checks,paths:screens.paths,
  movies:gallery.sources.map(x=>x.n),comparisons:screening.cuts.length,webRecipeRoundtrips:screening.pocket.length,
  receiptChecks:back.steps.length,author:authorLog.kitHash,packageMembers:total}
store(join(local,'release.json'),summary)
console.log('OK',summary.archive.files,'files, author',total,'entries,',summary.openings,'review documents,',summary.paths,'paths')
