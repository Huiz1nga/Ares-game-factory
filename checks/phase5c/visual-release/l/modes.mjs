import {open} from './flows.mjs'
import assert from 'node:assert/strict'
const [id,kind='answers']=process.argv.slice(2)
const io=await open(id,{width:kind==='share'?280:320,height:568})
const {p,step,action,show,fresh,ready,play,compare,choose,record,snap,download,finish,wait}=io
const widths=[[280,560],[320,568],[390,844],[667,375]]
const layout=async(sel,title,shots=[])=>{
  const rows=[]
  for(const [width,height] of widths){
    await p.setViewportSize({width,height})
    await wait()
    await p.locator(sel).first().evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
    await wait()
    const data=await p.evaluate(sel=>{
      const el=document.querySelector(sel)
      const buttons=[...el.querySelectorAll('button,a,summary')].filter(b=>b.getClientRects().length)
      const box=b=>{
        const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
        return {text:b.innerText.slice(0,30),w:Math.round(r.width),h:Math.round(r.height),center:b.contains(document.elementFromPoint(x,y)),x:Math.round(r.x),over:b.scrollWidth-b.clientWidth}
      }
      return {page:document.documentElement.scrollWidth-innerWidth,extra:el.scrollWidth-el.clientWidth,
        buttons:buttons.map(box),theme:document.documentElement.dataset.theme||'dark'}
    },sel)
    rows.push({width,height,...data})
    if(shots.includes(width))await snap(title+width)
  }
  record.views[title]=rows
  await p.setViewportSize({width:320,height:568})
}
const game=async()=>{
  const c=await p.locator('.zcplay canvas').first().evaluate(el=>{
    const r=el.getBoundingClientRect()
    return {canvas:[el.width,el.height],width:r.width,height:r.height}
  })
  assert.equal(c.canvas[0]/c.canvas[1],16/9)
  assert.ok(Math.abs(c.height-c.width*9/16)<1)
  record.canvases.push(c)
}
await finish(async()=>{
  record.views={};record.canvases=[]
  await fresh()
  if(kind==='answers'){
    await action('.cta a.solid','/studio/forge/')
    const titles=['英雄联盟','极限竞速 6','卡坦岛宇宙']
    for(const name of titles)await choose(name)
    record.answers=[]
    for(let i=0;i<3;i++){
      await show('#player [data-answer]')
      if(!i)await layout('.missing','questions',[280,390])
      const b=p.locator('#player [data-answer]').first()
      record.answers.push(await b.innerText())
      await action('#player [data-answer]')
    }
    const chosen=await step('answered')
    assert.deepEqual(chosen.roles,titles)
    await game()
    for(let i=0;i<3;i++){
      await action('[data-edit-trait="'+i+'"]')
      await show('#trait-list button')
      const options=await p.locator('#trait-list button').allInnerTexts()
      const current=await p.locator('#trait-list [aria-pressed=true]').allInnerTexts()
      record.views['marked'+i]={options:options.length,current}
      await layout('#trait','edit'+i,i===1?[320,667]:[])
      await action('#trait-list button[aria-pressed=false]')
      await ready()
      await action('#undo')
      await ready()
    }
    await play('active')
    const file=JSON.parse(await download('#json','custom','json'))
    record.picks=file.options.picks
  }else if(kind==='share'){
    await action('a.inspire','/studio/highlights/')
    await show('#remix')
    await action('#remix','/studio/forge/')
    await ready()
    await action('[data-quick=world]')
    await ready()
    await game()
    await layout('#remix-panel','share',[280,390])
    await layout('header nav','nav',[320])
    await action('#keep')
    await download('#portable','share')
    await action('[data-independent]')
    await ready()
    await action('#theme')
    await layout('.bottom','normal',[280,320])
    await layout('.tools','tools',[280])
    await download('#html','standalone')
    await game()
    await play('normalPlay')
  }else if(kind==='player'){
    await action('nav a[href="/studio/forge/"]','/studio/forge/')
    await ready()
    await action('[data-preset=deck]')
    await ready()
    await action('#challenge')
    await ready()
    await show('.zc-goal')
    record.full=[]
    for(const [width,height] of [[320,568],[390,844],[667,375],[844,390]]){
      await p.setViewportSize({width,height})
      await wait(250)
      await game()
      const x=await compare('pair'+width,width===320||width===667)
      assert.ok(x.preview.after.progress>x.preview.before.progress)
      await action('.zcplay [data-full]')
      await p.waitForFunction(()=>document.fullscreenElement||document.querySelector('.zcplay.zcmobile'))
      await wait()
      await game()
      const full=await p.evaluate(()=>{
        const q=s=>document.querySelector('.zcplay '+s)
        return ['[data-full]','[data-start]','.zc-goal','canvas'].map(k=>{
          const el=q(k),r=el.getBoundingClientRect()
          return {k,inside:r.left>=-.2&&r.top>=-.2&&r.right<=innerWidth+.2&&r.bottom<=innerHeight+.2,
            hit:el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),text:el.innerText}
        })
      })
      record.full.push({width,height,full})
      if(width===667)await snap('goal667')
      if(width===844)await play('landscape')
      await action('.zcplay [data-full]')
      await p.waitForFunction(()=>!document.fullscreenElement&&!document.querySelector('.zcplay.zcmobile'))
    }
  }
  for(const [key,group] of Object.entries(record.views))if(Array.isArray(group))console.log(key,group.map(r=>[r.width,r.page,r.extra,r.buttons.filter(b=>b.over>1).length]))
})
