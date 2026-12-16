// A separate in-progress source snapshot, never a browser pass.
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {games} from '../../../library/explore.mjs'
import {matches} from '../../../library/facets.mjs'
import {readyGame,roleOf,startsDeck} from '../../../studio/intake/references.mjs'
const hash=b=>createHash('sha256').update(b).digest('hex')
const saved=JSON.parse(await readFile(new URL('random-06-draw.json',import.meta.url),'utf8'))
const ordered=games.slice().sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)
const result={synthetic:true,time:new Date().toISOString(),files:{},sameCatalog:hash(JSON.stringify(ordered.map(g=>[g.id,g.title,g.moments.map(m=>[m.id,m.kind,m.tag,m.label])])))===saved.universe}
for(const path of ['library/facets.mjs','library/support.mjs','library/database.mjs','studio/intake/references.mjs','production/choice.mjs']){
  result.files[path]=hash(await readFile(new URL('../../../'+path,import.meta.url)))
}
const roles=['玩法','画风','手感']
for(const [name,pool] of Object.entries({all:ordered,studio:ordered.filter(g=>matches(g,{momentsOnly:true})),guide:ordered.filter(readyGame)})){
  const tests=[(g,m)=>startsDeck(g,m)||['grid','route','garden'].includes(m.tag),
    (_,m)=>['mint','neon','ink','dusk'].includes(m.tag),
    (_,m)=>['forgiving','strict','brisk','calm'].includes(m.tag)]
  const n=pool.length
  const visible=roles.map(k=>pool.filter(g=>g.moments.some(m=>roleOf(g,m)===k)).length)
  const sets=roles.map((k,i)=>new Set(pool.filter(g=>g.moments.some(m=>roleOf(g,m)===k&&tests[i](g,m))).map(g=>g.id)))
  const [p,a,f]=sets
  let triples=0
  for(const x of p)for(const y of a)if(x!==y)triples+=f.size-Number(f.has(x))-Number(f.has(y))
  result[name]={n,visible,mapped:sets.map(s=>s.size),triples,percent:100*triples/(n*(n-1)*(n-2))}
}
result.expandedDeckLabels=ordered.filter(g=>readyGame(g)&&!g.ready&&!g.moments.some(m=>/牌|deck/i.test(m.label)&&startsDeck(g,m))).map(g=>g.title)
console.log(JSON.stringify(result,null,2))
