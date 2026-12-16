// Local-only Chrome integration tests. The user profile is never opened.
// Launch with a private, short-lived profile and an anonymous in-process debugging pipe.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdtemp,rm,writeFile,access} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
import {KEY,MAX_TEXT} from '../guide.mjs'
import {DRAFT_KEY} from '../draft.mjs'
import {chooseGame} from '../../../production/choice.mjs'
import * as examples from './choice-cases.mjs'
const here=fileURLToPath(new URL('./', import.meta.url))
const home='http://127.0.0.1:47361'
const intake=home+'/studio/intake/'
const target=home+'/studio/?intake=1'
const browser=process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'
const screens=process.argv.includes('--screens')
const preview=process.argv.includes('--preview')
const integrated=process.argv.includes('--integrated')
await access(browser)
const profile=await mkdtemp(path.join(here,'profile-'))
const child=spawn(browser,['--headless','--remote-debugging-pipe','--user-data-dir='+profile,'--no-first-run','--disable-extensions','--disable-sync','--disable-gpu','--no-default-browser-check','--disable-background-networking','--disable-component-update','--disable-default-apps','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','about:blank'],{
 cwd:here,stdio:['ignore','ignore','pipe','pipe','pipe'],windowsHide:true,env:{...process.env,TEMP:profile,TMP:profile}
})
child.stderr.resume()
const exit=new Promise(resolve=>child.on('exit',resolve))
const pending=new Map(), errors=[], transfers=[], thirdParty=[]
let serial=0,buffer='',sessionId,phone=false
function call(method,params={},sid=sessionId){
  const id=++serial
  return new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>{pending.delete(id);reject(Error('timed out '+method))},10000)
    pending.set(id,m=>{clearTimeout(timeout);m.error?reject(Error(method+' '+m.error.message)):resolve(m.result)})
    child.stdio[3].write(JSON.stringify({id,method,params,sessionId:sid})+'\0')
  })
}
child.stdio[4].setEncoding('utf8')
child.stdio[4].on('data',d=>{
  buffer+=d
  while(buffer.includes('\0')){
    const i=buffer.indexOf('\0')
    const m=JSON.parse(buffer.slice(0,i))
    buffer=buffer.slice(i+1)
    if(m.id){
      pending.get(m.id)?.(m)
      pending.delete(m.id)
      continue
    }
    const p=m.params
    if(m.method==='Runtime.exceptionThrown')errors.push(p.exceptionDetails.exception?.description||p.exceptionDetails.text)
    if(m.method==='Network.responseReceived'&&p.response.status>=400)errors.push(p.response.url)
    if(m.method==='Network.requestWillBeSent'){
      const u=p.request.url
      if(u===target)transfers.push(u)
      if(/^https?:/.test(u)&&!u.startsWith(home+'/'))thirdParty.push(u)
    }
    if(m.method==='Fetch.requestPaused'){
      call('Fetch.fulfillRequest',{requestId:p.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/html'}],
        body:Buffer.from('<!doctype html><title>Isolated intake receiver</title>').toString('base64')}).catch(e=>errors.push(e.message))
    }
  }
})
async function js(fn,...a) {
  const r=await call('Runtime.evaluate',{expression:'('+fn.toString()+')(...'+JSON.stringify(a)+')',returnByValue:true,awaitPromise:true})
  if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text)
  return r.result.value
}
const pause=ms=>new Promise(r=>setTimeout(r,ms))
async function wait(fn,...args){
  for(let i=0;i<100;i++){
    if(await js(fn,...args))return
    await pause(65)
  }
  throw Error('wait failed '+fn.toString())
}
async function resize(width,height,mobile=false){
  phone=mobile
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile})
  await call('Emulation.setTouchEmulationEnabled',{enabled:mobile})
}
// Each independent synthetic example starts with a clean intake key. Recovery scenarios
// use actual browser reloads, back navigation or load(false) without test cleanup.
async function load(clear=true){
  await js((key,origin,clear)=>{
    if(clear&&location.origin===origin)sessionStorage.removeItem(key)
    window.previousCase=true
  },DRAFT_KEY,home,clear)
  await call('Page.navigate',{url:intake})
  await wait(()=>!window.previousCase&&document.readyState==='complete'&&!!document.querySelector('#idea'))
}
async function reload(){
  await js(()=>{window.previousCase=true})
  await call('Page.reload',{ignoreCache:true})
  await wait(()=>!window.previousCase&&document.readyState==='complete'&&!!document.querySelector('#draft-status')?.textContent)
  await width()
}
const savedDraft=()=>js(k=>JSON.parse(sessionStorage.getItem(k)),DRAFT_KEY)
async function shot(name){
  if(!screens)return
  const {data}=await call('Page.captureScreenshot',{format:'png'})
  await writeFile(path.join(here,name+'.png'),Buffer.from(data,'base64'))
}
async function width(){
  const widths=await js(()=>[document.documentElement.scrollWidth,innerWidth,document.querySelector('dialog')?.scrollWidth,document.querySelector('dialog')?.clientWidth])
  assert.ok(widths[0]<=widths[1]+1&&widths[2]<=widths[3]+1,JSON.stringify(widths))
}
async function click(q){
  const {x,y}=await js(q=>{
    const el=document.querySelector(q)
    if(!el||el.disabled)throw Error('Not clickable '+q)
    el.scrollIntoView({block:'center',inline:'nearest'})
    const r=el.getBoundingClientRect()
    const x=r.x+r.width*.5,y=r.y+r.height*.5
    if(!el.contains(document.elementFromPoint(x,y)))throw Error('Covered '+q)
    return {x,y}
  },q)
  if(phone){
    await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
    await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await pause(55)
  }else{
    for(const type of ['mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,x,y,button:'left',clickCount:1})
  }
}
const act=(name,root='')=>click(root+' [data-do="'+name+'"]')
const pick=(field,id)=>click('[data-field="'+field+'"][data-id="'+id+'"]')
const val=sel=>js(q=>document.querySelector(q)?.value,sel)
async function fill(sel,v){
  await js(q=>{const el=document.querySelector(q);el.focus();el.select()},sel)
  await call('Input.insertText',{text:v})
}
const inspect=()=>js(()=>document.body.innerText)
async function select(sel,v){
  await js((q,v)=>{
    const el=document.querySelector(q)
    if(!el)throw Error('missing reference '+q)
    el.value=v
    if(el.value!==v)throw Error('unknown select value')
    el.dispatchEvent(new Event('change',{bubbles:true}))
  },sel,v)
}
async function verifyChoices(sentinel,old){
  const {deck,short,two,mail,either,blocked,online}=examples
  for(const [index,idea] of [deck,short,two,mail,either,online,blocked].entries()){
    const mobile=index>=3
    await resize(mobile?390:1280,mobile?844:800,mobile)
    await load(false)
    assert.equal(await val('#idea'),'')
    await fill('#idea',idea)
    await act('next')
    const packet={text:idea,picks:[]}
    const result=chooseGame(packet)
    async function confirmPreview(){
      await width()
      assert.equal(await val('#notes'),'')
      const actual=await js(()=>document.querySelector('#plan').innerText)
      assert.doesNotMatch(actual,/小园接单日|逐风航线|采收配货|一局完成多少/)
      assert.equal(await js(()=>document.querySelectorAll('.prompt,[data-field=action],[data-field=target]').length),0)
      if(result.kind==='choice'){
        assert.match(actual,/创作室二选一/)
        assert.match(actual,/组牌投递.*控速穿环/)
        assert.doesNotMatch(actual,/沿用试玩默认值|已有可试的玩法/)
      }else{
        assert.equal(result.kind,'deck')
        if(result.plan.playable){
          assert.ok(actual.includes(result.plan.summary))
          assert.match(actual,/可试玩组牌投递/)
        }else{
          assert.match(actual,/组牌要求待确认/)
          for(const line of [...result.plan.gaps,...result.plan.conflicts,...result.plan.questions])assert.ok(actual.includes(line),line)
        }
      }
      assert.equal(await js(k=>sessionStorage.getItem(k),KEY),null)
      assert.equal(await js(k=>localStorage.getItem(k),sentinel),old)
    }
    await confirmPreview()
    if(idea===mail||idea===either||idea===blocked){
      await reload()
      await confirmPreview()
      await shot(idea===mail?'mail-touch':idea===either?'choice-touch':'blocked-touch')
    }
    if(idea===deck)await shot('deck-desktop')
    await act('next')
    await confirmPreview()
    assert.equal(await js(()=>document.querySelector('blockquote').textContent),idea)
    if(idea===short){
      await act('references')
      await fill('#query','星露谷')
      await select('#results select[data-moment="E2-mint"]','must')
      await act('close','.dialog-footer')
      packet.picks.push({gameId:'E2',momentId:'E2-mint',priority:'must'})
      await reload()
      assert.equal(await val('#review-picks select'),'must')
      assert.match(await inspect(),/薄荷配色/)
    }
    await act('send')
    if(integrated)await wait(()=>!!document.querySelector('dialog[open] [data-do="use-incoming"]'))
    else await wait(()=>document.title==='Isolated intake receiver')
    assert.equal(transfers.length,index+1)
    assert.equal(await savedDraft(),null)
    assert.deepEqual(await js(k=>JSON.parse(sessionStorage.getItem(k)),KEY),packet)
    assert.equal(await js(k=>localStorage.getItem(k),sentinel),old)
    if(integrated)await act('keep-current')
    else await js(k=>sessionStorage.removeItem(k),KEY)
    assert.equal(await js(k=>sessionStorage.getItem(k),KEY),null)
    assert.equal(await js(k=>localStorage.getItem(k),sentinel),old)
    console.log(mobile?'390 touch':'1280 desktop',result.kind,idea,'preserved',packet.picks.length,'references')
  }
}
async function verifyThreeReferences(sentinel,old){
  const {examples}=await import('../../../production/deck/tests/delivery-cases.mjs')
  const {draft,initial,patch}=examples.find(item=>item.name==='B')
  const queries=['杀戮尖塔','城镇叠叠乐','CS2']
  const row=(p,parent='#review-picks')=>parent+' select[data-moment="'+p.momentId+'"]'
  const [deck,mint,strict]=draft.picks
  const text=selector=>js(q=>document.querySelector(q).innerText,selector)
  const source=index=>text('[data-source-index="'+index+'"]')
  for(const mobile of [true,false]){
    await resize(mobile?390:1280,mobile?844:800,mobile)
    if(mobile)await js(k=>localStorage.removeItem(k),sentinel)
    else await js((k,v)=>localStorage.setItem(k,v),sentinel,old)
    await load(false)
    const before=transfers.length
    await fill('#idea',draft.text)
    await act('references')
    await click('#ready-only')
    for(const [index,pick] of draft.picks.entries()){
      await fill('#query',queries[index])
      const selector=row(pick,'#results')
      if(!await js(s=>document.querySelector(s).closest('details').open,selector))await click('#results details:first-child summary')
      assert.deepEqual((await savedDraft()).picks,draft.picks.slice(0,index))
      const hint=await js(s=>{
        const el=document.querySelector(s)
        el.scrollIntoView({block:'center'})
        const r=el.getBoundingClientRect()
        if(!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))throw Error('Reference hidden '+s)
        return el.closest('.moment').innerText
      },selector)
      if(index===0){
        assert.match(hint,/可开启组牌送货/)
        assert.match(await js(()=>document.querySelector('[data-moment="D5-play-av4vbb"]').closest('.moment').innerText),/仅记录/)
        await shot(mobile?'three-search-touch':'three-search-desktop')
      }
      await select(selector,pick.priority)
      assert.deepEqual((await savedDraft()).picks,draft.picks.slice(0,index+1))
      await width()
    }
    assert.match(await text('#ref-summary'),/组牌送货.*5 单.*薄荷配色.*失误即结束.*排除暮色/)
    await shot(mobile?'three-chosen-touch':'three-chosen-desktop')
    await reload()
    assert.equal(await val('#idea'),draft.text)
    assert.deepEqual((await savedDraft()).picks,draft.picks)
    await act('next')
    assert.equal(await js(()=>document.querySelector('#guidance').dataset.kind),'deck')
    await act('next')
    await reload()
    assert.match(await source(0),/必须保留.*组牌/)
    assert.match(await source(1),/薄荷绿.*可改版/)
    assert.match(await source(2),/已锁定.*失误即结束/)
    await select(row(deck),'exclude')
    assert.match(await source(0),/已排除/)
    assert.doesNotMatch(await text('#plan'),/可试玩组牌投递/)
    await select(row(deck),'must')
    await select(row(mint),'exclude')
    assert.match(await source(1),/已排除薄荷绿.*墨线/)
    await reload()
    assert.equal(await val(row(mint)),'exclude')
    assert.match(await text('#plan'),/墨线配色/)
    await select(row(mint),'prefer')
    await select(row(strict),'exclude')
    assert.match(await source(2),/已排除失误即结束.*允许重选/)
    await select(row(strict),'must')
    await fill('#notes','必须允许重选。')
    assert.match(await source(2),/冲突/)
    assert.match(await text('#plan'),/失误重选的要求冲突/)
    await fill('#notes','')
    await reload()
    assert.deepEqual((await savedDraft()).picks,draft.picks)
    assert.equal(await val('#notes'),'')
    assert.match(await text('#plan'),/投递 5 单.*薄荷配色.*失误即结束/)
    await js(()=>document.querySelector('#review-picks').scrollIntoView({block:'center'}))
    await shot(mobile?'three-review-touch':'three-review-desktop')
    assert.equal(await js(k=>sessionStorage.getItem(k),KEY),null)
    assert.equal(await js(k=>localStorage.getItem(k),sentinel),mobile?null:old)
    assert.equal(transfers.length,before)
    await act('send')
    if(!integrated){
      await wait(()=>document.title==='Isolated intake receiver')
      assert.deepEqual(await js(k=>JSON.parse(sessionStorage.getItem(k)),KEY),draft)
      await js(k=>sessionStorage.removeItem(k),KEY)
      continue
    }
    if(!mobile){
      await wait(()=>!!document.querySelector('dialog[open] [data-do="use-incoming"]'))
      assert.deepEqual(await js(k=>JSON.parse(sessionStorage.getItem(k)),KEY),draft)
      assert.equal(await js(k=>localStorage.getItem(k),sentinel),old)
      await act('use-incoming')
    }
    await wait(()=>!!document.querySelector('[data-do="check-deck"]'))
    assert.equal(transfers.length,before+1)
    assert.equal(await savedDraft(),null)
    const received=await js(k=>JSON.parse(localStorage.getItem(k)),sentinel)
    assert.deepEqual({text:received.text,picks:received.picks},draft)
    await act('check-deck')
    await wait(()=>document.querySelector('#handoff')?.dataset.status==='ready')
    assert.equal(await text('#original'),draft.text)
    assert.equal(await js(()=>document.querySelectorAll('#references li').length),3)
    const verifyVersion=async params=>{
      for(const [field,value] of Object.entries(params))assert.equal(await val('#editor [name="'+field+'"]'),String(value))
      assert.ok(await js(()=>document.querySelector('#editor [name="forgiving"]').disabled))
      assert.ok(await js(()=>document.querySelector('#editor option[value="dusk"]').disabled))
    }
    await verifyVersion(initial)
    await shot(mobile?'three-deck-touch':'three-deck-desktop')
    for(const [field,value] of Object.entries(patch))await select('#editor [name="'+field+'"]',String(value))
    await click('#edit')
    await wait(()=>document.querySelector('#edition').textContent==='第 2 版')
    await verifyVersion({...initial,...patch})
    await click('#save')
    await wait(()=>document.querySelector('#save-state').textContent==='已保存')
    const saved=await js(()=>JSON.parse(localStorage.getItem('zaochang.deck.shelf.v1'))[0].brief)
    assert.deepEqual(saved.original,draft)
    assert.deepEqual(saved.version.params,{...initial,...patch})
    await call('Page.reload',{ignoreCache:true})
    await wait(()=>document.querySelector('#handoff')?.dataset.status==='ready'&&document.querySelector('#edition').textContent==='第 2 版')
    await verifyVersion({...initial,...patch})
    await click('#restore')
    await wait(()=>document.querySelector('#edition').textContent==='第 3 版')
    await verifyVersion(initial)
    console.log(mobile?'390 touch':'1280 desktop','B original + 3 picks, strict locked, dusk excluded, version 2 saved and restored to initial parameters',saved.version.digest)
  }
}
async function verifySupport(sentinel){
  const {readFile}=await import('node:fs/promises')
  const cases=JSON.parse(await readFile(new URL('../../../docs/pm/tools/cross-reference-cases.json',import.meta.url),'utf8'))
  const totals=await js(async()=>{
    const {startsDeck,readyGame}=await import('/library/support.mjs')
    const {games}=await import('/library/database.mjs')
    const deck=games.flatMap(g=>g.moments.filter(m=>startsDeck(g,m)).map(()=>g.id))
    return [deck.length,new Set(deck).size,games.filter(readyGame).length]
  })
  assert.ok(totals[0]>=64&&totals[1]>=63)
  console.log('Browser support counts (actions, deck games, all ready)',totals)
  const label=q=>js(s=>document.querySelector(s).innerText,q)
  const hint=i=>label('[data-source-index="'+i+'"]')
  for(const [key,mobile] of [['deck',false],['deck',true],['grid',true]]){
    await resize(mobile?390:1440,mobile?844:980,mobile)
    await js(k=>localStorage.removeItem(k),sentinel)
    await load(false)
    const sample=cases[key]
    const packet={text:sample.text,picks:sample.picks.map(([,gameId,momentId,,priority])=>({gameId,momentId,priority}))}
    const before=transfers.length
    await fill('#idea',sample.text)
    await act('references')
    await click('#ready-only')
    for(const [index,[query,,id,,priority]] of sample.picks.entries()){
      await fill('#query',query)
      const selector='#results select[data-moment="'+id+'"]'
      const card='#results details:has(select[data-moment="'+id+'"])'
      if(!await js(q=>document.querySelector(q)?.open,card))await click(card+' summary')
      const line=await js(q=>{
        const el=document.querySelector(q)
        el.scrollIntoView({block:'center'})
        return el.closest('.moment').innerText
      },selector)
      assert.ok(line.includes(['玩法','画风','手感'][index]),line)
      assert.deepEqual((await savedDraft()).picks,packet.picks.slice(0,index))
      if(index===0&&key==='deck'){
        assert.match(await label(card+' summary'),/可用于组牌送货/)
        assert.match(line,/组建卡组.*\s*可开启组牌送货/)
        assert.doesNotMatch(line,/仅记录/)
        await shot(mobile?'support-search-touch':'support-search-desktop')
      }
      await select(selector,priority)
      await width()
    }
    await act('close','.dialog-footer')
    await reload()
    await act('next')
    await act('next')
    await reload()
    assert.deepEqual((await savedDraft()).picks,packet.picks)
    assert.deepEqual(await js(()=>[...document.querySelectorAll('#review-picks .ref-role')].map(e=>e.textContent)),['玩法','画风','手感'])
    if(key==='deck'){
      const retry='#review-picks select[data-moment="A1-forgiving"]'
      assert.match(await hint(0),/组牌送货/)
      assert.match(await hint(1),/墨线配色.*可改版/)
      assert.match(await hint(2),/已排除允许重选一次.*失误即结束/)
      await select(retry,'must')
      assert.match(await hint(2),/已锁定.*与默认值相同.*不变/)
      await js(()=>document.querySelector('#review-picks').scrollIntoView({block:'center'}))
      await shot(mobile?'support-default-touch':'support-default-desktop')
      await select(retry,'exclude')
    }else{
      assert.match(await hint(1),/已锁定.*霓虹/)
      assert.match(await hint(2),/仍为5 颗晶石.*不能选7 颗晶石/)
      await act('references')
      const [q,,id]=cases.variations.only.add
      await fill('#query',q)
      const extra='#results select[data-moment="'+id+'"]'
      assert.match(await js(s=>document.querySelector(s).closest('.moment').textContent,extra),/仅记录/)
      await select(extra,'prefer')
      await act('close','.dialog-footer')
      assert.match(await hint(3),/仅记录/)
      await click('#review-picks [data-do="remove"][data-index="3"]')
    }
    await width()
    await js(()=>document.querySelector('#review-picks').scrollIntoView({block:'center'}))
    await shot('support-'+key+(mobile?'-touch':'-desktop'))
    assert.equal(transfers.length,before)
    assert.equal(await js(k=>sessionStorage.getItem(k),KEY),null)
    await act('send')
    if(!integrated){
      await wait(()=>document.title==='Isolated intake receiver')
      assert.deepEqual(await js(k=>JSON.parse(sessionStorage.getItem(k)),KEY),packet)
      await js(k=>sessionStorage.removeItem(k),KEY)
      continue
    }
    const action=key==='deck'?'check-deck':'play'
    await wait(name=>!!document.querySelector('[data-do="'+name+'"]'),action)
    assert.equal(transfers.length,before+1)
    const received=await js(k=>JSON.parse(localStorage.getItem(k)),sentinel)
    assert.deepEqual({text:received.text,picks:received.picks},packet)
    await act(action)
    if(key==='deck'){
      await wait(()=>document.querySelector('#handoff')?.dataset.status==='ready')
      assert.match(await label('#note'),/7 单.*28 金币.*墨线.*失误即结束/)
      assert.equal(await val('#editor [name="forgiving"]'),'false')
      assert.equal(await js(()=>document.querySelector('#editor [name="forgiving"] option[value="true"]').disabled),true)
    }else{
      await wait(()=>!!document.querySelector('[data-field="target"][data-i="2"]'))
      assert.equal(await js(()=>document.querySelector('[data-field="target"][data-i="2"]').disabled),true)
      assert.equal(await js(()=>document.querySelector('[data-field="target"][data-i="0"]').disabled),false)
      assert.equal(await js(()=>document.querySelectorAll('[data-field="palette"]:disabled').length),3)
    }
    console.log('Review 05',key,mobile?'390 touch':'1440 desktop','3 refs restored, handed off and checked in editor')
  }
}
async function verifySwap(sentinel,old){
  const samples=[
    ['罪业烙印','steam-3219180-play-1u33fut','steam-3219180-option-grid'],
    ['Our Life: Now & Forever','steam-1622130-art-z89hcn','steam-1622130-option-mint'],
    ['无人','steam-3257490-play-zd1ucg','steam-3257490-option-calm']
  ]
  for(const mobile of [false,true]){
    await resize(mobile?390:1440,mobile?844:980,mobile)
    await load()
    const idea='林中的冒险',notes='目标 3 个。'
    await fill('#idea',idea)
    await act('references')
    const priority=mobile?'prefer':'must'
    const picks=[]
    for(const [query,raw,targetId] of samples){
      await fill('#query',query)
      const rawSelect='#results select[data-moment="'+raw+'"]'
      const card='#results .game:has(select[data-moment="'+raw+'"])'
      if(!await js(q=>document.querySelector(q).open,card))await click(card+'>summary')
      const first=await js(q=>document.querySelector(q+' select').dataset.moment,card)
      assert.equal(first,targetId)
      const visible=await js(q=>{
        const box=document.querySelector('.dialog-body').getBoundingClientRect()
        const rect=document.querySelector(q+' select').getBoundingClientRect()
        return rect.top>=box.top&&rect.bottom<=box.bottom
      },card)
      assert.equal(visible,true,'简化项选择框在可视区域 '+query)
      const row=card+' .moment:has(select[data-moment="'+raw+'"])'
      assert.match(await js(q=>document.querySelector(q).innerText,row),/原标签仅记入需求/)
      await select(rawSelect,'exclude')
      assert.equal(await js(q=>!!document.querySelector(q+' .swap'),row),false)
      await select(rawSelect,priority)
      picks.push({gameId:raw.split('-play-')[0].split('-art-')[0],momentId:raw,priority})
      await click(row+' .swap summary')
      await width()
      await act('swap-cancel',row)
      assert.deepEqual((await savedDraft()).picks,picks)
    }
    if(mobile){
      await click('#results .swap summary')
      await act('swap-confirm','#results')
      picks[2].momentId=samples[2][2]
      assert.deepEqual((await savedDraft()).picks,picks)
    }
    await act('close','.dialog-footer')
    await act('next')
    await act('next')
    await fill('#notes',notes)
    await reload()
    assert.deepEqual((await savedDraft()).picks,picks)
    for(const [i,[,raw,targetId]] of samples.entries()){
      if(picks[i].momentId===targetId)continue
      const row='#review-picks .pick-row:has(select[data-moment="'+raw+'"])'
      await click(row+' .swap summary')
      if(!i)await shot(mobile?'swap-07-touch':'swap-07-desktop')
      assert.deepEqual((await savedDraft()).picks,picks)
      await width()
      await act('swap-confirm',row)
      picks[i].momentId=targetId
      assert.deepEqual((await savedDraft()).picks,picks)
    }
    await reload()
    const draft=await savedDraft()
    assert.deepEqual({idea:draft.idea,notes:draft.notes,picks:draft.picks},{idea,notes,picks})
    assert.match(await inspect(),/与默认值相同/)
    assert.equal(await js(k=>sessionStorage.getItem(k),KEY),null)
    await act('send')
    await wait(()=>document.title==='Isolated intake receiver')
    assert.deepEqual(await js(k=>JSON.parse(sessionStorage.getItem(k)),KEY),{text:idea+'\n'+notes,picks})
    assert.equal(await savedDraft(),null)
    assert.equal(await js(k=>localStorage.getItem(k),sentinel),old)
    await js(k=>sessionStorage.removeItem(k),KEY)
    console.log(mobile?'390 touch':'1440 desktop',priority,'3 replacements + cancel, exclusion, 2 reloads, original draft and exact transfer OK')
  }
}
async function run(){
  await call('Browser.getVersion')
  const {targetId}=await call('Target.createTarget',{url:'about:blank'})
  sessionId=(await call('Target.attachToTarget',{targetId,flatten:true})).sessionId
  for(const method of ['Page.enable','Runtime.enable','Network.enable'])await call(method)
  if(!integrated)await call('Fetch.enable',{patterns:[{urlPattern:target,resourceType:'Document'}]})
  await resize(1440,900)
  await load()
  if(!process.argv.includes('--swap'))await shot('home')
  await width()
  assert.equal(await js(()=>localStorage.length+sessionStorage.length),0)
  const sentinel='zaochang.studio.v1.draft'
  const old=JSON.stringify({text:'合成旧稿，测试专用',picks:[],cover:'grid',editions:[],current:0,engine:null})
  await js((k,v)=>localStorage.setItem(k,v),sentinel,old)
  if(process.argv.includes('--swap'))return verifySwap(sentinel,old)
  if(process.argv.includes('--support'))return verifySupport(sentinel)
  if(process.argv.includes('--references'))return verifyThreeReferences(sentinel,old)
  if(process.argv.includes('--choices'))return verifyChoices(sentinel,old)
  const unchanged=async()=>{
    assert.equal(await js(k=>localStorage.getItem(k),sentinel),old)
    assert.equal(await js(k=>sessionStorage.getItem(k),KEY),null)
    assert.ok(await js(k=>Object.keys(sessionStorage).every(key=>key===k),DRAFT_KEY))
    assert.equal(transfers.length,0)
  }
  await act('unsure')
  await shot('choice')
  await pick('action','garden')
  await pick('palette','mint')
  await pick('pace','brisk')
  await pick('retry','strict')
  await act('next')
  assert.match(await val('#notes'),/配货。[\s\S]*薄荷绿[\s\S]*快节奏[\s\S]*严格/)
  await shot('review')
  await unchanged()
  await resize(390,844,true)
  await load()
  await shot('mobile')
  await width()
  await act('examples')
  await click('[data-do=example][data-index="2"]')
  await act('next')
  await width()
  await shot('mobile-answers')
  await pick('target','3')
  await pick('palette','ink')
  await pick('retry','forgiving')
  await act('next')
  await width()
  assert.match(await val('#notes'),/3 个/)
  await shot('mobile-review')
  await act('references')
  await fill('#query','星露谷')
  await width()
  await shot('mobile-refs')
  await unchanged()
  if(preview)return
  await act('close','.dialog-footer')
  assert.equal(await js(()=>document.querySelectorAll('#review-picks .pick-row').length),0)
  await unchanged()

  // No references from reading search results. Only the two explicitly chosen moments survive.
  await act('references')
  await select('#results select[data-moment="E2-mint"]','prefer')
  await select('#results select[data-moment="E2-unsupported"]','exclude')
  await fill('#query','原神')
  assert.match(await inspect(),/原神/)
  await select('#results select[data-moment="east-genshin-impact-play-1adry33"]','prefer')
  await fill('#query','光遇')
  await select('#results select[data-moment="SKY-calm"]','must')
  await fill('#query','蔚蓝')
  await select('#results select[data-moment="A1-forgiving"]','must')
  assert.match(await inspect(),/最多参考 3 款/)
  assert.equal(await val('#results select[data-moment="A1-forgiving"]'),'')
  await width()
  await act('close','.dialog-footer')
  assert.equal(await js(()=>document.querySelectorAll('#review-picks .pick-row').length),4)
  await click('[data-do="remove"][data-index="3"]')
  await click('[data-do="remove"][data-index="1"]')
  await select('#review-picks select[data-moment="E2-mint"]','must')
  assert.match(await inspect(),/暂未做到/)
  assert.match(await inspect(),/元素反应/)
  await unchanged()

  // Empty search, new user starts from a category and never has to name a title.
  await resize(320,680,true)
  await load()
  await width()
  await act('references')
  await fill('#query','本机测试没有此条目的字样zyx999')
  assert.match(await inspect(),/没找到合适的游戏/)
  await act('close','.dialog-footer')
  await act('categories')
  await click('[data-do=extra][data-id=coop]')
  await act('next')
  await width()
  await click('.trial-actions summary')
  await pick('action','grid')
  await pick('palette','mint')
  await pick('pace','calm')
  await act('next')
  await width()
  assert.match(await val('#notes'),/多人联机合作。/)
  assert.match(await inspect(),/没有联机/)
  await act('scope')
  assert.ok(await js(()=>document.activeElement.matches('.warning')))
  await act('back')
  await act('back')
  await pick('genre','route')
  await act('next')
  await act('next')
  assert.doesNotMatch(await val('#notes'),/多人联机|先试走方格/)
  await unchanged()
  const island='和三个朋友同时在线建一座岛',garden='无倒计时配货',grid='走方格，收集三颗晶石。'
  async function verifyInput(idea,tryChoice=false){
    await load()
    await fill('#idea',idea)
    await act('next')
    await width()
    assert.equal(await js(()=>document.querySelectorAll('[data-field="target"]').length),0)
    const content=await inspect()
    assert.doesNotMatch(content,/目标数只能|3、5、? ?或? ?7|一局完成多少/)
    if(idea===island){
      assert.match(content,/多人在线暂不支持[\s\S]*自由建造暂不支持[\s\S]*想保留设计单，还是另选可试动作/)
      assert.equal(await js(()=>document.querySelectorAll('.scope-limits li').length),2)
      assert.equal(await js(()=>document.querySelectorAll('[data-field=action][aria-pressed=true]').length),0)
      if(tryChoice){
        await shot(phone?'island-touch':'island-desktop')
        await click('.trial-actions summary')
        await width()
        await pick('action','grid')
        assert.match(await inspect(),/方格拾光/)
        await act('next')
        assert.equal(await val('#notes'),'先试走方格。')
        await act('back')
        await pick('action','grid')
      }
      await act('keep-design')
    }else{
      if(idea===garden)assert.match(content,/每单都有倒计时，不能关闭/)
      if(idea===grid)assert.match(content,/目标是 3 颗晶石/)
      await act('next')
    }
    await width()
    assert.equal(await val('#notes'),'')
    assert.equal(await js(()=>document.querySelector('blockquote').textContent),idea)
    assert.equal(await js(()=>document.querySelectorAll('#review-picks .pick-row').length),0)
    assert.doesNotMatch(await inspect(),/目标数只能|3、5、? ?或? ?7/)
  }
  for(const idea of [island,garden,grid]){
    await verifyInput(idea,true)
    await unchanged()
  }
  await resize(1280,800)
  for(const idea of [island,garden,grid]){
    await verifyInput(idea,true)
    await unchanged()
  }
  console.log('Three review cases passed at 320 touch and 1280 desktop. No implicit transfers or references.')
  await load()
  await fill('#idea','走方格，目标 3 个。')
  await act('next')
  assert.match(await inspect(),/还有什么想保留/)
  await fill('#notes','不要战斗。')
  await pick('palette','neon')
  await act('next')
  assert.equal(await val('#notes'),'不要战斗。\n霓虹配色。')
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13})
  await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13})
  await unchanged()
  await load()
  await fill('#idea','必须快节奏，必须慢节奏，开船。')
  await act('next')
  assert.match(await inspect(),/冲突/)
  assert.equal(await js(()=>document.querySelectorAll('.prompt').length),3)
  await act('next')
  assert.match(await inspect(),/冲突/)
  await unchanged()

  // A blocked browser should still allow composing, reviewing and copying by hand.
  const blocked=await call('Page.addScriptToEvaluateOnNewDocument',{source:
    "Object.defineProperty(window,'sessionStorage',{get(){throw Error('blocked')}})"})
  await load()
  await call('Page.removeScriptToEvaluateOnNewDocument',{identifier:blocked.identifier})
  assert.match(await inspect(),/暂存不可用/)
  await fill('#idea','走方格，收集三颗晶石。')
  await act('next')
  await act('next')
  await act('references')
  await fill('#query','星露谷')
  await select('#results select[data-moment="E2-mint"]','must')
  await act('close','.dialog-footer')
  await act('draft-copy')
  assert.match(await val('#copy-text'),/走方格[\s\S]*必须《星露谷/)
  await act('close','.dialog-footer')
  await act('send')
  assert.match(await inspect(),/无法暂存/)
  assert.equal(await js(k=>localStorage.getItem(k),sentinel),old)
  assert.equal(transfers.length,0)
  await load(false)
  assert.equal(await val('#idea'),'')

  // Simulate a failed autosave. Re-reading needs a conscious choice before replacing a newer edit.
  await fill('#idea','最初的想法')
  await act('next')
  await act('back')
  await fill('#idea','再试一次，走方格。')
  await reload()
  assert.equal(await val('#idea'),'再试一次，走方格。')
  await act('restore')
  assert.equal(await val('#idea'),'最初的想法')
  await js(()=>{window.oldSet=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error('quota')}})
  await fill('#idea','只在当前页面的新内容')
  await act('draft-read')
  assert.match(await inspect(),/替换本页内容/)
  await act('close','.dialog-footer')
  assert.equal(await val('#idea'),'只在当前页面的新内容')
  await js(()=>{Storage.prototype.setItem=window.oldSet})
  await act('draft-read')
  await act('draft-load')
  assert.equal(await val('#idea'),'最初的想法')
  await act('draft-discard')
  await act('close','.dialog-footer')
  assert.equal(await val('#idea'),'最初的想法')
  await act('draft-discard')
  await act('draft-confirm')
  assert.equal(await savedDraft(),null)
  await reload()
  assert.equal(await val('#idea'),'')
  await unchanged()
  console.log('Blocked storage, manual copy, re-read, original and confirmed discard passed.')

  // Text limits, whitespace, markup and storage failure. The compiler must not execute text.
  await load()
  const long='测'.repeat(MAX_TEXT+12)
  await fill('#idea',long)
  await reload()
  assert.equal(await val('#idea'),long)
  await act('next')
  await act('next')
  assert.equal(await js(()=>document.querySelector('#send').disabled),true)
  assert.match(await inspect(),/超出 12 字/)
  await act('edit-source')
  assert.equal(await val('#idea'),long)
  const markup='  给朋友做个走方格寻宝游戏，想要多人联机。\n<img src=x onerror="window.escaped=1">  '
  await fill('#idea',markup)
  await act('next')
  await act('next')
  await reload()
  assert.equal(await js(()=>document.querySelector('blockquote').textContent),markup)
  assert.equal(await js(()=>!!document.querySelector('blockquote img')||!!window.escaped),false)
  await load()
  const raw='想做个走方格的寻宝游戏，收集三颗晶石。'
  await fill('#idea',raw)
  await reload()
  assert.equal(await val('#idea'),raw)
  await act('next')
  await reload()
  assert.equal(await js(()=>document.querySelector('nav .active').dataset.index),'1')
  await act('next')
  assert.equal(await js(()=>document.querySelector('blockquote').textContent),raw)
  assert.equal(await js(()=>!!document.querySelector('blockquote img')||!!window.escaped),false)
  const note='慢节奏，允许重试。'
  await fill('#notes',note)
  await act('back')
  await act('next')
  assert.equal(await val('#notes'),note)
  await act('references')
  await fill('#query','星露谷')
  await select('#results select[data-moment="E2-mint"]','prefer')
  await reload()
  assert.equal(await val('#notes'),note)
  assert.equal(await val('#review-picks select'),'prefer')
  assert.equal(await js(()=>document.querySelector('blockquote').textContent),raw)
  assert.match(await inspect(),/已恢复本页草稿/)
  assert.equal(JSON.stringify(await savedDraft()).includes('星露谷'),false)
  assert.ok(await js(()=>document.querySelector('#draft-status').getBoundingClientRect().top>=0))
  await shot('draft-desktop')
  await unchanged()
  await js(()=>{window.oldSet=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new Error('unavailable')}})
  await act('send')
  assert.match(await inspect(),/无法暂存/)
  assert.equal((await savedDraft()).idea,raw)
  await unchanged()
  await js(()=>{Storage.prototype.setItem=window.oldSet;delete window.oldSet})
  await act('send')
  if(integrated)await wait(()=>!!document.querySelector('dialog[open] [data-do="use-incoming"]'))
  else await wait(t=>location.href===t,target)
  assert.equal(transfers.length,1)
  assert.equal(await savedDraft(),null)
  const expected={text:raw+'\n'+note,picks:[{gameId:'E2',momentId:'E2-mint',priority:'prefer'}]}
  if(!integrated){
    await wait(()=>document.title==='Isolated intake receiver')
    const json=await js(k=>sessionStorage.getItem(k),KEY)
    assert.deepEqual(JSON.parse(json),expected)
    assert.equal(await js(k=>localStorage.getItem(k),sentinel),old)
    assert.equal(await js(()=>localStorage.length),1)
    assert.equal(await js(()=>sessionStorage.length),1)
  }else{
    // Real Studio is a read-only dependency. Everything here runs inside our synthetic browser profile.
    assert.deepEqual(await js(k=>JSON.parse(sessionStorage.getItem(k)),KEY),expected)
    assert.deepEqual(await js(k=>JSON.parse(localStorage.getItem(k)),sentinel),JSON.parse(old))
    await act('keep-current')
    assert.equal(await js(k=>sessionStorage.getItem(k),KEY),null)
    assert.deepEqual(await js(k=>JSON.parse(localStorage.getItem(k)),sentinel),JSON.parse(old))
    await resize(390,844,true)
    await load(false)
    assert.equal(await val('#idea'),'')
    await fill('#idea',raw)
    await reload()
    assert.equal(await val('#idea'),raw)
    await act('next')
    await act('next')
    await fill('#notes',note)
    await act('references')
    await fill('#query','星露谷')
    await select('#results select[data-moment="E2-mint"]','must')
    await act('close','.dialog-footer')
    await reload()
    assert.equal(await val('#review-picks select'),'must')
    await select('#review-picks select','prefer')
    await reload()
    assert.equal(await val('#review-picks select'),'prefer')
    assert.equal(await val('#notes'),note)
    assert.equal(await js(()=>document.querySelector('blockquote').textContent),raw)
    assert.equal(await js(k=>localStorage.getItem(k),sentinel),old)
    assert.equal(await js(k=>sessionStorage.getItem(k),KEY),null)
    assert.ok(await js(()=>document.querySelector('#draft-status').getBoundingClientRect().top>=0))
    await shot('draft-touch')
    await act('send')
    await wait(()=>!!document.querySelector('dialog[open] [data-do="use-incoming"]'))
    assert.deepEqual(await js(k=>JSON.parse(sessionStorage.getItem(k)),KEY),expected)
    await act('use-incoming')
    await wait(k=>sessionStorage.getItem(k)===null,KEY)
    const draft=await js(k=>JSON.parse(localStorage.getItem(k)),sentinel)
    assert.equal(draft.text,expected.text)
    assert.deepEqual(draft.picks,expected.picks)
    const shelf=await js(()=>JSON.parse(localStorage.getItem('zaochang.studio.v1.shelf')))
    assert.ok(shelf.some(item=>item.data.text===JSON.parse(old).text))
    assert.equal(transfers.length,2)
    assert.equal(await savedDraft(),null)
    const history=await call('Page.getNavigationHistory')
    const previous=history.entries.slice(0,history.currentIndex).findLast(entry=>entry.url===intake)
    assert.ok(previous)
    await call('Page.navigateToHistoryEntry',{entryId:previous.id})
    await wait(()=>document.readyState==='complete'&&!!document.querySelector('#idea'))
    assert.equal(await val('#idea'),'')
    assert.equal(await savedDraft(),null)
    await reload()
    assert.equal(await val('#idea'),'')
    assert.deepEqual(await js(k=>JSON.parse(localStorage.getItem(k)),sentinel),draft)
    console.log('Studio integrated: desktop 1280 and touch 390 restored after reload, kept current on desktop, saved previous and accepted on touch. Back and reload stayed blank.')
    for(const idea of [island,garden,grid]){
      if(idea===grid)await resize(1280,800)
      await verifyInput(idea)
      if(idea===grid){
        await reload()
        assert.equal(await js(()=>document.querySelector('blockquote').textContent),idea)
        assert.equal(await val('#notes'),'')
      }
      await act('send')
      await wait(()=>!!document.querySelector('dialog[open] [data-do="use-incoming"]'))
      assert.deepEqual(await js(k=>JSON.parse(sessionStorage.getItem(k)),KEY),{text:idea,picks:[]})
      await act('use-incoming')
      await wait(k=>sessionStorage.getItem(k)===null,KEY)
      const received=await js(k=>JSON.parse(localStorage.getItem(k)),sentinel)
      assert.equal(received.text,idea)
      assert.deepEqual(received.picks,[])
      assert.equal(await js(()=>!!document.querySelector('[data-do="play"]')),idea===grid)
      const summary=await inspect()
      assert.doesNotMatch(summary,/目标数只能|3、5 或 7/)
      if(idea===garden)assert.match(summary,/每单都有倒计时，不能关闭/)
      if(idea===grid){
        await act('play')
        // The game mounts its stylesheet after creating controls. Wait for the real hit target.
        await wait(()=>{
          const up=document.querySelector('[data-zc-action="up"]')
          if(!up||!document.querySelector('#game link[rel="stylesheet"]')?.sheet)return false
          up.scrollIntoView({block:'center'})
          const r=up.getBoundingClientRect()
          return up.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        })
        for(let i=0;i<2;i++)await click('[data-zc-action="up"]')
        await wait(()=>/1\s*\/\s*3/.test(document.querySelector('#game').innerText))
      }
      console.log('Studio accepted unchanged with 0 references:',idea,idea===grid?'1/3 after two steps':'no play')
    }
    assert.equal(transfers.length,5)
  }
}
try{
  await run()
  assert.deepEqual(thirdParty,[])
  assert.deepEqual(errors,[])
  console.log('Browser OK')
} catch(e){
  console.error(errors,(await inspect().catch(()=>''))?.slice(0,350))
  throw e
} finally {
  sessionId=undefined
  const timeout=setTimeout(()=>{if(child.exitCode===null)child.kill()},4000)
  await Promise.race([call('Browser.close').catch(()=>{}),exit])
  await exit
  clearTimeout(timeout)
  if(path.dirname(profile)===path.resolve(here)&&path.basename(profile).startsWith('profile-'))await rm(profile,{recursive:true,force:true,maxRetries:6,retryDelay:200})
}
