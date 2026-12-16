import {isDeepStrictEqual as same} from 'node:util'
import {Worker} from 'node:worker_threads'
import {chooseGame} from '../choice.mjs'
import {verifyVersion,exportStandalone} from '../deck/delivery.mjs'
import {controls,limits,restore,makePlan} from '../../studio/model.mjs'
import {requestFromBrief} from './brief.mjs'
import {atlasId} from './atlas.mjs'
import {decide,checkRuntime} from './decision.mjs'
import {prove,replay} from './proof.mjs'
import {demand,digest,objectKeys,validate,sha} from './input.mjs'

const reference='zaochang/reference-brief/1'
const deck='zaochang/deck-brief/1'
// 原话由严格编译器核验。这里只补查设计标签中的多人要求，不能当作可省略的普通偏好。
const multiplayer=/联机|联网|多人|双人|两人一起玩|在线|组队|同屏|协作|合作|实时同步|匹配对手|好友(?:对战|对局|竞速)|跨平台对战|天梯匹配|排位赛|联赛|排行榜|pvp|multiplayer|co-op/i

function select(original,choice,kind) {
  objectKeys(original,['text','picks'],'原稿')
  demand(typeof original.text==='string' && Array.isArray(original.picks),'请提供完整的原稿和参考')
  validate(original)
  const selected=chooseGame(original,choice)
  demand(selected.kind!=='choice','请先在创作室明确选择可用玩法，尚未确认或存在未支持的要求')
  demand(selected.kind===kind && selected.choice===choice && same(selected.original,original),
    '玩法或选择与原稿重算结果不一致')
  validate(selected.input)
  return selected
}

// 先从已经逐项核过目录的参考重建省略清单。不能按设计单提供的编号直接删除选择。
function partialRequest(doc,chosen,adapter,full) {
  objectKeys(doc.partial,['accepted','omitted'],'部分交付确认')
  demand(doc.partial.accepted===true && Array.isArray(doc.partial.omitted),'请先明确接受部分试玩范围')
  demand(full.playable && !full.questions.length && !full.conflicts.length,'部分试玩仍有疑问或冲突')
  const omitted=[],labels=[],picks=[],skipped=[]
  for(const [i,pick] of chosen.input.picks.entries()) {
    const ref=doc.references[i]
    if(ref.scope!=='design-only') {
      picks.push(pick)
      continue
    }
    demand(ref.mapping===null && pick.priority==='prefer','只能省略尚未支持且标为想要的设计参考')
    demand(!multiplayer.test(ref.label),
      '不能把联机或多人要求作为省略项交付')
    omitted.push({gameId:pick.gameId,momentId:pick.momentId})
    skipped.push(pick)
    labels.push(ref.label)
  }
  demand(omitted.length && same(doc.partial.omitted,omitted),'省略清单与原稿中仅供设计的参考不一致')

  // 原话、分流和全部可执行参考保持不变。每项单独加入后只能新增一个缺口。
  const {input}=select({text:chosen.original.text,picks},chosen.choice,'standard')
  demand(same(input,{text:chosen.input.text,picks}),'省略参考改变了玩法选择或原话')
  const compile=draft=>makePlan(draft,adapter.games,adapter.compile)
  const reduced=compile(input)
  demand(!reduced.gaps.length && same({...full,gaps:[]},reduced),'省略范围之外仍有要求未满足，或玩法发生变化')
  const gaps=new Set()
  for(const pick of skipped){
    const single=compile({...input,picks:[...picks,pick]})
    demand(single.gaps.length===1 && same({...single,gaps:[]},reduced),'不能核实每项省略的影响')
    gaps.add(single.gaps[0])
  }
  demand(same(full.gaps,[...gaps]),'完整原稿的缺口与省略项不一致')
  // 只输出已由本地目录核实的公开编号和标签，不输出创作原话或设计单内容。
  const details={scope:'partial',partial:{accepted:true,omitted},
    notice:'部分试玩，未实现'+labels.map(s=>'「'+s+'」').join('、')+'。仅核验设计单声明接受的范围，不能证明作者身份或真人验收。'}
  return {input,details}
}

// 只接受原稿能重新生成的参考和编译说明。参数是待检查的用户改动，不能直接当作编译结果。
function checkPrototype(doc,chosen,adapter) {
  const {input}=chosen
  const partial=Object.hasOwn(doc,'partial')
  const {games,compile}=adapter
  const prototype=doc.prototype
  const info=['applied','questions','conflicts','gaps']
  objectKeys(prototype,['engine','params',...info],'设计单预览')
  for(const ref of doc.references) {
    objectKeys(ref,['gameId','momentId','title','year','source','aspect','label','priority','mapping','scope'],'参考说明')
    const game=games.find(g=>g.id===ref.gameId)
    const scope=ref.mapping===null?'design-only':'prototype-option'
    for(const [k,value] of Object.entries({year:game.year,source:game.url,scope})) {
      demand((!partial && !(k in ref))||ref[k]===value,'参考来源或用途不符，请重新导出')
    }
  }
  const plan=makePlan(input,games,compile)
  for(const key of info) {
    demand((!partial && !(key in prototype))||same(prototype[key],plan[key]),'设计单编译说明与原稿不一致')
  }
  const checked=partial?partialRequest(doc,chosen,adapter,plan):{input,details:{}}
  const decision=decide(checked.input,adapter)
  demand(decision.status==='candidate','原稿无法完整编译，请先核对冲突、未支持要求与参考')
  const base=decision.config
  demand(prototype.engine===base.engine,'设计单玩法与原稿重算不一致')

  checkRuntime({...base,params:prototype.params})
  const rules=limits(input,games,compile,base.params)
  if(partial)for(const [key,value] of limits(checked.input,games,compile,base.params))rules.set(key,value)
  const params={}
  for(const field of Object.keys(controls)) {
    const value=prototype.params[field]
    demand(!rules.has(field+':'+value),'设计单违反原话或参考对'+controls[field][0]+'的限制')
    params[field]=value
  }
  const restored=restore({...input,engine:base.engine,cover:base.engine,editions:[base.params,params],current:1},games)
  demand(restored && same(restored.editions[restored.current],params),'工作台无法按所选参数恢复')
  return {base,config:{...base,params},details:checked.details}
}

function standardFile(config) {
  return new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('./edition-html.mjs',import.meta.url),{workerData:config,execArgv:[]})
    let result
    worker.once('message',file=>{result=file})
    const failed=()=>reject(Error('无法核验本版离线文件'))
    worker.once('error',failed)
    worker.once('exit',code=>code===0 && result?resolve(result):failed())
  })
}

// 回放证据只输出经过复算的数值、摘要和引擎动作。
function evidence(proof){
  function trace(t){
    const state=t.final??t.state
    const final={status:state.status,score:state.score,reason:state.reason}
    for(const key of ['coins','fuel','steps','retries','shield'])if(key in state)final[key]=state[key]
    return {actions:t.actions,final,sha256:digest(t)}
  }
  return {win:trace(proof.win),losses:proof.losses.map(trace),...(proof.shield?{shield:trace(proof.shield)}:{})}
}

async function standardEdition(doc,adapter){
  objectKeys(doc,['format','synthetic','intent','picks','references','sourceCount','prototype','note','choice','original','partial'],'参考设计单')
  const input=requestFromBrief(doc,adapter)
  const hasChoice='choice' in doc || 'original' in doc
  demand(!hasChoice || doc.choice==='route' && 'original' in doc,'航线二选一需要原稿和明确的航线选择')
  const chosen=select(hasChoice?doc.original:input,hasChoice?'route':null,'standard')
  demand(same(chosen.input,input),'选择航线后的等价原话或参考不符')
  const {base,config,details}=checkPrototype(doc,chosen,adapter)
  demand(!hasChoice || config.engine==='route','选定的航线未在设计单中兑现')
  const proof=prove(config)
  for(const trace of [proof.win,...proof.losses,proof.shield].filter(Boolean))replay(config,trace)
  const {html,...standalone}=await standardFile(config)
  return {kind:'standard',...details,choice:chosen.choice,version:null,initialParams:base.params,config,
    sha256:digest({config,proof}),proof:evidence(proof),standalone,html}
}

function deckEdition(doc){
  objectKeys(doc,['format','original','choice','version'],'组牌设计单')
  demand(doc.choice===null || doc.choice==='deck','组牌设计单缺少有效的选择记录')
  const {choice,input,plan}=select(doc.original,doc.choice,'deck')
  demand(plan?.status==='ready' && plan.playable && plan.engine==='deck','组牌原稿尚未通过编译')
  demand(same(input,doc.version?.draft),'组牌版本草稿与原稿及选择的重算结果不一致')
  let version,file
  try {
    version=verifyVersion(doc.version)
    file=exportStandalone(version)
  }catch{
    throw Error('组牌记录未通过版本历史、规则回放或离线交付核验')
  }
  demand(same(plan.params,version.history[0].params) && version.id===file.id &&
    file.sha256===sha(file.html) && file.bytes===Buffer.byteLength(file.html),'组牌首版或交付摘要不一致')
  const config={engine:'deck',params:version.params}
  return {kind:'deck',choice,version:version.id,versionDigest:version.digest,initialParams:plan.params,config,
    sha256:digest({config,proof:version.proof}),proof:evidence(version.proof),
    standalone:{filename:file.filename,bytes:file.bytes,sha256:file.sha256},html:file.html}
}

// 同一次编译只生成一份 HTML。核验命令只输出 summary，制作命令对同一份字节做独占写入。
export async function prepareEdition(doc,adapter) {
  demand(adapter?.id===atlasId,'指定版本核验需要 --atlas')
  demand([reference,deck].includes(doc?.format),'无法识别的设计单版本')
  demand(!('synthetic' in doc)||typeof doc.synthetic==='boolean','来源标记必须为布尔值')
  const {html,...result}=doc.format===deck?deckEdition(doc):await standardEdition(doc,adapter)
  const summary={operation:'edition',mode:'selected',format:doc.format,status:'ready',
    source:doc.synthetic===true?'synthetic':'unverified',humanEvidence:false,
    notice:'按所选配置重算并回放。摘要用于比较内容，不证明作者身份或真人验收。',...result}
  return {summary,html}
}

export async function verifyEdition(doc,adapter) {
  return (await prepareEdition(doc,adapter)).summary
}
