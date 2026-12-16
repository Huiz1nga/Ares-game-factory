// 所有正例的确认字段必须来自实际下载。只在拒绝用例中构造伪造的确认。
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'

async function playRebuild(browser,path,target,phone){
  const p=await browser.newPage({offline:true,hasTouch:phone,isMobile:phone,
    viewport:phone?{width:390,height:844}:{width:1440,height:980}})
  const errors=[]
  p.setDefaultTimeout(5000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('外部请求')})
  try{
    await p.goto(pathToFileURL(path).href)
    const step=async key=>{
      const btn=p.locator('[data-zc-action="'+key+'"]').first()
      if(phone)await btn.tap()
      else await btn.click()
    }
    const score=p.locator('.zcp-score')
    const expect=n=>score.filter({hasText:new RegExp(n+'\\s*/\\s*'+target)}).waitFor()
    await expect(0)
    await step('up')
    await step('up')
    await expect(1)
    await step('reset')
    await expect(0)
    assert.deepEqual(errors,[])
  }finally{await p.context().close()}
}

export async function delivery(browser,p,{fixture,action,dir,run,refuse,hash,download,phone}){
  const width=p.viewportSize().width
  const modal=p.locator('#sheet[open]')
  const events=[]
  p.on('download',file=>events.push(file.suggestedFilename()))
  const press=loc=>phone?loc.tap():loc.click()
  const click=key=>press(action(p,key))
  const scope=async target=>{
    const count=events.length
    await click('brief')
    await modal.locator('[data-do=accept-scope]').waitFor()
    const text=await modal.innerText()
    assert.match(text,/确认这次交付的范围/)
    assert.match(text,new RegExp('收集\\s*'+target+'\\s*颗晶石'))
    assert.match(text,/霓虹/)
    assert.match(text,new RegExp('开局有\\s*'+(target===5?18:14)+'\\s*步'))
    assert.match(text,/只保留在设计单中的要求[\s\S]*《战锤任务》探索房间/)
    assert.match(text,/不会出现在本版试玩里/)
    assert.match(text,/只存原需求/)
    assert.match(text,/接受本版范围并下载/)
    assert.equal(await modal.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true)
    assert.equal(events.length,count,'未明确接受前不能发生文件下载')
  }
  async function cancel(target,escape=false){
    const count=events.length
    await scope(target)
    if(escape)await p.keyboard.press('Escape')
    else await press(modal.getByRole('button',{name:'返回修改'}))
    await modal.waitFor({state:'hidden'})
    assert.equal(events.length,count)
  }
  async function intent(target){
    await scope(target)
    const file=await download(p,'intent')
    await modal.waitFor({state:'hidden'})
    assert.equal(file.name,'造场-仅需求.json')
    const raw=JSON.parse(file.bytes)
    assert.equal(raw.format,'zaochang/reference-brief/1')
    assert.equal(raw.intent,fixture.intent)
    assert.equal(raw.sourceCount,3)
    assert.deepEqual(raw.picks,fixture.picks)
    assert.deepEqual(raw.references,fixture.references)
    assert.deepEqual(raw.prototype,{...fixture.prototype,params:{...fixture.prototype.params,target}})
    assert.ok(!Object.hasOwn(raw,'partial'))
    await refuse(raw)
    return raw
  }
  async function version(target,raw){
    const html=await download(p,'download')
    await scope(target)
    const file=await download(p,'accept-scope')
    await modal.waitFor({state:'hidden'})
    const accepted=JSON.parse(file.bytes)
    assert.deepEqual(accepted,{...raw,partial:fixture.partial})
    assert.match(html.name,/-部分试玩\.html$/)
    assert.equal(file.name,html.name.replace(/\.html$/,'.json'))
    const sha256=hash(html.bytes)
    assert.ok(html.name.includes(sha256.slice(0,8)))
    assert.ok(!html.bytes.includes(raw.intent)&&!html.bytes.includes('探索房间'))
    const path=join(dir,width+'-'+target+'.html')
    for(const out of [undefined,path]){
      const cmd=run(accepted,out)
      assert.equal(cmd.status,0,cmd.stderr)
      const result=JSON.parse(cmd.stdout)
      assert.equal(result.operation,out?'build':'edition')
      assert.equal(result.scope,'partial')
      assert.equal(result.humanEvidence,false)
      assert.deepEqual(result.partial,fixture.partial)
      assert.match(result.notice,/未实现.*探索房间/)
      assert.deepEqual(result.config.params,raw.prototype.params)
      assert.deepEqual(result.standalone,{bytes:html.bytes.length,sha256})
      if(out)assert.equal(result.output.verified,true)
    }
    assert.deepEqual(await readFile(path),html.bytes)
    await playRebuild(browser,path,target,phone)
    console.log(width+'px · '+html.name+' / JSON · '+html.bytes.length+' 字节 · '+sha256+' · 断网 0→1→0')
    return sha256
  }

  await cancel(5)
  await cancel(5,true)
  const before=await intent(5)
  await click('play')
  await p.waitForSelector('.zcp-score')
  const v1=await version(5,before)
  await cancel(5)
  const tune=p.locator('[data-do=tune][data-field=target]')
  assert.ok(await tune.filter({hasText:'7'}).isDisabled())
  await press(tune.filter({hasText:'3'}))
  const count=events.length
  await click('brief')
  assert.match(await p.innerText('#notice'),/先用新版重玩|放弃调整/)
  assert.equal(await modal.count(),0)
  await click('download')
  assert.match(await p.innerText('#notice'),/未应用/)
  assert.equal(events.length,count)
  await click('apply')
  await action(p,'versions').filter({hasText:'第 2 版'}).waitFor()
  await cancel(3)
  const changed=await intent(3)
  const v2=await version(3,changed)
  assert.notEqual(v1,v2)
  await click('versions')
  await press(modal.locator('[data-do=version][data-i="0"]'))
  await action(p,'versions').filter({hasText:'第 1 版'}).waitFor()
  await cancel(5)
  assert.deepEqual(await intent(5),before)
  assert.equal(events.length,7,'取消、关闭及未应用的改动均不能额外下载')
  console.log(width+'px · 返回修改、Esc、只存原需求、再确认、未应用拦截、跨版和恢复首版均通过')
  return [v1,v2]
}
