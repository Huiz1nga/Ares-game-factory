// 这里的选项只产生文字。参考必须由作者逐项点选，不能从标题、搜索词或分类推断。
import { games, search, compile } from '../../library/explore.mjs'
import { chooseGame } from '../../production/choice.mjs'
import { MAX_TEXT, change, resolve, count, makePlan } from '../model.mjs'
export { MAX_TEXT, count, search }
export const KEY = 'zaochang.intake.v1'
export const MAX_PICKS = 24
export const DESTINATION = '../?intake=1'
export const titles = {prefer:'想要', must:'必须', exclude:'不要'}
export const categories = [
  ['route','选路闯关','选航线，控制速度。','在岔路作选择，控制速度穿过光环'],
  ['garden','采收经营','采收果子，按订单配货。','看订单摘果子，配好后手动交单'],
  ['grid','方格解谜','走方格，收集晶石。','在方格里找路，避开裂石捡晶石'],
  ['deck','组牌送货','组牌送货。','选航线、出牌投递，沿途补充牌组'],
  ['story','剧情冒险','剧情冒险。','在故事里做选择'],
  ['coop','多人合作','多人联机合作。','和朋友一起完成任务'],
  ['decor','自由建造','自由建造。','搭建自己的空间'],
  ['cards','卡牌策略','卡牌策略。','组合一套牌，考虑出牌顺序'],
  ['rhythm','音乐节拍','节奏音游。','跟着音乐踩节拍'],
  ['closet','换装搭配','换装搭配。','搭配服装和饰品'],
  ['sport','赛车竞速','赛车竞速。','驾驶车辆比赛']
]
export const choices = {
  genre:categories,
  action:categories.slice(0,3).map(([id,label,,hint])=>[id,label,{route:'先试选航线，控制速度。',garden:'先试采收配货。',grid:'先试走方格。'}[id],hint]),
  palette:[
    ['dusk','暮色','暮色配色。'],['mint','薄荷','薄荷绿配色。'],
    ['neon','霓虹','霓虹配色。'],['ink','墨线','墨线配色。']
  ],
  pace:[['calm','慢慢来','慢节奏。'],['brisk','紧凑点','快节奏。']],
  retry:[['forgiving','允许重试','允许重试。'],['strict','失误就结束','严格判定。']],
  target:[3,5,7].map(n=>[String(n),String(n),'目标 '+n+' 个。'])
}
export const samples = [
  '在海边的果园里亲手摘果子，按客人的订单配货。',
  '我想在夜里开船，遇到岔路自己选方向，船速别太快。',
  '想给朋友做个走方格的小挑战，收集晶石，走错还能再试。',
  '组牌送货，薄荷绿，送三单，允许重选一次。'
]
export function empty(){
  return {idea:'',notes:'',picks:[]}
}
export function chosen(state,field){
  const rows = state.notes.split('\n')
  return choices[field].find(([, ,line])=>rows.includes(line))?.[0] ?? null
}
// 每个选项就是补充栏里的独立一行。手改过的行不再由快捷选项接管。
export function choose(state,field,id){
  const group=choices[field]
  const selected=group?.find(item=>item[0]===id)
  if (!selected) throw new Error('选项已变更，请重新选择。')
  const rows=state.notes ? state.notes.split('\n') : []
  const replacing=rows.findIndex(row=>group.some(item=>item[2]===row))
  const next=rows.filter(row=>!group.some(item=>item[2]===row))
  if(!rows.includes(selected[2])) next.splice(replacing<0?next.length:replacing,0,selected[2])
  return {...state,notes:next.join('\n')}
}
export function getPick(pick) {
  return resolve(games,pick)
}
export function setPick(state,gameId,momentId,priority) {
  if(!getPick({gameId,momentId}))throw new Error('这项参考已变更，请重新搜索。')
  if(priority!==null&&!Object.hasOwn(titles,priority))throw new Error('请重新选择偏好。')
  const picks=change(state.picks,gameId,momentId,priority)
  if(picks.length>MAX_PICKS)throw new Error('创作室最多接收 24 项参考，请先移除一项。')
  return {...state,picks}
}
export function compose({idea,notes}) {
  return [idea,notes].filter(part=>part.trim()).join('\n')
}
export function check(state) {
  const text=compose(state)
  if (!text && !state.picks.length) return '请留下一个想法、一个分类或一项参考。'
  if (text.length>MAX_TEXT) return '已超出 '+(text.length-MAX_TEXT)+' 字，请缩短原话或补充要求。不会自动截断。'
  if(state.picks.length>MAX_PICKS)return '请将参考精简到 24 项以内。'
  if(count(state.picks)>3)return '最多参考 3 款作品。'
  const seen=new Set()
  for(const p of state.picks){
    const key=JSON.stringify([p?.gameId,p?.momentId])
    if(!p||!getPick(p)||!Object.hasOwn(titles,p.priority)||seen.has(key))return '参考失效或重复，请检查后再继续。'
    seen.add(key)
  }
  return ''
}
export function payload(state){
  const error=check(state)
  if(error)throw new Error(error)
  const picks=state.picks.map(({gameId,momentId,priority})=>({gameId,momentId,priority}))
  return {text:compose(state),picks}
}
// 通关数量只看编译器实际采用的目标。人数和局时只用于提示试玩边界，不改交接文字。
function explainScope(text,plan) {
  const people=text.match(/[0-9一二两三四五六七八九十百]+\s*(?:个|位|名)?(?:朋友|好友|同伴|队友|玩家|同学|人)/)?.[0]
  const duration=text.match(/[0-9一二两三四五六七八九十百]+(?:\.[0-9]+)?\s*(?:个?小时|分钟|秒钟?|分半|分内)/)?.[0]
  const building=/(?:建造|搭建|共建|建|造|建设)(?:[0-9一二两三四五六七八九十]+[座个片])?(?:小|海|浮空|荒)?岛|自由建造/
  const together=/(?:同时在线|一起在线|联机|组队|多人|双人|一起玩|同屏)/
  const positive=text.split(/[，。！？；,\n]/).filter(s=>!/(?:不想|不要|不用|不需要|取消|禁止|无需|不许|别|不联机)/.test(s))
  const group=positive.some(s=>together.test(s) || (people&&s.includes(people)&&/在线|一起|共同|合作/.test(s)))
  const build=positive.some(s=>building.test(s))
  const limits=[]
  let gaps=plan.gaps.slice()
  // 同一类缺口也可能包含排行榜、开放世界等其他要求，不能整类删除。
  function explain(message,subject,reason) {
    limits.push(message)
    gaps=gaps.filter(s=>!(s.startsWith('原话「')&&subject.test(s.split('」')[0])&&s.endsWith(reason)))
  }
  if(group)explain('多人在线暂不支持，目前只能单人试玩，没有联机功能。',together,'当前只能单人试玩，没有联机或排名功能。')
  if(build)explain('自由建造暂不支持，试玩里还不能搭建场景。',building,'还没有这类自由探索或布置功能。')
  if(duration&&plan.gaps.some(s=>s.includes(duration)&&s.includes('不能指定精确时长')))
    explain('目前不能把一局时长设为“'+duration+'”。',/分钟|小时|秒钟?|分半|分内/,'不能指定精确时长、步数或重试次数。')
  if(!limits.length)return plan
  const blocked=plan.conflicts.length||plan.title==='有一项还做不到'
  const offerAction=!plan.engine&&!blocked&&(build||group)
  if(offerAction)gaps=gaps.filter(s=>s!=='还没确定这一局的核心动作。')
  const scope={limits,offerAction}
  const result={...plan,scope,gaps:[...limits,...gaps]}
  if(blocked)return result
  const title=offerAction?'想保留设计单，还是另选可试动作？':'这些要求先记在设计单里，可以吗？'
  return {...result,questions:[title],...(offerAction?{
    title:'这份设计暂时不能试玩',summary:'原话会完整保留。只有你选了动作，才会把它加到补充要求里。'
  }:{})}
}
export function preview(state) {
  const text=compose(state)
  if(text.length>MAX_TEXT)return {title:'内容超出长度',summary:'所有文字都还在，缩短后可以继续核对。',engine:null,playable:false,applied:[],gaps:[],conflicts:[],questions:[]}
  // 引导只读取未选状态。编译时的等价措辞不写入 state 或交接数据。
  const decision=chooseGame({text,picks:state.picks})
  if(decision.kind==='choice'){
    const selectable=decision.canSelect!==false
    return {kind:'choice',canSelect:selectable,engine:null,playable:false,applied:[],gaps:[],conflicts:[],questions:[],
      title:selectable?'到创作室二选一':'两种玩法还需澄清',
      summary:selectable?'可以组牌投递，也可以选航道、控速穿环。带入创作室后，由你决定先做哪一种。':
        (decision.reason||'组牌投递和控速穿环还不能直接分开。请核对原话和共同要求，暂不生成试玩。')}
  }
  if(decision.kind==='deck'){
    const p=decision.plan
    const playable=!!(p.playable&&p.engine==='deck'&&!p.conflicts.length&&!p.gaps.length)
    return {...p,kind:'deck',playable,
      summary:p.summary||'原话和参考都会保留。请先核对下面的组牌要求。'}
  }
  const plan=explainScope(text,makePlan(decision.input,games,compile))
  return {...plan,kind:'standard',playable:!!(plan.playable&&plan.engine&&!plan.conflicts.length)}
}
const measures={grid:'颗晶石',garden:'笔订单',route:'道光环'}
// 每次访问只展示三项，无法同时实现的要求优先。不给未选择的项补默认答案。
export function prompts(state,plan=preview(state)){
  if(plan.kind==='deck'||plan.kind==='choice')return []
  // Only use evidence from actual matches, never treat the compiler's defaults as an answer.
  const effects=plan.applied.map(s=>s.split(' → ').at(-1)).join('\n')
  const knownTarget=/目标 [357] 个/.test(effects)&&!chosen(state,'target')
  const mood=/配色/.test(effects)&&/节奏/.test(effects)
  const retry=/失误后可以再试|失误就结束这一局/.test(effects)
  let first
  if(plan.conflicts.length||(!plan.engine&&plan.title==='有一项还做不到')){
    first={kind:'issue',title:plan.questions[0]||'哪些要求可以先放一放？'}
  }else if(plan.scope){
    first={kind:'scope',title:plan.questions[0],limits:plan.scope.limits,
      offerAction:plan.scope.offerAction||!!chosen(state,'action')}
  }else if(!plan.engine||chosen(state,'action')){
    first={kind:'action',title:'想先试哪一个动作？'}
  }else if(knownTarget){
    first={kind:'boundary',title:'还有什么想保留或避免的？'}
  }else first={kind:'target',title:'一局完成多少'+measures[plan.engine]+'？'}
  return [first,{kind:'mood',title:mood?'画面和节奏已提到，可再调整':'喜欢什么画面和节奏？'},
    {kind:'retry',title:retry?'已提到失误处理，可再调整':'失误了，希望怎样处理？'}]
}
// 交接只由页面末步的专用按钮调用。存储失败时不跳转，不触碰创作室的草稿。
export function handoff(state,write,navigate) {
  const value=JSON.stringify(payload(state))
  try { write(KEY,value) } catch {
    throw new Error('浏览器无法暂存这份需求。内容还在本页，允许本机存储后可以重试。')
  }
  navigate(DESTINATION)
}
