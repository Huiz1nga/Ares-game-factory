import {proposalFor} from './experiment-note.mjs'
import {placesFor} from './places.mjs'
import {decisionFor} from './decision.mjs'
import {decisionScope} from './intent.mjs'
import {firstStep} from './controls.mjs'
import {goalsFor} from '../../production/goals/index.mjs'
import {checksFor} from '../../research/opensource/authoring/index.mjs'
import {checksFor as trialChecks,transferFor as trialTransfers} from '../../research/opensource/prototypes/cards.mjs'
import {transferFor} from '../../research/opensource/transfer/index.mjs'
import {checksFor as extraChecks,transferFor as extraTransfers} from '../../research/opensource/horizons/index.mjs'
import {roles,compact,describe,label} from './all.mjs'
import {controlScheme} from './host-player.mjs'
import {transferFor as deviceTests} from '../../research/opensource/verified-search/combined/index.mjs'
import {responseFor,artFor} from '../../fusion/weave/evidence.mjs'
import {makeDemo} from './lens/index.mjs'
const clean=s=>String(s??'').replace(/[\r\n]+/gu,' ').replaceAll('<','&lt;').replaceAll('>','&gt;').replace(/[\\*_\[\]`]/gu,'\\$&')
function link(url){
  try{
    const target=new URL(url)
    if(target.protocol!=='https:')return ''
    return '<'+target.href.replaceAll('>','%3E')+'>'
  }catch{return ''}
}
export function productionNote(p){
  if(!p?.config||p.status!=='ready')throw Error('先确定三项参考。')
  const c=p.config,demo=makeDemo(c),initial=transferFor(c)
  const cards=[...trialTransfers(c),...(initial.length?initial:[...extraTransfers(c),...proposalFor(c)])]
  const lines=['# '+clean(p.title)+' · 制作单','',clean(p.summary),'',
    '这是一局原创网页短游戏。引用作品名用于说明参考方向，下载文件使用造场自己的玩法与画面。','',
    '## 这局怎么玩','',clean(controlScheme(c)[1])+'。目标 '+c.target+' 分，'+
    ({easy:'轻松',normal:'标准',hard:'挑战'})[c.difficulty]+'难度，路线 '+c.seed+'。','']
  if(c.composition)lines.push('本次指定背景为'+(c.composition==='waterwheel'?'水墨溪流与水车':'霓虹街区与高架站')+'。背景构图不改变操作、判定与目标。','')
  if(c.challenge){
    const goal=goalsFor(c)
    lines.push('进阶目标 '+clean(goal.title)+' · '+clean(goal.description),'')
  }
  const decision=decisionFor(c),first=firstStep(c),retention=decisionScope(p.rows[0],p.selections[0])
  if(first)lines.push(clean(first),'')
  if(decision)lines.push('### '+clean(decision.prompt),'',clean(decision.move+' '+decision.cost),'','还可以试试 '+clean(decision.alternative),'')
  lines.push('## 三款参考的取舍','',clean(retention.title+' · '+retention.why+' '+retention.loss),'')
  for(const [i,v] of p.selections.entries()){
    const row=p.rows[i],source=link(v.source||row.source)
    const why=v.mode==='custom'?'由你指定，未从原作推断':v.proof?.decision==='confirm'?'有待确认的联想':v.mode==='dossier'?'编辑档案':'可追溯的局部线索'
    lines.push('### '+roles[i]+' · '+clean(row.title),'',
      '- '+why+'。'+(v.mode==='custom'?'':clean(v.origin)+' · '+clean(v.cues?.join('、')||v.reason)),
      '- 应用「'+clean(label(v,i))+'」 · '+clean(i===2?responseFor(c):i===1?artFor(v):describe(v,i)))
    if(v.scenery)lines.push('- 环境文字依据 · '+clean(v.scenery.cue)+' '+link(v.scenery.source))
    if(i===1&&placesFor(c))lines.push('- 造场远景 · '+clean(placesFor(c).summary))
    if(v.grade)lines.push('- 截图取色 '+v.grade.slice(0,3).join(' · ')+'。原图未打进作品。')
    const limits=[v.proof?.note,v.limit,i===0?p.boundary:''].filter(Boolean)
    if(limits.length)lines.push('- 取舍 · '+clean([...new Set(limits)].join(' ')))
    if(source)lines.push('- 参考资料 '+source)
    lines.push('')
  }
  lines.push('## 复验方法','',
    '1. 从初始状态操作并完成目标。重开后核对局面、资源与路线。原地等待不能获胜。',
    '2. 在工作台打开「对比两版」。'+clean(demo.guide)+' 先换手感，再单独换画面，记录差异与相同之处。',
    '3. 在触屏和键盘各试一局，断网打开导出的 HTML，确认目标和操作一致。','',
    '## 改版后再试','',
    '以下是本局的检查建议，须实际操作后再判断结果。每项都从原版开始。','')
  const special=extraChecks(c),tests=[...trialChecks(c),...(special.length?special:checksFor(c))]
  for(const check of new Set([tests[0],tests.at(-1)].filter(Boolean))){
    lines.push('### '+clean(check.name),'',clean(check.do),'',
      '- 预期 · '+clean(check.expect),'- 注意 · '+clean(check.limit),'- 方法参考 '+link(check.source),'')
  }
  lines.push('## 供下一版试验的建议','',
    '下面的设计与测试方法来自开源实现调研。这些建议尚未自动应用到本局，取舍由制作人决定。','')
  for(const [i,card] of cards.entries()){
    lines.push('### '+(i+1)+' · '+clean(card.title),'',clean(card.action),'',
      '- 怎么查 · '+clean(card.test),'- 适用边界 · '+clean(card.limit),
      '- 来源 '+card.sources.map(link).filter(Boolean).join(' · '),'')
  }
  const deviceRows=new Map()
  for(const [device,label] of [['touch','触屏'],['keyboard','键盘']]){
    const one=deviceTests(c,device)[0]
    if(!one)continue
    const prior=deviceRows.get(one.title)
    if(prior)prior.labels.push(label)
    else deviceRows.set(one.title,{one,labels:[label]})
  }
  if(deviceRows.size)lines.push('## 换设备时重点检查','',
    '以下是可试验的改法。所列参数来自研究建议，实际配置见文末。','')
  for(const {one,labels} of deviceRows.values()){
    lines.push('### '+labels.join('和')+' · '+clean(one.title),'',clean(one.action),'',
      '- 测试建议 · '+clean(one.test),'- 适用边界 · '+clean(one.limit),
      '- 方法出处 '+one.sources.map(link).filter(Boolean).join(' · '),'')
  }
  lines.push('## 复现参数','',
    '工作台可直接导入另存的配方 JSON。下面附上这局的原始选项及实际执行参数，供制作者核对。','',
    '```json',JSON.stringify({...compact(p),applied:c},null,2),'```','')
  return lines.join('\n')
}
