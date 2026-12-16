// Additional pass without locator auto-scroll. Keep only the visible part of the game.
import {writeFile} from 'node:fs/promises'
import {geometry} from './measure.mjs'

export async function inline({p,entry,tap,wait,hash,out,touch}){
  const read=()=>p.evaluate(geometry),by=(s,key)=>s.items.find(i=>i.key===key)
  const center=async b=>{await tap(b.x+b.w/2,b.y+b.h/2);await wait()}
  const capture=async name=>{
    const s=await read()
    const b=s.player,x=Math.max(0,Math.ceil(b.x)),y=Math.max(0,Math.ceil(b.y))
    const clip={x,y,width:Math.floor(Math.min(s.viewport.w,b.x+b.w)-x),
      height:Math.floor(Math.min(s.viewport.h,b.y+b.h)-y)}
    if(clip.width>1&&clip.height>1){
      const frame=entry.engine+'-'+entry.width+'-'+name+'.png'
      const bytes=await p.screenshot({clip})
      await writeFile(new URL(frame,out),bytes)
      Object.assign(s,{frame,clip,time:new Date().toISOString(),hash:hash(bytes)})
    }
    entry[name]=s
    return s
  }
  const session=await p.context().newCDPSession(p)
  entry.swipes=[]
  async function scroll(s,amount){
    const {h,w}=s.viewport
    const x=Math.round(w*.42),y=Math.round(h-13)
    const point=k=>[{x,y:y-Math.round(amount*k)}]
    const send=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
    await send('touchStart',point(0))
    for(let j=1;j<=9;j++){
      await send('touchMove',point(j/9))
      await p.waitForTimeout(16)
    }
    await p.waitForTimeout(95)
    await send('touchEnd',[])
    await p.waitForTimeout(180)
    const next=await read()
    entry.swipes.push({state:s.status,from:s.scroll,to:next.scroll,amount,contact:[x,y],marker:next.marker})
    return next
  }
  let s=await capture('opening')
  for(let i=0;i<3&&touch&&by(s,'start').onScreen<99.9;i++){
    const b=by(s,'start')
    s=await scroll(s,Math.min(s.viewport.h-53,b.y+b.h-s.viewport.h+64))
  }
  s=await capture('front')
  if(!by(s,'start').hits)throw Error('Start not reached using ordinary swipes')
  await center(by(s,'start'))
  s=await capture('running')
  if(s.status!=='playing')throw Error('Did not start')
  if(touch){
    for(let i=0;i<2&&by(s,'action').onScreen<99.9;i++){
      const b=by(s,'action')
      s=await scroll(s,Math.min(s.viewport.h-53,b.y+b.h-s.viewport.h+56))
    }
  }else{
    await p.mouse.wheel(0,Math.max(0,Math.ceil(s.player.y+s.player.h-s.viewport.h)))
    await p.waitForTimeout(180)
    s=await read()
  }
  if(touch&&by(s,'action')?.hits){
    await center(by(s,'action'))
    await p.waitForTimeout(310)
  }
  s=await capture('reachable')
  if(!by(s,'full').hits)throw Error('Fullscreen out of reach')
  await center(by(s,'full'))
  await p.waitForFunction(()=>!!document.fullscreenElement||document.querySelector('.zcplay.zcmobile'),null,{timeout:2400})
  await wait()
  s=await capture('expanded')
  await center(by(s,'full'))
  await wait()
  const final=await read()
  entry.returned={fullscreen:final.fullscreen,scroll:final.scroll,status:final.status}
  await session.detach()
}
