import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {serveCover} from '../cover-server.mjs'
import {games,compile,search} from '../library/explore.mjs'
import {facets,compatible} from '../library/facets.mjs'
test('reference artwork only uses assigned release pages, with no generated substitutes',async()=>{
 let source,code
 await serveCover('/covers/index.json',{method:'GET'},{writeHead(status){code=status},end(body){source=JSON.parse(body)}},{})
 assert.equal(code,200)
 assert.ok(Object.keys(source).length>=3100)
 for(const g of games.filter(g=>g.sequence||g.origin==='guide'||g.rank||g.series==='极限竞速 地平线')){
  assert.ok(source[g.id],g.title)
  assert.ok(typeof source[g.id]==='number'||new URL(source[g.id]).protocol==='https:')
 }
 const studio=await readFile(new URL('../studio/studio.mjs',import.meta.url),'utf8')
 assert.doesNotMatch(studio,/illustrations\.mjs|media\/art\d|zc-poster/)
 await serveCover('/covers/not-in-library.jpg',{method:'GET'},{writeHead(status){code=status},end(){}},{})
 assert.equal(code,404)
})
test('the visible options count records with all other constraints applied',()=>{
 for(const [query,filter] of [['无人深空',{play:'探索',art:'科幻'}],['西之绝境',{play:'开放世界'}],['COD',{play:'第一人称射击'}],['地平线',{platform:'Windows'}],['战锤',{store:'Steam'}]]){
  const pool=search(query),{counts,list}=facets(pool,filter)
  assert.ok(list.length,query)
  for(const field of ['play','art','store','platform']){
   for(const [v,n] of counts[field]){
    const next=facets(pool,{...filter,[field]:v}).list
    assert.equal(next.length,n,query+' / '+field+' / '+v)
    assert.ok(n>0)
   }
  }
 }
 assert.equal(compatible('Switch','Steam'),false)
 assert.equal(compatible('iOS','Steam'),false)
 assert.equal(search('无人深空',{platform:'Switch',store:'Steam'}).length,0)
 assert.equal(search('无人深空',{platform:'Switch',store:'Nintendo eShop'}).length,1)
})
test('people and scenery are not level goals, and the real collection target stays intact',()=>{
 const p=compile({text:'和三个朋友同时在线建一座岛'})
 assert.equal(p.engine,null)
 assert.doesNotMatch([...p.questions,...p.gaps].join(''),/目标数只能|目标数可以/)
 assert.match(p.gaps.join(''),/联机/);assert.match(p.gaps.join(''),/建造|布置/)
 assert.equal(compile({text:'走方格，收集三颗晶石。'}).params.target,3)
})

test('home, reference catalogue and source tags count the same live titles',async()=>{
 const {count}=await import('../library/edition.mjs')
 const {records,stats}=await import('../library/live-catalog.mjs')
 assert.equal(games.length,count)
 assert.equal(stats.count,records.length)
 assert.equal(count,stats.editorial+stats.steam)
 assert.equal(stats.tagged,records.filter(g=>g.art.length&&g.play.length).length)
 assert.equal(stats.tagged,count)
})
