// 从正式“换我选”进入。只在独立浏览器里喂键盘事件与稳定的 60 Hz 时钟。
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {dir,isolated} from './browser.mjs'
import {chapters} from './timeline.mjs'
import {all,expand,hash,sha,raw} from './sources.mjs'
import {readRecipe} from '../../forge/all.mjs'
import {fromParams} from '../model.mjs'
const save=process.argv.includes('--record')
const rows=await all()
const output=new URL('./return.json',import.meta.url)
const log=[]
if(save)mkdirSync(join(dir,'raw'),{recursive:true})
const png=data=>Buffer.from(data.split(',')[1],'base64')
const launch=()=>{
  const $=s=>document.querySelector(s)
  const active=!!$('#crossroads[open] #try-path:enabled')
  const view={active,title:$('#branch-title').textContent,choices:[...document.querySelectorAll('.branches button b')].map(b=>b.textContent.slice(2)),
    button:$('#try-path').textContent,remix:$('#remix').getAttribute('href')}
  $('#try-path').click()
  return view
}
const start=()=>{
  const $=s=>document.querySelector(s)
  const ui={title:$('#play-title').textContent,tick:Number($('#stage').dataset.tick),goal:$('#goal').textContent,
    play:$('#stage [data-start]').textContent,edit:$('#after').textContent,remix:$('#after').getAttribute('href')}
  const canvas=$('#stage canvas')
  if(canvas.width!==960||canvas.height!==540)throw Error('原画布尺寸变化')
  const pending=new Map()
  let clock=0,index=0,last=0,step=0,score=parseInt($('#stage [data-score]').textContent)
  const events=[]
  window.requestAnimationFrame=fn=>{pending.set(++index,fn);return index}
  window.cancelAnimationFrame=id=>pending.delete(id)
  Object.defineProperty(performance,'now',{value:()=>clock})
  $('#stage [data-start]').click()
  window.capturePair=masks=>{
    for(const m of masks){
      for(const [i,code] of ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].entries()){
        if((m^last)&(1<<i))window.dispatchEvent(new KeyboardEvent(m&(1<<i)?'keydown':'keyup',{code,bubbles:true,cancelable:true}))
      }
      last=m
      clock=++step*1000/60
      const list=[...pending.values()]
      pending.clear()
      for(const fn of list)fn(clock)
      if($('#stage .zcplay').dataset.state!=='playing')throw Error('播放中断 '+step)
      const now=parseInt($('#stage [data-score]').textContent)
      if(score!==now){score=now;events.push([step,score])}
    }
    return {step,frame:canvas.toDataURL(),events}
  }
  return ui
}
const editor=()=>{
  const h=JSON.parse(localStorage.getItem('zaochang.studio.v1.forge'))
  return h.entries[h.cursor]
}
await isolated(async({go,wait,evaluate,product})=>{
  for(const [i,row] of rows.entries()){
    const c=chapters[i],takes=[],starts=[]
    let ui
    for(const {route,count} of c.spans){
      await go(row.href)
      await wait(()=>document.querySelector('#crossroads[open] #try-path:enabled'))
      const entry=await evaluate(launch)
      assert.deepEqual(entry,{active:true,title:row.prompt,choices:row.choices,button:'从这个时刻接手',remix:row.remix})
      await wait(()=>document.querySelector('#playbox[open] #stage [data-start]'))
      ui=await evaluate(start)
      assert.equal(ui.title,row.title)
      assert.equal(ui.remix,row.remix)
      assert.equal(ui.tick,c.tick)
      assert.equal(ui.play,'接手游戏')
      assert.ok(ui.edit.startsWith('做我的版本'))
      assert.ok(ui.goal.startsWith('已接到 '+row.score+' / '))
      const take=row.takes[route],masks=expand(take.runs),hashes=[]
      let last
      for(let f=0;f<count;f++){
        const input=f?masks.slice(f*2-2,f*2):[]
        last=await evaluate(m=>window.capturePair(m),input)
        assert.equal(last.step,f*2)
        const b=png(last.frame),file=raw(row.id,route,f)
        if(save)writeFileSync(file,b)
        else assert.equal(sha(readFileSync(file)),sha(b),row.id+' '+route+' 帧 '+f)
        hashes.push(sha(b))
      }
      assert.deepEqual(last.events,take.events)
      assert.ok(new Set(hashes).size>=8)
      starts.push(hashes[0])
      takes.push({route,count,rawHash:hash(hashes),events:last.events,first:hashes[0],last:hashes.at(-1)})
      console.log(row.id,route,'接手',c.tick,count,'帧',last.events)
    }
    assert.equal(new Set(starts).size,1)
    const {recipe,postId}=fromParams(new URL(row.remix,'http://127.0.0.1').searchParams)
    assert.equal(postId,row.id)
    assert.deepEqual(readRecipe(recipe).config,row.source.config)
    await evaluate(()=>document.querySelector('#after').click())
    const ready=()=>document.querySelector('#player .zcplay[data-state=ready]')&&document.querySelector('#route:enabled')
    await wait(()=>location.pathname==='/studio/forge/'&&document.querySelector('#player .zcplay[data-state=ready]')&&document.querySelector('#route:enabled'))
    const before=await evaluate(editor)
    assert.equal(before.clip,row.id)
    assert.deepEqual(before.ids,recipe.ids)
    const config=s=>readRecipe({version:1,ids:s.ids,options:s.options}).config
    assert.deepEqual(config(before),row.source.config)
    await evaluate(()=>document.querySelector('#route').click())
    await wait(ready)
    const after=await evaluate(editor)
    assert.deepEqual(config(after),{...row.source.config,seed:row.source.config.seed+1})
    await evaluate(()=>document.querySelector('#undo').click())
    await wait(ready)
    assert.deepEqual(await evaluate(editor),before)
    log.push({id:row.id,title:row.title,from:c.startSeconds,until:c.returnUntil,href:row.href,button:'从这个时刻接手',
      prompt:row.prompt,frame:row.frame,tick:ui.tick,goal:ui.goal,choices:row.choices,takes,
      editor:{href:row.remix,label:ui.edit,mode:'原配方从开局制作，不继承接手状态',config:config(before),editedSeed:config(after).seed,undo:true}})
  }
  console.log(product,'通过',log.length,'组接手和改版')
})
if(save)writeFileSync(output,JSON.stringify(log,null,2)+'\n')
else assert.deepEqual(log,JSON.parse(readFileSync(output)))
