import {browser} from './host.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const file=p=>new URL('../evidence/'+p,import.meta.url)
const rows=JSON.parse(await readFile(file('tapes.json'),'utf8'))
const clock=()=>{
  let next=0,time=2000,map=new Map()
  window.requestAnimationFrame=fn=>{map.set(++next,fn);return next}
  window.cancelAnimationFrame=id=>map.delete(id)
  Object.defineProperty(performance,'now',{value:()=>time})
  window.advance=frames=>{
    time+=1000*frames/60
    const q=map;map=new Map()
    for(const fn of q.values())fn(time)
  }
}
function input(engine,mode,budget){
  const row=records[engine][mode]
  const $=sel=>document.querySelector(sel)
  const tap=sel=>$(sel).click()
  $('#challenge').checked=budget
  tap('[data-engine='+engine+']')
  tap('[data-start]')
  let current=0
  const codes=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space']
  function send(key){
    codes.forEach((code,i)=>{
      if((current^key)&1<<i)window.dispatchEvent(new KeyboardEvent(key&1<<i?'keydown':'keyup',{code,bubbles:true,cancelable:true}))
    })
    current=key
  }
  for(const [v,count] of row.tape){
    send(v)
    for(let n=count;n>0;n-=5)window.advance(Math.min(n,5))
  }
  send(0)
  const info={score:$('[data-score]').textContent,status:$('.zcplay').dataset.state,
    goal:$('.zc-goal')?.textContent||'',caption:$('.zccurtain strong').textContent}
  tap('[data-reset]')
  info.reset=$('[data-score]').textContent
  info.after=$('.zc-goal')?.textContent||''
  return info
}
await browser(async({js,call})=>{
  await call('Page.addScriptToEvaluateOnNewDocument',{source:'('+clock.toString()+')()'})
  const shape=(width,height,mobile)=>call('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:1})
  await shape(1180,1030,false)
  await call('Page.navigate',{url:file('play.html').href})
  for(let i=0;i<50&&!await js('!!document.querySelector("[data-start]")');i++)await new Promise(r=>setTimeout(r,60))
  const click=sel=>js('document.querySelector('+JSON.stringify(sel)+').click()')
  const shot=async label=>{
    if(!process.argv.includes('--record'))return
    const result=await call('Page.captureScreenshot')
    await writeFile(file(label+'.png'),Buffer.from(result.data,'base64'),{flag:'wx'})
  }
  for(const [id,row] of Object.entries(rows)){
    for(const [plan,budget] of [['original',false],['original',true],['save',true]]){
      const info=await js('('+input.toString()+')("'+id+'","'+plan+'",'+budget+')')
      const want=row[plan]
      assert.equal(info.status,budget?want.status:want.base)
      assert.equal(info.score,'5 / 5');assert.equal(info.reset,'0 / 5')
      if(budget){
        assert.ok(info.after.includes('余 '+want.limit+' 格'))
        if(want.status==='lost')assert.ok(info.caption.includes('超出 '+(want.spent-want.limit)+' 格'))
        else assert.ok(info.goal.includes('预算达成'))
      }else assert.equal(info.goal,'')
    }
    console.log(id,'普通 / 超支 / 节省 三次完整结算已核对')
  }
  await click('[data-view=replay]')
  for(const [id,row] of Object.entries(rows)){
    await click('[data-engine='+id+']')
    assert.equal(await js('+document.querySelector("#range").value'),row.original.firstOver.tick)
    await click('#zero');await click('#go');await js('advance(4)');await click('#go')
    assert.ok(await js('+document.querySelector("#range").value>0'))
    await click('#end')
    for(const [i,name] of ['original','save'].entries()){
      const r=row[name]
      const text=await js('document.querySelector("#ledger'+i+'").textContent')
      assert.ok(text.includes(r.spent+'/'+r.limit+' 格'))
    }
    if(id==='settle')await shot('desktop')
  }
  await shape(352,960,true)
  await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:3})
  await click('[data-view=play]')
  const tap=async(sel,x,y)=>{
    const point=await js('(()=>{const r=document.querySelector('+JSON.stringify(sel)+').getBoundingClientRect();return {x:r.left+r.width*'+(x===undefined?.5:x/960)+',y:r.top+r.height*'+(y===undefined?.5:y/540)+'}})()')
    await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]})
    await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }
  for(const id of Object.keys(rows)){
    await click('[data-engine='+id+']')
    assert.ok(await js('document.documentElement.scrollWidth<=innerWidth'))
    await click('[data-start]')
    const advance=n=>js('for(let t=0;t<'+n+';t+=4)advance(4)')
    if(id==='workshop'){
      await tap('canvas',130,389);await advance(24)
      await tap('canvas',362,397);await advance(32)
    }else if(id==='settle'){
      await tap('canvas',338,296);await advance(32)
      await tap('canvas',815,252);await advance(28)
    }else{
      await tap('canvas',157,230);await advance(36)
    }
    const budget=await js('document.querySelector(".zc-goal").textContent')
    const used=id==='workshop'?2:1
    console.log(id,budget)
    assert.ok(budget.includes('余 '+(rows[id].save.limit-used)+' 格'))
    if(id==='dispatch')await shot('mobile')
    await click('[data-pause]')
    assert.equal(await js('document.querySelector(".zcplay").dataset.state'),'paused')
    await click('[data-reset]')
    assert.ok((await js('document.querySelector(".zc-goal").textContent')).includes('余 '+rows[id].save.limit+' 格'))
  }
  console.log('352px 直点记账、暂停、重置 3/3')
})
