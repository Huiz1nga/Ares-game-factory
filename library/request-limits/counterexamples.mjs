// Diagnostic examples only. Keep them visible even when a future rule changes.
import {requestLimits} from './index.mjs'
const cases=[
  ['希望我关了浏览器，晚些回来钱变多','隐含离线增长，跨句省略了增长条件'],
  ['我已经约好另一位朋友，我们要在各自家中同步开黑','暗示远程联机，分句后主语与地点分离'],
  ['我想打开“语音提示”','带引号功能会被书名保护掩去'],
  ['我想要语音提示','同一要求去掉引号的对照'],
  ['一个人跑到码头，另一个人去山上','也可能是单人分派角色，须请作者确认'],
  ['想让单人角色组队，对照《联网世界》的配色，导出 Unity 工程','只需告知原生工程限制'],
  ['我不想联机','反向演示错误接法，不能传未过滤的原句']
]
for(const [phrase,why] of cases)console.log(JSON.stringify({phrase,observed:requestLimits(phrase).map(x=>x.id),why}))
