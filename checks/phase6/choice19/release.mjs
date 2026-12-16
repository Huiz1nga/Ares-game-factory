// Verify the actual delivery tree and preserve the relationship between claims and files.
import {readdirSync,readFileSync,writeFileSync,existsSync,statSync} from 'node:fs'
import {createReadStream} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve,join,relative} from 'node:path'
import assert from 'node:assert/strict'
import {digest,blind} from '../../phase5/common.mjs'
import {measureInput} from '../../../studio/forge/reference-inspector/index.mjs'
import {readRecipe} from '../../../studio/forge/all.mjs'
import {batonKit} from '../../../studio/highlights/portable/baton.mjs'
import {factory} from '../../phase5c/playback.mjs'
const root=resolve('output/交付/第19轮'),docs=resolve('docs/pm/evidence/round19')
const rpath=s=>join(root,s)
const ev=s=>readFileSync(join(docs,s),'utf8').replaceAll('\r\n','\n')
const read=name=>JSON.parse(ev(name+'.json'))
const eq=assert.deepEqual
const hash=v=>createHash('sha256').update(v).digest('hex')
async function hashPath(file){
  const h=createHash('sha256')
  for await(const chunk of createReadStream(file))h.update(chunk)
  return h.digest('hex')
}
const every=readdirSync(root,{recursive:true,withFileTypes:true})
assert(!every.some(x=>x.isSymbolicLink()))
const sorted=every.filter(x=>x.isFile()&&x.name!=='SHA256SUMS.txt').map(x=>relative(root,join(x.parentPath,x.name)).replaceAll('\\','/')).sort()
const records=[]
for(const name of sorted)records.push({name,bytes:statSync(rpath(name)).size,sha256:await hashPath(rpath(name))})
const file=name=>{const item=records.find(x=>x.name===name);assert(item,'missing delivery '+name);return item}
const content=name=>readFileSync(rpath(file(name).name),'utf8')
const check=(name,h)=>assert.equal(file(name).sha256,h,name)
const html=content('先看这里.html')
for(const match of html.matchAll(/ href="([^"]+)"/g)){
  if(match[1].startsWith('#'))assert(html.includes('id="'+match[1].slice(1)+'"'))
  else file(match[1])
}
const deck=read('movie-files'),guide=read('guide'),zip=read('archive')
eq([deck.internal,deck.humanEvidence,deck.sources.length,guide.entries.length,zip.files,zip.extractMatch],[true,false,9,9,547,true])
check(deck.name,deck.sha256);check('造场-离线工作台.html',deck.kit)
check('造场-离线创作套件-第19轮.zip',zip.sha256)
eq(file('造场-离线创作套件-第19轮.zip').bytes,zip.bytes)
for(const e of deck.sources){
  const entry=guide.entries.find(row=>row.id===e.id)
  check(entry.href,e.game)
  eq(entry.sha256,e.game)
  eq(entry.afterClosing,'identical')
}
for(const name of ['show','kit','web']){
  const trial=read(name+'-journey')
  eq([trial.mode,trial.internal,trial.humanEvidence,trial.launch.length,trial.returned.length,trial.offsite,trial.errors,trial.complete],
     [name,true,false,9,4,0,[],true])
  if(name==='web')assert(trial.imported)
  else eq(trial.original,name==='show'?deck.sha256:deck.gallery)
  for(const row of trial.launch){
    const key=deck.sources.find(x=>x.id===row.id)
    eq([row.point,row.cut,row.replay,row.show.distinct,row.show.overflow],[key.point,key.game,key.game,true,0])
    eq(row.show.summary,guide.entries.find(e=>e.id===row.id).results)
  }
}
const unpack=(file,key)=>JSON.parse(content(file).split('id="zc-'+key+'">')[1].split('</script>')[0])
const kit=batonKit()
const first='朋友接力/01-果汁铺已送两单.html',second='朋友接力/02-雪山果汁铺从头开局.html'
const c=unpack(first,'config'),point=unpack(first,'baton'),s=kit.open(await factory(c),c,point).s
eq([s.status,s.score,s.target,s.revenue,s.coins,s.goods,s.goal.complete],['playing',2,3,17,22,0,false])
const {challenge,...base}=c
eq(challenge,'decision')
eq(unpack(second,'config'),{...base,world:'alpine'})
eq(unpack(second,'baton'),null)
eq(JSON.parse(content('朋友接力/03-雪山果汁铺设置.json')),unpack(second,'config'))
const beat=['01-平顺','02-灵敏'].map((name,i)=>{
  const stem='只改手感/'+name
  const doc=JSON.parse(content(stem+'配方.json')),p=readRecipe(doc)
  eq(doc,read('beat-'+(i?'after':'before')))
  eq(unpack(stem+'.html','config'),p.config)
  eq(unpack(stem+'.html','baton'),null)
  return p
})
eq(beat[0].ids,beat[1].ids)
eq(read('beat-before'),read('beat-undo'))
const [a,b]=beat.map(r=>r.config)
eq(Object.keys(a).filter(k=>a[k]!==b[k]).sort(),['feel','tempo'])
eq(beat[1].selections[2].mode,'custom')
const delta=measureInput(await factory(a),a,b)
assert(delta.first)
assert.equal((delta.first.tick/60).toFixed(2),'2.28')
const board=read('board'),review=read('board-ui'),opens=read('openings')
check('造场-百题实机复审台.html',board.sha256)
eq(board.drawHash,blind().drawHash)
eq([review.sha256,opens.sha256,review.paths,review.distinct,opens.checks,opens.expected,opens.captures.length],
   [board.sha256,board.sha256,1224,699,699,699,699])
eq([opens.errors,opens.external,review.errors,review.external],[[],[],[],[]])
const decisions=[]
for(const {code,summary:t,recordDigest} of board.stats){
  const q=read(code),runs=ev(code+'.jsonl').trim().split('\n').map(JSON.parse),g=q.summary
  eq(recordDigest,digest(runs));eq(q.recordDigest,recordDigest)
  if(code!=='official')eq(q.drawHash,board.drawHash)
  eq([q.humanEvidence,g.errors,g.requests,g.ready,g.primary,g.offlineWithResetAndNegativeInputs,g.bothChangedPlusPlay,g.bothChangedPrimaryPlusPlay],
     [false,0,0,t.played,t.primary,t.played,t.played,t.primary])
  decisions.push([code,t.total,t.played,t.primary,t.partial,t.core,t.swapped,t.changed,t.rules.n])
}
eq(decisions,[['as-chosen',100,88,56,23,0,0,0,8],['lock-a',100,93,68,26,0,17,0,8],['all-roles',100,100,90,50,5,60,49,11],['official',25,25,25,18,1,0,0,1]])
const matrices=read('matrices').matrices,old=Object.values(matrices).reduce((acc,r)=>{
  eq(r.previous.kept,r.previous.total);eq(r.problems,[]);return acc+r.previous.kept
},0)
eq(old,1836)
eq([matrices.fixed.stats.preview,matrices.fixed.stats.shift,matrices.residual.stats.preview,matrices.rotated.stats.preview],[84,0,819,834])
const questions=read('dialogues'),cases=questions.records.flatMap(v=>v.trials)
eq([questions.drawHash,questions.creditForAutomaticMatching,questions.questions,questions.unique,cases.length,cases.filter(t=>t.won).length],
   [board.drawHash,false,100,377,382,382])
const probes=read('probes')
const families={}
for(const p of probes){
  const row=families[p.c.engine]??={total:0,results:0}
  row.total++;if(p.result)row.results++
}
const ready=probes.filter(x=>x.result).length
eq([read('calibration').length,Object.keys(families).length,probes.length,ready],[493,27,2079,1923])
const native=read('ios-return'),mobile=read('mac-transfer'),remote=read('mac-status')
check('手机交接/'+mobile.file,mobile.sha256)
eq([native.nativeBuilt,native.runs.length,native.blocked.length,native.accepted,mobile.sameOwner,mobile.transportExit],
   [false,8,8,0,true,0])
eq([native.nativeRun,native.person,remote.sentToOriginalThread,mobile.remoteExecution,remote.executionOnMac],[false,false,false,null,null])
const logs=k=>ev('checks/'+k+'.txt')
assert.match(logs('kitFull19e'),/PASS file:.*No network requests/)
assert.equal(logs('kitRescue19e-final').match(/^pixel compare /gm).length,126)
assert.equal(logs('kitRescue19e-final').match(/^OK .*42 first moves/gm).length,3)
assert.equal(logs('kitSearch19e').match(/^OK /gm).length,3)
assert.match(logs('kitBaton19e-final'),/OK kit 106 .*offline restore/)
assert.match(logs('product-final'),/pass 67/);assert.match(logs('source-final'),/pass 39/)
const returned=read('return')
eq([returned.complete,returned.originalOffline,returned.errors,returned.outside],[true,deck.sha256,[],[]])
assert(returned.steps.filter(x=>x.key).every(x=>x.forwarded===false&&x.finish==='3/3'))
const win=read('windows').rows
assert.equal(win.length,8)
for(const row of win){
  eq([row.model,row.effort,row.lastStatus],['gpt-6.3-astra','ultra','completed'])
  for(const ref of row.dirs)assert(existsSync(join(ref,'RESULT.md')),ref)
}
const list=records.map(x=>x.sha256+'  '+x.name).join('\n')+'\n'
const summary={round:19,internal:true,published:false,humanEvidence:false,deviceTest:false,files:records.length,
  bytes:records.reduce((n,r)=>n+r.bytes,0),manifest:hash(list),records,decisions,
  probes:{families,ready,total:probes.length},oldRecipes:old,reviewedFiles:opens.checks,
  personalPoint:{ticks:kit.valid(point.runs),orders:s.score,earned:s.revenue},firstResponseTick:delta.first.tick,
  mac:{packetTransport:mobile.transportExit===0,resumed:remote.executionOnMac}}
function hold(path,v){
  if(process.argv.includes('--record')&&!existsSync(path))writeFileSync(path,v,{flag:'wx'})
  assert.equal(readFileSync(path,'utf8').replaceAll('\r\n','\n')===v,true,path+' changed')
}
hold(rpath('SHA256SUMS.txt'),list)
hold(join(docs,'release.json'),JSON.stringify(summary,null,2)+'\n')
console.log('release',summary.files,summary.bytes,'manifest',summary.manifest,'reaction',delta.first.tick,'older recipes',old)
