// Run with Node alone. No HTTP requests or filesystem writes.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const bytes = readFileSync(new URL('./games.json',import.meta.url))
assert(!bytes.subarray(0,3).equals(Buffer.from([0xef,0xbb,0xbf])), 'UTF-8 不应有 BOM')
const games=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))
assert(Array.isArray(games) && games.length>=90)
const required='id title en aliases series year group genre platforms stores art play summary url'.split(' ')
const lengths=s=>[...s].length
const clean=s=>typeof s==='string' && !!s && s.trim()===s && !/[\u0000-\u001f<>�]/u.test(s)
const unique=list=>list.length===new Set(list).size
const groups={},sources={}
for (const g of games) {
  const id=g.id
  assert(required.every(k=>Object.hasOwn(g,k)),id)
  assert(Object.keys(g).every(k=>required.includes(k)||k==='steamId'),id)
  assert.match(id,/^console-[a-z0-9]+(?:-[a-z0-9]+)*$/)
  for (const k of ['title','en','series','genre','summary','url']) assert(clean(g[k]),id+' '+k)
  assert(Number.isInteger(g.year)&&g.year>=1970&&g.year<=2026,id)
  assert.match(g.group,/^[A-H]$/)
  groups[g.group]=(groups[g.group]||0)+1
  assert(lengths(g.summary)>=20 && lengths(g.summary)<=65,id+' 字数 '+g.summary.length)
  assert(!/战锤|使命召唤|Warhammer|Call of Duty/i.test(JSON.stringify(g)),id)
  for(const k of ['aliases','platforms','stores','art','play']) {
    const a=g[k]
    assert(Array.isArray(a)&&a.every(clean)&&unique(a),id+' '+k)
    if(k!=='stores') assert(a.length,id+' '+k)
    if(k==='art'||k==='play') {
      assert(a.length>=2&&a.length<=4,id+' '+k)
      for(const tag of a) assert(/^\p{Script=Han}{2,10}$/u.test(tag),id+' 标签 '+tag)
    }
  }
  assert(unique([...g.art,...g.play]),id)
  assert(!g.aliases.includes(g.title),id)
  const url=new URL(g.url)
  assert(url.protocol==='https:'&&url.pathname.length>1&&!url.search&&!url.hash,id)
  sources[url.hostname]=(sources[url.hostname]||0)+1
  if (g.steamId!=null) assert(Number.isSafeInteger(g.steamId)&&g.steamId>0,id)
  if(g.stores.includes('Steam')) assert(g.steamId,id)
  if(url.hostname==='store.steampowered.com') assert.equal(url.pathname,'/app/'+g.steamId+'/')
  for(const [store,devices] of [['Steam',['Windows','macOS','Linux']],['Xbox Store',['Xbox']],['PlayStation Store',['PlayStation']],['Nintendo eShop',['Switch','Switch 2']],['App Store',['iOS']],['Google Play',['Android']]]) {
    if(g.stores.includes(store)) assert(g.platforms.some(p=>devices.includes(p)),id+' '+store)
  }
}
for (const key of ['id','title','summary','steamId']) assert(unique(games.map(g=>g[key]).filter(Boolean)),key)
assert(unique(games.filter(g=>g.url!=='https://www.nintendo.com/jp/character/zelda/history/index.html').map(g=>g.url)))
assert(unique(games.map(g=>g.en+'|'+g.year)))
assert.equal(Object.keys(groups).length,8)
function game(slug) {
  const g=games.find(g=>g.id==='console-'+slug)
  assert(g,slug)
  return g
}
assert.deepEqual(games.filter(g=>g.series==='极限竞速 地平线').map(g=>g.year),[2012,2014,2016,2018,2021,2026])
assert.deepEqual(games.filter(g=>/^Forza Motorsport(?: \d)?$/.test(g.en)).map(g=>g.year),[2005,2007,2009,2011,2013,2015,2017,2023])
for(const name of ['西之绝境','西部禁域','地平线西部禁域','地平线2','HFW']) assert(game('horizon-forbidden-west').aliases.includes(name))
for(const name of ['horizon-zero-dawn','horizon-zero-dawn-remastered','horizon-forbidden-west','horizon-call-of-the-mountain','lego-horizon-adventures']) assert.equal(game(name).series,'地平线')
for(let n=1;n<=6;n++) assert(game(n===1?'forza-horizon':'forza-horizon-'+n).aliases.includes('FH'+n))
assert(!game('forza-horizon-6').platforms.includes('PlayStation'))
assert.equal(game('forza-horizon-5').steamId,1551360)
console.log('通过',games.length,'条，系列',new Set(games.map(g=>g.series)).size,'个，Steam 编号',games.filter(g=>g.steamId).length,'条')
console.log({groups,sources})
