// Read only the supplemental methods and public code dependencies, never the original draw, scores or vault.
import {writeFileSync,readFileSync} from 'node:fs'
import {rules,contracts,current,pending,ensure} from './contracts.mjs'
import {presets,prototypes,tapProbe} from './drivers.mjs'
import {jsonHash,hash} from '../draw.mjs'
const url=p=>new URL(p,import.meta.url)
const sources=['contracts.mjs','events.mjs','probe.mjs','drivers.mjs','visual.mjs','reduce.mjs','check.mjs',
  'actions.test.mjs','register.mjs','../draw.mjs','../signals.mjs','../receipts.mjs','../protocol.json']
const hashes=Object.fromEntries(sources.map(name=>[name,hash(readFileSync(url(name),'utf8').replaceAll('\r\n','\n'))]))
ensure(hashes['../protocol.json']==='4c2c27180f12edc4e19a97f2cb60f05a6b7c39d60d792114ee8d5ed5df8a0653','earlier protocol changed')
const manifest={
  rules,current,pending,contracts,syntheticFixtures:{...presets,...prototypes},testPulse:jsonHash(tapProbe),
  constraints:[
    '独立补充口径。历史判据、首答、拒绝和分母不变。只可在上述独立引擎测试以外另获授权后处理保留样本。',
    '新候选、来源档案、坐标换算、控制器与渲染环境预先锁定。未完成适配的项留缺口。严禁读题调参、按题编写控制或从多次运行挑成功。',
    '固定首答和三项原顺序。只交给程序必要的当行输入，不传题号或整卷。保留三项对照、静置、限键和复演，不能据此替换首答。',
    '原移动类继续要求原协议动作凭证。离散操作须至少两次实质事件，去确认和去方向均改变玩法结果。混合类去任一路不能完成。节拍按九组偏移实测，提前和延后十二帧都不能完成。',
    '原三项均须独立凭据。仅原始直接档案或有依据的局部规则可计，二者分开。只有思路、未支持、同意替代与未同意替代均不计入原题成功。',
    '原题满一千行，缺项、超时与失败保留。审核凭据索引及每份原始证据独立定摘要。制作者的通过标记不能代替审核原始证据。',
    '相同实测动作集合且操作曲线差异帧数小于四帧或共同段的百分之五时连接，按连通分量合并，艺术与内容不拆分。新参数或新类别须另行登记。'
  ],
  sources:hashes
}
const action=process.argv[2]??'verify'
ensure(['register','verify'].includes(action)&&process.argv.length<=3,'mode')
if(action==='register'){
  const doc={registeredUTC:new Date().toISOString(),manifest}
  writeFileSync(url('registration.json'),JSON.stringify({...doc,registration:jsonHash(doc)},null,2)+'\n',{flag:'wx',flush:true})
}
const {registration,registeredUTC,manifest:registered}=JSON.parse(readFileSync(url('registration.json'),'utf8'))
ensure(jsonHash({registeredUTC,manifest})===registration&&jsonHash(registered)===jsonHash(manifest),'supplement drift')
console.log(JSON.stringify({id:rules.id,registeredUTC,registration,contracts:Object.keys(contracts).length,earlierProtocol:'unchanged'}))
