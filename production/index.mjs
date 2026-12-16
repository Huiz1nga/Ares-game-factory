import {createGame,normalize} from './rules.mjs'
import {renderer} from './renderer.mjs'
import {createUI,keyAction} from './ui.mjs'

export {options,engines} from './rules.mjs'
const live=new WeakMap()

// 同一容器只保留一个实例。状态事件只在离散动作与判定时派发。
export function mount(el,plan) {
  if(!el?.ownerDocument?.defaultView || el.nodeType!==1) throw new TypeError('需要可挂载的网页元素')
  const config=normalize(plan)
  live.get(el)?.destroy()
  const doc=el.ownerDocument, view=doc.defaultView
  let game=createGame(config)
  const ui=createUI(el,game.state)
  const {root,canvas}=ui
  const abort=new view.AbortController()
  const on=(node,type,fn)=>node.addEventListener(type,fn,{signal:abort.signal})
  let render=renderer(canvas,game)
  let destroyed=false,frame=0,last=0,inView=true,round=1,seq=0,settleMs=0
  const getState=()=>({...game.snapshot(),round,seq,destroyed})

  function emit(type,action=null) {
    seq++
    const state=getState()
    if(!destroyed) ui.update(state,type)
    el.dispatchEvent(new view.CustomEvent('zc:state',{
      bubbles:true,composed:true,detail:{type,action,state}
    }))
  }
  function apply(type,action,previous) {
    if(!type) return
    if(type==='won' || type==='lost') settleMs=700
    render.transition(type,action,previous)
    render.draw(0)
    if(game.state.status!=='playing' && root.contains(doc.activeElement)) {
      ui.restart.parentElement.hidden=false
      ui.restart.focus({preventScroll:true})
    }
    emit(type,action)
  }
  function input(action) {
    if(destroyed || !action) return
    if(action==='reset') {reset();return}
    const previous={lane:game.state.lane,cell:game.state.cell}
    const type=game.input(action)
    if(action==='undo' && root.contains(doc.activeElement)) root.focus({preventScroll:true})
    apply(type,action,previous)
  }

  function run(now) {
    frame=0
    if(destroyed || doc.hidden || !inView) return
    // 避免标签切换或长时间挂起后跳过整局。
    const elapsed=last ? Math.min(120,Math.max(0,now-last)) : 0
    last=now
    const s=game.state
    if(settleMs>0) {
      settleMs=Math.max(0,settleMs-elapsed)
      render.draw(elapsed)
    } else if(s.status==='playing' && canvas.clientWidth>0 && canvas.clientHeight>0) {
      if(s.running) {
        const previous={lane:s.lane,cell:s.cell}
        const type=game.tick(elapsed)
        if(type) apply(type,null,previous)
        else ui.timer(s)
      }
      if(!destroyed) render.draw(elapsed)
    }
    schedule()
  }
  function schedule() {
    if(!destroyed && !frame && !doc.hidden && inView && (game.state.status==='playing' || settleMs>0)) {
      frame=view.requestAnimationFrame(run)
    }
  }
  function visibility() {
    last=0
    if(doc.hidden || !inView) {
      view.cancelAnimationFrame(frame)
      frame=0
    } else schedule()
  }
  function reset() {
    if(destroyed) return
    const focused=root.contains(doc.activeElement)
    render.dispose()
    game=createGame(config)
    render=renderer(canvas,game)
    render.size()
    last=0
    settleMs=0
    round++
    if(focused) root.focus({preventScroll:true})
    emit('reset','reset')
    schedule()
  }
  function destroy() {
    if(destroyed) return
    destroyed=true
    game.state.running=false
    live.delete(el)
    view.cancelAnimationFrame(frame)
    abort.abort()
    resize.disconnect()
    intersection?.disconnect()
    render.dispose()
    canvas.width=canvas.height=1
    root.remove()
    emit('destroy')
  }

  const resize=new view.ResizeObserver(()=>{if(!destroyed) render.size()})
  resize.observe(canvas)
  const intersection=view.IntersectionObserver ? new view.IntersectionObserver(entries=>{
    inView=entries.at(-1).isIntersecting
    visibility()
  }) : null
  intersection?.observe(canvas)
  on(doc,'visibilitychange',visibility)
  on(view,'resize',()=>render.size())
  on(root,'click',e=>{
    const button=e.target.closest('button[data-zc-action]')
    if(button && !button.disabled) {
      if(e.detail>0) root.focus({preventScroll:true})
      input(button.dataset.zcAction)
    } else if(e.target===canvas) {
      root.focus({preventScroll:true})
      input(render.pick(e.clientX,e.clientY))
    }
  })
  on(root,'keydown',e=>{
    if(e.altKey || e.metaKey || e.ctrlKey || e.isComposing) return
    const action=keyAction(config.engine,e.key)
    if(!action || (action!=='reset' && !ui.buttons.has(action))) return
    if(e.key===' ' && e.target.tagName==='BUTTON') return
    e.preventDefault()
    e.stopPropagation()
    if(e.repeat) return
    ui.buttons.get(action)?.classList.add('pressing')
    input(action)
  })
  const release=()=>{for(const btn of ui.buttons.values()) btn.classList.remove('pressing')}
  on(root,'keyup',release)
  on(root,'focusout',release)
  on(view,'blur',release)
  const handle={getState,reset,destroy}
  live.set(el,handle)
  render.size()
  emit('mount')
  schedule()
  return handle
}
