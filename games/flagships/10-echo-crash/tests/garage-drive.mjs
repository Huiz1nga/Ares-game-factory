import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {garage} from '../src/garage.js'

const folder=process.argv[2]||'qa/garage'
mkdirSync(folder,{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']})
const log={network:[],errors:[],results:[]}
try{
 for(const [width,height] of [[1440,810],[844,390],[390,844]]){
   const mobile=width<1000
   const p=await b.newPage({viewport:{width,height},offline:true,isMobile:mobile,hasTouch:mobile})
   p.on('pageerror',e=>log.errors.push(e.message))
   p.on('console',msg=>{if(msg.type()==='error')log.errors.push(msg.text().slice(0,400))})
   p.on('request',r=>{if(/^https?:/.test(r.url()))log.network.push(r.url())})
   await p.goto(pathToFileURL('exports/Echo-Crash-Yard.html').href)
   const press=async(key,sel)=>mobile?p.locator(sel).tap():p.keyboard.press(key)
   await p.locator('body[data-ready]').waitFor()
   const read=async id=>await p.locator('#'+id).textContent()
   assert.match(await read('site'),/货场/)
   for(const id of [0,1,2,3]){
     await press(String(id+1),'[data-car="'+id+'"]')
     await p.waitForFunction(name=>document.querySelector('#gear').textContent.includes(name),garage[id].name)
     const size=await p.locator('#garage').boundingBox()
     assert.ok(size.x>=0&&size.x+size.width<=width+1)
     await p.waitForTimeout(140)
     await p.screenshot({path:folder+'/car'+id+'-'+width+'.png',scale:'css'})
   }
   await press('n','#dock')
   await p.locator('#site').filter({hasText:'泥湾'}).waitFor()
   assert.match(await read('gear'),/牵引车/)
   await press('b','#rush')
   await p.locator('#site').filter({hasText:'冲撞'}).waitFor()
   await press('n','#dock')
   await p.locator('#site').filter({hasText:'货场'}).waitFor()
   if(mobile){
     const btn=await p.locator('[data-key="KeyW"]').boundingBox()
     const session=await p.context().newCDPSession(p)
     await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:btn.x+12,y:btn.y+12}]})
     await p.waitForFunction(()=>+document.querySelector('#km').textContent>=20)
     await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   }else{
     await p.keyboard.down('w')
     await p.waitForFunction(()=>+document.querySelector('#km').textContent>=30)
     await p.keyboard.press('2')
     await p.keyboard.up('w')
   }
   assert.ok(await p.locator('#garage').isHidden())
   await p.screenshot({path:folder+'/tractor-'+width+'.png'})
   log.results.push([width,await read('site'),await read('km')])
   await press('r','#retry')
   await p.locator('#gear').filter({hasText:'牵引车'}).waitFor()
   assert.equal(await read('km'),'000')
   await p.close()
 }
 assert.deepEqual(log.errors,[]);assert.deepEqual(log.network,[])
}finally{console.log(log);writeFileSync(folder+'/results.json',JSON.stringify(log,null,2));await b.close()}
