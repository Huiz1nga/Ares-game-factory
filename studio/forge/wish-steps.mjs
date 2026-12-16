// Turn an explicit, currently desired action into a confirmable suggestion.
// Work only on the active clauses. A previous version, an observer and a quote
// can supply context but cannot by themselves choose a game for the author.
import {actionContext} from '../../library/action-context/index.mjs'
import {operationSuggestions} from '../../library/verb-index/index.mjs'
import {blocksRule} from './boundaries.mjs'

export function activeText(value,context,excluded){
  const chars=value.split('')
  for(const span of context.ignored){
    if(!excluded.has(span.kind))continue
    // A future request to resume a saved state may contain "上次" or "原来".
    // Keep its capability requirement without reviving a discarded action.
    if(span.kind==='history'&&/(?:明天|下次|第二天|跨天|隔天|关掉|重新打开|退出).{0,22}(?:接着|继续|恢复进度|保留进度|还在)/.test(span.text)&&
       !/^(?:以前|之前|过去|原先|以前那版|上次是)/.test(span.text))continue
    if(span.kind==='observer'&&/^(?:我|请|想|希望|要|能不能)*(?:让玩家|让角色|玩家可以|玩家能)/.test(span.text))continue
    chars.fill(' ',span.at,span.at+span.size)
  }
  return chars.join('').replace(/^[、\s，,。；;！!?？：:]+|[、\s，,。；;！!?？：:]+$/g,'').trim()
}
export function parseActions(raw){
  const context=actionContext(raw)
  let current=activeText(raw,context,new Set(['observer','history']))
  if(context.ignored.some(x=>x.kind==='history')){
    current=current.replace(/^(?:后来|现在|这次)(?:想了?想|考虑之后|想清楚了)?还是(?=(?:我)?(?:只想|想要|要玩|决定|想玩|想做|选择))/,'')
  }
  const blocked=new Set(context.blocked)
  return {context,current,blocked:v=>blocksRule(blocked,v)}
}
export function proposedSteps(context,text,focused,forbids){
  const focus=focused?actionContext(text):context
  const masked=actionContext(text)
  const positive=activeText(text,masked,new Set(['history','observer','preserve','reference','quote','superseded','uncertain','refusal']))
  // Fallback remains role-scoped, never a second pass over a guarded raw request.
  if(focus.ambiguous)return []
  const proposed=focus.actions.slice()
  if(!proposed.length){
    proposed.push(...operationSuggestions(positive))
    // A collision rule may describe a condition on two pieces. Only the
    // explicit, unmasked author action permits us to offer a drop selector.
    if(!proposed.length&&/(?:我来|我要|手动|自己|亲手)(?:挑|选|选择|控制)落点/.test(positive)&&
       /(?:两个|一对|两颗|两只).{0,8}(?:同级|同款|相同).{0,12}(?:合成|合并)/.test(text))
      proposed.push(...operationSuggestions(text).filter(x=>x.code==='merge.switch'))
  }
  else{
    // Keep an explicit branch cue (e.g. alternate bends) alongside a broad
    // family match, but never introduce a new family or overrule a constraint.
    const alternatives=operationSuggestions(positive,true).filter(x=>x.rank>=3&&
      proposed.some(a=>a.code.split('.')[0]===x.code.split('.')[0])&&!proposed.some(a=>a.code===x.code))
    if(alternatives.length){
      proposed.unshift(...alternatives.map(({code,reason})=>({code,reason,specific:true})))
    }
  }
  return proposed.filter(({code})=>{
    const [engine,pattern]=code.split('.')
    return !forbids({engine,pattern},0)
  }).map(({code,reason,evidence,specific})=>({code,reason,...(evidence?{evidence:evidence.text}:{}),...(specific?{specific:true}:{})}))
}

// A compound request can be one real operation if every stated step has a
// counterpart in the same local rule. Selection and recipe credit stay manual.
const loops=[
 ['workshop.pulse',[/采果|摘(?:果|苹果|水果)|采水果|果园|果树|收果|苹果/,/榨汁|榨果汁|果汁/,/卖|交单|接单|订单|交货|顾客|升级|精酿/]],
 ['workshop.switch',[/进货|面粉/,/烘焙|烤糕|蛋糕/,/预算|报价|出价|卖给|叫价/]],
 ['workshop.sweep',[/伐木|砍树|木料/,/木板|锯板/,/交付|发货|送货|扩仓/]],
 ['survive.sweep',[/躲|逃|绕开|避开|走位|追兵|追我/,/捡|拾|吃掉|收集|护盾|加速|光团|光球/]],
 ['traverse.sweep',[/绕路|走近路|蓝泉|找泉|补给|补油/,/停步|停下|点灯|灯油|金灯/]],
 ['expedition.sweep',[/采贝|潜水|潜入水|海底|下潜|采珠/,/装满|上浮|卸货|回到船|返航|回船/]],
 ['dispatch.switch',[/采果|果园/,/纸坊|造纸|制纸/,/派|调|装箱|交货/]],
 ['deck.switch',[/组牌|打牌|出牌|组卡|抽卡|手牌/,/换旧|换新|换卡|换牌|加入牌|加牌/]],
 ['circuit.sweep',[/旋转|转动|转石片/,/接通|光路|连到|通电/]]
]
export function oneLoop(active,context){
  if(context.ambiguous||context.actions.length!==1||active.length<2)return null
  const code=context.actions[0].code
  const all=active.map(p=>p.text).join(' ')
  if(/多人|联机|合作|对战|一定|不能|必须|自动|同时控制|随便|或者|二选一|(?:换|切换)(?:游戏|玩法)/.test(all))return null
  const rule=loops.find(([name,tests])=>name===code&&tests.filter(re=>re.test(all)).length>=2&&
    active.every(p=>tests.some(re=>re.test(p.text))))
  return rule?code:null
}
