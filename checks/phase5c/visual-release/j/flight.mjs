// Use only the changing words shown to the player. No scene state or fixed route.
import {openSession} from './session.mjs'
const [prior,label]=process.argv.slice(2)
const {p,action,extract,record,wait,portable,finish,snap}=await openSession(label,{offline:true})
await finish(async()=>{
  await portable(prior,'play')
  const cdp=await p.context().newCDPSession(p)
  await action('[data-start]')
  const started=Date.now()
  const read=()=>p.evaluate(()=>{
    const s=document.querySelector('.zcplay')
    const point=b=>{const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}}
    const pads=Object.fromEntries([...s.querySelectorAll('[data-key]')].map(b=>[b.dataset.key,point(b)]))
    const hint=s.querySelector('[data-hint]').innerText
    return {state:s.dataset.state,text:hint,points:s.querySelector('[data-score]').innerText,pads}
  })
  record.feedback=[]
  let last
  while(Date.now()-started<35000){
    const {state,text,points,pads}=await read()
    const keys=['left','right','up','down'].filter((k,i)=>new RegExp('向[左右上下]*'+'左右上下'[i]).test(text))
    const marker=state+points+text
    if(last!==marker)record.feedback.push({ms:Date.now()-started,state,points,text,keys})
    last=marker
    if(state!=='playing')break
    if(!keys.length){await wait(150);continue}
    for(let i=1;i<=keys.length;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:keys.slice(0,i).map((k,id)=>({...pads[k],id:id+1}))})
    await wait(130)
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await wait(65)
  }
  const status=await extract('result')
  record.closing=await p.locator('.zccurtain').innerText()
  await snap('flight')
  console.log(status.score,status.game,record.feedback.length,record.closing)
})
