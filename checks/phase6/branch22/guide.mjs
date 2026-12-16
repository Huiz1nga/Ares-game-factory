// A local reading room, with independent games exported through the actual UI.
// Copies the exact checked files. Never synthesize an outcome from the headline.
import {readFileSync as read,writeFileSync as write,existsSync,mkdirSync,copyFileSync,constants} from 'node:fs'
import {resolve,dirname,join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {programs} from '../../../studio/highlights/decide/programs.mjs'
import {starts} from '../../../studio/highlights/portable/choice/start.mjs'
import {decodeReturn} from '../../../studio/highlights/portable/return.mjs'
import {sep} from 'node:path'
const root=resolve(process.argv[2]||'output/交付/第22轮'),stage=resolve('.local/p22')
const preview=process.argv.includes('--preview'),install=process.argv.includes('--install')
const proof=resolve('docs/pm/evidence/round22')
const dest=preview?stage:resolve('output/交付')
assert(preview?root.startsWith(dest+sep):root===join(dest,'第22轮'))
const dist=join(stage,'dist-b'),src=join(stage,'inv-b'),mount=join(stage,'alpine-b')
const sha=b=>createHash('sha256').update(b).digest('hex')
const take=f=>JSON.parse(read(f,'utf8'))
const cards=take(join(proof,'goals.json')).episodes,ledger=take(join(src,'invitations.json'))
const log=[],button=(href,label,cls='')=>'<a class="'+cls+'" href="'+href+'">'+label+'</a>'
const picture=file=>'data:image/jpeg;base64,'+read(file).toString('base64')
const image=id=>picture('studio/highlights/decide/media/'+id+'-tile.jpg')
if(install)mkdirSync(root,{recursive:true})
function copy(name,file,expect){
  const dest=resolve(root,name)
  assert(dest.startsWith(root+sep)&&!log.some(x=>x.name===name))
  if(install&&!existsSync(dest)){
    mkdirSync(dirname(dest),{recursive:true})
    copyFileSync(file,dest,constants.COPYFILE_EXCL)
  }
  const body=read(dest),hash=sha(body)
  assert.equal(hash,expect||sha(read(file)),name)
  log.push({name,bytes:body.length,sha256:hash})
  return name
}
const arch=take('.local/weave/archives/22/receipt.json')
assert(arch.extractMatch&&arch.files===574)
const kit=copy(arch.archive,join(dist,arch.archive),arch.sha256)
const studio=copy('造场-离线工作台.html',join(dist,'造场-离线工作台.html'),sha(read(join(dist,'造场-离线工作台-第22轮.html'))))
const showProof=take(join(dist,'show-proof.json')),show=copy(showProof.name,join(dist,showProof.name),showProof.sha256)
const desk=copy('造场-百题实机复审台.html','.local/weave/review22/index.html',take('.local/weave/review22/receipt.json').sha256)
const club=take(join(stage,'room-final/club.json'))
copy(club.file,join(stage,'room-final',club.file),club.sha)
const alpine=take(join(mount,'edition.json')),ski=copy(alpine.file,join(mount,alpine.file),alpine.sha)
const actual=take(join(mount,'test-all/report.json'))
assert.equal(alpine.sha,actual.sha);assert.equal(actual.checks.length,5)
const author=actual.checks.find(x=>x.branch==='author')
const gift=copy('夜场八门-可改版.html',join(mount,'test-all/author-blue.html'),author.card)
const sprint=copy('夜场八门-立即试玩.html',join(mount,'test-all/author-solo.html'),author.game)
const proofPair=take(join(mount,'contrast/report.json'))
assert.deepEqual(proofPair.edited,{...author.selected,gateWidth:9})
assert.deepEqual(proofPair.checks.map(q=>q.state),['won','lost','won','won'])
const side=(title,file)=>copy(title,join(mount,'contrast',file),proofPair.files.find(x=>x.file===file).sha)
const hard=side('夜场八门-压弯挑战.html','nine-solo.html')
const hardCard=side('夜场八门-窄门可改版.html','nine-editable.html')
const changed=copy('改一步-末班船.html','research/opensource/turn22/index.html')
const poster=picture(join(stage,'summit-media/ski.jpg'))
assert.equal(sha(Buffer.from(poster.split(',')[1],'base64')),take('production/mountain/stills.json').ski)
const mp4=read(join(stage,'summit-media/ski.mp4'))
assert.equal(sha(mp4),alpine.videos.ski)
const alpineFootage='data:video/mp4;base64,'+mp4.toString('base64')
const samples=club.records.map((r,i)=>{
  const label=['雪峰巡灯','雪地追光','沙海果汁铺'][i]
  const card=picture(join(stage,'films-final/'+r.id+'.jpg'))
  const first=copy('改写片段/'+label+'-原片.html',join(stage,'kit-b/'+r.id+'-shared.html'),r.original)
  const reply=copy('改写片段/'+label+'-改版.html',join(stage,'kit-b/'+r.id+'-response.html'),r.reply)
  const story=['蓝泉能多补 23 格灯油，代价是离下一盏灯远了 2.7 米。','闪开这一下多保住一颗心，但少了一颗星，也没拿到盾。','大单赚得多。改交两笔小单，进度多一单，手上少两币。'][i]
  return {label,card,first,reply,story}
})
const routes=take(join(stage,'pass-b/report.json'))
const cake=copy('蛋糕店-从两单接手.html',join(stage,'pass-b/selected.html'),routes.files.find(x=>x.file==='selected.html').sha)
const pastry=copy('蛋糕店-从一单接手.html',join(stage,'pass-b/suggested.html'),routes.files.find(x=>x.file==='suggested.html').sha)
const intro=take(join(stage,'guides-a/report.json')),controls=take(join(proof,'references.json')).manual.map((x,i)=>{
  const prefix='kit-'+x.id+'-selected.html'
  const title=['定向突进','看准时机'][i]
  const file=copy('试手感/'+title+'.html',join(stage,'guides-a',prefix),intro.files.find(t=>t.file===prefix).sha)
  return {title,file,note:x.limit}
})
const index=[]
const pad=i=>String(i).padStart(2,'0')
assert.equal(programs.length,18)
const grid=programs.map((p,i)=>{
  const items=cards.find(t=>t.id===p.id).goals
  const hrefs=items.map((g,j)=>{
    const key=p.id+'-'+g.key,el=ledger.downloads.find(t=>t.name===key)
    assert(ledger.plays.some(x=>x.name===key&&x.outcome==='won'&&x.last.result==='won'))
    const f=join(src,key+'.html'),r=decodeReturn(read(f,'utf8'))
    assert.deepEqual(r.point,starts[p.id].point)
    assert.equal(r.ticket.key,g.key)
    const name=copy('二十二道挑战/'+pad(i+1)+'-'+p.title+(j?'-第二题':'')+'.html',f,el.sha)
    index.push({id:p.id,goal:g.key,title:g.title,name})
    return name
  })
  const feature=button(hrefs[0],'<img loading="lazy" src="'+image(p.id)+'" alt=""><div class="caption"><small>'+pad(i+1)+'　'+p.kind+'</small><h3>'+p.title+' <i>↗</i></h3><p>'+items[0].title+'</p></div>','card')
  const next=items[1]?button(hrefs[1],'<span>另一题</span>'+items[1].title+' ↗','extra'):''
  return '<article>'+feature+next+'</article>'
}).join('')
assert.equal(index.length,22)
const styles=['../relay20/guide.css','./launch.css'].map(f=>read(new URL(f,import.meta.url),'utf8').replaceAll('\r\n','\n')).join('\n')
const play="const v=document.querySelector('video'),r=matchMedia('(prefers-reduced-motion: reduce)');if(!r.matches)v.play().catch(()=>{});document.addEventListener('visibilitychange',()=>{if(document.hidden)v.pause()})"
const policy=createHash('sha256').update(play).digest('base64')
const html=`<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; media-src data:; img-src data:; style-src 'unsafe-inline'; script-src 'sha256-${policy}'; base-uri 'none'; form-action 'none'">
<title>造场 · 一山四项和实机接力</title><style>${styles}</style></head>
<body><div class="wrap">
<header><a href="#top" class="brand" aria-label="回到首屏"><svg width="29" height="24" viewBox="0 0 32 26" aria-hidden="true"><path d="M1 1h30L13 20h18v5H0L18 7H1z" fill="currentColor"/></svg>造场</a><span>团队试玩　/　22</span>
<nav>${button('#different','换一手')}${button('#pick','选挑战')}${button(studio,'打开工作台 ↗')}</nav></header>
<main id="top">
<section class="hero">
<div class="intro"><div class="tag"><i></i>造场出品　 / 　燃雪山脊</div>
<h1>一座山，<br>四种过法。</h1>
<p>沿雪线滑下山，或换上翼装冲进峡谷。<br class="wide">选一段实录，试跑，再改成自己的比赛。</p>
<div class="actions">${button(ski,'看高光，选运动 ↗','main')}${button(hard,'滑八门挑战 →')}</div></div>
<div class="poster"><video controls playsinline muted loop preload="auto" aria-label="造场双板滑雪实机片段" src="${alpineFootage}" poster="${poster}"></video><div><b>双板 · 越峰联赛</b><span>实机片段　/　5.47 秒</span></div></div>
</section>
<div class="steps">
<section><i>01</i><div><h2>看中哪段就试哪项</h2><p>双板、单板、越野摩托和翼装共用一座山。选「试玩这条线」，从对应路线的起点出发。</p></div></section>
<section><i>02</i><div><h2>把长赛改成一趟短赛</h2><p>选「先改赛制」和「山脊闪降」，把门数调到 8。点「生成新试玩」，看看能否全过。</p></div></section>
<section><i>03</i><div><h2>留给下一人接着改</h2><p>选「导出可改版」。收到文件的人能开赛、重新调节难度，再导出。只想试玩，选「仅导出游戏」。</p>${button(gift,'试试收到的八门版 ↗','text-link')}</div></section>
</div>
<section class="slalom">
<div><div class="tag">同一条夜场短赛　 / 　只改门宽</div><h2>第二道门后，点一下右转。</h2>
<p>用同一块单板，从同一个起点出发。宽门一路直滑也能过，窄门要主动压弯。八门至少过五门，漏到第四门就出局。</p></div>
<div class="twolines">
<div><b>16 米 · 观光</b><span>先看飞台和夜景</span><div class="letters">${button(sprint,'直接滑 ↗')}${button(gift,'改这一版 ↗')}</div></div>
<div><b>9 米 · 挑战</b><span>及时松手，留出回正距离</span><div class="letters">${button(hard,'直接滑 ↗')}${button(hardCard,'改这一版 ↗')}</div></div>
</div></section>
<section id="different">
<a class="thumb" href="${club.file}"><img src="${samples[0].card}" alt="雪峰巡灯，第一盏灯旁边的蓝泉"><small>雪峰巡灯　/　在 2.27 秒处接手 ↗</small></a>
<div><div class="tag"><i></i>换一手　 / 　三段可接手实录</div><h2>同一刻，换你决定。</h2>
<p>试着从蓝泉旁绕过去。和原片比一比，还剩多少灯油，离下一盏灯又有多远。也可以拖到别的时刻接着玩。</p>
<div class="actions">${button(club.file,'打开「换一手」 ↗','main')}${button(show,'逛互动放映室 ↗','soft')}</div>
<details><summary>单独打开原片和改版</summary>${samples.map(s=>'<div class="pair"><b>'+s.label+'</b><p>'+s.story+'</p><div class="letters">'+button(s.first,'从原片接手 ↗')+button(s.reply,'试试三分版 ↗')+'</div></div>').join('')}</details></div></section>
<div class="cake">
<div><div class="tag">经营接力　 / 　蛋糕店</div><h2>想从第几单开干？</h2><p>停到两单时，带过去的是 13 币。团队推荐从一单、9 币开始。哪一个局面要交给朋友，由你来选。</p>
<div class="actions">${button(cake,'我选的两单 ↗','soft')}${button(pastry,'推荐的一单 ↗','soft')}</div></div>
<a class="thumb" href="${cake}" aria-label="打开两单的蛋糕店"><img loading="lazy" src="${image('clip-110')}" alt="蛋糕店实机画面"></a></div>
<section id="pick"><div class="sectiontitle"><div><div class="tag">实机放映室　 / 　18 个起点</div><h2>挑一道挑战</h2></div><p>共 22 道题。点画面直接玩，打开后可改规则。<br>改动后会从新一局开始。</p></div>
<div class="grid">${grid}</div></section>
<section class="lab"><div class="tag">创作者试验室</div><h2>改一步，会怎样？</h2>
<div class="samples">${controls.map(c=>'<div><h3>'+c.title+'</h3><p>'+c.note+'</p>'+button(c.file,'试手感 ↗','text-link')+'</div>').join('')}<div><h3>末班船</h3><p>晚派一帧，船还赶得上吗？查看同两局内预先算好的 2,470 条分支。</p>${button(changed,'看相邻两步 ↗','text-link')}</div></div></section>
</main>
<footer><div><b>造场团队内部演练</b><p>单页均可本地打开。套件需解压后打开 index.html。<br>套件收录 115 段实录。雪山特辑和研究页单独放在本目录。</p></div>
<div class="actions">${button(desk,'百题复审台 ↗')}${button(kit,'离线创作套件 · '+Math.round(arch.bytes/1048576)+' MiB ↓','soft')}</div></footer>
</div><script>${play}</script></body></html>\n`
const target=join(root,'先看这里.html')
if(install&&!existsSync(target))write(target,html,{flag:'wx'})
assert.equal(sha(read(target)),sha(html),'Use a fresh preview directory before handing off')
log.push({name:'先看这里.html',bytes:Buffer.byteLength(html),sha256:sha(html)})
const receipt={teamOnly:true,humanEvidence:false,files:log,entries:index,examples:{ski,gift,sprint,hard,hardCard,club:club.file,cake,pastry,controls,changed}}
const f=preview?join(stage,'preview-'+root.split(sep).at(-1)+'.json'):join(proof,'delivery.json')
if(install&&!existsSync(f))write(f,JSON.stringify(receipt,null,2)+'\n',{flag:'wx'})
assert.deepEqual(take(f),receipt)
console.log('checked',log.length,'files,',index.length,'challenges and',programs.length,'entry points')
