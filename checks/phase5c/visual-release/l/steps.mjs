import {open,match} from './flows.mjs'
import {inspect,sized,issues} from './measure.mjs'
import assert from 'node:assert/strict'

const [id,series='phone']=process.argv.slice(2)
const io=await open(id)
const {p,record,action,ready,step,wait,show,snap,fresh,finish}=io
const matrix={
  phone:[[280,560,280],[320,568,310],[390,844,390]],
  wide:[[480,320,270],[667,375,218],[844,390,196]],
  large:[[768,1024,530],[1440,900,900]]
}
const session=await p.context().newCDPSession(p)
const box=async sel=>p.locator(sel).first().evaluate(el=>{
  const {x,y,width,height}=el.getBoundingClientRect(),a=x+width/2,b=y+height/2
  return {at:[a,b].map(Math.round),hit:el.contains(document.elementFromPoint(a,b)),text:el.innerText.slice(0,65)}
})
async function swipe(left){
  const r=await p.locator('#filters').boundingBox()
  const send=(type,x)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:r.y+r.height/2}]})
  const x=i=>r.x+r.width*(left?.92-i*.08:.08+i*.08)
  await send('touchStart',x(0))
  for(let i=1;i<=10;i++){await wait(18);await send('touchMove',x(i))}
  await wait(110);await send('touchEnd');await wait(280)
}
async function inspectNow(row,key){
  const s=await p.evaluate(inspect)
  const {filters,...main}=s
  const problems=issues(s)
  row.views.push({key,...main,problems})
  if(problems.length)console.log('check',s.size,key,problems)
  return s
}
async function tapVisible(row,sel){
  const probe=await box(sel)
  row.taps.push({sel,...probe})
  if(probe.hit){
    await p.touchscreen.tap(...probe.at)
    await wait(140)
  }else await action(sel)
}
async function guide(w,h,short,index){
  const theme=index%2?'paper':'dark'
  const row={w,h,short,theme,views:[],taps:[],items:[]}
  record.runs.push(row)
  await sized(io,w,h)
  if((await p.evaluate(()=>document.documentElement.dataset.theme==='paper'))!==(theme==='paper'))await action('#theme')
  await action('#guide')
  const items=['光遇','宣誓','无人深空']
  for(const [i,title] of items.entries()){
    await show('#choose[open] #list [data-choice]')
    const state=await inspectNow(row,'start'+i)
    assert.ok(state.stage.includes((i+1)+' / 3'),state.stage)
    if(i===0&&state.strip.overflow>1){
      await swipe(true)
      const buttons=await p.locator('#filters button').evaluateAll(items=>items.flatMap(b=>{
        const r=b.getBoundingClientRect(),root=b.parentElement.getBoundingClientRect()
        return r.left>=root.left&&r.right<=root.right&&b.dataset.filter&&!['featured','grounded'].includes(b.dataset.filter)?[b.dataset.filter]:[]
      }))
      row.offset=await p.locator('#filters').evaluate(el=>el.scrollLeft)
      assert.ok(row.offset>0&&buttons.length,'strip gesture failed')
      const sel='#filters [data-filter="'+buttons.at(-1)+'"]'
      await tapVisible(row,sel)
      assert.equal(await p.locator(sel).getAttribute('aria-pressed'),'true')
      await inspectNow(row,'scrolled')
      if(w===320||w===667)await snap('scrolled'+w)
      await swipe(false)
    }
    await action('#filters [data-filter=""]')
    assert.equal(await p.locator('#filters [data-filter=""]').getAttribute('aria-pressed'),'true')
    await tapVisible(row,'#query')
    await sized(io,w,short)
    const smaller=await inspectNow(row,'focused'+i)
    assert.equal(smaller.focus,'query')
    await p.locator('#query').fill(title)
    await wait(200)
    await inspectNow(row,'match'+i)
    const button='#list [data-choice]'
    const name=await p.locator(button).first().locator('b').evaluate(el=>el.firstChild.textContent)
    assert.equal(name,title)
    row.items.push(name)
    if(i===2)await snap('pick'+w)
    await tapVisible(row,button)
    if(i===0){
      await show('#prior')
      await tapVisible(row,'#prior')
      await show('#list [data-choice]')
      row.prior=(await inspectNow(row,'back')).stage
      assert.ok(row.prior.includes('1 / 3'))
      await p.locator('#query').fill(title);await wait(180)
      await tapVisible(row,button)
    }
    await sized(io,w,h)
  }
  const current=await step('selected'+w)
  assert.deepEqual(current.roles,items)
  await action('[data-slot="1"]')
  await show('#query')
  await inspectNow(row,'change')
  await tapVisible(row,'#query')
  await sized(io,w,short)
  await p.locator('#query').fill('光遇')
  await wait(210)
  await tapVisible(row,'#list [data-choice]')
  await show('#confirm-swap')
  row.swap=await p.evaluate(inspect)
  if(w===390||w===667)await snap('swap'+w)
  row.swapText=await p.locator('#swap p').evaluate(el=>({text:el.innerText,hidden:el.scrollHeight-el.clientHeight,scroll:el.scrollTop,parent:el.parentElement.scrollTop}))
  await tapVisible(row,'#cancel-swap')
  if(w===320||w===667){
    await tapVisible(row,'#list [data-choice]')
    await show('#confirm-swap')
    await tapVisible(row,'#confirm-swap')
    await show('#player .zcplay,#player .missing')
    row.swapped=await p.locator('#roles [data-slot] b').allInnerTexts()
    assert.deepEqual(row.swapped,['宣誓','光遇','无人深空'])
    await sized(io,w,h)
    await action('#undo');await ready()
    await action('[data-slot="1"]');await show('#query')
  }
  await sized(io,w,h)
  await tapVisible(row,'#choose [data-close]')
  await action('[data-edit-trait="0"]')
  await show('#trait-list button')
  row.trait=await p.evaluate(inspect)
  if(w===320||w===667)await snap('trait'+w)
  await action('#trait-list button[aria-pressed=false]')
  await ready()
  const changed=await step('changed'+w)
  assert.deepEqual(changed.roles,current.roles)
  await action('#undo')
  const undo=await step('undo'+w)
  assert.ok(match(current,undo))
  console.log(w,theme,'actions',row.taps.length,'noncenter',row.taps.filter(t=>!t.hit).map(t=>t.sel),'swap',row.swap.ok?.hit,row.swap.back?.hit,'trait',row.trait.firstTrait?.hit)
}
await finish(async()=>{
  await fresh()
  await action('nav a[href="/studio/forge/"]','/studio/forge/')
  await ready()
  record.runs=[]
  for(const [i,size] of matrix[series].entries())await guide(...size,i)
})
