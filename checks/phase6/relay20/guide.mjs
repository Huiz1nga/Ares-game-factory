// A local reading room, with independent games exported through the actual UI.
// Copies the exact checked files. Never synthesize an outcome from the headline.
import {readFileSync as read,writeFileSync as write,existsSync,mkdirSync,copyFileSync,constants} from 'node:fs'
import {resolve,dirname,join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {programs} from '../../../studio/highlights/decide/programs.mjs'
import {starts} from '../../../studio/highlights/portable/choice/start.mjs'
import {decodeReturn} from '../../../studio/highlights/portable/return.mjs'
const root=resolve(process.argv[2]||'output/交付/第20轮')
const dist=resolve(process.env.ZC_RELEASE_DIR||'.local/p20/dist-b')
const src=resolve(process.env.ZC_GUIDE_DOWNLOADS||'.local/p20/inv-kit')
const check=resolve(process.env.ZC_CHECK_OUT||'.local/p20/check-kit')
const proof=resolve('docs/pm/evidence/round20')
const sha=b=>createHash('sha256').update(b).digest('hex')
const take=f=>JSON.parse(read(f,'utf8'))
const cards=take(join(proof,'goals.json')).episodes,ledger=take(join(src,'invitations.json'))
const image=(id,kind='tile')=>'data:image/jpeg;base64,'+read('studio/highlights/decide/media/'+id+'-'+kind+'.jpg').toString('base64')
const out=process.argv.includes('--install')
const record=[],button=(href,label,cls='')=>'<a class="'+cls+'" href="'+href+'">'+label+'</a>'
const target=join(root,'先看这里.html')
if(out)mkdirSync(root,{recursive:true})
function copy(name,file,expect){
  const destination=join(root,name)
  if(out&&!existsSync(destination)){
    mkdirSync(dirname(destination),{recursive:true})
    copyFileSync(file,destination,constants.COPYFILE_EXCL)
  }
  const bytes=read(destination),hash=sha(bytes)
  assert.equal(hash,expect||sha(read(file)),name)
  record.push({name,bytes:bytes.length,sha256:hash})
  return name
}
const show='造场-这局你来破.html',room='造场-离线工作台.html',desk='造场-百题实机复审台.html',kit='造场-离线创作套件-第20轮.zip'
for(const n of [show,room])copy(n,join(dist,n))
copy(desk,'.local/weave/review20/index.html',take('.local/weave/review20/receipt.json').sha256)
copy(kit,join(dist,'造场-离线创作套件-第20b轮.zip'),take('.local/weave/archives/20b/receipt.json').sha256)
const letters=[['换牌前','send-current-pin'],['换牌后','send-revised-pin']].map(([label,key],i)=>
  copy('同分两种局面/'+label+'.html',join(check,key+'.html'),take(join(check,'receipt.json')).same[i].file))
const edited=[['01-冰原回头捡星','clip-109-ledge'],['02-三分新题','clip-109-my-question'],['03-三分挑战难度','clip-109-third']].map(([label,key])=>
  copy('三次改版/'+label+'.html',join(src,key+'.html'),ledger.downloads.find(q=>q.name===key).sha))
const index=[]
const pad=i=>String(i).padStart(2,'0')
assert.equal(programs.length,12)
const grid=programs.map((p,i)=>{
  const items=cards.find(t=>t.id===p.id).goals
  const hrefs=items.map((g,j)=>{
    const key=p.id+'-'+g.key,el=ledger.downloads.find(t=>t.name===key)
    assert(ledger.plays.some(x=>x.name===key&&x.outcome==='won'&&x.last.result==='won'))
    const f=join(src,key+'.html'),r=decodeReturn(read(f,'utf8'))
    assert.deepEqual(r.point,starts[p.id].point)
    assert.equal(r.ticket.key,g.key)
    const name=copy('十六道挑战/'+pad(i+1)+'-'+p.title+(j?'-第二题':'')+'.html',f,el.sha)
    index.push({id:p.id,goal:g.key,title:g.title,name})
    return name
  })
  const feature=button(hrefs[0],'<img loading="lazy" src="'+image(p.id)+'" alt=""><div class="caption"><small>'+pad(i+1)+'　'+p.kind+'</small><h3>'+p.title+' <i>↗</i></h3><p>'+items[0].title+'</p></div>','card')
  const next=items[1]?button(hrefs[1],'<span>另一题</span>'+items[1].title+' ↗','extra'):''
  return '<article>'+feature+next+'</article>'
}).join('')
assert.equal(index.length,16)
const styles=read(new URL('guide.css',import.meta.url),'utf8').replaceAll('\r\n','\n')
const html=`<!doctype html>
<html lang="zh-Hans">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none';img-src data:;style-src 'unsafe-inline';base-uri 'none';form-action 'none'">
<title>这一弯，换你来开 · 造场</title><style>${styles}</style></head>
<body><div class="wrap">
<header><a class="brand" href="#top" aria-label="造场首页"><svg viewBox="0 0 32 26" width="29" height="24" aria-hidden="true"><path d="M1 1h30L13 20h18v5H0L18 7H1z" fill="currentColor"/></svg>造场</a><span>实机放映室　/　20</span>
<nav>${button('#pick','选一局')}${button('#different','看改版')}${button(room,'打开工作台 ↗')}</nav></header>
<main id="top">
<section class="hero">
<div class="intro"><div class="tag"><i></i>造场出品　 / 　水墨赛车</div>
<h1>这一弯，<br>换你来开。</h1>
<p>旗门就在弯道后面。先打方向，还是先踩油门？<br class="wide">看过两个结局，再从同一秒接过方向盘。</p>
<div class="actions">${button(show,'<b>▶</b>　播放互动实录','main')}${button(index[0].name,'我直接开 ↗')}</div></div>
<a class="poster" href="${show}" aria-label="播放水墨赛车实录"><img fetchpriority="high" src="${image('clip-107','cut')}" alt="游戏中的红色跑车，前方是湖面、群山和右弯"><div><b>01　加速能抢先吗</b><span>实机　/　4.9 秒　↗</span></div></a>
</section>
<div class="steps">
<section><i>01</i><div><h2>接手</h2><p>在实录里选一个动作，点「从这一步亲自玩」。先朝右带一下方向，再加速。</p></div></section>
<section><i>02</i><div><h2>出题</h2><p>点「出题」下载挑战版。把这一个 HTML 文件交给朋友，对方打开就能接手。</p></div></section>
<section><i>03</i><div><h2>再创作</h2><p>朋友可以改难度、目标或场景。普通下载从头开局，不会自动转发收到的操作。</p></div></section>
</div>
<section id="pick"><div class="sectiontitle"><div><div class="tag">12 个起点　 / 　16 道题</div><h2>挑一局，直接接手</h2></div><p>每一份都能独立打开。<br>想先看两种走法，点「这一步怎么选？」</p></div>
<div class="grid">${grid}</div></section>
<section id="different"><div class="thumb"><img loading="lazy" src="${image('clip-106','cut')}" alt="换牌前的实机原片，白隼、星焰和潮鲸"><small>接手原片　 /　1 分时的手牌</small></div>
<div><div class="tag">同一局　 / 　两份存档</div><h2>同样是 2 分，<br>下一手完全不同。</h2>
<p>两位朋友拿到的进度都是 2/5。第一位还可以选升级，第二位已经换进森冠。只有作者主动更新，接力点才往前走。</p>
<div class="actions">${button(letters[0],'自己选升级 ↗','soft')}${button(letters[1],'拿森冠出牌 ↗','soft')}</div>
<details><summary>看另一条改版路径</summary><p>冰原第一局从漏掉星星的那一刻开始。第二份改为 3 分，附上新题。第三份保留 3 分，改为挑战难度，从头开局。</p>
<div class="letters">${edited.map((p,i)=>button(p,['接力','出新题','改难度'][i]+' ↗')).join('')}</div></details></div>
</section></main>
<footer><div><b>团队内部演练</b><p>全部选自造场实录。分享采用离线文件，无需账号。<br>完整套件另含 109 段实录，解压后打开 index.html。</p></div>
<div class="actions">${button(desk,'百题复审台 ↗')}${button(kit,'完整套件 · 447 MiB ↓','soft')}</div></footer>
</div></body></html>\n`
if(out){
  if(!existsSync(target))write(target,html,{flag:'wx'})
  else assert.equal(sha(read(target)),sha(html),'Do not replace an earlier handoff')
}
assert.equal(sha(read(target)),sha(html))
record.push({name:'先看这里.html',bytes:Buffer.byteLength(html),sha256:sha(html)})
const evidence={teamOnly:true,humanEvidence:false,files:record,entries:index,examples:{letters,edited}}
const ledgerFile=join(proof,'guide.json')
if(out&&!process.argv.includes('--preview')&&!existsSync(ledgerFile))write(ledgerFile,JSON.stringify(evidence,null,2)+'\n',{flag:'wx'})
else if(!process.argv.includes('--preview')&&existsSync(ledgerFile))assert.deepEqual(take(ledgerFile),evidence)
console.log('checked',record.length,'files and',index.length,'goals')
