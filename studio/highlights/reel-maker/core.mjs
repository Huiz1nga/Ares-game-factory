import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {readRecipe} from '../../forge/all.mjs'
import {playerSource,gameSource} from '../../forge/embed.mjs'
import {controlScheme} from '../../forge/runtime.mjs'
import {signature} from '../model.mjs'
import {choose,expand,pack,play,insist} from './select.mjs'
export const url=name=>new URL(name,import.meta.url)
export const read=file=>readFileSync(file,'utf8')
export const sha=x=>createHash('sha256').update(x).digest('hex')
export const digest=x=>sha(JSON.stringify(x))
export const code=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
export const labels={left:'左',right:'右',up:'上',down:'下',action:'动作'}
export async function prepare(task){
  insist(task?.recipe?.version===1,'请提供 version 为 1 的工作台配方')
  insist(task.hz===undefined||task.hz===60,'需要每秒 60 个逻辑步的按键')
  const keys=expand(task.runs)
  const plan=readRecipe(task.recipe),config=plan.config
  const picks=plan.selections.map(x=>x.key)
  const recipe={version:1,ids:plan.ids,options:{...plan.options,picks}}
  // 旧的导入文件若带有 applied，必须重新得到同一实际局面，避免静默改版。
  if(task.recipe.applied)assert.deepEqual(task.recipe.applied,config,'原始配方已漂移')
  assert.deepEqual(readRecipe(recipe).config,config,'选择键无法固定')
  if(plan.tentative.length)insist(plan.tentative.every(i=>task.recipe.options?.picks?.[i]===picks[i]),'待确认角色必须显式选择')
  insist(/^[a-z]+$/.test(config.engine),'不支持的本地组件名')
  const path='production/forge/'+config.engine+'/index.mjs'
  const module=read(url('../../../'+path))
  // 直接复用工作台的原生导出逻辑、手势、装饰层和挑战规则。
  const source=await gameSource(module,config,read,code)
  const runtime=await playerSource(read(url('../../forge/runtime.mjs')),config,read)
  const {createScene}=await import(code(source))
  const create=()=>createScene({...config})
  const states=play(create,keys)
  insist(states.length===keys.length+1,'游戏结束后仍有按键，请按单局分开')
  const cut=choose(config,states,keys,create)
  const {firstTick,lastTick,frames,frameTicks,handoff,action}=cut
  const [label,help]=controlScheme(config)
  const button=action==='action'?label||'动作':labels[action]
  const caption=task.caption??(cut.alternate.status==='lost'?'这次没按「'+button+'」，这局就到这儿了':'「'+button+'」少按一下，还能拿几分？')
  insist(typeof caption==='string'&&caption.trim()&&Array.from(caption).length<=50,'文案限 1 至 50 字')
  const timeline={firstTick,lastTick,frames,ids:recipe.ids,sig:signature(recipe),runs:pack(keys.slice(0,lastTick))}
  if(frameTicks.every((n,j)=>n===firstTick+2*j))timeline.stride=2
  else timeline.frameTicks=frameTicks
  const evidence={component:path,sha256:sha(module),sceneSha256:sha(source),runtimeSha256:sha(runtime),
    startHash:digest(states[handoff]),traceHash:digest(states.map(digest)),endHash:digest(states[lastTick]),inputHash:digest(keys)}
  const roles=plan.selections.map(s=>({key:s.key,mode:s.mode,decision:s.proof?.decision??'manual'}))
  const data={recipe,config,roles,title:plan.title,caption,button,help,cut,timeline,evidence}
  return {source,runtime,create,keys,states,data}
}
