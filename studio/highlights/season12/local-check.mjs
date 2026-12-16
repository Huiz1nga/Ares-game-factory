// 打开本地 HTML，直接点击播放器的真实按钮，检查双路、触控、键盘和定点。
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {isolated} from './browser.mjs'
import {clips} from './manifest.mjs'
import {read,base,expand} from './choreography.mjs'
const result=[],screen={width:390,height:844}
const rows=read('./choices.json')
await isolated(async({open,request,evaluate,product})=>{
  await request('Emulation.setDeviceMetricsOverride',{...screen,mobile:true,deviceScaleFactor:1})
  await request('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2})
  async function wait(fn,arg,stage){
    for(let n=0;n<220;n++){
      const answer=await evaluate(fn,arg)
      if(answer)return answer
      await new Promise(resolve=>setTimeout(resolve,40))
    }
    throw Error('本地播放器等待超时 '+stage+' '+await evaluate(()=>document.querySelector('#note')?.textContent))
  }
  await open(clips[0].id)
  for(const [i,c] of clips.entries()){
    const q=rows[i]
    if(i)await evaluate(k=>document.querySelectorAll('nav button')[k].click(),i)
    const meta=await wait(id=>{
      const v=document.querySelector('video')
      if(!v||v.readyState<2||!v.currentSrc.endsWith('/'+id+'.mp4')||location.hash!=='#'+id)return
      return {size:[v.videoWidth,v.videoHeight],duration:v.duration,caption:document.querySelector('#caption').textContent,
        recipe:document.querySelector('#recipe').getAttribute('href'),overflow:document.documentElement.scrollWidth>innerWidth+1}
    },c.id,c.id)
    assert.deepEqual(meta.size,[1280,720])
    assert.ok(Math.abs(meta.duration-c.duration)<.001)
    assert.deepEqual([meta.caption,meta.recipe,meta.overflow],[c.caption,'./recipes/'+c.id+'.json',false])
    const difference=await evaluate(()=>[...document.querySelectorAll('#keys .hit,#keys .omit')].map(k=>[k.className,Number(k.dataset.tick)]))
    assert.deepEqual(difference,[['hit',q.decision.from],['omit',q.decision.from]])
    const played=await evaluate(async seconds=>{
      const v=document.querySelector('video')
      const ended=new Promise((resolve,reject)=>{
        const timeout=setTimeout(()=>reject(Error('未能完整播放')),22000)
        v.addEventListener('ended',()=>{clearTimeout(timeout);resolve()},{once:true})
      })
      await v.play()
      await ended
      const moved=v.playbackRate===1&&v.ended&&Math.abs(v.currentTime-v.duration)<.001&&v.played.length===1&&v.played.start(0)<.001&&v.played.end(0)>=v.duration-.001
      await new Promise(r=>{v.addEventListener('seeked',r,{once:true});v.currentTime=seconds})
      document.querySelector('#now').click()
      return [moved,+document.querySelector('canvas').dataset.tick]
    },c.hero.seek)
    assert.deepEqual(played,[true,c.hero.tick])
    const hand=await evaluate(()=>{
      document.querySelector('#try').click()
      const v=document.querySelector('canvas'),p=document.querySelector('.pad'),box=v.getBoundingClientRect()
      return [+v.dataset.tick,+v.dataset.score,v.dataset.status,v.dataset.mode,p.getBoundingClientRect().top>=box.bottom-1,
        document.documentElement.scrollWidth<=innerWidth+1]
    })
    assert.deepEqual(hand,[c.handoff.tick,q.before.score,'playing','live',true,true])
    if(process.argv.includes('--record')){
      const capture=await request('Page.captureScreenshot',{format:'jpeg',quality:92})
      writeFileSync(base('./mobile-'+c.id+'.jpg'),Buffer.from(capture.data,'base64'))
    }
    const mask=expand(q.afterRuns).find(Boolean),bit=mask&-mask
    const point=await evaluate(bit=>{
      const b=document.querySelector('[data-bit="'+bit+'"]')
      b.scrollIntoView({block:'center',behavior:'instant'})
      const r=b.getBoundingClientRect()
      return {x:r.x+r.width/2,y:r.y+r.height/2}
    },bit)
    await request('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]})
    await wait(t=>+document.querySelector('canvas').dataset.tick>t,c.handoff.tick,c.id+' 触控')
    await request('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    const outcomes=[]
    for(const [button,expected,label] of [['main',q.after,c.result],['other',q.alternate,c.alternative]]){
      await evaluate(button=>document.querySelector('#'+button).click(),button)
      const r=await wait(()=>{
        const d=document.querySelector('canvas').dataset
        if(d.done==='yes')return [+d.tick,+d.score,d.status,document.querySelector('#note').textContent]
      },null,c.id+' '+button)
      assert.deepEqual(r,[expected.tick,expected.score,expected.status,label])
      const carry=await evaluate(()=>{
        const b=document.querySelector('#carry'),cv=document.querySelector('canvas')
        const keyCount=document.querySelectorAll('#keys .active kbd.past').length
        if(b.hidden)return [false,+cv.dataset.tick,keyCount]
        b.click()
        return [cv.dataset.mode==='live'&&cv.dataset.done==='no'&&!document.querySelector('.pad').hidden,+cv.dataset.tick,keyCount]
      })
      assert.deepEqual(carry,[expected.status==='playing',expected.tick,(button==='main'?q.afterRuns:q.alternateRuns).reduce((count,[m,n],k,r)=>{
        const t=c.handoff.tick+r.slice(0,k).reduce((sum,t)=>sum+t[1],0)
        const split=q.decision.from-t-1
        if(split>0&&split<n)return count+1+Number(Boolean(m||!k&&split>=30))
        return count+Number(Boolean(m||!k&&n>=30||split===0))
      },0)])
      if(carry[0]){
        await request('Input.dispatchKeyEvent',{type:'keyDown',code:'ArrowRight',key:'ArrowRight',windowsVirtualKeyCode:39})
        await wait(t=>+document.querySelector('canvas').dataset.tick>t,expected.tick,c.id+' 分支续玩')
        await request('Input.dispatchKeyEvent',{type:'keyUp',code:'ArrowRight',key:'ArrowRight',windowsVirtualKeyCode:39})
      }
      outcomes.push({done:r,continue:carry[0],shown:carry[2]})
    }
    const zero=await evaluate(()=>{document.querySelector('#reset').click();return +document.querySelector('canvas').dataset.tick})
    assert.equal(zero,0)
    await request('Input.dispatchKeyEvent',{type:'keyDown',code:'Space',key:' ',windowsVirtualKeyCode:32})
    await wait(()=>+document.querySelector('canvas').dataset.tick>0,null,c.id+' 键盘')
    await request('Input.dispatchKeyEvent',{type:'keyUp',code:'Space',key:' ',windowsVirtualKeyCode:32})
    result.push({id:c.id,watch:true,endedAtNormalSpeed:true,highlight:q.decision.from,hero:played[1],handoff:hand[0],touch:true,keyboard:true,reset:true,
      overflow:meta.overflow,controlsOutsideFrame:hand[4],outcomes})
    console.log(c.id,'原片与双路、定点、触控、键盘通过')
  }
  if(process.argv.includes('--record'))writeFileSync(base('./local.json'),JSON.stringify({product,screen,deviceTest:false,result},null,2)+'\n')
  else assert.deepEqual(result,read('./local.json').result)
})
