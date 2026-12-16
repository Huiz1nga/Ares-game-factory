import {frozen,corpus} from './lock.mjs'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {registerHooks} from 'node:module'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const root=new URL('../../../',import.meta.url)
const file=name=>new URL(name,import.meta.url)
const hash=x=>createHash('sha256').update(x).digest('hex')
const version=process.argv[2]||'first'
assert.match(version,/^[a-z0-9-]+$/)
const target=file('run-'+version+'.json')
const modules={}
const begin=new Date().toISOString()
function capture(path){
  assert.ok(/^(?:library|production|studio|fusion)\//.test(path)&&!/audit|bench|\.vault|\.private|\.scratch|\/checks\//i.test(path),path)
  modules[path]=hash(readFileSync(new URL(path,root)))
}
registerHooks({load(url,context,next){
  if(url.startsWith(root.href))capture(url.slice(root.href.length))
  else assert.ok(url.startsWith('node:'),url)
  return next(url,context)
}})
for(const name of ['index.html','app.mjs','request-ui.mjs','forge.css','player.css','controls.mjs'])capture('studio/forge/'+name)
const {readWish}=await import('../../../studio/forge/request.mjs')
const {plan,compact,readRecipe,defaults}=await import('../../../studio/forge/all.mjs')
const {makeDemo}=await import('../../../studio/forge/lens/index.mjs')
const {advanceClock,edgeBuffer,clockRate,controlScheme}=await import('../../../studio/forge/runtime.mjs')
const {decorate}=await import('../../../studio/forge/finish.mjs')
const {wrapGoal}=await import('../../../production/goals/index.mjs')
const buttons=['left','right','up','down','action']
const matches=(c,rule)=>rule.split('/').some(s=>s===c.engine||s===c.engine+'.'+c.pattern)
function check(q,c){
  if(!c)return '无方案'
  if(q.condition==='联合'||q.condition.startsWith('缺少'))return '要求超出单枝'
  if(q.condition==='必须问')return '擅自给方案'
  if(q.condition==='开放')return q.want==='*'||matches(c,q.want)?'备选范围内':'其他方案'
  if(q.condition.startsWith('!')&&q.condition.slice(1).split(',').some(s=>matches(c,s)))return '踩排除项'
  if(!matches(c,q.want))return matches(c,q.want.split('.')[0])?'分支不符':'玩法不符'
  if(q.condition.startsWith('画')&&q.condition.slice(1)!==c.world)return '画面未满足'
  if(q.condition.startsWith('感')&&q.condition.slice(1)!==c.feel)return '手感未满足'
  return '配置对位'
}
const cache=new Map()
async function proof(c){
 const key=JSON.stringify(c)
 if(cache.has(key))return cache.get(key)
 const create=decorate(wrapGoal((await import('../../../production/forge/'+c.engine+'/index.mjs')).createScene))
 const demo=makeDemo(c)
 const run=(active)=>{
    const game=create(c),buffer=edgeBuffer()
    let debt=0,award=0,s=game.snapshot()
    const start=s.hint,trace=[demo.metric(s)],states=[JSON.stringify(s)]
    for(let t=0;t<demo.frames;t++){
      const keys=active?demo.keys(t):{}
      const mask=buttons.reduce((m,k,i)=>keys[k]?m|1<<i:m,0)
      const rate=clockRate(c,!!mask,award)
      award=Math.max(0,award-1000/60)
      buffer.push(mask)
      debt=advanceClock(debt,rate/60,dt=>{
        const bits=buffer.take()
        if(s.status==='playing')game.step(dt,Object.fromEntries(buttons.map((k,i)=>[k,!!(bits&1<<i)])))
      })
      const next=game.snapshot()
      if(next.score>s.score)award=124
      s=next
      trace.push(demo.metric(s))
      states.push(JSON.stringify(s))
    }
    game.reset()
    assert.equal(JSON.stringify(game.snapshot()),states[0])
    return {start,trace,sha:hash(states.join('\n')),end:s.hint}
 }
 const play=run(true),idle=run(false)
 const delta=play.trace.findLastIndex((z,i)=>z!==idle.trace[i])
 const r={control:controlScheme(c)[1],start:play.start,guide:demo.guide,end:play.end,ticks:demo.frames,delta,
   readings:delta<0?null:[idle.trace[delta],play.trace[delta]],sha:play.sha,idle:idle.sha}
 cache.set(key,r)
 return r
}
async function tryWish(q,answer={}){
 const x=readWish(q.text,answer),d=x.match
 const p=d&&plan(d.ids,{seed:defaults.seed,target:defaults.target,difficulty:d.difficulty??defaults.difficulty,...(d.picks?{picks:d.picks}:{})})
 const ready=p?.status==='ready',c=p?.config||null
 if(ready)assert.deepEqual(readRecipe(compact(p)).config,c)
 return {question:x.question,problem:x.problem,explanation:x.explanation,focus:x.focus,avoid:x.avoid,keep:x.keep,parked:x.parked,limits:x.limits,options:x.problem?[]:x.options,
   why:d?.reason,gaps:d?.gaps,ids:d?.ids,owners:p?.rows.map(r=>r.title),config:c,mechanism:x.mechanism,
   stage:ready?'可试':p?'缺项':x.problem?'提示':x.focus?'选方向':x.question?'问动作':'未识别',check:check(q,c),
   trace:c?await proof(c):null}
}
const rows=[]
for(const q of corpus){
 const direct=await tryWish(q)
 const code=direct.options[0]?.code
 const clicked=code?await tryWish(q,{code}):null
 const focus=direct.focus?.[0]&&await tryWish(q,{focus:direct.focus[0].key})
 const alt=focus?.options[0]?.code
 const viaFocus=alt?await tryWish(q,{focus:direct.focus[0].key,code:alt}):null
 const type=q.condition==='联合'?'联合':q.condition.startsWith('缺少')?'缺口':q.condition==='必须问'||q.condition==='开放'?'待决':'具体'
 rows.push({...q,type,direct,clicked,focus,viaFocus})
}
for(const [path,sha] of Object.entries(modules))assert.equal(hash(readFileSync(new URL(path,root))),sha,'测试期间代码变更 '+path)
const versionId=hash(JSON.stringify(Object.entries(modules).sort()))
const result={versionId,frozen,modules,defaults,rows}
assert.equal(rows.length,120)
const end=new Date().toISOString()
if(!existsSync(target)&&process.argv.includes('--new'))writeFileSync(target,JSON.stringify({begin,end,...result},null,2)+'\n',{flag:'wx'})
else {
 const {begin:b,end:e,...old}=JSON.parse(readFileSync(target,'utf8'))
 assert.ok(hash(JSON.stringify(result))===hash(JSON.stringify(old)),'请用新标签另存变动快照，不得覆盖')
}
console.log({begin,end,versionId,request:modules['studio/forge/request.mjs'],modules:Object.keys(modules).length,configs:cache.size})
for(const type of ['具体','联合','缺口','待决']){
 const group=rows.filter(x=>x.type===type)
 const tally=k=>group.reduce((o,x)=>{const v=k(x);o[v]=(o[v]||0)+1;return o},{})
 console.log(type,group.length,tally(x=>x.direct.stage),tally(x=>x.direct.check),tally(x=>x.clicked?.check||'无入口'))
}

