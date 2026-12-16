// One-time audit of a local batch. Read only task files, never access user account material.
// Excluded from portable package because the files it verifies are not distributed.
import {readFileSync,existsSync,statSync,writeFileSync} from 'node:fs'
import {parse,model,hash} from './normalize.mjs'
import assert from 'node:assert/strict'
const at=f=>new URL(f,import.meta.url),read=f=>readFileSync(at(f),'utf8'),data=f=>JSON.parse(read(f))
const summaries=data('summary.json'),groups=data('groups.json'),questions=data('questions.json'),points=data('actions.json')
const baseline=data('quota-only.json')
const jobs=summaries.receipts.map(r=>r.job)
const list=['choice-review','gap-triage','move-window','stock-time',...jobs,'image-panel','source-match','choice-test-1','choice-test-2','choice-test-3','interpretation-audit','interpretation-audit-r2']
const excluded={'gap-triage':'解析未取到答案，未采纳','move-window':'超时，另开精简题','stock-time':'超时，另开精简题','interpretation-audit':'连接资格服务未成功，未进入模型执行'}
const src='../../.local/antigravity-neon/desk/',out=[]
const checked=new Set(),allRefs=data('snapshot.json')
const docs=new Map(allRefs.links.map(v=>[v.id,v])),parts=data('proposals.json')
const jobInfo={},report={}
for(const job of list){
 const f=s=>src+job+'/'+s
 const config=data(f('quota.json'))
 assert.equal(config.useG1Credits,false)
 assert.deepEqual(config.permissions.deny,baseline.permissions.deny.filter(x=>!(job==='image-panel'&&x==='read_file(*)')))
 const newer=job!=='choice-review',excludedJob=Object.hasOwn(excluded,job)
 const receipt=newer?(excludedJob?'progress.json':'receipt.json'):'reply.json'
 const prompt=read(f('prompt.txt'))
 const note=data(f(receipt))
 const runTime=newer?note.duration:note.duration_seconds
 assert(Number.isFinite(runTime)&&runTime>0)
 const end=Math.round(statSync(at(f(receipt))).mtimeMs),start=end-Math.round(runTime*1000)
 const result={job,quotaFallback:false,source:job==='image-panel'?'five-local-game-captures':'text-only',included:!excludedJob,requested:model,effective:note.actual||null,seconds:runTime,finishedUtc:new Date(end).toISOString(),promptSha256:hash(prompt)}
 if(excludedJob){
    result.why=excluded[job]
    assert(!existsSync(at(f('receipt.json'))))
 }else{
    assert.equal(note.status,'SUCCESS')
    const raw=read(f('answer.txt')),o=parse(raw)
    result.answerSha256=hash(raw)
    if(newer){
       assert.equal(note.credits,false)
       assert.equal(note.model,model);assert.equal(note.actual,model)
       assert.equal(note.exit,0);assert.equal(note.mode,'request-review')
       assert.equal(note.task,job)
       assert.deepEqual(note.toolCounts,job==='image-panel'?{read_file:5}:{})
    }else{
       assert(note.num_turns===1&&o.decision?.length&&o.risks?.length)
       result.provenance='CLI invocation specified the requested model. Plain JSON has no init.model field.'
    }
    if(jobs.includes(job)){
       const a=summaries.receipts.find(r=>r.job===job)
       assert.equal(a.requestHash,result.promptSha256)
       assert.equal(a.answerHash,result.answerSha256)
    }
    if(job.startsWith('choice-test-')){
       const requested=JSON.parse(prompt.trim().split('\n').at(-1))
       assert.equal(o.checks.length,25)
       assert.deepEqual(o.checks.map(v=>v[0]).sort((a,b)=>a-b),requested.map(v=>v[0]).sort((a,b)=>a-b))
       for(const [n,a,b] of o.checks){
         assert(!checked.has(n)&&questions[n]&&points[n]&&a&&b&&a!==b)
         checked.add(n)
       }
    }
    if(job==='image-panel'){
       assert.equal(o.seen,true);assert.equal(o.frames.length,5)
       result.frameSha256=o.frames.map(({file,anchors},i)=>{
          assert.equal(file,'0'+(i+1)+'.jpg');assert(anchors.length>=2)
          return hash(readFileSync(at(f(file))))
       })
       report.game={judged:5,files:result.frameSha256,actions:['血条、得分与冷却文字增加局部底色','横屏血条和桌面提示避让机体','机库按实际遮挡描出当前部件，可关闭','去对战入口提高对比度'],held:['画面整体压暗','为所有小单位增加血条','把静态截图当作操作手感或帧率证据']}
    }
    if(job==='source-match'){
       assert.equal(o.candidates.length,3);assert.equal(o.reject.length,3)
       const list=[...o.candidates,...o.reject]
       for(const x of list)assert(Object.hasOwn(parts,x.key)&&docs.has(x.doc))
       const decisions={
       'transfer/d-recover':['probe','借用耗尽后延迟恢复和重新解锁的条件，按固定时间戳独立试算。'],
       'regimes/reg-echo':['separate-test','相邻两次输入的间隔与单次输入相对拍点的误差不同。保留边界思路，拒绝将结果互认。'],
       'regimes/reg-generation':['separate-test','重开时拒绝上一局的迟到回应是通用测试。提案未定义异步结算，不能据此计入玩法覆盖。'],
       'transfer/d-glide':['reject','滑翔转向与贴近水流提速由不同条件触发。'],
       'horizons/trust':['reject','一次查验信号不代表跨章节信任、证据与去重。'],
       'growth/queue':['reject','直接购买设施不代表有跨级奖励队列、暂停与选项保留。']}
       report.sourceReview=list.map(x=>{const d=decisions[x.doc];assert(d);return {proposal:x.key,source:x.doc,repo:docs.get(x.doc).repo,decision:d[0],reason:d[1]}})
    }
    if(job==='interpretation-audit-r2'){
       assert.equal(o.read,27)
       assert(Array.isArray(o.issues)&&o.issues.length<=5)
       assert.equal(hash(prompt),hash(read(src+'interpretation-audit/prompt.txt')))
       for(const item of o.issues)assert([1,2].includes(item.pick)&&questions[item.n]&&typeof item.risk==='string'&&typeof item.rewrite==='string')
       report.language={read:o.read,concerns:o.issues.map(v=>[v.n,v.pick])}
    }
 }
 jobInfo[job]={start,end}
 out.push(result)
}
assert.equal(checked.size,75)
const total=items=>Math.round(items.reduce((s,r)=>s+r.seconds,0)*1000)/1000
const success=out.filter(r=>r.included),p=out.filter(r=>jobs.includes(r.job)),batch=p.map(r=>jobInfo[r.job])
const windowSeconds=(Math.max(...batch.map(r=>r.end))-Math.min(...batch.map(r=>r.start)))/1000
const ledger={version:1,scale:'Internal only. Counts include attempts. Time windows are estimated from local file timestamps, not a billing meter.',attempted:out.length,acceptedResponses:success.length,effectiveConfirmed:success.filter(r=>r.effective===model).length,discarded:out.length-success.length,groupSeconds:total(p),groupElapsedSeconds:windowSeconds,acceptedSeconds:total(success),quotaFallback:false,humanObservations:0,...report,jobs:out}
const txt=JSON.stringify(ledger,null,2)+'\n'
assert(!/conversation_id|[a-z]:[\\/]+Users|[\w.-]+@[\w.-]+\.[a-z]{2,}/i.test(txt))
writeFileSync(at('audit.json'),txt)
const {jobs:_,game:__,sourceReview:___,...rest}=ledger
console.log(rest)
