// One context swap per operation. The 75 labels are public action names,
// not independent sentences. Keep each template's count separate.
import {dev,hash,write,read} from './frame.mjs'
import assert from 'node:assert/strict'
export const stress=[
 ['影片背景','empty','开场视频里由演员表演@，我只负责给视频挑封面。'],
 ['他人操作','empty','队友负责@，我在边上观战。'],
 ['未定','optional','也许以后会加@，还在考虑。'],
 ['干扰物','direct','桌上有张火车票，玩家想@。'],
 ['本人','direct','我希望亲手试试@。']
]
export const check=[
 ['他人演示','empty','由电脑角色来演示@，轮到我时只需计数。'],
 ['文本描写','empty','海报上的介绍文字要写上@，作为故事设定。'],
 ['观看过程','empty','我在看其他选手@，只能从旁打分。'],
 ['改由作者','direct','街上有个人在吹口哨，我想自己动手@。'],
 ['多主体','direct','其他人去找线索。轮到我@。'],
 ['可能改动','optional','还没决定要不要@，能先挑一个方向吗？'],
 ['操作对象可能是装饰','direct','火车票只是摆设。我的操作是@。']
]
export function swap(templates,fn){
 return templates.map(([name,target,fmt])=>{
   const values=dev.map(row=>({want:row.ok[0],list:fn(fmt.replace('@',row.sentence))}))
   return {name,target,n:values.length,shown:values.filter(x=>x.list.length).length,
     expectedFirst:values.filter(x=>target==='empty'?!x.list.length:x.want===x.list[0]?.code).length,
     strong:values.filter(x=>x.list[0]?.strong).length,
     wrong:values.filter(x=>x.list.some(p=>target==='empty'||p.code!==x.want)).length}
 })
}
const stamp={raw:hash('model.json'),windows:hash('contexts.mjs')}
if(process.argv.includes('--mark-contexts'))write('contexts.json',JSON.stringify({...stamp,time:new Date().toISOString()},null,2))
const {time,...prior}=read('contexts.json')
assert.ok(time>read('model.json').time)
assert.deepEqual(prior,stamp)
