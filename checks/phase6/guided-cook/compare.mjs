// Default reads this directory's public synthetic results only. No server or product import.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const suffix=process.argv[2]||''
if(suffix&&!/^[a-z][a-z0-9-]{0,23}$/.test(suffix))throw Error('使用本目录简单批次名')
const load=f=>JSON.parse(read(new URL(f,import.meta.url)))
import {cases,caseSHA as hash} from './cases.mjs'
const cli=load('cli-'+(suffix||'current')+'.json')
const dash=suffix?'-'+suffix:''
const web=load('phone'+dash+'/touch.json'),next=load('choice'+dash+'/observed.json')
for(const src of [cli,web,next])assert.equal(src.caseSHA,hash)
const ids=cases.map(c=>c.id)
for(const src of [cli,web])assert.deepEqual(src.results.map(r=>r.id),ids)
assert.deepEqual(next.results.map(r=>r.id),['S3','M2','M7'])
if(!suffix)assert.deepEqual(load('cli-first.json').results,cli.results,'前后两个公开 CLI 观察存在变化')
const drift=[],gaps=[],flags=[],statuses={},notes=[]
const stage=(what,ok)=>{if(!ok)drift.push(what)}
stage('CLI 采集期间文件变化',cli.stable)
stage('网页与 CLI 的 request 文件不同',web.reqStart===web.reqEnd&&web.reqStart===cli.before['studio/forge/request.mjs'])
stage('次答前后两入口不同',[next.start,next.end].every(x=>x.join() === [cli.before['production/authoring/plan.mjs'],web.reqStart].join()))
let found=0,controls=0,centers=0,h44=0,fields=0,exposed=0,follow=0
const norm=s=>s.replace(/\s+/g,'')
for(const [i,c] of cases.entries()){
 const a=cli.results[i],b=web.results[i],id=c.id
 const flag=reason=>flags.push([id,reason])
 if(a.error||b.error){gaps.push([id,a.error||b.error]);continue}
 statuses[a.status]=(statuses[a.status]||0)+1
 if(!a.requestEqual)gaps.push([id,'直接解析字段不同'])
 if(b.raw!==c.text||b.edit!==false)gaps.push([id,'原话或编辑开关变化'])
 const words=[a.question,a.action,...a.focus,...a.options.map(o=>o[1]),...a.limits].filter(Boolean)
 const missing=words.filter(x=>!norm(b.text).includes(norm(x)))
 fields+=words.length;exposed+=words.length-missing.length
 if(!words.length||missing.length)gaps.push([id,'缺字段或无可比内容',missing])
 else found++
 if(b.xOverflow)gaps.push([id,'出现横向滚动'])
 for(const key of b.buttons){
   controls++
   if(key.hit)centers++
   if(key.height>=44)h44++
   if(!key.hit||key.disabled||key.height<44)gaps.push([id,'检查按钮布局',key.name])
 }
 // Review signals. Never equate label matching with a supported game, or a gap with a wrong answer.
 const offered=[a.action,...a.options.map(o=>o[1])].filter(Boolean).join(' ')
 const messages=[a.question,...a.limits,...a.focus,...a.options.map(o=>o[1])].join(' ')
 if(c.intent!=='调度'&&/飞艇|两艇/.test(offered))flag('未要求派艇却获派艇建议')
 if(c.intent==='调度'&&!/飞艇|两艇/.test(offered))flag('明确派艇却丢失该动作')
 if(c.intent==='手作'&&/木板|采木|榨汁|报价/.test(offered))flag('手作被引向其他经营动作')
 if(c.intent==='待问'&&a.confirmationAvailable)flag('意图未分清已可确认')
 if(c.party.startsWith('同机')&&!/同屏|同机|同一台|轮流|一套|同时操作|双人/.test(a.limits.join('')+a.question))flag('同机分工未见触控方式说明')
 if(c.party==='在线同局'&&!/不能实时|无法同步|不支持联机|未支持联机|还不能.*同局/.test(messages))flag('未找到线上能力边界')
 if(c.party==='待问'&&!/同机|各自|各玩|同屏|异地|分别玩/.test(messages))flag('未区分同机、各玩或在线')
 if(c.party==='各玩'&&/一套玩家输入|共同游玩|真人同局/.test(a.limits.join('')))flag('独立分享收到同局限制')
 if(!offered&&!a.focus.length)notes.push(id)
}
for(const item of next.results){
 const c=cases.find(x=>x.id===item.id)
 if(item.error||!item.intact||!item.after||!item.visible){gaps.push([item.id,item.error||item.status||'缺少次答']);continue}
 const a=item.after
 const words=[a.question,a.action,...a.limits,...a.parked,...a.options.map(o=>o.action)].filter(Boolean)
 if(!words.length||!words.every(s=>norm(item.visible).includes(norm(s))))gaps.push([item.id,'次答字段未完全对应'])
 else follow++
 if(c.party==='各玩'&&(a.status==='partial'||item.visible.includes('先试单人版')))flags.push([item.id,'各玩却被当作部分交付'])
}
console.log(JSON.stringify({cli:statuses,firstTextRows:found,firstFieldsCompared:fields,firstFieldsFound:exposed,followTextRows:follow,controls,centers,h44,noActionOrFocus:notes,drift,gaps,reviewSignals:flags},null,2))
if(drift.length||gaps.length)process.exitCode=1

