import {browser} from './host.mjs'
import {writeFileSync} from 'node:fs'
import {sampleFor} from '../samples.mjs'
import assert from 'node:assert/strict'
import {kinds,config,exercise} from './cases.mjs'
const path=s=>new URL('../samples/'+s,import.meta.url)
function clock(){
  let id=0,t=1000,next=new Map()
  window.tones=0
  const original=AudioContext.prototype.createOscillator
  AudioContext.prototype.createOscillator=function(...args){window.tones++;return original.apply(this,args)}
  Object.defineProperty(performance,'now',{value:()=>t})
  window.requestAnimationFrame=cb=>{next.set(++id,cb);return id}
  window.cancelAnimationFrame=index=>next.delete(index)
  window.advance=n=>{
    for(let j=0;j<n;j+=5){
      const step=Math.min(5,n-j)
      t+=1000*step/60
      const q=next
      next=new Map()
      for(const cb of q.values())cb(t)
    }
  }
  window.info=()=>{
    const find=q=>document.querySelector(q)
    return {goal:find('.zc-goal').textContent,ok:find('.zc-goal').hasAttribute('data-met'),
      hint:find('[data-hint]').textContent,title:find('strong').textContent,
      state:find('.zcplay').dataset.state,score:find('[data-score]').textContent,
      audio:find('[data-audio]').getAttribute('aria-pressed'),tones:window.tones,
      overflow:document.documentElement.scrollWidth>innerWidth}
  }
}
function keyboard(runs){
  const codes=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space']
  let held=0
  function send(value){
    codes.forEach((code,i)=>{
      if((held^value)&1<<i)window.dispatchEvent(new KeyboardEvent(value&1<<i?'keydown':'keyup',{code,bubbles:true,cancelable:true}))
    })
    held=value
  }
  for(const [m,n] of runs){send(m);advance(n)}
  send(0)
  return info()
}
const live=process.argv.includes('--live'),evidence=process.argv.includes('--record'),rows=[]
await browser(async({js,call})=>{
  await call('Page.addScriptToEvaluateOnNewDocument',{source:'('+clock.toString()+')()'})
  const shot=async key=>{
    if(!evidence||live)return
    const result=await call('Page.captureScreenshot')
    writeFileSync(path(key+'.png'),Buffer.from(result.data,'base64'),{flag:'wx'})
  }
  const click=sel=>js('document.querySelector('+JSON.stringify(sel)+').click()')
  const wait=n=>js('advance('+n+')')
  const tap=async(x,y)=>{
    const point=await js('(()=>{const r=document.querySelector("canvas").getBoundingClientRect();return {x:r.x+r.width*'+x+'/960,y:r.y+r.height*'+y+'/540}})()')
    await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]})
    await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }
  for(const mobile of [false,true]){
    await call('Emulation.setDeviceMetricsOverride',{width:mobile?352:1120,height:mobile?780:940,mobile,deviceScaleFactor:1})
    if(mobile)await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:3})
    for(const engine of kinds){
      const href=live?'data:text/html;charset=utf-8;base64,'+Buffer.from(sampleFor(engine)).toString('base64'):path(engine+'.html').href
      await call('Page.navigate',{url:href})
      for(let i=0;i<90&&!await js('location.href.slice(-150)==='+JSON.stringify(href.slice(-150))+'&&!!document.querySelector("[data-start]")');i++)
        await new Promise(r=>setTimeout(r,40))
      const start=await js('info()')
      assert.equal(start.state,'ready');assert.equal(start.ok,false);assert.equal(start.overflow,false)
      await click('[data-audio]');await click('[data-start]')
      const pause=async()=>{
        await click('[data-pause]')
        const paused=await js('info()');assert.equal(paused.state,'paused')
        await wait(90)
        assert.deepEqual(await js('info()'),paused)
        await click('[data-start]')
      }
      const again=async()=>{
        await click('[data-reset]')
        const fresh=await js('info()')
        assert.equal(fresh.score,start.score)
        assert.equal(fresh.goal,start.goal)
        assert.equal(fresh.state,'playing')
      }
      const c=config(engine)
      for(const mistake of mobile?[false]:[false,true]){
        const times=[]
        const {taps,runs,end}=exercise(c,{mistake,inspect(s,before){times.push(Math.round(60*before.time))}})
        let actual
        if(!mobile){
          actual=await js('('+keyboard.toString()+')('+JSON.stringify(runs)+')')
        }else{
          let now=0
          for(let i=0;i<taps.length;i++){
            const [x,y,n]=taps[i]
            if(times[i]>now)await wait(times[i]-now)
            await tap(x,y);await wait(n)
            now=times[i]+n
            if(i===1){await pause();if(engine!=='story')await shot(engine+'-352')}
          }
          actual=await js('info()')
        }
        assert.equal(actual.state,end.status,JSON.stringify(actual))
        assert.equal(actual.score,end.score+' / '+c.target)
        assert.equal(actual.hint,end.hint)
        assert.equal(actual.ok,end.goal.complete)
        assert.ok(actual.goal.includes(end.goal.progress))
        if(end.status==='lost')assert.equal(actual.title,end.hint)
        assert.equal(actual.audio,'true');assert.ok(actual.tones>1)
        assert.ok(!actual.overflow)
        rows.push({engine,mobile,mistake,actual})
        if(!mobile&&engine==='settle'&&mistake)await shot('settle-over')
        await again()
      }
      if(engine==='story'&&mobile){
        // 连续选择同一个人，用公开身份找卡片位置。锁住第三次，再换人。
        const {make,controls}=await import('./cases.mjs')
        const q=controls(c,make(c))
        async function choose(i){
          q.card(i);const [x,y,n]=q.taps.at(-1)
          await tap(x,y);await wait(n)
        }
        for(let i=0;i<3;i++){
          await choose(q.read().options.findIndex(o=>o.actor===0))
          if(i<2)await choose(1)
        }
        const locked=await js('info()')
        assert.match(locked.hint,/缺券/);assert.match(locked.goal,/补券/)
        assert.equal(locked.score,'2 / 5')
        await shot('story-352')
        await choose(q.read().options.findIndex(o=>o.actor===1));await choose(1)
        const after=await js('info()')
        assert.equal(after.score,'3 / 5');assert.match(after.goal,/余 1 券/)
        rows.push({engine,mobile,locked,after})
        await again()
      }
      await click('[data-audio]')
      assert.equal((await js('info()')).audio,'false')
      console.log(engine,mobile?'触点':'按键',rows.filter(r=>r.engine===engine&&r.mobile===mobile).map(r=>r.actual?.state||'锁定再换人').join(' / '))
    }
  }
})
if(evidence)writeFileSync(path(live?'browser-live.json':'browser.json'),JSON.stringify(rows,null,2)+'\n',{flag:'wx'})
