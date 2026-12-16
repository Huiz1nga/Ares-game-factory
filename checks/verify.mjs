import {createHash} from 'node:crypto'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {cases} from '../research/fixtures.mjs'
import {compile} from '../fusion/index.mjs'
import {games} from '../library/catalog.mjs'
import {findGames,makePlan} from '../studio/model.mjs'
import {pairs} from '../lab/pairs.mjs'
import {readPairs,prepare,ablate,diff} from '../audit/core.mjs'
import assert from 'node:assert/strict'
const get=file=>read(new URL('../'+file,import.meta.url),'utf8').replaceAll('\r\n','\n')
const hash=t=>createHash('sha256').update(t).digest('hex')
const unseen=read(new URL('private/synthetic-holdout.json',import.meta.url),'utf8')
assert.equal(hash(unseen),get('research/HOLDOUT.sha256').split(' ')[0])
const records=JSON.parse(get('checks/private/coding.json'))
const summary={sample:'synthetic',people:0,holdoutSHA:hash(unseen),revision:hash(['fusion/core.mjs','fusion/rules.mjs','fusion/index.mjs','fusion/parse.mjs','library/catalog.mjs','studio/model.mjs'].map(get).join('\n')),catalog:{total:games.length,deep:games.filter(g=>g.moments.length).length,moments:games.flatMap(g=>g.moments).length},sets:[]}
const detail=[]
for(const rows of [cases,JSON.parse(unseen)]){
 const stats={n:rows.length,named:0,names:0,matched:0,allNames:0,zero:0,direct:0,partial:0,conflict:0,outside:0,unclear:0,play:0,alignedSlice:0,risk:0,blocked:0,withGaps:0}
 for(const {id,text} of rows) {
  const code=records.find(x=>x.id===id)
  const p=makePlan({text,picks:[]},games,compile)
  const seen=code.names.map(query=>findGames(games,{query}).slice(0,3).map(g=>g.id))
  if(code.names.length){stats.named++;if(seen.every(x=>x.length))stats.allNames++}else stats.zero++
  stats.names+=seen.length;stats.matched+=seen.filter(x=>x.length).length
  stats[code.fit]++
  const match=p.playable&&code.engine===p.engine&&['partial','direct'].includes(code.fit)
  if(p.playable){stats.play++;if(match)stats.alignedSlice++;else stats.risk++;if(p.gaps.length)stats.withGaps++}else stats.blocked++
  detail.push({id,fit:code.fit,engine:code.engine,play:p.playable?p.engine:null,seen,gaps:p.gaps.length,questions:p.questions.length,review:!!p.playable&&!match})
 }
 summary.sets.push(stats)
}
const session=prepare(readPairs(pairs,true),true,compile,()=>.3)
summary.pairs=session.trials.map(r=>({id:r.id,submitted:diff(r.versions.oral,r.versions.reference)?.map(c=>c.key)??null,compiled:diff(r.auto.oral,r.auto.reference)?.map(c=>c.key)??null,removed:ablate(r,compile).map(x=>({id:x.gameId,keys:x.changes?.map(c=>c.key)??null}))})).sort((a,b)=>a.id.localeCompare(b.id))
const take=(id,tag,priority='must')=>({gameId:id,momentId:games.find(g=>g.id===id).moments.find(m=>m.tag===tag).id,priority})
const control=(text,picks=[])=>makePlan({text,picks},games,compile)
const negatives=[control('做一个给朋友玩的游戏'),control('走格子收集三颗晶石'),control('',[take('E2','garden'),take('C1','grid')]),control('在果园配货，不要倒计时，也别自动交货'),control('做一个走格子收集的游戏',[take('F1','brisk'),take('SKY','calm')]),control('收菜，别自动交货')]
summary.controls=negatives.map(p=>[p.engine,p.playable,p.questions.length,p.conflicts.length])
assert.deepEqual(negatives.map(p=>p.playable),[false,true,false,false,false,true])
assert.equal(records.length,60)
assert.equal(summary.pairs.length,12)
write(new URL('private/observations.json',import.meta.url),JSON.stringify(detail,null,2))
write(new URL('../lab/metrics.mjs',import.meta.url),'export const metrics = '+JSON.stringify(summary,null,2)+'\n')
console.log(JSON.stringify({...summary,pairs:summary.pairs.map(r=>[r.id,r.submitted,r.compiled])}))
console.log('需要复审的候选',detail.filter(d=>d.review).map(d=>d.id))
console.log('没有搜到候选',detail.filter(d=>d.seen.some(x=>!x.length)).map(d=>d.id))
