// No input from other samples. To reproduce, use node docs/pm/tools/random-06-draw.mjs <saved-seed>.
import {createHash,randomBytes} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {readFile} from 'node:fs/promises'
import {games} from '../../../library/explore.mjs'
import {matches} from '../../../library/facets.mjs'
import {readyGame,startsDeck} from '../../../studio/intake/references.mjs'
const seed=process.argv[2]||randomBytes(16).toString('hex')
if(!/^[a-f0-9]{32}$/.test(seed))throw Error('Need a 128-bit hex seed')
const root=new URL('../../../',import.meta.url)
const hash=b=>createHash('sha256').update(b).digest('hex')
const roles=['play','art','feel']
const sorted=a=>a.slice().sort((x,y)=>x.id<y.id?-1:x.id>y.id?1:0)
const entries=sorted(games)
const output={seed,synthetic:true,time:new Date().toISOString(),roles,head:execFileSync('git',['rev-parse','HEAD'],{cwd:fileURLToPath(root),encoding:'utf8'}).trim(),
  manifest:{},universe:hash(JSON.stringify(entries.map(g=>[g.id,g.title,g.moments.map(m=>[m.id,m.kind,m.tag,m.label])]))),coverage:{},draws:{}}
for(const f of ['library/explore.mjs','library/facets.mjs','library/registry.mjs','library/database.mjs','studio/intake/references.mjs','production/choice.mjs']){
  output.manifest[f]=hash(await readFile(new URL(f,root)))
}
const eligible=(g,m,standard=false)=>{
  if(m.kind==='play')return ['garden','route','grid'].includes(m.tag)||(!standard&&startsDeck(g,m))
  if(m.kind==='art')return ['ink','neon','dusk','mint'].includes(m.tag)
  return m.kind==='feel'&&['brisk','calm','strict','forgiving'].includes(m.tag)
}
const pool={all:entries,encyclopedia:entries.filter(g=>matches(g,{momentsOnly:true})),guide:entries.filter(readyGame)}
function triples([a,b,c]){
  const inter=(x,y)=>[...x].filter(k=>y.has(k)).length
  return a.size*b.size*c.size-inter(a,b)*c.size-inter(a,c)*b.size-inter(b,c)*a.size+
    2*[...a].filter(k=>b.has(k)&&c.has(k)).length
}
for(const [name,group] of Object.entries(pool)){
  const sets=predicate=>roles.map(k=>new Set(group.filter(g=>g.moments.some(m=>m.kind===k&&predicate(g,m))).map(g=>g.id)))
  const any=sets(()=>true),mapped=sets(eligible)
  const denom=group.length*(group.length-1)*(group.length-2)
  const count=triples(mapped)
  output.coverage[name]={size:group.length,anyByRole:any.map(x=>x.size),candidateByRole:mapped.map(x=>x.size),
    distinctTriples:denom,withRoleListed:triples(any),roleCandidates:count,upperPercent:100*count/denom}
}
const extra=pool.guide.filter(g=>!pool.encyclopedia.includes(g))
output.diff={guideOnly:extra.length,studioOnly:pool.encyclopedia.filter(g=>!pool.guide.includes(g)).length,
  extraDeck:extra.filter(g=>g.moments.some(m=>startsDeck(g,m))).length}
// Hash a fresh stream per pool. Reject the uint32 tail to avoid modulo bias.
function draw(key,group,byRole=false,standard=false) {
  let i=0
  const pick=items=>{
    const n=items.length
    if(!n)return null
    let x
    do{x=parseInt(hash(seed+'|'+key+'|'+i++).slice(0,8),16)}while(x>=Math.floor((2**32)/n)*n)
    return items[x%n]
  }
  const used=new Set()
  const rows=roles.map(role=>{
    const options=g=>sorted(g.moments.filter(m=>m.kind===role&&(!byRole||eligible(g,m,standard))))
    const groupRole=group.filter(g=>!used.has(g.id)&&(!byRole||options(g).length))
    const g=pick(groupRole)
    used.add(g.id)
    const m=pick(options(g))
    return {role,available:groupRole.length,gameId:g.id,title:g.title,year:g.year,momentId:m?.id??null,label:m?.label??null,
      support:m?eligible(g,m):false,tag:m?.tag??null,priority:'must'}
  })
  return {rows,text:'',picks:rows.filter(r=>r.momentId).map(({gameId,momentId,priority})=>({gameId,momentId,priority}))}
}
for(const name of Object.keys(pool))output.draws[name]=draw(name,pool[name])
output.draws.byRole=draw('byRole',pool.guide,true)
// Reserve a separate, standard-engine control if the by-role draw is not deliverable.
output.draws.reserve=draw('reserve',pool.encyclopedia,true,true)
console.log(JSON.stringify(output,null,2))
