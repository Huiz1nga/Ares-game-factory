// Exercise public buttons with identical timer increments for the two art-review observations.
import {harness,pathOf,sha} from '../../../checks/phase6/cut21/browser.mjs'
import {join,resolve} from 'node:path'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir=resolve(process.argv[2]||'.local/p22/traverse-final')
const old=resolve(process.argv[3]||'.local/p22/traverse-base')
const {open,shot,path,close,report}=await harness(join(dir,'compare'))
report.syntheticClock=true
const get=async p=>p.evaluate(()=>['timer','sections','count','stylePts','km'].map(x=>document.getElementById(x).innerText))
let error
try{
 for(const [width,height]of [[1280,760],[844,390]]){
   let prev
   for(const [file,kind] of [[join(old,'reference.html'),'old'],[join(dir,'燃雪山脊-全山接力.html'),'new']]){
     const p=await open(pathOf(file)+'?course=summit&sport=ski',width,height,true,'no-preference')
     await p.waitForFunction(()=>!document.querySelector('#start').disabled,null,{polling:50})
     assert.equal(await p.locator('#courseName').innerText(),'越峰联赛')
     await p.evaluate(()=>{document.getElementById('start').click()})
     const poses=[]
     for(const [steps,label] of [[58,'red'],[92,'blue'],[3,'flag']]){
       await p.evaluate(n=>{for(let i=0;i<n;i++)advanceDisplay(1000/60+.00005)},steps)
       poses.push(await get(p))
       await shot(p,kind+'-'+width+'-'+label)
     }
     await p.keyboard.press('p')
     await shot(p,kind+'-'+width+'-pause')
     assert((await p.locator('#details').innerText()).includes('检查点'))
     if(prev)assert.deepEqual(poses,prev);prev=poses
     const hash=sha(readFileSync(file))
     report.checks.push({width,height,kind,hash,poses})
     await p.close()
   }
 }
}catch(e){error=e}finally{await close(error)}
