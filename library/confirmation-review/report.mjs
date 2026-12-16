import {get,read,hash,once,reg} from './shared.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const snapshot=get('frozen.json'), lock=get('seal.json'), probes=get('probes.json')
assert.equal(hash(snapshot),lock.sha256)
assert.equal(probes.batch,lock.sha256)
const notes=read('judgments.txt').trim().split('\n'), prior=read('prior.txt').trim().split('\n')
const rows=snapshot.entries.map((x,i)=>{
  const [tag,votes,loss,decision,reason,next]=notes[i].split(' ')
  const [tag2,...cue]=prior[i].split(' ')
  assert.ok(tag===x.ticket&&tag===tag2&&reason&&next)
  assert.ok(/^[MPX]+$/.test(votes)&&votes.length===x.branches.length)
  assert.ok(['Y','B','N','F'].includes(loss)&&['L','O','R'].includes(decision))
  const meaningful=x.branches.filter((b,k)=>votes[k]==='M')
  assert.equal(!!meaningful.length,decision==='L')
  return {...x,cue:cue.join(' '),votes,loss,decision,reason,next,meaningful,
    noMatch:!meaningful.length,opposite:/^X+$/.test(votes)}
})
assert.equal(rows.length,notes.length)
assert.equal(rows.length,prior.length)
const by=(arr,fn)=>arr.filter(fn).length
function aggregate(set){
  const all=set.flatMap(x=>x.branches)
  return {
    n:set.length,choices:all.length,some:by(set,x=>!x.noMatch),none:by(set,x=>x.noMatch),
    allContrary:by(set,x=>x.opposite),groundedChoices:set.flatMap(x=>x.meaningful).length,
    preferenceOnly:by(set,x=>x.decision==='O'),decline:by(set,x=>x.decision==='R'),
    clear:by(set,x=>x.loss==='Y'),genericEnough:by(set,x=>x.loss==='B'),
    insufficient:by(set,x=>x.loss==='N'),incorrect:by(set,x=>x.loss==='F'),
    groundedAndClear:by(set,x=>!x.noMatch&&x.loss==='Y'),sameAsDefault:by(all,b=>b.unchanged)
  }
}
const group=k=>rows.filter(x=>x.ticket.startsWith(k))
const summary={
  seal:hash(snapshot),judgmentHash:hash(notes),priorHash:hash(prior),probeHash:hash(probes),
  byCell:Object.fromEntries(snapshot.groups.map(({slot,state})=>{
    const sub=rows.filter(x=>x.slot===slot&&x.state===state)
    return [sub[0].ticket.slice(0,2),aggregate(sub)]
  })),
  byRole:reg.roles.map((role,i)=>({role,...aggregate(rows.filter(x=>x.slot===i))})),
  byStatus:Object.fromEntries(reg.states.map(s=>[s,aggregate(rows.filter(x=>x.state===s))])),
  total:aggregate(rows), distinctWorks:new Set(rows.map(x=>x.id)).size,
  accessible:by(rows,x=>x.before.visible),verifiedEnglish:by(rows,x=>x.article),
  customReadyReplay:by(rows.flatMap(x=>x.branches),b=>b.valid&&b.ready&&b.custom&&b.sameIDs&&b.replay&&b.runtime?.initial==='playing'),
  noOpButtons:group('PC').flatMap(x=>x.branches.filter(b=>b.unchanged).map(b=>[x.ticket,b.value])),
  clearsLook:by(group('AC'),x=>x.before.config.look&&x.branches.every(b=>!b.config.look)),
  clearsTempo:by(group('TC'),x=>x.before.config.tempo&&x.branches.every(b=>!b.config.tempo)),
  sameFeelChangesClock:by(probes.rates,x=>hash(x[3])!==hash(x[4])),
  storyMatches:by(probes.story,x=>x[3]),uniqueQuestionTexts:reg.roles.map((_,i)=>new Set(rows.filter(x=>x.slot===i).map(x=>x.menu?.question)).size)
}

const out=['# 90 个槽逐项复核','',
 '票号首字母 P、A、T 分别表示玩法、画面、手感，第二字母 C 表示需确认、M 表示完全缺失。题面前缀在 C 为折叠的“换个思路”，在 M 为展开的“保留原选，回答一题”。这里只展示展开后的问题和说明，省略标题。','',
 'M 表示原作资料支持一个具体局部，P 表示仅是作者偏好或联想，X 表示与线索相反。无 M 表示没有一个选项能对应原选资料。只有每项都是 X 才记为全反。局部可取仍不能计作原选提取或用户满意。','',
 '取舍按作答前的说明评定。说清表示关键牺牲可理解，偏好足够表示没有可靠对应可谈、仅凭偏好声明已能防止误读，未说清表示说明漏掉关键损失，错指表示损失指错对象。建议拒绝针对当前提问的关联主张，作者仍能明确指定无关改编。','',
 '下方逐项给出按钮与生效结果。可按票号在 frozen.json 定位三款组合、来源记录号、默认项、问题、选项、运行摘要和展开后的限制。辅助剧情栏仅用于检验文案是否跨玩法适用。']
for(const x of rows){
 const disposition={L:'可借局部',O:'仅按偏好',R:'应拒绝关联'}[x.decision]
 const loss={Y:'说清',B:'偏好足够',N:'未说清',F:'错指'}[x.loss]
 out.push('','## '+x.ticket+' · '+reg.roles[x.slot]+' · '+(x.state==='confirm'?'需确认':'完全缺失'),'',
   '**资料线索**　'+x.cue,'',
   '**作答前**　'+(x.before.key?x.before.effect:'该槽没有候选，整局阻断。'),'',
   '**'+x.menu.question+'**　'+x.menu.reason,'',
   '| 判断 | 按钮 | 按钮副文 | 编排结果 |'+(x.slot===2?' 剧情对照 |':''),
   '| --- | --- | --- | --- |'+(x.slot===2?' --- |':''))
 x.branches.forEach((b,i)=>out.push('| '+[x.votes[i],b.text,b.detail,b.effect+(b.unchanged?'（与初始配置相同）':''),...(b.story?[b.story.effect]:[])].join(' | ')+' |'))
 out.push('','**'+disposition+'**　'+(x.opposite?'全部选项与资料相反。':x.noMatch?'没有选项具备明确对应。':'有据的选项为「'+x.meaningful.map(b=>b.text).join('」「')+'」。')+'　取舍说明 · '+loss,'',x.reason+' '+x.next)
}
const report=out.join('\n')+'\n'
if(process.argv[2]==='--lock'){
 once('summary.json',summary)
 writeFileSync(new URL('ITEMS.md',import.meta.url),report,{flag:'wx'})
}else{
 assert.equal(hash(summary),hash(get('summary.json')))
 if(process.argv[2]==='--format')writeFileSync(new URL('ITEMS.md',import.meta.url),report)
 else assert.ok(read('ITEMS.md')===report)
}
console.log(summary)
