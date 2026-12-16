// Offline public-catalogue comparison. No private inputs, retained prompts,
// historical evaluation sets, network, drawing, or runtime write paths.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {records} from '../live-catalog.mjs'
import {profiles,offer,plan,compact,readRecipe} from '../../studio/forge/all.mjs'
import {actionList} from '../../studio/forge/action-menu.mjs'
import {scopeFor} from '../role-match/index.mjs'
import {decisionScope} from '../../studio/forge/intent.mjs'
import {publicPath} from './public.mjs'
import {allPairs} from './words.mjs'

const home=file=>new URL('./'+file,import.meta.url)
const hash=data=>createHash('sha256').update(data).digest('hex')
const seal=x=>hash(JSON.stringify(x))
const sorted=entries=>entries.sort(([a,x],[b,y])=>y-x||(a<b?-1:a>b?1:0))
function count(items,fn=x=>x){
 const sums=new Map()
 for(const x of items){
   const key=fn(x)??'missing'
   sums.set(key,1+(sums.get(key)||0))
 }
 return Object.fromEntries(sorted([...sums]))
}
const round=n=>Math.round(n*1e6)/1e6
const family=k=>k?.split('.')[0]??null
function concentration(keys,by=family,full=false){
 const counts=count(keys,by)
 const n=keys.length
 const sortedValues=Object.values(counts)
 const sum=k=>sortedValues.slice(0,k).reduce((a,b)=>a+b,0)
 const hhi=sortedValues.reduce((s,v)=>s+(v/(n||1))**2,0)
 return {n,kinds:sortedValues.length,top:Object.entries(counts).slice(0,3),
   top1:round(sum(1)/(n||1)),top3:round(sum(3)/(n||1)),hhi:round(hhi),
   ...(full?{counts}:{})}
}
function distribution(rows,f,full=false){
 const keys=rows.map(f).filter(Boolean)
 const story=keys.filter(k=>family(k)==='story')
 return {rows:rows.length,missing:rows.length-keys.length,story:story.length,
   storyAll:round(story.length/(rows.length||1)),storyPresent:round(story.length/(keys.length||1)),
   storyByKey:count(story),engine:concentration(keys,family,full),branch:concentration(keys,k=>k,full)}
}
const transition=(x,a=x.before,b=x.after)=>a+' → '+b
const tier=c=>c?[c.proof,c.ui,c.strict].join('/'):'missing'
function stat(rows,full=false){
 const changed=rows.filter(x=>x.before!==x.after)
 const story=rows.filter(x=>family(x.before)==='story')
 const asks=rows.filter(x=>x.question)
 return {
   original:distribution(rows,x=>x.before,full),
   candidate:distribution(rows,x=>x.after,full),
   changed:changed.length,
   moves:count(changed,transition),
   causes:count(changed,x=>x.suggestion.source.term),
   proof:count(changed,x=>tier(x.cells[0])),
   oldSource:count(changed,x=>x.headOrigin),
   newSource:count(changed,x=>x.nextOrigin),
   storyOut:changed.filter(x=>family(x.before)==='story'&&family(x.after)!=='story').length,
   storyIn:changed.filter(x=>family(x.after)==='story'&&family(x.before)!=='story').length,
   decisions:count(rows,x=>x.reason),storyDecisions:count(story,x=>x.reason),
   wordNotes:rows.filter(x=>x.clarify).length,
   storyNotes:story.filter(x=>x.clarify).length,
   wordNoteByEngine:count(rows.filter(x=>x.clarify),x=>family(x.before)),
   storyNoteByWord:count(story.filter(x=>x.clarify),x=>x.clarify.source.term),
   contrastsOnly:asks.length,storyContrasts:asks.filter(x=>family(x.before)==='story').length,
   contrastSources:count(asks,x=>x.question.source.term)
 }
}
const rById=new Map(records.map(r=>[r.id,r]))
assert.equal(profiles.length,3341)
assert.equal(records.length,profiles.length)
assert.equal(new Set(profiles.map(r=>r.id)).size,profiles.length)
assert.equal(rById.size,profiles.length)
const grade=(p,c)=>[c?.proof?.decision??null,c?decisionScope(p,c).kind:null,c?scopeFor(p,c).kind:null]
const joinHit=(record,h)=>{
 if(!h)return
 const src=h.field==='play'?record.play[h.index]:record[h.field]
 assert.equal(src.slice(h.at,h.at+h.term.length),h.term)
 if(h.verb){assert.ok(h.term.includes(h.verb)&&h.term.includes(h.object))}
}
const loc=h=>!h?'-':h.field[0]+h.index+'@'+h.at+'='+h.term+
  (h.verb?'('+h.verb+'/'+h.object+')'+(h.bound?'*':''):'')
const tag=c=>[c.key,tier(c),c.confidence,loc(c.words.topic),loc(c.words.focus),loc(c.words.link),
   loc(c.words.trap),loc(c.prompt)].join(':')
const choices=[], sourceRows=[], rows=[], menuRows=[]
const lines=['row\tfingerprint\tbefore\tafter\twhy\tprompt\twordNote\tveto\tmatchesIncludingUnavailable\tkey:proof/ui/strict:confidence:topic:focus:pair:trap:prompt']
const evidence=[], examples=[]
const agree=(a,b)=>a.key!==b.key&&a.engine!==b.engine&&tier(a)===tier(b)
let roundTrips=0
function replay(row,key){
 const b=profiles.find(p=>p!==row&&offer(p,1)?.proof.decision==='pass')
 const c=profiles.find(p=>p!==row&&p!==b&&offer(p,2)?.proof.decision==='pass')
 const ids=[row.id,b.id,c.id]
 const original=plan(ids)
 const alternative=plan(ids,{picks:[key,null,null]})
 assert.equal(original.status,'ready')
 assert.equal(alternative.status,'ready')
 assert.deepEqual(alternative.ids,original.ids)
 assert.equal(alternative.selections[0],offer(row,0,key))
 assert.deepEqual(grade(row,alternative.selections[0]),grade(row,original.selections[0]))
 for(const i of [1,2])assert.equal(alternative.selections[i],original.selections[i])
 assert.deepEqual(original.tentative,alternative.tentative)
 assert.equal(alternative.config.engine+'.'+alternative.config.pattern,key)
 for(const a of [original,alternative]){
   const restored=readRecipe(compact(a))
   assert.deepEqual(restored.ids,a.ids)
   assert.deepEqual(restored.config,a.config)
   assert.deepEqual(restored.tentative,a.tentative)
   assert.deepEqual(restored.selections.map(v=>v.key),a.selections.map(v=>v.key))
   roundTrips++
 }
 assert.equal(plan(ids).selections[0],original.selections[0])
 assert.equal(publicPath(row,{options:alternative.options}).suggestion,null)
}
function check(row,record,first,main){
 const path=publicPath(row,{first})
 assert.notEqual(path.reason,'unbound')
 assert.equal(path.before,first?.key??null)
 const next=offer(row,0,path.after)
 assert.equal(path.after,next?.key??null)
 assert.deepEqual(grade(row,next),grade(row,first))
 assert.equal(path.cells.length,row.available[0].length)
 for(const c of path.cells){
   const v=offer(row,0,c.key)
   assert.ok(row.available[0].includes(v))
   assert.deepEqual(grade(row,v),[c.proof,c.ui,c.strict])
   for(const h of [c.words.focus,c.words.link,c.words.topic,c.words.trap,c.prompt])joinHit(record,h)
 }
 if(path.clarify){
   joinHit(record,path.clarify.source)
   assert.equal(first,next)
   assert.equal(path.clarify.kind,'analogy')
   assert.equal(path.clarify.key,first.key)
   assert.ok(first.cues.includes(path.clarify.source.term)&&path.clarify.action)
   assert.equal(path.question,null)
   assert.equal(tier(path.cells[0]),first.proof.decision+'/analogy/analogy')
   assert.ok(!path.suggestion&&!path.stop&&!row.editorial)
 }
 if(path.suggestion||path.question){
   assert.equal(row.editorial,false)
   assert.equal(path.cells[0].strict,'analogy')
   assert.equal(path.cells[0].ui,'analogy')
   assert.equal(path.choices.length,2)
   assert.equal(path.choices[0].key,first.key)
   assert.ok(path.choices.every(c=>c.action&&c.kind==='analogy'&&c.proof===first.proof.decision))
   assert.ok(!path.stop)
   const suggested=offer(row,0,path.choices[1].key)
   assert.notEqual(first.engine,suggested.engine)
   assert.deepEqual(grade(row,first),grade(row,suggested))
   if(path.suggestion){
     assert.equal(next,suggested)
     assert.ok(path.suggestion.source.bound)
     assert.equal(path.suggestion.kind,'analogy')
   }else assert.equal(first,next)
   if(main)replay(row,suggested.key)
 }else assert.equal(next,first)
 if(first?.mode==='dossier'||row.editorial||path.cells[0]?.strict!=='analogy'||
    path.cells[0]?.ui!=='analogy')assert.equal(first,next)
 return {...path,headOrigin:first?.origin,nextOrigin:next?.origin}
}
for(const [i,row] of profiles.entries()){
 const record=rById.get(row.id)
 assert.ok(record)
 const prior=seal(row),head=offer(row,0),list=row.available[0]
 const lex=allPairs(record)
 for(const h of lex.hits)joinHit(record,h)
 joinHit(record,lex.stop)
 const x=check(row,record,head,true)
 assert.deepEqual(publicPath(row),publicPath(row,{first:head}))
 const menu=actionList(row).find(t=>list.includes(t.value))?.value??null
 assert.equal(Boolean(menu),Boolean(head))
 const m=menu===head?x:check(row,record,menu,false)
 rows.push(x);menuRows.push(m)
 assert.equal(prior,seal(row))
 const srcHash=seal([record.id,record.genre,record.play,record.summary,list.map(v=>[
    v.key,v.mode,v.confidence,v.rule,v.proof,v.cues,v.store?.digest,v.store?.evidence])])
 sourceRows.push(srcHash)
 const proof=lex.hits.map(h=>h.key+'='+loc(h)).join('|')
 const n=i+1
 lines.push([n,srcHash.slice(0,16),x.before||'-',x.after||'-',x.reason,x.question?.keys[1]||'-',
   loc(x.clarify?.source),loc(lex.stop),proof||'-',x.cells.map(tag).join('|')||'-'].join('\t'))
 const a=x.cells[0]
 const near=x.cells.slice(1).filter(c=>agree(a,c))
 const direct=near.filter(c=>c.words.link)
 const missingPair=lex.hits.filter(h=>!list.some(v=>v.key===h.key||v.engine+'.shared'===h.key))
 evidence.push({n,hits:lex.hits,blocked:lex.stop,missingPair,peers:near.length,
    anyPair:direct.length,lead:a,story:a?.engine==='story'})
 if(x.suggestion||x.question){
   const witness=x.suggestion?.source||x.question.source
   choices.push({row:n,operation:x.suggestion?'suggest':'ask',source:witness,
      original:a.key,compare:x.choices[1].key,proof:tier(a),actions:x.choices.map(v=>v.action)})
 }
 if(x.reason.endsWith('-conflict')||direct.length&&!x.suggestion||
    x.cells.some(v=>v.words.trap)||x.suggestion||x.question&&a?.engine==='story'){
   examples.push({n,from:x.before,why:x.reason,focus:a?.words.focus?.term,
      possible:direct.map(c=>[c.key,c.words.link.term]),trap:x.cells.filter(v=>v.words.trap).map(v=>[v.key,v.words.trap.term]),
      comparison:x.choices?.[1]?.key})
 }
}


const compare=(x,y)=>x.before!==y.before
const menuChanged=menuRows.flatMap((x,i)=>compare(x,rows[i])?[{old:rows[i],now:x}]:[])
const qualified=evidence.filter(x=>x.peers)
const total=xs=>xs.reduce((a,b)=>a+b,0)
const profileBucket=(key,store=rows)=>count(store,x=>x.cells.find(c=>c.key===x[key])?.strict)
const tierBucket=(key,store=rows)=>count(store,x=>tier(x.cells.find(c=>c.key===x[key])))
const stories=rows.filter(x=>family(x.before)==='story')
const baseline=rows.filter(x=>x.suggestion||x.reason.endsWith('-conflict'))
const compactReport={
 inputHash:seal(sourceRows),
 policyHash:hash(readFileSync(home('policy.md'),'utf8').replaceAll('\r\n','\n')),
 input:{rows:records.length,playTags:total(records.map(r=>r.play.length)),uniqueTags:new Set(records.flatMap(r=>r.play)).size,
    summaries:records.filter(r=>r.summary).length,candidates:total(rows.map(r=>r.cells.length))},
 words:{rowsWithMatches:evidence.filter(x=>x.hits.length).length,
   storyHeadTopic:count(stories,x=>x.cells[0].words.topic?.term),
   storyHeadLiteralPair:count(stories,x=>x.cells[0].words.link?.term),
   rowsWithUnlistedMatches:evidence.filter(x=>x.missingPair.length).length,
   noOffersButWords:evidence.filter(x=>!x.lead&&x.hits.length).length,
   caution:evidence.filter(x=>x.blocked).length,
   unlistedByFamily:count(evidence.flatMap(x=>x.missingPair),v=>family(v.key)),
   matchingPairs:count(evidence.flatMap(x=>x.hits),h=>h.key),
   peers:qualified.length,storyPeers:qualified.filter(x=>x.story).length,
   storyPeersIncludingSameEngine:stories.filter(x=>x.cells.slice(1).some(c=>tier(c)===tier(x.cells[0]))).length,
   rowsWithPeerPair:qualified.filter(x=>x.anyPair).length,
   holds:count(qualified.filter(x=>x.anyPair).map(x=>rows[x.n-1]),x=>x.reason)},
 grade:{strictBefore:profileBucket('before'),strictAfter:profileBucket('after'),
   tiersBefore:tierBucket('before'),tiersAfter:tierBucket('after'),
   storyBefore:tierBucket('before',stories),storyAfter:tierBucket('after',rows.filter(x=>family(x.after)==='story'))},
 defaultComparison:stat(rows,true),
 sameTierDifferentEngine:stat(qualified.map(x=>rows[x.n-1])),
 passOnly:stat(rows.filter(x=>x.cells[0]?.proof==='pass')),
 actionMenuExisting:stat(menuRows),
 baseToMenu:{different:menuChanged.length,
   moves:count(menuChanged,x=>tier(x.old.cells[0])+' → '+tier(x.now.cells[0])),
   storyIn:menuChanged.filter(x=>family(x.old.before)!=='story'&&family(x.now.before)==='story').length,
   storyOut:menuChanged.filter(x=>family(x.old.before)==='story'&&family(x.now.before)!=='story').length},
 pairOnlyBeforeFocus:{changes:baseline.length,
   reason:count(baseline,x=>x.reason),
   target:count(baseline,x=>x.cells.slice(1).find(v=>v.engine!==x.cells[0].engine&&v.proof===x.cells[0].proof&&v.words.link?.bound&&!v.words.trap)?.key)},
 validation:{roundTrips,trialPairs:choices.length,sameGradeVerified:rows.length,
    twoReaderProtected:rows.filter(x=>[x.cells[0]?.ui,x.cells[0]?.strict].some(t=>t==='core'||t==='part')).length,
    decisionAndWordScan:'public only; synthetic integration, no human votes'}
}
assert.deepEqual(compactReport.grade.tiersBefore,compactReport.grade.tiersAfter)
const bytes=lines.join('\n')+'\n'
compactReport.matrixHash=hash(bytes)
const json=x=>JSON.stringify(x,null,2)+'\n'
const files={'report.json':json(compactReport),'words.tsv':bytes,'contrasts.json':json(choices),'holds.json':json(examples)}
const save=process.argv.includes('--emit')
if(save){
 for(const f of Object.keys(files))assert.ok(!existsSync(home(f)),f+' already recorded')
 for(const [f,data] of Object.entries(files))writeFileSync(home(f),data,{flag:'wx'})
}
const diff=Object.keys(files).filter(f=>!existsSync(home(f))||readFileSync(home(f),'utf8').replaceAll('\r\n','\n')!==files[f])
const {defaultComparison:x,words,grade:grades,input,validation}=compactReport
console.log(JSON.stringify({input,words:{peers:words.peers,story:words.storyPeers,allPairs:words.rowsWithMatches},
 strict:grades.strictBefore,before:x.original.engine.top,after:x.candidate.engine.top,moves:x.moves,
 onlyAsk:x.contrastsOnly,wordNotes:x.wordNotes,storyNotes:x.storyNotes,validation,drift:diff}))
if(diff.length&&!process.argv.includes('--observe')){
 console.error('Public data or artifact drift. Snapshots are never overwritten. Use --observe to compare the current catalogue.')
 process.exitCode=1
}
const show=process.argv.indexOf('--row')
if(show>=0){
 const index=Number(process.argv[show+1])-1
 assert.ok(Number.isInteger(index)&&profiles[index])
 const {genre,tags}=profiles[index]
 console.log(json({genre,tags,offers:rows[index],words:evidence[index].hits}))
}
