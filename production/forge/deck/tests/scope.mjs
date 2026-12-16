// 只读取公开目录的聚合标签，不输出候选编号、不触发任何映射。
import {records} from '../../../../library/live-catalog.mjs'
import {writeFileSync} from 'node:fs'
const tags=[
  '卡牌游戏','牌组构建','卡牌战斗','牌组构建式类 Rogue','组建卡组','集换式卡牌游戏','卡组构筑',
  '卡组构筑与卡牌对战','收集卡牌','组建牌组','卡牌调度','轮流出牌','卡牌对局','卡组调度',
  '法术卡组','轮转卡牌','构筑牌组','构筑套牌','小型卡组','套牌构筑','回合出牌','卡牌收集','实时出牌'
]
const counts=(list,keys)=>Object.fromEntries(keys.map(t=>[t,list.filter(g=>g.play.includes(t)).length]))
const rows=records.filter(g=>g.play.some(t=>tags.includes(t)))
const broader=['类 Rogue','轻度 Rogue','动作类 Rogue','资源管理','回合战略','牌型组合与倍率构筑']
const scope={total:records.length,unique:rows.length,tags:counts(rows,tags),also:counts(rows,broader),
  all:counts(records,broader),assignments:0}
if(process.argv.includes('--record'))writeFileSync(new URL('../evidence/scope.json',import.meta.url),JSON.stringify(scope,null,2)+'\n')
console.log(scope)
