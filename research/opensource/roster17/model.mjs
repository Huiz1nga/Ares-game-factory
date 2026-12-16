// 造场内部数值。每名队员有独立余力和连班次数，换岗位不消除疲劳。
export const staff=[
  {id:'a',name:'青岚',guide:3,light:2},
  {id:'b',name:'小满',guide:2,light:3},
  {id:'c',name:'阿禾',guide:2,light:2}
]
export const demand=[4,5,4,5]
export const lineups=['ab','ac','ba','bc','ca','cb']
export const label=id=>staff.find(p=>p.id===id)?.name
export function start(){
  return {night:1,energy:[3,3,3],streak:[0,0,0],score:0,phase:'work',promise:null,verdict:null,last:false}
}
export function options(s){
  if(s.phase==='pledge')return ['yes','no']
  if(s.phase!=='work')return []
  return [...lineups.filter(pair=>staff.every((p,i)=>!pair.includes(p.id)||s.energy[i]>0)),'wait']
}
function check(s,key,flat){
  const [lead,lamp]=key==='wait'?[]:key
  const guide=staff.findIndex(p=>p.id===lead)
  const light=staff.findIndex(p=>p.id===lamp)
  const ability=(i,role)=>i<0?0:staff[i][role]-Number(s.energy[i]===1)
  const g=ability(guide,'guide'),l=ability(light,'light')
  const verdict=s.night===2?(s.promise?lead==='c'?'kept':'broken':'free'):null
  const bonus=key==='wait'?0:verdict==='kept'?1:verdict==='broken'?-1:0
  const strength=g+l+bonus,need=demand[s.night-1]
  const success=strength>=need
  const recovery=s.streak.map(k=>k>=2&&!flat?1:2)
  const streak=[],energy=s.energy.map((v,i)=>{
    const cost=i===guide?2:i===light?1:0
    streak[i]=cost?s.streak[i]+1:0
    return Math.max(0,Math.min(3,v+(cost?-cost:recovery[i])))
  })
  return {night:s.night,key,g,l,bonus,verdict,need,strength,success,recovery,energy,streak}
}
export function take(s,key,{flat=false}={}){
  const reject=why=>({ok:false,state:s,why})
  if(s.phase==='won'||s.phase==='lost')return reject('已结算，重开才能再试')
  if(s.phase==='pledge'){
    if(key!=='yes'&&key!=='no')return reject('先回应阿禾')
    return {ok:true,state:{...s,promise:key==='yes',phase:'work'},why:key==='yes'?'已答应阿禾领航':'按平常方式排班'}
  }
  if(!lineups.includes(key)&&key!=='wait')return reject('请给两个岗位安排不同的人')
  if(!options(s).includes(key))return reject('余力为 0 的队员必须休息，换人或全队休整')
  const r=check(s,key,flat)
  const score=s.score+Number(r.success)
  const phase=s.night===4?(score>=3&&r.success?'won':'lost'):s.night===1?'pledge':'work'
  return {ok:true,round:r,why:key==='wait'?'停运休整':r.success?'送达':'未送达',
    state:{night:s.night+1,energy:r.energy,streak:r.streak,score,phase,promise:s.night===2?null:s.promise,
      verdict:r.verdict??s.verdict,last:r.success}}
}
export function replay(actions,config={}){
  let state=start()
  const log=[]
  for(const key of actions){
    const r=take(state,key,config)
    log.push({key,ok:r.ok,why:r.why,round:r.round})
    state=r.state
  }
  return {state,log,choices:options(state)}
}

export const scenarios=[
  {title:'首夜换位',a:['ab','yes','cb','ac','ab'],b:['ba','yes','cb','ac','ab'],notes:'只交换第一夜的两个岗位，试着追踪小满的余力。'},
  {title:'兑现承诺',a:['ba','yes','ca','bc','ab'],b:['ba','no','ca','bc','ab'],notes:'排班完全相同。第二夜阿禾领航，之前答应过可让配合多 1 点。'},
  {title:'失约',a:['bc','no','ac','bc','ab'],b:['bc','yes','ac','bc','ab'],notes:'第二夜阿禾掌灯，不能算领航。若答应过，这一晚会少 1 点。'},
  {title:'等一夜',a:['ab','yes','cb','wait','ac'],b:['ab','yes','cb','ab','ac'],notes:'两边各送三趟。第三夜继续出勤虽然送达，却会让领航员青岚在末夜缺 1 点。'},
  {title:'恢复变慢',a:['ab','yes','ac','bc','ab'],b:['ab','yes','ac','bc','ab'],flatA:true,notes:'只改恢复规则。青岚连班两晚后歇一晚，恢复 2 点或 1 点，会改变末夜的领航能力。'},
  {title:'趁夜出发',a:['ab','yes','ac','cb','ab'],b:['ab','yes','ac','wait','ab'],notes:'第二夜已失手，第三夜再停运就凑不够三趟。两边末夜都达标，只有继续出勤能过关。'}
]
