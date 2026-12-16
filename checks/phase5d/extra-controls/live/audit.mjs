import {isDeepStrictEqual as same} from 'node:util'
import {stage,engines,patterns,difficulties,configs,limit,outcome,play,blind,promiseFor} from './stage.mjs'
import {dispatchCase,checkOrders,branch as orderBranch} from './dispatch.mjs'
import {solveCases,branch as proofBranch} from './deduce.mjs'
import {condition,quickTaps,sensitivity} from './signals.mjs'

const count=(rows,f)=>rows.filter(f).length
const stats=rows=>({
  won:count(rows,x=>x?.status==='won'),lost:count(rows,x=>x?.status==='lost'),
  playing:count(rows,x=>x?.status==='playing'),unobserved:count(rows,x=>!x),
  positive:count(rows,x=>x?.score>0),maxScore:Math.max(0,...rows.map(x=>x?.score??0))
})
const flags=['won','replayed','changedOutcome','recovered','mechanic']
const blindKinds=['idle','held','repeat','rotate']
const signalNames=['current','previewLate','currentLate']
const win=(s,c)=>s.status==='won'&&s.score===c.target
function independentRun(c) {
  const result={config:c,observed:{},issues:[],details:{}}
  const isDispatch=c.engine==='dispatch'
  const rows=result.observed
  function protect(label,fn){
    try{return fn()}catch(e){result.issues.push({label,message:String(e.message).slice(0,220)})}
  }
  for(const kind of isDispatch?[...blindKinds,'convoy']:blindKinds)
    protect(kind,()=>{rows[kind]=outcome(blind(c,kind))})
  const a=protect('main',()=>isDispatch?dispatchCase(c):solveCases(c))
  const b=protect('recovery',()=>isDispatch?dispatchCase(c,{recover:true}):solveCases(c,true))
  if(a){
    rows.main=outcome(a.end)
    result.won=win(a.end,c)
    result.tape=a.tape
    if(!isDispatch)result.first=a.items[0]
    protect('replay',()=>{
      a.g.reset()
      const reset=same(a.g.snapshot(),a.start)
      const replay=play(a.g,a.tape,a.end.tick)
      result.replayed=reset&&same(replay,a.end)
      rows.replayed=outcome(replay)
    })
    for(const [label,keys] of Object.entries({
      noAction:['action'],noHorizontal:['left','right'],noVertical:['up','down']
    })){
      protect(label,()=>{rows[label]=outcome(play(stage(c),a.tape.filter(([,key])=>!keys.includes(key))))})
    }
    for(const pattern of patterns.filter(p=>c.pattern!==p)){
      protect('swap-'+pattern,()=>{rows['swap-'+pattern]=outcome(play(stage({...c,pattern}),a.tape))})
    }
    protect('branch',()=>{
      result.pair=isDispatch?orderBranch(c,a):proofBranch(c)
      result.changedOutcome=result.pair.different
    })
    protect('mechanic',()=>{
      if(isDispatch){
        result.orders=checkOrders(c,a)
        result.mechanic=a.end.misses===0&&a.end.score===c.target
      }else{
        result.mechanic=a.end.errors===0&&a.items.length===c.target&&a.end.score===c.target
      }
    })
  }
  if(b){
    rows.recovery=outcome(b.end)
    result.recovered=win(b.end,c)&&(isDispatch?(c.pattern==='switch'?b.end.recalls>=2:b.end.misses===1):b.end.errors===1)
  }
  if(a&&b)protect('diagnostic',()=>{result.details=condition(c,a,b,dispatchCase)})
  return result
}

const slices=rows=>Object.fromEntries(difficulties.map(k=>{
  const selected=rows.filter(r=>r.config.difficulty===k)
  return [k,{n:selected.length,won:count(selected,r=>r.won),recovered:count(selected,r=>r.recovered),
    changedOutcome:count(selected,r=>r.changedOutcome),
    ...(selected[0].config.engine==='dispatch'?{
      convoy:count(selected,r=>r.observed.convoy?.status==='won'),
      ...(selected[0].config.pattern==='pulse'?Object.fromEntries(signalNames.map(n=>[n,count(selected,r=>r.details[n]?.status==='won')])):{})
    }:{signalCases:selected.reduce((s,r)=>s+(r.details.signalCases||0),0)})}]
}))
function details(rows) {
  const {engine,pattern}=rows[0].config
  const sum=k=>rows.reduce((n,r)=>n+(r.details[k]||0),0)
  if(engine==='deduce')return {
    ticketCases:sum('cases'),signalCases:sum('signalCases'),
    signal:{sweep:'按表盘原读数会改变可乘车集合',switch:'单条信息各余两个候选，交叉唯一',pulse:'倒查第一段改成正查会选错'}[pattern],
    secondFirst:count(rows,r=>r.details.secondFirst),secondFirstBlocked:count(rows,r=>r.details.blocked),
    chargedOnOrderChange:count(rows,r=>r.details.charged>0),restored:count(rows,r=>r.details.spentAndRegained)
  }
  if(pattern==='pulse'){
    const wins=(r,key)=>r.details[key]?.status==='won'
    return {prepositioned:count(rows,r=>r.details.advanced>0),
      ...Object.fromEntries(signalNames.map(k=>[k,stats(rows.map(r=>r.details[k]))])),
      latePreviewOnly:count(rows,r=>wins(r,'previewLate')&&!wins(r,'currentLate')),
      lateCurrentOnly:count(rows,r=>!wins(r,'previewLate')&&wins(r,'currentLate'))}
  }
  return {fasterDespiteError:count(rows,r=>r.details.fasterDespiteError)}
}
function group(engine,pattern) {
  const deck=[...configs(engine,pattern)]
  const rows=deck.map(independentRun)
  const n=rows.length
  const observed=Object.fromEntries([...new Set(rows.flatMap(r=>Object.keys(r.observed)))].map(k=>[k,stats(rows.map(r=>r.observed[k]))]))
  const passes=Object.fromEntries(flags.map(k=>[k,count(rows,r=>r[k])]))
  const blocking=[],review=[],priority=[],notes=[]
  const combined=details(rows)
  for(const k of ['idle','noAction','noHorizontal',...(engine==='dispatch'&&pattern!=='sweep'?['noVertical']:[])]){
    if(observed[k]?.won)blocking.push(k+' 得胜 '+observed[k].won)
  }
  if(passes.replayed!==n)blocking.push('重开复演未全部成立')
  if(passes.mechanic!==n||passes.won!==n)review.push('主控制或玩法证据不足')
  if(passes.changedOutcome<.9*n)review.push('单次取舍对照不足九成')
  if(passes.recovered<.9*n)review.push('纠错胜率不足九成')
  if(rows.some(r=>r.issues.length))blocking.push('存在未完成或断言失败的探针，需定位')
  for(const k of [...blindKinds,'convoy']){
    const wins=observed[k]?.won??0
    if(wins>=.8*n)priority.push(k+' 固定输入达八成胜率')
    else if(wins>=.2*n)review.push(k+' 固定输入达两成胜率')
    else if(wins>0)notes.push(k+' 固定输入偶发胜局 '+wins)
  }
  if(engine==='deduce'&&pattern==='pulse'&&combined.secondFirstBlocked!==n)blocking.push('路线前置证据待查')
  if(engine==='dispatch'&&pattern==='pulse'&&combined.current.won===n)notes.push('只读当窗也可全胜')
  const failed=rows.filter(r=>r.issues.length||flags.some(k=>!r[k])||['idle','noAction','noHorizontal'].some(k=>r.observed[k]?.status==='won'))
  return {engine,pattern,n,...promiseFor(deck[0]),passes,observed,byDifficulty:slices(rows),
    details:combined,blocking,priority,review,notes,
    diagnosticExceptions:failed.map(r=>({config:r.config,issues:r.issues,missing:flags.filter(k=>!r[k]),observed:r.observed})),
    example:rows.find(r=>r.config.difficulty==='hard'&&r.config.feel==='weight')}
}

export function run() {
  const groups=engines.flatMap(e=>patterns.map(p=>group(e,p)))
  const burst=quickTaps()
  const unissued=burst.flatMap(row=>row.attempts.filter(x=>x.sent!==1||x.line!==0))
  const issues=[]
  if(unissued.length)issues.push('快速换岛后派艇缺失或去向改变 '+unissued.length)
  if(burst.some(row=>row.misleading))issues.push('空岛显示可召回且执行被拒')
  return {synthetic:true,publicOnly:true,denominator:groups.reduce((n,g)=>n+g.n,0),limit,groups,
    extra:{convoySensitivity:sensitivity(),burst,issues}}
}

