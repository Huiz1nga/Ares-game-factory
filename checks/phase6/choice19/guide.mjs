import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {programs} from '../../../studio/highlights/decide/programs.mjs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const dir=resolve(process.argv[2]||'.local/p19/guide')
const title='造场-换你会怎么选.html',room='造场-离线工作台.html',board='造场-百题实机复审台.html',kit='造场-离线创作套件-第19轮.zip'
const data=f=>'data:image/jpeg;base64,'+readFileSync(f).toString('base64')
const catchA='朋友接力/01-果汁铺已送两单.html',catchB='朋友接力/02-雪山果汁铺从头开局.html'
const cards=programs.map((p,i)=>({n:String(i+1).padStart(2,'0'),id:p.id,name:p.title,kind:p.kind,question:p.question,
 pic:data(join('studio/highlights/decide',p.tile)),href:'九个接力点/'+String(i+1).padStart(2,'0')+'-'+p.title+'.html'}))
assert.equal(cards.length,9)
const still=data('studio/highlights/decide/media/clip-105-cut.jpg')
const shot=data('docs/pm/evidence/round19/juice-cut.jpg')
const style=readFileSync(new URL('guide.css',import.meta.url),'utf8').replaceAll('\r\n','\n')
const grid=cards.map(x=>'<a href="'+x.href+'"><img alt="" loading="lazy" src="'+x.pic+'"><span><em>'+x.n+'　'+x.kind+'</em><strong>'+x.name+' <i>↗</i></strong><small>'+x.question+'</small></span></a>').join('')
const html=`<!doctype html>
<html lang="zh-Hans"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none';img-src data:;style-src 'unsafe-inline';base-uri 'none';form-action 'none'">
<title>从一段实机开始 · 造场</title><style>${style}</style></head>
<body><div class="wrap">
<header><b><svg width="29" height="23" viewBox="0 0 30 24" aria-hidden="true"><path d="M1 1h28L12 18h17v5H0L17 6H1z" fill="currentColor"/></svg> 造场</b><span>内部演示　/　19</span>
<nav><a href="#collection">选一局</a><a href="${room}">打开创作工作台 ↗</a></nav></header>
<main>
<section id="hero">
<div class="intro"><p class="tag">造场出品　 / 　实机互动</p>
<h1>换一位搭档，<br>能摘到两颗星吗？</h1>
<p>绒绒体力足，泡芙跳得高。和青豆跑两步、跳两次，再换个搭档。看看谁能拿到双星。</p>
<div class="go"><a class="primary" href="${title}">播放互动实录 <i>▶</i></a><a href="#handoff">接朋友的局 ↓</a></div>
</div>
<a class="poster" aria-label="播放实录，选择搭档" href="${title}"><img src="${still}" alt="选择发生前的实机画面，雪山上的两位候选搭档"><div><b>01　青豆和谁走</b><span>7.9 秒　 / 　双线可玩</span></div></a>
</section>
<div class="steps"><section><i>01</i><div><h2>看两个结果</h2><p>画面停下后先选 A，再选 B。预演不会改变你手上的一局。</p></div></section>
<section><i>02</i><div><h2>换你亲自玩</h2><p>点「从这一步亲自玩」。右选、确认，按住向右，在地面的标记前起跳。</p></div></section>
<section><i>03</i><div><h2>改成自己的版本</h2><p>点「改成我的版本」，改一次目标。选「导出可改版」，朋友用浏览器打开后也能改。</p></div></section></div>
<section id="handoff">
<img src="${shot}" alt="收到接力文件的实际局面，果汁库存为零">
<div><p class="tag">试试接力　 / 　沙海果汁铺</p><h2>最后一单，留给你。</h2><p>手上有 22 币，其中 17 币来自前两单。再卖一瓶就够了，可果汁已经卖完了。换到雪山店，三单的目标还在，下一位从零开始。</p>
<div class="go"><a class="small-cta" href="${catchA}">接手第 3 单 ↗</a><a href="${catchB}">试改版后的雪山店 ↗</a></div>
<details><summary>卡住了？看操作提示</summary><p>从交单处往左两格到果树，确认一次。等约两秒再采一颗，右一格榨汁，再右一格交一瓶。三单累计 22 币，达到 21 币的挑战目标。手快没采到第二颗，可以回到接力点重试。</p></details></div>
</section>
<section id="collection"><p class="tag">单局文件　 / 　09</p><h2>从关键一刻开始玩</h2><p>每个文件能独立打开。选「这一步怎么选？」可以比较两次实机结果。也可以不看答案直接接手。</p>
<div class="grid">${grid}</div></section>
<footer><div><strong>内部验收与交付</strong><p>这些是团队实录和内部试玩。没有真人热度、评价或联机数据。<br>本目录保留各个文件的位置，本页链接才能正常使用。</p></div>
<div class="downloads"><a href="${board}">百题实机复审台 ↗</a><a download href="${kit}">完整离线套件 ↓</a><a download href="手机交接/Zaochang-iOS-Return19.zip">iOS 研发增量 ↓</a></div></footer>
</main></div></body></html>`
mkdirSync(dir,{recursive:true})
const file=join(dir,'先看这里.html')
if(process.argv.includes('--write'))writeFileSync(file,html,{flag:'wx'})
else assert.equal(html===readFileSync(file,'utf8'),true)
console.log('guide',Buffer.byteLength(html),createHash('sha256').update(html).digest('hex'))
