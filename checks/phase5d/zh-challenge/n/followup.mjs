// Exploratory probes found after the synchronized N build. Kept independent of the predeclared cases.
// --strict signals unresolved cross-sentence ownership. No prototypes or production files are modified.
const {sourceMarks}=await import(process.argv.includes('--stage')?'../../../../.local/zh-challenge/n/extract.mjs':'../../../../library/store-zh/extract.mjs')
const actors=['学徒','旅商','工匠']
const frames=[
  ['异主另句',false,a=>a+'们采集材料、制作道具。你只负责调整市场售价。'],
  ['代入身份',true,a=>'你扮演'+a+'，采集材料、制作道具。你还可以调整市场售价。'],
  ['跨句代入',true,a=>'玩家扮演一名'+a+'。'+a+'采集材料、制作道具。你负责记录产量。'],
  ['旁观市场',false,a=>'查看居民的交易记录。'+a+'采集材料、制作道具。调整市场售价，管理整个市场。'],
  ['观察后切换',true,a=>'查看居民的交易记录。你化身'+a+'采集材料、制作道具。'],
  ['明确自行',false,a=>a+'会自行采集材料、制作道具。玩家只负责结算。']
]
const cases=frames.flatMap(([frame,expected,text])=>actors.map(a=>{
  const sentence=text(a)
  const level=sourceMarks(sentence).find(m=>m.name==='product')?.strength||0
  return {frame,sentence,expected,level,failed:expected?level!==2:level!==0}
}))
const failed=cases.filter(x=>x.failed).length
console.log(JSON.stringify({total:cases.length,failed,cases},null,2))
if(failed&&process.argv.includes('--strict'))process.exitCode=1
