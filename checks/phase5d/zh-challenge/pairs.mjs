// The same predicate should remain usable after an unrelated restriction,
// and cease to count after the actor, availability, or assertion changes.
import { count } from './challenge.mjs'
const actions={
  town:'建设城镇',housing:'布置房间',buildDeck:'构筑卡组',farm:'种植作物',
  pilot:'驾驶飞机自由飞行',race:'驾驶赛车挑战赛道',path:'徒步穿越森林',
  choose:'做出选择改变故事结局',flow:'流畅操控角色',ally:'招募同伴',inspect:'收集线索解开谜团',
  study:'观察周围环境',product:'收集材料制作道具',prepare:'提前规划路线',fast:'快速反应',
  trap:'建造防御塔',arrange:'整理物品',combine:'将相同物品合并',dodge:'及时闪避',hop:'跳过障碍'
}
const frames={
  直接:['positive',a=>'你可以'+a+'。'],
  附带限制:['positive',a=>'你可以'+a+'，但你不能改变天气。'],
  限制分句:['positive',a=>'你可以'+a+'。但你不能改变天气。'],
  前文提及:['positive',a=>'在设定集里看过这片山谷后，你仍可亲自'+a+'。'],
  英文旁句:['positive',a=>'你可以'+a+'，No ads or purchases.'],
  否定范围:['negative',a=>'你没有权限去执行以下操作：'+a+'。'],
  否定直连:['negative',a=>'你没有权限去执行'+a+'。'],
  主体转移:['negative',a=>'未被选中的参赛者会自行'+a+'，你仅查看结果。'],
  未兑现:['negative',a=>'原本打算让玩家'+a+'，最后这一设计作废了。'],
  假设愿景:['negative',a=>'若有朝一日能'+a+'，该多好啊。'],
  请愿:['negative',a=>'请投票决定是否允许玩家'+a+'。'],
  英文后置:['negative',a=>'“'+a+'” is unavailable in this edition.'],
  英文条件:['negative',a=>'Imagine a sequel where you could '+a+'.']
}
export function pairs(sourceMarks) {
  const trials=[]
  for(const [name,action]of Object.entries(actions)){
    for(const [frame,[kind,make]]of Object.entries(frames)){
      const text=make(action)
      const hit=sourceMarks(text).find(m=>m.name===name)
      trials.push({name,frame,kind,text,level:hit?.strength??(hit?2:0)})
    }
  }
  const anchor=trials.filter(x=>x.frame==='直接'&&x.level)
  const supported=new Set(anchor.map(x=>x.name))
  const measured=trials.filter(x=>supported.has(x.name))
  return {summary:{families:Object.keys(actions).length,anchored:anchor.length,
    skipped:Object.keys(actions).filter(k=>!supported.has(k)),
    byFrame:Object.fromEntries(Object.entries(Object.groupBy(measured,t=>t.frame)).map(([k,v])=>[k,count(v,t=>t.level)]))},
    trials}
}
