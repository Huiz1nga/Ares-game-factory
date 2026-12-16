import {readFileSync,writeFileSync} from 'node:fs'
const original = readFileSync(new URL('../index.mjs',import.meta.url),'utf8')
const scene = original.replace('export function createScene','function createScene')
if(scene===original || /<\/script/i.test(scene)) throw Error('无法安全内嵌')
const page = `<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'">
<title>风铃失物局</title>
<style>
*{box-sizing:border-box}
body{margin:0;color:#fff5d8;background:#102535;font:16px/1.5 "Microsoft YaHei UI",system-ui,sans-serif}
main{max-width:960px;margin:auto;padding:16px 0 40px}
header,.keys,.bar,form{display:flex;align-items:center;gap:10px}
header,.bar,.keys,details{margin:0 10px}
header{margin-bottom:12px}
h1{font-size:22px;letter-spacing:2px;margin:0;font-weight:800}
h1::before{content:'✦';color:#ffcd65;margin-right:8px}
output{margin-left:auto;color:#ffd986;font:700 20px/1.4 monospace}
button,input,select{font:inherit;border:0;border-radius:12px;min-height:44px;padding:6px 12px}
button{cursor:pointer;font-weight:700;touch-action:none;color:#fff5d8;background:#254455;user-select:none}
:focus-visible{outline:3px solid #ffd67a;outline-offset:2px}
#again{font-size:15px}
canvas{display:block;width:100%;height:auto;border-radius:16px}
.keys{margin-top:12px}
.keys button{min-width:0;flex:1;height:56px;font-size:23px;box-shadow:0 4px #091923}
.keys button:last-child{flex:2;background:#ffd36e;color:#472633;font-size:19px}
.keys button[data-on]{transform:translateY(3px);box-shadow:none;background:#f47445;color:#fff}
.bar{justify-content:space-between;margin-top:15px;min-height:28px}
strong{color:#ffdc8a}
#guide{font-size:14px;color:#bad7da;text-align:right}
details{margin-top:12px;border-top:1px solid #355869;color:#cfe6e2}
summary{padding:12px 0;cursor:pointer}
form{flex-wrap:wrap}
label{display:grid;font-size:13px;gap:6px}
input,select{font-size:16px;min-width:84px;color:#162c3c;background:#fff4d9}
p{font-size:15px;margin:10px 0}
@media(max-width:680px){
main{padding-top:8px}header{margin-bottom:8px}h1{font-size:18px;letter-spacing:0}output{font-size:17px}
canvas{border-radius:0}.keys{gap:6px}.keys button{height:50px;font-size:20px;padding:5px}
.keys button:last-child{font-size:16px;flex:1.8}.bar{align-items:start;flex-direction:column;gap:4px}
#guide{font-size:13px}#again{padding:4px 10px}
}
@media(orientation:landscape) and (max-height:550px){
main{padding-top:0;max-width:min(100vw,calc((100dvh - 120px)*16/9))}
header{margin-bottom:0}h1{font-size:16px}.keys{margin-top:5px}.keys button{height:48px}
}
</style>
<main>
<header><h1>风铃失物局</h1><output id="counter"></output><button id="again">重开</button></header>
<canvas width="960" height="540" aria-label="凭两张记录追查包裹，左右选站，上下回看，确认盖章"></canvas>
<div class="keys">
<button data-k="left" aria-label="前一站">←</button>
<button data-k="right" aria-label="后一站">→</button>
<button data-k="up" aria-label="上一步">↑</button>
<button data-k="down" aria-label="下一步">↓</button>
<button data-k="action"></button>
</div>
<div class="bar"><strong id="status" role="status"></strong><span id="guide">左右选站 · 上下换步 · 空格确认</span></div>
<details><summary>换一局 · 玩法说明</summary>
<form id="choices">
<label>调查方式<select name="pattern"><option value="switch">物证核对</option><option value="sweep">校钟查车</option><option value="pulse">换乘追踪</option></select></label>
<label>车站<select name="world"><option value="ink">溪山</option><option value="alpine">雪岭</option><option value="dusk">沙海</option><option value="neon">霓虹</option></select></label>
<label>难度<select name="difficulty"><option value="easy">简单</option><option value="normal">普通</option><option value="hard">困难</option></select></label>
<label>按键<select name="feel"><option value="flow">平顺</option><option value="snap">灵敏</option><option value="weight">惯性</option></select></label>
<label>目标<select name="target"><option>3</option><option>5</option><option>7</option></select></label>
<label>种子<input type="number" name="seed" value="71" min="1" max="9999" step="1" required></label>
<button type="submit">开始新局</button>
</form>
<p>站长手里的包裹要去哪？先核两条线索，再交付。左右键选站，空格盖章。上下键回看，再按原位置可撤销。答错扣一颗心，连续两件全对补一颗。</p>
<p>物证或班表题每条记录都能排除一站。站钟慢几分钟就加几分钟，快则减。进站后最多等五分钟，可赶上同一分钟的车。“行”是行车时长。</p>
<p>换乘时每次沿指定线路找下一站。倒查时从终点开始，按纸上给出的顺序逆着箭头找来站。</p>
</details>
</main>
<script>
'use strict'
${scene}
const find=q=>document.querySelector(q)
const paint=find('canvas').getContext('2d')
const buttons=Array.from(document.querySelectorAll('[data-k]'))
const action=buttons.at(-1)
const menu=find('#choices')
const keyNames={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',Space:'action',KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down'}
const pressed=new Map(), latched=new Set()
let game, previous=0, debt=0
function resetKeys(){pressed.clear();latched.clear();buttons.forEach(b=>b.removeAttribute('data-on'))}
function start(){
  const fields=Object.fromEntries(new FormData(menu))
  const current={...fields,engine:'deduce',target:Number(fields.target),seed:Number(fields.seed)}
  game=createScene(current)
  find('details').open=false
  resetKeys(); render()
}
function reset(){game.reset();resetKeys();render()}
function press(id,name) {
  if(game.snapshot().status!=='playing') {
    if(name==='action')reset()
    return
  }
  pressed.set(id,name)
  latched.add(name)
}
function render() {
  game.draw(paint)
  const s=game.snapshot()
  const result=s.status!=='playing'
  const next=result?'重开':s.settling?'下一件':s.phase===2?(s.clue.reverse?'查明':'交付'):
    s.proof[s.phase]===s.selected?'撤销':s.pattern==='pulse'?'标记':'划掉'
  const help=s.pattern==='sweep' ? '先校钟，最多等五分钟。' :
    s.pattern==='switch' ? '排除两站，把包裹交给第三站。' :
    s.clue.reverse ? '从终点出发，沿箭头反查三次。' : '照纸条换乘，追踪包裹的去向。'
  const report=result?s.hint:s.settling?s.lastDelivery.why:s.feedback||help
  const set=(node,text)=>{if(node.textContent!==text)node.textContent=text}
  set(action,next)
  set(find('#counter'),s.score+' / '+s.target)
  set(find('#status'),report)
}
for(const b of buttons) {
  b.addEventListener('pointerdown',e=>{
    e.preventDefault()
    if(e.button!==0)return
    b.setPointerCapture(e.pointerId)
    press(e.pointerId,b.dataset.k)
  })
  for(const event of ['lostpointercapture','pointerup','pointercancel'])
    b.addEventListener(event,e=>pressed.delete(e.pointerId))
  b.addEventListener('click',e=>{if(e.detail===0){press('assist',b.dataset.k);pressed.delete('assist')}})
}
window.addEventListener('keydown',e=>{
  const key=keyNames[e.code]
  if(!key || e.metaKey || e.altKey || e.ctrlKey || e.target.closest('details,input,select') ||
    (e.code==='Space' && e.target.matches('button')))return
  e.preventDefault()
  if(!e.repeat)press(e.code,key)
})
window.addEventListener('keyup',e=>pressed.delete(e.code))
window.addEventListener('blur',resetKeys)
document.addEventListener('visibilitychange',()=>{resetKeys();previous=0;debt=0})
find('#again').addEventListener('click',e=>{reset();e.currentTarget.blur()})
menu.addEventListener('submit',e=>{e.preventDefault();start();document.activeElement?.blur()})
function frame(now) {
  if(previous)debt+=Math.min(.1,(now-previous)/1000)
  previous=now
  while(debt+1e-10>=1/60){
    const input={}
    for(const key of pressed.values())input[key]=true
    for(const key of latched)input[key]=true
    latched.clear()
    for(const b of buttons)b.toggleAttribute('data-on',!!input[b.dataset.k])
    game.step(1/60,input)
    debt-=1/60
  }
  render()
  requestAnimationFrame(frame)
}
start()
requestAnimationFrame(frame)
</script></html>
`
const out=new URL('../play.html',import.meta.url)
if(process.argv.includes('--check')) {
  if(readFileSync(out,'utf8').replaceAll('\r\n','\n')!==page.replaceAll('\r\n','\n'))throw Error('请先运行 node tests/build.mjs')
} else writeFileSync(out,page)
