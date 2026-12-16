import {withQuestArt} from './draw.mjs'
export {withQuestArt}

export function questChoice(c){
  if(c?.engine!=='quest')return null
  if(c.world==='ink')return {key:'waterwheel',before:'茶阁',after:'水车',where:'水车在左边，第一颗星背后是溪面。'}
  if(c.world==='neon')return {key:'station',before:'飞鲸',after:'高架站',where:'高架站在星星上方，街道从两侧展开。'}
  return null
}

// One disposable game, fixed simulation time. The original active game is
// never passed in. The host supplies its actual factory chain and decorator.
function paintPair(canvases,q,{config,create,decorate,quality,still}){
  let other=false,painted=false
  const make=withQuestArt(create,{quality,still,enabled:()=>other,onDraw(){painted=true}})
  const c={...config,composition:q.key}
  if(Array.isArray(config.grade))c.grade=config.grade.slice()
  const scene=decorate(make)(c)
  for(let t=0;t<37;t++)scene.step(1/60,{action:t===0,right:t>2,left:false,up:false,down:false})
  const before=JSON.stringify(scene.snapshot())
  const samples=[]
  for(const canvas of canvases){
    canvas.width=960;canvas.height=540
    const ctx=canvas.getContext('2d',{alpha:false})
    scene.draw(ctx)
    if(before!==JSON.stringify(scene.snapshot()))return false
    if(other&&!painted)return false
    samples.push(ctx.getImageData(0,0,960,388).data)
    other=true
  }
  // Reject an empty or ineffective preview, including small raster jitter.
  let n=0
  for(let i=0;i<samples[0].length;i+=16){
    const [a,b]=samples
    if(Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))>=8&&++n>=64)return true
  }
  return false
}

const styles=`
:host{display:block;container-type:inline-size;color:var(--fg,#f0f5fb);font:15px/1.5 system-ui,"Microsoft YaHei",sans-serif}
*{box-sizing:border-box}
section{background:var(--panel,#141d28);border:1px solid var(--line,#304053);border-radius:18px;padding:17px}
h3,p{margin:0}h3{font-size:clamp(17px,2.4cqw,22px)}
p,small{font-size:13px;color:var(--muted,#bac8d8)}
p{margin-top:4px}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:14px 0}
button{font:inherit;color:inherit;background:var(--field,#213043);border:0;border-radius:12px;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
button:hover{filter:brightness(1.08)}
button:focus-visible{outline:3px solid var(--accent,#bef59d);outline-offset:3px}
.pair button{border:2px solid transparent;padding:0;min-width:0;overflow:hidden}
button[aria-pressed=true]{border-color:var(--accent,#bef59d);color:var(--accent,#bef59d);background:var(--soft,#22352f)}
canvas{width:100%;height:auto;display:block}
.cap,footer{display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.cap{padding:8px 11px}
b:before{content:'';display:inline-block;width:13px;height:13px;border-radius:50%;border:1px solid var(--muted,#bac8d8);margin-right:7px;vertical-align:-2px}
[aria-pressed=true] b:before{border-color:currentColor;background:currentColor;box-shadow:inset 0 0 0 3px var(--soft,#22352f)}
footer button{min-height:44px;padding:8px 19px;background:var(--accent,#bef59d);color:var(--accentink,#162d1f);font-weight:650}
@container(max-width:610px){
  section{padding:10px;border-radius:14px}.pair{grid-template-columns:1fr;gap:7px;margin:9px 0}
  .cap{padding:5px 8px;font-size:14px}footer{gap:6px}footer button{width:100%}
}
`

// A null result leaves the target untouched. No fallback text, no actions.
export function mountVisualChoice(host,options={}){
  const {config:c,onConfirm,valid=()=>true}=options
  const q=questChoice(c)
  if(!q||!host?.ownerDocument||typeof onConfirm!=='function'||options.quality==='off'||
     typeof OffscreenCanvas!=='function'||typeof Proxy!=='function'||typeof Path2D!=='function')return null
  const doc=host.ownerDocument,make=tag=>doc.createElement(tag)
  const canvases=[make('canvas'),make('canvas')]
  try{if(!valid()||!paintPair(canvases,q,options)||!valid())return null}catch{return null}
  const shell=make('div'),root=shell.attachShadow({mode:'open'})
  const sheet=make('style');sheet.textContent=styles
  const panel=make('section'),title=make('h3'),desc=make('p'),pair=make('div')
  const footer=make('footer'),status=make('small'),confirm=make('button')
  pair.className='pair'
  title.textContent='摘星时，想看'+q.before+'还是'+q.after+'？'
  desc.textContent=q.where
  status.setAttribute('aria-live','polite')
  confirm.type='button'
  const current=c.composition===q.key?q.key:null
  let pending=current,closed=false
  function destroy(){closed=true;shell.remove()}
  function alive(){
    if(closed)return false
    try{if(valid())return true}catch{}
    destroy()
    return false
  }
  const cards=canvases.map((image,i)=>{
    const button=make('button'),cap=make('span'),name=make('b'),mark=make('small')
    const value=i?q.key:null
    name.textContent=i?q.after:q.before
    button.type='button'
    button.onclick=()=>{if(alive()){pending=value;sync()}}
    image.setAttribute('aria-hidden','true')
    cap.className='cap';cap.append(name,mark);button.append(image,cap)
    pair.append(button)
    return {button,mark,value}
  })
  function sync(){
    for(const {button,mark,value} of cards){
      const active=value===pending
      button.setAttribute('aria-pressed',String(active))
      mark.textContent=value===current?'当前背景':active?'预览中':'点图预览'
    }
    status.textContent=current===pending?'同一开局，同一操作。':'只预览了背景，尚未应用。'
    confirm.textContent='确认用'+(pending?q.after:q.before)
  }
  confirm.onclick=()=>{
    if(!alive())return
    const result={composition:pending}
    destroy()
    onConfirm(result)
  }
  footer.append(status,confirm);panel.append(title,desc,pair,footer)
  root.append(sheet,panel);sync();host.append(shell)
  return {destroy,get pending(){return pending}}
}
