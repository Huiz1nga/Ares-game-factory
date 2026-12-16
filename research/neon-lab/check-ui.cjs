// Browser test against the standalone file. No web server or external connections.
const {chromium}=require(process.env.PW||'playwright')
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const file=process.argv[2]?path.resolve(process.argv[2]):path.join(__dirname,'index.html')
const url=pathToFileURL(file).href
const choices=JSON.parse(fs.readFileSync(path.join(__dirname,'actions.json'),'utf8'))
const original=JSON.parse(fs.readFileSync(path.join(__dirname,'snapshot.json'),'utf8'))
const requests=[],errors=[]
const summary=[]
const time=Date.now()
const browserOpts=process.env.GAME_CHROME?{executablePath:process.env.GAME_CHROME}:process.platform==='win32'?{channel:'msedge'}:{}
;(async()=>{
 const browser=await chromium.launch({...browserOpts,headless:true})
 try{
 for(const [width,height] of [[1400,900],[390,844],[320,640]]){
   const x=await browser.newContext({viewport:{width,height},isMobile:width<600,hasTouch:width<600,offline:true,acceptDownloads:true})
   const open=async()=>{
    const p=await x.newPage()
    p.setDefaultTimeout(4300)
    p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,140))})
    await p.goto(url)
    return p
   }
   const p=await open(),tap=id=>width<600?p.tap(id):p.click(id),num=()=>p.innerText('#num')
   assert.equal(await num(),'找到 75 组')
   assert.equal(await p.innerText('#serial'),'#005')
   assert(await p.isDisabled('#save'))
   // Exercise the actual previous and next handlers on all records, including both options and reject.
   const result=await p.evaluate(()=>{
    const el=id=>document.getElementById(id)
    const result=[],out=[]
    for(let k=0;k<75;k++){
      const no=Number(el('serial').textContent.substring(1))
      el('one').click()
      const first=el('outcome').querySelector('p').textContent
      el('two').click()
      const second=el('outcome').querySelector('p').textContent
      el('detail').open=true
      if(document.documentElement.scrollWidth>innerWidth+1||el('card').scrollWidth>el('card').clientWidth+2||el('samples').scrollWidth>el('samples').clientWidth+2)out.push(no)
      result.push([no,first,second,el('refs').children.length,el('samples').querySelectorAll('table').length,el('samples').querySelectorAll('a[href]').length])
      el('reject').click()
      if(!el('outcome').innerText.includes('重新提问'))throw Error('no rejection outcome')
      el('undo-choice').click()
      if(!el('outcome').hidden||el('count').innerText!=='0 / 75 已记录')throw Error('undo')
      el('next').click()
    }
    return {result,out}
   })
   assert.equal(new Set(result.result.map(v=>v[0])).size,75)
   assert.deepEqual(result.out,[],'overflow at '+width+' groups '+result.out.join(','))
   for(const [n,a,b,r,t,links] of result.result){
     assert.deepEqual([a,b],choices[n])
     assert.deepEqual([r,t,links],[3,1,2])
   }
   assert.equal(await p.innerText('#serial'),'#005')
   for(const [kind,n] of [['none',8],['analogy',67],['hold',31],['read',0],['unread',75]]){
     await p.selectOption('#status',kind);assert.equal(await num(),'找到 '+n+' 组')
   }
   await tap('#reset')
   await p.fill('#find','COD18');assert.equal(await p.innerText('#serial'),'#002')
   await p.fill('#find','最后纪元');assert.equal(await p.innerText('#serial'),'#002')
   await p.fill('#find','窗景');assert.equal(await p.innerText('#serial'),'#087')
   await p.selectOption('#family','react-spacing')
   assert(await p.isVisible('#empty'));await tap('#reset-empty')
   assert.equal(await num(),'找到 75 组')
   await p.fill('#find','#087');await tap('#two')
   assert((await p.innerText('#outcome')).includes(choices[87][1]))
   await p.fill('#feedback','如果无人操作，天空还会变化吗？')
   await tap('#detail summary')
   assert(await p.isVisible('#samples table'))
   await p.fill('#find','怒鸟')
   assert.equal(await p.innerText('#serial'),'#073')
   await tap('#reject')
   await p.fill('#find','5')
   assert.equal(await p.innerText('#serial'),'#005')
   await tap('#one')
   await p.fill('#find','30')
   await p.fill('#feedback','只记录疑问，不假装做了选择。')
   await tap('#reset')
   await p.selectOption('#status','read')
   assert.equal(await num(),'找到 4 组')
   await p.selectOption('#status','unread')
   assert.equal(await num(),'找到 71 组')
   await tap('#one');assert.equal(await p.inputValue('#status'),'')
   const previous=await p.innerText('#serial')
   await tap('#advance')
   assert.notEqual(await p.innerText('#serial'),previous)
   await p.fill('#find','窗景')
   assert.match(await p.innerText('#advance'),/其余/)
   await tap('#advance')
   assert.equal(await p.inputValue('#status'),'unread')
   assert.equal(await p.inputValue('#find'),'')
   assert(await p.isHidden('#outcome'))
   const [download]=await Promise.all([p.waitForEvent('download'),tap('#save')])
   const data=JSON.parse(fs.readFileSync(await download.path(),'utf8'))
   assert.equal(data.items.length,5)
   assert.equal(data.humanSample,false);assert.equal(data.changesSupport,false);assert.equal(data.scope,'internal-draft')
   const by=n=>data.items.find(k=>k.n===n)
   assert.equal(by(87).acceptanceIdea,choices[87][1]);assert.equal(by(73).acceptanceIdea,null)
   assert(by(73).needsRewording);assert.equal(by(30).pick,null)
   for(const item of data.items){
     const r=original.refs.find(x=>x.n===item.n)
     assert.deepEqual(item.sourceIds,r.ordered.map(k=>k.id))
     assert.equal(item.playSource,r.ordered[0].id)
   }
   const restored=await open()
   const put=async data=>{
     await restored.evaluate(()=>document.getElementById('message').hidden=true)
     await restored.setInputFiles('#input',{name:'draft.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))})
     await restored.waitForSelector('#message')
     return restored.innerText('#message')
   }
   assert.match(await put(data),/恢复 5 组/)
   await restored.fill('#find','窗景')
   assert.equal(await restored.getAttribute('#two','aria-pressed'),'true')
   assert.equal(await restored.inputValue('#feedback'),by(87).note)
   await restored.fill('#feedback','保留已改内容')
   assert.match(await put(data),/恢复 0 组/)
   for(const breakIt of [o=>o.items[0].sourceIds.reverse(),o=>o.items[0].acceptanceIdea='changed',o=>o.items.push(o.items[0]),o=>o.items[1].pick=8,o=>o.scope='live',o=>o.changesSupport=true,o=>o.humanSample=true,o=>o.dataset='other',o=>o.items[0].note='a'.repeat(221)]){
      const broken=structuredClone(data);breakIt(broken)
      assert.match(await put(broken),/无法恢复/)
   }
   await restored.fill('#find','窗景')
   assert.equal(await restored.inputValue('#feedback'),'保留已改内容')
   assert.equal(await restored.innerText('#count'),'5 / 75 已记录')
   summary.push({width,height,records:75,pairedChecks:150,rejections:75,exported:5,badImportsRefused:9})
   const prior=JSON.parse(fs.readFileSync(path.join(__dirname,'prior.json'),'utf8'))
   const migration=await open()
   await migration.fill('#find','#020');await migration.click('#two')
   const [prevDownload]=await Promise.all([migration.waitForEvent('download'),migration.click('#save')])
   const oldData=JSON.parse(fs.readFileSync(await prevDownload.path(),'utf8'))
   oldData.dataset=prior.key
   oldData.items[0].acceptanceIdea=prior.previous['20'][1]
   assert.match(await put(oldData),/恢复 1 组.*已更新/)
   assert((await restored.innerText('#outcome')).includes(choices['20'][1]))
   assert.equal(await restored.innerText('#count'),'6 / 75 已记录')
   summary.at(-1).validatedPriorDraft=true
   await x.close()
 }
 }finally{await browser.close()}
 assert.deepEqual(requests,[])
 assert.deepEqual(errors,[])
 console.log(JSON.stringify({summary,network:requests.length,errors,ms:Date.now()-time}))
})().catch(e=>{console.error(e);process.exitCode=1})
