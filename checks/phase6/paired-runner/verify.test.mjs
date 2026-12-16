import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {join} from 'node:path'
import {here,publicPath,entries,sha,canon,bytes} from './closure.mjs'
import {modes,fixtures} from '../paired-protocol/register.mjs'
import {SingleDispatch,equivalent,checkConfig} from './sealed-state.mjs'
import {summarize,evidence,failure} from './score.mjs'
import {allocation} from './allocation.mjs'
test('静态闭包只接受本项目公开源；入口不是任意路径',()=>{
  assert.equal(entries.length,31)
  assert.ok(entries.every(publicPath))
  for(const p of ['../library/x.mjs','file:api.mjs','library/.hidden/x.mjs','library/index.js','library/dir/../input.mjs',
    'library/x.mjs?extra','C:/other/project.mjs','studio/forge//x.mjs','library/tmp/x.mjs','https://localhost/x.mjs'])assert.ok(!publicPath(p))
  const res=spawnSync(process.execPath,[join(here,'run.mjs'),'--dry','--input=unexpected'],{cwd:here,windowsHide:true,encoding:'utf8'})
  assert.equal(res.status,2)
  assert.ok(!res.stdout.trim())
})
test('容量 1,000 × 3，只校验内存占位，不产生任何样本或候选回答',()=>{
  const b=new SingleDispatch(1000)
  const a=b.claim(0,'original')
  assert.throws(()=>b.claim(0,'original'))
  assert.throws(()=>b.settle({}))
  b.settle(a)
  assert.throws(()=>b.settle(a))
  b.claim(999,'lockPlay')
  assert.throws(()=>b.claim(1000,'auto'))
  assert.throws(()=>b.finish())
  assert.deepEqual(b.finish(true),{scheduled:3000,completed:1,invalid:0,interrupted:1,notDispatched:2998})
  assert.throws(()=>b.claim(1,'auto'))
  assert.throws(()=>b.finish())
})
test('同一配置连同方法、时钟、浏览器、策略与源码必须完全相同',()=>{
  const config=fixtures().find(c=>c.grade)
  const a={config,method:'one',closure:'alpha',policy:'P',browser:'test',clock:'fixed'}
  assert.ok(equivalent(a,structuredClone(a)))
  for(const k of ['method','closure','policy','browser','clock'])assert.equal(equivalent(a,{...a,[k]:'other'}),false)
  const b=structuredClone(a);b.config.grade[5]++
  assert.equal(equivalent(a,b),false)
  for(const patch of [{payload:'unexpected'},{seed:NaN},{grade:[]},{look:undefined},{target:7},{engine:'new'}])
    assert.throws(()=>checkConfig({...config,...patch}))
})
test('25 个合成玩法每个分支恰好一次，锁定不换首项，角色与依据各自完整',()=>{
  const {groups}=allocation()
  for(const mode of modes){
    const v=groups.map(g=>g[mode])
    assert.equal(new Set(v.map(x=>x.config.engine)).size,25)
    assert.ok(v.every(x=>x.roles.length===3&&x.human==='unknown'))
    if(mode!=='auto')assert.ok(v.every(x=>x.order[0]===0))
  }
  assert.ok(groups.some(g=>g.auto.order[0]!==0&&g.lockPlay.order[0]===0))
  assert.ok(groups.some(g=>g.lockPlay.order[1]!==1))
})
test('首答、无响应、缺帧、长段失效独立计数；未知不补分',()=>{
  const a=allocation().groups[0]
  const x=Object.fromEntries(modes.map(k=>[k,[failure(1,k,'timeout'),evidence(2,a[k],{
    action:{clock:true,trial:true,progress:true,pattern:{observed:true},feel:{observed:true}},
    visual:{legacy:null,strict:null,reason:'ended-before-frame'},long:{error:'long'}
  })]]))
  const r=summarize(x,2)
  assert.equal(r.totals.auto.flags.trial.yes,1)
  assert.equal(r.totals.auto.flags.longWin.unknown,2)
  assert.equal(r.totals.auto.flags.jointProgress.unknown,2)
  assert.equal(r.differences.original_lockPlay.table.longGain.unknown,2)
  assert.throws(()=>summarize(x,3))
  x.auto.reverse();assert.throws(()=>summarize(x,2))
})
test('伪造胜利、夹带任意错误文字与未知评分口径均拒绝',()=>{
  const a=allocation().groups[0].original
  assert.throws(()=>evidence(1,a,{visual:{reason:'untrusted text'}}))
  const long={frames:120,score:4,status:'won',win:true,reset:true,clock:true,verified:true,replay:true,idleWin:false,nonzero:40,paints:2,gain:true,lead:4}
  assert.throws(()=>evidence(1,a,{long}))
  assert.throws(()=>failure(1,'original','arbitrary'))
})


test('首轮缺证保留，导航只改用公开的单个关闭格编号',()=>{
  const old=bytes(join(here,'strategies-v0.mjs')).toString(),next=bytes(join(here,'strategies.mjs')).toString()
  assert.equal(old.replace('s.closed?.includes(i)','s.closed===i'),next)
  const a=JSON.parse(bytes(join(here,'aggregate-d7fda8ba52d40f56.json')))
  assert.equal(a.method.source.W.strategies,sha(old))
  assert.equal(a.dispatch.invalid,3)
  for(const k of modes)assert.equal(a.totals[k].flags.longGain.unknown,1)
})

test('候选承诺、方法摘要、各分母与配对计数闭合；仅发布有限枚举的聚合',()=>{
  const name='aggregate-c31e5432352fb38c.json'
  const src=bytes(join(here,name))
  assert.equal(sha(src),'c31e5432352fb38ca3de4ad2ae709c0464cbcb1515f689c29925da5b69f47844')
  const r=JSON.parse(src),decl=bytes(join(here,r.candidate.name))
  assert.equal(sha(decl),r.candidate.digest)
  const {digest,...declared}=JSON.parse(decl)
  assert.equal(sha(canon(declared)),digest)
  assert.equal(r.candidateDigest,digest)
  assert.equal(declared.pool.count,3341)
  assert.equal(Object.keys(declared.files).length,98)
  for(const [p,v] of Object.entries(declared.files)){
    assert.ok(publicPath(p)&&/^[a-f0-9]{64}$/.test(v.hash))
    assert.ok(v.imports.every(k=>declared.files[k]))
  }
  assert.equal(sha(canon(r.method.source)),r.method.methodDigest)
  for(const [group,files] of Object.entries(r.method.source))for(const [file,h] of Object.entries(files)){
    assert.match(file,/^[a-z-]+$/)
    assert.equal(sha(bytes(join(here,group==='V'?'../paired-protocol':'.',file+'.mjs'))),h)
  }
  assert.ok(r.stableSource&&!r.formal&&!r.host.reuse)
  assert.deepEqual(r.dispatch,{scheduled:75,completed:75,invalid:0,interrupted:0,notDispatched:0})
  function safe(o){
    if(!o||typeof o!=='object')return
    for(const [k,v] of Object.entries(o)){
      assert.ok(!['ids','id','title','config','engine','seed','frames','snap','tape','steps','observations','link','order','keys','ticket','command'].includes(k),k)
      safe(v)
    }
  }
  safe(r)
  const sum=v=>Object.values(v).reduce((a,b)=>a+b,0)
  for(const k of modes){
    const t=r.totals[k]
    assert.equal(t.n,25);assert.equal(t.humanUnknown,25)
    assert.ok(t.roles.every(v=>sum(v)===25))
    assert.ok(Object.values(t.flags).every(v=>sum(v)===25))
    for(const table of [t.legacy_strict,t.short_long_gain,t.short_long_win,t.reasons,t.longReason])assert.equal(sum(table),25)
    assert.equal(t.flags.longWin.yes+t.flags.longLost.yes+t.flags.longOpen.yes,25)
    assert.equal(t.flags.longVerified.yes,25)
  }
  for(const v of Object.values(r.differences))assert.ok(Object.values(v.table).every(m=>sum(m)===25))
})
