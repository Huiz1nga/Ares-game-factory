/**
 * Node 22+。下列方法同步、无写盘副作用。原稿与版本链仅供内部存档。
 *
 * const v1 = createVersion({text:'我想组牌跑商，送三单，必须霓虹，允许重选。',picks:[]})
 * if (v1.status === 'ready') {
 *   const v2 = editVersion(v1,{target:5,pace:'brisk',forgiving:false})
 *   const v3 = restoreVersion(v2,'v1')
 *   const file = exportStandalone(v3)  // 只将 file.html 写到 file.filename，使用 flag:'wx'
 *   // v3.id === 'v3'，v3.params.target === 3，file.sha256 === exportStandalone(v1).sha256
 * }
 *
 * createVersion 返回 ready、needs_input 或 unsupported。非法改版、无效历史、
 * 对退回版导出一律抛错。verifyVersion 接受私有版本 JSON 的反序列化结果。
 */
import {isDeepStrictEqual} from 'node:util'
import {createHash} from 'node:crypto'
import {compile,revise} from './compiler.mjs'
import {prove} from './replay.mjs'
import {standalone} from './standalone.mjs'

const format='zaochang.deck.version/1'
const sha256=data=>createHash('sha256').update(data).digest('hex')
function immutable(value) {
  if(value && typeof value==='object' && !Object.isFrozen(value)) {
    Object.freeze(value)
    for(const v of Object.values(value)) immutable(v)
  }
  return value
}
function differences(before,after) {
  if(!before)return []
  return Object.keys(after).filter(key=>before[key]!==after[key])
    .map(field=>({field,before:before[field],after:after[field]}))
}

// 用相同编译与试改规则重建每一个节点。恢复保留旧节点且允许指定历史版本。
function build(input,steps) {
  const initial=compile(input)
  if(initial.status!=='ready')return immutable(initial)
  if(initial.sources.length!==input.picks.length)throw Error('参考未完整核对')
  const draft={text:input.text,picks:input.picks.map(({gameId,momentId,priority})=>({gameId,momentId,priority}))}
  const plans=new Map()
  const history=[]
  function append(plan,operation) {
    const parent=history.at(-1)
    const id='v'+(history.length+1)
    const changes=differences(parent?.params,plan.params)
    history.push({id,parent:parent?.id??null,...operation,params:plan.params,changes})
    plans.set(id,plan)
  }
  append(initial,{op:'create'})
  let current=initial
  for(const step of steps) {
    if(step?.op==='edit') {
      current=revise(current,step.patch)
      // 仅保留有实际变化的字段，参数顺序由参数词典决定。
      const delta=differences(history.at(-1).params,current.params)
      const patch=Object.fromEntries(delta.map(d=>[d.field,d.after]))
      append(current,{op:'edit',patch})
    } else if(step?.op==='restore') {
      if(!plans.has(step.source)||step.source===history.at(-1).id)throw Error('请选择已有的较早版本')
      current=plans.get(step.source)
      append(current,{op:'restore',source:step.source})
    } else throw Error('无法识别的版本操作')
  }
  const {id,changes}=history.at(-1)
  const proof=prove(current.params)
  const digest=sha256(JSON.stringify({format,draft,history}))
  return immutable({...current,format,id,draft,history,changes,digest,proof})
}

export function createVersion(input) {
  // 与创作室交接形状一致。无参考需传空数组，拒绝不完整的交接。
  if(typeof input?.text!=='string'||!Array.isArray(input.picks)) {
    return immutable({...compile({}),questions:['需要完整的原话和参考列表，无参考时请传空数组。']})
  }
  return build(input,[])
}

export function verifyVersion(version) {
  if(version?.format!==format||version.status!=='ready'||version.playable!==true||
     !Array.isArray(version.history)||!version.history.length||typeof version.draft?.text!=='string'||
     !Array.isArray(version.draft?.picks))throw Error('仅接受通过编译的组牌版本')
  const rebuilt=build(version.draft,version.history.slice(1))
  if(rebuilt.status!=='ready'||!isDeepStrictEqual(rebuilt,version)) {
    throw Error('版本与重新编译的结果不一致，请核对原稿、参考、历史及回放')
  }
  return rebuilt
}

export function editVersion(version,patch) {
  const v=verifyVersion(version)
  return build(v.draft,[...v.history.slice(1),{op:'edit',patch}])
}

export function restoreVersion(version,source='v1') {
  const v=verifyVersion(version)
  return build(v.draft,[...v.history.slice(1),{op:'restore',source}])
}

export function exportStandalone(version) {
  const v=verifyVersion(version)
  // 单向边界。构建器只收到经枚举校验的参数，不传入草稿、参考、用户文本或历史。
  const html=standalone(v.params)
  const hash=sha256(html)
  return {id:v.id,filename:'deck-'+hash.slice(0,16)+'.html',mediaType:'text/html; charset=utf-8',
    bytes:Buffer.byteLength(html),sha256:hash,html}
}
