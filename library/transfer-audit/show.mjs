// Offline reader. Read this delivery only, never production or a scoring service.
import {readFileSync} from 'node:fs'
const {samples,stats,probes}=JSON.parse(readFileSync(new URL('./cases.json',import.meta.url),'utf8'))
const kindName={V:'取了另一动作',P:'只取到一部分',T:'题材相邻或更远',G:'无玩法首项',U:'动作不明',
  H:'局部动作可做',adjacent:'标签方向相近','missing-tag':'首项未显出这个标签',unresolved:'标签有歧义'}
const gapName={N:'缺关键环节',H:'局部可做',R:'可以另行指定近似操作',I:'独立组件可演示',U:'不判'}
const args=process.argv.slice(2)
if(args.includes('probes'))console.log(JSON.stringify(probes,null,2))
else if(!args.length){
  console.log('用法    node library/transfer-audit/show.mjs [序号、类别或主题，可填多个]')
  console.log('示例    6 19 29 38 40 66 74 | V | T | cost | consequence | budget | switch | probes')
  console.log(JSON.stringify(stats.groups,null,2))
}else{
  const rows=samples.filter(s=>args.some(k=>k===String(s.ordinal)||k===s.kind||k===s.family||(k==='cost'&&s.explicitTradeoff)))
  if(!rows.length){console.error('没有此筛选项');process.exitCode=1}
  for (const s of rows){
    console.log('\n#'+s.ordinal+'  '+s.stratum+'  '+kindName[s.kind]+'  '+(gapName[s.gap]||'')+'  '+s.ids[0])
    console.log('依据    '+(s.source||s.tags.join(' · ')))
    console.log('假设    '+(s.action||s.anchor||'待问')+(s.explicitTradeoff?'  「'+s.consequence+'」':''))
    console.log('首项    '+(s.offers[0]?s.offers[0]+'  '+s.run.variant+'  〔'+s.run.hint+'〕':'无'))
    if (s.note)console.log('判断    '+s.note)
    if (s.alternative)console.log('另试    '+s.alternative.mode+' '+s.alternative.key+'  '+s.alternative.hint)
  }
}

