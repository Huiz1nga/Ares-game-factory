import {mount} from '../../production/index.mjs'
import {palettes} from '../../production/scenery.mjs'
import {roles,poolsFor,draw,exchange,inspect} from './selection.mjs'

const active=new WeakMap()
const icons={
  play:'M4 6h5l6 12h5m-4-4 4 4-4 4M4 18h4l2-4m4-4 2-4h4m-4-4 4 4-4 4',
  art:'M12 3a9 9 0 1 0 0 18c3.6 0-1.3-5 3-5h2c6 0 6-13-5-13ZM7 12h.5M10 8h.5M15 8h.5M17 12h.5',
  feel:'M2 12h4l3-8 5 16 3-8h5',
  route:'M5 18h6a4 4 0 0 0 4-4v-3a4 4 0 0 1 4-4h2M17 3l4 4-4 4M5 18l-3-3m3 3-3 3M8 5l3 3m-3 0 3-3',
  garden:'M3 10h18l-3 10H6L3 10Zm4 0 5-7 5 7M9 14l.5 2M15 14l-.5 2',
  grid:'M4 4h16v16H4zM4 12h16M12 4v16',
  swap:'M4 9a8 8 0 0 1 14-2l2 2m-5 0h5V4M20 15a8 8 0 0 1-14 2l-2-2m5 0H4v5',
  preview:'M6 4v16l13-8Z',back:'M20 12H4m7-7-7 7 7 7',check:'m4 13 5 5L20 6'
}
const icon=key=>`<svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9"><path d="${icons[key]}"/></svg>`
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const button=(key,title,disabled=false,label='')=>`<button type="button" class="mx-button" data-mix="${key}" ${disabled?'disabled':''} ${label?'aria-label="'+label+'"':''}>${title}</button>`

function swatches(key) {
  const p=palettes[key]
  return `<span class="mx-colors" aria-hidden="true">${[p.low,p.sky[1],p.sky[2],p.sun].map(c=>`<i style="background:${c}"></i>`).join('')}</span>`
}

function card(row,i,effect,canSwap) {
  const {game,moment}=row
  const {kind,name}=roles[i]
  return `<li data-role="${kind}" class="mx-card">
    <div class="mx-kind">${icon(kind==='play'?moment.tag:kind)}${name}</div>
    <div class="mx-body">
      <div class="mx-effect">${escape(effect)}${kind==='art'?swatches(moment.tag):''}</div>
      <div class="mx-origin"><strong>${escape(game.title)}</strong> · ${escape(moment.label)}</div>
    </div>
    ${button('swap-'+kind,icon('swap')+'换一款',!canSwap,'换一款'+name+'参考')}
  </li>`
}

// Mount inside an existing panel. The host owns its draft, the dialog and navigation.
export function mountMixer(container,{games,onAccept,onCancel}={}) {
  if (!container?.ownerDocument || container.nodeType!==1) throw new TypeError('请提供三款参考的容器')
  active.get(container)?.()
  const pools=poolsFor(games)
  const doc=container.ownerDocument
  const root=doc.createElement('section')
  root.className='zc-mixer'
  root.setAttribute('aria-label','随机三款参考')
  const css=doc.createElement('link')
  css.rel='stylesheet'
  css.href=new URL('./mixer.css',import.meta.url).href
  const view=doc.createElement('div')
  const notice=doc.createElement('div')
  notice.className='mx-status'
  notice.setAttribute('role','status')
  root.append(css,view,notice)
  container.append(root)
  let rows=draw(pools),checked=null,instance=null,disposed=false

  function stop() {
    instance?.destroy()
    instance=null
  }
  function dispose() {
    if (disposed) return
    disposed=true
    active.delete(container)
    root.removeEventListener('click',click)
    stop()
    root.remove()
  }
  function verify() {
    try { return inspect(rows) }
    catch { return null }
  }
  function unchanged(result) {
    return result && checked && JSON.stringify(result)===JSON.stringify(checked)
  }
  function footer() {
    return `<div class="mx-footer">
      ${button('cancel','取消')}
      ${instance?'':button('preview',icon('preview')+'试玩预览',!checked)}
      ${button('accept','采用这组',!checked||typeof onAccept!=='function')}
    </div>`
  }
  function focus(action) {
    const target=view.querySelector(`[data-mix="${action}"]:enabled`)
    ;(target??view.querySelector('button:enabled'))?.focus()
  }
  function edit(action='',message='') {
    stop()
    checked=verify()
    const canDraw=rows && draw(pools,rows,()=>0)!==null
    const missing=pools.flatMap((p,i)=>p.length?[]:[roles[i].name]).join('、')
    const reason=!rows?(missing?`当前范围缺少能改变试玩的${missing}参考。请扩大选择范围。`:
      '这组作品无法分成三款不同的参考。请扩大选择范围。'):
      '这组参考未通过试玩核对，请重抽。'
    view.innerHTML=`<div class="mx-head">
      <span>${checked?icon('check')+'三项都会改变试玩':'暂时无法采用'}</span>
      ${button('redraw',icon('play')+'全部重抽',!canDraw)}
    </div>
    ${checked?`<ol class="mx-list">${rows.map((row,i)=>
      card(row,i,checked.effects[i],!!exchange(pools[i],rows,i,()=>0))).join('')}</ol>
      <div class="mx-tip">采用后锁定这三项，可在创作室解锁。</div>`:`<div class="mx-error">${reason}</div>`}
    ${footer()}`
    notice.textContent=message
    if (action) focus(action)
  }
  function preview() {
    const result=verify()
    if (!unchanged(result)) return edit('redraw','参考已变化，请重新核对。')
    notice.textContent=''
    view.innerHTML=`<div class="mx-head">${button('back',icon('back')+'返回调整')}<span>试玩预览</span></div><div class="mx-game"></div>`
    try {
      instance=mount(view.querySelector('.mx-game'),result.config)
      view.insertAdjacentHTML('beforeend',footer())
      focus('back')
    } catch {
      edit('preview','预览暂时无法启动，请重试。')
    }
  }
  function click(event) {
    const target=event.target.closest('button[data-mix]')
    if (!target || target.disabled || disposed) return
    const key=target.dataset.mix
    if (key==='cancel') {
      dispose()
      onCancel?.()
    } else if (key==='accept') {
      const result=verify()
      if (!unchanged(result)) return edit('redraw','参考已变化，请重新核对。')
      dispose()
      onAccept(result.input)
    } else if (key==='preview') preview()
    else if (key==='back') edit('preview')
    else {
      const i=roles.findIndex(role=>key==='swap-'+role.kind)
      const next=key==='redraw'?draw(pools,rows):exchange(pools[i],rows,i)
      if (!next) return
      const same=next.every((row,j)=>row.moment.tag===rows[j].moment.tag)
      rows=next
      const message=same?'已更换参考作品，试玩效果相同。':i<0?'已重抽三款参考。':`已换成${rows[i].game.title}。`
      edit(key,message)
    }
  }
  active.set(container,dispose)
  root.addEventListener('click',click)
  edit()
  return dispose
}
