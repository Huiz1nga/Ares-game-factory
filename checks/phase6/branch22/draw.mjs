// Read-only repeat mode. Non-replacing registration is the single --freeze path.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {blind,digest,opts,distribution} from '../../phase5/common.mjs'
import {profiles,plan,compact} from '../../../studio/forge/all.mjs'
import {decisionScope} from '../../../studio/forge/intent.mjs'
const dir=new URL('../../../docs/pm/evidence/round22/',import.meta.url)
export const read=p=>JSON.parse(readFileSync(new URL(p,dir),'utf8'))
export const save=(file,x)=>writeFileSync(new URL(file,dir),JSON.stringify(x)+'\n',{flag:'wx'})
const named=blind(),source=read('../round18/census.json')
const salt='zc:22:recombine-before-looking-at-outcomes:20261216'
const historical={fixed:named.rows.map(t=>t.ids),residual:source.rows.map(x=>x.ids),
  r19:read('../round19/draw.json').triples,r20:read('../round20/draw.json').triples,r21:read('../round21/draw.json').triples}
const pair=(x,y)=>JSON.stringify([x,y].sort())
const used=new Set(Object.values(historical).flatMap(q=>q.flatMap(([x,y,z])=>[pair(x,y),pair(y,z),pair(z,x)])))
const population=historical.residual.flat()
assert.equal(population.length,3057)
assert.deepEqual(profiles.map(p=>p.id).sort(),named.catalog)
const known=new Set(historical.fixed.flat())
assert(population.every(v=>!known.has(v)))
// Never inspect any game text, feature, score or configuration in sampling.
// Split one hash permutation in three, then rotate the latter two
// independently. Only previously seen unordered pairs can veto a placement.
const seq=population.map(id=>[digest([salt,id]),id]).sort(([l],[r])=>l<r?-1:1).map(x=>x[1])
const n=1019,first=seq.slice(0,n)
let trial=0,triples
outer:for(let i=0;i<n;i++){
  const b=first.map((_,k)=>seq[n+(k+i)%n])
  if(first.some((a,k)=>used.has(pair(a,b[k]))))continue
  for(let j=0;j<n;j++){
    trial++
    const rows=first.map((a,k)=>[a,b[k],seq[2*n+(k+j)%n]])
    if(rows.every(([a,y,z])=>!used.has(pair(a,z))&&!used.has(pair(y,z)))){triples=rows;break outer}
  }
}
assert(triples&&new Set(triples.flat()).size===3057)
export const spec={internal:true,humans:0,fixed:named.drawHash,salt,trial,scheme:'Hash order then first pair-free rotations across fixed and four previous schedules. Held titles and roles have been seen.',history:Object.fromEntries(Object.entries(historical).map(([k,x])=>[k,digest(x)])),order:digest(triples),triples}
export function assess(ids){
  const p=plan(ids,opts),ready=p.status==='ready'
  const select=p.selections.map(x=>x?[x.key,x.proof?.decision||null,x.mode]:null)
  const supported=ready&&select.every(x=>x&&x[1]==='pass'&&x[2]!=='custom')
  const scope=select[0]?decisionScope(p.rows[0],p.selections[0]).kind:'none'
  return {ids,select,ready,supported,scope,part:supported&&['core','part'].includes(scope),core:supported&&scope==='core',config:ready?digest(p.config):null,save:ready?compact(p):null}
}
export function matrix(choices){
  const rows=choices.map(assess)
  const scores=Object.fromEntries(['ready','supported','part','core'].map(k=>[k,rows.filter(x=>x[k]).length]))
  const peak=distribution(rows.filter(x=>x.ready).map(x=>x.select[0][0])).top[0]
  return {scores,peak,rows}
}
if(process.argv.includes('--freeze')){
  const before=Object.fromEntries(Object.entries({...historical,rotated:triples}).map(([key,ids])=>[key,matrix(ids)]))
  assert.deepEqual(before.fixed.scores,{ready:88,supported:56,part:23,core:0})
  assert.deepEqual(before.r21.scores,{ready:865,supported:523,part:194,core:9})
  const menu=profiles.map(q=>[q.id,q.available.map(list=>list.map(x=>[x.key,x.proof?.decision,x.mode]))])
  mkdirSync(dir,{recursive:true})
  save('draw.json',spec);save('before.json',before);save('menu-before.json',menu)
  const gate={round:22,personalData:false,humans:0,prior:digest(before),draw:spec.order,menu:digest(menu),frozen:new Date().toISOString(),
    brief:'接收者找一个具体失手机会，拖回片中任意可玩时刻试另一手。对照两条路线实际消耗、收益与进度，在同一刻重试，改一项重开并导出给下一位。',
    assets:'造场原创网页规则、引擎和绘制。库中名称和正式封面限参考选择。外部游戏、真人资料和个人存储不进游戏。',
    successful:['拖到中段再接手应完整保留前段，片尾不能越界。观看和退出不影响实局。对照应使用相同经过时间，提前收局要明说。','真实操作回放只在明确确认后带入。默认下载和改设置从新局开始。','当前状态与第二次导出配置可区分。真实输入与空闲结果对照，复核同局重开。','冻结百题，保留原分工、试选、两种换位和官方推荐的各自结果。','新组合不重用旧搭配。不声称未知作品或真人盲测。原始输入固定，不按题号定规则。'],
    reject:['吞失原输入或改写旧配方','预演自动计分、错误归因、带出上位用户的操作或不明输入','只改颜色、措辞、种子当作新规则','仅靠重排、加同义词、官方推荐来提高自动意图分数','编造联机、真人、传播、销量或设备结论']}
  writeFileSync(new URL('intent.json',import.meta.url),JSON.stringify(gate,null,2)+'\n',{flag:'wx'})
  console.log('frozen',trial,spec.order,Object.fromEntries(Object.entries(before).map(([k,v])=>[k,v.scores])))
}else{
  assert.deepEqual(spec,read('draw.json'))
  const check=JSON.parse(readFileSync(new URL('intent.json',import.meta.url)))
  assert.equal(digest(read('before.json')),check.prior);assert.equal(check.draw,spec.order)
  assert.equal(digest(read('menu-before.json')),check.menu)
  for(const [name,rows] of Object.entries(historical))assert.equal(digest(rows),spec.history[name])
}
