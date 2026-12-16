// Hardware-free regression for the shared input and score components. Run on a browser host.
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {withBrowser} from './play.mjs'
import {attachMix,exportMix} from './mix.mjs'
import {contacts} from './contacts.mjs'
import {write} from './content.mjs'
import {measureControls} from './controls.mjs'
const output=process.argv[2]
assert(output&&!fs.existsSync(output),'check-interaction.mjs FRESH_FOLDER')
fs.mkdirSync(output,{recursive:true})
let browserLib
try{browserLib=createRequire(import.meta.url)('playwright')}catch{browserLib=createRequire(path.resolve('package.json'))('playwright')}
const kits=['runtime','tap','score'].map(n=>fileURLToPath(new URL('../kits/'+n+'.js',import.meta.url)))
await withBrowser(async()=>{
 const browser=await browserLib.chromium.launch({executablePath:process.env.GAME_CHROME||undefined,args:['--mute-audio','--no-proxy-server']})
 const summary=[]
 try{
  for(const color of ['lute','ceramic','hide','relay','tide']){
   const ctx=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:390,height:844}})
   const page=await ctx.newPage(),errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await attachMix(page)
   await page.goto('data:text/html;charset=utf-8,'+encodeURIComponent('<meta name="viewport" content="width=device-width,initial-scale=1"><style>button{width:98px;height:64px}body{touch-action:none}</style><button id="play">0</button><button id="sound">sound</button>'))
   for(const file of kits)await page.addScriptTag({path:file})
   await page.evaluate(color=>{
    const btn=document.querySelector('#play'),fx=ZC.score({color})
    fx.bind(document.querySelector('#sound'))
    const names=['step','land','jump','pick','prepare','serve','flag','win']
    ZC.tap(btn,()=>{fx.play(names[+btn.innerText]||'undo');btn.innerText=Number(btn.innerText)+1})
   },color)
   assert.deepEqual((await page.evaluate(measureControls)).clipped,[])
   const cd=await ctx.newCDPSession(page),b=page.locator('#play'),sound=page.locator('#sound')
   const point=async(type,x,y)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y}]:[]})
   const tap=async()=>{await point('touchStart',35,43);await point('touchEnd')}
   await point('touchStart',38,41);await point('touchMove',234,156);await point('touchEnd')
   assert.equal(await b.innerText(),'0','a drag off the button is a cancellation')
   await point('touchStart',32,45);await point('touchCancel')
   assert.equal(await b.innerText(),'0')
   for(let i=1;i<=5;i++){
    await tap()
    await page.waitForTimeout(79)
    assert.equal(await b.innerText(),String(i),'missed tap or duplicate compatibility click')
   }
   await sound.tap();assert.equal(await sound.getAttribute('aria-pressed'),'false')
   await tap();assert.equal(await b.innerText(),'6')
   await page.waitForTimeout(310);await sound.tap()
   assert.equal(await sound.getAttribute('aria-pressed'),'true')
   await page.mouse.click(45,38)
   await b.press('Enter')
   await page.waitForTimeout(1250)
   assert.equal(await b.innerText(),'8','swallowed mouse or keyboard click')
   await page.evaluate(()=>document.querySelector('#play').style.transform='translateY(811px)')
   assert.equal((await page.evaluate(measureControls)).clipped[0].control,'play')
   assert.deepEqual(errors,[])
   const mix=await exportMix(page,path.join(output,color))
   assert(mix.peak<.99&&mix.activeMs>=200,'excess or absent output for '+color)
   console.log(color,mix.peak.toFixed(3),mix.activeMs)
   summary.push({color,...mix})
   await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><style>body{touch-action:none;margin:0}button{width:140px;height:100px;touch-action:none}</style><button id="r">Go</button><button id="j">Jump</button>')
   await page.evaluate(()=>{
    for(const el of document.querySelectorAll('button')){
      el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);el.innerText='held'})
      el.addEventListener('pointerup',()=>el.innerText='released')
    }
   })
   const fx=contacts(cd)
   for(const [first,other] of [['j','r'],['r','j']]){
     await fx.down('r',45,60);await fx.down('j',180,60)
     await fx.up(first)
     assert.equal(await page.locator('#'+first).innerText(),'released','wrong contact released')
     assert.equal(await page.locator('#'+other).innerText(),'held','second contact not preserved')
     await fx.up(other)
     assert.equal(await page.locator('#'+other).innerText(),'released')
   }
   await ctx.close()
  }
 }finally{await browser.close()}
 write(path.join(output,'result.json'),summary)
})
