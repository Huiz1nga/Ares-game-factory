// 原生 file: 页面。模拟钟仅调度公用播放器的 RAF，场景仍逐帧推进，无场景写入口。
import {browser} from './host.mjs'
import {writeFileSync,readFileSync} from 'node:fs'
import {sampleFor,sample} from '../samples.mjs'
import {run,patterns,sample as tapeConfig} from './replay.mjs'
import assert from 'node:assert/strict'
const path=s=>new URL('../samples/'+s,import.meta.url)
function clock(){
  let id=0,t=1000,next=new Map()
  Object.defineProperty(performance,'now',{value:()=>t})
  window.requestAnimationFrame=cb=>{next.set(++id,cb);return id}
  window.cancelAnimationFrame=index=>next.delete(index)
  window.advance=n=>{
    for(let j=0;j<n;j+=5){
      const size=Math.min(5,n-j)
      t+=1000*size/60
      const callbacks=next
      next=new Map()
      for(const cb of callbacks.values())cb(t)
    }
  }
  window.info=()=>{
    const find=q=>document.querySelector(q)
    return {hint:find('[data-hint]').textContent,title:find('strong').textContent,
      state:find('.zcplay').dataset.state,score:find('[data-score]').textContent,
      overflow:document.documentElement.scrollWidth>innerWidth,canvas:find('canvas').clientWidth,
      audio:find('[data-audio]').getAttribute('aria-pressed')}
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
const live=process.argv.includes('--live'),record=process.argv.includes('--record'),rows=[]
await browser(async({js,call})=>{
  await call('Page.addScriptToEvaluateOnNewDocument',{source:'('+clock.toString()+')()'})
  const shot=async key=>{
    if(!record&&!live)return
    const result=await call('Page.captureScreenshot')
    const target=live?new URL('tmp/'+key+'.png',import.meta.url):path(key+'.png')
    writeFileSync(target,Buffer.from(result.data,'base64'),{flag:live?'w':'wx'})
  }
  const click=sel=>js('document.querySelector('+JSON.stringify(sel)+').click()')
  const advance=n=>js('advance('+n+')')
  const tap=async(x,y)=>{
    const point=await js('(()=>{const r=document.querySelector("canvas").getBoundingClientRect();return {x:r.x+r.width*'+x+'/960,y:r.y+r.height*'+y+'/540}})()')
    await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]})
    await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }
  for(const mobile of [false,true]){
    await call('Emulation.setDeviceMetricsOverride',{width:mobile?352:1120,height:mobile?700:890,mobile,deviceScaleFactor:1})
    if(mobile)await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:3})
    for(const pattern of patterns){
      const href=live?'data:text/html;charset=utf-8;base64,'+Buffer.from(sampleFor(pattern)).toString('base64'):path(pattern+'.html').href
      await call('Page.navigate',{url:href})
      for(let i=0;i<90&&!await js('location.href.slice(-150)==='+JSON.stringify(href.slice(-150))+'&&!!document.querySelector("[data-start]")');i++)
        await new Promise(r=>setTimeout(r,40))
      const start=await js('info()')
      assert.equal(start.state,'ready');assert.equal(start.overflow,false)
      await click('[data-audio]');await click('[data-start]')
      assert.equal((await js('info()')).audio,'true')
      if(mobile)assert.ok(await js('[...document.querySelectorAll("[data-key]")].every(b=>b.clientWidth>=44&&b.clientHeight>=44)'))
      const pause=async()=>{
        await click('[data-pause]')
        const paused=await js('info()');assert.equal(paused.state,'paused')
        await advance(90)
        assert.deepEqual(await js('info()'),paused)
        await click('[data-start]')
      }
      const again=async()=>{
        await click('[data-reset]')
        const fresh=await js('info()')
        assert.equal(fresh.score,start.score);assert.equal(fresh.hint,start.hint)
        assert.equal(fresh.state,'playing')
      }
      const c=sample(pattern)
      assert.deepEqual(c,tapeConfig(pattern))
      await advance(35);await pause();await again()
      if(!mobile){
        const t=({sweep:34,switch:65,pulse:29})[pattern]
        const {runs}=run(c)
        let left=t
        const first=[]
        for(const [m,n] of runs){first.push([m,Math.min(n,left)]);left-=n;if(left<=0)break}
        await js('('+keyboard.toString()+')('+JSON.stringify(first)+')')
        await shot(pattern+'-desktop')
        await again()
      }
      for(const mistake of [true,false]){
        const {taps,runs,end}=run(c,{mistake,touch:mobile})
        let actual
        if(mobile){
          let now=0
          for(const [tick,x,y] of taps){
            await advance(tick-now);now=tick
            if(!mistake&&tick===taps[1][0])await shot(pattern+'-phone')
            await tap(x,y)
          }
          await advance(end.tick-now)
          actual=await js('info()')
        }else actual=await js('('+keyboard.toString()+')('+JSON.stringify(runs)+')')
        const row={pattern,mobile,steps:end.tick,taps:taps.length,...actual}
        console.log(row)
        assert.equal(actual.state,end.status)
        assert.equal(actual.score,end.score+' / '+end.target)
        assert.equal(actual.hint,end.hint)
        assert.equal(actual.overflow,false)
        rows.push(row)
        await again()
      }
    }
  }
})
assert.equal(rows.length,12)
if(record&&!live)writeFileSync(path('browser.json'),JSON.stringify(rows,null,2)+'\n',{flag:'wx'})
if(!live)assert.deepEqual(JSON.parse(readFileSync(path('browser.json'),'utf8')),rows)
