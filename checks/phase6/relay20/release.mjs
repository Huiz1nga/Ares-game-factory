// Read-only by default. Only --seal can add the two missing release receipts.
// No .local, network, running browser or mutable catalogue required to verify a shipment.
import {readFileSync as bytes,writeFileSync,readdirSync,existsSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve,join,relative,sep} from 'node:path'
import assert from 'node:assert/strict'
const root=resolve('output/交付/第20轮'),proof=resolve('docs/pm/evidence/round20')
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
const guide=get('guide'),extra=get('plus'),archive=get('plus-archive')
guide.files.forEach(v=>check(v))
extra.rows.forEach(v=>check(v,'挑玩法与接力/'+v.name))
check(archive,archive.archive)
assert(get('archive').extractMatch&&archive.extractMatch)
assert.equal(files.length,37)
assert.deepEqual(readdirSync(root,{recursive:true,withFileTypes:true}).filter(r=>r.isFile()&&r.name!=='SHA256SUMS.txt').map(r=>relative(root,join(r.parentPath,r.name)).split(sep).join('/')).sort(),[...seen].sort())
const checked=(path,txt)=>{
  if(seal&&!existsSync(path))writeFileSync(path,txt,{flag:'wx'})
  assert.equal(bytes(path,'utf8').replaceAll('\r\n','\n'),txt,path)
}
const sums=files.map(v=>v.sha256+'  '+v.name+'\n').join('')
const board=get('board'),byId=name=>board.stats.find(v=>v.code===name).summary
let played=0
for(const {code,recordDigest,summary} of board.stats){
  const r=get(code),rows=bytes(join(proof,code+'.jsonl'),'utf8').trim().split(/\r?\n/).map(v=>JSON.parse(v))
  assert.equal(digest(rows),r.recordDigest,code)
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
assert.equal(frozen.unique,1816)
let previous=0
for(const [k,v] of Object.entries(frozen.matrices)){
  assert(!v.problems.length)
  assert.equal(v.stats.won,v.stats.ready)
  assert.equal(v.previous.total,v.previous.kept)
  assert.equal(v.stats.shift,0)
  previous+=v.previous.kept
}
assert.equal(previous,1844)
const turns=get('turns').summary
assert.equal(turns.total,648);assert.equal(turns.score,turns.total);assert.equal(turns.inputWin,turns.total)
assert.equal(get('references').score.thirdAuto,0)
const primary=noFaults('web-final')
for(const id of ['kit','show','web']){
  const before=noFaults(id),view=noFaults(id+'-final')
  assert.equal(before.returned.length,7)
  const unchanged=before.returned.find(q=>q.id==='clip-102')
  assert.equal(unchanged.first,unchanged.next)
  assert(view.complete&&!view.offsite&&view.launch.length===12&&view.returned.length===12)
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
  assert(!sends.blocked&&sends.downloads.length===42&&sends.friendOffline)
  const shots=sends.plays
  assert.equal(shots.filter(q=>q.outcome==='won'&&q.last.result==='won').length,16)
  assert.equal(shots.filter(q=>q.outcome==='miss'&&q.last.result==='miss').length,12)
  assert.deepEqual(sends.downloads,get('invitations-kit').downloads)
  noFaults('finder-'+name)
}
const kit=noFaults('kit-proof')
assert.equal(kit.clips.length,109)
assert.equal(kit.recipes.length,25)
for(const u of get('rescue').tags){
  assert.equal(u.steps.length,135)
  assert.equal(new Set(u.steps.map(([w,id])=>w+'-'+id)).size,135)
  assert.equal(new Set(u.steps.map(v=>v[1])).size,45)
  assert.equal(u.sums.length,3)
  for(const x of u.steps)assert.deepEqual(x[2],[960,540,0,0,0])
}
const fresh=noFaults('first-hands'),again=noFaults('first-hands-replay')
assert.deepEqual(again.rows.filter((q,i)=>digest(q)!==digest(fresh.rows[i])).map(q=>q.n),[57])
assert.equal(again.rows[56].cohort,'answer')
assert.equal(again.rows[56].offers[0].file,extra.rows.find(v=>v.name===extra.links.pulse).sha256)
assert.equal(fresh.tally.answer.withOffers,11);assert.equal(again.tally.answer.withOffers,12)
assert(again.rows.every(r=>r.offers.length&&r.offers.every(g=>g.actual==='won'&&g.retry&&g.idle!=='won')))
assert.equal(again.rows.flatMap(r=>r.offers).length,155)
const add=noFaults('plus-door'),pair=get('pairs'),one=noFaults('partners'),picker=noFaults('picker'),survey=get('discover'),actual=noFaults('transfers')
assert(guide.entries.length===16&&noFaults('door').entries.length===12)
assert.equal(noFaults('baton-kit').receipts.length,48)
assert(noFaults('decisions-kit').pass)
assert(!pair.failed.length&&pair.rows.length===243&&pair.rows.every(x=>x.fresh&&x.resume))
assert.deepEqual(pair.taps,{'0':54,'4':54,'9':54})
assert(one.reopened&&one.requests===0&&one.cases.length===3)
assert(!picker.external&&picker.attempts.length===6&&picker.attempts.every(t=>t.back&&t.unfiltered&&t.played))
assert.equal(picker.editor,one.editor)
assert.equal(picker.editor,add.hashes[extra.room])
assert.equal(actual.rows.length,5);assert.equal(actual.blocked,0)
for(const q of actual.rows){
  assert.equal(q.complete.outcome,'won');assert.notEqual(q.idle.outcome,'won')
  assert.equal(q.hash,add.hashes[extra.links[q.name]])
}
assert.equal(survey.faults.length,0)
assert.equal(survey.summary.partPlay.verified,1019);assert.equal(survey.summary.mainPlay.verified,26)
assert.equal(survey.summary.partPlay.variedTop12,12)
assert.equal(add.restored.length,3);assert.equal(add.screens.length,7)
assert.equal(get('windows').rows.filter(x=>x.state==='completed'&&x.priorState==='completed').length,8)
const summary={internal:true,realUsers:0,published:false,files:files.length,bytes:files.reduce((n,r)=>n+r.bytes,0),shaList:hash(sums),
  reviewCases:played,asPicked:byId('as-chosen'),oldExportsVerified:previous,distinctConfigurations:frozen.unique,
  prompts:again.tally,starters:primary.launch.length,clips:kit.clips.length,questions:guide.entries.length,relaySettings:pair.rows.length,
  optionalFilters:survey.summary,knownLimit:'These trials do not imply approval by authors or a physical-device test. The additive workshop does not change the fixed draw or the separately sealed earlier screening.'}
checked(join(root,'SHA256SUMS.txt'),sums)
checked(join(proof,'release.json'),JSON.stringify(summary,null,2)+'\n')
console.log('verified',summary.files,'files',played,'successful browser rows',summary.oldExportsVerified,'old recipes','no loss')
