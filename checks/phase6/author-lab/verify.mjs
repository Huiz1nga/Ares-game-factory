import {corpus,frozen} from './lock.mjs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
const tag=process.argv[2]||'second'
assert.match(tag,/^[a-z0-9-]+$/)
const file=f=>new URL(f,import.meta.url)
const load=f=>JSON.parse(readFileSync(file(f)))
const run=load('run-'+tag+'.json')
const ui=load('ui-'+tag+'.json')
assert.deepEqual(run.frozen,frozen)
assert.equal(ui.versionId,run.versionId)
assert.ok(ui.offline&&!ui.errors.length)
assert.equal(run.rows.length,corpus.length)
assert.equal(ui.cases.length,corpus.length)
for(const [path,digest] of Object.entries(ui.modules)){
  if(run.modules[path])assert.equal(run.modules[path],digest,path)
}
const replay=process.argv.includes('--active')
if(replay)for(const [p,digest] of Object.entries({...run.modules,...ui.modules})){
  assert.ok(/^(?:library|production|studio|fusion)\//.test(p)&&!/audit|bench|\.vault|\.private|\.scratch|\/checks\//i.test(p))
  assert.equal(createHash('sha256').update(readFileSync(file('../../../'+p))).digest('hex'),digest,'主线已变动，改新标签 '+p)
}
const live=replay?await import('../../../studio/forge/all.mjs'):null
const all=run.rows.map((r,i)=>{
  const seen=ui.cases[i]
  const q=corpus[i]
  assert.equal(r.n,seen.n)
  for(const [k,v] of Object.entries(q))assert.equal(r[k],v)
  const proposal=seen.clicked?r.clicked:seen.focus?r.focus:r.direct
  const shown=seen.clicked||seen.focus||seen.direct
  for(const [key,page] of [['direct',seen.direct],['clicked',seen.clicked],['focus',seen.focus]]){
    if(!page)continue
    const p=r[key]
    if(p.config){
      assert.ok(page.apply)
      assert.ok(page.copy.includes(p.mechanism.verb),r.n+' 动作未在建议中显示')
      assert.ok(p.owners.every(name=>page.copy.includes(name)),r.n+' 三款建议不一致')
      assert.ok(p.trace&&p.trace.sha!==p.trace.idle)
    }
    if(p.problem)assert.ok(page.copy.includes(p.problem))
    if(p.question)assert.ok(page.copy.includes(p.question))
    assert.equal(p.limits.length,page.caps.length)
  }
  if(r.clicked){
    const op=seen.direct.buttons.find(x=>x.op)
    assert.equal(op.op,r.direct.options[0].code)
    if(r.clicked.config)assert.equal(r.clicked.config.engine+'.'+r.clicked.config.pattern,op.op)
  }
  assert.equal(!!seen.landing,!!proposal.config)
  if(seen.landing){
    const {recipe,state}=seen.landing
    assert.equal(state,'ready')
    assert.deepEqual(recipe.ids,proposal.ids)
    if(replay)assert.deepEqual(live.readRecipe(recipe).config,proposal.config)
  }
  return {...r,seen,proposal,shown}
})
const ok=p=>p?.check==='配置对位'
const count=(arr,p)=>arr.filter(p).length
const byType=(type)=>all.filter(x=>x.type===type)
const specific=byType('具体')
const tally=(arr,key)=>arr.reduce((o,x)=>{const y=key(x);o[y]=(o[y]||0)+1;return o},{})
const action=all.filter(x=>x.clicked)
const diffs=all.flatMap(r=>[r.direct,r.clicked,r.focus,r.viaFocus]).filter(x=>x?.trace)
const branch=p=>p?.config?p.config.engine+'.'+p.config.pattern+' '+p.config.world+' '+p.config.feel:p?.stage||'—'
const counts=arr=>{
  const c=arr.filter(x=>x.clicked)
  return {N:arr.length,firstReady:count(arr,x=>x.direct.config),firstFit:count(arr,x=>ok(x.direct)),firstForbidden:count(arr,x=>x.direct.check==='踩排除项'),
    options:c.length,clickFit:count(c,x=>ok(x.clicked)),clickForbidden:count(c,x=>x.clicked.check==='踩排除项'),
    clickOnly:count(c,x=>!x.direct.config&&ok(x.clicked)),
    rescued:count(c,x=>x.direct.config&&!ok(x.direct)&&ok(x.clicked)),
    harmed:count(c,x=>ok(x.direct)&&!ok(x.clicked)),retained:count(c,x=>ok(x.direct)&&ok(x.clicked)),
    askFocus:count(arr,x=>x.focus),viaFocusFit:count(arr,x=>ok(x.focus)),oneRouteFits:count(arr,x=>ok(x.direct)||ok(x.clicked)),
    adopted:count(arr,x=>x.seen.landing),followFirstFit:count(arr,x=>ok(x.proposal))}
}
const summary={
 tag,version:run.versionId,request:run.modules['studio/forge/request.mjs'],time:ui.end,
 specific:counts(specific),casual:counts(specific.filter(x=>x.kind==='口语')),constrained:counts(specific.filter(x=>x.kind==='限制')),
 type:tally(all,x=>x.type),first:tally(all,x=>x.direct.stage),
 firstFit:tally(specific,x=>x.direct.check),clickFit:tally(specific.filter(x=>x.clicked),x=>x.clicked.check),
 avoid:all.filter(x=>[x.direct,x.clicked,x.focus].some(p=>p?.check==='踩排除项')).map(r=>r.n),
 optionCount:action.length,firstActionInView:count(action,x=>x.seen.direct.buttons.find(b=>b.op)?.visible),
 autoInput:diffs.length,autoDelta:count(diffs,x=>x.trace.delta>=0),
 landed:count(all,x=>x.seen.landing),engines:new Set(all.map(x=>x.proposal.config?.engine).filter(Boolean)).size,
 touch:all.filter(x=>x.seen.landing?.tap).map(x=>x.n),
 unsatisfiedCap:all.filter(x=>['联合','缺口'].includes(x.type)&&x.proposal.config&&!x.shown.caps.length).map(x=>x.n),
 missingLimits:all.filter(x=>x.seen.direct.caps.length&&!x.shown.caps.length).map(x=>x.n),
 stagesForHard:tally(all.filter(x=>['联合','缺口'].includes(x.type)),x=>x.direct.stage),
 applyForHard:tally(all.filter(x=>['联合','缺口'].includes(x.type)),x=>x.shown.apply||'不出按钮')
}
const text=['# 锁定练习逐句流转 · '+tag,'',
 '分支码为实际引擎与分支，后接画面和手感。“首动作”只记首轮建议的首个动作按钮，选方向另列。最后一列来自实际工作台的确认按钮和专门的能力限制栏，其他正文和分步说明另见对应 ui 文件。','',
 '|序|原话|预期与限制|直接建议|点首动作|选首方向|工作台末步|',
 '|---|---|---|---|---|---|---|',
 ...all.map(x=>[x.n,x.text,x.want+' '+x.condition,branch(x.direct),branch(x.clicked),branch(x.focus),
     (x.shown.apply||'无确认')+' '+x.shown.caps.map(t=>t.text.split('\n')[0]).join('、')].map(s=>String(s).replaceAll('|','／')).join('|')).map(l=>'|'+l+'|'),''].join('\n')
if(process.argv.includes('--new')){
 writeFileSync(file('paths-'+tag+'.md'),text,{flag:'wx'})
 writeFileSync(file('summary-'+tag+'.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx'})
}else {
 assert.deepEqual(summary,load('summary-'+tag+'.json'))
 assert.equal(text,readFileSync(file('paths-'+tag+'.md'),'utf8'))
}
console.log(JSON.stringify(summary))

