// Standalone audit of the archived run and the precise files in the delivery directory.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs'
import {resolve,join,sep} from 'node:path'
import {createHash} from 'node:crypto'
import {digest} from '../../phase5/common.mjs'
const dest=resolve('output/交付/第22轮'),ev=resolve('docs/pm/evidence/round22')
const read=f=>JSON.parse(readFileSync(f,'utf8')),e=k=>read(join(ev,k+'.json'))
const sha=buf=>createHash('sha256').update(buf).digest('hex')
const delivery=e('delivery'),receipt=e('receipts')
function check(folder,items){
 const seen=new Set()
 for(const r of items){
   const file=resolve(folder,r.name)
   assert(file.startsWith(folder+sep)&&!seen.has(file))
   const b=readFileSync(file)
   assert.equal(b.length,r.bytes,r.name)
   assert.equal(sha(b),r.sha256||r.sha,r.name)
   seen.add(file)
 }
}
check(dest,delivery.files);check(ev,receipt)
assert.deepEqual(readdirSync(dest,{recursive:true,withFileTypes:true}).filter(x=>x.isFile()).map(x=>join(x.parentPath,x.name)).sort(),delivery.files.map(x=>resolve(dest,x.name)).sort())
const manifest=new Map(delivery.files.map(x=>[x.name,x]))
const hash=f=>manifest.get(f).sha256
const board=e('board'),draw=e('draw'),ui=e('board-ui'),open=e('openings'),group=e('windows')
assert.equal(group.length,8);assert.equal(new Set(group.map(x=>x.window)).size,8)
for(const w of group)assert(w.status==='completed'&&w.previous!==w.turn&&existsSync(w.result))
assert.equal(draw.fixed,board.drawHash);assert.equal(draw.triples.length,1019)
assert.equal(new Set(draw.triples.flat()).size,3057)
assert.equal(board.sha256,hash('造场-百题实机复审台.html'))
assert.equal(ui.sha256,board.sha256);assert.equal(open.sha256,board.sha256)
assert.equal(ui.distinct,open.expected);assert.equal(open.expected,open.checks)
assert.equal(open.errors.length+open.external.length,0)
const counts=[]
for(const [i,b]of board.stats.entries()){
 const k=b.code,r=e(k),s=r.summary,t=b.summary
 const rows=readFileSync(join(ev,k+'.jsonl'),'utf8').trim().split(/\r?\n/).map(l=>JSON.parse(l))
 assert.equal(digest(rows),b.recordDigest);assert.equal(r.recordDigest,b.recordDigest)
 assert(!r.humanEvidence);assert.equal(rows.length,i===3?25:100)
 if(i<3)assert.equal(r.drawHash,draw.fixed)
 for(const q of ['ready','won','offlineWithResetAndNegativeInputs','singleEditInOffline','bothChangedPlusPlay'])assert.equal(s[q],t.played,k+' '+q)
 assert.equal(s.bothChangedPrimaryPlusPlay,t.primary)
 assert.equal(t.played+t.blocked,t.total)
 assert.equal(t.primary+t.unsure,t.played)
 assert.equal(s.errors+s.requests,0)
 counts.push([k,t.played,t.primary,t.partial,t.core,t.changed])
}
assert.deepEqual(counts,[['as-chosen',88,56,23,0,0],['lock-a',93,68,26,0,0],['all-roles',100,90,50,5,49],['official',25,25,18,1,0]])
const m=e('matrices'),strict=e('strict').result['as-chosen'],peak=strict.concentration
assert(m.integrity&&!m.humanEvidence&&m.unique===4315)
const all=Object.values(m.matrices),total=all.reduce((s,g)=>s+g.rows.length,0)
assert.equal(total,5195)
for(const g of all){
 assert.equal(g.problems.length,0)
 assert.equal(g.previous.kept,g.previous.total)
 for(const k of ['ready','supported','part','core','won'])assert.equal(g.stats[k],g.rows.filter(x=>x[k]).length)
}
const legacy=all.reduce((s,g)=>s+g.previous.kept,0)
assert.equal(legacy,4456)
const nochange=read('docs/pm/evidence/round21/matrices.json').matrices.fixed
assert.deepEqual(nochange,m.matrices.fixed)
const cal=e('codec-final'),screen=e('screen100')
assert.equal(cal.checks.length,100);assert.equal(screen.checks.length,100)
for(const [i,x]of cal.checks.entries()){
 const y=screen.checks[i]
 assert.equal(y.n,x.n);assert.equal(y.cohort,x.cohort)
 assert(x.originalUntouched&&x.unshared&&x.importEquivalent&&y.checked&&y.trial.state==='won'&&y.result.state==='won')
}
assert.equal(screen.checks.filter(x=>x.cohort==='answer').length,12)
const hands=e('first-hands')
assert.equal(hands.errors.length+hands.external,0);assert.equal(hands.rows.length,100)
for(const c of Object.values(hands.tally))assert(c.completed===c.goals&&c.noInputWon===0)
const unit=e('references'),disc=e('discover'),guide=e('guides')
assert.equal(unit.score.proofs,5);assert.equal(unit.score.confirm,5)
assert(guide.checks.length===24&&guide.files.length===40&&guide.checks.every(x=>x.downloadVerified))
assert.equal(guide.checks.filter(t=>t.optional&&t.crossRemainsCustom&&t.undo&&t.redo).length,4)
assert.equal(disc.faults.length,0)
for(const {name} of receipt.filter(x=>x.name.endsWith('.json'))){
 const r=read(join(ev,name))
 if(!r.synthetic&&!r.internal&&r.errors===undefined)continue
 if(r.errors!==undefined)assert.equal(Array.isArray(r.errors)?r.errors.length:r.errors,0,name)
 if(r.external!==undefined)assert.equal(Array.isArray(r.external)?r.external.length:r.external,0,name)
 if(r.outbound)assert.equal(r.outbound.length,0,name)
 assert.equal(r.offlineRequests||0,0,name)
}
const kit=e('kit-proof'),editor=e('single-proof'),archive=e('archive'),show=e('show'),club=e('club')
assert.equal(hash(archive.archive),archive.sha256);assert(archive.extractMatch&&archive.files===574)
assert.equal(kit.clips.length,115);assert.equal(kit.recipes.length,25);assert.equal(editor.recipes.length,25)
assert.equal(kit.requests.length+editor.requests.length,0)
assert.equal(hash(show.name),show.sha256);assert.equal(hash(club.file),club.sha)
assert.equal(delivery.entries.length,22)
const home=e('delivery-check')
assert.equal(home.openings.length,32);assert.equal(home.snow.length,4)
assert(home.checks.every(x=>x.links===50&&x.overflow.bad.length===0))
for(const x of home.openings)assert.equal(hash(x.name),x.sha)
const episodes=e('goals').episodes,ids=episodes.map(x=>x.id).sort()
assert.equal(episodes.flatMap(x=>x.goals).length,22)
assert.equal(ids.length,18)
let paths=0
for(const k of ['web','kit','show']){
 const tour=e(k+'-final')
 assert(tour.complete&&tour.offsite===0)
 assert.deepEqual(tour.launch.map(x=>x.id).sort(),ids)
 assert.deepEqual(tour.returned.map(x=>x.id).sort(),ids)
 for(const x of tour.returned){
   assert.equal(x.opened,true)
   if(x.id==='clip-101'){
     assert([x.attached,x.fresh,x.base].every(hash=>/^[a-f0-9]{64}$/.test(hash)))
     assert.equal(new Set([x.attached,x.fresh,x.base]).size,3)
     assert(x.advanced.distinct&&x.replay)
   }else assert(x.first&&x.next&&x.first!==x.next&&x.prior!==x.difficulty)
 }
 paths+=tour.returned.length
}
for(const k of ['kit','web']){
 const inv=e('invitations-'+k),surface=e('surface-'+k),pass=e('discovery-'+k),cuts=e('cuts-'+k)
 assert.equal(inv.blocked,0);assert.equal(surface.blocked.length,0)
 assert.equal(surface.links.length,14);assert.equal(surface.handling.length,4)
 assert.equal(surface.same.length,2);assert.notEqual(surface.same[0].file,surface.same[1].file)
 for(const row of delivery.entries){
   const key=row.id+'-'+row.goal
   assert.equal(inv.downloads.find(q=>q.name===key).sha,hash(row.name),key)
   assert(inv.plays.some(x=>x.name===key&&x.outcome==='won'))
 }
 assert.deepEqual(pass.checks.map(x=>x.score),[2,1,0])
 assert(pass.checks.every(x=>x.clean))
 assert.equal(pass.files.find(x=>x.file==='selected.html').sha,hash(delivery.examples.cake))
 assert.equal(pass.files.find(x=>x.file==='suggested.html').sha,hash(delivery.examples.pastry))
 assert.equal(cuts.files.length,15)
 for(const a of club.records){
   assert.equal(a.original,cuts.files.find(x=>x.file===a.id+'-shared.html').sha)
   assert.equal(a.reply,cuts.files.find(x=>x.file===a.id+'-response.html').sha)
   const demo=e('demo').checks.find(x=>x.id===a.id)
   assert.equal(demo.reply,a.reply);assert(demo.diff.includes('原片')&&demo.diff.includes('同一刻'))
 }
}
const alpine=e('mountain'),source=e('mountain-handoff'),ctrl=e('mountain-controls'),pace=e('mountain-pace'),preview=e('mountain-previews')
assert.equal(hash(alpine.file),alpine.sha)
assert.equal(source.sha,alpine.sha);assert.equal(preview.sha,alpine.sha)
assert.equal(preview.checks.length,4);assert.equal(source.files.length,46)
const ride=source.checks.filter(x=>x.cfg)
assert.equal(ride.length,4)
for(const x of ride)assert(x.restored===x.unchanged&&x.card!==x.edited&&x.opened!==x.unchanged&&x.release&&+x.pace>+x.speed)
assert.deepEqual(ctrl.edited,{...ctrl.base.selected,gateWidth:9})
assert.equal(hash(delivery.examples.hard),ctrl.files.find(x=>x.file==='nine-solo.html').sha)
assert.equal(hash(delivery.examples.hardCard),ctrl.files.find(x=>x.file==='nine-editable.html').sha)
assert.equal(hash(delivery.examples.gift),ctrl.base.card);assert.equal(hash(delivery.examples.sprint),ctrl.base.game)
assert.equal(10,pace.rows.length)
assert.deepEqual(ctrl.checks.map(t=>[t.state,t.score]),[['won',8],['lost',3],['won',5],['won',5]])
const research=read('research/opensource/turn22/verification.json')
const extra=e('supplement')
assert.equal(extra.edition,alpine.sha)
assert.equal(extra.passed,457);assert.equal(extra.versions.length,2)
assert.deepEqual(extra.cuts,{reviewed:51,exportable:50,skip:['clip-87','no move before cue']})
for(const [name,expected] of Object.entries(extra.digests))assert.equal(sha(readFileSync(join(ev,name+'.json'))),expected)
assert.deepEqual(e('chrome-handoff').files,source.files)
assert.deepEqual(e('chrome-controls').files,ctrl.files)
const report={
 round:22,unitPasses:extra.passed,internalOnly:true,humanEvidence:false,realDevices:0,publicRelease:false,groupsCompleted:group.length,
 delivery:{files:manifest.size,sha:digest(delivery),screensAndReports:receipt.length,proof:digest(receipt),links:home.checks[0].links},
 mountain:{desktopVersions:extra.versions,perBrowser:extra.perBrowser,selection:alpine.file,sha:alpine.sha,clickThroughs:ride.length,videoChecks:preview.checks.length*4,edits:source.files.length,
   standardAndSlower:ride.map(x=>[x.sport,x.pace,x.speed]),gateOnly:ctrl.checks.map(c=>[c.key,c.score,c.state])},
 gallery:{clips:kit.clips.length,editorialCues:extra.cuts.reviewed,canExport:extra.cuts.exportable,skipped:[extra.cuts.skip[0]],points:ids.length,goals:delivery.entries.length,paths,
          threeClips:club.records.length,frameTests:screen.checks.length,simulatedAnswers:12,probes:cal.checks.reduce((n,x)=>n+x.offsets,0),invalid:cal.score.malformed},
 fixedDraw:draw.fixed,policies:board.stats.map(b=>({policy:b.code,...b.summary})),peaks:{
   playable:peak.playable.rule.peak,threeProof:peak.threeProofPlayable.rule.peak,scoped:peak.scopedPlayable.rule.peak,scopedEngine:peak.scopedPlayable.engine.peak},
 bank:{total,legacy,unique:m.unique,fresh:m.matrices.rotated.stats,inventory:disc.summary,references:unit.score,rates:e('triage').rates},
 review:{independentFiles:ui.distinct,paths:ui.paths,opened:open.checks},research:{sources:research.sourceStats,counts:research.counts},
 decision:'Continue. Fixed-role support and scoped diversity are below target. No creator preference or phone performance claims.'
}
const f=join(ev,'release.json')
if(process.argv.includes('--seal')&&!existsSync(f))writeFileSync(f,JSON.stringify(report,null,2)+'\n',{flag:'wx'})
assert.deepEqual(read(f),report)
console.log('R22 validated',manifest.size,'files,',paths,'returns,',total,'bank tests,',open.checks,'distinct openings')
