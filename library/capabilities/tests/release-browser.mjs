// 仅测试临时浏览器上下文，页面请求只能访问能力库和本机玩法。
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {shortestPath} from '../../../production/rules.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const origin='http://127.0.0.1:47361'
const browser=await chromium.launch({headless:true,channel:process.env.CHANNEL||'msedge'})
try{
  for(const touch of [false,true]){
    const width=touch?390:1440
    const p=await browser.newPage({hasTouch:touch,isMobile:touch,viewport:{width,height:touch?844:960}})
    p.setDefaultTimeout(4800)
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.route('**/*',r=>{
      const url=new URL(r.request().url())
      if(url.origin!==origin||url.pathname.startsWith('/covers/')){
        errors.push(url.pathname)
        return r.abort()
      }
      return r.continue()
    })
    const click=selector=>touch?p.tap(selector):p.click(selector)
    const snap=async key=>{
      if(process.argv.includes('--record'))await p.screenshot({path:fileURLToPath(new URL('release-'+width+'-'+key+'.png',import.meta.url))})
    }
    const choose=async(q,tag,label)=>{
      await p.fill('#q',q)
      const selector='[data-entry="'+tag+'"]'
      await p.waitForSelector(selector+' small:has-text("'+label+'")')
      await click(selector)
      assert.ok(await p.isVisible('#game canvas'))
    }
    await p.goto(origin+'/library/capabilities/')
    await p.waitForSelector('#game canvas')
    await p.fill('#q','探索')
    await click('#ideaTab')
    await click('[data-entry="play 探索"]')
    assert.equal(await p.locator('#game canvas').count(),0)
    await click('#simplified button:has-text("方格寻路")')
    assert.equal(await p.getAttribute('#game','data-plan'),'grid-dusk-calm-forgiving-normal')
    await choose('提取快速决策的节奏','brisk','可调整节奏')
    assert.match(await p.textContent('#timing'),/15 步/)
    await choose('步行模拟','calm','与默认值相同')
    assert.match(await p.textContent('#timing'),/18 步/)
    await choose('罪业烙印','grid','把探索简化为方格寻路')
    await choose('Our Life: Now & Forever','mint','不含原作素材授权')
    assert.match(await p.textContent('#effect'),/不含原作素材授权/)
    await choose('无人','calm','与默认值相同')
    assert.match(await p.textContent('#effect'),/与默认值相同/)
    assert.equal(await p.getAttribute('#game','data-plan'),'grid-mint-calm-forgiving-normal')
    assert.match(await p.textContent('#timing'),/18 步/)
    await snap('default')
    for(const move of shortestPath(5))await click('[data-zc-action="'+move+'"]')
    await p.waitForSelector('.zcp-play[data-status=won]')
    assert.match(await p.textContent('.zcp-score'),/5 \/ 5/)
    await snap('won')
    await click('.zcp-restart')
    for(let i=0;i<2;i++)await click('[data-zc-action=up]')
    assert.match(await p.textContent('.zcp-score'),/1 \/ 5/)
    await p.fill('#q','出牌前慢慢心算')
    await p.waitForSelector('#list :text("不能单独开局")')
    assert.equal(await p.locator('#list [data-entry]').count(),0)
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
    assert.deepEqual(errors,[])
    console.log(width+'px · 原标签仅供设计 → 明确选择简化项 → 15 / 18 步 → 三款搜索 → 薄荷方格 5/5 → 重玩 1/5 → 仅组牌参数拦截')
    await p.close()
  }
}finally{await browser.close()}
