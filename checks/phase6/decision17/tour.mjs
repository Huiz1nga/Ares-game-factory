// A portable tour of the real workshop, with no personal or online content.
// Only this demo supplies a few example URLs. The matcher never reads this file.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {blind,opts,digest} from '../../phase5/common.mjs'
import {plan} from '../../../studio/forge/all.mjs'
import {rehearsal} from '../../../studio/forge/decision-lab/session.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const src=resolve(process.argv[2]||'.local/p17/dist/造场-离线工作台.html')
const output=resolve(process.env.ZC_TOUR_OUT||'.local/p17/tour')
const html=await readFile(src,'utf8'),questions=blind().rows
const cards=[
  [84,'轮换排阵','这轮让谁上场？','上场的队员下一轮必须休息。看一眼预告，给自己留个后手。','roster'],
  [35,'搭档过桥','先组队，还是途中换人？','让阿栗踩着开关，换团团过桥。也可以试试出发前就选好搭档。','relay'],
  [12,'潜湾归航','再捡一颗，还是回船？','带得越多，氧气消耗越快。选好玩法，再用同一局比较三种手感。','expedition']
]
const phrase='我想开一家果汁摊，自己决定先补苹果还是先交大单。'
const browser=await chromium.launch({executablePath:process.env.GAME_CHROME,headless:true})
const episodes=[],errors=[]
let items=''
try{
  const p=await browser.newPage({viewport:{width:1366,height:960},offline:true})
  p.on('pageerror',e=>errors.push(e.message))
  await p.route(/^https?:/,r=>{errors.push('network');return r.abort()})
  p.setDefaultTimeout(12000)
  for(const [n,label,title,note,engine] of cards){
    const ids=questions[n-1].ids,casePlan=plan(ids,opts)
    const shown=rehearsal(casePlan).snapshot()
    assert.equal(shown.preview.config.engine,engine)
    const route='?ids='+ids.map(encodeURIComponent).join(',')+'&try=1'
    await p.goto(pathToFileURL(src).href+route)
    const canvas=p.locator('#decision-preview .rehearse-game canvas').first()
    await canvas.waitFor({state:'visible'})
    await p.waitForTimeout(180)
    assert.equal(await p.getAttribute('#decision-preview [aria-pressed="true"][data-pick]','data-pick'),shown.choice.key)
    const image=await canvas.evaluate(c=>c.toDataURL('image/webp',0.96))
    assert(image.startsWith('data:image/webp;base64,')&&image.length>4600)
    episodes.push({n,ids,engine,pick:shown.choice.key,route,sha256:digest(Buffer.from(image.split(',')[1],'base64'))})
    items+='<a class="try-card" data-tour="'+engine+'" href="'+route.replace('&','&amp;')+'"><img alt="'+label+'，游戏开局截图" src="'+image+'"><div><span>'+label+'</span><strong>'+title+'</strong><p>'+note+'</p><b>自己试一局 <i aria-hidden="true">↗</i></b></div></a>'
  }
}finally{await browser.close()}
assert.deepEqual(errors,[])
const css=await readFile(new URL('tour.css',import.meta.url),'utf8')
const markup='<dialog id="zc-tour" aria-labelledby="tour-heading">'+
  '<div class="tour-top"><span><b aria-hidden="true"></b> 造场　/　创作体验</span><small>造场编辑部 · 内部试玩</small><button type="button" id="tour-skip" aria-label="进入工作台">×</button></div>'+
  '<h2 id="tour-heading">玩过再决定，做出你的版本。</h2><p class="tour-sub">先挑一个想试的场面。三款参考已选好，玩法由你定。试玩后可以把这一步导出，交给朋友接着改。</p>'+
  '<div class="tour-grid">'+items+'</div>'+
  '<a class="tour-words" data-tour="words" href="?idea=1&amp;try=1&amp;example=orchard"><div><span>也可以从一句话开始</span><p>“'+phrase+'”</p></div><b>用这句话开店 ↗</b></a>'+
  '<div class="tour-foot"><span>独立副本 · 不改原稿 · 可离线使用</span><a href="?workspace=1">进入我的工作台 →</a></div></dialog>'
function entry(text){
  const query=new URLSearchParams(location.search),dialog=document.getElementById('zc-tour')
  const close=()=>dialog.close()
  document.getElementById('tour-skip').onclick=close
  document.getElementById('tour-open').onclick=()=>dialog.showModal()
  if(!query.size&&!history.state?.zaochangSample)dialog.showModal()
  if(query.get('example')==='orchard'&&query.get('idea')==='1'&&query.get('try')==='1'){
    const area=document.getElementById('words')
    if(!area.value)area.value=text
  }
}
const tour=html.replace('<title>离线工作台 · 造场</title>','<title>玩过再决定 · 造场</title>')
  .replace('</head>',()=>'<style>'+css+'</style></head>')
  .replace('<a href="?guide=1">选参考</a>',()=>'<button id="tour-open" type="button">试作精选</button>')
  .replace('</body>',()=>markup+'<script>('+entry.toString()+')('+JSON.stringify(phrase)+')</script></body>')
assert(tour.includes('id="zc-tour"')&&tour.includes('id="tour-open"')&&tour.includes('connect-src \'none\''))
await mkdir(output,{recursive:true})
const info={internal:true,humanEvidence:false,host:digest(Buffer.from(html)),sha256:digest(Buffer.from(tour)),bytes:Buffer.byteLength(tour),episodes,phrase,errors}
await writeFile(join(output,'index.html'),tour)
await writeFile(join(output,'proof.json'),JSON.stringify(info,null,2)+'\n')
console.log('Three captured games and one author entry, bytes',info.bytes,'sha256',info.sha256)
