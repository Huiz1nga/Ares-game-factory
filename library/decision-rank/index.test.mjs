import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as entry from './index.mjs'
import {assess} from './rank.mjs'
import {frozen,readJson} from './frame.mjs'
import {get} from '../role-match/source.mjs'
import {storeText} from '../role-match/language.mjs'
import {readFileSync} from 'node:fs'
const {recommend}=entry
const offer=(key,extra={})=>{
 const [engine,pattern]=key.split('.')
 return {key,engine,pattern,proof:{decision:'pass'},confidence:'partial',mode:'rule',...extra}
}
const example=(extra={})=>({genre:'塔防',play:['塔防','路径防守'],summary:'你需要布置防御塔，守护道路并抵御波次。',
 available:[[offer('idle.sweep'),offer('tactics.pulse')]],...extra})
const fixed=frozen(),proposals=fixed.filter(x=>x.suggestion)
const deepFreeze=v=>{
 if(v&&typeof v==='object'&&!Object.isFrozen(v)){
   Object.freeze(v)
   for(const x of Object.values(v))deepFreeze(x)
 }
 return v
}
test('单独入口只给建议，不接触答案、选择器或生产排序',()=>{
 assert.deepEqual(Object.keys(entry),['recommend'])
 const row=deepFreeze(example())
 const s=recommend(row)
 assert.deepEqual(Object.keys(s).sort(),['after','before','confidence','why'])
 assert.equal(s.before,'idle.sweep')
 assert.equal(s.after,'tactics.pulse')
 assert.match(s.why,/防线|防御塔/)
 assert.deepEqual(s,recommend(row))
 const changed=example({id:'arbitrary',title:'与决策无关',aliases:['任意字符串']})
 changed.available[0][0].priority=99999
 changed.available[0][1].priority=-50
 assert.deepEqual(s,recommend(changed))
})
test('没有有效对比对象、首项未通过、同键重复、未知引擎均保持原选',()=>{
 for(const row of [undefined,null,{},example({available:null}),example({available:[[]]}),
    example({available:[[offer('idle.sweep')]]}),example({available:[[offer('bad.switch'),offer('tactics.pulse')]]}),
    example({available:[[offer('idle.sweep'),offer('tactics.pulse'),offer('tactics.pulse')]]}),
    example({available:[[offer('idle.sweep'),offer('tactics.pulse',{engine:'jump'})]]})])
    assert.equal(recommend(row),null)
 for(const i of [0,1])for(const decision of ['veto','confirm','unknown',undefined]){
    const r=example()
    r.available[0][i].proof={decision}
    assert.equal(recommend(r),null)
 }
})
test('保护文案编辑、主动选择、配方、定制或补答的输入',()=>{
 for(const k of ['answer','choice','choices','selected','selectedKey','recipe','editorial','selection'])
    assert.equal(recommend(example({[k]:'idle.sweep'})),null,k)
 for(const override of [{mode:'dossier'},{mode:'custom'},{confidence:'editorial'},{confidence:'manual'},
    {key:'?tactics.pulse'},{rule:'author-answer'},{rule:'manual-choice'}]){
    const r=example()
    r.available[0].push(offer('drive.sweep',override))
    assert.equal(recommend(r),null)
 }
})
test('只有标签、错误主语、否定、可选活动、未来宣传、观战与转交一概不推荐',()=>{
 for(const summary of ['', '体验自动增产游戏。','布置防线是一种幻想。','你不需要布置防御塔，守护道路。',
 '你不会布置防御塔，守护道路。','你不能布置防御塔，守护道路。','你可以在支线中布置防御塔，守护道路。',
 '更新计划里你将布置防御塔，守护道路。','你观看同伴布置防御塔，守护道路。',
 '敌人在道路上布置防御塔，你要设法逃生。','你会看到城墙上的居民布置防御塔，守护道路。',
 '你所扮演的解说员讲述对手如何布置防御塔，守护道路。','你需要把建造防御塔的任务交给其他人，守护道路。',
 '你负责木材运输，村民沿道路布置防御塔。','你在游戏中看到《布置防御塔守护道路》的预告。',
 'The enemy will place towers to protect the road.','You can also place towers to protect a path.'])
 assert.equal(recommend(example({summary})),null,summary)
})
test('已知旧动作、同类关联、冲突主线及并列强候选不抢位',()=>{
 const s=example().summary
 assert.equal(recommend(example({summary:'你管理一家自动生产矿石的工厂。'+s})),null)
 assert.equal(recommend(example({genre:'第一人称',play:['第一人称','塔防']})),null)
 assert.equal(recommend(example({available:[[offer('tactics.sweep'),offer('tactics.pulse')]]})),null)
 const both=example({genre:'塔防',play:['商店经营'],summary:s+'你可以制作商品并出售给店里的顾客。',
  available:[[offer('idle.sweep'),offer('tactics.pulse'),offer('workshop.switch')]]})
 assert.equal(assess(both).reason,'multiple-decisions')
})
test('全库条件不变，多候选倒转尾部、冻结入参和重跑仍确定',()=>{
 assert.equal(fixed.length,3341)
 assert.ok(proposals.length)
 const stats=readJson('summary.json')
 assert.equal(Object.keys(stats.engines).length,23)
 for(const x of fixed){
    const r=deepFreeze(x.row)
    assert.deepEqual(recommend(r),x.suggestion)
    if(!x.suggestion)continue
    const selected=x.offers.find(v=>v.key===x.suggestion.after)
    assert.ok(!r.editorial&&x.offers.every(v=>v.mode==='rule'))
    assert.equal(selected.proof.decision,'pass')
    assert.equal(recommend({...r,selectedKey:x.suggestion.before}),null)
    assert.equal(recommend({...r,tags:['无效来源']}),null)
    const shuffled={...r,available:[[selected,...x.offers.filter(v=>v.key!==selected.key)]]}
    assert.equal(recommend(shuffled),null)
 }
})
test('真实建议逐项回原始材料核对哈希与动作坐标',context=>{
 for(const x of proposals){
    const i=x.offers.findIndex(v=>v.key===x.suggestion.after)
    const w=x.scores[i].witness
    const source=w.field==='summary'?null:get(x.r,w.field)
    if(!source&&w.field!=='summary')return context.skip('当前环境缺少可核验的原始商店缓存。严格验证请执行 verify.mjs --sources')
    if(source)assert.equal(source.digest,w.digest)
    const t=w.field==='summary'?x.r.summary:storeText(source)
    for(const [a,n] of [[w.at,w.size],w.constraint,w.objective,...w.context||[],...w.inputs||[]].filter(Boolean))
       assert.ok(Number.isInteger(a)&&Number.isInteger(n)&&a>=0&&n>0&&a+n<=t.length&&t.slice(a,a+n).trim())
 }
})
test('提取动作错位、来源摘要串换或原判断降级即放弃',()=>{
 for(const x of proposals){
    const i=x.offers.findIndex(v=>v.key===x.suggestion.after)
    const changed=structuredClone(x.row)
    const v=changed.available[0][i]
    if(v.store)v.store.digest='0'.repeat(64)
    else if(v.archive)v.archive.at++
    else v.proof.decision='confirm'
    assert.equal(recommend(changed),null)
    if(v.engine==='deduce'||v.engine==='dispatch'){
       const damaged=structuredClone(x.row)
       damaged.available[0][i].witness.actionAt++
       assert.equal(recommend(damaged),null)
    }
 }
})
test('入口依赖只用相对静态模块，不加载复读结果或生产目录',()=>{
 const seen=new Set()
 function scan(url){
   if(seen.has(url.href))return
   seen.add(url.href)
   const code=readFileSync(url,'utf8')
   assert.doesNotMatch(code,/\bfetch\s*\(|\bimport\s*\(|\beval\s*\(/)
   for(const [,path] of code.matchAll(/(?:^|\n)\s*(?:import\s+|(?:import|export)\s+(?:\{[^}]*\}|\*|\w+)\s*from\s*)['"]([^'"]+)['"]/g)){
     assert.match(path,/^\.\.?\//)
     assert.doesNotMatch(path,/fusion|\.\/(?:frame|audit|review|trail|reading)\./)
     scan(new URL(path,url))
   }
 }
 scan(new URL('index.mjs',import.meta.url))
 assert.ok(seen.size>4)
})
