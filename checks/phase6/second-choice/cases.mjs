import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const file=f=>new URL(f,import.meta.url)
const read=f=>JSON.parse(readFileSync(file(f),'utf8'))
const {rows}=read('evidence.json')
const notes=readFileSync(file('notes.txt'),'utf8').trim().split(/\r?\n/)
assert.equal(rows.length,notes.length)
const counts={},groups={}
const doc=['# 逐例核对 · 44 组','',
'这里的判断是基于公开简介和实际操作的人工语义推断，未征询玩家。顺序按抽样固定，每条结论只针对这一种借法。目录中没有可用简介的槽位，仅依标签或规则线索讨论局限。来源和动作的原始字段见 [逐帧记录](evidence.json)，本页不摘录商店原文。',
'','字母依次代表玩法、画面、手感的作品来源。首次推荐是第 1 种分工。后四例是翻页后才看到的推荐。演示读数是各分支自身短操作的结果，跨玩法读数没有共同单位，不能相除。仅相同动作的同输入轨迹可直接比较。','']
const esc=t=>t.replaceAll('|','／')
for(const [i,r] of rows.entries()){
  const [tag,why]=notes[i].split(' ')
  const k=r.action?r.from===r.to?'同序':'换序':'动作相同'
  assert.equal(r.action,tag!=='同招')
  assert.ok(['可选','贴近','慎推','同招'].includes(tag)&&why.length>=12)
  counts[tag]=(counts[tag]||0)+1
  const g=groups[k]??={}
  g[tag]=(g[tag]||0)+1
  const {a,b}=r
  const label=p=>p.owner+(p.summary?'（有简介）':'（标签或线索）')
  const source=a.ids[0]===b.ids[0]?label(a):label(a)+' → '+label(b)
  const pair=a.key+' → '+b.key
  const same=r.identical?'完整配置和状态轨迹相同':r.traceEqual?'有不同设置，本段状态轨迹相同':r.action?'操作分支变化':'同一操作，设置及轨迹变化'
  const demo=x=>x.demo.name+'，'+x.demo.end
  doc.push('## '+String(i+1).padStart(2,'0')+' · '+k+' · '+tag+' · '+esc(source),'',
    '- 挑选顺序为 '+r.bag.map((n,j)=>'ABC'[j]+'《'+esc(n)+'》').join('、')+'。第 '+(r.beforeIndex+1)+' 种 '+r.from+' → '+r.to+'。',
    '- '+a.scope+' → '+b.scope+'。'+a.contract.verb+' → '+b.contract.verb+'。',
    '- '+pair+'。'+same+'。'+(r.viaEditor?'先进入动作页，页内“当前选择”为 '+r.editorDefault+'。':'直接预览另一分工。'),
    '- 演示读数为 '+demo(a)+' → '+demo(b)+'。',
    '- 建议入口写“'+r.card.title+'”。'+r.card.roles+'。'+(r.card.trade?r.card.trade+'。':''),
    '- 推断 · '+why,'')
}
const out=doc.join('\n')
if(process.argv.includes('--new'))writeFileSync(file('CASES.md'),out,{flag:'wx'})
else assert.equal(readFileSync(file('CASES.md'),'utf8'),out)
console.log({counts,groups})

