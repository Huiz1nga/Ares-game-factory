import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {isDeepStrictEqual} from 'node:util'
import {demonstrate,samples} from './examples.mjs'
import {listGuides,measure} from './index.mjs'

const args=process.argv.slice(2)
const runs=samples()
if(args.length===2&&['--case','--input'].includes(args[0])&&/^\d+$/.test(args[1])&&runs[+args[1]]){
  const {config,inputs,report}=demonstrate(runs[+args[1]])
  console.log(JSON.stringify(args[0]==='--case'?{config,inputs,report}:{config,inputs},null,2))
}else if(!args.length||args.length===1&&['--record','--verify'].includes(args[0])){
  const hash=path=>createHash('sha256').update(readFileSync(new URL(path,import.meta.url),'utf8').replaceAll('\r\n','\n')).digest('hex')
  const engines=[...new Set(listGuides().map(g=>g.engine))]
  const deps=['index.mjs','examples.mjs','guide.mjs','matrix.mjs','../signals.mjs',
    '../../../../studio/forge/runtime.mjs','../../../../studio/forge/finish.mjs',
    '../../../../production/goals/index.mjs','../../../../fusion/weave/components.mjs',
    ...engines.map(k=>'../../../../production/forge/'+k+'/index.mjs')]
  const fingerprints=()=>Object.fromEntries(deps.map(k=>[k,hash(k)]))
  const sources=fingerprints()
  const rows=runs.map((c,index)=>{
    const {inputs,report:r}=demonstrate(c)
    const active=r.active,idle=r.idle
    const frame=e=>e?.frame??null
    if(args[0]==='--verify'&&!isDeepStrictEqual(r,measure(c,inputs)))throw Error('流式与整段回放不同 #'+index)
    return {index,config:c,relation:r.relation,firstInput:frame(active.firstInput),feedback:frame(active.firstFeedback),
      point:frame(active.firstPoint),win:frame(active.win),loss:frame(active.loss),
      idleFeedback:frame(idle.firstFeedback),idlePoint:frame(idle.firstPoint),idleWin:frame(idle.win),idleLoss:frame(idle.loss),
      change:active.firstFeedback?.change??null,clockTicks:[active.ticks,idle.ticks],
      inputSHA256:createHash('sha256').update(JSON.stringify(inputs)).digest('hex')}
  })
  if(!isDeepStrictEqual(sources,fingerprints()))throw Error('测量期间依赖发生变更，放弃本次记录')
  const count=pred=>rows.filter(pred).length
  const totals={runs:rows.length,branches:new Set(rows.filter(r=>r.feedback).map(r=>r.config.engine+'.'+r.config.pattern)).size,
    ...Object.fromEntries(['firstInput','feedback','point','win','loss','idleFeedback','idlePoint','idleWin','idleLoss'].map(k=>[k,count(r=>r[k]!=null)])),
    ...Object.fromEntries(['same-tick','feedback-first','feedback-only','point-first','point-only','unobserved'].map(k=>[k,count(r=>r.relation===k)]))}
  const data={format:'first-feedback/demo-1',frameRate:60,framesPerRun:600,clock:'player',sources,totals,rows}
  const output=new URL('./evidence.json',import.meta.url)
  if(args[0]==='--record')writeFileSync(output,JSON.stringify(data,null,2)+'\n',{flag:'wx'})
  if(args[0]==='--verify'){
    const saved=JSON.parse(readFileSync(output,'utf8'))
    if(!isDeepStrictEqual(data,saved)){
      console.error('来源变动',Object.keys(sources).filter(k=>sources[k]!==saved.sources[k]))
      console.error('结果变动',rows.filter((r,i)=>!isDeepStrictEqual(saved.rows[i],r)).map(r=>r.index))
      throw Error('与已存记录不一致。保留原件，请核对来源与结果。')
    }
    console.log(rows.length+' 组流式和整段输入一致，来源与已存结果匹配')
  }
  console.log(JSON.stringify(totals))
  console.table(rows.filter(r=>!r.feedback).map(({index,config,firstInput,loss})=>({index,engine:config.engine,pattern:config.pattern,firstInput,loss})))
}else throw Error('用法：matrix.mjs [--case N | --input N | --record | --verify]')
