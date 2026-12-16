// node try.mjs [步号] [种子] [排队]
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {sample,compare,base,version} from './examples.mjs'
const source=readFileSync(new URL('../../../production/forge/dispatch/index.mjs',import.meta.url),'utf8').replaceAll('\r\n','\n')
if(createHash('sha256').update(source).digest('hex')!==version)throw Error('组件已变化，需重新实测')
const s=sample({...base,seed:Number(process.argv[3]??base.seed)},{queued:process.argv[4]==='排队'})
const r=compare(s,Number(process.argv[2]??s.at))
const verdict={incomplete:'时间不足，不能给出两路胜负',reversed:'胜负改变','same-outcome':'过程分数或机会有变，胜负相同','same-payoff':'未观察到得分、机会、胜负的差异'}
console.log('种子 '+s.config.seed+'，共 '+s.due+' 步，第 '+r.at+' 步掩码 '+r.original+' → '+r.changed+'。')
for(const [id,label] of Object.entries({cue:'操作提示或排队',cost:'用艇',dock:'实际停泊',payoff:'结算'})){
  const change=r.delta[id]
  console.log(label+'首次变化',change?'第 '+change.tick+' 步，间隔 '+change.delay+' 步': '在共同区间未观察到')
}
for(const [k,label] of [['a','原路'],['b','改后']]){
  const e=r.end[k]
  console.log(label+'第 '+e.tick+' 步，'+e.score+' 分，剩 '+e.lives+' 次机会，'+({won:'完成',lost:'失败',playing:'尚未结束'})[e.status]+'。')
}
console.log(verdict[r.verdict])
