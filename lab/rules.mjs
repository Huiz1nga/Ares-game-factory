import {jobs} from './jobs.mjs'
import {create,components,replay} from '../factory/kit/rules.mjs'
const $=id=>document.getElementById(id)
let idx=0,game,s,saveKey,ctx,sound=false,t
const read=k=>{try{return localStorage.getItem(k)}catch{return ''}}
const save=()=>{try{localStorage.setItem(saveKey,s.history)}catch{say('当前浏览器无法保存进度')}}
const say=text=>{$('toast').textContent=text;clearTimeout(t);t=setTimeout(()=>$('toast').textContent='',4000)}
function display(){
 const {p}=game
 $('score').textContent=s.score+' / '+p.goal
 $('turn').textContent=s.turn+' / '+p.limit
 $('battery').hidden=s.energy===null
 $('energy').textContent=s.energy+' / 3'
 const options=game.choices(s)
 for(const k of ['A','B'])$(k).disabled=!options.includes(k)
 const result=s.status==='won'?'达成目标  ·  '+s.score+' 分':s.status==='lost'?'本局结束  ·  差 '+(p.goal-s.score)+' 分':null
 $('hint').textContent=result||(!options.includes('B')?s.energy===0?'能量用尽，缓行补电':'快行后需要缓行休整':s.turn?'刚才得了 '+s.last+' 分，继续选下一步':'选一种走法开始')
 const trail=document.querySelector('.trail');trail.replaceChildren()
 for(let i=0;i<p.limit;i++){const n=document.createElement('span');n.textContent=s.history[i]||'·';if(n.textContent!=='·')n.className=n.textContent;trail.append(n)}
 $('receipt').textContent='本机私有  /  '+jobs[idx].sha.slice(0,8)+'  /  进度按版本分开保存'
 document.querySelectorAll('#list button').forEach((b,k)=>b.setAttribute('aria-pressed',String(idx===k)))
}
function select(i,sequence){
 $('spark').getAnimations().forEach(a=>a.cancel());$('spark').textContent=''
 const job=jobs[i];idx=i;game=create(job.recipe)
 saveKey='zc.rules.1.'+i+'.'+job.sha
 const input=sequence??read(saveKey)??''
 s=replay(job.recipe,/^[AB]{0,6}$/.test(input)?input:'')
 $('play').classList.toggle('tea',game.p.theme==='garden')
 $('kind').textContent='0'+i+'  /  '+job.kind
 $('name').textContent=job.name
 $('brief').textContent=job.text
 $('rule').textContent=['本局需在 '+game.p.limit+' 步内拿到 '+game.p.goal+' 分。',...game.p.modules.map(k=>components[k]),game.p.rule||''].join(' ')
 history.replaceState(null,'','?v='+i)
 display()
 const button=$('list').children[i];if($('list').scrollWidth>$('list').clientWidth)$('list').scrollLeft=button.offsetLeft-$('list').offsetLeft-12
}
function note(freq){
 if(!sound||!ctx)return
 const osc=ctx.createOscillator(),vol=ctx.createGain(),now=ctx.currentTime
 osc.frequency.value=freq;osc.type='sine';osc.connect(vol);vol.connect(ctx.destination)
 vol.gain.setValueAtTime(.001,now);vol.gain.linearRampToValueAtTime(.105,now+.012);vol.gain.exponentialRampToValueAtTime(.0001,now+.46)
 osc.start();osc.stop(now+.5)
}
function act(key){
 const n=game.move(s,key)
 if(s===n)return
 s=n;save();display()
 const spark=$('spark');spark.textContent='+'+s.last
 if(!matchMedia('(prefers-reduced-motion:reduce)').matches)spark.animate([{opacity:0,transform:'translateY(0)'},{opacity:1,offset:.28},{opacity:0,transform:'translateY(-45px)'}],{duration:720})
 note(s.status==='won'?784:s.last>2?659:key==='B'?493:391)
}
for(const [i,job] of jobs.entries()){
 const b=document.createElement('button')
 b.innerHTML='<em>0'+i+'</em><span>'+job.name+'</span><i>'+job.kind+'</i>'
 b.onclick=()=>select(i)
 $('list').append(b)
}
$('sound').onclick=async()=>{try{ctx??=new AudioContext();await ctx.resume();sound=!sound;$('sound').setAttribute('aria-pressed',sound);$('sound').textContent=sound?'声音开':'声音关';note(523)}catch{say('当前设备无法开启声音')}}
$('A').onclick=()=>act('A');$('B').onclick=()=>act('B')
$('reset').onclick=()=>{s=game.reset();save();display();note(329)}
$('copy').onclick=async()=>{const u=new URL(location.href);u.searchParams.set('s',s.history);u.searchParams.set('rev',jobs[idx].sha.slice(0,8));try{await navigator.clipboard.writeText(u.href);say('已复制回放链接，仅本机服务开启时有效')}catch{window.prompt('本机回放链接',u.href)}}
addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||document.querySelector('dialog[open]'))return;if(['KeyA','KeyB'].includes(e.code))act(e.code.at(-1))})
const q=new URLSearchParams(location.search),v=/^[0-7]$/.test(q.get('v'))?Number(q.get('v')):5
const valid=q.get('rev')===jobs[v].sha.slice(0,8)&&/^[AB]{0,6}$/.test(q.get('s'))
select(v,valid?q.get('s'):undefined)
if(q.has('s'))say(valid?'已按链接还原本局进度':'链接版本或记录不符，已恢复本地进度')
