// A research card is a starting point for original work. Never fetch or execute upstream code.
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const json=file=>JSON.parse(readFileSync(new URL('../../research/opensource/'+file+'.json',import.meta.url),'utf8'))
const research=json('records'), recipes=json('recipes')
const byProject=new Map(research.candidates.map(row=>[row.source,row]))
const tracks={
  jump:['edge-jump','jump-cut','run-stop','air-control','hang','land','look'],
  drive:['shoulder','kart-slide','brake','pullback','wheel-hop'],
  fly:['pullback','air-control','look'],
  harvest:['tension','capacity','water','process','dry-soil','quality','freight-trip','sun'],
  navigate:['room-budget','loop-route'],
  sail:['wet-drive','pullback'],
  shared:['fixed-step','collect','view-shake']
}
// Isolate adopted mechanics from similar work and untested proposals. No source license extends to art.
const implemented={
  'edge-jump':['jump','离沿和预按独立，以 60 Hz 采样。标准难度下三档宽限为 145、102、108 毫秒，预按为 155、117、133 毫秒。'],
  'jump-cut':['jump','上升速度小于 -234 像素/秒时，松开跳跃令竖速乘 0.51。'],
  'run-stop':['jump','加速、刹停和空中制动随手感分开配置。'],
  'air-control':['jump','空中横向加速度分档，不能凭此推断飞行控制已照搬同一算法。'],
  shoulder:['drive','路外目标速度降至巡航的 58%，加速退出，长时间越界会失败。'],
  'fixed-step':['shared','每秒 60 步，每帧最多补 6 步。失焦清按键并暂停，恢复时更新时间基准。'],
  collect:['shared','仅在实际得分增加后给计数反馈，60 毫秒达峰，180 毫秒归位。尊重减少动态效果设置。'],
  tension:['harvest','力度在 40% 至 75% 之间累计 900 毫秒，过载持续 250 毫秒则失败。'],
  capacity:['harvest','果袋 4 格，回售后可扩到 7 格。'],
  water:['harvest','浇水和成熟后采收是不同动作。'],
  process:['harvest','核验原料数量、压榨器及成品容量后，两果制作一瓶。'],
  'dry-soil':['harvest','先浇水后补种有保留期，干旱与过熟另判。']
}
export function study(track){
  if(!Object.hasOwn(tracks,track))throw Error('可选方向 '+Object.keys(tracks).join(' / '))
  const ids=[...new Set([...tracks[track],...tracks.shared])]
  return ids.map(id=>{
    const r=recipes.find(x=>x.id===id),project=byProject.get(r.source)
    if(!project?.version||!r.url.includes(project.version))throw Error('未绑定版本 '+id)
    const use=implemented[id]
    const state=!use||![track,'shared'].includes(use[0])?'proposal':use[0]==='harvest'?'logic-only':use[0]==='shared'?'player':'matching-mechanic'
    const path=state==='proposal'?null:state==='player'?'studio/forge/runtime.mjs':'production/forge/'+track+'/index.mjs'
    return {id,title:r.title,source:r.url,license:project.license.code,assetScope:'no-import',observed:r.observed,
      suggested:r.proposal,check:r.check,state,path,local:path?use[1]:null}
  })
}
const noteIds={jump:['gait','buffer'],drive:['arm','energy'],fly:['arm','energy'],harvest:['growth'],navigate:['landform'],sail:['energy','arm'],shared:[]}
export function designBrief(track){
  const cards=study(track)
  const candidates=json('engine-notes/notes').filter(n=>noteIds[track].includes(n.id)).map(n=>({
    id:n.id,title:n.title,engine:n.upstreamEngine,origin:n.url,version:n.commit,
    sourceLicense:n.license.code,state:'proposal',observed:n.observed,units:n.values,
    appliesWhen:n.condition,webProposal:n.proposal,acceptance:n.check
  }))
  return {track,policy:'仅学习机制，建议值需重新试验。未经核准不引入第三方代码、美术或品牌。',cards,candidates}
}
export const topics=Object.keys(tracks)
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  console.log(JSON.stringify(designBrief(process.argv[2]||'shared'),null,2))
}
