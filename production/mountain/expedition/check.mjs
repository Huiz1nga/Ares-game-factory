// Use the actual UI and fresh offline browser contexts on both sides of the handoff.
import {harness,sha,pathOf} from '../../../checks/phase6/cut21/browser.mjs'
import {readFileSync as bytes} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const dir=process.argv[2]||'.local/p22/alpine-a'
const edition=JSON.parse(bytes(join(dir,'edition.json'))),source=join(dir,edition.file)
const relay=edition.courseCount===6
const pack=bytes(relay?join(dir,'../versions/alpine-line/tour22-create/play.json.gz'):'output/交付/技术对齐-1216/山地赛事二创/versions/alpine-line/v1/play.json.gz')
assert.equal(sha(pack),relay?edition.engine:edition.verifiedGameZip)
const {game_code,game_config:base}=JSON.parse(gunzipSync(pack))
const plain=c=>{
 const cfg='window.gameConfig=window.gameConfig||'+JSON.stringify(c)+';'
 if(!relay)return game_code.replace('window.ALPINE_EMBED=true;',()=>cfg)
 return game_code.replace('<script>window.ALPINE_PACKED=true;window.ALPINE_EMBED=true;</script>','')
   .replace('window.gameConfig=window.gameConfig||'+JSON.stringify(base)+';',()=>cfg)
}
assert.equal(sha(bytes(source)),edition.sha)
const seeds={
 ...(relay?{tour:[{...base},'双板','全山接力',1280]}:{}),
 ski:[{...base,course:'summit'},'双板','越峰联赛',1366],
 board:[{...base,course:'skyline',sport:'board',scene:'blue'},'单板','凌空终点',390],
 bike:[{...base,course:'free',sport:'bike'},'越野摩托','自由滑行',1190],
 wing:[{...base,course:'glide'},'翼装','翼装穿峡',320]
}
const group=process.argv[3]||'all'
const {open,shot,report,close,path}=await harness(dir+'/test-'+group+(process.argv[4]||''))
report.sha=edition.sha
let p,err
const page=async(f,w)=>{
 const q=await open(pathOf(f),w,w>570?860:w===320?700:844,false,'reduce')
 q.setDefaultTimeout(21000)
 return q
}
const tap=async(p,target,root=p)=>root.locator(target)[p.viewportSize().width<600?'tap':'click']()
const text=async(p,sel)=>p.locator(sel).innerText()
const download=async(p,sel,name)=>{
 const [asset]=await Promise.all([p.waitForEvent('download'),tap(p,sel)])
 const saved=path(name)
 await asset.saveAs(saved)
 const body=bytes(saved)
 const record={file:name,bytes:body.length,sha:sha(body),source:asset.suggestedFilename()}
 report.files.push(record)
 return {...record,saved,body}
}
const ready=async p=>{
 await p.waitForFunction(()=>document.getElementById('state').textContent==='试玩已就绪'&&!document.getElementById('editable').disabled)
 await p.frameLocator('iframe').locator('body[data-state=lobby]').waitFor()
 assert.equal(await p.locator('iframe').count(),1)
 assert.equal(await p.locator('iframe').getAttribute('sandbox'),relay?'allow-scripts allow-downloads':'allow-scripts')
}
const fit=async p=>{
 const test=await p.evaluate(()=>({
   width:innerWidth,page:document.documentElement.scrollWidth,
   clipped:[...document.querySelectorAll('button,summary,h1,h2')].filter(el=>el.clientWidth>0&&(el.scrollWidth>el.clientWidth+3||el.getBoundingClientRect().right>innerWidth+1)).map(el=>el.id||el.textContent.trim())
 }))
 assert(test.width+1>=test.page&&!test.clipped.length,JSON.stringify(test))
 return test.width
}
const config=async (p,expected,name)=>{
 const raw=await download(p,'#json',name+'.json')
 assert.deepEqual(JSON.parse(raw.body),expected)
 const should=expected.course==='glide'?'wing':expected.sport
 assert.equal(await p.locator('#sports [aria-pressed=true]').getAttribute('data-key'),should)
 assert.equal(await p.locator('#routes [aria-pressed=true]').getAttribute('data-key'),expected.course)
 assert.equal(await p.locator('#light [aria-pressed=true]').getAttribute('data-key'),expected.scene)
 assert.equal(await p.locator('#editable').isEnabled(),true)
 await fit(p)
}
const card=async(p,name)=>{
 const d=await download(p,'#editable',name+'.html')
 const s=d.body.toString('utf8')
 assert(s.includes('回到收到的设置')&&!s.includes('data:video/')&&!s.includes('workspace.files')&&!s.includes('workspace_url')&&!s.includes('session_version_id')&&!s.includes('@@PACK@@'))
 assert(d.bytes<4_050_000)
 return d
}
const simple=async(p,name,cfg)=>{
 const d=await download(p,'#download',name+'.html')
 assert.equal(d.sha,sha(plain(cfg)))
 return d
}
const guard=async p=>{
 for(const id of ['#json','#download','#editable'])assert(await p.locator(id).isDisabled(),id)
}
const start=async (k,n,c,w)=>{
 const p=await page(source,w)
 await p.locator('#cine[open]').waitFor()
 await tap(p,'[data-pick="'+k+'"]')
 await tap(p,'#launch')
 const f=p.frameLocator('iframe')
 await f.locator('body[data-state=play]').waitFor()
 assert.equal(await p.locator('#cine').isVisible(),false)
 assert.equal(await p.locator('#reel').evaluate(v=>v.paused),true)
 assert(await p.locator('body.big').count())
 await f.locator('#sportLabel').waitFor()
 assert.equal(await text(f,'#sportLabel'),n)
 assert.equal(await f.locator('#courseName').textContent(),c)
 await p.waitForTimeout(680)
 const pace=await text(f,'#km')
 await shot(p,k+'-riding')
 await tap(p,'#pause',f)
 await f.locator('body[data-state=paused]').waitFor()
 await tap(p,'#expand')
 await config(p,seeds[k][0],k)
 await shot(p,k+'-side')
 const file=await card(p,k+'-editable')
 const game=await simple(p,k+'-game',seeds[k][0])
 if(k==='ski'){
    await tap(p,'#reopen')
    await p.locator('#cine[open]').waitFor()
    await tap(p,'[data-pick=bike]')
    await tap(p,'#change')
    await tap(p,'#confirm [value=cancel]')
    assert.equal(await f.locator('body').getAttribute('data-state'),'paused')
    assert.equal(await text(p,'#name'),n+' · '+c)
 }
 await p.close()
 return {file,game,pace}
}
async function checkSport(k,first){
 const [cfg,n,c,w]=seeds[k]
 const {file,game,pace}=first
 const q=await page(file.saved,w===320?320:w===390?1240:390)
 await ready(q)
 await config(q,cfg,k+'-arrived')
 assert.equal(await text(q,'#original-name'),n+' · '+c)
 const intact=await card(q,k+'-unmodified')
 assert.equal(intact.sha,file.sha)
 await q.evaluate(()=>scrollTo(0,0))
 await shot(q,k+'-arrived')
 await tap(q,'#race')
 await q.frameLocator('iframe').locator('body[data-state=play]').waitFor()
 await tap(q,'#pause',q.frameLocator('iframe'))
 await q.frameLocator('iframe').locator('body[data-state=paused]').waitFor()
 assert(await q.locator('body.big').count())
 await tap(q,'#expand')
 await tap(q,'#levels button[data-key=easy]')
 assert(await q.locator('#race').isDisabled())
 await guard(q)
 await tap(q,'#make')
 await tap(q,'#confirm [value=apply]')
 await ready(q)
 assert.equal(await q.locator('#stage').getAttribute('data-last-disposal'),'released')
 const remix={...cfg,speed:18,gateWidth:13}
 await config(q,remix,k+'-edited')
 assert.equal(await text(q,'#race'),'试玩改版')
 const next=await card(q,k+'-again')
 assert.notEqual(file.sha,next.sha)
 await tap(q,'#revert');await ready(q)
 const restore=await simple(q,k+'-reverted',cfg)
 assert.equal(restore.sha,game.sha)
 await q.close()
 const r=await page(next.saved,w)
 await ready(r);await config(r,remix,k+'-repeat')
 const playable=await simple(r,k+'-third',remix)
 await r.close()
 const gamePage=await page(playable.saved,w)
 await gamePage.locator('body[data-state=lobby]').waitFor()
 await tap(gamePage,'#start')
 await gamePage.locator('body[data-state=play]').waitFor()
 await gamePage.waitForTimeout(600)
 assert.equal(await text(gamePage,'#sportLabel'),n)
 const speed=await text(gamePage,'#km')
 await gamePage.close()
 const result={sport:k,w,name:n,route:c,cfg,pace,speed,remix,unchanged:game.sha,card:file.sha,restored:restore.sha,edited:next.sha,opened:playable.sha,release:true}
 report.checks.push(result)
 console.log(k,pace,'→',speed,'reverted and handed off')
}
async function author(){
 const q=await page(source,1366)
 await q.locator('#cine[open]').waitFor()
 await tap(q,'[data-pick=board]')
 await tap(q,'#change')
 await ready(q)
 await config(q,seeds.board[0],'studio-start')
 await tap(q,'#routes [data-key=dash]')
 await tap(q,'#fine summary')
 for(const [id,n] of [['speed',31],['gateWidth',16],['target',8]]){
   const slider=q.locator('#'+id)
   await slider.press('Home')
   for(let i=+await slider.getAttribute('min');i<n;i++)await slider.press('ArrowRight')
 }
 await guard(q)
 await tap(q,'#make');await ready(q)
 const selected={...base,sport:'board',course:'dash',scene:'blue',speed:31,gateWidth:16,target:8}
 await config(q,selected,'author-blue')
 const file=await card(q,'author-blue')
 const game=await simple(q,'author-solo',selected)
 await shot(q,'author-ready')
 await q.close()
 const p=await page(file.saved,1366)
 await ready(p)
 await config(p,selected,'author-gift')
 const bad=[{...selected,scene:'other'},{...selected,speed:999},{...selected,extra:'value'},{sport:'ski'},null]
 for(const v of bad){
  await p.locator('#file').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(v))})
  await p.waitForFunction(()=>document.getElementById('toast').textContent.includes('导入失败'))
  assert.equal(await text(p,'#name'),'单板 · 山脊闪降')
 }
 const game2=await simple(p,'author-recovered',selected)
 assert.equal(game.sha,game2.sha)
 await p.close()
 const q2=await page(game.saved,1366)
 await q2.locator('body[data-state=lobby]').waitFor()
 await tap(q2,'#start')
 await q2.locator('body[data-state=play]').waitFor()
 await q2.locator('body[data-state=won]').waitFor({timeout:24000})
 const result=await text(q2,'#details')
 assert.match(result,/8 \/ 8/)
 await shot(q2,'author-won')
 await q2.close()
 report.checks.push({sport:'board',branch:'author',selected,invalidInputs:bad.length,card:file.sha,game:game.sha,recovered:game2.sha,result})
 console.log('author-blue',result)
}
try{
 for(const [k,[cfg,n,c,w]] of Object.entries(seeds)){
  if(group!=='all'&&group!==k)continue
  console.log('Opening',k)
  const first=await start(k,n,c,w)
  await checkSport(k,first)
 }
 if(group==='all'||group==='author')await author()
 assert.equal(report.checks.length,group==='all'?Object.keys(seeds).length+1:1)
}catch(e){err=e;console.error(e.message)}
await close(err)
