import {mountFrame,describeRules} from '../index.mjs'
import {mount} from '../../../production/index.mjs'
import {mount as mountDeck} from '../../../production/deck/index.mjs'

const main=document.querySelector('main')
const assert=(test,description)=>{if(!test)throw Error(description)}
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const until=async fn=>{
  for(let i=0;i<100;i++) {
    if(fn())return
    await delay(25)
  }
  throw Error('等待失败 '+fn)
}
const add=(parent,tag,css='')=>{
  const el=document.createElement(tag)
  el.style.cssText=css
  parent.append(el)
  return el
}
const digest=async data=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',data))].map(v=>v.toString(16).padStart(2,'0')).join('')
const pixels=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data
const sameSize=(a,b)=>a.width===b.width&&a.height===b.height

// 同步重置后，在下一次动画回调前抓取真实 mount 的 draw(0)。
async function compare(plan,w,h) {
  const live=add(main,'div','width:'+w+'px;height:'+h+'px')
  const session=mount(live,plan)
  await until(()=>live.querySelector('.zcp-style').sheet)
  await delay(60)
  const canvas=live.querySelector('canvas')
  const host=add(main,'div','width:'+canvas.clientWidth+'px;height:'+canvas.clientHeight+'px')
  const cleanup=mountFrame(host,plan)
  const image=host.querySelector('canvas')
  assert(image && sameSize(image,canvas),'首帧尺寸不同')
  const initial=pixels(image)
  session.reset()
  const actual=pixels(canvas)
  session.destroy()
  live.remove()
  const [hash,reference]=await Promise.all([digest(initial),digest(actual)])
  assert(hash===reference,plan.engine+' 与生产首帧像素不符')
  await delay(70)
  assert(hash===await digest(pixels(image)),'静态首帧产生了动画')
  const result={engine:plan.engine,params:plan.params,pixels:[image.width,image.height],hash,reference,description:describeRules(plan)}
  cleanup()
  assert(!host.childElementCount && image.width===1 && image.height===1,'画布未释放')
  host.remove()
  return result
}

async function timing(plan) {
  const el=add(main,'div','max-width:640px;width:100%;height:482px')
  const session=mount(el,plan)
  try {
    await until(()=>el.querySelector('.zcp-style').sheet)
    await delay(140)
    const initial=session.getState()
    const score=await new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>reject(Error('等待首分超时')),9500)
      const start=performance.now()
      el.addEventListener('zc:state',e=>{
        if(e.detail.type==='score'){
          clearTimeout(timeout)
          resolve({score:e.detail.state.score,elapsedMs:Math.round(performance.now()-start)})
        }
      })
      el.querySelector('[data-zc-action=left]').click()
    })
    assert(score.score===1,'未获首分')
    return {...score,slowMs:initial.slowMs,fastMs:initial.fastMs,description:describeRules(plan)}
  } finally {session.destroy();el.remove()}
}

async function checkDeck(plan,w,h) {
  const live=add(main,'div','width:'+w+'px')
  const session=mountDeck(live,plan)
  const host=add(main,'div','width:'+w+'px;height:'+h+'px')
  let events=0
  host.addEventListener('zc:state',()=>events++)
  const cleanup=mountFrame(host,plan)
  const shadow=host.firstChild.shadowRoot
  const frozen=shadow.querySelector('.zd-game')
  await until(()=>frozen.style.visibility==='visible' && live.querySelector('link').sheet)
  const original=live.querySelector('.zd-game')
  for(const key of ['.zd-hud','.zd-panel','.zd-sky']) {
    assert(frozen.querySelector(key).innerHTML===original.querySelector(key).innerHTML,'组牌首屏内容差异 '+key)
  }
  assert(getComputedStyle(frozen).backgroundColor===getComputedStyle(original).backgroundColor,'组牌底色变化')
  assert(frozen.inert && frozen.getAnimations({subtree:true}).length===0,'组牌预览仍可操作或有动画')
  const markup=frozen.innerHTML
  frozen.querySelector('[data-act=card1]').click()
  frozen.dispatchEvent(new KeyboardEvent('keydown',{key:'d'}))
  assert(frozen.innerHTML===markup && !events,'不应产生动作或事件')
  const rect=frozen.getBoundingClientRect(),bounds=host.getBoundingClientRect()
  assert(rect.width>0 && rect.height>0 && rect.width<=bounds.width+1 && rect.height<=bounds.height+1,'组牌首帧截断')
  const result={engine:'deck',description:describeRules(plan),initialScreenMatched:true,liveEvents:events,
    width:Math.round(rect.width),height:Math.round(rect.height),palette:frozen.dataset.palette}
  host.style.width=Math.floor(w*.7)+'px'
  await until(()=>frozen.getBoundingClientRect().width<=Math.floor(w*.7)+1)
  host.style.width=w+'px'
  host.style.height='auto'
  await until(()=>frozen.offsetWidth===Math.max(360,w) && host.offsetHeight>h)
  assert(Math.abs(host.getBoundingClientRect().height-frozen.getBoundingClientRect().height)<=1,'自动高度未沿用原生组牌布局')
  result.autoHeight=host.offsetHeight
  cleanup()
  assert(!events&&!shadow.childElementCount,'组牌销毁后残留')
  session.destroy()
  live.remove()
  host.remove()
  return result
}

async function lifecycle([first,second,deck]) {
  const ro=window.ResizeObserver,on=window.addEventListener,off=window.removeEventListener
  const observed=new Set(),handlers=new Set()
  window.ResizeObserver=class extends ro {
    observe(...args){observed.add(this);super.observe(...args)}
    disconnect(){observed.delete(this);super.disconnect()}
  }
  window.addEventListener=function(type,fn,...args){if(type==='resize')handlers.add(fn);on.call(this,type,fn,...args)}
  window.removeEventListener=function(type,fn,...args){if(type==='resize')handlers.delete(fn);off.call(this,type,fn,...args)}
  const host=add(main,'figure','display:none;width:314px')
  const note=add(host,'figcaption','position:absolute')
  let events=0
  host.addEventListener('zc:state',()=>events++)
  const sizeOf=el=>[el.width,el.height]
  try {
    const end1=mountFrame(host,first)
    const canvas=host.querySelector('canvas')
    const dpr=Math.min(2,devicePixelRatio)
    host.style.display='block'
    await until(()=>canvas.width===Math.round(314*dpr))
    const auto=sizeOf(canvas)
    assert(Math.abs(canvas.clientHeight-314*9/16)<=1,'自动高度未生效')
    host.style.cssText='width:300px;height:238px'
    await until(()=>canvas.height===Math.round(238*dpr))
    const resized=sizeOf(canvas)
    const end2=mountFrame(host,second)
    end1()
    assert(host.querySelectorAll('canvas').length===1 && canvas.width===1,'旧清理函数误删新预览')
    assert(host.firstChild===note,'宿主内容被修改')
    assert(observed.size===1 && handlers.size===1,'重复监听')
    for(let i=0;i<12;i++)mountFrame(host,[first,second,deck][i%3])
    end2()
    assert(host.firstChild===note && host.childElementCount===2,'容器重挂失败')
    const end3=mountFrame(host,{...first,playable:false})
    assert(!host.querySelector('canvas') && host.textContent.includes('还不能试玩'),'无效版本残留旧画面')
    end3();end3()
    window.dispatchEvent(new Event('resize'))
    await delay(70)
    assert(observed.size===0 && handlers.size===0 && host.childElementCount===1 && !events,'清理不完整')
    return {auto,resized,events,observers:observed.size,resizeHandlers:handlers.size}
  } finally {
    window.ResizeObserver=ro
    window.addEventListener=on
    window.removeEventListener=off
    host.remove()
  }
}

const cleanups=[]
async function sheet(plans,compact) {
  for(const stop of cleanups.splice(0))stop()
  main.replaceChildren()
  const header=add(main,'header')
  add(header,'h1').textContent='试玩首帧 · 当前版本'
  add(header,'small').textContent='内部合成演练　/　静态画面'
  const section=add(main,'section','align-items:start')
  const labels=['航线 · 第 1 版','航线 · 第 2 版','航线 · 切换霓虹','配货 · 薄荷','晶石 · 暮色','组牌 · 霓虹']
  const show=compact?[0,1,5]:[0,1,2,3,4,5]
  for(const i of show) {
    const card=add(section,'article')
    add(card,'h2').textContent=labels[i]
    const target=add(card,'figure')
    cleanups.push(mountFrame(target,plans[i]))
    add(card,'p').textContent=describeRules(plans[i])
  }
  const deck=section.querySelector('[data-actual-frame=deck]')
  await until(()=>deck.shadowRoot.querySelector('.zd-game').style.visibility==='visible')
  await delay(120)
  assert(document.documentElement.scrollWidth<=innerWidth,'证据页水平溢出')
  return document.documentElement.scrollHeight
}

window.checks={compare,timing,checkDeck,lifecycle,sheet}
