// Fresh contexts for creator, recipient, and recipient's own revised file.
// All interaction uses the same controls shipped in the site, kit and tour.
import {createRequire} from 'node:module'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {blind,opts,digest} from '../../phase5/common.mjs'
import {readRecipe,plan} from '../../../studio/forge/all.mjs'
import {batonKit} from '../../../studio/highlights/portable/baton.mjs'
import {factory} from '../../phase5c/playback.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const mode=process.argv[2]||'web'
assert(['web','kit','tour'].includes(mode))
const offline=mode!=='web',base=process.env.ZC_BASE||'http://127.0.0.1:47361'
const file=offline?resolve(process.argv[3]||(mode==='tour'?'.local/p17/tour/index.html':'.local/p17/dist/造场-离线创作套件/editor.html')):null
const home=file?pathToFileURL(file).href:base+'/studio/forge/'
const output=resolve(process.env.ZC_DECISION_OUT||'.local/p17/decision-'+mode)
await mkdir(output,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.GAME_CHROME,headless:true})
const rows=blind().rows,kit=batonKit()
const errors=[],external=[],shots=[],files=[],cases=[]
const report={mode,sha256:file?digest(await readFile(file)):null,humanEvidence:false,physicalMobile:false,offline,drawHash:blind().drawHash,errors,external,shots,files,cases}
const wait=(p,n=245)=>p.waitForTimeout(n)
async function fresh(width,url=home){
  const touch=width<600,local=url.startsWith('file:')
  const p=await browser.newPage({viewport:{width,height:width===320?690:touch?844:880},isMobile:touch,hasTouch:touch,offline:local,acceptDownloads:true})
  p.setDefaultTimeout(11000)
  p.on('pageerror',e=>errors.push(e.message.slice(0,120)))
  await p.route(/^https?:/,r=>{
    if(!local&&r.request().url().startsWith(base+'/'))return r.continue()
    external.push(r.request().resourceType())
    return r.abort()
  })
  await p.goto(url,{waitUntil:'domcontentloaded'})
  return p
}
const hit=(p,s)=>p.locator(s).first()[p.viewportSize().width<600?'tap':'click']()
const pos=(p,s)=>p.locator(s).first().evaluate(el=>window.scrollTo({top:el.getBoundingClientRect().top+scrollY-10,behavior:'instant'}))
const state=async(p,root)=>(await p.locator(root+' [data-score]').textContent()).replace(/\s/g,'')
async function shot(p,name){
  const width=p.viewportSize().width,file=width+'-'+name+'.jpg'
  const wide=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('dialog[open],dialog[open] .rehearse-grid,.zc-baton,.zc-baton-tools')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1).map(e=>[e.id,e.className,e.scrollWidth,e.clientWidth]))
  assert.deepEqual(wide,[],name+' check width')
  await p.screenshot({path:join(output,file),type:'jpeg',quality:92})
  shots.push(file)
}
async function save(p,selector,name){
  const [d]=await Promise.all([p.waitForEvent('download'),hit(p,selector)])
  const path=join(output,name)
  await d.saveAs(path)
  const data=await readFile(path)
  const txt=data.toString('utf8')
  files.push({name,bytes:data.length,sha256:digest(data)})
  if(name.endsWith('.json'))return JSON.parse(txt)
  assert(!/https?:\/\//.test(txt))
  const dataOf=k=>JSON.parse(txt.split('id="zc-'+k+'">')[1].split('</script>')[0])
  return {path,c:dataOf('config'),point:dataOf('baton'),url:pathToFileURL(path).href}
}
async function play(p,root,keys){
  const actions={l:'left',r:'right',u:'up',d:'down',a:'action'}
  for(const k of keys){
    if(typeof k==='number'){await wait(p,k);continue}
    if(k==='s')await hit(p,root+' [data-start]')
    else if(p.viewportSize().width<600)await hit(p,root+' [data-key="'+actions[k]+'"]')
    else await p.keyboard.press(({l:'ArrowLeft',r:'ArrowRight',u:'ArrowUp',d:'ArrowDown',a:'Space'})[k],{delay:48})
    await wait(p,260)
  }
}
const sample=(n,aux='')=>n?'?ids='+rows[n-1].ids.join(',')+'&try=1':'?idea=1&try=1'+aux
async function takeCase(width,code,n){
  const p=await fresh(width,mode==='tour'?home:home+sample(n))
  if(mode==='tour'){
    await p.waitForSelector('#zc-tour[open]')
    await wait(p,450);await shot(p,'menu')
    await hit(p,'[data-tour="'+code+'"]')
  }
  await p.waitForSelector(n?'#decision-preview .zcplay[data-state=ready]':'#brief[open] #words')
  assert(await p.isVisible('#sample-panel'))
  await wait(p,160)
  return p
}
async function gift(width,n,code,keys,finish,score,goal){
  const p=await takeCase(width,code,n),root='.rehearse-game'
  const pick='~'+code+'.sweep'
  // In the current workbench #084 now has a supported board action.
  // A roster must never silently replace the new direct proposal.
  const first=await p.getAttribute('#decision-preview [data-pick][aria-pressed=true]','data-pick')
  const board=n===84&&mode!=='tour'&&plan(rows[n-1].ids,opts).config?.engine==='tactics'
  assert.equal(first,board?'keep':pick)
  if(board){
    await hit(p,'#decision-preview [data-pick="'+pick+'"]')
    await p.waitForSelector(root+' [data-start]')
    await wait(p,210)
  }
  await shot(p,code+'-01')
  const alt=p.locator('#decision-preview [data-pick][aria-pressed=false]').first()
  const initial=await p.locator(root+' canvas').first().evaluate(c=>c.toDataURL())
  await alt[width<600?'tap':'click']()
  await p.waitForSelector(root+' [data-start]')
  await wait(p,200)
  const changed=await p.locator(root+' canvas').first().evaluate(c=>c.toDataURL())
  assert.notEqual(digest(initial),digest(changed))
  await hit(p,'#decision-preview [data-pick="'+pick+'"]')
  await p.waitForSelector(root+' [data-start]')
  await play(p,root,keys)
  await p.waitForSelector('.rehearse-carry:not([hidden])')
  assert.equal(await state(p,root),score+'/5')
  await shot(p,code+'-02-interactive')
  await hit(p,'.rehearse-carry')
  await p.waitForSelector('#player [data-baton=send]')
  await pos(p,'#player');await shot(p,code+'-03-adopted')
  const recipe=await save(p,'#json',code+'.json')
  const planA=readRecipe(recipe),original=plan(rows[n-1].ids,opts)
  assert.deepEqual(planA.ids,original.ids)
  assert.equal(planA.options.picks[0],pick)
  for(const slot of [1,2])assert.deepEqual(planA.selections[slot],original.selections[slot])
  const result=await save(p,'#portable',code+'.html')
  assert.deepEqual(result.c,planA.config)
  const stamp=kit.open(await factory(result.c),result.c,result.point)
  assert.equal(stamp.s.score,score)
  assert(stamp.count>0)
  await hit(p,'#undo')
  if(board){
    await p.waitForSelector('#rehearse-more:visible')
    await p.waitForSelector('#player [data-start]')
    const restored=readRecipe(await save(p,'#json',code+'-before.json'))
    assert.deepEqual(restored.ids,original.ids)
    assert.deepEqual(restored.config,original.config)
  }else await p.waitForSelector('.rehearse-open')
  await hit(p,'#redo')
  await p.waitForSelector('#player [data-start]')
  assert(!(await p.isVisible('#player [data-baton=send]')))
  await p.close()
  const friend=await fresh(width,result.url)
  await friend.waitForSelector('#game [data-start]')
  assert.equal(await state(friend,'#game'),score+'/5')
  assert.match(await friend.innerText('#game [data-start]'),/接手/)
  await shot(friend,code+'-04-friend')
  if(width>600)await friend.locator('#game [data-start]').focus()
  await play(friend,'#game',finish)
  assert.equal(await state(friend,'#game'),goal+'/5')
  await shot(friend,code+'-05-result')
  await hit(friend,'[data-target="3"]')
  const edited=await save(friend,'#download',code+'-next.html')
  assert.equal(edited.point,null)
  assert.equal(edited.c.target,3)
  await friend.close()
  const second=await fresh(390,edited.url)
  await second.waitForSelector('#game [data-start]')
  assert.equal(await state(second,'#game'),'0/3')
  assert.equal(await second.innerText('#game [data-start]'),'开始试玩')
  await shot(second,code+'-06-next')
  await second.close()
  cases.push({n,width,code,score,goal,ticks:stamp.count,confirmedSlots:[0],ids:planA.ids,authorKeys:keys,friendKeys:finish,reset:3})
  console.log('OK',code,width,'offer, compare, trial, carry, export, undo, friend',score,'to',goal,'new file 0/3')
}
async function dive(){
  const p=await takeCase(320,'expedition',12)
  const apply='.rehearse-confirm .primary'
  const before=await p.innerText('#save-state')
  await shot(p,'dive-01')
  await hit(p,apply)
  await p.waitForSelector('.rehearse-options[data-slot="2"]')
  await hit(p,'.rehearse-back')
  await p.waitForSelector('.rehearse-options[data-slot="0"]')
  await hit(p,'.rehearse-cancel')
  assert.equal(await p.innerText('#save-state'),before)
  await hit(p,'.rehearse-open')
  await p.waitForSelector('.rehearse-game [data-start]')
  await hit(p,apply)
  await p.waitForSelector('.rehearse-options[data-slot="2"]')
  await hit(p,'[data-pick="?snap"]')
  await p.waitForSelector('.rehearse-game [data-start]')
  await shot(p,'dive-02')
  await hit(p,apply)
  await p.waitForSelector('#player [data-start]')
  const chosen=readRecipe(await save(p,'#json','dive.json'))
  assert.deepEqual(chosen.ids,rows[11].ids)
  assert.equal(chosen.config.engine,'expedition')
  assert.equal(chosen.config.feel,'snap')
  assert.deepEqual(chosen.selections.map(x=>x.mode==='custom'),[true,false,true])
  await hit(p,'#undo');await p.waitForSelector('.rehearse-open')
  assert(await p.isEnabled('#redo'))
  await hit(p,'#redo');await p.waitForSelector('#player [data-start]')
  await p.close()
  cases.push({n:12,confirmedSlots:[0,2],width:320,back:true,cancel:true,undo:1})
  console.log('OK dive','cancel, back, two choices, one undo, redo')
}
async function fruit(){
  const p=await takeCase(390,'words',0)
  const texts=['我想开一家果汁摊，自己决定先补苹果还是先交大单。','保留果汁摊经营，让玩家选择先补苹果还是先交大单，两种操作都要。']
  if(mode==='tour')assert.equal(await p.inputValue('#words'),texts[0])
  for(const [i,text] of texts.entries()){
    await p.fill('#words',text)
    await hit(p,'#local')
    await p.waitForSelector('#apply:not([hidden])')
    assert.equal(await p.innerText('#apply'),'试试果汁摊')
    assert.match(await p.innerText('#suggestion'),/补货和交单/)
    assert.equal(await p.inputValue('#words'),text)
    await shot(p,'fruit-'+i+'-text')
  }
  await hit(p,'#apply');await p.waitForSelector('#player [data-start]')
  const proposal=readRecipe(await save(p,'#json','fruit.json'))
  assert.equal(proposal.config.engine+'.'+proposal.config.pattern,'workshop.pulse')
  assert.equal(proposal.selections[0].mode,'custom')
  await pos(p,'#player')
  await play(p,'#player',['s','a','r','a','l',1700,'a','r','a','u'])
  await shot(p,'fruit-two')
  await play(p,'#player',[1700,'l','a']);await shot(p,'fruit-refill')
  await play(p,'#player','rra')
  assert.equal(await state(p,'#player'),'1/5')
  assert.match(await p.innerText('#player .zchud'),/12币/)
  await shot(p,'fruit-paid')
  if(mode!=='tour'){
    const link=await p.getAttribute('#try-decision','href')
    assert(link.endsWith(mode==='kit'?'orchard/quote.html':'decision17/play.html'))
    const q=await fresh(390,new URL(link,p.url()).href)
    for(const [goal,inputs,end] of [['volume','qs-1s1-2-',/交了 7 单，留下 19 币/],['other','e2s-2s-2-',/交了 5 单，留下 24 币/]]){
      await hit(q,'[data-cmd="'+goal+'"]')
      for(const key of inputs)await hit(q,'[data-cmd="'+key+'"]')
      assert.match(await q.innerText('body'),end)
      await shot(q,'quote-'+goal)
    }
    await q.close()
  }
  await p.close()
  cases.push({code:'workshop.pulse',twoWishes:true,stage:'prepare-refill-sell',income:12})
  console.log('OK fruit','two unedited wishes, two cups, replenish and sell')
}
try{
  await gift(390,84,'roster','srala','rarala',2,5)
  await gift(1366,35,'relay','srrarrr','rarrrar',0,1)
  await dive()
  await fruit()
  assert.deepEqual(errors,[]);assert.deepEqual(external,[])
  assert.equal(cases.length,4)
  report.pass=true
}finally{
  await browser.close()
  await writeFile(join(output,'verified.json'),JSON.stringify(report,null,2)+'\n')
}
