import {begin,tested,source,hash} from './browser.mjs'
import {writeFile,readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const [label,sizes='320x568,667x375,390x844,480x320,844x390',engines=tested.join(','),patch]=process.argv.slice(2)
const {dir,browser,data,save,open}=await begin(label)
function inspect(){
  const dialog=document.querySelector('#compare-dialog')
  const $=q=>dialog.querySelector(q),many=q=>[...dialog.querySelectorAll(q)]
  const num=n=>Math.round(n*10)/10
  const rect=e=>{
    const {x,y,width:w,height:h}=e.getBoundingClientRect()
    const d=dialog.getBoundingClientRect()
    const visible=Math.max(0,Math.min(d.right,x+w)-Math.max(x,d.left))*Math.max(0,Math.min(d.bottom,y+h)-Math.max(y,d.top))/(w*h)
    return {x:num(x),y:num(y),w:num(w),h:num(h),visible:num(visible*100),
      center:e.contains(document.elementFromPoint(x+w/2,y+h/2)),clipped:e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1}
  }
  const boxes={}
  for(const [key,q] of Object.entries({title:'h2',close:'[data-close]',feel:'[data-compare-slot="2"]',world:'[data-compare-slot="1"]',
    select:'select',guide:'[data-direction]',duet:'[data-duet]',limits:'[data-limits]',progress:'progress',toggle:'[data-toggle]',message:'[data-observation]',adopt:'[data-adopt]'}))boxes[key]=rect($(q))
  const collisions=[]
  const keys=Object.keys(boxes)
  for(let i=0;i<keys.length;i++)for(let j=i+1;j<keys.length;j++){
    const a=boxes[keys[i]],b=boxes[keys[j]]
    if(Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>1&&Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>1)collisions.push(keys[i]+'+'+keys[j])
  }
  const sides=many('[data-duet] figure').map(f=>{
    const canvas=f.querySelector('canvas')
    const copy=document.createElement('canvas')
    copy.width=960;copy.height=540
    const probe=copy.getContext('2d',{willReadFrequently:true})
    probe.drawImage(canvas,0,0)
    const pixels=probe.getImageData(0,0,960,540).data
    let h=0
    for(let i=0;i<pixels.length;i+=28)h=(Math.imul(h,31)+pixels[i]+257*pixels[i+1]+65537*pixels[i+2])|0
    return {name:f.querySelector('figcaption span').textContent,metric:f.querySelector('output').textContent,frame:h,canvas:rect(canvas)}
  })
  return {boxes,sides,collisions,dialog:rect(dialog),xOverflow:dialog.scrollWidth-dialog.clientWidth,
    travel:dialog.scrollHeight-dialog.clientHeight,top:Math.round(dialog.scrollTop),selected:$('select').selectedIndex,count:$('select').options.length,
    time:$('progress').value,total:$('progress').max,toggle:$('[data-toggle]').textContent,game:document.querySelector('.zcplay')?.dataset.state}
}
async function compare(io,c){
  const {p,go,activate,wait,touch}=io
  const read=()=>p.evaluate(inspect)
  const picture=async key=>{
    const name=c.engine+'-'+c.width+'-'+key+'.png'
    const bytes=await p.locator('#compare-dialog').screenshot({timeout:4500})
    await writeFile(new URL(name,dir),bytes)
    c.images.push({name,sha256:hash(bytes),time:new Date().toISOString()})
  }
  const snapshot=()=>p.evaluate(()=>({
    roles:[...document.querySelectorAll('#roles [data-slot]')].map(b=>b.querySelector('b').textContent),
    game:document.querySelector('.zcplay')?.dataset.state,goal:document.querySelector('.zc-goal')?.textContent,
    challenge:document.querySelector('#challenge').getAttribute('aria-pressed')
  }))
  await go(source+'/studio/forge/?mode='+c.engine,'.zcplay[data-state=ready]')
  if(patch==='css'){
    const css=await readFile(new URL('compare.css',import.meta.url),'utf8')
    data.patch=hash(css)
    await p.addStyleTag({content:css})
  }
  await activate('#challenge')
  await p.waitForSelector('.zc-goal')
  await activate('.zcplay [data-start]')
  c.original=await snapshot()
  const show=async()=>{
    await activate('#compare')
    await p.waitForSelector('#compare-dialog[open] canvas')
    await wait()
  }
  await show()
  const click=async q=>{
    const sel='#compare-dialog '+q
    const b=p.locator(sel)
    await b.scrollIntoViewIfNeeded()
    const point=await b.evaluate(e=>{
      const {x,y,width:w,height:h}=e.getBoundingClientRect()
      return {x:x+w/2,y:y+h/2,reachable:e.contains(document.elementFromPoint(x+w/2,y+h/2))}
    })
    c.clicks.push({q,...point})
    if(!point.reachable)throw Error('center blocked '+q)
    if(touch)await p.touchscreen.tap(point.x,point.y)
    else await p.mouse.click(point.x,point.y)
    await wait()
  }
  async function selectAnother(){
    const sel=p.locator('#compare-dialog select')
    const count=await sel.locator('option').count()
    if(count<2)return 'only-one'
    await click('select')
    await p.keyboard.press('ArrowDown')
    await p.keyboard.press('Enter')
    await wait()
    const actual=await sel.evaluate(el=>el.selectedIndex)
    if(actual>0)return 'tap-keyboard'
    await p.keyboard.press('Tab')
    await sel.selectOption({index:1})
    await wait()
    return 'selectOption'
  }
  c.head=await read()
  await picture('open')
  await p.waitForTimeout(230)
  c.moving=await read()
  await click('[data-toggle]')
  c.hold=await read()
  if(c.hold.toggle==='暂停'){
    await click('[data-toggle]')
    c.hold=await read()
  }
  await p.waitForTimeout(160)
  c.frozen=await read()
  await picture('pause')
  await click('[data-toggle]')
  await p.waitForTimeout(145)
  c.running=await read()
  c.pickFeel=await selectAnother()
  c.chosen=await read()
  await click('[data-close]')
  await p.waitForSelector('#compare-dialog:not([open])',{state:'attached'})
  c.closed=await snapshot()
  await show()
  c.slot=process.argv[6]==='feel'?2:1
  await click('[data-compare-slot="'+c.slot+'"]')
  c.worldStart=await read()
  c.pickWorld=await selectAnother()
  c.world=await read()
  await p.waitForTimeout(200)
  c.worldNext=await read()
  await click('[data-adopt]')
  await p.waitForSelector('.zcplay[data-state=ready] .zc-goal')
  await wait()
  c.adopted=await snapshot()
  await activate('#undo')
  await p.waitForSelector('.zcplay[data-state=ready] .zc-goal')
  await wait()
  c.undone=await snapshot()
}
try{
 for(const spec of sizes.split(',')){
  assert.match(spec,/^\d+x\d+$/)
  const [width,height]=spec.split('x').map(Number)
  for(const engine of engines.split(',')){
    assert.ok(tested.includes(engine))
    const io=await open(width,height)
    const c={width,height,engine,clicks:[],images:[],time:new Date().toISOString()}
    data.cases.push(c)
    try{await compare(io,c)}
    catch(e){c.failure=e.message.slice(0,240);console.log('FAIL',engine,width,c.failure)}
    finally{await io.finish()}
  }
  console.log(label,width,data.cases.length,data.errors.slice(-1))
  await save()
  if(data.cases.filter(c=>c.failure).length>=2)break
 }
}finally{await browser.close();await save()}
if(data.errors.length||data.cases.some(c=>c.failure))process.exitCode=1
