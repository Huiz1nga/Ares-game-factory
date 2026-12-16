// 传入当前版 {engine, params, chain?}。勿用初版的 summary 或 applied 推算当前规则。
import {display} from '../model.mjs'
import {createGame, engines, options} from '../../production/rules.mjs'
import {renderer} from '../../production/renderer.mjs'
import {mount as mountDeck, createGame as createDeck, routes} from '../../production/deck/index.mjs'

const active=new WeakMap()
const unavailable='当前版本还不能试玩，请先确认玩法和参数。'

function prepare(plan) {
  // 正式玩法允许缺参回落到默认值，但预览不能把未核对的草稿显示成作品。
  if(!plan || plan.playable===false || plan.conflicts?.length ||
    (plan.status!=null && plan.status!=='ready') ||
    !Object.entries(options).every(([key,values])=>values.includes(plan.params?.[key])))return null
  if(plan.engine==='deck') {
    if(Object.keys(plan.params).some(k=>!Object.hasOwn(options,k)))return null
    return createDeck(plan.params)
  }
  return engines.includes(plan.engine)?createGame(plan):null
}

function sentence(s) {
  const {engine,params,target,retries}=s
  const pace=engine==='deck' && params.pace==='brisk'?'紧凑':display('pace',params.pace)
  const settings=display('palette',params.palette)+'配色，节奏'+pace
  let goal,limit
  if(engine==='route') {
    goal='穿过 '+target+' 个光环'
    limit='每段全程慢行需 '+s.slowMs/1000+' 秒、全程快行需 '+s.fastMs/1000+' 秒'
  } else if(engine==='garden') {
    goal='按订单发货 '+target+' 单'
    limit='每单从摘下首个水果起限时 '+s.limitMs/1000+' 秒'
  } else if(engine==='grid') {
    goal='收集 '+target+' 颗晶石'
    limit='开局有 '+s.steps+' 步'
  } else {
    const [near,far]=routes(s)
    goal='投递 '+target+' 单并赚到至少 '+s.goal+' 枚金币'
    limit='每单出一张牌、没有倒计时，首站近岸需 '+near.need+' 点风力、跨岭需 '+far.need+' 点'
  }
  const retry=engine==='deck'?'重选':'重试'
  const relief=retries?'全局可'+retry+' '+retries+' 次':s.chain?'没有额外重试机会':'失误即失败'
  const shield=s.chain?'，连续得分两次后护盾可抵消一次失误':''
  return [goal,settings,limit,relief].join('，')+shield+'。'
}

export function describeRules(plan) {
  const game=prepare(plan)
  return game?sentence(game.snapshot()):unavailable
}

function canvasFrame(box,game) {
  const canvas=box.ownerDocument.createElement('canvas')
  canvas.style.cssText='position:absolute;inset:0;display:block;width:100%;height:100%;'
  canvas.setAttribute('aria-hidden','true')
  box.append(canvas)
  const view=renderer(canvas,game)
  return {
    size() {
      canvas.style.visibility=canvas.clientWidth<40 || canvas.clientHeight<40?'hidden':'visible'
      // size 直接绘制 draw(0)。不注册动画循环、不调用 tick。
      view.size()
    },
    dispose() {
      view.dispose()
      canvas.width=canvas.height=1
    }
  }
}

// 组牌使用正式 DOM/SVG，在未接入文档的容器中取得第一屏。
// destroy 卸掉输入事件并取下原节点，保留节点内容。整个过程不向创作室发送游戏事件。
function deckFrame(box,plan) {
  const doc=box.ownerDocument
  const detached=doc.createElement('div')
  const session=mountDeck(detached,plan)
  const page=detached.firstElementChild
  session.destroy()
  page.removeAttribute('tabindex')
  page.inert=true
  const shadow=box.attachShadow({mode:'open'})
  const style=doc.createElement('style')
  style.textContent='.zd-game{position:absolute!important;top:0;left:0;transform-origin:0 0;box-shadow:none!important}.zd-game *{animation:none!important;transition:none!important}'
  const link=page.querySelector('link[rel=stylesheet]')
  page.style.visibility='hidden'
  const onError=()=>{shadow.textContent='组牌首帧暂时无法显示。'}
  function size() {
    const w=box.clientWidth
    if(!link.sheet || !w || !page.parentNode)return
    // 无固定高度时沿用组牌的原生响应式排版，避免手机把桌面手牌缩成小字。
    let width=Math.max(360,w)
    page.style.width=width+'px'
    const nativeHeight=page.offsetHeight
    if(!nativeHeight)return
    box.style.aspectRatio=width+' / '+nativeHeight
    const h=box.clientHeight
    if(!h)return
    // 只有宿主限制高度时才切换到更宽的排版，再等比缩放整屏。
    if(h+1<nativeHeight*w/width) {
      width=Math.max(width,Math.min(1100,Math.round(w/h*575)))
      page.style.width=width+'px'
    }
    const height=page.offsetHeight
    if(!height)return
    const scale=Math.min(w/width,h/height)
    const x=(w-width*scale)/2,y=(h-height*scale)/2
    page.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')'
    box.style.backgroundColor=doc.defaultView.getComputedStyle(page).backgroundColor
    page.style.visibility='visible'
  }
  link.addEventListener('load',size)
  link.addEventListener('error',onError)
  shadow.append(style,page)
  return {
    size,
    dispose() {
      link.removeEventListener('load',size)
      link.removeEventListener('error',onError)
      shadow.replaceChildren()
    }
  }
}

// 不更改宿主样式，也不清空说明或图注。相同容器重挂时仅清理上次的首帧。
export function mountFrame(container,plan) {
  const doc=container?.ownerDocument
  const view=doc?.defaultView
  if(!view || container.nodeType!==1)throw TypeError('需要可挂载的网页元素')
  active.get(container)?.()
  const game=prepare(plan)
  const state=game?.snapshot()
  const box=doc.createElement('div')
  box.dataset.actualFrame=state?.engine??'unavailable'
  box.style.cssText='position:relative;display:block;width:100%;height:100%;aspect-ratio:16/9;overflow:hidden;pointer-events:none;border-radius:inherit;'
  let scene,observer,disposed=false
  const resize=()=>{if(!disposed)scene?.size()}
  function stop() {
    if(disposed)return
    disposed=true
    observer?.disconnect()
    view.removeEventListener('resize',resize)
    scene?.dispose()
    scene=observer=null
    box.remove()
    if(active.get(container)===stop)active.delete(container)
  }
  active.set(container,stop)
  try {
    container.append(box)
    if(!state) {
      box.style.cssText=''
      box.textContent=unavailable
      return stop
    }
    box.dataset.palette=state.params.palette
    box.setAttribute('role','img')
    box.setAttribute('aria-label','试玩首帧，'+sentence(state))
    scene=state.engine==='deck'?deckFrame(box,plan):canvasFrame(box,game)
    observer=new view.ResizeObserver(resize)
    observer.observe(box)
    view.addEventListener('resize',resize)
    resize()
    return stop
  } catch(error) {
    stop()
    throw error
  }
}
