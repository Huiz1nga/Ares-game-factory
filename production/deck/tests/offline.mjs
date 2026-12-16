import assert from 'node:assert/strict'
import {makeExamples} from './export.mjs'

// 以 file: 直接打开输出，完全阻断页面网络。DevTools 使用独立空白配置的回环调试通道。
export async function exerciseOffline({call,size,wait,inspect,action,tap,run,capture,requests}) {
  const {files,rejected}=makeExamples()
  assert.equal(files.length,6)
  assert.equal(rejected.length,9)
  assert.equal(new Set(files.map(f=>f.file.sha256)).size,4)
  await call('Network.enable')
  await call('Network.setCacheDisabled',{cacheDisabled:true})
  await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
  const expected=[]
  for(const {name,version:v,file,url} of files) {
    const mobile=name==='B'||v.id==='v3'
    const width=mobile?(v.id==='v2'?320:360):1280
    await size(width,mobile?820:870,mobile)
    const start=async reload=>{
      await inspect('window.wasLoaded=true')
      if(reload)await call('Page.reload',{ignoreCache:true})
      else await call('Page.navigate',{url})
      expected.push(url)
      await wait('!window.wasLoaded && document.readyState==="complete" && window.latest?.status==="playing"')
      assert.equal(await inspect('location.href'),url)
      assert.equal(await inspect('navigator.onLine'),false)
      assert.equal(await inspect('window.events'),1)
      assert.equal(await inspect('window.latest.score'),0)
      assert.equal(await inspect('window.latest.round'),1)
      assert.deepEqual(await inspect('window.latest.params'),v.params)
      assert.equal(await inspect("document.querySelector('.zd-game').dataset.palette"),v.params.palette)
      assert.equal(await inspect('document.documentElement.scrollWidth<=innerWidth'),true)
      assert.equal(await inspect('performance.getEntriesByType("resource").length'),0)
    }
    await start(false)
    if(v.id==='v2')await capture('offline-'+name)
    await run(v.params,v.proof.win,name+' '+v.id+' '+file.filename)
    await tap('.zd-end [data-act="reset"]')
    assert.equal(await inspect('window.latest.round'),2)
    assert.equal(await inspect('window.latest.score'),0)
    await action('card1')
    await start(true)
    assert.equal(await inspect('window.latest.card'),null)
    if(v.id==='v3')await run(v.params,v.proof.losses[name==='A'?0:1],name+' 断网重开负例')
  }
  assert.deepEqual(requests,expected,'应只有文件本身的 6 次打开和 6 次重载')
  console.log('合成演练 · 6 版打开、6 次重开、6 次刷新、2 条败路、9 次拒绝，外部资源请求为 0')
}
