import {read,json,digest,publish} from './input.mjs'
import assert from 'node:assert/strict'
// Independent late diagnostic. Explicit denials are examples. All other
// unproven cases are held out of the possible matches without imputing truth.
const locked=json('dispatch-frame.json')
assert.equal(digest(read('dispatch.mjs')),locked.rule)
const works=new Map(read('works.tsv').trimEnd().split('\n').slice(1).map(l=>l.split('\t')).map(r=>[r[0],r]))
const notes=new Map()
for(const line of read('dispatch.txt').trim().split('\n')){
  const [t,mark,note]=line.split(' ')
  assert.ok(/^[YNU]$/.test(mark)&&note&&!notes.has(t)&&locked.frame.some(x=>x.ticket===t))
  notes.set(t,{mark,note})
}
const all=locked.frame.map(({id,ticket})=>{
 const {mark,note}=notes.get(ticket)||{mark:'?',note:'未充分证明同一操作者分配多名成员的有限行动'}
 const [,head,gate,confidence,grade,why,prior,,warning,alt,,net]=works.get(id)
 const keep=mark==='Y'&&grade!=='core'&&!alt&&!['C','U'].includes(prior)&&!net
 return {ticket,id,head,gate:gate||'none',grade,prior,warning,alt,net,mark,note,keep}
})
const yes=all.filter(x=>x.mark==='Y')
const extra=yes.filter(x=>x.keep)
const count=(rows,key)=>rows.reduce((acc,r)=>{const k=r[key]||'-';acc[k]=(acc[k]||0)+1;return acc},{})
const report=rows=>({count:rows.length,gate:count(rows,'gate'),grade:count(rows,'grade'),prior:count(rows,'prior'),net:count(rows,'net'),noWarning:rows.filter(x=>!x.warning).length})
const stats={frame:digest(locked),notes:digest(read('dispatch.txt')),all:report(all),labels:count(all,'mark'),matched:report(yes),hypotheses:report(extra)}
const save=process.argv[2]==='--lock'
publish('dispatch.tsv',['票号\t记录\t首项\t判定\t规则\t此前强证据复核\t警告\t备选核心\t主表已计\t判读\t说明\t独立线索',...all.map(r=>Object.values(r).join('\t'))].join('\n'),save)
publish('dispatch-stats.json',stats,save)
console.log(stats)
console.log('线索',extra.map(x=>[x.ticket,x.head,x.gate,x.prior,x.warning].join('/')).join(' '))
console.log('无候选',all.filter(x=>x.gate==='none').map(x=>x.ticket+x.mark))
