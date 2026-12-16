const $=id=>document.getElementById(id)
let uniform=false
const theme=()=>{$('theme').textContent=document.documentElement.classList.contains('dark')?'浅色':'深色'}
document.documentElement.classList.toggle('dark',matchMedia('(prefers-color-scheme:dark)').matches)
theme();$('theme').onclick=()=>{document.documentElement.classList.toggle('dark');theme()}
function draw(){
  const test=location.hash==='#editor'
  $('harvest').hidden=test;$('level').hidden=!test
  $('editor').setAttribute('aria-pressed',test);$('steady').setAttribute('aria-pressed',!test)
  if(!test){
    const speed=+$('speed').value,values=uniform?Array(6).fill(speed):[100,speed,100,100,speed,100]
    $('value').textContent=(speed/100).toFixed(2)
    $('constant').textContent=uniform?'切回两次颠簸':'切为全程匀速'
    $('mode').textContent=uniform?'六拍都用所选速度。':'第 2 和第 5 拍颠簸，其余固定 1.00 格/秒。'
    const groups=[110,120].map(limit=>sampleTrace(values,limit))
    $('result').innerHTML=groups.map(({total,power,aborts,frames},i)=>'<div class="box"><b>'+['A　超过 1.10 就中断','B　超过 1.20 才中断'][i]+'</b><span class="metric">入库 '+total+' 件</span><div class="lane">'+frames.map(f=>'<span class="'+(f.note==='入库'?'hot':f.note==='中断'?'cold':'')+'">'+(f.speed/100).toFixed(2)+'<br>'+f.note+'<br>余 '+f.power+'</span>').join('')+'</div><p>中断 '+aborts+' 次，余电 '+power+' 格</p></div>').join('')
    $('insight').textContent=groups[1].total>groups[0].total?'只放宽中断条件，就能熬过短暂颠簸。试切为全程匀速，看能否从零启动。':uniform&&speed>110?'反例成立。全程都高于启动线，两组都没有开工。':speed>120?'超过两条中断线，两组都损失进度。':'颠簸没有越过起步门槛，两条规则表现相同。'
    $('limits').textContent='借鉴 moon-rover 的速度门槛差。拍数、电量、自动重试均为本地假设。要迁入采集、读条或靠泊，先确定中断是否退费。'
  }else{
    const fee=+$('fee').value,budget=+$('budget').value
    const {old,full,naive}=compareMap(fee,budget)
    $('cost').textContent=fee+' 票';$('units').textContent=budget
    $('replay').textContent='旧路线 · 港口 → 山口 → 渡船 → 集市　'+(old.valid?'仍可到达。':'在山口缺票，旧参考步数失效。')
    $('path').setAttribute('d',full.status!=='solved'?'':full.steps===3?'M59 73H565':'M59 73L156 170 253 73H565')
    $('result').innerHTML=[naive,full].map((v,i)=>'<div class="box"><b>'+['A　只记位置 · 反例','B　位置和余票一起记'][i]+'</b><span class="metric">'+(v.status==='limit'?'到限，仍未知':v.status==='empty'?(i?'无解':'未找到'):'找到 '+v.steps+' 步路线')+'</span><p>'+(v.route||'已检查 '+v.expanded.length+' 个状态')+'</p><div class="note">检查顺序 · 地点与余票<br>'+v.expanded.join(' ／ ')+'</div></div>').join('')
    $('insight').textContent=full.status==='limit'?'达到搜索预算。增加预算再看，不能把未知判成无解。':full.status==='empty'?'即使全程省票，仍凑不够渡费。完整状态穷尽后才能报告无解。':old.valid?'直达能过。把渡费升到 1 票，尝试让同一山口出现两种余票。':'旧解失效，但绕茶园可以带票到山口。只记位置会把这个新状态丢掉。'
    $('limits').textContent='参照 lumen 的分层求解和 lensing-game 的参考解重放。地图、票制和计数均为本地假设，只对本页的有向图、每边一步且票不能透支的条件成立。'
  }
}
for(const id of ['editor','steady'])$(id).onclick=()=>{location.hash=id;draw()}
for(const id of ['fee','budget','speed'])$(id).oninput=draw
$('constant').onclick=()=>{uniform=!uniform;draw()}
$('over').onclick=()=>{$('speed').value=121;draw()}
$('base').onclick=()=>{uniform=false;$('speed').value=115;draw()}
$('again').onclick=()=>{$('fee').value=1;$('budget').value=6;draw()}
$('tight').onclick=()=>{$('budget').value=5;draw()}
window.addEventListener('hashchange',draw);draw()