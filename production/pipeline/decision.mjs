import {games,compile} from '../../lab/reference.mjs'
import {makePlan,resolve,isParams} from '../../studio/model.mjs'
import {parse} from '../../fusion/parse.mjs'
import {engines,options} from '../rules.mjs'
import {demand,objectKeys} from './input.mjs'

export const standard={games,compile,id:'lab-reference-v1'}
const tags={
  route:['engine','route'],garden:['engine','garden'],grid:['engine','grid'],
  dusk:['palette','dusk'],mint:['palette','mint'],neon:['palette','neon'],ink:['palette','ink'],
  calm:['pace','calm'],brisk:['pace','brisk'],forgiving:['forgiving',true],strict:['forgiving',false],
  short:['target',3],normal:['target',5],long:['target',7],chain:['chain',true]
}

// 限于引擎实际能表达的对象。命中一个动词不等于覆盖了整句话。
const absentObject=/^(?:开船|小船|游船|划船|驾驶小船|开快艇|渡船|开船过关|控(?:制)?(?:车|船)速(?:度)?|跑山路|转弯|过弯|弯道|拐弯|赛道|菜园|菜地|收菜|摘菜|摘花|卖菜|点餐|收庄稼|顾客点单|顾客下单|客人点单|果树|宝石|水晶)$/
const fillers=/能不能|可以吗|我希望|我想要|想要|我想|帮我|请给我|给我|做一个|做个|来一个|来个|来点|一个|小游戏|游戏|手机上|能玩|试玩|原创|这次|一下|一点|最好|希望|务必|必须|一定要|锁定|保留|不能有|不需要|不想要|不要|别用|去掉|排除|禁止|不想|只能|只要|喜欢|首选|需要|可以|走错|失误后|还能|同时|然后|接着|并且|以及|或者|就好|就行|谢谢|都行|随便|目标数|目标|数量|配色|画面|节奏|颜色|采用|使用|改成|调成|设为|换成|选择|控制|调整|穿过|通过|完成|收集|收齐|集齐|拾取|拿到|避开裂石|按单|按要求|按订单|水果|果子|左右|方向|速度|[做给请我想要得能来在用让把玩看走过选按再先就和也与或并的地了吧啊是为将可加、：:,\s]/gu
function residuals(text,engine) {
  const reasons=[]
  for(const part of text.normalize('NFKC').split(/[\n\r,;。!?！？，；]+/)) {
    const clause=part.trim()
    if(!clause) continue
    const {requests}=parse(clause)
    if((engine==='grid' && /水果|果子|速度|驾驶/.test(clause)) ||
       (engine==='route' && /水果|果子|采集|收集|拾取/.test(clause)) ||
       (engine==='garden' && /选道|速度|裂石|方向/.test(clause))) {
      reasons.push('「'+clause.slice(0,60)+'」含有该玩法没有的对象或操作。')
    }
    if(/(?:指定|给我|必须|允许|可以|最多|只有|再来|额外|奖励|限制)(?:再|多)?[一二两三四五六七八九十0-9]+次(?:失误|机会|重试|复活)/.test(clause)) {
      reasons.push('当前不能指定精确的重试次数。')
    }
    let offset=0,rest=''
    for(const r of requests) {
      if(!Number.isInteger(r.index) || r.index<offset || r.implied) continue
      rest+=clause.slice(offset,r.index)+'|'
      offset=r.index+r.term.length
      if(r.priority!=='exclude' && absentObject.test(r.term)) {
        reasons.push('当前玩法不能承诺「'+r.term+'」对应的具体对象或动作。')
      }
    }
    rest+=clause.slice(offset)
    const omitted=rest.split('|').map(s=>s.replace(fillers,'')).filter(Boolean)
    if(omitted.length) reasons.push('请单独确认「'+clause.slice(0,60)+'」中的未覆盖要求。')
  }
  return [...new Set(reasons)]
}

export function checkRuntime(config) {
  objectKeys(config,['engine','params','chain'],'预览配置')
  demand(engines.includes(config.engine),'预览玩法无效')
  objectKeys(config.params,Object.keys(options),'预览参数')
  demand(isParams(config.params) && Object.entries(options).every(([k,v])=>v.includes(config.params[k])),'预览参数不在真实引擎范围')
  demand(!('chain' in config) || (config.chain===true && config.params.forgiving),'连胜保护与容错设置不相容')
  return config
}

function mismatch(refs,config) {
  const reasons=[]
  for(const ref of refs) {
    const {tag,priority,label}=ref
    if(!Object.hasOwn(tags,tag)) {
      if(priority!=='exclude') reasons.push('无法验证「'+label+'」的实际效果。')
      continue
    }
    const [field,value]=tags[tag]
    const selected=(field==='engine'||field==='chain'?config:config.params)[field]===value
    if(selected===(priority==='exclude')) reasons.push('没有兑现「'+label+'」的选择。')
  }
  return reasons
}

export function decide(input,adapter=standard) {
  const refs=[]
  for(const p of input.picks) {
    const item=resolve(adapter.games,p)
    if(!item) return {status:'needs_input',reasons:['参考编号已失效，请重新选取作品和时刻。'],questions:['要保留哪一项参考？'],refs}
    refs.push({...p,tag:item.moment.tag,label:item.moment.label,title:item.game.title})
  }
  const plan=makePlan(structuredClone(input),adapter.games,adapter.compile)
  for(const k of ['gaps','conflicts','questions','applied']) {
    demand(Array.isArray(plan[k]) && plan[k].every(v=>typeof v==='string'),'编译返回的 '+k+' 无效')
  }
  const {gaps,questions,conflicts,applied}=plan
  const extras=residuals(input.text,plan.engine)
  const knownGap=gaps.filter(g=>!g.includes('还没确定这一局') && !g.includes('还没对应到可试玩'))
  const beyond=knownGap.some(g=>/只供研究|还没有|没有实现|不能|不支持|做不到|暂时|只能|范围|尚未|无法|没有自动|没有改动/.test(g)) ||
    conflicts.some(g=>/无法保证|不支持|没有逐步|不能关闭|有步数限制/.test(g))
  const unique=values=>[...new Set(values)]
  const reasons=unique([...conflicts,...gaps,...extras])
  const base={refs,applied,questions,reasons}
  if(beyond) return {...base,status:'unsupported'}
  if(conflicts.length || (!extras.length && (questions.length || (!plan.engine && !knownGap.length)))) {
    return {...base,status:'needs_input'}
  }
  if(reasons.length || !plan.playable || questions.length) {
    const missing=extras.length && (plan.engine || /必须|一定|只能|锁定/.test(input.text))
    const status=missing || knownGap.length ? 'unsupported':'needs_input'
    if(!reasons.length) reasons.push('请明确一种支持的玩法及目标。')
    return {...base,status}
  }
  const allowed=['title','summary','engine','params','chain','applied','questions','conflicts','gaps','playable']
  const unknown=Object.keys(plan).filter(k=>!allowed.includes(k))
  if(unknown.length) return {...base,status:'unsupported',reasons:['编译结果含当前预览无法验证的扩展字段。']}
  demand(plan.chain===undefined || typeof plan.chain==='boolean','编译结果中的连胜保护字段无效')
  const config=checkRuntime({engine:plan.engine,params:{...plan.params},...(plan.chain?{chain:true}:{})})
  // 适配器与工作台可按不同顺序输出相同参数。摘要统一按共用词典顺序计算。
  config.params=Object.fromEntries(Object.keys(options).map(k=>[k,config.params[k]]))
  const explicit=parse(input.text).requests
    .filter(r=>r.tag && r.slot)
    .map(r=>({label:r.term,tag:r.tag,priority:r.priority}))
  const failed=mismatch([...refs,...explicit],config)
  if(failed.length) return {...base,status:'unsupported',reasons:failed}
  return {...base,status:'candidate',config}
}
