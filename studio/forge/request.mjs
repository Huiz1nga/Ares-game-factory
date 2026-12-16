// The author's text and all its exclusions live only in the current dialog.
// Parsing proposes roles. Only an explicit click can set a new rule or replace a draft.
import {profiles,parseIdea,byId,offer,plan,roles} from './all.mjs'
import {invitations} from './decision-lab/routes.mjs'
import {playerChoice,teamMove} from './decision-lab/player-choice.mjs'
import {identify,preflightTitles} from './language.mjs'
import {handwork,handworkLimits} from './handwork/index.mjs'
import {correctionText,clarifyingQuestion,playableDecision} from './clarification.mjs'
import {checkAdvice} from './advice-check.mjs'
import {manualDirectory} from './move-shelf.mjs'
import {reviseIntent} from '../../library/intent-revision/index.mjs'
import {excludedMoves,blocksRule,refusesSolo,estimateRole,automaticMovement} from './boundaries.mjs'
import {parseActions,proposedSteps,oneLoop} from './wish-steps.mjs'
import {scopeIntent} from '../../library/intent-scope/index.mjs'
import {offersFor,scopedLimits,askBeforeChoosing} from './tradeoffs.mjs'
import {requestLimits} from '../../library/request-limits/index.mjs'
import {operationSuggestions} from '../../library/verb-index/index.mjs'
import {describeMechanism} from '../../library/decision-contracts/index.mjs'

const titles=/[《「【][^《》「」【】\n]{1,96}[》」】]/gu
const bare=s=>s.replace(titles,' ').replace(/(玩法|画面|画风|手感)?(参考|模仿|借鉴|像|照着)\s*(?=，|,|。|$)/gu,'')
const orient=part=>part.role==='feel'||part.role==='art'||
  /^(?:希望|需要|要|操作|手感|按键)?(?:一?[按点](?:下|了)?就(?:有反应|响应|生效)|松手(?:要|能)?(?:立刻|立马|马上)?(?:收住|停下)|跟手)(?:些|点|一点|就好)?$/.test(part.text)||
  /^(?:(?:最后|就)?(?:只动|只改|改成|要用|要|换成))(?:背景|墨色山水|水墨山水)(?:吧|就好)?$/.test(part.text)||
  /^(?:画风|画面|风格|场景|美术|色调|手感|响应|操控|操作感|难度|节奏|光影|颜色|难点)/.test(part.text)||
  /^(?:最好是?|偏好|喜欢|希望是?|想要|更|有点|要|要有|要偏|操作|画面要|偏|带|用)?(?:霓虹|水墨|雪山|赛博朋克|沙海|晚霞|夕阳|落日|黄昏|夜景|复古|黑白|丝滑|灵敏|轻快|惯性|顺滑|轻松|难|简单|困难|慢|快|滑)(?:些|点|一些|一点|风|就好|一点儿)?$/.test(part.text)
function checksFor(avoid,revision,positive=''){
  const byRole=[new Set(),new Set(),new Set()],tests=[[],[],[]],themes=[]
  const exclusions=avoid.map(text=>({text,slot:null}))
  const explicit=revision.roles.filter(x=>x.kind==='avoid'||x.kind==='refuse')
  const currentCodes=new Set(operationSuggestions(bare(positive)).map(o=>o.code))
  const currentValues=parseIdea(positive).spec??{}
  const currentNames=new Set(identify(positive).mentions.map(m=>m.id))
  for(const change of revision.roles){
    if(change.kind==='discard')exclusions.push(change)
    if(change.kind==='only'&&change.slot!=null){
      for(const {id} of identify(change.text).mentions)
        for(let i=0;i<3;i++)if(i!==change.slot)byRole[i].add(id)
    }
  }
  exclusions.push(...explicit.filter(x=>x.slot!=null||!avoid.includes(x.text)))
  for(const x of exclusions){
    const {text:raw,slot}=x
    const discarded=x.kind==='discard'
    const tokens=identify(raw)
    for(const id of [...tokens.mentions.map(m=>m.id),...tokens.omitted]){
      if(discarded&&currentNames.has(id))continue
      if(slot!=null)byRole[slot].add(id)
      else if(!discarded||!currentNames.has(id))for(const set of byRole)set.add(id)
    }
    const s=bare(raw).trim()
    if(!s)continue
    if(slot===null||slot===0){
      const moves=excludedMoves(s,tokens.mentions.length?null:operationSuggestions)
      // The author can distinguish choosing where to drop a pair from matching three.
      if(/^(?:玩|做)?三消(?:游戏|玩法)?$/.test(s)&&currentCodes.has('merge.switch')&&/挑落点|选落点|选择落点|控制落点/.test(positive)){
        moves.delete('merge');moves.add('merge.sweep');moves.add('merge.pulse')
      }
      if(discarded){
        for(const code of currentCodes){moves.delete(code);moves.delete(code.split('.')[0])}
        if(currentValues.engine)moves.delete(currentValues.engine)
      }
      if(moves.size){
        tests[0].push(v=>blocksRule(moves,v))
        // A refusal of automatic motion is a control constraint, not a ban on the artwork of a racing game.
        if(slot===null&&!automaticMovement.test(s))themes.push(v=>moves.has(v?.engine))
      }
    }
    const exact=[
      ['world',/霓虹|夜城|赛博朋克|赛博风/,'neon'],['world',/水墨|国风山水/,'ink'],
      ['world',/雪山|冰雪|雪地/,'alpine'],['world',/沙海|沙漠|沙丘|大漠|夕阳|落日|日落|黄昏|晚霞|傍晚|日暮|暮色|夕照|霞光/,'dusk'],
      ['look',/黑白|单色/,'mono'],['feel',/惯性|笨重|厚重|拖沓/,'weight'],
      ['feel',/灵敏|急停|轻快/,'snap'],['feel',/平顺|顺滑/,'flow']
    ]
    for(const [field,pattern,value] of exact)if(pattern.test(s)){
      const i=field==='feel'?2:1
      if(slot!=null&&slot!==i||discarded&&currentValues[field]===value)continue
      tests[i].push(v=>v?.[field]===value)
    }
  }
  const blocked=(id,i)=>byRole[i].has(id)
  const forbids=(v,i)=>tests[i].some(f=>f(v))
  return {blocked,forbids,offTheme:r=>themes.some(f=>f(r))}
}
function preservePlan(revision,base,match,named,changesAction,editing=false){
  const rules=revision.roles.filter(x=>x.kind==='preserve')
  const prior=editing||rules.some(x=>x.slot!=null||/其他|其余|原样|别的/.test(x.source))
  const requested=rules.some(x=>x.slot!=null)||prior
  if(!requested)return {indices:[]}
  if(!base?.ids||base.ids.length!==3||!base?.selections)return {problem:'请先打开想修改的原版，保留项要从那个版本读取。'}
  const indices=new Set(rules.map(x=>x.slot).filter(k=>k!=null))
  const next=new Set(revision.roles.filter(x=>x.kind==='only'||x.kind==='keep'&&!/(?:留着|照旧|不变|原样)$/.test(x.source)).map(x=>x.slot))
  if(changesAction||match.spec?.engine)next.add(0)
  if(match.spec?.world||match.spec?.look)next.add(1)
  if(match.spec?.feel)next.add(2)
  for(const m of named.mentions)if(m.slot>=0)next.add(m.slot)
  for(const k of [0,1,2])if(match.picks?.[k])next.add(k)
  if(prior){
    if(![0,1,2].some(k=>next.has(k))&&!/简单|难度|轻松|困难|容易|挑战|地狱/.test(revision.text))return {problem:'想在当前版本上改哪一项？可以指定玩法、画面或手感。',manual:true}
    for(const i of [0,1,2])if(!next.has(i))indices.add(i)
  }
  for(const i of indices){
    if(next.has(i))return {problem:roles[i]+'同时要求保留和替换。请先确定要不要改。'}
    if(!base.selections[i])return {problem:'原版还缺'+roles[i]+'，请先补选。'}
  }
  return {indices:[...indices],editing:true}
}
const stepInfo=(c,idx)=>({code:c.code,reason:c.reason,index:idx,...(c.evidence?{evidence:c.evidence}:{})})
export function readWish(raw,answers={},base=null,advice=null){
  raw=typeof raw==='string'?raw:''
  const speech=parseActions(raw.slice(0,1200))
  const corrected=correctionText(speech)
  const revision=reviseIntent(corrected)
  const currentContext=corrected===speech.current?speech.context:parseActions(corrected).context
  // A condition about a future session is not a playable action. Extract it
  // before the sequence parser reads “接着” as a second verb.
  const scheduleText=revision.text.split('，').filter(s=>!/(?:不要|不需要|无需|不必|不用|不要求|不想|不支持|不打算|不希望|别|放弃).{0,18}(?:续玩|接着|进度|续上|保存|存档|恢复|继续|保留)/.test(s)).join('，')
  const resume=requestLimits(scheduleText).some(v=>v.id==='resume')
  const withoutSchedule=resume?revision.text.split('，').filter(s=>
    !/^(?:我还想|而且|还要|还得|希望|最好是?|能否|要求|支持|可以|必须|想要)?(?:退出|关掉|关机|关了|关闭|第二天|明天|下次|隔天|重新打开|跨天|跨日|重开)/.test(s)||
    !requestLimits(s).some(v=>v.id==='resume')).join('，'):revision.text
  const revised=scopeIntent(withoutSchedule||revision.text)
  function unmet(value,c){
    const marked=resume?requestLimits(scheduleText,c).filter(v=>v.id==='resume'):[]
    const current=requestLimits(value,c)
    return current.concat(marked.filter(v=>!current.some(k=>k.id===v.id)))
  }
  const scope={...revised,raw}
  const avoid=[...new Set([...scope.avoid,...revision.avoid])]
  const {keep,parts}=scope
  const limits=revision.roles.filter(x=>x.slot!=null&&['avoid','only','preserve'].includes(x.kind))
    .map(x=>({label:x.kind==='only'?'只借':x.kind==='preserve'?'沿用':'排除',detail:estimateRole(x)}))
  const out={scope,revision,avoid,keep,bounds:limits,options:[],parked:[],limits:resume?unmet(''):[],question:'',problem:'',match:null,explicit:false}
  const fail=s=>({...out,problem:s})
  if(speech.context.ignored.some(x=>['observer','history'].includes(x.kind)))out.contextNote='旁人的动作和旧版描述不直接用作这局的玩法。'
  if(!raw.trim())return fail('请先写一句想法。')
  if(raw.length>1200)return fail('原话超过 1200 字，请分开说，保留最想做的动作和限制。')
  if(!answers.withoutNames){
    const titleIssue=preflightTitles(speech.current)
    if(titleIssue)return fail(titleIssue)
  }
  const delegated=playerChoice(revision.text)
  const fork=delegated&&delegated.code===playerChoice(speech.current)?.code&&delegated.code===playerChoice(raw)?.code?delegated:null
  const inGameChoice=fork||playableDecision(revision.text)
  // A yes/no question by the author stays unresolved. A clearly delegated
  // choice can be offered only when both actions belong to the same rule.
  const onlyDecision=inGameChoice&&revision.unresolved.length===1&&
    ((fork&&/(?:还是|或者|要么)/.test(revision.unresolved[0]))||/(?:卖|出售).{0,12}(?:还是|或者).{0,10}(?:建楼|扩建|建设|升级)/.test(revision.unresolved[0]))&&
    !/别|不要|不愿|不能|不许|不想|排除|[?？]/.test(speech.current)
  if(revision.unresolved.length&&!onlyDecision)return fail(clarifyingQuestion(speech.current)||'「'+revision.unresolved[0]+'」要保留、排除，还是只借其中一部分？请先说清楚这句。')
  if(revision.roles.some(x=>x.kind==='refuse'&&refusesSolo(x.text))||avoid.some(refusesSolo)){
    out.limits=requestLimits(revision.text)
    return fail('目前提供单人玩法。你不接受单人版本，这次保留原话和原作品。')
  }
  if(!revision.text.trim())return fail('还缺你想做的事。写一个动作，或自己挑三款。')
  const {blocked,forbids:reject,offTheme}=checksFor(avoid,revision,revision.text)
  const forbids=(value,slot)=>reject(value,slot)||(slot===0&&speech.blocked(value))
  let positive=parts.filter(p=>p.stance==='keep')
  const mixed=['alternative','sequence','priority','multi','compound','conditional']
  const pending=scope.questions.find(q=>!mixed.includes(q.kind))
  if(pending||scope.uncertain.length){
    const message=pending?.question||scope.question||'这部分意思还不明确。'
    return fail(message+' '+(!positive.length?'补一个你想做的动作，或直接挑三款。':'请改写有歧义的部分，保留你想做的事。'))
  }
  if(!positive.length)return fail('这局最想亲手做什么？写一个动作，或自己挑三款。')
  // Check the whole request before splitting the work: a sharing preference
  // is not a move, and a quote or a storefront is not a manual operation.
  const intent=positive.map(p=>p.text).join('，')
  const namedIntent=identify(intent)
  const maker=handwork(intent,namedIntent.mentions.length>0)
  const lacksStep=maker?.activity==='unclear'&&!operationSuggestions(bare(intent)).length&&
    !/(?:跑酷|跳跃|过弯|踢球|赛车|开车|下棋|榨汁|组牌|推箱|换牌|经营|进货|开(?:一家|间|个)?(?:烘焙|面包|蛋糕|饼干)(?:店|铺|坊|房))/.test(intent)
  const jointShop=maker?.activity==='shop'&&['online','simultaneous','unknown','local'].includes(maker.play)
  if(maker&&!namedIntent.unknown.length&&(maker.activity==='manual'||lacksStep||jointShop)&&['ask','hold'].includes(maker.mode)){
    out.question=maker.question
    out.explanation=maker.reason
    out.limits=handworkLimits(maker,unmet(intent))
    return out
  }
  const combined=/(?:同一关|同一局|同时完成|同一场)/.test(intent)
  const constraints=(value,c)=>{
    const rows=maker?.play==='file'?handworkLimits(maker,unmet(value,c)):unmet(value,c)
    if(c?.engine==='merge'&&c.pattern==='sweep'&&/音符|符号|宝石|糖果/.test(value))
      rows.push({id:'tile-look',label:'图块外观',detail:'保留了交换消除的规则，图案仍为水果。'})
    if(combined&&out.parked.length)rows.push({id:'combined',label:'同关玩法',detail:'所选步骤和暂存步骤不能同时出现在这一关。'})
    return rows
  }
  if(avoid.some(v=>/(?:按住|长按).{0,6}(?:跳|高度)|跳得高/.test(v))&&/(?:跳上|起跳|跑跳|跳到|跳跃|跑酷|跳平台)/.test(bare(intent))){
    out.question='这局需要跳跃高度固定吗？'
    out.explanation='目前平台跳跃按得越久，跳得越高。暂时不能单独关闭这项操作。可以保留原话，或换一种动作。'
    out.limits=[...constraints(intent),{id:'variable-height',label:'固定跳高',detail:'当前跳高会随按住时长变化。'}]
    return out
  }
  const safeNames=!namedIntent.unknown.length&&(!namedIntent.mentions.length||fork&&namedIntent.mentions.every(m=>m.slot===1||m.slot===2))
  const choice=(['alternative','none'].includes(scope.kind)||fork&&scope.kind==='compound')&&safeNames?inGameChoice:null
  let together=choice?.code||null
  if(scope.question){
    if(!mixed.includes(scope.kind))return fail(scope.question+' 请先说明你的选择。')
    const active=positive.filter(p=>!orient(p)&&p.text.replace(/^(?:先|再|建|在|和|我|还要|要|想)$/u,'').length>1)
    if(!together&&active.length>1&&['sequence','compound','multi'].includes(scope.kind))together=oneLoop(active,speech.context)
    if(active.length>1&&!together){
      const chosen=active.find(p=>p.id===answers.focus)
      if(!chosen){
        out.question=scope.kind==='sequence'?'先把哪一步做成一局？':scope.kind==='conditional'?'如果先做一个动作，想试哪一步？':'想先试哪一个？'
        out.limits=constraints(intent)
        out.explanation=combined?'这些步骤目前不能同时放进一关。可以只选一项试玩，其他要求仍留在原话里。':scope.kind==='conditional'?'目前不能保证一个动作一定会触发下一步。保留原来的要求，或者先试其中一项。':scope.kind==='sequence'?'这些步骤不能保证在同一局里依次发生。其余步骤留在原话里。':'其余想法保留在原话里，选中后仍能换。'
        out.focus=active.map(p=>({key:p.id,text:p.text}))
        return out
      }
      positive=positive.filter(p=>p===chosen||orient(p)||identify(p.text).mentions.some(m=>m.slot>0))
      out.parked=active.filter(p=>!positive.includes(p)).map(p=>p.text)
    }
  }
  const complete=positive.map(p=>p.text).join('，')
  const allNamed=identify(complete)
  if(allNamed.mentions.some(m=>m.slot>=0?blocked(m.id,m.slot):[0,1,2].every(i=>blocked(m.id,i))))return fail('同一款作品既被点名，又被排除。请说明要保留哪一个方向。')
  if(allNamed.unknown.length&&!answers.withoutNames){
    out.skipUnknown=!!bare(complete).replace(/\s|，|参考|玩法|想做|做个|风格|画面|手感|像|一样|那样|的/g,'')
    return fail('「'+allNamed.unknown[0]+'」未能唯一定位，请补全作品名或具体版本。')
  }
  const text=out.text=answers.withoutNames?complete.replace(titles,m=>identify(m).unknown.length?'':m):complete
  const named=identify(text)
  if(named.omitted.size)return fail('这句话里还包含排除条件。请把想做和不想做的事分开写。')
  const result=parseIdea(text)
  const mono=/(?:黑白(?!棋|格|两队|两方|配对|双方|键|猫|熊猫)|单色(?:画面|调|风|剪影|效果)|去掉颜色|去色)/.test(bare(text))&&
    !/(?:棋子|围棋|黑白棋|黑白两方|黑白阵营|黑白两种棋)/.test(bare(text))
  if(mono)result.spec={...result.spec,look:'mono'}
  const allLimits=positive.map(p=>p.text).concat(out.parked).join('，')
  out.limits=constraints(allLimits)
  const asksFirst=askBeforeChoosing(text)
  const team=!choice&&!named.mentions.length&&!avoid.length&&teamMove(bare(text))
  const focused=!asksFirst&&(choice?.playerChoice?choice:team)
  const trade=(!focused&&!asksFirst&&!named.mentions.some(m=>m.slot===0))?offersFor(text):null
  const specs=trade?trade.choices.filter(o=>{
    const [engine,pattern]=o.code.split('.')
    return !forbids({engine,pattern},0)
  }):asksFirst?[]:proposedSteps(currentContext,text,answers.focus!==undefined,forbids)
  if(focused){
    const [engine,pattern]=focused.code.split('.')
    if(!forbids({engine,pattern},0)){
      specs.splice(0,specs.length,focused)
      if(focused.playerChoice)out.playerChoice=focused
    }
  }
  if(choice&&!trade&&!asksFirst&&!named.mentions.length){
    const [engine,pattern]=choice.code.split('.')
    if(!forbids({engine,pattern},0)&&!specs.some(v=>v.code===choice.code))specs.unshift(choice)
  }
  if(!trade&&!asksFirst&&!named.mentions.length&&/相邻.{0,9}(?:换位|交换|对调).{0,9}(?:凑|消)/.test(text)&&
     /(?:图标|图案|音符|符号|宝石|糖果)/.test(text)&&!forbids({engine:'merge',pattern:'sweep'},0)){
    // The shape on a tile does not change a swapping puzzle into a rhythm game.
    specs.splice(0,specs.length,{code:'merge.sweep',reason:'交换相邻图块，凑三枚消除。当前图块用水果表示',specific:true})
  }
  out.options=specs.map(stepInfo)
  if(result.problem&&!/还缺/.test(result.problem))return fail(result.problem)
  out.shelf=manualDirectory(forbids)
  const defaultRow=byId.get(result.ids?.[0])
  const first=defaultRow?offer(defaultRow,0,result.picks?.[0]):null
  if(!trade&&!asksFirst&&first&&forbids(first,0)&&!specs.length){
    for(const c of out.shelf.filter(o=>o.engine===first.engine).slice(0,3))
      specs.push({code:c.code,reason:c.verb})
    out.options=specs.map(stepInfo)
  }
  const qualified=revision.roles.filter(x=>x.kind==='only'&&x.slot!=null)
  const missingIntent=qualified.length&&qualified.every(x=>x.slot!==0)&&
    !named.mentions.some(x=>x.slot===0)&&!specs.length&&!result.spec?.engine
  const custom=answers.design?out.shelf.find(c=>c.code===answers.design):specs.find(c=>c.code===answers.code)
  if(answers.design&&!custom)return fail('这一步不在可选目录中。请检查排除项。')
  if(answers.code&&!custom)return fail('这一步不在当前建议中。请重新选择。')
  // Matching a visual word alone must not turn an unrecognized action into
  // the starter game's default verb. Let the author choose a concrete step.
  const actionMissing=!named.mentions.some(x=>x.slot===0||x.id===result.ids?.[0])&&
    !result.spec?.engine&&!result.picks?.[0]&&result.gaps?.some(g=>g.startsWith('玩法用建议值'))
  const hold=preservePlan(revision,base,result,named,custom||specs.length>0,answers.edit===true)
  if(hold.problem){if(!hold.manual){out.options=[];out.shelf=[]}return fail(hold.problem)}
  out.editing=!!hold.editing
  const pinned=k=>hold.indices.includes(k)
  if(pinned(0)){
    out.options=[];out.shelf=[]
    if(custom)return fail('已要求保留玩法。若要换动作，请先修改原话。')
  }
  if(!custom&&(!answers.withoutNames&&revision.roles.some(x=>x.kind==='preserve'&&/帮我|推荐|我自[己选]/.test(x.source))||avoid.some(x=>/帮我选|你选|推荐/.test(x)))){
    out.options=[]
    out.question='由你来选。这次不会直接应用任何建议。'
    return out
  }
  if(!custom&&!pinned(0)&&(trade||asksFirst)){
    out.question=asksFirst?'这里最想亲手做什么？可以告诉我一个动作，也可以自己挑。':
      out.options.length?trade.question:'可选动作都与排除项冲突。想换个动作，还是保留原话？'
    if(trade){
      out.explanation=trade.explanation
      if(trade.localChoice)out.limits=out.limits.filter(x=>!['local','together'].includes(x.id))
    }
    return out
  }
  if(!custom&&!pinned(0)&&currentContext.ambiguous&&!choice&&answers.focus===undefined&&!named.mentions.some(m=>m.slot===0)){
    out.question='想先试哪一步？请说清楚要保留的操作，或从可玩动作里挑一个。'
    out.options=[]
    return out
  }
  if(!custom&&!pinned(0)&&together&&specs.some(x=>x.code===together)){
    out.question=choice?'这是一局里由玩家做的选择。要试试吗？':'这些步骤可以在同一局里试。要这样做吗？'
    if(choice?.playerChoice)out.question=choice.question
    out.explanation=choice?.explanation||'先看看动作是否合适。确认后只使用下方写明的规则。'
    return out
  }
  if(missingIntent&&!custom&&!pinned(0)){
    out.question='这几项只作画面或手感参考。你想亲手做哪一步？'
    return out
  }
  if(!custom&&hold.editing&&!pinned(0)&&!result.spec?.engine&&!named.mentions.some(m=>m.slot===0)&&specs.length){
    out.question='保留其他设置，玩法要换成下面哪一步？'
    return out
  }
  if(!custom&&!pinned(0)&&(!result.matched||actionMissing)){
    if(specs.length)out.question='你想保留哪一步？'
    else return fail('暂时没找到能直接试玩的动作。可以改写原话，或从下面的动作里挑一个。')
    return out
  }
  if(!result.ids||result.ids.length!==3)return fail(result.problem||'还需要你指定参考。')
  const ids=result.ids.slice(),picks=(result.picks||[null,null,null]).slice()
  const explicit=new Set(named.mentions.map(m=>m.id))
  if(hold.indices.length){
    out.preserved=hold.indices
    for(const i of hold.indices){
      ids[i]=base.ids[i];picks[i]=base.options.picks?.[i]??null
      explicit.add(ids[i])
    }
  }
  if(!custom&&!pinned(0)){
    const code=first?.engine+'.'+first?.pattern
    const specific=specs.length&&result.spec?.engine&&specs.some(x=>x.code.split('.')[0]===result.spec.engine)
    const requested=specs.some(o=>o.evidence)&&!named.mentions.some(m=>m.slot===0)
    const choice=specs.some(x=>x.specific)&&!named.mentions.some(m=>m.slot===0)
    if(choice||first&&forbids(first,0)||(specific||requested)&&specs.every(o=>o.code!==code)){
      if(!out.options.length)return fail('这个默认动作碰到了排除条件。选一个你接受的动作再继续。')
      out.question=out.options.length===1?'要把这一步做成一局吗？':'你说的更接近哪一步？'
      return out
    }
  }
  if(custom){
    const [engine,pattern]=custom.code.split('.')
    if(!explicit.has(ids[0])&&!hold.editing){
      // Pick an actual neighbor, never a popularity fallback. Even if a
      // neighboring work has this same rule, the explicit edit stays custom.
      let nearby=null,rank=-1
      const undersea=engine==='expedition'&&/海底|采珠|潜水|下潜|珍珠|海贝|回船/.test(text)
      for(const row of profiles){
        if(offTheme(row)||blocked(row.id,0)||row.id===ids[1]||row.id===ids[2])continue
        for(const m of row.available[0]){
          if(m.engine!==engine||forbids(m,0))continue
          const specific=undersea&&row.tags.some(x=>/水底|海洋|水下|潜游|潜水|海底|深海/.test(x))
          const score=8*Number(specific)+4*Number(m.pattern===pattern)+2*Number(m.proof?.decision==='pass')+Number(m===row.available[0][0])
          if(score>rank){nearby=row;rank=score}
        }
        if(rank===(undersea?15:7))break
      }
      // A nearby topic can orient a user-directed prototype, but a tag
      // is not evidence for its controls, constraints or timing.
      if(!nearby&&!forbids({engine,pattern},0)){
        const related=profiles.find(r=>r.id!==ids[1]&&r.id!==ids[2]&&invitations(r).some(x=>x.code===custom.code)&&!offTheme(r)&&!blocked(r.id,0))
        if(related){nearby=related;out.suggestedTheme=true}
      }
      if(nearby)ids[0]=nearby.id
      else if(!forbids({engine,pattern},0))out.unrelated=true
    }
    picks[0]='~'+custom.code
    out.explicit=true
    if(answers.design)out.chosen=custom.verb
  }
  if(hold.editing){
    for(const [i,field] of ['engine','world','feel'].entries()){
      if(pinned(i)||named.mentions.some(m=>m.slot===i||m.slot<0&&ids[i]===m.id))continue
      // A verbal edit can change an action, world or response without
      // silently replacing the author's reference by our preset title.
      const row=base.rows[i],old=base.selections[i],desired=result.spec?.[field]
      let key
      if(i===0){
        const effect=custom?.code||first&&first.engine===desired&&first.engine+'.'+first.pattern
        if(!effect)return fail('请在动作目录中选出要换的玩法。')
        key='~'+effect
      }else if(i===1&&result.spec?.look)key='~'+(desired||old.world)+'.'+result.spec.look
      else if(i===1&&desired)key='~'+desired+'.base'
      else if(i===2&&desired)key='~'+desired+'.'+(base.selections[2]?.tempo||'standard')
      else return fail('想怎么改'+roles[i]+'？请写具体特征或点名一款参考。')
      if(!offer(row,i,key))return fail('这一项还不能在原版上使用。')
      const same=i===0?old&&key==='~'+old.engine+'.'+old.pattern:
        i===1&&result.spec?.look?old?.world===(desired||old.world)&&old?.look===result.spec.look:old?.[field]===desired
      ids[i]=row.id
      explicit.add(row.id)
      picks[i]=same?base.options.picks?.[i]??null:key
    }
  }
  if(mono&&!pinned(1)){
    const original=offer(byId.get(ids[1]),1,picks[1])
    const world=result.spec?.world||original?.world
    if(!world)return fail('想把哪个场景做成黑白？先选一个场景。')
    if(original?.look!=='mono'||original?.world!==world)picks[1]='~'+world+'.mono'
  }
  if(new Set(ids).size!==3)return fail('这次改动会重复使用一款参考，请指定不同的作品。')
  const changes=[]
  for(let i=0;i<3;i++){
    const title=byId.get(ids[i]),v=offer(title,i,picks[i])
    if(blocked(ids[i],i)||forbids(v,i)||(!explicit.has(ids[i])&&offTheme(title))){
      const field=['engine','world','feel'][i]
      if(explicit.has(ids[i])||forbids(v,i)&&(picks[i]||result.spec?.[field])){
        return fail('你想借的'+roles[i]+'与排除项冲突。请换个动作或参考。')
      }
      const candidates=profiles.filter(r=>!ids.includes(r.id)&&!blocked(r.id,i)&&!offTheme(r)&&r.available[i][0]&&!forbids(r.available[i][0],i))
      const best=candidates.find(r=>r[field]===v?.[field]&&r.available[i][0].proof?.decision==='pass')||
        candidates.find(r=>r[field]===v?.[field])||(!result.spec?.[field]&&candidates.find(r=>r.available[i][0].proof?.decision==='pass'))
      if(!best)return fail('排除这些内容后，还需要你指定'+roles[i]+'参考。')
      ids[i]=best.id
      if(!(i===0&&custom))picks[i]=null
      changes.push(roles[i])
    }
  }
  const difficulty=hold.editing&&!/简单|难度|轻松|困难|容易|挑战|地狱/.test(text)?
    base.options.difficulty:result.difficulty||'normal'
  const challenge=hold.editing&&ids[0]===base.ids[0]&&(picks[0]??null)===(base.options.picks?.[0]??null)?base.options.challenge:undefined
  let trial=plan(ids,{...(picks.some(Boolean)?{picks}:{}),difficulty,...(challenge?{challenge}:{})})
  if(trial.selections.some(forbids)||ids.some(blocked))return fail('有一项与排除条件重合，请再确认。')
  if(advice!=null){
    const checked=checkAdvice(trial,advice,{explicit,editing:hold.editing,blocked,forbids,offTheme,spec:result.spec})
    trial=checked.draft
    out.advisor=checked.notice
  }
  if(trial.selections.some(forbids)||trial.ids.some(blocked))return fail('请调整与排除项冲突的选择。')
  if(mono&&trial.config?.look!=='mono')return fail('这次没能保留黑白画面。可以换一个场景再试。')
  if(!answers.withoutNames){
    const titleIssue=preflightTitles(speech.current,trial.ids)
    if(titleIssue)return fail(titleIssue)
  }
  const v=trial.selections[0]
  out.options=out.options.filter(c=>c.code!==v?.engine+'.'+v?.pattern)
  out.match={...result,matched:true,ids:trial.ids,difficulty,...(challenge?{challenge}:{}),picks:picks.some(Boolean)?picks:undefined,
    reason:hold.editing?'在当前版本上修改，没提到的设置继续沿用。':custom?out.unrelated?'玩法由你指定，与第一款参考的动作无关。':'按你指定的动作改编，第一款只作灵感。':result.reason,
    gaps:(result.gaps||[]).filter(g=>(!custom||!g.startsWith('玩法'))&&!hold.indices.some(i=>g.startsWith(roles[i]))).concat(changes.length?['已避开排除项，改用其他'+changes.join('、')+'建议。']:[])}
  if(hold.editing&&base.options.challenge&&!challenge)out.match.gaps.push('改玩法后，本次会恢复普通目标。')
  out.mechanism=describeMechanism(v)
  out.limits=scopedLimits(allLimits,trial.config||v,trade,constraints(allLimits,trial.config||v))
  if(trial.config?.look==='mono')out.match.gaps.push('场景采用黑白剪影，关键按键、目标和反馈保留提示色。')
  out.phase=trial.status
  return out
}
