// Additional scope requested by the planning question. No changes to the
// frozen study. Use short descriptions only, and inspect every candidate.
import {source,json,digest,read,publish} from './input.mjs'
const seed='zc-I|crew-dispatch|1'
const matrix=new Map(json('matrix.json').map(r=>[r.id,r]))
const actor=/队员|角色|伙伴|同伴|小队|团队|船员|成员|搭档|兄弟|员工|工人|队伍|居民|职业|英雄|球员|队友|部队|单位|舰队|乘员|乘客|飞行器|\b(?:crew|squad|party|workers|teammates|characters|heroes|units|companions|team|members|agents|employees|survivors|citizens|villagers|staff|players|allies|pilots)\b/i
const action=/安排|切换|调动|分配|调度|指挥|选择|选派|分派|分工|控制|编排|带领|派出|下达|指派|轮流|决定|命令|管理|挑选|组成|操控|\b(?:assign|switch|control|command|order|choose|direct|schedule|delegate|select|split|manage|allocate|send|deploy|organize|coordinate|swap|plan|guide|instruct|dispatch)\b/i
const constraint=/任务|工作|能力|时机|行动点|同步|时间|路线|限时|顺序|同时|分路|配合|位置|协同|技能|目标|危机|职业|分工|轮流|关卡|暂停|行动|调度|紧缺|分配|资源|分担|能量|\b(?:tasks?|jobs?|time|positions?|actions?|turns?|timing|abilities|skills?|strengths?|roles?|specialties|missions?|assignments?|limited|different|diverse|orders?|resources?|priorities|simultaneous\w*|route[s]?|work|schedules?|goals?|talents?|synergies)\b/i
const excluded=/没有|不再|无需|计划加入|尚未|前作|原声|\b(?:trailer|never|not|soundtrack|dlc|previous game)\b/i
export function pilot(q){
  for(const field of ['summary','brief']){
    const v=q[field]
    if(!v||excluded.test(v))continue
    const matches=[actor,action,constraint].map(r=>r.exec(v))
    if(matches.some(x=>!x))continue
    const at=matches.map(x=>x.index)
    if(new Set(at).size!==3||Math.max(...at)-Math.min(...at)>175)continue
    return matches.map(x=>[field,x.index,x[0].length])
  }
  return null
}
const run=process.argv[2]
if(run==='--lock'||run==='--verify'||run==='--read'){
 const rows=[]
 for await(const {id,inputs:q} of source()){
   const r=matrix.get(id)
   if(r.info!==digest(q))throw Error('changed input')
   const spans=pilot(q)
   if(!spans)continue
   rows.push({id,spans,order:digest(seed+'|'+id),q})
 }
 rows.sort((a,b)=>a.order<b.order?-1:a.order>b.order?1:0)
 const frame=rows.map(({id,spans},i)=>({id,ticket:'B'+String(i+1).padStart(3,'0'),spans}))
 if(run==='--read'){
   if(digest(frame)!==digest(json('dispatch-frame.json').frame))throw Error('pilot display mismatch')
   const rx=/\b(?:assign\w*|switch|control|command|orders?|pick|choose|direct|schedule|delegate|select|split|manage|allocate|send|deploy|organize|coordinat\w*|swap|plan|guide|instruct|dispatch|work|time|tasks?|jobs?|positions?|actions?|turn\w*|timing|abilities|skills?|strengths?|roles?|specialties|missions?|assignments?|limited|different|diverse|orders?|resources?|priorities|simultaneous\w*|route[s]?|work|schedules?|goals?|talents?|synergies|crew|squad|party|workers|teammates|characters|heroes|units|companions|team|members|agents|employees|survivors|citizens|villagers|staff|players|allies|pilots|together|multiplayer|each|hero|own|build|recruit|co-op|unique|alone|class\w*|abilities|two|three|four|your|real-time|powers|master|leader|town|people)\b/gi
   for(const [i,{q}] of rows.entries())console.log(frame[i].ticket,q.genre,q.play.slice(0,25),frame[i].spans[0][0]==='summary'?q.summary.replace(/《[^》]+》/g,'◇'):[...new Set(q.brief.toLowerCase().match(rx)||[])].sort().join('.'))
 }else{
  publish('dispatch-frame.json',{seed,frame,rule:digest(read('dispatch.mjs')),criteria:'Same person assigns limited actions to multiple team members. No narrative switches, recruitment alone or human co-op. Inspect every hit. Separate diagnostic only.'},run==='--lock')
  console.log('extra crew screen',rows.length)
 }
}
