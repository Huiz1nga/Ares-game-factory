// 可选实绘。浏览器在内存中加载本地生产模块，逐步重播到指定时刻。
import assert from 'node:assert/strict'
import {readFile, mkdtemp, rm} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {createRequire} from 'node:module'
import {homedir} from 'node:os'
import {dirname,join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {readRecipe} from '../../forge/all.mjs'
import {compare} from './compare.mjs'

export async function capture(pictures) {
  const root=dirname(fileURLToPath(import.meta.url))
  const local=join(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
  const {chromium}=createRequire(import.meta.url)(process.env.PW_PATH || (existsSync(local)?local:'playwright'))
  const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
  const executablePath=process.env.BROWSER_PATH || (existsSync(edge)?edge:chromium.executablePath())
  const modules=new Map()
  for(const path of ['production/forge/workshop/index.mjs','production/goals/index.mjs',
    'studio/forge/finish.mjs','studio/highlights/portable/baton.mjs']){
    modules.set('/'+path,await readFile(new URL('../../../'+path,import.meta.url),'utf8'))
  }
  const runs={}
  for(const name of ['example','alternate']){
    const row=JSON.parse(await readFile(join(root,name+'.json'),'utf8'))
    runs[name]={...row,config:readRecipe(row.recipe).config}
  }
  const html=`<!doctype html><meta charset="utf-8"><style>
    body{margin:16px;background:#f4f2e8;color:#173f42;font:15px "Microsoft Yahei",sans-serif}
    header,footer{display:flex;justify-content:space-between;align-items:center}
    header{padding:4px 0}h1{font-size:19px;margin:0}section{margin-top:14px;display:grid;grid-template-columns:352px 352px;gap:10px}
    footer{margin-top:6px;background:#fffdf3;padding:9px;border-radius:5px}canvas{display:block;width:352px;height:198px}
    small{font-size:14px}strong{color:#8d3818}b{display:block;margin-bottom:5px}
    </style><header><h1>片中换一手</h1><small>左为原片，右为试玩　·　内部按键回放</small></header>
    <script>window.readDifference=${compare.toString()}</script>`
  const host='http://127.0.0.1:47361'
  const temp=await mkdtemp(join(root,'preview-'))
  const env=['TEMP','TMP','TMPDIR'].map(k=>[k,process.env[k]])
  let browser
  try{
    for(const [k] of env) process.env[k]=temp
    browser=await chromium.launch({headless:true,executablePath,args:['--disable-background-networking']})
    const page=await browser.newPage({viewport:{width:746,height:800},deviceScaleFactor:1,serviceWorkers:'block'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.route('**/*',route=>{
      const u=new URL(route.request().url())
      if(u.origin===host && u.pathname==='/') return route.fulfill({body:html,contentType:'text/html; charset=utf-8'})
      if(u.origin===host && modules.has(u.pathname)) return route.fulfill({
        body:modules.get(u.pathname),contentType:'text/javascript; charset=utf-8'
      })
      errors.push(u.pathname)
      return route.abort()
    })
    await page.goto(host)
    const observed=await page.evaluate(async ({runs,items})=>{
      const {createScene}=await import('/production/forge/workshop/index.mjs')
      const {wrapGoal}=await import('/production/goals/index.mjs')
      const {decorate}=await import('/studio/forge/finish.mjs')
      const {batonKit}=await import('/studio/highlights/portable/baton.mjs')
      const make=decorate(wrapGoal(createScene)), kit=batonKit()
      const flatten=r=>r.flatMap(([key,n])=>Array(n).fill(key))
      function tag(parent,node,label){
        const el=document.createElement(node)
        if(label) el.textContent=label
        parent.append(el)
        return el
      }
      const results=[]
      for(const {name,elapsed} of items){
        const {config,lead,clip,alternative,fork}=runs[name]
        const place=name==='example'?'果汁铺':'蛋糕铺'
        const row=tag(document.body,'section')
        const point=kit.seal(make,config,lead,54)
        const shots=[clip,alternative].map((script,i)=>{
          const {scene}=kit.open(make,config,point)
          const box=tag(row,'div')
          tag(box,'b',place+' · '+(elapsed/60).toFixed(1)+' 秒　'+(i?'换手':'原片'))
          const canvas=tag(box,'canvas')
          canvas.width=960;canvas.height=540
          const ctx=canvas.getContext('2d')
          const sequence=flatten(clip).slice(0,fork).concat(flatten(script).slice(fork,elapsed))
          for(let t=0;t<sequence.length;t++){
            const m=sequence[t]
            scene.step(1/60,{left:!!(m&1),right:!!(m&2),up:!!(m&4),down:!!(m&8),action:!!(m&16)})
            if(t===fork-1 || t===sequence.length-1) scene.draw(ctx)
          }
          return scene.snapshot()
        })
        const message=window.readDifference(config,...shots)
        const footer=tag(document.body,'footer')
        tag(footer,'strong',message.headline);tag(footer,'small',message.detail)
        results.push({shots,message})
      }
      return results
    },{runs,items:pictures.map(({name,elapsed})=>({name,elapsed}))})
    for(const [i,{name,x,y}] of pictures.entries()){
      assert.deepEqual(observed[i].shots,JSON.parse(JSON.stringify([x,y])))
      assert.deepEqual(observed[i].message,compare(runs[name].config,x,y))
    }
    assert.deepEqual(errors,[])
    const png=await page.screenshot({fullPage:true})
    return {png,summary:{version:browser.version(),matched:observed.length*2,canvas:'960×540',display:'352×198',errors}}
  } finally {
    if(browser) await browser.close()
    for(const [key,old] of env){
      if(old===undefined) delete process.env[key]
      else process.env[key]=old
    }
    assert.equal(dirname(resolve(temp)),resolve(root))
    await rm(temp,{recursive:true,force:true,maxRetries:3})
  }
}
