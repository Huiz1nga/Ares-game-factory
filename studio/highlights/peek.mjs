// Lightweight previews for discovery cards. Import this module and call
// installCardPeek() after #grid exists. It never changes a card's click action.
import {knownClip,clipFile} from './series.mjs'

export function installCardPeek({grid=document.querySelector('#grid'), film=document.querySelector('#film')}={}) {
  if (!grid || !film) return () => {}
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const coarse = matchMedia('(pointer: coarse)')
  let active = null
  let video = null
  let filmVisible = true
  let frame = 0

  const blocked = () => document.hidden || reduce.matches || Boolean(document.querySelector('dialog[open]'))
  const cardFor = node => node instanceof Element ? node.closest('#grid .card[data-id]') : null
  const valid = card => card && grid.contains(card) && knownClip(card.dataset.id)

  function stop() {
    cancelAnimationFrame(frame)
    if (video) {
      video.pause()
      video.removeAttribute('src')
      video.load()
      video.remove()
      video = null
    }
    active?.classList.remove('peek-active')
    active = null
  }

  function play(card) {
    if (!valid(card) || blocked() || active === card) return
    stop()
    const thumb = card.querySelector('.thumb')
    if (!thumb) return
    const next = document.createElement('video')
    next.className = 'peek-video'
    next.muted = true
    next.defaultMuted = true
    next.loop = true
    next.playsInline = true
    next.preload = 'metadata'
    next.disablePictureInPicture = true
    next.setAttribute('aria-hidden', 'true')
    next.src = clipFile(card.dataset.id) + '.mp4'
    active = card
    video = next
    card.classList.add('peek-active')
    thumb.append(next)
    next.play().catch(() => {
      if (video === next) stop()
    })
  }

  function scheduleMobile() {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => {
      if (!coarse.matches || filmVisible || blocked()) return stop()
      const middle = innerHeight / 2
      const candidates = [...grid.querySelectorAll('.card[data-id]')].filter(card => {
        const rect = card.getBoundingClientRect()
        return rect.bottom > 0 && rect.top < innerHeight && valid(card)
      })
      let nearest = null
      let distance = Infinity
      for (const card of candidates) {
        const rect = card.getBoundingClientRect()
        const delta = Math.abs((rect.top + rect.bottom) / 2 - middle)
        if (delta < distance) { nearest = card; distance = delta }
      }
      if (nearest) play(nearest)
      else stop()
    })
  }

  function desktopEnter(event) {
    if (coarse.matches || blocked()) return
    const card = cardFor(event.target)
    if (valid(card)) play(card)
  }
  function desktopLeave(event) {
    if (coarse.matches) return
    const card = cardFor(event.target)
    if (card && !card.contains(event.relatedTarget)) stop()
  }
  function desktopFocus(event) {
    if (!coarse.matches) desktopEnter(event)
  }
  function desktopBlur(event) {
    if (coarse.matches) return
    const card = cardFor(event.target)
    if (card && !card.contains(event.relatedTarget)) stop()
  }

  const observer = new IntersectionObserver(([entry]) => {
    filmVisible = entry.isIntersecting && entry.intersectionRatio > .1
    if (coarse.matches) scheduleMobile()
  }, {threshold:[0, .1, .5]})
  observer.observe(film)
  const mutations = new MutationObserver(() => {
    if (active && !active.isConnected) stop()
    if (coarse.matches) scheduleMobile()
    else if (blocked()) stop()
  })
  mutations.observe(document.body, {childList:true, subtree:true, attributes:true, attributeFilter:['open']})
  const onScroll = () => coarse.matches && scheduleMobile()
  const onVisibility = () => { if (document.hidden) stop(); else if (coarse.matches) scheduleMobile() }
  const onPreference = () => { stop(); if (coarse.matches) scheduleMobile() }

  grid.addEventListener('pointerover', desktopEnter)
  grid.addEventListener('pointerout', desktopLeave)
  grid.addEventListener('focusin', desktopFocus)
  grid.addEventListener('focusout', desktopBlur)
  addEventListener('scroll', onScroll, {passive:true})
  addEventListener('resize', onScroll, {passive:true})
  document.addEventListener('visibilitychange', onVisibility)
  addEventListener('pagehide', stop, {once:true})
  reduce.addEventListener('change', onPreference)
  coarse.addEventListener('change', onPreference)
  if (coarse.matches) scheduleMobile()

  return () => {
    stop()
    observer.disconnect()
    mutations.disconnect()
    grid.removeEventListener('pointerover', desktopEnter)
    grid.removeEventListener('pointerout', desktopLeave)
    grid.removeEventListener('focusin', desktopFocus)
    grid.removeEventListener('focusout', desktopBlur)
    removeEventListener('scroll', onScroll)
    removeEventListener('resize', onScroll)
    document.removeEventListener('visibilitychange', onVisibility)
    reduce.removeEventListener('change', onPreference)
    coarse.removeEventListener('change', onPreference)
  }
}
