// 只在作者明确选动作、恢复该选择或组装该局时调用。不写通用能力表。
import {game,describeMechanism,controlScheme,openingPrompt,gestureFactory} from '../author/index.mjs'
export {game as relayGame}
export const relayEngine='relay'
export const relayPatterns=Object.freeze(Object.keys(game.variants))

// 与 moveDirectory 相同的动作行。交给手动列表前仍需执行宿主的 blocked(row,0)。
export const relayActions=Object.freeze(relayPatterns.map(pattern=>{
  const engine=relayEngine,code=engine+'.'+pattern,family='移动与冒险'
  const summary=game.variants[pattern],label=game.label
  const rule=describeMechanism({engine,pattern})
  const tokens=[family,label,game.short,summary,rule.verb,rule.visible,rule.choice,rule.cost,engine]
    .join('').normalize('NFKC').toLowerCase().replace(/[\s\p{P}]+/gu,'')
  return Object.freeze({family,code,engine,pattern,label,summary,...rule,tokens})
}))

// 和 authorChoice(slot,key) 同形。菜单传裸 code，点击后才由宿主加 ~。
export function relayChoice(slot,key){
  if(slot!==0||typeof key!=='string')return null
  const entry=relayActions.find(row=>'~'+row.code===key)
  if(!entry)return null
  return {mode:'custom',confidence:'manual',origin:'自己设计',cues:[],rule:'author-design',key,
    limit:'这项玩法由你另行指定，原选作品仅保留为灵感。',engine:entry.engine,pattern:entry.pattern,reason:entry.summary}
}

// 外层仍用 readRecipe 复算。不得用存档里声称的 applied / 匹配结果代替选择键。
export function isRelayPlan(plan){
  if(!Array.isArray(plan?.options?.picks)||plan.options.picks.length!==3||
     !Array.isArray(plan.selections)||plan.selections.length!==3)return false
  const pick=relayChoice(0,plan.options.picks[0])
  const c=plan?.config,s=plan?.selections?.[0]
  return !!pick&&plan.status==='ready'&&plan.coverage==='custom'&&
    s?.key===pick.key&&s.mode===pick.mode&&s.rule===pick.rule&&s.confidence===pick.confidence&&
    s.engine===pick.engine&&s.pattern===pick.pattern&&c?.engine===pick.engine&&c.pattern===pick.pattern&&
    ['target','difficulty','seed'].every(k=>c[k]!=null&&c[k]===plan.options[k])&&
    c.world===plan.selections[1]?.world&&c.feel===plan.selections[2]?.feel&&!!c.world&&!!c.feel&&
    !c.challenge&&!plan.options.challenge&&!!gestureFactory(c)
}

// 目录加载时不预取场景。仅在显式自选已经由宿主复算后，按需加载同一个生产入口。
export function loadRelay(plan){
  return isRelayPlan(plan)?import('../index.mjs'):null
}

export const relayControls=Object.freeze(Object.fromEntries(relayPatterns.map(pattern=>
  [pattern,Object.freeze(controlScheme({engine:relayEngine,pattern}))])))

// 可改分享版反复使用同一个播放器。把三套键位一并留在离线副本，按新局 pattern 选取。
// 只在嵌入前处理原始 runtime 文本，不写宿主文件。声明变化时明确拒绝错装。
export function relayPlayerSource(runtime,c){
  if(c?.engine!==relayEngine)return null
  const touch=gestureFactory(c)
  if(!touch)throw new TypeError('同屏接力不支持此分支、参数或附加目标')
  const signature='export function controlScheme({engine,pattern}){'
  if(typeof runtime!=='string'||runtime.split(signature).length!==2||/export\s+function\s+(openingPrompt|createGestures)\b/.test(runtime))
    throw new Error('请核对播放器控制入口，并在嵌入首步和手势之前组装接力')
  const local=runtime.replace(signature,()=>signature+'\n  if(engine==="relay")return '+JSON.stringify(relayControls)+'[pattern]')
  const text=f=>Function.prototype.toString.call(f).replace(/\r\n?/g,'\n')
  return local+'\nexport '+text(openingPrompt)+'\nexport '+text(touch)+'\n'
}
