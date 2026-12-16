// A guard constrains an author-approved operation, never a work or a title.
// Direct phrases are allowed to establish a family or a smaller scope.
// A proposal from the positive ranker alone is never promoted to a hard rule.
import {rankActions} from '../verb-rank/safe.mjs'
import {describeMechanism} from '../decision-contracts/index.mjs'

const patterns=['sweep','switch','pulse']
const controls={'@hold':['pulse.sweep','jump.pulse','sport.sweep','sport.pulse']}
const usable=code=>{
  if(typeof code!=='string')return false
  if(code==='@hold')return true
  const [engine,pattern='sweep',extra]=code.split('.')
  return extra===undefined&&!!describeMechanism({engine,pattern})
}
const accepts=(scope,code)=>scope==='@hold'?controls[scope].includes(code):
  code===scope||code.startsWith(scope+'.')
function intersects(a,b){
  if(!a||!b)return false
  if(a==='@hold'||b==='@hold')return controls['@hold'].some(x=>accepts(a,x)&&accepts(b,x))
  return accepts(a,b)||accepts(b,a)
}
const family=[
 [/竞速|驾驶汽车|赛车|驾车|开车(?!票|门)|开汽车/,'drive'],
 [/跑酷|跳跃|平台跳|跳台/,'jump'],[/飞行|滑翔/,'fly'],
 [/卡牌|打牌|卡组|牌组|出牌/,'deck'],[/剧情选择|对话玩法/,'story'],
 [/拍照|摄影|跟拍/,'aim'],[/[拍节]奏游戏|音游/,'pulse'],[/推理|查案/,'deduce'],
 [/下潜|潜水/,'expedition'],[/潜行|潜入/,'stealth'],[/开店|工坊经营/,'workshop'],
 [/放置游戏|挂机/,'idle'],[/换位消除|消除玩法/,'merge'],[/分线调度|调度/,'dispatch']
]
const direct=[
 [/长按|按住不放|按着不松/,'@hold'],
 [/连续.{0,4}弯|反弯|左右过弯/,'drive.switch'],[/(?:车速|过弯|开车).{0,4}加速/,'drive.pulse'],[/过弯|转弯穿门/,'drive.sweep'],
 [/回头跳|往回跳|跳.{0,3}折返/,'jump.switch'],[/按住.{0,4}跳|长按跳|高低跳/,'jump.pulse'],[/跳.{0,3}平台|起跳摘星/,'jump.sweep'],
 [/穿[过越]?(?:圆|金|光)?[圈环]|飞.{0,4}航门/,'fly.sweep'],[/补充灯油|绕路补油/,'traverse.sweep'],
 [/躲.{0,3}(?:追兵|追击|怪)|绕开追兵/,'survive.sweep'],[/按编号拍星/,'aim.pulse'],[/等.{0,3}露面拍/,'aim.switch'],[/跟拍.{0,3}鸟/,'aim.sweep'],
 [/方向反击/,'duel.switch'],[/时机反击/,'duel.pulse'],[/长音|拖音/,'pulse.sweep'],[/双轨|左右接音/,'pulse.switch'],[/(?:打|点|敲|踩)(?:拍子|节拍|鼓点)/,'pulse.pulse'],
 [/躲.{0,3}巡逻灯/,'stealth.sweep'],[/踩脚印|盖印/,'stealth.switch'],[/灯灭.{0,4}过/,'stealth.pulse'],
 [/选.{0,2}帮谁|好感选择/,'story.sweep'],[/对话选路|口信选路/,'story.switch'],[/绳.{0,5}换.{0,3}油|灯油.{0,4}换绳/,'story.pulse'],
 [/伐木|做木板|锯板|采木|加工木料/,'workshop.sweep'],[/报价|给.{0,4}定价/,'workshop.switch'],[/榨汁|榨成果汁/,'workshop.pulse'],
 [/[接挑领选].{0,3}委托/,'quest.sweep'],[/选搭档|挑队友/,'quest.switch'],[/学.{0,2}技能/,'quest.pulse'],
 [/占领地块|扩地/,'tactics.sweep'],[/走格|回合拦截/,'tactics.switch'],[/塔防|布防|守线/,'tactics.pulse'],
 [/矿炉升级|自动采矿/,'idle.sweep'],[/卖[矿晶]石/,'idle.switch'],[/蓄力增产/,'idle.pulse'],
 [/推(?:动|移)?(?:木|纸|货)?箱/,'logic.sweep'],[/踩.{0,3}(?:踏板|机关|开关)|踏板开路/,'logic.switch'],[/冰面滑行|滑到墙/,'logic.pulse'],
 [/光路拼图|转.{0,3}镜片|接通光路/,'circuit.sweep'],[/转.{0,3}齿轮/,'circuit.switch'],[/整列.{0,3}光/,'circuit.pulse'],
 [/回收.{0,4}牌|弃牌补能/,'deck.sweep'],
 [/(?:换|替换|更换|替换掉|换掉)(?:新|旧)?[牌卡]|[旧手]?[卡牌].{0,4}换[成作]?新[牌卡]|组牌|构筑卡组|新牌.{0,4}加.{0,4}卡组/,'deck.switch'],
 [/按.{0,3}花色.{0,3}出牌|连锁出牌/,'deck.pulse'],
 [/射门|点球|踢球/,'sport.sweep'],[/打网球|网球回击|接发球/,'sport.switch'],[/推杆|高尔夫/,'sport.pulse'],
 [/摆放家具|摆件布置/,'collect.sweep'],[/整理物[件品]|物[件品].{0,3}(?:调换|交换)位置/,'collect.switch'],[/物品配对/,'collect.pulse'],
 [/三消/,'merge.sweep'],[/合并果子/,'merge.switch'],[/划线消除/,'merge.pulse'],
 [/盖房|住宅选址/,'settle.sweep'],[/矿场.{0,4}供电|电网/,'settle.switch'],[/住宅.{0,4}栽树/,'settle.pulse'],
 [/送货|送餐|派单|派送|抢订单/,'dispatch.sweep'],[/工位接力|派人.{0,3}装箱/,'dispatch.switch'],[/风向.{0,4}改派/,'dispatch.pulse'],
 [/校时|核对车票/,'deduce.sweep'],[/比对证词|核对口供/,'deduce.switch'],[/还原换乘/,'deduce.pulse'],
 [/[架搭铺造建](?:一座|个|座)?桥/,'construct.sweep'],[/拼岛|造岛/,'construct.switch'],[/围池|修堤/,'construct.pulse'],
 [/[采捡摸取]贝/,'expedition.sweep'],[/日贝.{0,4}月贝/,'expedition.switch'],[/趁潮采珠|撬贝/,'expedition.pulse']
]
function resolve(t,hard=false){
 const positives=rankActions(t),suggestions=positives.map(c=>c.code)
 if(/(?:多人|联机|联网|开麦|实时对战|自动寻路|自由合成|开放世界|押送|运货车|自动驾驶|代打|换个(?:卡|牌)组|火车驾驶|车票.{0,6}过弯|开车.{0,3}送货|漂移物理)/.test(t))
    return {suggestions}
 const scan=list=>list.flatMap(([re,code])=>{
    const m=re.exec(t)
    return m?[{code,start:m.index,end:m.index+m[0].length}]:[]
 })
 let hits=scan(direct)
 if(hits.some(h=>h.code==='jump.pulse'||h.code==='pulse.sweep'))hits=hits.filter(h=>h.code!=='@hold')
 hits=hits.filter((h,i,a)=>!a.slice(0,i).some(v=>v.start<=h.start&&v.end>=h.end))
 const broad=scan(family)
 if(!hits.length)hits=broad
 else if(broad.some(g=>!hits.some(h=>intersects(g.code,h.code))&&/和|与|还有|一起|以及/.test(t)))return {suggestions}
 if(hits.length===1)return {...hits[0],suggestions}
 if(!hits.length&&!hard&&suggestions.length===1){
   const e=positives[0].evidence
   return {code:suggestions[0],start:e.at,end:e.at+e.size,suggestions,indirect:true}
 }
 return {suggestions}
}

const quotePairs={ '《':'》','【':'】','「':'」','“':'”','‘':'’','"':'"','『':'』' }
function prepare(raw){
 const chars=[],map=[],stack=[]
 for(let i=0;i<raw.length;i++){
  const c=raw[i]
  if(!stack.length&&/[^\S\r\n]/u.test(c))continue
  map.push(i)
  if(stack.length&&stack.at(-1)===c){stack.pop();chars.push('◇');continue}
  if(quotePairs[c])stack.push(quotePairs[c])
  else if(/[》】」”’』]/.test(c))return null
  chars.push(stack.length?'◇':c)
 }
 if(stack.length)return null
 const span=(a,b)=>({start:map[a],end:map[b-1]+1,text:raw.slice(map[a],map[b-1]+1)})
 return {s:chars.join(''),span}
}
const edit=/^(?:(?:我|现在|这次|想|要|请|再|干脆|就|最后|还是|玩法|那么|直接|然后|这回|那|改口了|今天)){0,6}(?:换成|改成|改为|改做|改玩|换为|改用|换做|换回|改回)/
const correction=/^(?:那|算了|啊|哎|哎呀|等一下|等等|我|我又|我刚刚|我刚|我刚才|刚才|刚|前面|上句|刚刚){0,5}(?:说错了?|说反了?|改口了?|反悔了?|改主意了?|撤回上句|撤回刚才那句|口误|说岔了|不对$)/
const no=/不要|不用|不想|(?<![区性个识级分特类])别(?!人|的|样|称)|不[准许做玩加选用开搭要换推踩带含改]|拒绝|不希望|不允许|不能|禁止|禁用|取消|删掉|去掉|不再|不需要|杜绝|不接受|免了|算了|不要了|不必|去除|排除掉/
const denial=/不要保留|不想保留|别保留|别只|不是要|并非|不确定|还没(?:想|决)|没想好|要不要|能不能|可不可以|是否|不反对|不排斥|不排除|不一定|不是不|不能不|并非不|不禁止|并不是|不必非|不太想|不确定|不想只|(?:别|不要|不能|不必)(?:只|光|仅|太|总是)|别.{0,4}替我|也许|假如|如果|除非|视情况|万一|说不准|拿不准|要么|二选一|或者|还是.{0,8}(?:好|呢|吗)|犹豫|替我决定|全换掉/
const must=/必须|必需|一定|务必|得有|只能|非.{1,32}不可|少不了|缺一不可|没有.{1,24}不行|不可缺|硬要求|强制/
const keep=/保留|照旧|沿用|保持|维持|继续用|接着用|锁定|留着|(?:保持|玩法|操作|照旧|先|暂时|这次|原样|继续)?不变$|不动$|别.{0,2}(?:删|取消|去掉|动)|(?:不(?:要|用|想)?|别)(?:改|换)(?:动|掉|这|那|原|旧|之前|玩法|操作|规则|机制|成|为|$)|不许改/
const history=/昨天说|上次说|以前想|原先|原来|原版|老版|旧版|早先|本来|原本|曾经|过去|上回想|上一版|上次想|之前(?:的|想|是|在)|最开始/
const decor=/环境|背景|布景|画[风面]|手感|配色|场景|插画|镜头|海报|字幕|过场|封面|光影|装饰|台词|同款风格|墙上写|演示|旁白|录像|动画|美术|只有图|只作参考|壁纸|霓虹|夜景|水墨/
const other=/^(?:我的?|这个|那个|由|让|我让|旁边|交给|看|看着|轮到|听|听说|跟着){0,5}(?:朋友|主播|演员|角色|他|她|别人|他们|其他人|队友|旁人|人在|AI|NPC|路人|电脑|系统|机器人|对手|同学|信使|同事|老板)(?!的)/i
const self=/^(?:现在|这回|这次|但|实际|真正|轮到|至于|而是|但是|不过|后来|最后|我说的是|接下来|然后|就){0,6}(?:我|玩家|自己|亲手|亲自|操作|必须|禁止|别|不要|要做|实际想|改成|玩法|核心|真正想)/
const cardExchange=/(?:[牌卡].{0,7}换(?:成|为|作)?新[牌卡]|新牌.{0,8}替换旧牌|旧[牌卡].{0,4}换)/
function clauses(s){
 const cuts=/[。！？!?,，；;：:、\n\r]+|但是|不过|可是|而是|但(?=我|又|别|不要|玩家|必须|一定|不能|想|保留)|(?=又不要|也不要|还要做|而且必须)|(?<![让叫替给问帮对说逼劝])(?=我(?:刚(?:刚|才)?说|自己|亲自|来|必须|想|只|负责|要|改成)|玩家(?:自己|必须|要|来|想)|轮到我)|(?=然后|接着做|之后再|再做|再加|再来|再送货|再踩|再搭|再推|再开车|再换牌|再射门)/gu
 const items=[]
 let from=0
 for(const m of s.matchAll(cuts)){
   const end=m.index
   if(end>from&&/^再/.test(s.slice(end))){
     const head=s.slice(from,end)
     if(/(?:别|不用|不要|不准|不许|不想|不能|不必|禁止|然后|之后)$/.test(head)||denial.test(head))continue
     if(/(?:采木|伐木|锯板)/.test(head)&&/^再做(?:木)?板/.test(s.slice(end)))continue
   }
   if(end>from)items.push({a:from,b:end,t:s.slice(from,end)})
   from=end+m[0].length
 }
 if(from<s.length)items.push({a:from,b:s.length,t:s.slice(from)})
 return items
}

const hard=k=>k==='require'||k==='keep'||k==='forbid'
const positive=k=>['current','want','append','require','keep'].includes(k)
const clearPlay=/(?:玩法|操作|机制|动作|上一版|原版|旧版|原样|原先|原来|规则|当前|这个|上次|这套|之前|沿用|照旧)/
const askWords={
 malformed:'请分开写操作，检查引号并保持在 1200 字内。',
 prior:'原有选择或限制无法辨认，请先核对上一版。',
 unknown:'这句话对应哪一步具体操作？请明确想做或要排除的动作。',
 uncertainty:'这项是必须、想试，还是明确不做？',
 correction:'要撤回哪一步？请补上这次真正想做的事。',
 current:'要保留上一版的哪项操作？请提供当前玩法。',
 conflict:'这里同时要求保留和排除同一操作。要撤回哪一项？',
 incompatible:'这些决定不能由一个操作同时满足。要保留哪一步？',
 sequence:'这几步能否连做尚未确认。要先试哪一步？',
 subject:'这段是玩家亲手操作，还是其他人或画面里的动作？',
 mismatch:'原玩法与指定替换对象不一致，请确认要改哪一步。',
 invalid:'这句有几个可能的指向，请拆开说明。'
}
export function actionGuards(raw,previous={}){
  const rules=[],links=[],conflicts=[],questions=[]
  const asked=new Set()
  const ask=(type,ids=[])=>{
    const refs=ids.filter(Boolean)
    const key=type+' '+refs.join()
    if(asked.has(key))return
    asked.add(key)
    questions.push({type,rules:refs,question:askWords[type]})
  }
  const active=()=>rules.filter(x=>x.state==='active')
  const latest=()=>active().filter(x=>positive(x.kind)).at(-1)
  const current=()=>active().find(x=>x.kind==='current')
  const make=(kind,code,span,reason,state='active',evidence=null,options=[])=>{
    const r={id:rules.length+1,kind,code:code??null,origin:span?'utterance':'previous',state,hard:hard(kind),reason,
      start:span?.start??null,end:span?.end??null,text:span?.text??null,evidence,options}
    rules.push(r)
    return r
  }
  const link=(kind,from,to,trigger)=>links.push({kind,from:from?.id??null,to:to.id,trigger})
  const retire=(r,by,trigger,kind='replaces')=>{
    if(r?.state!=='active')return
    r.state='retired';r.retiredBy=by.id
    link(kind,r,by,trigger)
  }
  const question=(part,type,options=[])=>{
    const r=make('uncertain',null,part,type,'pending',null,options)
    ask(type,[r.id])
    return r
  }
  const result=()=>{
    const live=active(),yes=live.filter(x=>positive(x.kind)),bans=live.filter(x=>x.kind==='forbid')
    const clash=(type,list)=>{
      const ids=list.map(r=>r.id)
      conflicts.push({type,rules:ids})
      ask(type,ids)
    }
    for(const item of yes){
      const hits=bans.filter(b=>intersects(item.code,b.code))
      if(!hits.length)continue
      // A requested family may still contain an allowed branch.
      const alternatives=item.code==='@hold'?controls['@hold']:item.code.includes('.')?[item.code]:patterns.map(p=>item.code+'.'+p)
      if(alternatives.every(c=>hits.some(b=>accepts(b.code,c))))clash('conflict',[item,...hits])
    }
    for(const [i,r] of yes.entries())for(const left of yes.slice(0,i)){
      if(r.kind==='append'||left.kind==='append'||intersects(r.code,left.code))continue
      if(r.hard||left.hard||r.kind==='current'||left.kind==='current')clash('incompatible',[left,r])
      else ask('invalid',[left.id,r.id])
    }
    for(const r of live)if(r.kind==='append'){
      const prior=links.find(x=>x.kind==='after'&&x.to===r.id)
      ask('sequence',[prior?.from,r.id])
    }
    const unique=kind=>[...new Set(live.filter(r=>r.kind===kind).map(r=>r.code))]
    return {rules,links,conflicts,questions,needsAnswer:!!questions.length,
      current:current()?.code??null,required:unique('require'),kept:unique('keep'),forbidden:unique('forbid'),
      proposals:live.filter(r=>r.kind==='want'||r.kind==='append').map(x=>({rule:x.id,code:x.code,kind:x.kind}))}
  }
  if(!previous||typeof previous!=='object'||Array.isArray(previous))ask('prior')
  else{
    const c=previous.current
    const id=typeof c==='string'?c:c&&typeof c.engine==='string'&&typeof c.pattern==='string'?c.engine+'.'+c.pattern:null
    if(c!=null){
      if(usable(id)&&id.includes('.'))make('current',id,null,'上局已确认的当前操作')
      else ask('prior')
    }
    for(const [field,kind] of [['required','require'],['kept','keep'],['forbidden','forbid']]){
      if(previous[field]==null)continue
      const a=previous[field]
      if(!Array.isArray(a)||a.length>75){ask('prior');continue}
      for(const code of new Set(a)){
        if(usable(code))make(kind,code,null,'上一版已确认的约束')
        else ask('prior')
      }
    }
  }
  const parsed=typeof raw==='string'&&raw.trim()&&raw.length<=1200?prepare(raw):null
  if(!parsed){ask('malformed');return result()}
  const {s,span}=parsed
  let pending=null,mode='',before=0,listKind=null
  function part({a,b,t},inList=null){
    if(!t)return
    const at=span(a,b)
    const ref=(kind,why)=>make(kind,null,at,why,'ignored')
    const candidate=()=>active().filter(x=>x.origin==='utterance').at(-1)
    const prior=latest(),owned=/(?:牌组|新牌|旧牌|新卡|旧卡|手牌|卡组)/.test(t)
    const card=owned&&cardExchange.test(t)
    const release=/^(?:(?:请|我|想|要|先|这次|现在|直接))*(?:撤销|解除|收回|取消).{0,30}(?:禁令|禁止|限制|要求|约束|禁用|必须|保护|保留)$/.test(t)
    if(release){
      const {code}=resolve(t,true)
      const kind=/禁令|禁止|禁用/.test(t)?'forbid':/要求|必须/.test(t)?'require':/保留|保护/.test(t)?'keep':null
      const matched=active().filter(x=>x.hard&&(!kind||kind===x.kind)&&x.code===code)
      if(matched.length!==1){question(at,'mismatch');return}
      retire(matched[0],ref('retract','明确撤销指定约束'),at,'withdraws')
      return
    }
    if(mode==='reported'&&!/^(?:我|玩家|实际|现在|这次|至于|轮到|真正)/.test(t)){
      ref('other','引述他人要求');return
    }
    if(mode==='depicted'&&!/^(?:我|玩家|实际|现在|这次|至于|轮到|真正)/.test(t)){
      ref('background','引述画面中的内容');return
    }
    if((mode==='other'||mode==='background'||mode==='history')&&!self.test(t)&&!edit.test(t)&&!correction.test(t)&&!keep.test(t)){
      ref(mode,'延续上一段的角色或用途');return
    }
    mode=''
    if(/^(?:刚才|前面|之前|上句|这个|那个|这句|上面|它|那句|这段).{0,8}(?:只是|当|算|仅作|就作).{0,4}(?:背景|画面|举例|布景|参考|演示)/.test(t)){
      const r=ref('background','说明上一句只是背景')
      const prev=candidate()
      if(prev?.kind==='want'||prev?.kind==='append')retire(prev,r,at,'reframes')
      else if(prev?.hard)ask('subject',[prev.id,r.id])
      mode='background';return
    }
    if(/(?:不(?:要|许|想)|别).{0,2}(?:别人|电脑|系统|队友|朋友|对方)(?:来|帮我|替我|替)/.test(t)){
      question(at,'subject');return
    }
    if(other.test(t)||/^(?:旁边|别人|朋友|队友|主播|同事|老师|助理).{0,12}(?:在|说|建议|负责|想|来)/.test(t)){
      mode=/(?:说|建议|提议|要求|希望)$/.test(t)?'reported':'other';ref('other','由别人执行或转述');return
    }
    const onlyVisual=/(?:只|仅)(?:想|要|需要)?(?:改|换|调).{0,3}(?:画面|美术|颜色|手感|画风|背景|色调)/.test(t)
    if(decor.test(t)&&!/(?:不要|别|禁止).{0,10}当玩法/.test(t)){
      ref('background','只属于表现或示例')
      if(onlyVisual){
        if(current())make('keep',current().code,at,'只改表现，继承玩法')
        else ask('current')
      }
      mode=/[：:]/.test(s[b]||'')?'depicted':'background';return
    }
    const fix=correction.exec(t)
    if(fix){
      const mark=ref('correction','更正最近一句，不清空全部限制')
      const old=candidate()
      if(old){
        const seq=links.find(x=>x.kind==='after'&&x.to===old.id)
        retire(old,mark,span(a,a+fix[0].length),'withdraws')
        pending={mark,kind:old.kind==='append'?'append':'want',from:seq?.from}
      }else pending={mark,kind:'want'}
      if(fix[0].length<t.length)part({a:a+fix[0].length,b,t:t.slice(fix[0].length)})
      return
    }
    const refusedEdit=!card&&/(?:不要|别|不许|不能|不想)(?:再)?(?:把|将)(.+?)(?:改成|换成|换为|改为)(.+)/.exec(t)
    if(refusedEdit){
      const old=resolve(refusedEdit[1],true)
      if(!old.code){question(at,'current');return}
      const start=a+t.indexOf(refusedEdit[1])+old.start
      const keepRule=make('keep',old.code,at,'禁止这次替换，原动作保留','active',span(start,start+old.end-old.start))
      if(current()&&intersects(old.code,current().code))link('retains',current(),keepRule,at)
      return
    }
    const swap=!card&&!no.test(t)&&/^(?:我|请|先|想|要|帮我|这次)*(?:把|将)(.+?)(?:改成|换成|改为|换为|换做|改做)(.+)$/.exec(t)
    if(history.test(t)&&!keep.test(t)&&!edit.test(t)&&!swap){
      ref('history','只提及早先的做法');mode='history';return
    }
    if((denial.test(t)&&!(card&&/或者/.test(t)&&!/(?:也许|不确定|不想)/.test(t)))||/^(?:我)?想换个.{0,6}玩法$/.test(t)){
      question(at,'uncertainty');return
    }
    const change=!card&&edit.exec(t)
    const then=/^(?:再|之后再|然后|接着做|做完.{0,4}再|之后做|还要做|另外加|跟着再)/.test(t)&&!change&&!keep.test(t)
    const lock=keep.test(t)&&!/(?:别|不要|不想)换(?:牌|卡)/.test(t)
    const force=must.test(t)&&(!no.test(t)||/没有.{1,24}不行|非.{1,30}不可/.test(t))
    const kind=lock?'keep':force?'require':no.test(t)?'forbid':inList||pending?.kind||(then?'append':'want')
    const cut=swap?b-swap[2].length:change?a+change[0].length:a
    const body=s.slice(cut,b)
    let found=resolve(body,hard(kind))
    const pin=kind==='keep'&&current()&&(clearPlay.test(t)||/(?:别|不要)改成/.test(t))
    if(pin&&(!found.code||/(?:别|不要)改成/.test(t)))found={code:current().code}
    if(!found.code&&kind==='keep'&&clearPlay.test(t)){question(at,'current');return}
    if(!found.code&&kind==='keep'&&/(?:别|不要)改成/.test(t)){question(at,'current');return}
    if(!found.code){
      if(hard(kind)||change||swap||then||pending||found.suggestions?.length>1||/◇/.test(t))question(at,'unknown',found.suggestions)
      else ref('unresolved','没有足够的操作线索')
      return
    }
    const code=found.code
    const source=found.start==null?null:span(cut+found.start,cut+found.end)
    const note=({keep:'保持不变',forbid:'明确拒绝',require:'必须具备',append:'请求先后执行',want:'仅供确认的操作'})[kind]
    const rule=make(kind,code,at,found.indirect?'正向动词推测，须作者确认':note,'active',source)
    if(kind==='keep'&&current()&&intersects(current().code,code))link('retains',current(),rule,at)
    if(kind==='append')link('after',pending?.from?rules[pending.from-1]:prior,rule,at)
    const priorFix=pending
    if(pending){link('corrects',pending.mark,rule,at);pending=null}
    if((swap||change)&&(!priorFix||!links.some(x=>x.to===priorFix.mark.id&&x.kind==='withdraws'))){
      const from=swap?resolve(swap[1],true).code:prior?.code
      const old=active().filter(x=>x!==rule&&positive(x.kind)&&from&&intersects(x.code,from))
      if(swap&&(!from||(!old.length&&prior)))ask('mismatch',[rule.id])
      else if(swap&&from&&!old.length){
        const start=a+t.indexOf(swap[1])
        const mentioned=make('want',from,span(start,start+swap[1].length),'明确指定的替换对象')
        retire(mentioned,rule,at)
      }
      for(const r of old){
        if(r.hard){link('protected',r,rule,at);continue}
        if(!old.some(v=>v.hard)){retire(r,rule,at)}
      }
    }
    listKind=kind
  }
  const units=clauses(s)
  if(units.length>32||units.some(p=>p.t.length>180)){
    question(span(0,s.length),'invalid')
    return result()
  }
  for(const p of units){
    const sep=s.slice(before,p.a)
    if(/[。！？!?；;\r\n]|但是|而是|不过|但/.test(sep))mode=''
    const inList=/、/.test(sep)?listKind:null
    if(!inList)listKind=null
    const join=/(?:以及|还有|和|跟|与)/.exec(p.t)
    if(join&&!/或者|要么|是否|二选一/.test(p.t)&&resolve(p.t.slice(0,join.index),true).code&&resolve(p.t.slice(join.index+join[0].length),true).code){
      const m=p.a+join.index,z=m+join[0].length
      part({a:p.a,b:m,t:s.slice(p.a,m)},inList)
      part({a:z,b:p.b,t:s.slice(z,p.b)},listKind)
    }else part(p,inList)
    before=p.b
  }
  if(pending)ask('correction',[pending.mark.id])
  if(!active().length&&!questions.length&&rules.some(r=>r.kind==='unresolved'))ask('unknown')
  return result()
}

// Hard gates are evaluated before considering suggestions. This function never
// accepts a score or returns a selected operation.
export function checkAction(report,candidate){
  const code=typeof candidate==='string'?candidate:candidate?.engine+'.'+candidate?.pattern
  if(!usable(code)||!code.includes('.')||!Array.isArray(report?.rules))
    return {decision:'ask',blockers:[],reason:'需要完整操作代码和约束记录'}
  const blockers=report.rules.filter(r=>r.state==='active'&&r.hard&&
     (r.kind==='forbid'?accepts(r.code,code):!accepts(r.code,code))).map(r=>r.id)
  if(blockers.length)return {decision:'block',blockers,reason:'与明确要求冲突，分数不能覆盖硬限制'}
  if(report.needsAnswer)return {decision:'ask',blockers,reason:'先确认未解决的约束'}
  // Other variants can expose the same optional command. Never infer the
  // absence of that operation merely from a different branch name.
  const overlap=report.rules.filter(r=>r.state==='active'&&r.kind==='forbid'&&(
    (code.startsWith('deck.')&&['deck.switch','deck.sweep'].includes(r.code))||
    (code.startsWith('drive.')&&r.code==='drive.sweep')||
    (code.startsWith('expedition.')&&r.code==='expedition.sweep')||
    (code.startsWith('fly.')&&r.code==='fly.sweep')||
    (code.startsWith('jump.')&&r.code==='jump.sweep')))
  if(overlap.length)return {decision:'ask',blockers,related:overlap.map(r=>r.id),reason:'其它分支仍可能包含被排除的操作，不能直接替代'}
  return {decision:'review',blockers,reason:'仍需作者确认，不自动选择'}
}
