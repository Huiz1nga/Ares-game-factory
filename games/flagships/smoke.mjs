// Launch the checked-in players from the same local file a teammate opens.
import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import { fileURLToPath } from 'node:url'
import { mkdir } from 'node:fs/promises'
const cards=new URL('index.html',import.meta.url)
const photos=new URL('preview/',cards)
const capture=process.argv.includes('--capture')
if(capture)await mkdir(photos,{recursive:true})
const browser=await chromium.launch({
  executablePath:process.env.GAME_CHROME||undefined,
  args:['--mute-audio','--enable-gpu']
})
const checks={
  async alpine(p){
    await p.locator('body[data-state=lobby]').waitFor()
    await p.locator('#start').click()
    await p.locator('body[data-state=play]').waitFor()
    await p.keyboard.press('a')
    await p.waitForFunction(()=>Number(document.querySelector('#timer').textContent.replace(/\D/g,''))>140)
    return p.innerText('#timer')
  },
  async echo(p){
    await p.locator('body[data-ready]').waitFor()
    assert.match(await p.innerText('#site'),/弯道激斗/)
    await p.keyboard.down('w')
    await p.waitForFunction(()=>Number(document.querySelector('#km').textContent)>40)
    await p.waitForTimeout(1350)
    await p.keyboard.up('w')
    return (await p.innerText('#km'))+' km/h'
  },
  async field(p){
    await p.locator('#route').click()
    await p.locator('#start').click()
    await p.locator('#pause').waitFor()
    await p.keyboard.down('j')
    await p.locator('#count').filter({hasText:'编队'}).waitFor()
    await p.waitForTimeout(1650)
    await p.keyboard.up('j')
    return p.innerText('#count')
  }
}
try{
  for(const [name,check] of Object.entries(checks)){
    const errors=[]
    const p=await browser.newPage({offline:true,viewport:{width:1152,height:648}})
    p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
    p.on('pageerror',err=>errors.push(err.message))
    await p.goto(cards.href)
    if(!capture)assert.equal(await p.locator('#'+name+' img').evaluate(img=>img.naturalWidth>0),true,name+' missing preview')
    await p.locator('#'+name).click()
    const result=await check(p)
    if(capture)await p.screenshot({path:fileURLToPath(new URL(name+'.jpg',photos)),quality:90})
    assert.deepEqual(errors,[])
    console.log(name, result)
    await p.close()
  }
}finally{await browser.close()}
