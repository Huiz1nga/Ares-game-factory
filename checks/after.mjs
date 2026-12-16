import {games,compile} from '../lab/reference.mjs'
import {findGames,makePlan} from '../studio/model.mjs'
import {cases} from '../research/fixtures.mjs'
import {metrics} from '../lab/metrics.mjs'
import {readFileSync as read,writeFileSync as write,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const file=name=>new URL(name,import.meta.url)
const json=name=>JSON.parse(read(file(name),'utf8'))
const expected={'极品飞车':'F1','光遇':'SKY','星露谷物语':'E2','极限国度':'F3','2048':'C3','Unpacking':'G2','胡闹厨房':'H1','小丑牌':'BAL','糖豆人':'H4','陷阵之志':'D3','GTA':'GTA','传送门 2':'C4','无主之地 3':'B3','蔚蓝':'A1','可口的披萨':'E1','冰与火之舞':'F7','街头霸王6':'A4','吸血鬼幸存者':'A6','文明':'D1','地平线5':'F2','星露谷':'E2','杀戮尖塔':'D5','短途旅行':'G7','Among Us':'H3','糖果传奇':'C2','你画我猜':null}
const isolated=read(file('private/synthetic-holdout.json'))
assert.equal(createHash('sha256').update(isolated).digest('hex'),metrics.holdoutSHA)
const holdout=JSON.parse(isolated)
const coded=json('private/coding.json')
const groups=[]
const results=[]
for(const inputs of [cases,holdout]){
 const t={n:inputs.length,pass:0,similar:0,review:0,queries:0,exact:0,ambiguous:0}
 for(const {id,text} of inputs){
  const c=coded.find(x=>x.id===id),p=makePlan({text,picks:[]},games,compile)
  const fit=['partial','direct'].includes(c.fit)&&c.engine===p.engine
  if(p.playable){t.pass++;fit?t.similar++:t.review++}
  for(const name of c.names){
   assert.ok(Object.hasOwn(expected,name))
   t.queries++
   if(!expected[name]){t.ambiguous++;continue}
   if(findGames(games,{query:name})[0]?.id===expected[name])t.exact++
  }
  results.push({id,candidate:p.playable?p.engine:null,fit:c.fit,requiresReview:p.playable&&!fit})
 }
 groups.push(t)
}
const measures={groups,art:games.length,moments:games.flatMap(g=>g.moments).length,interactive:games.flatMap(g=>g.moments).filter(m=>m.tag!=='unsupported').length}
write(file('private/regression.json'),JSON.stringify(results,null,2))
write(file('../lab/regression.mjs'),'export const later = '+JSON.stringify(measures,null,2)+'\n')
console.log(measures,results.filter(r=>r.requiresReview))