import {games} from '../../library/database.mjs'
import {options,paramsOf} from './rules.mjs'

const tags={
  dusk:['palette','dusk'],mint:['palette','mint'],ink:['palette','ink'],neon:['palette','neon'],
  calm:['pace','calm'],brisk:['pace','brisk'],strict:['forgiving',false],forgiving:['forgiving',true],
  short:['target',3],long:['target',7]
}
const names={palette:'配色',pace:'风力压力',target:'投递单数',forgiving:'失误重选'}
const values={dusk:'暮色',mint:'薄荷',ink:'墨线',neon:'霓虹',calm:'舒缓',brisk:'紧凑',true:'允许重选一次',false:'失误即结束'}
const display=value=>values[value]??value+' 单'
const choices=[
  [/^(?:牌组构建|构建牌组|构筑牌组|牌组构筑|卡组构筑|卡组构建|卡牌构筑|组建卡组|组牌跑商|组牌|构筑卡组|构建卡组|组建牌组|边走边改一副牌|选牌入组|选牌加入牌组|卡牌跑商|用卡牌送货|打牌送货|回合制卡牌|牌组经营)/,'deck'],
  [/^(?:回合选路|路线经营|选航线|选路线|航线经营|选择航线|选择路线|二选一航线|走商|跑商|送货|出牌送货|出牌|投递邮件|用牌投递|回合制|每站选牌|投递订单|经营邮路|邮路|选路送货)/,'route'],
  [/^(?:暮色|黄昏|夕阳)/,'palette','dusk'],[/^(?:墨线|墨色|水墨)/,'palette','ink'],
  [/^(?:薄荷绿|薄荷|青绿)/,'palette','mint'],[/^(?:霓虹色|霓虹)/,'palette','neon'],
  [/^(?:紧凑|困难|高消耗|高风阻)/,'pace','brisk'],
  [/^(?:舒缓|轻松|慢节奏|节奏慢一点|节奏慢|低消耗|标准风力)/,'pace','calm'],
  [/^(?:允许重选一次|允许重选|失误可重选|容错一次|允许失误|允许重试|能重选|可重试|失误能重试|宽松)/,'forgiving',true],
  [/^(?:严格判定|严格|失误即结束|失误就结束|失误即败|一次失误就结束|零容错)/,'forgiving',false]
]
const count=/^(?:目标为?|完成|送达|送完|投递|送|交付|跑完|做|收发)?([0-9]+|[零一二三四五六七八九十两]+)(?:笔订单|个订单|订单|单|站|个目标|个包裹|件包裹|个快递|件快递|封信|个)/
const absent=/^(?:联机|双人|多人|联网|战斗|卡牌战斗|内购|收费|广告|自动出牌|排行榜|开放世界|付费抽卡|对战)$/
const core=new Set(['deck','route'])
const bad=message=>{throw Error(message)}
const plain=obj=>obj!==null && typeof obj==='object' && Object.getPrototypeOf(obj)===Object.prototype
const validKeys=(obj,keys)=>plain(obj) && Object.keys(obj).every(k=>keys.includes(k))
const output=()=>({status:'needs_input',playable:false,engine:null,title:'云港邮路',summary:'',params:null,applied:[],gaps:[],conflicts:[],questions:[],locks:{},excluded:{},sources:[]})

function readText(text,add,out) {
  for(const raw of text.normalize('NFKC').split(/[。！？!,，、；;+\n]+/)) {
    let clause=raw.replace(/\s/g,'')
    let priority='prefer'
    while(clause) {
      const prefix=clause.match(/^(?:请帮我|我要|我想要|我想|想要|帮我|我希望|我喜欢|做一条|做一个|来一个|来个|做个|可以|先|然后|并且|或者|和|与|加上|再|想|要|用|的|玩|请|把|以)/)
      if(prefix && !clause.startsWith('用卡牌') && !clause.startsWith('用牌')) {
        clause=clause.slice(prefix[0].length)
        continue
      }
      const qualifier=clause.match(/^(必须|一定要|锁定|只能|务必|不要|不能有|排除|拒绝|禁止|不用|希望|偏好|最好)/)
      if(qualifier) {
        priority=/^(不要|不能有|排除|拒绝|禁止|不用)$/.test(qualifier[0])?'exclude':/^(希望|偏好|最好)$/.test(qualifier[0])?'prefer':'must'
        clause=clause.slice(qualifier[0].length)
        if(!clause) out.questions.push('请补充要保留或排除的要求。')
        continue
      }
      const num=clause.match(count)
      if(num) {
        const value=({三:3,五:5,七:7})[num[1]]??Number(num[1])
        if(!options.target.includes(value)) out.gaps.push('仅支持 3、5 或 7 单，不能兑现「'+num[0]+'」。')
        else add('target',value,priority,num[0])
        clause=clause.slice(num[0].length)
        continue
      }
      const hit=choices.find(([pattern])=>pattern.test(clause))
      if(hit) {
        const term=clause.match(hit[0])[0]
        add(hit[1],hit[2]??true,priority,term)
        clause=clause.slice(term.length)
        continue
      }
      if(priority==='exclude' && absent.test(clause)) out.applied.push('已排除「'+clause+'」。')
      else out.gaps.push('暂不支持或无法完整识别「'+raw.trim().slice(0,60)+'」。')
      break
    }
  }
}

function reference(moment) {
  // 本引擎的紧凑档只改变风力压力，不能兑现即时移动或限时决策。
  if((moment.tag==='ink' && /黑白/.test(moment.label)) || moment.tag==='brisk' || (moment.tag==='calm' && !/想一|算清|心算|舒缓/.test(moment.label))) return null
  if(Object.hasOwn(tags,moment.tag)) return tags[moment.tag]
  if(moment.tag==='route' && /选航线|分支选择|挑路|挑方向|岔路选择/.test(moment.label)) return ['route',true]
  if(/^(?:牌组构建|组建卡组|构筑牌组|卡组构筑|边走边改一副牌)$/.test(moment.label) && ['play','rule'].includes(moment.kind)) return ['deck',true]
  return null
}

export function compile(input,catalog=games) {
  const out=output(),rows=[]
  function add(key,value,priority,source) {rows.push({key,value,priority,source})}
  if(!validKeys(input,['text','picks']) || input.text!==undefined && (typeof input.text!=='string'||input.text.length>500) ||
     input.picks!==undefined && (!Array.isArray(input.picks)||input.picks.length>24)) {
    out.questions.push('请提交 500 字以内的原话与有效参考列表。')
    return out
  }
  const {text='',picks=[]}=input
  readText(text,add,out)
  const seen=new Set(),ids=new Set()
  for(const p of picks) {
    if(!validKeys(p,['gameId','momentId','priority']) || typeof p.gameId!=='string' || typeof p.momentId!=='string' ||
       !['must','prefer','exclude'].includes(p.priority)) {
      out.questions.push('请检查参考编号和优先级。')
      continue
    }
    const game=catalog.find(g=>g.id===p.gameId)
    const moment=game?.moments.find(m=>m.id===p.momentId)
    if(!moment) {out.questions.push('参考已失效，请重新选择。');continue}
    const id=p.gameId+'/'+p.momentId
    if(seen.has(id)) {out.conflicts.push('同一个时刻不能重复选择。');continue}
    seen.add(id);ids.add(p.gameId)
    const effect=reference(moment)
    if(!effect) out.gaps.push('本组件无法兑现「'+moment.label+'」。')
    else {
      add(...effect,p.priority,moment.label)
      out.sources.push({...p,label:moment.label,field:effect[0],value:effect[1]})
    }
  }
  if(ids.size>3) out.conflicts.push('最多参考三款作品。')
  for(const row of rows.filter(r=>core.has(r.key))) {
    const label=row.key==='deck'?'每站从两张牌中选一张入组，下一站抽到。':'每回合选近岸或跨岭，再出一张牌。'
    if(row.priority==='exclude') out.conflicts.push('不能排除固定动作「'+row.source+'」。')
    else out.applied.push(label)
  }
  const params=paramsOf()
  for(const [field,list] of Object.entries(options)) {
    const entries=rows.filter(r=>r.key===field)
    const excluded=[...new Set(entries.filter(r=>r.priority==='exclude').map(r=>r.value))]
    const positive=[...new Set(entries.filter(r=>r.priority!=='exclude').map(r=>r.value))]
    const allowed=list.filter(v=>!excluded.includes(v))
    if(!allowed.length || positive.length>1 || positive.some(v=>excluded.includes(v))) {
      out.conflicts.push(names[field]+'的要求冲突，请只保留一种。')
      continue
    }
    params[field]=positive[0]??allowed[0]
    if(excluded.length) out.excluded[field]=excluded
    if(entries.some(r=>r.priority==='must')) out.locks[field]=params[field]
    if(entries.length) out.applied.push(names[field]+'采用'+display(params[field])+'。')
  }
  out.applied=[...new Set(out.applied)]
  if(out.gaps.length) {
    out.status='unsupported'
    out.questions.push('愿意去掉未支持的要求后，再生成一版吗？')
  } else if(out.conflicts.length) out.questions.push('请先决定要保留的要求。')
  else if(!rows.some(r=>r.key==='deck'&&r.priority!=='exclude')) out.questions.push('要试试每站选牌入组、选路线送货的玩法吗？')
  if(out.questions.length) return out
  return finalize(out,params)
}

function finalize(out,params) {
  return {...out,status:'ready',engine:'deck',playable:true,params,
    summary:'投递 '+params.target+' 单，至少赚 '+params.target*4+' 金币。'+display(params.palette)+'配色，'+
      (params.pace==='brisk'?'每条路线多需 1 点风力':'标准风力要求')+'，'+display(params.forgiving)+'。'}
}

export function revise(plan,patch) {
  if(!plan?.playable || plan.engine!=='deck' || !validKeys(patch,Object.keys(options))) bad('试改只能变更已登记参数')
  const params=paramsOf({...plan.params,...patch})
  for(const [k,v] of Object.entries(params)) {
    if((Object.hasOwn(plan.locks,k)&&plan.locks[k]!==v) || plan.excluded[k]?.includes(v)) bad(names[k]+'与原方案的锁定或排除要求冲突')
  }
  const next=structuredClone(plan)
  if(!Object.keys(params).some(k=>params[k]!==plan.params[k])) bad('请至少修改一个参数')
  next.applied=Object.keys(params).filter(k=>params[k]!==plan.params[k]).map(k=>names[k]+'改为'+display(params[k])+'。')
  return finalize(next,params)
}

export function editions(plan) {
  if(plan?.engine!=='deck'||!plan.playable) bad('无法保存未通过编译的方案')
  const base=structuredClone(plan)
  let current=base
  return {
    getPlan:()=>structuredClone(current),
    edit(patch){const v=revise(current,patch);current=v;return structuredClone(v)},
    restore(){current=base;return structuredClone(current)}
  }
}
