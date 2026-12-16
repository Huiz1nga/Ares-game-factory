import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {browser} from './chromium.mjs'
import {compile} from '../../fusion/index.mjs'

const save=process.argv.includes('--captures')
const capture=async(send,name,w,h)=>{
  if(!save) return
  const {data}=await send('Page.captureScreenshot',{format:'png',clip:{x:0,y:0,width:w,height:h,scale:1}})
  await writeFile(new URL('./test-'+name+'.png',import.meta.url),Buffer.from(data,'base64'))
}

await browser(async({read,wait,send,size,touch,key,delay})=>{
  const state=()=>read('preview.getState()')
  const button=k=>touch('[data-zc-action="'+k+'"]')
  const init=async(engine,params,w=320,h=420,phone=true,plan={engine,params})=>{
    await size(w,h+10,phone)
    await read('start('+JSON.stringify(plan)+','+w+','+h+')')
    await wait('document.querySelector("canvas").clientWidth>250 && document.querySelector("canvas").clientHeight>120 && document.querySelector(".zcp-style").sheet!==null')
    await delay(130)
    const layout=await read(`(()=>{
      const box=area.getBoundingClientRect()
      const root=area.querySelector('.zcp-play')
      const nodes=[...area.querySelectorAll('button:not(:disabled),.zcp-objective,.zcp-art,.zcp-bottom,.zcp-bar')]
      return {w:root.clientWidth,h:root.clientHeight,cHeight:area.querySelector('canvas').clientHeight,
        overflow:nodes.filter(el=>el.offsetWidth && (el.getBoundingClientRect().right>box.right+1 || el.getBoundingClientRect().left<box.left-1 || el.getBoundingClientRect().bottom>box.bottom+1 || el.scrollWidth>el.clientWidth+2)).map(el=>el.className)}
    })()`)
    assert.equal(layout.w,w)
    if(h) assert.equal(layout.h,h)
    assert.ok(layout.cHeight>=180)
    assert.deepEqual(layout.overflow,[],JSON.stringify(layout))
  }

  const palettes=['dusk','mint','ink','neon']
  for(const engine of ['route','garden','grid']) {
    const signatures=new Set()
    for(const palette of palettes) {
      await init(engine,{palette,target:7},320,420,true)
      const pixel=await read(`area.querySelector('canvas').getContext('2d').getImageData(70,27,1,1).data.slice(0,3).join(',')`)
      signatures.add(pixel)
      if(palette==='dusk' || (engine==='grid' && palette==='ink') || (engine==='garden' && palette==='mint') || (engine==='route' && palette==='neon')) await capture(send,engine+'-'+palette,320,420)
    }
    assert.equal(signatures.size,4)
    await init(engine,{target:5},900,540,false)
    await capture(send,engine+'-wide',900,540)
    await init(engine,{target:5},1100,620,false)
    await init(engine,{target:7},430,0,false)
    await init(engine,{target:3},844,390,true)
    console.log(engine+' · 四套画面与容器尺寸通过')
  }
  if(process.argv.includes('--layout')) return
  if(process.argv.includes('--long')) {
    // 手写解法只发送正常按键或触摸事件，覆盖最终一环和最后一单。
    for (const [engine,text] of [
      ['grid','方格解谜收集，水墨，快节奏，严格，7 颗晶石'],
      ['garden','采收配货，薄荷，快节奏，严格，7 笔订单'],
      ['route','航线闯关，霓虹，快节奏，严格，7 道光环']
    ]) {
      const plan=compile({text,picks:[]})
      await init(engine,plan.params,320,420,true,plan)
      assert.equal(plan.engine,engine)
      assert.equal(plan.params.target,7)
      assert.equal(plan.params.forgiving,false)
      assert.equal(plan.params.pace,'brisk')
      if(engine==='grid') {
        for (const direction of 'right right up up left left up up right right right right down down'.split(' ')) await button(direction)
        assert.equal((await state()).steps,1)
      } else if(engine==='garden') {
        for (const order of ['12','233','113','123','2233','1123','1223']) {
          for (const i of order) await button(['','berry','pear','grape'][i])
          assert.equal(await read("area.querySelector('.zcp-objective').offsetWidth<=area.clientWidth"),true)
          await button('ship')
        }
      } else {
        const gates=['left slow','right fast','left fast','left slow','right slow','right fast','left slow']
        for (let i=0;i<gates.length;i++) {
          for(const action of gates[i].split(' ')) await button(action)
          await wait('preview.getState().score==='+(i+1),5200)
        }
      }
      const final=await state()
      assert.equal(final.status,'won')
      assert.equal(final.score,7)
      assert.equal(final.mistakes,0)
      assert.equal(await read("events.filter(e=>e.state.engine==='"+engine+"' && e.type==='score').length"),6)
      console.log('紧凑严格档，模拟触控通关',final.engine,final.params.palette,final.moves,final.score)
    }
    return
  }
  const report=async(phone)=>{
    const s=await state()
    assert.equal(s.status,'won')
    assert.equal(s.score,s.target)
    assert.ok((await read('area.innerText')).includes('再来一局'))
    await delay(240)
    if(s.engine==='route') assert.equal(s.message,'已穿过全部光环')
    if(phone) await capture(send,s.engine+'-won',320,420)
    assert.equal(await read('events.at(-1).type'),'won')
    console.log('通关',s.engine,s.moves,s.score,s.status)
    console.log(await read(`JSON.stringify(events.filter(e=>e.type==='won').at(-1))`))
  }
  const restart=async()=>{
    await touch('.zcp-restart')
    const s=await state()
    assert.equal(s.status,'playing')
    assert.equal(s.score,0)
    assert.equal(s.moves,0)
  }
  const gridKeys=['up','up','right','right','right','right','left','left','up','up']
  const gardenKeys=['berry','pear','ship','pear','grape','grape','ship','berry','berry','grape','ship']
  for (const phone of [true,false]) {
    const start=async engine=>{
      const text={
        route:'航线闯关，快节奏，严格，3 道光环',
        grid:'方格解谜收集，快节奏，严格，3 颗晶石',
        garden:'采收配货，快节奏，严格，3 笔订单'
      }[engine]
      const plan=compile({text,picks:[]})
      assert.equal(plan.engine,engine)
      assert.deepEqual(plan.params,{palette:'dusk',target:3,forgiving:false,pace:'brisk'})
      await init(engine,plan.params,phone?320:900,phone?420:540,phone,plan)
      assert.deepEqual((await state()).params,plan.params)
      if(!phone) {
        await key('Tab')
        assert.equal(await read('document.activeElement.className'),'zcp-play')
      }
    }
    const action=async a=>{
      if(phone) await button(a)
      else await key(({left:'ArrowLeft',up:'ArrowUp',right:'ArrowRight',down:'ArrowDown',fast:'ArrowUp',slow:'ArrowDown',berry:'1',pear:'2',grape:'3',ship:' ',undo:'z'})[a])
    }
    const reset=async()=>{
      await wait('preview.getState().status==="lost"',4500)
      assert.equal(await read('events.at(-1).type'),'lost')
      if(phone) await restart()
      else await key('r')
      assert.equal((await state()).status,'playing')
    }
    console.log(phone?'模拟触控':'桌面按键')
    await start('grid')
    await action('right')
    await action('up')
    await reset()
    if(phone) {
      await touch('canvas',.17,.68)
      assert.equal((await state()).cell,15)
      await button('undo')
    }
    for(const a of gridKeys) await action(a)
    await report(phone)
    await start('garden')
    await action('ship')
    await reset()
    if(phone) {
      await touch('canvas',.18,.58)
      assert.deepEqual((await state()).basket,[1,0,0])
      await button('undo')
    }
    for (const a of gardenKeys) await action(a)
    await report(phone)
    await start('route')
    await action('fast')
    assert.equal((await state()).running,false)
    await action('right')
    await reset()
    if(phone) await touch('canvas',.25,.63)
    else await action('left')
    await delay(680)
    await capture(send,phone?'route-flying':'route-keys',phone?320:900,phone?420:540)
    await wait('preview.getState().score===1',4200)
    await action('right')
    await action('fast')
    await wait('preview.getState().score===2',3400)
    await action('left')
    await wait('preview.getState().status==="won"',3600)
    await report(phone)
  }

  await init('garden',{target:7,forgiving:true})
  await button('ship')
  assert.equal((await state()).retries,1)
  await button('berry')
  const snapshot=await state()
  await read("area.style.width='285px';area.style.height='445px'")
  await delay(120)
  assert.deepEqual((await state()).basket,snapshot.basket)
  await read('preview.reset();secondary()')
  await touch('#area [data-zc-action=pear]')
  assert.equal((await state()).moves,1)
  assert.equal(await read('other.getState().moves'),0)
  await read('other.destroy();area.style.display="none"')
  await delay(140)
  const paused=(await state()).remainingMs
  await delay(240)
  assert.equal((await state()).remainingMs,paused)
  await read('area.style.display="block"')
  await wait('preview.getState().remainingMs<'+paused)
  const recovered=await state()
  assert.equal(recovered.moves,1)
  assert.deepEqual(recovered.basket,[0,1,0])
  await read('events.at(-1).state.basket[1]=1000')
  assert.deepEqual((await state()).basket,[0,1,0])
  await read('preview.destroy();preview.destroy();preview.reset()')
  assert.equal((await state()).running,false)
  assert.equal(await read('events.at(-1).type'),'destroy')
  assert.equal(await read('document.querySelectorAll(".zcp-play,canvas,.zcp-style").length'),0)
  assert.equal((await state()).destroyed,true)
  const count=await read('events.length')
  await key('ArrowLeft')
  await delay(170)
  assert.equal(await read('events.length'),count)
  await read(`area.style.display='none';start({engine:'grid'},320,420)`)
  await delay(80)
  await read("area.style.display='block'")
  await wait("area.querySelector('canvas').width===480")
  await touch('canvas',.17,.68)
  assert.equal((await state()).cell,15)
  await read('window.retired=preview;start({engine:"route"},320,420)')
  assert.equal(await read('retired.getState().destroyed'),true)
  assert.equal(await read('area.querySelectorAll("canvas").length'),1)
  await read('preview.destroy()')
  console.log('缩放、隐藏恢复、隔离、复位、清理通过')
})
