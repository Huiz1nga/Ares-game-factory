// 由同源 POST /api/deck 调用。所有数据只在本次请求中使用，服务端不保存作品。
import {isDeepStrictEqual} from 'node:util'
import {createVersion,editVersion,restoreVersion,verifyVersion,exportStandalone} from './delivery.mjs'
import {format,exact,packetParts} from './protocol.mjs'

function requireKeys(data,keys) {
  if(!exact(data,keys))throw Error('组牌请求字段不完整或包含未知字段。')
}
function reason(plan) {
  return [...new Set([...(plan?.gaps??[]),...(plan?.conflicts??[]),...(plan?.questions??[])])].join(' ')
}
async function selection(packet) {
  const {input,original,choice}=packetParts(packet)
  const {chooseGame}=await import('../choice.mjs')
  const selected=chooseGame(original,choice)
  if(selected.kind==='choice')throw Error('请先在创作室选择航道或组牌。')
  if(selected.kind!=='deck')throw Error('原稿未确定使用组牌，请返回创作室核对。')
  const legacy=exact(packet,['text','picks'])
  if(selected.choice!==choice||!isDeepStrictEqual(original,selected.original)||(!legacy&&!isDeepStrictEqual(input,selected.input))) {
    throw Error('组牌交接与原话、参考或玩法选择不一致。')
  }
  if(selected.plan?.status!=='ready'||!selected.plan.playable)throw Error(reason(selected.plan)||'这份需求尚未通过组牌核对。')
  return {original,choice,input:selected.input}
}

export async function verifyBrief(brief) {
  requireKeys(brief,['format','original','choice','version'])
  if(brief.format!==format)throw Error('无法识别此组牌设计单。')
  const {original,choice,version}=brief
  await selection({...version?.draft,original,choice})
  return {format,original,choice,version:verifyVersion(version)}
}

export async function dispatch(body) {
  if(body?.op==='create') {
    requireKeys(body,['op','packet'])
    const {original,choice,input}=await selection(body.packet)
    const version=createVersion(input)
    if(version.status!=='ready')throw Error(reason(version)||'原稿尚未通过核对。')
    return {format,original,choice,version}
  }
  const op=body?.op
  if(!['verify','edit','restore','export'].includes(op))throw Error('未知组牌操作。')
  requireKeys(body,['op','brief',...(op==='edit'?['patch']:op==='restore'?['source']:[])])
  const brief=await verifyBrief(body.brief)
  if(op==='edit')brief.version=editVersion(brief.version,body.patch)
  if(op==='restore')brief.version=restoreVersion(brief.version,body.source)
  if(op==='export')return exportStandalone(brief.version)
  return brief
}
