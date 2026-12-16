import assert from 'node:assert/strict'
import {project,restore,limits,differences,controls} from '../../studio/model.mjs'
import {validate,digest,demand} from './input.mjs'
import {decide,standard} from './decision.mjs'
import {prove,replay} from './proof.mjs'

const editOrder=['target','pace','forgiving','palette']
function version(id,config) {
  const proof=prove(config)
  return {id,config,proof,sha256:digest({config,proof})}
}

function revision(input,adapter,base) {
  const {engine,params,chain}=base.config
  const draft={...project(),text:input.text,picks:structuredClone(input.picks),engine,cover:engine}
  const restrictions=limits(draft,adapter.games,adapter.compile,params)
  const blocked=[]
  let edit=null
  for(const field of editOrder) {
    for(const [value] of controls[field][1]) {
      if(params[field]===value) continue
      const reason=restrictions.get(field+':'+value) || (chain && field==='forgiving' && !value && '连胜保护需要容错')
      if(reason) blocked.push({field,value,reason})
      else if(!edit) edit={field,value}
    }
  }
  const editions=[{...params}]
  let variant=null
  if(edit) {
    const changed={...params,[edit.field]:edit.value}
    editions.push(changed)
    edit.change=differences(params,changed)
    assert.equal(edit.change.length,1)
    variant=version('v2',{...base.config,params:changed})
    assert.notEqual(base.sha256,variant.sha256)
  }
  // 走工作台真实存取校验。恢复时重新选择首版后，再逐步回放原来的通关与失败记录。
  const saved=JSON.stringify({...draft,editions,current:editions.length-1})
  const reopened=restore(JSON.parse(saved),adapter.games)
  demand(reopened,'无法恢复工作台草稿')
  assert.deepEqual(reopened.editions[reopened.current],(variant??base).config.params)
  const old=restore({...JSON.parse(saved),current:0},adapter.games)
  demand(old,'无法切回首版')
  const restored={engine:old.engine,params:old.editions[old.current],...(chain?{chain:true}:{})}
  assert.deepEqual(restored,base.config)
  for(const trace of [base.proof.win,...base.proof.losses,base.proof.shield].filter(Boolean)) replay(restored,trace)
  const restoredSha256=digest({config:restored,proof:base.proof})
  assert.equal(restoredSha256,base.sha256)
  return {mode:edit?'changed':'locked',edit,blocked,variant,restoredSha256}
}

function diff(before,after) {
  if(!after) return ['不再有可玩版本']
  const changes=differences(before.params,after.params)
  if(before.engine!==after.engine) changes.unshift('玩法 '+before.engine+' → '+after.engine)
  if(!!before.chain!==!!after.chain) changes.push(after.chain?'启用连胜保护':'取消连胜保护')
  return changes
}

function compare(input,adapter,base) {
  if(!input.picks.length) return {mode:'no_reference',rows:[]}
  const rows=[],proven=new Map([[digest(base.config),base.sha256]])
  function remove(indices) {
    const picks=input.picks.filter((_,i)=>!indices.includes(i))
    const draft={...input,picks}
    const decision=decide(draft,adapter)
    const {config,reasons,questions}=decision
    let status=decision.status,sha256=null
    if(status==='candidate') {
      const key=digest(config)
      if(!proven.has(key)) proven.set(key,version('comparison',config).sha256)
      status='ready'
      sha256=proven.get(key)
    }
    rows.push({
      removed:indices.map(i=>input.picks[i]),status,config:config??null,
      changes:diff(base.config,config),sha256,reasons,questions
    })
  }
  // 同一作品有多个时刻时，同时比较去掉一个时刻和去掉整款作品。
  input.picks.forEach((_,i)=>remove([i]))
  for(const gameId of new Set(input.picks.map(p=>p.gameId))) {
    const indices=input.picks.flatMap((p,i)=>p.gameId===gameId?[i]:[])
    if(indices.length>1) remove(indices)
  }
  return {mode:'recompiled',rows}
}

function prepare(input,index,adapter) {
  const identity={index:index+1,id:input.id??null,synthetic:input.synthetic,inputSha256:digest(input)}
  let phase='compile'
  try {
    const decision=decide(input,adapter)
    if(decision.status!=='candidate') return {...identity,...decision}
    const {config,...meta}=decision
    phase='proof'
    const base=version('v1',config)
    phase='restore'
    const edit=revision(input,adapter,base)
    phase='compare'
    const without=compare(input,adapter,base)
    assert.equal(identity.inputSha256,digest(input))
    return {...identity,...meta,status:'ready',base,edit,without}
  } catch(error) {
    // 不能把脚本异常当成合格结果，也不向外复制完整工单、路径或调用栈。
    return {...identity,status:'unsupported',failure:phase,
      reasons:['在'+({compile:'编译',proof:'规则验证',restore:'改版恢复',compare:'移除参考复算'})[phase]+'时未通过校验，未交付。'],
      questions:[],errorCode:error?.code==='ERR_ASSERTION'?'invariant':'invalid_result'}
  }
}

// adapter 只能由受信任的调用方通过模块参数传入，不接受工单内的入口、路径或源码。
export function build(data,adapter=standard) {
  const inputs=validate(data)
  demand(adapter && typeof adapter.id==='string' && /^[a-z0-9][a-z0-9-]{0,63}$/.test(adapter.id)
    && Array.isArray(adapter.games) && typeof adapter.compile==='function','扩展入口需包含 id、games、compile')
  const items=inputs.map((input,i)=>prepare(input,i,adapter))
  const counts={ready:0,needs_input:0,unsupported:0}
  for(const item of items) counts[item.status]++
  return {schema:1,adapter:adapter.id,counts,items}
}
