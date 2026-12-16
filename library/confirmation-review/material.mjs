// No outside requests, no archived commercial copy in the output.
import assert from 'node:assert/strict'
import {records} from '../live-catalog.mjs'
import {get,hash} from './shared.mjs'
import {matches,extract} from '../semantics/extract.mjs'
const pool=new Map(records.map(r=>[r.id,r]))
const f=get('frozen.json')
assert.equal(hash(f),get('seal.json').sha256)
const show=process.argv[2]||''
const supplemental={
  平台:/\b(platforming|platformer|platforms?)\b/i,精准:/\b(precision|precise|timing|reflexes?)\b/i,
  移动:/\b(move|maneuver|navigate|run|walk|roam|explore|traverse)\b/i,
  资源:/\b(resources|trade|supplies|inventory|items|collect|crafting)\b/i,
  地图:/\b(maps?|worlds?|environments?)\b/i,剧情:/\b(narrative|story|stories|dialogue|conversation)\b/i,
  关系:/\b(relationships?|romance|friendship)\b/i,选择:/\b(choices?|decisions?|endings?)\b/i,
  操作:/\b(controls?|input|steering|acceleration|handling)\b/i,即时:/\b(fast|quick|real.time|rapid|speed|realistic)\b/i,
  回合:/\b(turns?|turn.based|rounds?)\b/i,队伍:/\b(team|squad|party|guild|companions?)\b/i,
  对抗:/\b(versus|fight|combat|match|battle)\b/i,追躲:/\b(dodge|avoid|escape|flee|evade|hide|chase)\b/i,
  建造:/\b(build|buildings?|construct|settlements?)\b/i,经营:/\b(management|manage|business|production)\b/i,
  体感:/\b(physics|momentum|weight|kinetic|sliding)\b/i,放松:/\b(relaxing|casual|cozy|unwind|slow|leisure)\b/i,
  城区:/\b(city|urban|streets?|metropolis|neon)\b/i,山林:/\b(mountains?|forests?|woods|hills|trees|valley)\b/i,
  沙地:/\b(sand|deserts?|dunes?|wasteland)\b/i,冰雪:/\b(frost|snow|ice|icy|frozen|winter)\b/i
}
for(const x of f.entries){
  if(!x.ticket.startsWith(show))continue
  const r=pool.get(x.id)
  assert.equal(hash(r),x.material)
  let en=''
  if(x.article){
    const a=get('../../.local/semantics/english-'+r.steamId+'.json')
    assert.ok(matches(r,a)&&a.lang==='english'&&a.digest===x.article&&hash([a.name,a.summary,a.description].join('\n'))===x.article)
    const words=Object.entries(supplemental).filter(([,rx])=>rx.test(a.summary+'\n'+a.description)).map(([k])=>k)
    en=' |检索 '+Object.keys(extract(a)).join('.')+' '+words.join('')
  }
  let s=[r.genre,r.play?.join('·'),r.art?.join('·'),r.summary].filter(Boolean).join(' / ')
  for(const name of [r.title,r.en,...r.aliases||[]].filter(k=>k?.length>=3))s=s.replaceAll(name,'◇')
  console.log(x.ticket,s.replace(/《[^》]+》/g,'◇')+en)
}
