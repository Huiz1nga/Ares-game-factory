// 在临时浏览器空档中逐条点击接手、做我的版本、改路线、撤销和返回原片。
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {isolated} from './headless.mjs'
import {host,localAssets} from '../../season11/registered/assets.mjs'
import {lookup,href,toPath} from '../../model.mjs'
import {readRecipe} from '../../../forge/all.mjs'
import {clips} from '../manifest.mjs'

const rows=[]
const reduced=!process.argv.includes('--motion')
await isolated(async({request,route,evaluate})=>{
  await localAssets(request,route)
  await request('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:reduced?'reduce':'no-preference'}]})
  async function wait(fn,arg){
    for(let i=0;i<260;i++){
      try{
        const x=await evaluate(fn,arg)
        if(x)return x
      }catch(e){if(!/context.*destroyed|Cannot find context|Inspected target navigated/i.test(e.message))throw e}
      await new Promise(r=>setTimeout(r,55))
    }
    throw Error('等候超时 '+fn+' '+await evaluate(()=>[location.href,document.querySelector('#notice')?.textContent]))
  }
  const click=selector=>evaluate(s=>document.querySelector(s).click(),selector)
  const discovery=id=>wait(id=>location.pathname==='/studio/highlights/'&&
    new URLSearchParams(location.search).get('clip')===id&&document.querySelector('#media')?.readyState>=2&&
    document.querySelector('#media').currentSrc.endsWith('/'+id+'.mp4'),id)
  const studio=async(p,seed)=>{
    const entry=await wait(({id,seed})=>{
      if(location.pathname!=='/studio/forge/'||!document.querySelector('#player .zcplay[data-state=ready]')||
        !document.querySelector('#route:enabled'))return
      const state=JSON.parse(localStorage.getItem('zaochang.studio.v1.forge'))
      const saved=state?.entries[state.cursor]
      if(saved?.clip===id&&saved.options.seed===seed)return {version:1,ids:saved.ids,options:saved.options}
    },{id:p.id,seed})
    const recipe=readRecipe(entry)
    assert.deepEqual(recipe.ids,p.ids)
    assert.deepEqual(recipe.config,{...p.config,seed})
    return recipe.selections.map(s=>s.key)
  }
  for(const screen of [{width:1366,height:840,mobile:false},{width:390,height:844,mobile:true}])for(const c of clips){
    await request('Emulation.setDeviceMetricsOverride',{...screen,deviceScaleFactor:1})
    const p=lookup.get(c.id)
    await request('Page.navigate',{url:host+href(p.id)})
    await discovery(p.id)
    await click('#clutch')
    const link=await wait(()=>document.querySelector('#stage .zcplay[data-join]')&&document.querySelector('#after').getAttribute('href'))
    assert.equal(link,toPath(p.recipe,p.id))
    await click('#after')
    const original=await studio(p,p.config.seed)
    assert.deepEqual(original,c.sourceKeys)
    const paint=await evaluate(async config=>{
      const {decorate}=await import('/studio/forge/finish.mjs')
      const {withQuestArt}=await import('/studio/forge/visual-choice/live/draw.mjs')
      const {createScene}=await import('/production/forge/'+config.engine+'/index.mjs')
      async function hash(canvas){
        const rgba=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data
        const sha=await crypto.subtle.digest('SHA-256',rgba)
        return [...new Uint8Array(sha)].map(v=>v.toString(16).padStart(2,'0')).join('')
      }
      const still=matchMedia('(prefers-reduced-motion: reduce)').matches
      const quality=matchMedia('(max-width: 640px)').matches?'low':'normal'
      const draw=(layered,useComposition=true)=>{
        const cfg={...config}
        if(!useComposition)delete cfg.composition
        const cv=document.createElement('canvas')
        cv.width=960;cv.height=540
        decorate(withQuestArt(createScene,{quality,still}),layered)(cfg).draw(cv.getContext('2d',{alpha:false}))
        return hash(cv)
      }
      return {studio:await hash(document.querySelector('#player .zcplay canvas')),withArt:await draw(true),withoutArt:await draw(false),
        classic:await draw(true,false),quality,still,composition:document.querySelector('#composition')?.textContent,
        back:document.querySelector('#source-back').getAttribute('href'),label:document.querySelector('#edit-label').textContent}
    },p.config)
    if(paint.studio!==paint.withArt)console.log(p.id,screen,paint)
    assert.equal(paint.still,reduced)
    assert.equal(paint.studio,paint.withArt,'工作台应从新局开始并采用当前修饰')
    if(p.config.composition)assert.notEqual(paint.studio,paint.classic,'自选构图不应消失')
    assert.equal(paint.back,href(p.id))
    assert.ok(paint.label.includes(p.channel.name))
    await click('#route')
    const next=p.config.seed%9999+1
    assert.deepEqual(await studio(p,next),original)
    await click('#undo')
    assert.deepEqual(await studio(p,p.config.seed),original)
    await click('#source-back')
    await discovery(p.id)
    rows.push({id:p.id,screen,keys:original,paint,visualDifference:paint.withArt!==paint.withoutArt,changedSeed:next,restoredSeed:p.config.seed,returned:true})
    console.log(p.id,paint.quality,'配方一致，工作台新局，改路线、撤销、返回通过，初始画布修饰差异',paint.withArt!==paint.withoutArt)
  }
})
const out=new URL(reduced?'./remix.json':'./motion.json',import.meta.url)
if(process.argv.includes('--record'))writeFileSync(out,JSON.stringify(rows,null,2)+'\n',{flag:'wx'})
else assert.deepEqual(rows,JSON.parse(readFileSync(out)))
