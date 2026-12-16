import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {isDeepStrictEqual} from 'node:util'

const args=process.argv.slice(2)
if(args.some(x=>!['--record','--strict','--json'].includes(x)))throw Error('仅支持 --record --strict --json')
const root=new URL('../../../../',import.meta.url)
const files=[
  'production/forge/dispatch/index.mjs','production/forge/deduce/index.mjs',
  'studio/forge/runtime.mjs','studio/forge/finish.mjs','fusion/weave/components.mjs',
  ...['SCOPE.md','run.mjs','stage.mjs','audit.mjs','dispatch.mjs','deduce.mjs','signals.mjs']
    .map(n=>'checks/phase5d/extra-controls/live/'+n)
]
function manifest(){
  return Object.fromEntries(files.map(f=>[f,createHash('sha256').update(readFileSync(new URL(f,root))).digest('hex')]))
}
const begin=Date.now()
const before=manifest()
const {run}=await import('./audit.mjs')
const result=run()
if(!isDeepStrictEqual(before,manifest())){
  console.error('检查期间公开代码变更，本次不出结论。')
  process.exit(2)
}
const samples={...result,sha256:before,started:new Date(begin).toISOString(),elapsedMs:Date.now()-begin,node:process.version}
const json=JSON.stringify(samples,null,2)+'\n'
if(args.includes('--record')){
  const name='public-'+samples.started.replace(/[-:.]/g,'')+'.json'
  writeFileSync(new URL(name,import.meta.url),json,{flag:'wx'})
  console.error('已记录 '+name)
}
if(args.includes('--json'))process.stdout.write(json)
else {
  console.table(samples.groups.map(g=>({
    type:g.engine+'.'+g.pattern,n:g.n,...g.passes,held:g.observed.held.won,repeat:g.observed.repeat.won,
    rotate:g.observed.rotate.won,convoy:g.observed.convoy?.won??'-',
    errors:g.diagnosticExceptions.length
  })))
  for(const g of samples.groups){
    for(const [label,lines] of Object.entries({阻断:g.blocking,优先:g.priority,复核:g.review,观察:g.notes})){
      for(const s of lines)console.log(g.engine+'.'+g.pattern,label,s)
    }
    if(g.diagnosticExceptions.length)console.log('首个异常',JSON.stringify(g.diagnosticExceptions[0]))
    console.log(g.engine+'.'+g.pattern,JSON.stringify(g.details))
  }
  for(const issue of samples.extra.issues)console.log('操作复核',issue)
  console.log('固定循环补充',JSON.stringify(samples.extra.convoySensitivity))
  console.log('仅公开合成诊断',samples.denominator,'局，用时毫秒',samples.elapsedMs)
}
const blocks=samples.groups.some(g=>g.blocking.length||g.review.length)
const warnings=samples.groups.some(g=>g.priority.length)||samples.extra.issues.length
if(blocks||args.includes('--strict')&&warnings)process.exitCode=1

