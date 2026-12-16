import {compositionFor,withComposition,compositionLayer} from './composition.mjs'

// Small, finite surface. Changing worlds cannot carry the waterwheel to the city.
export function visualQuestion(config){
  if(config?.engine!=='quest')return null
  if(config.world==='ink')return {key:'waterwheel',title:'摘星时，想看茶阁还是水车？',
    original:'保留茶阁',alternative:'换成水车',hint:'看第一颗星背后。水车靠左，溪面在中间。'}
  if(config.world==='neon')return {key:'station',title:'摘星时，想看飞鲸还是高架站？',
    original:'保留飞鲸',alternative:'换成高架站',hint:'看星星上方。高架站更靠上，街道从两侧展开。'}
  return null
}
// A new, disposable preview. A and B draw from one state with one clock.
// No requestAnimationFrame loop or access to the currently running game.
export function stillPair(c,{create,decorate,selectScene,quality,still}){
  const q=visualQuestion(c)
  if(!q)return null
  let layer=false,enabled=false,used=false
  const config=withComposition(c,'original')
  const game=decorate(create,true,(_cfg,base)=>{
    const next=compositionLayer(withComposition(config,q.key),base,selectScene,{quality,still,onFallback(){enabled=false}})
    enabled=next!==base
    return {drawScene(ctx,scene,t){
      if(layer&&enabled){
        used=next.drawScene(ctx,scene,t)===true
        return
      }
      if(base?.drawScene){if(base.drawScene(ctx,scene,t)!==true)enabled=false}
      else {scene.draw(ctx);enabled=false}
    }}
  })(config)
  return function render(a,b,index=1){
    const count=[0,37,61][index]
    if(!Number.isInteger(count))throw Error('未知时刻')
    game.reset()
    for(let i=0;i<count;i++)game.step(1/60,{action:i===0||i===47,right:i>2})
    const s=game.snapshot(),state=JSON.stringify(s)
    const ctx=el=>el.getContext('2d',{alpha:false})
    used=false
    layer=false;game.draw(ctx(a))
    if(state!==JSON.stringify(game.snapshot()))throw Error('预览改变了本局')
    if(enabled){layer=true;game.draw(ctx(b));layer=false}
    if(!used||state!==JSON.stringify(game.snapshot())||
       (count>0&&s.phase!=='run')||(index===2&&!(s.height>0)))return null
    return {tick:count,phase:s.phase,x:s.x,height:s.height}
  }
}

const template=`<style>
:host{display:block;container-type:inline-size;--bright:#c8f399;--text:#f2f6fb;--muted:#b9cada;color:var(--text);font:15px/1.5 system-ui,"Microsoft YaHei",sans-serif}
*{box-sizing:border-box} [hidden]{display:none!important}
article{padding:20px;border-radius:22px;background:#141e2a;border:1px solid #2a3a4b}
h2{font-size:clamp(18px,2.45cqw,25px);margin:0;line-height:1.35;letter-spacing:.01em}
p{margin:5px 0 0;color:var(--muted);font-size:14px}
header,footer,.bar,nav,.labels{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.bar,footer,.labels{justify-content:space-between}
.bar{margin:18px 0 12px}
.bar span{font-size:13px;color:var(--muted)}
button{touch-action:manipulation;-webkit-tap-highlight-color:transparent;font:inherit;color:inherit;background:transparent;border:0;border-radius:9px;padding:8px 14px;min-height:41px;cursor:pointer}
button:hover{background:#2e4155}button:focus-visible{outline:3px solid #fff;outline-offset:3px}
nav{background:#0a141e;padding:4px;border-radius:12px;gap:2px}
nav button{font-size:14px;color:var(--muted);padding:7px 16px}
nav [aria-pressed=true]{background:#314459;color:white}
main{display:grid;grid-template-columns:1fr 1fr;gap:14px}
main button{display:block;min-width:0;background:#1e2c3a;border:2px solid #35485a;padding:0;overflow:hidden;border-radius:15px;text-align:left}
main [aria-pressed=true]{border-color:var(--bright);background:#1e352c}
canvas{width:100%;aspect-ratio:16/9;display:block}
.labels{padding:11px 13px;gap:5px;font-size:16px;font-weight:640}
.labels small{font-size:13px;font-weight:500;color:var(--muted)}
.labels span{display:flex;align-items:center;gap:8px}
.labels span:before{content:"";width:15px;height:15px;border-radius:50%;border:1.5px solid #90a8bd}
[aria-pressed=true] .labels span:before{border-color:var(--bright);background:var(--bright);box-shadow:inset 0 0 0 3px #1e352c}
[aria-pressed=true] .labels{color:var(--bright)}
footer{margin-top:16px}footer p{margin:0}
#go{font-size:16px;background:var(--bright);color:#1e3221;border-radius:12px;min-height:46px;font-weight:660;padding:8px 20px}
#go:hover{background:#e3ffbd}
#error{color:#ffd5a0}
@container(max-width:720px){
  article{padding:14px}.labels{padding:8px 9px;font-size:14px}
  .bar{margin:12px 0}footer{margin-top:12px}nav button{padding:6px 12px}
}
@container(max-width:600px){
  article{padding:10px;border-radius:16px}main{grid-template-columns:1fr;gap:8px}
  .bar{margin:8px 0;gap:2px}.bar span{display:none}nav{width:100%;padding:3px}nav button{flex:1;padding:5px 3px;min-height:36px}
  main button{border-radius:11px}.labels{padding:5px 8px;min-height:32px}
  h2{font-size:17px}p,.labels small{font-size:13px}footer{margin-top:9px;gap:7px}
  #go{width:100%;font-size:15px;min-height:44px}
}
</style>
<article lang="zh-CN">
<header><h2></h2></header><p id="hint"></p>
<div id="ready" hidden>
  <div class="bar"><nav aria-label="两张图同步切换"><button>出发前</button><button>向右走</button><button>起跳时</button></nav><span>同一开局 · 同一操作</span></div>
  <main aria-label="点画面选择背景"></main>
  <footer><p id="state" aria-live="polite"></p><button id="go"></button></footer>
</div>
<p id="error" role="status" hidden></p>
</article>`

// Invoke on a dedicated host. The caller owns pause, revision and history.
// onApply(config) is synchronous and only fired by the explicit final button.
export function mountVisualChoice(host,options){
  const {config:c,valid=()=>true,onApply}=options
  const q=visualQuestion(c)
  if(!q)return null
  const doc=host.ownerDocument,box=doc.createElement('div'),root=box.attachShadow({mode:'open'})
  root.innerHTML=template
  host.append(box)
  const $=sel=>root.querySelector(sel)
  let disposed=false,failed=false,confirmed=false,pick=compositionFor(c),view,observation
  const error=msg=>{
    failed=true;view=null;observation=null;pick='original'
    $('#ready').hidden=true;$('#hint').hidden=true
    $('#error').textContent=msg;$('#error').hidden=false
    options.onUnavailable?.(msg)
  }
  const alive=()=>{
    if(disposed||failed||confirmed)return false
    if(!valid()){error('画面已更换。请重新打开对照。');return false}
    return true
  }
  const status=()=>['original',q.key].forEach((key,i)=>{
    const b=cards[i],active=pick===key
    b.setAttribute('aria-pressed',String(active))
    b.querySelector('small').textContent=active?'已选':key===compositionFor(c)?'原先的选择':'点图选择'
    if(active){
      $('#go').textContent='用'+(i?q.alternative:q.original).slice(2)+'试玩'
      $('#state').textContent='只换背景，试玩从头开始。'
    }
  })
  $('h2').textContent=q.title;$('#hint').textContent=q.hint
  const cards=[q.original,q.alternative].map((name,i)=>{
    const btn=doc.createElement('button')
    btn.innerHTML='<canvas width="960" height="540" aria-hidden="true"></canvas><div class="labels"><span></span><small></small></div>'
    btn.querySelector('span').textContent=name.slice(2)
    btn.setAttribute('aria-label','选择'+name.slice(2))
    btn.onclick=()=>{if(alive()){pick=i?q.key:'original';status()}}
    $('main').append(btn)
    return btn
  })
  const tabs=Array.from(root.querySelectorAll('nav button'))
  const fallback='暂时无法对照。可以继续用默认背景试玩。'
  function seek(i){
    if(!alive())return
    try{
      observation=view(...cards.map(b=>b.querySelector('canvas')),i)
      if(!observation)throw Error()
      tabs.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
      $('#ready').hidden=false
    }catch{error(fallback)}
  }
  tabs.forEach((el,i)=>el.onclick=()=>seek(i))
  for(const el of root.querySelectorAll('button'))el.type='button'
  $('#go').onclick=()=>{
    if(!alive()||!observation)return
    confirmed=true
    try{
      if(typeof onApply!=='function'||onApply(withComposition(c,pick))===false)throw Error()
      $('#go').disabled=true
      $('#state').textContent='已采用。'
      view=null
    }catch{error('本次没有应用成功，请重新打开对照。')}
  }
  try{view=stillPair(c,options);status();seek(1)}catch{error(fallback)}
  return {destroy(){disposed=true;view=null;box.remove()},
    get pending(){return pick},get available(){return !disposed&&!failed&&!confirmed},
    get moment(){return observation&&{...observation}}}
}
