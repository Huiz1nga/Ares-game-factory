// 仅供复验。与生产模块分开，运行时不读取目录、评测题或统计。
import {createHash,randomBytes} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {questionsFor} from '../index.mjs'
import {records} from '../../../library/live-catalog.mjs'
import {byId} from '../../weave/catalog.mjs'
import {games} from '../../weave/components.mjs'
export const allowed=[
  new Set(Object.entries(games).flatMap(([e,g])=>Object.keys(g.variants).map(k=>e+'.'+k))),
  new Set(['ink','alpine','dusk','neon']),new Set(['flow','weight','snap'])
]
const hash=s=>createHash('sha256').update(s).digest('hex')
export function check(q,slot){
  assert.deepEqual(Object.keys(q).sort(),['choices','question','reason'])
  assert.match(q.question,/^[^？?]+？$/u)
  assert.ok(q.choices.length>=2&&q.choices.length<=(slot===1?4:3))
  for(const field of ['value','text','detail'])assert.equal(new Set(q.choices.map(x=>x[field])).size,q.choices.length)
  assert.ok(q.question.length<=20&&q.reason.length<=25)
  assert.match(q.reason,/指定|偏好|改编|你喜欢/)
  const lines=[q.question,q.reason]
  for(const x of q.choices){
    assert.deepEqual(Object.keys(x).sort(),['detail','text','value'])
    assert.ok(allowed[slot].has(x.value),x.value)
    assert.ok(x.text.length>=2&&x.text.length<=9,x.text)
    assert.ok(x.detail.length>5&&x.detail.length<=25,x.detail)
    assert.ok(x.detail.endsWith('。'))
    lines.push(x.text,x.detail)
  }
  for(const line of lines){
    assert.doesNotMatch(line,/[<>a-zA-Z0-9\r\n;；：:]|原作还原|保真|原作就是|推荐|默认|最佳|系统判断|预设|自动通关|原作实测|代选|匹配度|置信/u)
  }
}
function empty(){
  return {total:0,missing:0,confirm:0,optional:0,returnedNull:0}
}
function track(row,options,q){
  row.total++
  if(!options.length){assert.ok(q);row.missing++}
  else if(options[0].proof?.decision==='confirm'){assert.ok(q);row.confirm++}
  else if(q)row.optional++
  else row.returnedNull++
}
export function census(){
  const prompts=new Map(),values=allowed.map(()=>new Set()),groups=allowed.map(empty)
  const signature=[]
  for(const r of records){
    const p=byId.get(r.id)
    assert.ok(p?.available)
    for(const slot of [0,1,2]){
      const options=p.available[slot]
      const q=questionsFor(r,slot,options)
      track(groups[slot],options,q)
      if(!q)continue
      check(q,slot)
      const other=questionsFor({genre:r.genre,play:r.play},slot,options)
      assert.deepEqual(other,q,'无需编号、作品名、摘要或作者信息')
      for(const x of q.choices)values[slot].add(x.value)
      const key=JSON.stringify(q)
      if(!prompts.has(key))prompts.set(key,q)
      signature.push([r.id,slot,key])
    }
  }
  const lines=[...prompts.values()]
  const choices=lines.flatMap(q=>q.choices)
  const longest=(rows,key)=>Math.max(...rows.map(v=>v[key].length))
  const report={records:records.length,groups,values:values.map(s=>s.size),distinctQuestions:new Set(lines.map(x=>x.question)).size,
    distinctPresentations:lines.length,questionMax:longest(lines,'question'),reasonMax:longest(lines,'reason'),
    labelMax:longest(choices,'text'),detailMax:longest(choices,'detail'),catalogOutputDigest:hash(JSON.stringify(signature))}
  return {report,lines,values}
}
// 32 位拒绝采样去除取模偏差。同组三角位不放回，不按可用性过滤。
function uniform(seed,draws){
  const groups=allowed.map(empty),triples=[],histogram=[0,0,0,0],optional=[0,0,0,0]
  let step=0
  function index(n){
    const bound=Math.floor(2**32/n)*n
    let x
    do{x=Number.parseInt(hash(seed+'|'+step++).slice(0,8),16)}while(x>=bound)
    return x%n
  }
  for(let i=0;i<draws;i++){
    const picks=new Set()
    while(picks.size<3)picks.add(index(records.length))
    triples.push([...picks])
    let pending=0,extra=0
    for(const [slot,pos] of [...picks].entries()){
      const r=records[pos],opts=byId.get(r.id).available[slot]
      const q=questionsFor(r,slot,opts)
      track(groups[slot],opts,q)
      if(!opts.length||opts[0].proof?.decision==='confirm')pending++
      else if(q)extra++
    }
    histogram[pending]++;optional[extra]++
  }
  return {seed,draws,groups,missingOrConfirmPerDraw:histogram,optionalPerDraw:optional,drawDigest:hash(JSON.stringify(triples))}
}
export async function runtimes(){
  // 在当前模块上实际启动，只有按钮状态，零次代答和胜利注入。
  let starts=0
  const modules={}
  for(const engine of Object.keys(games)){
    const url=new URL('../../../production/forge/'+engine+'/index.mjs',import.meta.url)
    const {createScene}=await import(url)
    modules[engine]=hash(await readFile(url))
    for(const pattern of Object.keys(games[engine].variants))for(const world of allowed[1])for(const feel of allowed[2]){
      const config={engine,pattern,world,feel,seed:3879,difficulty:'normal',target:5}
      const scene=createScene(config),f=scene.snapshot()
      assert.equal(f.status,'playing')
      assert.equal(f.score,0);assert.equal(f.target,5)
      scene.step(1/60,{})
      assert.equal(scene.snapshot().score,0)
      scene.step(1/60,{right:true})
      assert.notEqual(scene.snapshot().status,'won')
      scene.reset()
      assert.deepEqual(scene.snapshot(),f)
      starts++
    }
  }
  return {starts,modules}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const dest=new URL('../coverage.json',import.meta.url)
  const fresh=process.argv.includes('--fresh')
  const seed=fresh?randomBytes(16).toString('hex'):JSON.parse(await readFile(dest,'utf8')).sample.seed
  const {report}=census()
  const summary={synthetic:true,human:false,module:hash(await readFile(new URL('../index.mjs',import.meta.url))),
    catalog:report,sample:uniform(seed,1000),runtime:await runtimes()}
  console.log(report,summary.sample,'starts',summary.runtime.starts)
  if(process.argv.includes('--record'))await writeFile(dest,JSON.stringify(summary,null,2)+'\n')
}
