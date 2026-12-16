// Game-only shell. Lifecycle and configuration are the entire embedding API.
let current = null
window.run = function run(mode) {
  if (mode !== 'play' && mode !== 'preview') throw new Error('只支持 play 或 preview')
  const config = Object.freeze({...window.gameConfig})
  if (config.engine !== 'workshop' || config.pattern !== 'pulse' ||
      config.look !== 'pastel' ||
      ![3,5,7].includes(config.target)) throw new Error('雪山果汁铺配置不匹配')
  current?.destroy()
  const rules = createRules(config), paint = createPainter(config,rules)
  const get = id => document.getElementById(id)
  const root = get('shop'), canvas = root.querySelector('canvas'), ctx = canvas.getContext('2d')
  const buttons = [...root.querySelectorAll('[data-key]')]
  const controller = new AbortController()
  const listen = (node,event,fn) => node.addEventListener(event,fn,{signal:controller.signal})
  const emit = detail => window.dispatchEvent(new CustomEvent('zaochang:state',{detail}))
  const queue = []
  let started = false, disposed = false, last = 0, debt = 0, raf = 0, release = false
  let inputs = 0, trusted = 0, previous = ''
  function refresh() {
    const s = rules.snapshot()
    paint(ctx)
    const state = {
      status:s.status, score:s.score, target:s.target, coins:s.coins, revenue:s.revenue, raw:s.raw,
      goods:s.goods, seconds:s.seconds, remaining:Math.ceil(s.remaining), selected:s.selected,
      station:s.station, ready:!s.move && !s.pending && queue.length===0, cropReady:s.regrow===0,
      serial:s.serial, event:s.event, premium:s.order.premium, started, inputs, trusted
    }
    const key = JSON.stringify(state) + s.hint
    if (previous === key) return
    previous = key
    const over = s.status !== 'playing'
    root.dataset.state = JSON.stringify(state)
    get('count').textContent = s.score+' / '+s.target
    get('clock').textContent = (started?'剩余 ':'限时 ')+state.remaining+' 秒'
    get('hint').textContent = !started ? '采两颗苹果，榨一瓶果汁，再去交单。' : s.hint
    get('confirm').textContent = s.station
    for (const button of buttons) {
      button.disabled = over
      const k = button.dataset.key
      if (k==='up' || k==='down') button.setAttribute('aria-pressed',String((k==='up')===s.order.premium))
    }
    get('result').hidden = !over
    if (over) {
      get('outcome').textContent = s.status==='won'?'订单全部完成':'今天收市了'
      get('summary').textContent = '交付 '+s.score+' / '+s.target+' 单，收入 '+s.revenue+' 币，结余 '+s.coins+' 币'
    }
    emit(state)
  }
  function tick(now) {
    if (disposed) return
    const dt = last ? Math.min(.1,(now-last)/1000) : 0
    last = now
    if (started && !document.hidden && rules.snapshot().status==='playing') {
      debt += dt
      while (debt+1e-10 >= 1/60) {
        const s = rules.snapshot()
        let key
        if (!release && !s.move && queue.length) key = queue.shift()
        rules.step(1/60,key?{[key]:true}:{})
        release = Boolean(key)
        debt -= 1/60
      }
      refresh()
    }
    if (rules.snapshot().status==='playing') raf = requestAnimationFrame(tick)
  }
  function send(event,...keys) {
    if (disposed || rules.snapshot().status!=='playing' || queue.length>8) return
    inputs++
    if (event.isTrusted) trusted++
    started = true
    queue.push(...keys)
  }
  function restart() {
    cancelAnimationFrame(raf)
    rules.reset()
    started = release = false
    last = debt = inputs = trusted = queue.length = 0
    previous = ''
    refresh()
    raf = requestAnimationFrame(tick)
  }
  for (const button of buttons) listen(button,'click',e=>send(e,button.dataset.key))
  for (const id of ['again','restart']) listen(get(id),'click',restart)
  listen(canvas,'click',e=>{
    const rect = canvas.getBoundingClientRect()
    const to = Math.max(0,Math.min(3,Math.floor((e.clientX-rect.left)/rect.width*4)))
    const distance = (to-rules.snapshot().selected+4)%4
    if (!queue.length) send(e,...(distance===3?['left']:Array(distance).fill('right')),'action')
  })
  listen(window,'keydown',e=>{
    const key = ({ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',Space:'action'})[e.code]
    if (!key || e.altKey || e.metaKey || e.ctrlKey) return
    if (rules.snapshot().status!=='playing') return
    e.preventDefault()
    if (!e.repeat) send(e,key)
  })
  listen(document,'visibilitychange',()=>{last=0})
  const instance = {
    destroy() {
      if (disposed) return
      disposed = true
      controller.abort()
      cancelAnimationFrame(raf)
      queue.length = 0
      ctx.clearRect(0,0,canvas.width,canvas.height)
      root.hidden = true
      if (current===instance) current=null
    }
  }
  current=instance
  root.hidden=false
  restart()
  return instance
}
