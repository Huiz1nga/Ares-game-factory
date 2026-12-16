// Self-contained browser exercise. Capture visible outcomes. No synthetic pass attributed to an iPhone.
import {createRequire} from 'node:module'
import {writeFile,mkdir,readFile} from 'node:fs/promises'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const source=new URL('Pocket/Media/Studio.html',import.meta.url)
const dest=resolve(process.argv[2]||'MacChecks/browser')
await mkdir(dest,{recursive:true})
const browser=await chromium.launch({headless:true,...(process.env.GAME_CHROME?{executablePath:process.env.GAME_CHROME}:{})})
const result={source:createHash('sha256').update(await readFile(source)).digest('hex'),browser:browser.version(),cases:[],originals:[],external:[],errors:[],iPhoneTested:false,humanEvidence:false}
async function setup(width,height,mobile){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,acceptDownloads:true})
  await ctx.route(/^https?:/,route=>{result.external.push(route.request().url().slice(0,80));return route.abort()})
  const p=await ctx.newPage()
  p.on('pageerror',e=>result.errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')result.errors.push(m.text().slice(0,100))})
  return {ctx,p}
}
const shot=(p,id)=>p.screenshot({path:resolve(dest,id+'.jpg'),quality:91,type:'jpeg'})
const data=async(p,b)=>{const down=p.waitForEvent('download');await b.click();const d=await down;return JSON.parse(await readFile(await d.path(),'utf8'))}
async function checkSize(p){
  const layout=await p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,
    ...['start','restart','restore','pad','dash','render'].map(id=>{
      const r=document.getElementById(id).getBoundingClientRect()
      return [r.left,r.right,r.height]
    })])
  assert.ok(layout[1]<=layout[0]+1,JSON.stringify(layout))
  for(const [l,r,h]of layout.slice(2))assert.ok(l>=-1&&r<=layout[0]+1&&h>=40,JSON.stringify(layout))
}
try{
for(const [width,height,mobile,quality]of [[390,844,true,'base'],[844,390,true,'gl'],[320,685,true,'sharp'],[1280,960,false,'gl']]){
  const {ctx,p}=await setup(width,height,mobile)
  try{
    await p.goto(source.href)
    assert.equal(await p.locator('#view').getAttribute('data-tick'),'360')
    await p.locator('#render').selectOption(quality)
    if(quality!=='base')await p.locator('#size').selectOption(width===320?'1920':'1440')
    assert.equal(await p.locator('#render').inputValue(),quality,await p.locator('#error').textContent())
    await p.evaluate(()=>scrollTo(0,0))
    await checkSize(p)
    await shot(p,'scene-'+width)
    if(mobile){
      const r=await p.locator('#pad').boundingBox()
      const agent=await ctx.newCDPSession(p)
      const send=(type,points)=>agent.send('Input.dispatchTouchEvent',{type,touchPoints:points})
      await send('touchStart',[{x:r.x+r.width/2,y:r.y+r.height*.84,id:3}])
      await p.waitForFunction(()=>Number(document.querySelector('#view').dataset.tick)>=415,null,{timeout:10000})
      await send('touchEnd',[])
    }else{
      await p.locator('h1').click()
      await p.keyboard.down('ArrowDown')
      await p.waitForFunction(()=>Number(document.querySelector('#view').dataset.tick)>=415)
      await p.keyboard.up('ArrowDown')
    }
    await p.locator('#score').filter({hasText:'1 / 5'}).waitFor({timeout:5500})
    await p.locator('#start').click()
    const tick=Number(await p.locator('#view').getAttribute('data-tick'))
    await shot(p,'success-'+width)
    await p.locator('#render').selectOption(quality==='gl'?'sharp':'gl')
    assert.equal(Number(await p.locator('#view').getAttribute('data-tick')),tick)
    assert.ok((await p.locator('#score').innerText()).includes('1 / 5'))
    await p.locator('#world').selectOption('neon')
    await p.locator('#feel').selectOption('weight')
    await p.locator('#target').selectOption('3')
    assert.ok((await p.locator('#score').innerText()).includes('0 / 3'))
    assert.equal(await p.locator('#view').getAttribute('data-tick'),'0')
    const receipt=await data(p,p.locator('#copy'))
    assert.deepEqual(receipt,{engine:'traverse',world:'neon',feel:'weight',pattern:'sweep',seed:171,target:3,difficulty:'normal'})
    await p.locator('#render').selectOption('gl')
    await p.locator('#size').selectOption('960')
    await p.locator('#replay').click()
    await p.waitForFunction(()=>Number(document.querySelector('#view').dataset.tick)>=50)
    await p.locator('#start').click()
    await p.locator('summary').click()
    const m=await data(p,p.locator('#save'))
    assert.equal(m.mode,'replay');assert.equal(m.recipe.world,'alpine');assert.equal(m.recipe.target,5)
    assert.ok(m.sampleCount>0&&m.p50>0&&m.p95>=m.p50&&m.p99>=m.p95)
    assert.equal(m.path,'gl');assert.equal(m.complete15min,false)
    await writeFile(resolve(dest,'web-'+width+'.json'),JSON.stringify(m,null,2)+'\n')
    result.cases.push({width,height,quality,touch:mobile,releaseScore:1,tick,keptOnChange:true,config:receipt,realReplay:m.last})
    console.log('Input',width,quality,'1/5 paused at',tick,'saved three, replay',m.last)
  }finally{await ctx.close()}
}
const cards=JSON.parse(await readFile(new URL('Pocket/Media/Catalog.json',import.meta.url),'utf8'))
for(const {id,config} of cards){
  const {ctx,p}=await setup(390,844,true)
  try{
    let html=await readFile(new URL('Pocket/Media/clip-'+id+'.html',import.meta.url),'utf8')
    const initial=html.match(/<script type="application\/json" id="zc-config">([^<]+)</)[1]
    const edited={...config,target:7,feel:'snap',world:'neon'}
    const file=resolve(dest,'export-'+id+'.html')
    await writeFile(file,html.replace(initial,()=>JSON.stringify(edited,Object.keys(edited).sort())))
    await p.goto(pathToFileURL(file).href)
    await p.locator('#targets [data-target="7"][aria-pressed=true]').waitFor({timeout:5000})
    const before=await p.locator('#target-caption').innerText()
    await p.locator('#targets [data-target="3"]').click()
    const after=await p.locator('#target-caption').innerText()
    assert.ok(before.includes('7')&&after.includes('3'))
    const save=p.locator('button').filter({hasText:/下载这一版|下载新版本|下载我的版本|下载改版/}).first()
    if(await save.count()!==1)throw Error('check download control: '+(await p.locator('button').allTextContents()).join(' ').slice(0,330))
    const d=p.waitForEvent('download');await save.click();const again=await d
    const p2=await ctx.newPage();p2.on('pageerror',e=>result.errors.push(e.message))
    const bytes=await readFile(await again.path(),'utf8')
    const second=JSON.parse(bytes.match(/<script type="application\/json" id="zc-config">([^<]+)</)[1])
    assert.equal(second.target,3);assert.equal(second.feel,'snap');assert.equal(second.world,'neon')
    const file2=resolve(dest,'again-'+id+'.html')
    await writeFile(file2,bytes)
    await p2.goto(pathToFileURL(file2).href)
    await p2.locator('#targets [data-target="3"][aria-pressed=true]').waitFor({timeout:4000})
    result.originals.push({id,before,after,reopened:true})
    console.log('Share',id,before,after)
  }finally{await ctx.close()}
}
assert.deepEqual(result.external,[]);assert.deepEqual(result.errors,[])
result.pass=true
}finally{
 await browser.close()
 await writeFile(resolve(dest,'web.json'),JSON.stringify(result,null,2)+'\n')
}
