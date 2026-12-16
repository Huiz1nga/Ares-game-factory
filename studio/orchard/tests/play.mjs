import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
import {readdirSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'

export async function play({send,js,q,read,until,go,snap,screen,temp,url,proof,disconnect}) {
  // Only the display clock is controlled. All actions pass through the
  // browser's keyboard or pointer devices. Read ordinary visible UI values.
  const clock=await send('Page.addScriptToEvaluateOnNewDocument',{source:`(()=>{
    let jobs=new Map(),id=0,time=100
    window.requestAnimationFrame=fn=>{jobs.set(++id,fn);return id}
    window.cancelAnimationFrame=id=>jobs.delete(id)
    window.advanceDisplay=n=>{
      const initial=[...jobs.values()];jobs.clear();initial.forEach(f=>f(time))
      for(let i=0;i<n;i+=5){
        time+=Math.min(5,n-i)*1000/60
        const fs=[...jobs.values()];jobs.clear();fs.forEach(f=>f(time))
      }
    }
  })()`})
  let touch=false
  const frames=n=>js(`advanceDisplay(${n})`)
  const pt=async (selector,rx=.5,ry=.5)=>{
    const point=await js(`(()=>{
      const el=${q(selector)}
      if(!el||el.disabled||!el.offsetWidth)return
      el.scrollIntoView({block:'nearest'})
      const {x,y,width,height}=el.getBoundingClientRect()
      return {x:x+width*${rx},y:y+height*${ry}}
    })()`)
    assert.ok(point,'不可点击 '+selector+' '+await read('body'))
    return point
  }
  const pointer=async(down,point)=>{
    if(touch)await send('Input.dispatchTouchEvent',{type:down?'touchStart':'touchEnd',touchPoints:down?[point]:[]})
    else await send('Input.dispatchMouseEvent',{type:down?'mousePressed':'mouseReleased',button:'left',clickCount:1,...point})
  }
  const click=async s=>{
    const point=await pt(s)
    await pointer(true,point);await pointer(false,point)
    await wait(35)
  }
  const key=(key,down)=>send('Input.dispatchKeyEvent',{type:down?'keyDown':'keyUp',key,
    code:key===' '?'Space':/^\d$/.test(key)?'Digit'+key:'Key'+key.toUpperCase(),
    windowsVirtualKeyCode:key.toUpperCase().charCodeAt(0)})
  const press=async k=>{await key(k,true);await key(k,false)}
  const stats=async()=>({bag:await read('#fruit'),coins:Number(await read('#coins')),score:await read('#score')})
  const cmd=name=>'#popup [data-cmd="'+name+'"]'
  const choose=async(name,value)=>click(`#popup input[name=${name}][value="${value}"]+span`)
  async function hold(n,tree=false) {
    const point=tree?await pt('#view',95/1100,204/740):touch?await pt('#pull'):null
    if(point)await pointer(true,point);else await key(' ',true)
    await frames(n)
    if(point)await pointer(false,point);else await key(' ',false)
  }
  async function pick(tree=false,photo='') {
    const old=Number((await read('#fruit')).split('/')[0])
    await hold(51,tree)
    if(photo) {
      assert.doesNotMatch(await read('#message'),/太紧/)
      await snap(photo)
    }
    await frames(12)
    await hold(18)
    await frames(12)
    assert.equal(Number((await read('#fruit')).split('/')[0]),old+1,'应只收一颗 '+JSON.stringify(await stats()))
    await frames(12)
  }
  const craft=async()=>{
    if(touch)await click('#process');else await press('j')
    assert.equal(await js(q('#deliver')+'.disabled'),false)
    if(touch)await click('#deliver');else await press('k')
  }
  const start=async(w,h,path)=>{
    touch=w<800
    await screen(w,h)
    await go(path)
    await frames(1)
  }
  const download=async()=>{
    const before=readdirSync(temp)
    await click('#download')
    for(let i=0;i<120;i++){
      const file=readdirSync(temp).find(f=>f.endsWith('.html')&&!before.includes(f))
      if(file){
        const data=readFileSync(join(temp,file))
        const html=data.toString()
        assert.ok(html.includes('function createHarvest(')&&html.includes('function createArt('))
        assert.doesNotMatch(html,/<script[^>]*src=|<link rel="stylesheet"|\/studio\/|fetch\(/i)
        proof.downloads.push({file,bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')})
        return pathToFileURL(join(temp,file)).href
      }
      await wait(40)
    }
    throw Error('未找到下载件 '+await read('#toast'))
  }
  const edit=async(target,difficulty,apply=true)=>{
    await click('#settings');await choose('target',target);await choose('difficulty',difficulty)
    assert.match(await read('#rule'),new RegExp('需要 '+target*2+' 颗'))
    if(target===7)await snap('edit-7')
    await click(cmd(apply?'apply':'cancel'));await frames(1)
  }
  const win=async(target,tag)=>{
    const scores=[]
    for(let n=1;n<=target;n++){
      if(n<=6){await pick();await pick()}
      else {
        for(let i=0;i<2;i++){
          await click('#bed0');await click('#bed1');await click('#advance')
        }
        await snap('ripe-7')
        await click('#bed0');await click('#bed1')
      }
      await craft()
      assert.equal(await read('#score'),n+' / '+target)
      scores.push(await read('#score'))
    }
    assert.match(await read('#dialog-title'),/送完/)
    await snap(tag+'-win')
    await click(cmd('restart'));await frames(1)
    assert.equal(await read('#score'),'0 / '+target)
    await pick();await pick();await craft()
    proof.plays.push({tag,scores,replay:await stats()})
    assert.equal(await read('#score'),'1 / '+target)
  }

  await start(1440,920,url)
  await snap('orchard-1440')
  assert.deepEqual(await js('Array.from(document.links,a=>a.getAttribute("href"))'),['/studio/highlights/','/studio/forge/'])
  await hold(90)
  assert.match(await read('#message'),/太紧/)
  await pick(false,'pull-1440')
  await pick()
  await snap('process-1440')
  await craft()
  assert.deepEqual(await stats(),{bag:'0 / 4',coins:8,score:'1 / 3'})
  await pick()
  await press('s')
  assert.equal(await read('#coins'),'11')
  await press('e')
  assert.deepEqual(await stats(),{bag:'0 / 7',coins:1,score:'1 / 3'})
  proof.upgrade=await stats()
  await snap('expanded-1440')
  await edit(5,'hard',false)
  assert.deepEqual(await stats(),proof.upgrade)
  await edit(5,'hard')
  await hold(90);await hold(90)
  assert.match(await read('#dialog-title'),/歇一下/)
  await snap('lost-1440')
  await click(cmd('restart'));await frames(1)
  const desktop=await download()

  await start(390,844,url)
  await snap('orchard-390')
  await pick(true)
  await pick()
  await click('#process')
  await snap('bottled-390')
  await click('#deliver')
  assert.deepEqual(await stats(),{bag:'0 / 4',coins:8,score:'1 / 3'})
  await click('#restart');await click(cmd('cancel'));await frames(1)
  assert.equal(await read('#score'),'1 / 3')
  await click('#restart');await click(cmd('restart'));await frames(1)
  assert.equal(await read('#score'),'0 / 3')
  const mobile=await download()

  await disconnect()
  await start(1440,920,desktop)
  assert.equal(await read('#level'),'挑战')
  assert.equal(await read('#score'),'0 / 5')
  await win(5,'offline-keyboard')
  await start(390,844,mobile)
  assert.equal(await read('#level'),'轻松')
  await win(3,'offline-touch')
  await edit(7,'normal')
  const expanded=await download()
  await start(390,844,expanded)
  assert.equal(await read('#level'),'普通')
  await win(7,'offline-extended')
  await send('Page.removeScriptToEvaluateOnNewDocument',{identifier:clock.identifier})
  console.log('断网键盘和触控通关、改版、重新下载和重玩通过')
}
