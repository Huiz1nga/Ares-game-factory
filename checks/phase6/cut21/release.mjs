// Read-only by default. Only --seal can add the two missing release receipts.
// No .local, network, running browser or mutable catalogue required to verify a shipment.
import {readFileSync as bytes,writeFileSync,readdirSync,existsSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve,join,relative,sep} from 'node:path'
import assert from 'node:assert/strict'
const staging=process.argv.includes('--preflight')
const root=resolve(staging?'.local/p21/revised':'output/交付/第21轮'),proof=resolve('docs/pm/evidence/round21')
const seal=process.argv.includes('--seal'),hash=x=>createHash('sha256').update(x).digest('hex')
const get=x=>JSON.parse(bytes(join(proof,x+'.json'),'utf8'))
import {digest} from '../../phase5/common.mjs'
function noFaults(x){
  const r=get(x)
  for(const k of ['errors','external','requests','blocked','outbound','offsite']){
    const n=r[k]
    assert.equal(Array.isArray(n)?n.length:n??0,0,x+' '+k)
  }
  return r
}
const seen=new Set(),files=[]
function check(entry,name=entry.name){
  const path=resolve(root,name)
  assert(path.startsWith(root+sep)&&!seen.has(name))
  assert.equal(statSync(path).size,entry.bytes,name)
  assert.equal(hash(bytes(path)),entry.sha256,name)
  files.push({name,bytes:entry.bytes,sha256:entry.sha256})
  seen.add(name)
}
const guide=get('delivery'),archive=get('archive')
guide.files.forEach(v=>check(v))
assert(archive.extractMatch&&archive.files===565)
assert.equal(archive.sha256,guide.files.find(v=>v.name.endsWith('.zip')).sha256)
assert.equal(files.length,38)
assert.deepEqual(readdirSync(root,{recursive:true,withFileTypes:true}).filter(r=>r.isFile()&&r.name!=='SHA256SUMS.txt').map(r=>relative(root,join(r.parentPath,r.name)).split(sep).join('/')).sort(),[...seen].sort())
const checked=(path,txt)=>{
  if(seal&&!existsSync(path))writeFileSync(path,txt,{flag:'wx'})
  assert.equal(bytes(path,'utf8').replaceAll('\r\n','\n'),txt,path)
}
const sums=files.map(v=>v.sha256+'  '+v.name+'\n').join('')
const board=get('board'),byId=name=>board.stats.find(v=>v.code===name).summary
let played=0
for(const {code,recordDigest,summary} of board.stats){
  const r=get('retested/'+code),rows=bytes(join(proof,'retested',code+'.jsonl'),'utf8').trim().split(/\r?\n/).map(v=>JSON.parse(v))
  assert.equal(digest(rows),r.recordDigest,code)
  const prior=get(code)
  for(const metric of ['ready','won','primary','errors','requests','bothChangedPlusPlay']){
    assert.equal(r.summary[metric],prior.summary[metric],code+' '+metric)
  }
  assert.equal(r.recordDigest,recordDigest)
  assert.equal(r.humanEvidence,false)
  assert.equal(rows.length,summary.total);assert.equal(r.summary.primary,summary.primary)
  assert(!r.summary.errors&&!r.summary.requests)
  for(const key of ['won','repeated','offline','offlineWithResetAndNegativeInputs','singleEditInOffline','bothChangedPlusPlay']){
    assert.equal(r.summary[key],summary.played,key)
  }
  assert.equal(rows.filter(v=>v.offline?.ok&&v.offline.replayed&&v.offline.reset&&v.offline.integrity&&v.offline.outcome==='won').length,summary.played)
  played+=summary.played
}
assert.equal(played,306)
assert.deepEqual(board.stats.map(q=>[q.code,q.summary.played,q.summary.primary,q.summary.partial,q.summary.core]),[
 ['as-chosen',88,56,23,0],['lock-a',93,68,26,0],['all-roles',100,90,50,5],['official',25,25,18,1]
])
const desk=noFaults('board-ui'),loads=noFaults('openings')
assert.equal(desk.distinct,699);assert.equal(loads.checks,desk.distinct);assert.equal(loads.expected,desk.distinct)
assert.equal(loads.sha256,board.sha256)
assert.equal(board.sha256,guide.files.find(t=>t.name.includes('复审台')).sha256)
const frozen=get('matrices')
assert.equal(frozen.integrity,true)
assert.equal(frozen.unique,3487)
let previous=0
for(const [k,v] of Object.entries(frozen.matrices)){
  assert(!v.problems.length)
  assert.equal(v.stats.won,v.stats.ready)
  assert.equal(v.previous.total,v.previous.kept)
  assert.equal(v.stats.shift,['r19','rotated'].includes(k)?1:0)
  previous+=v.previous.kept
}
assert.equal(previous,3587)
const ref=get('references').score
assert.equal(ref.kept,23296)
assert.deepEqual([ref.newOptions,ref.proofs,ref.confirm,ref.partialWithProof,ref.automaticHandlingAdded],[18,9,9,9,0])
const windows=get('windows')
assert.equal(windows.length,8)
assert(windows.every(w=>w.status==='completed'&&w.acknowledgement&&w.prior==='completed'&&w.previous!==w.turn))
const primary=noFaults('web-final')
for(const id of ['kit','show','web']){
  const view=noFaults(id+'-final')
  assert(view.complete&&!view.offsite&&view.launch.length===15&&view.returned.length===15)
  assert.deepEqual(view.launch.map(q=>q.id),view.returned.map(q=>q.id))
  assert(view.launch.every(q=>q.show.distinct&&!q.show.overflow))
  assert.deepEqual(view.launch.map(q=>[q.id,q.point,q.cut,q.replay]),primary.launch.map(q=>[q.id,q.point,q.cut,q.replay]))
  for(const rec of view.returned){
    assert(rec.opened)
    if(rec.id==='clip-101'){
      assert(rec.attached&&rec.fresh&&rec.base&&rec.advanced.distinct)
      assert.equal(new Set([rec.attached,rec.fresh,rec.base]).size,3)
    }else{
      assert(rec.first&&rec.next&&rec.first!==rec.next)
      assert(rec.prior&&rec.difficulty!==rec.prior)
    }
  }
  assert.deepEqual(view.returned,primary.returned)
}
for(const name of ['kit','web']){
  const hand=noFaults('surface-'+name)
  assert.equal(hand.same.length,2);assert.equal(hand.same[0].score,hand.same[1].score)
  assert.notEqual(hand.same[0].file,hand.same[1].file)
  assert.equal(hand.handling.length,4);assert(hand.handling.every(v=>v.old===v.undo&&v.old!==v.chosen))
  const sends=noFaults('invitations-'+name)
  assert(!sends.blocked&&sends.downloads.length===51&&sends.friendOffline)
  const shots=sends.plays
  assert.equal(shots.filter(q=>q.outcome==='won'&&q.last.result==='won').length,19)
  assert.equal(shots.filter(q=>q.outcome==='miss'&&q.last.result==='miss').length,15)
  assert.deepEqual(sends.downloads,get('invitations-kit').downloads)
  assert.equal(hand.links.length,8)
  const x=noFaults('cuts-'+name),j=noFaults('friction-'+name)
  assert.equal(x.offlineRequests+j.offlineRequests,0)
  assert.equal(x.files.length,15);assert.equal(x.checks.length,3)
  assert.equal(j.files.length,18);assert.equal(j.checks.length,5)
  assert.equal(j.checks[0].initial.task,'ready')
  assert.equal(j.checks[0].second.task,'won')
  assert.deepEqual(j.checks.slice(1).map(q=>q.from),j.checks.slice(1).map(q=>q.officialTicks))
  for(const test of x.checks){
    assert.match(test.matched,/相同/)
    assert.notEqual(test.version,test.second)
    assert.match(test.replay.score,/\/ 3$/)
  }
}
const kit=noFaults('kit-proof')
assert.equal(kit.clips.length,112)
assert.equal(kit.recipes.length,25)
assert.equal(kit.experiments.length,18)
assert.equal(kit.decisions.length,29)
assert.equal(noFaults('single-proof').recipes.length,25)
const hands=noFaults('first-hands')
assert.equal(hands.rows.length,100)
assert(hands.rows.every(r=>r.offers.length&&r.offers.every(g=>g.actual==='won'&&g.retry&&g.idle!=='won')))
assert.deepEqual(['direct','tentative','answer'].map(k=>hands.tally[k].completed),[82,53,20])
const door=noFaults('door'),demo=noFaults('demo'),club=get('club'),trailer=noFaults('trailer'),screen=noFaults('screen100')
assert.equal(guide.entries.length,19)
assert.equal(door.openings.length,32)
assert.equal(door.checks.length,3)
assert(door.checks.every(row=>row.linkedDemo===club.sha))
for(const game of door.openings)assert.equal(game.sha,guide.files.find(f=>f.name===game.name)?.sha256)
assert.equal(guide.files.find(f=>f.name===club.file).sha256,club.sha)
assert.equal(demo.checks.length,3)
assert.equal(demo.files.length,3)
assert.equal(trailer.checks.length,3)
let frames=0
for(const shot of trailer.checks){
  const record=club.records.find(x=>x.id===shot.id)
  const trial=demo.checks.find(x=>x.id===shot.id)
  assert.equal(record.original,shot.source)
  assert.equal(record.original,trial.original)
  assert.equal(record.reply,trial.reply)
  assert.equal(record.video,shot.video)
  assert.equal(record.frames,+shot.media.nb_read_frames)
  frames+=record.frames
}
assert.equal(frames,741)
const h=noFaults('holds')
assert.deepEqual(h.checks.map(t=>t.naive),['lost','won'])
assert(h.checks.every(t=>t.keyboard[0]==='won'&&t.contactResult[0]==='won'))
assert.deepEqual(get('screen-first').checks.filter(t=>!t.checked).map(t=>t.n),[53,75,98])
const codec=get('codec-final'),identical=get('codec').checks.map(t=>t.fingerprint)
assert.equal(codec.score.malformed,1800)
assert.deepEqual(codec.checks.map(t=>t.fingerprint),identical)
assert.equal(screen.checks.length,100)
for(const [i,t] of screen.checks.entries()){
  assert(t.checked&&t.trial.state==='won'&&t.receipt.animated&&t.comparison.startsWith('同一刻'))
  assert.equal(t.n,i+1);assert.equal(t.receipt.n,codec.checks[i].duration)
  assert.match(t.same,/结果相同/)
}
const survey=get('discover')
assert.equal(survey.faults.length,0);assert.equal(survey.summary.partPlay.verified,1026);assert.equal(survey.summary.mainPlay.verified,26)
const stat=get('automated')
assert(stat.suites.every(t=>t.tests===t.passed&&!t.failed&&!t.skipped))
const summary={internal:true,realUsers:0,published:false,physicalDevices:0,files:files.length,bytes:files.reduce((n,r)=>n+r.bytes,0),shaList:hash(sums),
  reviewCases:played,asPicked:byId('as-chosen'),oldExportsVerified:previous,distinctConfigurations:frozen.unique,
  prompts:hands.tally,starters:primary.launch.length,clips:kit.clips.length,questions:guide.entries.length,
  recordedEnds:screen.checks.length,recordedEngines:codec.score.engines,animatedFrames:frames,
  optionalFilters:survey.summary,knownLimit:'The 12 author answers are simulated. Browser success is not author acceptance. File-only handoff, no user study or distribution. Pixel readback varies with browser acceleration.'}
if(!staging){
  checked(join(root,'SHA256SUMS.txt'),sums)
  checked(join(proof,'release.json'),JSON.stringify(summary,null,2)+'\n')
}
console.log('verified',summary.files,'files',played,'successful browser rows',summary.oldExportsVerified,'old recipes',summary.recordedEnds,'replayed cuts')
