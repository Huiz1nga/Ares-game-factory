import {readFileSync,writeFileSync} from 'node:fs'
const path=n=>new URL(n,import.meta.url)
const core=readFileSync(path('experiments.mjs'),'utf8').replaceAll('export function','function')
const catalog=JSON.parse(readFileSync(path('records.json'),'utf8')).candidates
const refs=[['arrive','depot'],['print','import'],['case','unlock'],['strike','release'],['order','topics'],['route','labor']]
const references=refs.map(row=>row.map(id=>catalog.find(r=>r.id===id).title).join(' · '))
const html=`<!doctype html>
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline';script-src 'unsafe-inline'">
<title>渡口试验所 · 六种小局</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#f5f2e8;color:#132f34;font:16px/1.65 system-ui,"Microsoft YaHei UI",sans-serif}
main{max-width:1050px;margin:auto;padding:36px 24px}
header,nav,.pair,.meter,.tail,.storyline{display:flex;align-items:center;gap:12px}
header{justify-content:space-between;border-bottom:1px solid #b0c3b8;padding-bottom:15px}
mark{padding:3px 11px;background:#e6deca;color:#304244;border-radius:7px;font-size:13px}
h1,h2,p{margin:0}h1{font-size:29px;letter-spacing:.08em}
h1:before{content:'◒ ';color:#d26431}
nav{margin:22px 0;flex-wrap:wrap;gap:6px}
button,select,input{font:inherit}
button,select{cursor:pointer;min-height:44px;border-radius:12px;border:1px solid #c0cabb;color:inherit;background:#fcfbf4;padding:7px 14px}
button:focus-visible,select:focus-visible,input:focus-visible{outline:3px solid #f77438;outline-offset:2px}
nav button{flex:1;white-space:nowrap;font-size:15px;font-weight:650}
nav button[aria-pressed=true],button:active{background:#104b46;color:#fff;border-color:#104b46}
section{display:grid;grid-template-columns:46fr 54fr;gap:0;border-radius:24px;overflow:hidden;background:#fffdf5;box-shadow:0 8px 42px #3246250e}
article,aside{padding:32px}
article>p{line-height:1.75;margin:10px 0 16px;color:#436164}
h2{font-size:26px;line-height:1.25}
label{display:flex;align-items:center;gap:10px;margin:12px 0;justify-content:space-between;flex-wrap:wrap}
select{max-width:100%;background:#f5f5ed;font-weight:600}
input[type=range]{accent-color:#087466;min-width:100%;margin:0}
input[type=checkbox]{width:22px;height:22px;accent-color:#087466}
#controls label>span{font-weight:650}
#reset{margin-top:16px;border-radius:30px}
aside{background:#123d43;color:#ecf6ed;display:flex;flex-direction:column;justify-content:center}
aside h2{color:#ffe38c;font-size:29px;margin:8px 0}
#graph{margin:26px 0;min-height:112px}
.meter{margin:15px 0}
.meter span{flex:0 0 69px;font-size:14px}
.meter i{display:block;flex:1;background:#36575a;height:12px;border-radius:9px;position:relative}
.meter b{height:12px;background:#6ed9ac;display:block;border-radius:9px}
.meter em{font-style:normal;width:72px;text-align:right;color:#ffd77b}
.storyline{flex-wrap:wrap;gap:7px}
.storyline span{background:#20545a;border-radius:10px;padding:6px 12px;font-weight:600}
#compare{padding-top:16px;border-top:1px solid #41706f;color:#ffe391}
.tail{align-items:start;justify-content:space-between;margin-top:23px;font-size:14px;color:#476361;flex-wrap:wrap}
.tail p{flex:2;min-width:210px}.tail small{flex:1;min-width:184px}
#pulse{touch-action:none;user-select:none;background:#ffdc7b;border-color:#d2a636;font-weight:700;display:block;width:100%;margin-top:12px}
#rail{display:block;position:relative;overflow:hidden;background:#d5e6df;height:18px;border-radius:6px; margin-top:16px}
#rail:before,#rail:after{position:absolute;content:'';width:4px;height:100%;background:#1e7266;left:40%}#rail:after{left:73.33%}
#pin{position:absolute;height:18px;width:8px;background:#f36c3a;left:0}
@media(max-width:730px){body{font-size:15px;line-height:1.5}article>p{line-height:1.55;margin:6px 0 10px}label{gap:3px;margin:8px 0}nav{gap:4px}.meter{margin:8px 0}.tail p{min-width:250px}#reset{margin-top:6px}#compare{padding-top:8px}#graph{margin:10px 0}#pulse{margin-top:6px}#rail{margin-top:9px}main{padding:15px 10px}section{grid-template-columns:1fr}article,aside{padding:14px}h1{font-size:22px}h2,aside h2{font-size:22px}nav button{flex:1 0 29%;font-size:14px;padding:6px 4px}nav{margin:13px 0}#graph{margin:8px 0;min-height:42px}mark{font-size:12px}.tail{margin-top:16px}}
</style>
<main>
<header><h1>渡口试验所</h1><mark>离线 · 六种小局</mark></header>
<nav aria-label="切换试验"></nav>
<section><article>
<h2 id="title"></h2><p id="intro"></p><div id="controls"></div>
<button id="reset">恢复初值</button>
</article>
<aside aria-live="polite"><span id="label"></span><h2 id="result"></h2><p id="reason"></p>
<div id="graph"></div><p id="compare"></p></aside></section>
<div class="tail"><p id="boundary"></p><small id="sources"></small></div>
</main>
<script>
'use strict'
${core}
const refs=${JSON.stringify(references)}
const el=id=>document.getElementById(id)
const meter=(name,value,max,unit)=>'<div class="meter"><span>'+name+'</span><i><b style="width:'+Math.min(value/max,1)*100+'%"></b></i><em>'+value+unit+'</em></div>'
const labels=list=>'<div class="storyline">'+list.map(s=>'<span>'+s+'</span>').join('')+'</div>'
const scenes=[
 ['调度','绕去收一件，赶得上吗？','第 4 拍要两艇都在港，准点得 5 分。第一艇第 1 拍到。第二艇第 2 拍起出发可先取一份 2 分小件。','飞行拍数是本地实验值。在途不计入到岗，实验不代替调度引擎的实际帧表。',
  [['出发拍',2,0,5],['返港用时',2,1,4]],
  (a,t)=>{const v=harbor(a,t);return ['本轮 '+v.total+' 分',v.crew===2?'两艇赶上同一窗口。':'第二艇晚到，双艇任务落空。',meter('第一艇',1,9,' 拍')+meter('第二艇',a+t,9,' 拍')+meter('到岗数',v.crew,2,' 艇'),'同样航程，立即出发得 '+harbor(0,t).total+' 分。']}],
 ['生产','先扩仓，还是先装盒？','工位每拍只能完成一个动作。一个果、一张纸装一盒，每盒得 4 分。每种材料多一格容量，整局付 1 分。','单工位顺序实验。生产引擎可以并行，扩仓费用只用于这个对照。',
  [['工序','果果纸纸盒盒',['果果纸纸盒盒','果纸盒果纸盒','盒果纸果盒纸']],['每种库容',1,1,3]],
  (a,t)=>{const v=workshop(a,t);return ['净得 '+v.net+' 分',v.boxes+' 盒已交，'+v.blocked+' 拍因满仓或缺料空转。',labels(v.trace),'保持库容，交替生产和装盒得 '+workshop('果纸盒果纸盒',t).net+' 分。']}],
 ['查证','只有站名能签收吗？','口供认圆印，照片认绳结数。东渡是圆印两结，茶巷是圆印三结，水门是方印两结。勾选证据后再交付。','这是一张简化核对表。设为一结会制造冲突，应退回重查。真实推理组件只发放有唯一解的题。',
  [['登记口供',true],['登记照片',false],['照片绳结',2,1,3],['交给','东渡',['东渡','茶巷','水门']]],
  (x,y,k,d)=>{const v=ledger([...(x?['wax']:[]),...(y?['cord']:[])],k,d);return [v.state+' · '+v.score+' 分',v.score?'印章和绳结都吻合，可以交付。':v.charged?'两条记录已齐，去向有误。扣一次机会。':'记录缺失或相冲，退回核对，不扣机会。',labels(v.eligible.length?v.eligible:['无相符站点']),'两证齐全时，交给当前站的判定为“'+ledger(['wax','cord'],k,d).state+'”。']}],
 ['演奏','何时放开这枚长音？','第一条绿线按住，第二条松开。也可拖动参数复验。起拍限差 90 毫秒。','绿线相隔 500 毫秒。本机静音试奏，未校准设备。实按与滑杆分开显示。',
  [['起拍偏差',-55,-250,250],['松手时点',430,0,800],['允许早松',80,0,140]],
  (a,b,t)=>{const v=sustain(a,b,t);return [v.state+' · '+v.score+' 分','按住 '+v.held+' 毫秒。最早可在起拍后 '+(500-t)+' 毫秒松开。',meter('持有',v.held,1000,' ms')+meter('早松',Math.max(0,500-b),500,' ms'),'关闭尾端容错得 '+sustain(a,b,0).score+' 分。']}],
 ['剧情','先访还是先验？','访客给口供，验票给票根。先访可额外获得向导。两种证据齐全后才交接，重复拜访不增加凭证。','顺序影响旁支，主线核对事实集合。只推演布尔状态，不使用上游台词或情节。',
  [['行动顺序','访验交',['访验交','验访交','访访交','验交访交','访交验交']]],
  a=>{const v=courier(a);return [v.complete?'主线已完成':'主线未完成','已记 '+v.facts.length+' 种凭证，向导奖励 '+v.bonus+' 分。',labels(v.trace),'改成先验再访，主线可完成，向导奖励为 0。']}],
 ['路线','要省油，还是要快？','从港口到集市，只在期限内选耗油最少的线路。油耗相同选更快的一条。关闭桥面观察绕行。','枚举固定小图的简单路径，时长与油耗均为游戏数值。只看眼前最省油的边可能错过截止拍。',
  [['最晚抵达',6,2,10],['桥面开放',true]],
  (d,o)=>{const v=itinerary(d,o),b=v.best;return [b.route,b.time+' 拍抵达，耗油 '+b.fuel+' 格。'+v.count+' 条线路可行。',labels(v.valid.map(x=>x.route+' · '+x.time+'拍 / '+x.fuel+'油')),'若限时 2 拍，只能走 '+itinerary(2,o).best.route+'，耗 7 格油。']}]
]
let selected=0, state, anim=0
function update() {
  const [title,reason,graph,compare]=scenes[selected][5](...state)
  el('label').textContent='0'+(selected+1)+'  /  '+scenes[selected][0]+'结算'
  el('result').textContent=title;el('reason').textContent=reason
  el('graph').innerHTML=graph;el('compare').textContent=compare
}
function tapTrial(){
  const rail=document.createElement('div')
  rail.innerHTML='<div id="rail"><span id="pin"></span></div><button id="pulse">按住试奏</button><small id="live">等橙点到第一条绿线</small>'
  el('controls').append(rail)
  const button=el('pulse'),now=()=>performance.now(),zero=now()
  let start=null,goal=null,owner=null
  function frame(){el('pin').style.left=((now()-zero)%1500)/15+'%';anim=requestAnimationFrame(frame)}
  frame()
  function down(id){
    if(owner!==null)return
    owner=id;start=now();goal=zero+600+Math.round((start-zero-600)/1500)*1500
    el('live').textContent='到第二条绿线时松开'
  }
  function up(id){
    if(owner!==id||start===null)return
    const a=Math.round(start-goal),b=Math.round(now()-goal)
    owner=null;start=null
    const result=Math.abs(a)>250||b<0||b>800?'离拍 · 0 分':sustain(a,b,state[2]).score+' 分'
    el('live').textContent='实按 '+a+' ms，松开 '+b+' ms，'+result
  }
  button.onpointerdown=e=>{e.preventDefault();button.setPointerCapture(e.pointerId);down(e.pointerId)}
  button.onpointerup=e=>up(e.pointerId)
  button.onpointercancel=()=>{owner=start=null;el('live').textContent='已取消'}
  button.onkeydown=e=>{if(e.code==='Space'){e.preventDefault();if(!e.repeat)down('space')}}
  button.onkeyup=e=>{if(e.code==='Space')up('space')}
  button.onblur=()=>{owner=start=null}
}
function pick(i){
  cancelAnimationFrame(anim)
  selected=i
  const [name,title,intro,edge,fields]=scenes[i]
  state=fields.map(f=>f[1])
  document.querySelectorAll('nav button').forEach((b,k)=>b.setAttribute('aria-pressed',k===i))
  for(const [id,msg] of Object.entries({title,intro,boundary:edge,sources:'机制参照 · '+refs[i]}))el(id).textContent=msg
  el('controls').replaceChildren()
  fields.forEach(([name,value,lo,hi],k)=>{
    const label=document.createElement('label'),span=document.createElement('span')
    const input=document.createElement(Array.isArray(lo)?'select':'input')
    span.textContent=name
    if(Array.isArray(lo))for(const item of lo)input.add(new Option(item,item))
    else if(typeof value==='boolean'){input.type='checkbox';input.checked=value}
    else {input.type='range';input.min=lo;input.max=hi}
    input.value=value
    const refresh=()=>{
      state[k]=input.type==='range'?Number(input.value):input.type==='checkbox'?input.checked:input.value
      if(input.type==='range')span.textContent=name+'  '+state[k]
    }
    input.oninput=()=>{refresh();update()}
    label.append(span,input);el('controls').append(label);refresh()
  })
  if(i===3)tapTrial()
  update()
}
scenes.forEach(([text],i)=>{
  const b=document.createElement('button')
  b.textContent=text;b.onclick=()=>pick(i);document.querySelector('nav').append(b)
})
el('reset').onclick=()=>pick(selected)
pick(0)
</script></html>
`
if(process.argv.includes('--check')){
  if(readFileSync(path('lab.html'),'utf8').replaceAll('\r\n','\n')!==html.replaceAll('\r\n','\n'))throw Error('请重建离线页')
}else writeFileSync(path('lab.html'),html)
