// Shared, dependency-free browser primitives. Rendering never advances a simulation.
;(() => {
  const z = globalThis.ZC ||= {}
  const check = (condition, message) => { if (!condition) throw new Error('ZC: ' + message) }
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi))
  function seed(id) {
    let a = Number(id) >>> 0
    return () => {
      a = (a + 0x6D2B79F5) >>> 0
      let x = Math.imul(a ^ a >>> 15, 1 | a)
      x ^= x + Math.imul(x ^ x >>> 7, 61 | x)
      return ((x ^ x >>> 14) >>> 0) / 4294967296
    }
  }
  function clock(step, draw, {hz = 120, suspend = () => {}} = {}) {
    check(Number.isFinite(hz) && hz >= 15 && hz <= 240, 'invalid hz')
    const dt = 1/hz
    let last, elapsed = 0, active = true, queued = 0, frame
    function run(now) {
      if (!active || document.hidden) return
      frame = requestAnimationFrame(run)
      const delta = last == null ? 0 : clamp((now-last)/1000, 0, 0.1)
      last = now
      queued += delta
      while (queued + 1e-10 >= dt) {
        queued -= dt
        elapsed += dt
        step(dt, elapsed)
        if (!active) return
      }
      draw(delta, elapsed, clamp(queued/dt, 0, 1))
    }
    function visibility() {
      cancelAnimationFrame(frame)
      last = undefined
      queued = 0
      if (document.hidden || !active) suspend()
      else frame = requestAnimationFrame(run)
    }
    document.addEventListener('visibilitychange', visibility)
    visibility()
    return {
      pause() { active = false; visibility() },
      resume() { if (!active) { active = true; visibility() } },
      dispose() { active = false; visibility(); document.removeEventListener('visibilitychange', visibility) }
    }
  }
  function input(keys = {}, onChange = () => {}) {
    const ctrl = new AbortController()
    const sources = new Map()
    const pressed = new Set()
    const sizes = new Map()
    const held = k => (sizes.get(k) || 0) > 0
    const edge = k => pressed.delete(k)
    function release(id) {
      const k = sources.get(id)
      if (!k) return
      sources.delete(id)
      sizes.set(k, sizes.get(k)-1)
      if (!held(k)) onChange(k, false)
    }
    function press(id,k) {
      if (!k || sources.has(id)) return
      sources.set(id,k)
      sizes.set(k, (sizes.get(k)||0)+1)
      if (sizes.get(k) === 1) {pressed.add(k); onChange(k,true)}
    }
    function clear() {
      for (const id of [...sources.keys()]) release(id)
      pressed.clear()
    }
    const on = (el,type,fn) => el.addEventListener(type,fn,{signal:ctrl.signal})
    on(window,'keydown', e => {
      if (e.altKey || e.metaKey || e.ctrlKey || !Object.hasOwn(keys, e.code)) return
      if (e.target?.closest?.('input,textarea,select,[contenteditable=true]')) return
      if (['Space','Enter'].includes(e.code) && e.target?.closest?.('button,a')?.matches(':focus-visible')) return
      e.preventDefault()
      if (!e.repeat) press('k:'+e.code,keys[e.code])
    })
    on(window,'keyup',e=>release('k:'+e.code))
    on(window,'blur',clear)
    on(document,'visibilitychange',clear)
    function bind(el,k) {
      check(el && k,'missing control')
      el.style.touchAction = 'none'
      on(el,'pointerdown', e => {
        if (e.button !== 0) return
        e.preventDefault()
        el.setPointerCapture(e.pointerId)
        press('p:'+e.pointerId, k)
      })
      for (const type of ['pointerup','pointercancel','lostpointercapture']) {
        on(el,type,e=>release('p:'+e.pointerId))
      }
      on(el,'contextmenu',e=>e.preventDefault())
    }
    return {bind,held,edge,clear,dispose(){clear();ctrl.abort()}}
  }
  function surface(canvas, {maxDpr = 2, pixels = 3200000} = {}) {
    const ctx = canvas.getContext('2d')
    const view = {ctx, width:0, height:0, ratio:1}
    function resize() {
      const r=canvas.getBoundingClientRect()
      if (r.width < 2 || r.height < 2) return false
      const d=Math.min(devicePixelRatio||1,maxDpr,Math.sqrt(pixels/(r.width*r.height)))
      const w=Math.max(1,Math.round(r.width*d)), h=Math.max(1,Math.round(r.height*d))
      const changed = w!==canvas.width || h!==canvas.height || r.width!==view.width || r.height!==view.height
      if (changed) {
        if(canvas.width!==w) canvas.width=w
        if(canvas.height!==h) canvas.height=h
        view.width=r.width; view.height=r.height; view.ratio=d
        ctx.setTransform(w/r.width,0,0,h/r.height,0,0)
      }
      return changed
    }
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()
    return Object.assign(view, {
      resize,
      point(ev) {
        const r=canvas.getBoundingClientRect()
        return {x:(ev.clientX-r.left)*view.width/r.width,y:(ev.clientY-r.top)*view.height/r.height}
      },
      dispose(){observer.disconnect()}
    })
  }
  Object.assign(z,{check,clamp,seed,clock,input,surface})
})()
