import test from 'node:test'
import assert from 'node:assert/strict'
import {games,search,stats,compile} from '../library/explore.mjs'
import {games as pilot} from '../lab/reference.mjs'
import {requestFromBrief} from '../production/pipeline/brief.mjs'
const pick=(gameId,tag,priority='must')=>({gameId,momentId:games.find(g=>g.id===gameId).moments.find(m=>m.tag===tag).id,priority})
test('expanded catalogue integrity, distinct stable references, original pilot still readable',()=>{
 assert.ok(stats.count>=3200)
 assert.equal(games.length,stats.count)
 assert.equal(new Set(games.map(g=>g.id)).size,games.length)
 const steam=games.map(g=>g.steamId).filter(Boolean)
 assert.equal(new Set(steam).size,steam.length)
 for(const g of games){
  assert.ok(g.art.length&&g.play.length&&g.moments.length&&g.summary&&g.url.startsWith('https://'),g.id)
  assert.equal(new Set(g.moments.map(m=>m.id)).size,g.moments.length)
  for(const kind of ['art','play'])for(const label of g[kind])assert.ok(g.moments.some(m=>m.label===label&&m.kind===kind))
  assert.ok(g.moments.every(m=>/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/.test(m.id)))
 }
 for(const g of pilot) for(const m of g.moments)assert.deepEqual(games.find(x=>x.id===g.id).moments.find(x=>x.id===m.id),m)
})
test('distinguish main series, sub-series, numbered reboots and missing years',()=>{
 assert.deepEqual(search('COD',{line:'主系列'}).map(g=>g.sequence),Array.from({length:23},(_,i)=>i+1))
 assert.equal(search('使命召唤',{line:'外传与版本'}).length,37)
 assert.equal(search('战锤').length,100)
 assert.equal(search('',{series:'极限竞速 地平线'}).length,6)
 assert.equal(search('西之绝境')[0].id,'console-horizon-forbidden-west')
 assert.equal(search('地平线5')[0].id,'F2')
 assert.equal(search('wu ren shen kong')[0].id,'lore-no-mans-sky')
 assert.equal(search('COD16')[0].year,2019)
 assert.equal(search('重返未来：1999')[0].id,'east-reverse-1999')
 assert.equal(search('ZZZ虚构作品1998').length,0)
 assert.ok(search('',{scope:'chart'}).length>=85)
 for(const g of search('',{art:'赛博朋克',momentsOnly:true,store:'Steam'}))assert.ok(g.stores.includes('Steam')&&g.ready&&g.art.includes('赛博朋克'))
})
test('three popular references recompile into a small prototype, unsupported locks block it',()=>{
 const picks=[pick('F2','route'),pick('west-cyberpunk-2077','neon'),pick('cod-bo6','brisk')]
 const text='目标 3 个'
 const proposal=compile({text,picks})
 assert.equal(proposal.engine,'route')
 assert.equal(proposal.params.palette,'neon');assert.equal(proposal.params.pace,'brisk')
 assert.equal(compile({text,picks:[...picks,pick('cod-bo6','unsupported')]}).engine,null)
 assert.equal(compile({text,picks:[...picks,pick('E2','garden')]}).engine,null)
 assert.equal(compile({text,picks:[...picks.slice(0,2),pick('cod-bo6','unsupported','prefer')]}).gaps.length,1)
})
test('browser reference brief is interpreted as input only and checked against the atlas',()=>{
 const p=pick('F2','route')
 const g=games.find(g=>g.id===p.gameId),m=g.moments.find(m=>m.id===p.momentId)
 const brief={format:'zaochang/reference-brief/1',intent:'选路',picks:[p],sourceCount:1,prototype:{engine:'garden'},references:[{...p,title:g.title,aspect:m.kind,label:m.label,mapping:m.tag}]}
 const adapter={id:'explore-atlas-v1',games}
 assert.deepEqual(requestFromBrief(brief,adapter),{text:'选路',picks:[p]})
 brief.references[0].label='错误标签'
 assert.throws(()=>requestFromBrief(brief,adapter))
})
