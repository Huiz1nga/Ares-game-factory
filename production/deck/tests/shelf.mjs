import assert from 'node:assert/strict'
import {join} from 'node:path'
import {mkdir,readFile,readdir,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {setTimeout as sleep} from 'node:timers/promises'
import {cases,second,online,packet} from './pm-cases.mjs'
import {intakeKey,shelfKey} from '../protocol.mjs'
import {dispatch} from '../api.mjs'

const evidence=new URL('./editions/',import.meta.url)
async function retain(name,data) {
  if(!process.argv.includes('--evidence'))return
  await mkdir(evidence,{recursive:true})
  const path=new URL(name,evidence)
  try {await writeFile(path,data,{flag:'wx'})}
  catch(e) {if(e.code!=='EEXIST')throw e}
  assert.equal(await readFile(path,'utf8'),data)
}

export async function exerciseShelf({call,size,wait,inspect,action,tap,capture,requests,profile,url}) {
  const output=[]
  const rows=()=>inspect("JSON.parse(localStorage.getItem('"+shelfKey+"')||'[]')")
  const next=async(target,state='ready')=>{
    await inspect('window.oldPage=true')
    if(target==='refresh')await call('Page.reload',{ignoreCache:true})
    else await call('Page.navigate',{url:target})
    await wait("!window.oldPage && document.readyState==='complete' && document.querySelector('#handoff')?.dataset.status")
    assert.equal(await inspect("document.querySelector('#handoff').dataset.status"),state,await inspect('document.body.innerText'))
    assert.equal(await inspect('window.events'),state==='ready'?1:0)
    assert.equal(await inspect('document.documentElement.scrollWidth<=innerWidth'),true)
    if(state!=='ready') {
      assert.ok(await inspect("document.querySelector('#delivery').hidden"))
      assert.equal(await inspect('document.querySelectorAll(".zd-game").length'),0)
    }
  }
  async function transfer(data,state) {
    await inspect("sessionStorage.setItem('"+intakeKey+"',"+JSON.stringify(JSON.stringify(data))+")")
    await next(url+'?brief=1',state)
  }
  const idle=()=>wait("!document.querySelector('#edit').disabled")
  async function stage(n,params) {
    await idle()
    await wait("document.querySelector('#edition').textContent==='第 "+n+" 版'")
    assert.deepEqual(await inspect('window.latest.params'),params)
    assert.equal(await inspect("document.querySelectorAll('#history li').length"),n)
  }
  async function collect(item,n) {
    const folder=join(profile,'downloads',item.name+n)
    await mkdir(folder,{recursive:true})
    await call('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:folder})
    async function get(selector,suffix) {
      await tap(selector)
      await idle()
      for(let i=0;i<100;i++) {
        const name=(await readdir(folder)).find(x=>x.endsWith(suffix))
        if(name)return join(folder,name)
        await sleep(40)
      }
      throw Error('未收到下载 '+suffix+' '+await inspect("document.querySelector('#feedback').textContent"))
    }
    const jsonPath=await get('#download-json','.json')
    const htmlPath=await get('#download-html','.html')
    const json=await readFile(jsonPath,'utf8')
    const brief=JSON.parse(json)
    assert.equal(brief.version.id,'v'+n)
    assert.deepEqual(brief.original,item.original)
    assert.equal(brief.choice,item.choice)
    const file=await dispatch({op:'export',brief})
    const html=await readFile(htmlPath,'utf8')
    assert.equal(file.html,html)
    assert.ok(!html.includes(item.original.text))
    const id=item.name+'-v'+n+'-'+file.sha256.slice(0,12)
    await retain(id+'.json',json)
    await retain(id+'.html',html)
    const result={name:item.name,n,params:brief.version.params,sha256:file.sha256,file:pathToFileURL(htmlPath).href}
    output.push(result)
    console.log(id,'已下载并复核',brief.version.changes)
    return result
  }
  async function scenario(name,n) {
    const act=async(...actions)=>{for(const a of actions)await action(a)}
    await act('far','card3','send')
    if(name==='A') {
      if(n===2) {
        assert.equal(await inspect('window.latest.phase'),'draft')
        assert.equal(await inspect('window.latest.fuel'),0)
      } else {
        assert.equal(await inspect('window.latest.reason'),'燃料不足')
        await act('reset','near','card1','send')
        assert.equal(await inspect('window.latest.score'),1)
      }
    } else {
      await act('pick1','far','card3','send')
      const result=await inspect('window.latest')
      assert.equal(result.fuel,0)
      assert.equal(result.score,1)
      assert.equal(result.retries,0)
      assert.equal(result.mistakes,1)
      if(n===2)assert.equal(result.status,'lost')
      else {
        assert.equal(result.status,'playing')
        assert.equal(await inspect("window.latest.hand[0]"),'whale')
        await act('card1','send','pick1','near')
        const fruit=await inspect("window.latest.hand.indexOf('fruit')+1")
        assert.ok(fruit>0)
        await act('card'+fruit,'send')
        assert.equal(await inspect('window.latest.status'),'won')
        assert.equal(await inspect('window.latest.coins'),16)
      }
    }
    await action('reset')
    assert.equal(await inspect('window.latest.score'),0)
  }

  await call('Page.navigate',{url})
  await wait('window.latest?.status==="playing" && document.readyState==="complete"')
  await transfer(packet(second),'needs_input')
  await transfer(packet(online),'unsupported')
  assert.deepEqual(await rows(),[])
  for(const item of cases) {
    const {name,original,choice,params,patch}=item
    const changed={...params,...patch}
    await size(name==='A'?1290:360,890,name!=='A')
    await transfer(packet(original,choice),'ready')
    await stage(1,params)
    assert.equal(await inspect("document.querySelector('#original').textContent"),original.text)
    if(choice==='deck')assert.equal(await inspect("document.querySelector('#selection').hidden"),false)
    await scenario(name,1)
    const base=await collect(item,1)
    const [key,val]=Object.entries(patch)[0]
    await inspect(`(()=>{const field=document.querySelector('#editor').elements.${key};field.value='${val}';field.dispatchEvent(new Event('change',{bubbles:true}))})()`)
    assert.equal(await inspect("document.querySelector('#download-html').disabled"),true)
    await tap('#edit')
    await stage(2,changed)
    await next('refresh')
    await stage(2,changed)
    await scenario(name,2)
    const edited=await collect(item,2)
    assert.notEqual(base.sha256,edited.sha256)
    await tap('#save')
    await wait("location.search.startsWith('?saved=')")
    const saved=await inspect('location.href')
    const row=(await rows()).find(x=>x.id===new URL(saved).searchParams.get('saved'))
    assert.equal(row.brief.version.id,'v2')
    assert.deepEqual(row.brief.version.params,changed)
    assert.equal(row.brief.choice,choice)
    await inspect("document.querySelector('#delivery').scrollIntoView({block:'center'})")
    await sleep(90)
    await capture('shelf-'+name)
    await inspect("sessionStorage.removeItem('"+intakeKey+"');sessionStorage.removeItem('zaochang.deck.pending.v1')")
    await call('Page.navigate',{url:'about:blank'})
    await wait("location.href==='about:blank'")
    await call('Page.navigate',{url:new URL('/studio/',url).href})
    await wait("document.readyState==='complete' && !!document.querySelector('[data-do=shelf]')")
    await tap('[data-do=shelf]')
    const entry='[data-do="open-deck"][data-key="'+row.id+'"]'
    await wait('!!document.querySelector('+JSON.stringify(entry)+')')
    assert.match(await inspect('document.querySelector('+JSON.stringify(entry)+').innerText'),/v2/)
    await tap(entry)
    await wait("document.querySelector('#handoff')?.dataset.status==='ready'")
    assert.equal(await inspect("location.href"),saved)
    await stage(2,changed)
    console.log(name,'已从创作室我的作品找回 v2')
    await tap('#restore')
    await stage(3,params)
    await scenario(name,3)
    const restored=await collect(item,3)
    assert.equal(restored.sha256,base.sha256)
    await tap('#versions summary')
    await tap('[data-source="v2"]')
    await stage(4,changed)
    await transfer(packet(online),'unsupported')
    await next(saved)
    await stage(2,changed)
    assert.deepEqual((await rows()).find(x=>x.id===row.id),row)
  }
  assert.equal((await rows()).length,2)
  await inspect(`(()=>{const key='${shelfKey}',list=JSON.parse(localStorage.getItem(key));list[0].brief.version.params.target=9;localStorage.setItem(key,JSON.stringify(list))})()`)
  await next('refresh','needs_input')
  await next(url+'?saved=bad-id','needs_input')
  await call('Network.enable')
  await call('Network.setCacheDisabled',{cacheDisabled:true})
  await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
  for(const f of output) {
    await inspect('window.oldPage=true')
    await call('Page.navigate',{url:f.file})
    await wait('!window.oldPage && document.readyState==="complete" && window.latest?.status==="playing"')
    assert.equal(await inspect('navigator.onLine'),false)
    assert.deepEqual(await inspect('window.latest.params'),f.params)
    await scenario(f.name,f.n)
  }
  assert.deepEqual(requests,output.map(f=>f.file))
  console.log('合成交付完成 · 两份本机作品，六组 HTML + JSON，六次断网行为重验，外部资源为零')
}
