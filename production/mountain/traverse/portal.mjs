import {harness,pathOf,sha} from '../../../checks/phase6/cut21/browser.mjs'
import {readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const dir=resolve(process.argv[2]||'.local/p22/traverse-rc3'),folder=resolve(process.argv[3]||join(dir,'preview'))
const root=join(folder,'山地特辑.html'),manifest=JSON.parse(readFileSync(join(dir,'pack.json')))
const {open,shot,report,close}=await harness(join(dir,process.argv[4]||'doors'))
let err
try{
 for(const f of manifest)if(f.name.endsWith('.html')){
   const buf=readFileSync(join(folder,f.name))
   assert.equal(sha(buf),f.sha256)
   assert.equal(buf.length,f.bytes)
 }
 report.sha=sha(readFileSync(root));report.doors=[]
 for(const [w,h] of [[1440,900],[1280,720],[390,844],[320,568],[844,390]]){
    const p=await open(pathOf(root),w,h,false,w===320?'reduce':'no-preference')
    await p.waitForFunction(skip=>{
     const film=document.getElementById('reel')
     return [...document.images].every(i=>i.complete&&i.naturalWidth>0)&&film.readyState>=2&&(skip||film.currentTime>.2)
    },w===320)
    await shot(p,'home-'+w)
    await p.locator('summary').click()
    const proof=await p.evaluate(()=>{
      const v=document.getElementById('reel')
      return {width:innerWidth,overflow:document.documentElement.scrollWidth-innerWidth,paused:v.paused,seconds:v.duration,
       links:[...document.links].map(a=>a.getAttribute('href')),outside:[...document.querySelectorAll('a,video,summary,h1,header>*')].filter(e=>{
          const b=e.getBoundingClientRect()
          return b.right>innerWidth+1||b.left< -1||b.width===0||b.height===0
       }).map(e=>e.textContent.slice(0,40))}
    })
    assert.equal(proof.overflow,0);assert.deepEqual(proof.outside,[])
    assert.equal(proof.paused,w===320);assert(proof.seconds>23&&proof.seconds<24)
    assert.equal(proof.links.length,7)
    assert.equal(new Set(proof.links).size,7)
    report.checks.push(proof)
    if(w===1440){
      for(const name of proof.links){
        const a=p.locator('a[href="'+name+'"]')
        const href=await a.evaluate(e=>e.href)
        assert.equal(fileURLToPath(href),join(folder,name))
        const q=await open(href,1200,795,false)
        const marker=name.includes('一山四项')?'#cine[open] #launch:enabled':name.includes('三环')?'#panel[data-kind=ready]':name.includes('可改版')?'#race:enabled':'#start:enabled'
        await q.locator(marker).waitFor({state:'visible',timeout:16000})
        report.doors.push({name,marker,title:await q.title()})
        await q.close()
      }
    }
    await p.close()
 }
}catch(e){err=e}finally{await close(err)}
