import {createRequire} from 'node:module'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir=resolve(process.env.ZC_SHOWCASE_DIR||'.local/p16/showcase')
const pageFile=resolve(process.argv[2]||join(dir,'index.html'))
const proof=JSON.parse(await readFile(join(dir,'proof.json')))
const sha=x=>createHash('sha256').update(x).digest('hex')
assert.equal(sha(await readFile(pageFile)),proof.sha256)
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const b=await chromium.launch({channel:'msedge',headless:true})
const errors=[],network=[],results=[]
const report={humanEvidence:false,offline:true,sha256:proof.sha256,results,errors,network}
try{
  for(const [width,height,reduced] of [[1366,930,false],[390,844,false],[320,716,true]]){
    const phone=width<600
    const p=await b.newPage({viewport:{width,height},hasTouch:phone,isMobile:phone,offline:true,reducedMotion:reduced?'reduce':'no-preference'})
    p.on('pageerror',e=>errors.push(e.message.slice(0,150)))
    await p.route(/^https?:/,r=>{network.push('external');return r.abort()})
    p.setDefaultTimeout(7200)
    const hit=el=>el[phone?'tap':'click']()
    const click=s=>hit(p.locator(s).first())
    const still=async name=>{
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true)
      if(!await p.isVisible('#panel'))assert(await p.locator('#take').evaluate(b=>b.getBoundingClientRect().bottom<=innerHeight+1))
      await p.screenshot({path:join(dir,width+'-'+name+'.jpg'),type:'jpeg',quality:92})
    }
    const download=async(fn,id)=>{
      const [d]=await Promise.all([p.waitForEvent('download'),fn()])
      const path=join(dir,width+'-'+id+'.html')
      await d.saveAs(path)
      return readFile(path)
    }
    await p.goto(pathToFileURL(pageFile).href)
    await p.waitForSelector('#list button[aria-pressed=true]')
    assert.equal(await p.locator('#list button').count(),3)
    for(let i=0;i<3;i++){
      await click('#list button:nth-child('+(i+1)+')')
      if(!reduced){
        const raw=async()=>sha(await p.locator('#screen').evaluate(c=>c.toDataURL()))
        const before=await raw()
        await p.waitForTimeout(550)
        assert.notEqual(before,await raw())
        await click('#toggle')
        const paused=await raw()
        await p.waitForTimeout(167)
        assert.equal(paused,await raw())
      }
      await click('#rewind')
      await still(i+'-cue')
      for(const choice of [0,1]){
        await click('[data-pick="'+choice+'"]')
        await p.waitForSelector('#outcome[data-has-result]')
        assert(!await p.isVisible('#problem'))
        assert.equal(await p.innerText('#label'),proof.checks[2*i+choice].action)
        await still(i+'-choice-'+choice)
      }
      const game=await download(()=>click('#save'),'case-'+i)
      assert.equal(sha(game),proof.checks[2*i].sha256)
      await click('#take')
      const f=p.frameLocator('#frame iframe')
      await f.locator('#game [data-start]').waitFor()
      assert.match(await f.locator('#game [data-start]').innerText(),/接手/)
      assert.equal((await f.locator('[data-score]').innerText()).replace(/\s/g,''),'1/5')
      await still(i+'-play')
      if(i===0){
        const action=f.locator('[data-key=action]')
        const original=phone?await action.boundingBox():null
        if(phone)await hit(f.locator('[data-key=right]'))
        else{
          await f.locator('[data-start]').focus()
          await p.keyboard.press('ArrowRight',{delay:45})
        }
        await p.waitForTimeout(290)
        if(phone){
          const live=await action.boundingBox()
          assert(original&&live&&Math.abs(live.x-original.x)<1&&Math.abs(live.y-original.y)<1,'the second tap must not move')
          await p.touchscreen.tap(original.x+original.width/2,original.y+original.height/2)
          ;(report.secondTap??=[]).push({width,before:original.y,after:live.y,x:original.x+original.width/2,y:original.y+original.height/2})
        }
        else await p.keyboard.press('Space',{delay:45})
        await f.locator('[data-score]').filter({hasText:'2 / 5'}).waitFor()
      }else{
        if(phone)await hit(f.locator(i===1?'[data-key=right]':'[data-key=up]'))
        else{
          await f.locator('[data-start]').focus()
          await p.keyboard.press(i===1?'ArrowRight':'ArrowUp',{delay:65})
        }
        await f.locator('#game .zcplay[data-state=playing]').waitFor()
      }
      await hit(f.locator('[data-target="3"]'))
      const other=await download(()=>hit(f.locator('#download')),'edited-'+i)
      assert(!other.equals(game))
      assert.match(other.toString(),/id="zc-baton">null</)
      const rx=await b.newPage({offline:true,viewport:{width,height},hasTouch:phone,isMobile:phone})
      rx.on('pageerror',e=>errors.push(e.message.slice(0,150)))
      await rx.route(/^https?:/,r=>{network.push('external');return r.abort()})
      await rx.goto(pathToFileURL(join(dir,width+'-edited-'+i+'.html')).href)
      await rx.waitForSelector('.zcplay[data-state=ready]',{timeout:5500})
      assert.equal((await rx.innerText('[data-score]')).replace(/\s/g,''),'0/3')
      await rx.close()
      await click('#back')
      await p.waitForSelector('#frame iframe',{state:'detached'})
      results.push({width,game:i+1,reduced,branches:2,exactFile:true,opened:true,edited:true,recipientScore:'0/3',sha256:sha(game),editedHash:sha(other)})
    }
    console.log('OK',width,'3 games / 6 branches / 3 full-file matches / 3 recipient edits')
    await p.close()
  }
  assert.deepEqual(errors,[]);assert.deepEqual(network,[])
}finally{
  await b.close()
  await writeFile(join(dir,'verified.json'),JSON.stringify(report,null,2)+'\n')
}
