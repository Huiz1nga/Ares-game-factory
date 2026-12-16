// Readback can change browser rasterization after the first getImageData call.
// Compare before, after a rewind and after a repeated rewind, with and without
// accelerated Canvas. Never alter the user-visible preview renderer.
import {createRequire} from 'node:module'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const root=resolve(process.argv[2]||'.local/p21/cut100-c'),out=resolve(process.argv[3]||'.local/p21/rewind')
mkdirSync(out,{recursive:true})
const data=[]
for(const gpu of [false,true]){
 const b=await chromium.launch({executablePath:process.env.GAME_CHROME,headless:true,args:gpu?[]:['--disable-accelerated-2d-canvas']})
 const p=await b.newPage({offline:true,viewport:{width:850,height:850},reducedMotion:'reduce'})
 try{
  for(const n of [14,27,42,53,75,98]){
    await p.goto(pathToFileURL(join(root,n+'.html')).href)
    await p.locator('[data-take=watch]').click()
    const v=await p.evaluate(()=>{
      const dialog=document.querySelector('.zc-take[open]'),range=dialog.querySelector('.zc-take-controls input')
      const cv=dialog.querySelector('canvas'),ctx=cv.getContext('2d')
      const act=n=>{range.value=n;range.dispatchEvent(new Event('input',{bubbles:true}))}
      const pixels=()=>ctx.getImageData(0,0,cv.width,cv.height).data
      const diff=(a,b)=>{
        let sum=0,large=0,max=0
        for(let i=0;i<a.length;i+=4){
          const d=Math.max(...[0,1,2].map(j=>Math.abs(a[i+j]-b[i+j])))
          sum+=d;max=Math.max(d,max);if(d>12)large++
        }
        return {mean:sum/(cv.width*cv.height),large,max}
      }
      const a=pixels();act(range.max);const end=pixels();act(0);const b=pixels();act(range.max);const end2=pixels()
      act(0);const c=pixels();act(range.max);act(0);const d=pixels()
      return {initial:diff(a,b),repeat:diff(b,c),stable:diff(c,d),end:diff(end,end2)}
    })
    data.push({gpu,n,...v})
    console.log(gpu?'accel':'software',n,v.initial.large,v.repeat.large,v.stable.large,v.end.large)
  }
 }finally{await b.close()}
}
writeFileSync(join(out,'report.json'),JSON.stringify(data,null,2)+'\n')
assert.equal(data.length,12)
