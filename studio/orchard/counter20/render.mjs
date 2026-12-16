// 可选实绘复核。所有请求在隔离的页面内应答，未连接项目服务。
import assert from 'node:assert/strict'
import { readFile, mkdtemp, rm } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const layout = [
  ['reserve','idle','松开不动'],
  ['reserve','hit','小单给下一位留一瓶'],
  ['reserve','miss','首单卖光'],
  ['balance','hit','先大后小'],
  ['balance','shortCoin','先小后大，少一币'],
  ['balance','miss','两次大单，少一瓶'],
  ['balance','skipPress','只榨一次，钱够了'],
  ['balance','fix','缺货后补好再卖'],
  ['balance','extra','多榨一次，再交大单']
]
const markup = `<!doctype html><meta charset="utf-8">
<style>
*{box-sizing:border-box}body{margin:0;padding:20px;background:#fff6df;color:#223c3e;font:15px "Microsoft Yahei",sans-serif}
main{display:grid;grid-template-columns:repeat(3,352px);gap:14px}
figure{margin:0;background:#fffdf6;border-radius:9px;overflow:hidden}
canvas{display:block;width:352px;height:198px}
figcaption,header{padding:8px 10px;display:flex;justify-content:space-between;align-items:baseline}
header{padding:0 0 14px}strong{font-size:19px}b{font-weight:600}small{font-size:14px}
.met b{color:#00694b}.missed b{color:#a3310b}
</style><header><strong>沙海果汁铺　交单时的钱和存货</strong>首单至少留 1 瓶　／　第 2 单交完至少有 22 币和 1 瓶　·　内部回放</header><main></main>`

export async function render(config,point,scripts,baseline) {
  const root=dirname(fileURLToPath(import.meta.url))
  const origin='http://127.0.0.1:47361'
  const sources=new Map()
  for(const path of ['production/forge/workshop/index.mjs','production/goals/index.mjs',
    'studio/forge/finish.mjs','studio/highlights/portable/baton.mjs','studio/orchard/counter20/judge.mjs']) {
    sources.set('/'+path,await readFile(new URL('../../../'+path,import.meta.url),'utf8'))
  }
  const goals=JSON.parse(await readFile(join(root,'goals.json'),'utf8')).goals
  const local=join(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
  const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
  const {chromium}=createRequire(import.meta.url)(process.env.PW_PATH || (existsSync(local)?local:'playwright'))
  const executablePath=process.env.BROWSER_PATH || (existsSync(edge)?edge:chromium.executablePath())
  const temp=await mkdtemp(join(root,'capture-'))
  const env=['TMP','TEMP','TMPDIR'].map(key=>[key,process.env[key]])
  let browser
  try {
    for(const [key] of env) process.env[key]=temp
    browser=await chromium.launch({headless:true,executablePath,args:['--disable-background-networking']})
    const page=await browser.newPage({viewport:{width:1124,height:750},deviceScaleFactor:1,serviceWorkers:'block'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.route('**/*',route=>{
      const u=new URL(route.request().url())
      if(u.origin===origin && u.pathname==='/') return route.fulfill({contentType:'text/html; charset=utf-8',body:markup})
      if(u.origin===origin && sources.has(u.pathname)) return route.fulfill({
        contentType:'text/javascript; charset=utf-8',body:sources.get(u.pathname)
      })
      errors.push(u.pathname)
      return route.abort()
    })
    await page.goto(origin)
    const snapshots=await page.evaluate(async ({config,point,scripts,goals,layout})=>{
      const { createScene }=await import('/production/forge/workshop/index.mjs')
      const { wrapGoal }=await import('/production/goals/index.mjs')
      const { decorate }=await import('/studio/forge/finish.mjs')
      const { batonKit }=await import('/studio/highlights/portable/baton.mjs')
      const { watch }=await import('/studio/orchard/counter20/judge.mjs')
      const make=decorate(wrapGoal(createScene))
      const states={}
      for(const [id,key,label] of layout) {
        const {scene}=batonKit().open(make,config,point)
        const check=watch(goals.find(x=>x.id===id))
        for(const [m,n] of scripts[id][key]) {
          const input={left:!!(m&1),right:!!(m&2),up:!!(m&4),down:!!(m&8),action:!!(m&16)}
          for(let i=0;i<n;i++){scene.step(1/60,input);check(scene.snapshot())}
        }
        const figure=document.createElement('figure')
        const canvas=document.createElement('canvas')
        canvas.width=960
        canvas.height=540
        scene.draw(canvas.getContext('2d'))
        const s=scene.snapshot()
        states[id+'/'+key]=s
        const cap=document.createElement('figcaption')
        const desc=document.createElement('b'), price=document.createElement('small')
        desc.textContent=label
        price.textContent=s.score+'单 · '+s.coins+'币 · '+s.goods+'瓶'
        cap.className=check(s)
        cap.append(desc,price)
        figure.append(canvas,cap)
        document.querySelector('main').append(figure)
      }
      return states
    },{config,point,scripts,goals,layout})
    for(const [id,key] of layout) {
      const name=id+'/'+key
      assert.deepEqual(snapshots[name],JSON.parse(JSON.stringify(baseline.get(name))))
    }
    assert.deepEqual(errors,[])
    const png=await page.screenshot({fullPage:true})
    return {png,summary:{version:browser.version(),canvas:'960×540',display:'352×198',
      matched:Object.keys(snapshots),errors}}
  } finally {
    if(browser) await browser.close()
    for(const [key,old] of env) {
      if(old===undefined) delete process.env[key]
      else process.env[key]=old
    }
    assert.equal(dirname(resolve(temp)),resolve(root))
    await rm(temp,{recursive:true,force:true,maxRetries:3})
  }
}
