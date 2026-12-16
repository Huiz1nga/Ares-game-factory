import {browser,dir,sha} from './cdp.mjs'
import {verifyReceipt} from './evidence.mjs'
import {mkdir,mkdtemp,readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import assert from 'node:assert/strict'

const scratch=fileURLToPath(new URL('../../../.local/p18-w5/',import.meta.url))
await mkdir(scratch,{recursive:true})
const tmp=await mkdtemp(join(scratch,'isolated-'))
const output=await mkdtemp(join(dir,'screens-'))
console.log(output)
const file=name=>join(output,name)
const entry=join(tmp,'single.html')
const bytes=await readFile(join(dir,'index.html'))
await writeFile(entry,bytes,{flag:'wx'})
const log={time:new Date().toISOString(),source:sha(bytes),sessions:[],complete:false}
async function test(name,width,height,mobile,source,actions){
  const metrics={width,height,mobile}
  const session={name,metrics}
  log.sessions.push(session)
  await browser(tmp,output,metrics,async api=>{
    const {version,go,read,until,shot,tap,download,errors,blocked}=api
    Object.assign(session,{version,errors,blocked})
    await go(pathToFileURL(source).href)
    await until('document.querySelector("#time")?.textContent')
    assert.equal(await read('navigator.onLine'),false)
    session.fit=await read('document.body.scrollWidth<=innerWidth')
    assert.equal(session.fit,true)
    const info=id=>read('document.getElementById('+JSON.stringify(id)+').innerText')
    const snap=async n=>{await delay(60);await shot(name+'-'+n)}
    const tick=n=>until('parseInt(document.getElementById("time").innerText)>='+n,9000)
    const end=async()=>{await tick(90);await until('!document.querySelector("#save").disabled')}
    const trace=async n=>{
      if(!await read('document.querySelector("details").open'))await tap('summary',true)
      const path=file(name+'-'+n+'.json')
      await download('#trace',path)
      const data=JSON.parse(await readFile(path,'utf8'))
      session[n]=verifyReceipt(data)
      console.log(name,n,JSON.stringify(session[n].b))
      return session[n]
    }
    async function save(n){
      const path=file(n+'.html')
      session.download=await download('#save',path)
      const html=await readFile(path,'utf8')
      const match=html.match(/<script type="application\/json" id="takes">([^<]*)<\/script>/)
      assert.ok(match)
      session.takes=JSON.parse(match[1])
    }
    await actions({...api,info,snap,tick,end,trace,save,session})
    session.passed=true
  })
}
try{
  await test('keyboard',1366,900,false,entry,async({key,press,snap,info,tap,tick,end,trace,session})=>{
    await snap('start')
    await press('ArrowUp')
    await press('Escape')
    assert.match(await info('cue'),/取消/)
    await key('ArrowUp',true)
    await tick(16)
    await press('Space')
    await tick(24)
    await key('ArrowUp',false)
    await end()
    await snap('late')
    const {b}=await trace('late')
    assert.equal(b.score,2);assert.equal(b.hp,1)
    await tap('#pin',true)
    await tap('#earlier',true)
    await end()
    await snap('retry')
    const second=await trace('retry')
    assert.deepEqual(second.a,b)
    assert.equal(second.b.input.flash,b.input.flash-7)
    assert.equal(second.b.hp,2);assert.equal(second.b.score,2)
    session.diff=await info('diff')
    await tap('#speed',true)
    await key('ArrowUp',true)
    await end()
    await key('ArrowUp',false)
    await snap('lost')
    assert.equal((await trace('lost')).b.status,'lost')
  })
  await test('touch',390,844,true,entry,async({tap,snap,info,point,touch,tick,end,trace,save})=>{
    await snap('start')
    await tap('#play')
    await tick(4)
    await tap('#play')
    assert.match(await info('mode'),/停在这里/)
    await tap('#play')
    await end()
    await snap('demo')
    const up=await point('#up'),dash=await point('#dash')
    await touch('Start',up)
    await tick(9)
    await touch('Start',up,dash)
    await tick(24)
    await touch('End')
    await end()
    await snap('retry')
    const {b}=await trace('manual')
    assert.equal(b.score,2);assert.equal(b.hp,2)
    await tap('#b',true)
    await tick(3)
    await tap('#play')
    await tap('#up',true)
    await tap('#cancel',true)
    assert.match(await info('cue'),/取消/)
    await save('second')
  })
  await test('friend',360,740,true,file('second.html'),async({tap,point,touch,snap,info,trace,save,session})=>{
    await snap('open')
    const first=await trace('opened')
    assert.deepEqual(first,log.sessions[1].manual)
    const p=await point('#upTime',.47,.5,true)
    await touch('Start',p);await delay(45);await touch('End')
    await snap('release')
    const revised=await trace('changed')
    assert.equal(revised.b.input.flash,first.b.input.flash)
    assert.equal(revised.b.hp,2);assert.equal(revised.b.score,1)
    assert.notEqual(revised.b.input.up,first.b.input.up)
    session.diff=await info('diff')
    await save('third')
  })
  await test('reopen',320,680,true,file('third.html'),async({trace,tap,snap,info})=>{
    assert.deepEqual(await trace('opened'),log.sessions[2].changed)
    await tap('#omit',true)
    await tap('#restore',true)
    assert.deepEqual(await trace('restored'),log.sessions[2].changed)
    await tap('#pin',true)
    assert.match(await info('b'),/等你出手/)
    await snap('edit')
  })
  log.complete=true
}finally{
  await writeFile(file('report.json'),JSON.stringify(log,null,2)+'\n',{flag:'wx'})
}
