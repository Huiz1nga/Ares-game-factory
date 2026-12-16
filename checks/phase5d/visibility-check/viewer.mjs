// Validate the actual file:// package. Browser is isolated by lab.mjs.
import {launch,output} from './lab.mjs'
import assert from 'node:assert/strict'
const save=await output('viewer-'+Date.now())
async function inspect(index){
  const find=q=>[...document.querySelectorAll(q)]
  const checked=(ok,msg)=>{if(!ok)throw new Error(msg)}
  find('#list button')[index].click()
  checked(document.querySelector('#pick').selectedIndex===index,'wrong case')
  await Promise.all(find('img[src$=".png"]').map(im=>im.decode()))
  checked(document.documentElement.scrollWidth<=innerWidth,'overflow in case '+index)
  checked(find('.panel img').every(im=>im.naturalWidth===1056&&im.naturalHeight===198),'panel sizes')
  checked(find('.metric').every(el=>el.scrollWidth<=el.clientWidth+1),'metric overflow')
  checked(find('button:not(.panel)').every(b=>!b.clientWidth||b.scrollWidth<=b.clientWidth+1),'button overflow')
  const selected=find('#list button[aria-current=true] img')[0]
  const boxes=find('.panel')
  checked(boxes.length===3,'wrong number of panels')
  checked(boxes.every((el,j)=>{
    const r=el.getBoundingClientRect(),im=el.querySelector('img')
    return im.src===selected.src&&Math.abs(r.left-im.getBoundingClientRect().left-r.width*j)<1&&
      Math.abs(r.width/r.height-16/9)<.01
  }),'column offset')
  if(innerWidth<=740)find("#compare")[0].click()
  else boxes[2].click()
  const dlg=document.querySelector('dialog'),im=dlg.querySelector('img')
  await im.decode()
  checked(im.naturalWidth===960&&im.naturalHeight===1620&&im.src.endsWith(window.plates[index].file+'.webp'),'zoom decode')
  const rect=dlg.getBoundingClientRect()
  checked(dlg.open&&rect.x>=0&&rect.y>=0&&rect.right<=innerWidth&&rect.bottom<=innerHeight&&dlg.scrollWidth<=dlg.clientWidth+1&&dlg.scrollHeight<=dlg.clientHeight+1,'zoom bounds')
  for(const [i,b] of find('.zoom-tools button').entries()){
    b.click()
    const r=document.querySelector('.zoom').getBoundingClientRect()
    checked(b.getAttribute('aria-pressed')==='true'&&Math.abs(r.top-im.getBoundingClientRect().top-r.height*i)<1,'zoom crop')
  }
  document.querySelector('#close').click()
  checked(!dlg.open,'did not close')
  const width=boxes[2].getBoundingClientRect().width
  return {key:window.plates[index].key,width,zoom:rect.width}
}
await launch(async({call,version,invoke,js,errors,outside})=>{
  const nav=await call('Page.navigate',{url:new URL('./index.html',import.meta.url).href})
  assert.ok(!nav.errorText,nav.errorText)
  for(let i=0;i<60;i++){
    await new Promise(r=>setTimeout(r,50))
    if(await js('document.querySelectorAll(".panel").length===3'))break
  }
  assert.equal(await js('document.querySelectorAll("#list button").length'),12,errors.join('\n'))
  const photos=[],views=[]
  for(const [width,height] of [[1024,600],[390,844],[320,640],[844,390]]){
    await call('Emulation.setDeviceMetricsOverride',{width,height,mobile:width<1000,deviceScaleFactor:1})
    const list=[]
    for(let i=0;i<12;i++) list.push(await invoke(inspect,i))
    views.push({width,height,list})
    await js('document.querySelector("#next").click()')
    assert.equal(await js('document.querySelector("#pick").selectedIndex'),0)
    await js('document.querySelector("#prev").click()')
    assert.equal(await js('document.querySelector("#pick").selectedIndex'),11)
    await js('document.querySelectorAll("#list button")['+({1024:0,390:3,320:11,844:10}[width])+'].click();document.activeElement.blur()')
    if(width===844)await js('document.querySelectorAll(".panel")[2].click()')
    await js('Promise.all([...document.images].map(i=>i.decode())).then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))')
    const name='viewer-'+width+'.png'
    const shot=await call('Page.captureScreenshot',{format:'png'})
    photos.push({name,sha256:await save(name,shot.data)})
    if(width===844)await js('document.querySelector("#close").click()')
    console.log(width,height,list.length)
  }
  await save('viewer.json',{version,views,photos,errors,outside})
})
