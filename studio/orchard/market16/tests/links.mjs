// Check the existing HTTP host separately. This host disallows inline scripts.
import assert from 'node:assert/strict'
import {launch} from './browser.mjs'
const root='http://127.0.0.1:47361/studio/orchard/market16/'
await launch(async({js,call,invoke,errors,outside,version})=>{
  async function ready(url,selector){
    for(let i=0;i<100;i++){
      if(await invoke((href,s)=>location.href===href&&document.readyState==='complete'&&!!document.querySelector(s),url,selector))return
      await new Promise(r=>setTimeout(r,50))
    }
    throw Error('Did not load '+url)
  }
  await call('Page.navigate',{url:root})
  await ready(root,'#launch a')
  const anchor=await js('document.querySelector("#launch a").href')
  assert.equal(anchor,root+'play.html?crowd=fair&delay=2&goal=lunch')
  const pos=await js('(()=>{const r=document.querySelector("#launch a").getBoundingClientRect();return {x:r.x+12,y:r.y+12}})()')
  for(const type of ['mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,...pos,button:'left',clickCount:1})
  await ready(anchor,'#metrics')
  assert.match(await js('document.querySelector(".goals").textContent'),/游园会.*试营业/)
  const trials=['goal=unknown','notes=unexpected','delay=3&delay=1','delay=1.0','crowd=constructor']
  for(const query of trials){
    const url=root+'play.html?'+query
    await call('Page.navigate',{url})
    await ready(url,'body>p')
    assert.match(await js('document.body.textContent'),/规则无效/)
    assert.equal(await js('document.querySelector("main")===null'),true)
  }
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
  console.log(version,'PASS host launch by mouse, '+trials.length+' invalid queries rejected')
})
