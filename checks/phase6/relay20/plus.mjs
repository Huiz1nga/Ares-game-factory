// Assemble a self-contained add-on from the actual author and recipient UI downloads.
// The earlier screening is a separate frozen release and remains untouched.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,mkdirSync,existsSync} from 'node:fs'
import {resolve,join,basename} from 'node:path'
import {createHash} from 'node:crypto'
import {readRecipe} from '../../../studio/forge/all.mjs'
import {decodeReturn} from '../../../studio/highlights/portable/return.mjs'

const dest=resolve(process.argv[2]||'output/交付/第20轮/挑玩法与接力')
const create=process.argv.includes('--install')
const home=resolve('.local/p20'),plus=join(home,'plus'),pick=join(home,'pick-final'),takes=join(home,'takes')
const sha=b=>createHash('sha256').update(b).digest('hex')
const take=(d,f)=>JSON.parse(read(join(d,f),'utf8'))
const reports=take(takes,'receipt.json'),editor=take(plus,'receipt.json'),choices=take(pick,'report.json')
assert.equal(reports.rows.length,5)
for(const r of [reports,editor,choices])assert.deepEqual(r.errors,[])
assert.equal(editor.editor,choices.editor)
const rows=[],links={},art={},data={}
if(create)mkdirSync(dest,{recursive:true})
function put(name,bytes,want){
  assert.equal(basename(name),name)
  const file=join(dest,name),digest=sha(bytes)
  assert(!want||want===digest,name)
  if(create&&!existsSync(file))write(file,bytes,{flag:'wx'})
  assert.equal(sha(read(file)),digest)
  rows.push({name,sha256:digest,bytes:Buffer.byteLength(bytes)})
  return name
}
const room=put('造场-离线工作台.html',read(join(plus,'造场-离线工作台.html')),editor.editor)
const names={pulse:'01-两桨点灯',sweep:'02-踏板开桥',switch:'03-渡口交灯',quest:'04-雪峰浮岛寻星队',deck:'05-雪峰星灯渡'}
for(const {name,file,frameDigest,hash,complete,idle,config} of reports.rows){
  assert.equal(complete.outcome,'won');assert.notEqual(idle.outcome,'won')
  const game=read(join(config.engine==='relay'?plus:pick,file))
  const restored=decodeReturn(game.toString())
  assert.deepEqual(restored.config,config)
  assert(!restored.point)
  assert.equal(restored.ticket?.key||null,config.engine==='relay'?'next':null)
  links[name]=put(names[name]+'.html',game,hash)
  const still=read(join(takes,name+'.jpg'))
  assert.equal(sha(still),frameDigest)
  art[name]='data:image/jpeg;base64,'+still.toString('base64')
  if(config.engine!=='relay'||name==='pulse'){
    const bytes=name==='pulse'?read(join(plus,'new.json')):read(join(pick,file.replace('.html','.json')))
    assert.deepEqual(readRecipe(JSON.parse(bytes)).config,restored.config)
    data[name]=put(names[name]+'-配方.json',bytes)
  }
}
const prompt=room+'?ids='+readRecipe(take(plus,'new.json')).ids.join(',')+'&amp;try=1'
const start=room+'?guide=1'
const style=read(new URL('guide.css',import.meta.url),'utf8').replaceAll('\r\n','\n')
const button=(path,label,cls='')=>'<a href="'+path+'" class="'+cls+'">'+label+'</a>'
const card=(name,tag,title,copy)=>'<article><a class="card" href="'+links[name]+'"><img src="'+art[name]+'" alt=""><div class="caption"><small>'+tag+'</small><h3>'+title+' <i>↗</i></h3><p>'+copy+'</p></div></a>'+
  (data[name]?'<a class="extra" href="data:application/json;base64,'+read(join(dest,data[name])).toString('base64')+'" download="'+data[name]+'"><span>可继续改</span>下载三款参考配方 ↓</a>':'')+'</article>'
const html=`<!doctype html>
<html lang="zh-Hans"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none';img-src data:;style-src 'unsafe-inline';base-uri 'none';form-action 'none'">
<title>挑一种玩法，做自己的版本 · 造场</title>
<style>${style}
.duo .grid{grid-template-columns:repeat(2,minmax(0,1fr));margin-top:23px}
.duo{padding-top:40px;border-top:1px solid var(--edge)}
.hero .intro p{max-width:33em}
.poster span{white-space:nowrap}.brand{min-height:44px}
.extra span{flex-shrink:0}.grid article{min-width:0}
@media(max-width:540px){.duo .grid{grid-template-columns:1fr}.duo{padding-top:27px}.caption p{overflow-wrap:anywhere}}
</style></head><body><div class="wrap">
<header><a class="brand" href="#top"><svg viewBox="0 0 32 26" width="29" height="24" aria-hidden="true"><path d="M1 1h30L13 20h18v5H0L18 7H1z" fill="currentColor"/></svg>造场</a><span>创作室　/　内部体验</span>
<nav>${button('#pick','试三种玩法')}${button('#pickrole','看参考')}${button(start,'选三款 ↗')}</nav></header>
<main id="top">
<section class="hero"><div class="intro"><div class="tag"><i></i>造场原创　 / 　双桨灯会</div>
<h1>这一桨，<br>换你来划。</h1>
<p>两位搭档轮流划桨。白箭头一进绿区就按，连中两桨点亮一盏灯。想换个玩法？让他们离船上岸，给彼此开桥。</p>
<div class="actions">${button(links.pulse,'▶　接下这道题','main')}${button(prompt,'看这局怎么做出来的 ↗')}</div></div>
<a class="poster" href="${links.pulse}"><img src="${art.pulse}" alt="水墨山前，阿栗和团团准备划出第二桨"><div><b>两桨点灯</b><span>实机画面　/　开始试玩 ↗</span></div></a></section>
<div class="steps">
<section><i>01</i><div><h2>选玩法</h2><p>点「选三款」。想保留关键选择就看「主要玩法」，只想借一个动作就看「含局部动作」。</p></div></section>
<section><i>02</i><div><h2>加画面和手感</h2><p>再挑两款参考。缺少依据时点「试玩再定」，先看看结果，再决定要不要采用。</p></div></section>
<section><i>03</i><div><h2>给朋友出题</h2><p>打开一局，点「出题」或「给朋友出题」。下载挑战版，把这一个 HTML 文件交给对方。</p></div></section>
</div>
<section id="pick"><div class="sectiontitle"><div><div class="tag">同一个世界　 / 　三种规则</div><h2>今天怎么把灯送到？</h2></div><p>一个人就能控制两位搭档。<br>点「试两种走法」，比较同一时刻的结果。</p></div>
<div class="grid">
${card('pulse','合拍　/　灵敏','两桨点灯','按下划桨，等命中后换人。第二桨前休息会中断连划。')}
${card('sweep','解谜　/　平顺','踏板开桥','先踩住发光踏板，换同伴过桥。两人都走到灯亭才算。')}
${card('switch','路线　/　惯性','渡口交灯','每一步都要花路钱。在同一渡口交灯，记得算上回程。')}
</div></section>
<section class="duo" id="pickrole"><div class="sectiontitle"><div><div class="tag">同样的雪岭　 / 　两种选择</div><h2>想带一支小队，还是打一手牌？</h2></div><p>画面和手感参考固定，改变玩法。<br>配方可用工作台的「导入配方或分享版」打开。</p></div>
<div class="grid">
${card('quest','局部动作　/　小队冒险','雪峰浮岛寻星队','招募伙伴，选择谁去找星星。换个搭档，同一段路就有了不同的走法。')}
${card('deck','主要玩法　/　卡牌取舍','雪峰星灯渡','留能量还是现在点灯？试着把当前手牌用好，再决定下一次换牌。')}
</div></section></main>
<footer><div><b>造场团队内部演练</b><p>每款游戏都能单独打开和再次编辑。<br>工作台在本机运行，离线包不含外部游戏的封面或素材。</p></div>
<div class="actions">${button(room,'打开工作台 ↗')}${button(start,'从三款参考开始 ↗','main')}</div></footer>
</div></body></html>\n`
put('index.html',html)
assert.equal(rows.length,10)
const record={internal:true,actualPeople:0,automaticCredit:false,rows,links,data,room}
const receipt=join(home,'plus','install-release.json')
if(create&&!existsSync(receipt))write(receipt,JSON.stringify(record,null,2)+'\n',{flag:'wx'})
assert.deepEqual(JSON.parse(read(receipt)),record)
console.log('verified',rows.length,'add-on files',rows.reduce((n,r)=>n+r.bytes,0))
