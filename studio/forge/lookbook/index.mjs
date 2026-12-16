// A read-only proof of origin and an independent observation of the pixels.
// Inputs are a real workbench plan or {config,selection,title,id}. Text is
// always assigned via textContent. No catalogue, DOM or storage at import.
const width=960,height=540
const worlds={ink:'水墨江山',neon:'夜色都市',alpine:'雪岭',dusk:'暖色沙海'}
const looks={spectrum:'截图光色',pixel:'街机像素',paper:'印刷纸本',manga:'漫画网点',anime:'风中花瓣',
  candy:'糖霜色',duskfilm:'旧片暖光',gallery:'天然光影',deep:'幽夜薄雾',aurora:'极光雪原',ocean:'潮汐水光',
  field:'林荫',mystic:'流萤幻境',cosmos:'深空星轨',tech:'冷光电子',ember:'余烬沙尘',mono:'黑白剪影',
  clean:'几何平涂',pastel:'暖阳斑影',vintage:'铜色旧梦',noir:'夜雨灯影',violet:'梦境色散'}
const has=(obj,key)=>Object.hasOwn(obj,key)
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const text=v=>typeof v==='string'?v.trim().slice(0,110):''
function checkGrade(v){
  return Array.isArray(v)&&v.length===7&&Array.from(v).every((x,i)=>i<3?
    typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x):Number.isInteger(x)&&x>=(i===6?-100:0)&&x<=100)
}
function normalized(v){return checkGrade(v)?v.map((x,i)=>i<3?x.toLowerCase():x):null}
function validSource(m){
  return m&&Number.isSafeInteger(m.count)&&m.count>0&&/^[a-f0-9]{64}$/i.test(m.digest)&&
    /^https:\/\/store\.steampowered\.com\/app\/\d+\/$/.test(m.source)
}
function parts(plan){
  const v=plan?.selections?.[1]??plan?.selection,r=plan?.rows?.[1]
  return {config:plan?.config,selection:v,title:text(r?.title??plan?.title),id:r?.id??plan?.id}
}
export function describeArt(plan,resolve){
  const {config:c,selection:v,title,id}=parts(plan)
  if(!c||!has(worlds,c.world)||c.look&&!has(looks,c.look))throw Error('画面还没有配好。')
  const grade=normalized(c.grade),look=c.look||null
  if((c.grade!=null&&!grade)||(look==='spectrum'&&!grade)||(!look&&grade))
    throw Error('光色参数不完整，暂时不能对照。')
  const effect=worlds[c.world]+(look?' · '+looks[look]:' · 基础画面')
  const common={effect,grade,look,world:c.world,verified:false,title:'',count:0,digest:'',source:''}
  if(!v||v.world!==c.world||(v.look||null)!==look||!same(normalized(v.grade),grade)||
     (v.grade!=null&&!checkGrade(v.grade)))
    return {...common,kind:'unknown',badge:'来源待核',note:'画面槽与实际配置缺失或不一致，仅查看实际画面。'}
  if(v.mode==='custom'||v.confidence==='manual'||v.rule?.startsWith?.('author-'))
    return {...common,kind:'custom',badge:'作者自选',note:'这项由作者指定，不归因给参考作品。'}
  if(grade){
    const m=v.measurement
    if(!validSource(m)||v.source&&v.source!==m.source)
      return {...common,kind:'unknown',badge:'参数色',note:'有光色参数，但缺少相符的截图记录。'}
    let verified=false
    if(typeof resolve==='function'){
      let ref
      try{ref=resolve(id)}catch{}
      const f=ref?.measurement
      verified=Boolean(id&&validSource(f)&&m.digest===f.digest&&m.count===f.count&&m.source===f.source&&same(normalized(ref.grade),grade))
      if(!verified)return {...common,kind:'unknown',badge:'来源待核',note:'本地记录与画面槽未能互相核对，仅列出实际使用的参数色。'}
    }
    const pure=look==='spectrum'
    const note=(verified?'已核对本地记录，来自 ': '画面槽标注 ')+m.count+' 张商店截图的取色'+(pure?'，用于环境光。':'，叠加「'+looks[look]+'」。')+
      (v.scenery?'地形另据文字线索。':'')+(verified?'':'未独立核对。')
    return {...common,title,kind:pure?'spectrum':'mixed',verified,source:m.source,count:m.count,digest:m.digest,note,
      badge:pure?'截图取色':'取色＋画法'}
  }
  const dossier=v.mode==='dossier',cue=text(v.cues?.[0])
  const weak=v.proof?.decision==='confirm'||v.field==='题材'
  const reason=dossier?'编辑档案指定场景。':cue?'由「'+cue+'」'+(weak?'联想。':'映射。'):'只有场景或画法设置。'
  return {...common,title,kind:dossier?'dossier':look?'style':'world',badge:dossier?'编辑档案':weak?'画面联想':look?'画法线索':'场景线索',
    note:reason+'没有使用截图色样。'}
}
function game(c){
  const {look,grade,world,...rest}=c
  return rest
}
function transfer(c,a){
  const result={...game(c),world:a.world}
  if(a.look)result.look=a.look
  if(a.grade)result.grade=a.grade.slice()
  return result
}
const visual=c=>[c.world,c.look||null,normalized(c.grade)]
// The non-art fields always come from the current plan, even if the other
// reference was used in a different game. There is no "neutral" default world.
export function planPair(current,{other=null,mode='auto',resolve}={}){
  const source=describeArt(current,resolve),c=parts(current).config
  const after=transfer(c,source),choices=[]
  let reference=null
  if(other){
    reference=describeArt(other,resolve)
    choices.push({key:'other',title:'另一份画面',caption:reference.title||reference.badge,config:transfer(c,reference)})
  }
  if(source.grade){
    const b={...after}
    delete b.grade
    if(b.look==='spectrum')delete b.look
    choices.push({key:'light',title:'关闭取色',caption:b.look?'保留'+looks[b.look]:'未取色',config:b})
  }
  if(source.look&&source.look!=='spectrum')
    choices.push({key:'base',title:'关闭全部画法',caption:'同世界原画',config:{...game(c),world:c.world}})
  for(const w of Object.keys(worlds))if(w!==c.world)
    choices.push({key:'world-'+w,title:'换成'+worlds[w],caption:worlds[w],config:{...after,world:w}})
  const active=mode==='auto'?choices[0]:choices.find(q=>q.key===mode)
  if(!active)throw Error('本次对照不可用。')
  const before=active.config,compare=active.key==='other'
  const sameArt=same(visual(before),visual(after)),worldShift=before.world!==after.world
  const sameSwatches=!!(before.grade&&after.grade&&same(before.grade.slice(0,3),after.grade.slice(0,3)))
  const otherGrade=compare?reference.grade:null
  const note=sameArt?'两份画面的世界、画法和光色配置相同。':
    worldShift?'世界改变了。同一坐标可能对应不同物体。':
    active.key==='light'?'只关闭取色，保留其他画面设置。':
    active.key==='base'?'同一个世界，对照基础画面与最终画面。':
    sameSwatches?'三枚色样相同，其他画面参数有差别。':'只换画面槽，沿用本局玩法与种子。'
  return {source,reference:compare?reference:null,after,before,mode:active.key,choices:choices.map(({key,title})=>({key,title})),
    caption:active.caption,sameArt,worldShift,sameSwatches,otherGrade,note}
}
// Fixed 13×13 neighbourhood. The average colour can stay constant even
// when its pixels differ, so change is calculated before averaging.
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
function hex(rgb){return '#'+rgb.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('').toUpperCase()}
export function observe(a,b){
  if(!a||!b||![a,b].every(q=>q.width===width&&q.height===height&&q.data?.length===width*height*4))throw Error('需要两张 960 × 540 画面。')
  const A=a.data,B=b.data
  let sum=0,different=0,maxChannel=0
  const grid=new Uint32Array(74*42)
  for(let i=0,j=0;i<A.length;i+=4,j++){
    if(A[i+3]!==255||B[i+3]!==255)throw Error('画面含透明或空白区域，无法可靠对照。')
    const r=Math.abs(A[i]-B[i]),g=Math.abs(A[i+1]-B[i+1]),b=Math.abs(A[i+2]-B[i+2])
    const d=r+g+b
    maxChannel=Math.max(maxChannel,r,g,b)
    sum+=d
    if(d){different++;grid[Math.floor(j%width/13)+Math.floor(j/(width*13))*74]+=d}
  }
  let high=-1,low=Infinity,peak,quiet
  for(let y=0;y<41;y++)for(let x=0;x<73;x++){
    const n=grid[y*74+x]
    if(n>high){high=n;peak=[x*13+6,y*13+6]}
    if(n<low){low=n;quiet=[x*13+6,y*13+6]}
  }
  function point(x,y){
    if(!Number.isFinite(x)||!Number.isFinite(y))return null
    x=clamp(Math.round(x),6,width-7);y=clamp(Math.round(y),6,height-7)
    const start=[0,0,0],end=[0,0,0]
    let d=0,n=0
    for(let j=y-6;j<=y+6;j++)for(let k=x-6;k<=x+6;k++){
      const i=4*(j*width+k)
      let t=0
      for(let z=0;z<3;z++){
        start[z]+=A[i+z];end[z]+=B[i+z];t+=Math.abs(A[i+z]-B[i+z])
      }
      d+=t;if(t)n++
    }
    return {x,y,before:hex(start.map(v=>v/169)),after:hex(end.map(v=>v/169)),mean:d/(169*3),different:n}
  }
  function heat(out){
    if(out?.length!==A.length)throw Error('差值图尺寸不符。')
    for(let i=0;i<A.length;i+=4){
      const d=(Math.abs(A[i]-B[i])+Math.abs(A[i+1]-B[i+1])+Math.abs(A[i+2]-B[i+2]))/3
      out[i]=out[i+1]=out[i+2]=Math.min(255,Math.round(4*d));out[i+3]=255
    }
  }
  return {different,maxChannel,total:width*height,mean:sum/(3*width*height),point,peak:point(...peak),quiet:point(...quiet),heat}
}
// Sample NEAR stops of the renderer's diagonal gradient. This does not
// attribute a rendered pixel to a single source colour.
export function probes(pair,frame){
  const grade=pair.source.grade
  if(!grade)return [[.21,.2],[.5,.5],[.79,.8]].map(([x,y],i)=>({...frame.point(x*width,y*height),name:['左上','中央','右下'][i]}))
  const key=grade[6]<0?.73:.31
  return [.89,.44,.11].map((t,i)=>({
    ...frame.point(width*(key+(1-2*key)*t),height*t),name:['暗部','中间调','亮部'][i],color:grade[i],other:pair.otherGrade?.[i]
  }))
}

const template=`
<style>
:host{display:block;container-type:inline-size;--ink:#f0f4fa;--dim:#b6c3d2;--slab:#1d2937;--edge:#344353;--mint:#bef59d;color-scheme:dark;color:var(--ink);font:14px/1.55 system-ui,"Microsoft YaHei",sans-serif;letter-spacing:normal}
*{box-sizing:border-box} [hidden]{display:none!important}
article{background:#131c26;border:1px solid #293644;border-radius:20px;padding:20px;overflow-wrap:anywhere}
.flex{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.spread{justify-content:space-between}
h2,h3,p,figure{margin:0} h2{font-size:20px;line-height:1.3} h3{font-size:15px}
p,small,summary{color:var(--dim);font-size:13px}b{font-weight:630}
button,select{font:inherit;background:var(--slab);color:inherit;border:1px solid var(--edge);border-radius:10px;padding:6px 12px;min-height:38px;cursor:pointer}
button:hover,select:hover,summary:hover{color:white;background:#293849}
button:focus-visible,select:focus-visible,summary:focus-visible,canvas:focus-visible{outline:3px solid #a6dcff;outline-offset:2px}
button[aria-pressed=true],.tag{color:var(--mint);background:#24372f;border-color:#75a475}
.tag{font-weight:650;font-size:13px;padding:4px 9px;border-radius:6px}
#effect{font-size:14px;color:#c5d6e6}#about{margin-top:5px}
.actions{margin-top:14px;border-top:1px solid #27394b;padding-top:13px}
#note{margin:7px 0 3px}
.views,.lower{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.views{margin:5px 0 12px}
figure,section{min-width:0}
figcaption{margin:6px 0 7px;display:flex;gap:8px;align-items:baseline}
figcaption b{color:var(--mint);flex-shrink:0}
.zone{position:relative}
canvas{width:100%;height:auto;aspect-ratio:16/9;display:block;border-radius:11px;cursor:crosshair;touch-action:manipulation}
i{position:absolute;pointer-events:none;transform:translate(-50%,-50%);width:17px;height:17px;border:2px solid white;box-shadow:0 0 0 1.5px #09131f,inset 0 0 0 1px #09131f;border-radius:100%}
i::after{content:attr(data-pin);font:700 11px/18px system-ui;text-align:center;position:absolute;width:18px;height:18px;background:#101922;color:white;border-radius:50%;top:3px;left:18px}
i.rev::after{left:-23px}i.low::after{top:-11px}
#phone{display:none}
#signal{color:var(--mint);font-size:14px}
#legend{color:#f3d398;margin:4px 0 10px}
.lower{margin:14px 0 9px;gap:24px;grid-template-columns:1.2fr 1fr}
.swatches{display:grid;grid-template-columns:.8fr 1.2fr 1.2fr 1.2fr;align-items:center;gap:5px;width:100%;text-align:left}
.noGrade .swatches{grid-template-columns:1fr 1.4fr 1.4fr}
.both .swatches{grid-template-columns:1fr 1.28fr 1.28fr 1.28fr 1.28fr}
.both .chip{font-size:12px;gap:3px}
.both .chip em{width:20px}
@container (min-width:706px) and (max-width:935px) {
  .both .chip{flex-direction:column}.both .chip em{width:100%;height:17px}.both .swatches{text-align:center}
}
#columns{padding:4px 9px;color:var(--dim);font-size:12px}
#tracks button{padding:6px 8px;min-height:42px;margin-bottom:5px;font-size:13px}
.chip{display:inline-flex;align-items:center;gap:5px;color:var(--ink);font:13px/1.25 ui-monospace,Consolas,monospace;white-space:nowrap}
.chip em{flex-shrink:0;width:23px;height:23px;border-radius:6px;box-shadow:inset 0 0 0 1px #ffffff47}
.read{background:#0e161f;padding:14px;border:1px solid #2c3947;border-radius:14px}
#tones{margin:11px 0 9px}#tones .chip{font-size:15px}#tones em{width:32px;height:32px;border-radius:8px}
#local{font-variant-numeric:tabular-nums}#hint{margin-top:4px}
#hot,#cold,#pin{padding:5px 9px;font-size:13px}
.read .flex:last-child{margin-top:12px;gap:6px}
details{margin-top:14px;padding-top:10px;border-top:1px solid #2c3947}
summary{cursor:pointer;display:list-item;width:fit-content;padding:4px 0}
details p{margin:7px 1px 0}
#err{color:#ffdfaa}
@container(max-width:842px){
  article{padding:14px}.lower{gap:12px;grid-template-columns:1.22fr 1fr}
  .chip{font-size:12px;gap:4px}.chip em{width:17px;height:20px}
  #tones .chip{font-size:13px}#tones em{width:24px;height:24px}
  #tracks button{padding:6px 5px}.swatches{gap:2px}.read{padding:11px}
}
@container(max-width:705px){
  .lower{grid-template-columns:1fr}.read{grid-row:1}.chip{font-size:14px}.chip em{width:26px;height:26px}
}
@container(max-width:600px){
  .views{grid-template-columns:1fr}.views[data-side=b] #a,.views[data-side=a] #b{display:none}
  #phone{display:flex;gap:4px}#phone button{flex:1;padding:4px 6px;min-height:38px}
  article{padding:11px;border-radius:15px}.actions{margin-top:10px;padding-top:8px}
  .flex{gap:6px}button,select{padding:6px 9px;font-size:13px;min-height:40px}
  h2{font-size:17px}#effect{font-size:13px}
  .views{margin-bottom:8px}.lower{margin-top:10px}#note{margin:6px 0 8px}
  .chip{font-size:12px}.chip em{width:21px;height:22px}
  #tracks button{min-height:45px}figcaption{font-size:13px;margin:4px 0}
  p,small,#signal{font-size:13px}#tones{margin:7px 0}#hint{margin-top:3px}
}
@container(max-width:510px){
  .both .chip{flex-direction:column;gap:3px;font-size:11px}.both .chip em{width:100%;height:18px;border-radius:4px}
  .both .swatches{grid-template-columns:1fr 1.18fr 1.18fr 1.18fr 1.18fr;text-align:center}
  .both #columns{font-size:11px}
}
@container(max-width:350px){
  .both .swatches{grid-template-columns:1fr 1fr 1fr 1fr}
  .both .swatches>span:first-child{grid-column:1/-1;text-align:left}
  .both #columns>span:first-child{display:none}
}
@container(max-width:395px){
  .chip{font-size:11px;flex-direction:column;gap:3px}.chip em{width:100%;height:18px;border-radius:4px}
  #tracks button{padding:6px;font-size:12px}#columns{text-align:center}#columns span:first-child{text-align:left}
  #tones .chip{flex-direction:row;font-size:13px;gap:4px}#tones em{width:20px;height:22px}
  .read .flex:last-child{gap:4px}#hot,#cold,#pin{font-size:12px;padding:5px 7px}
  .swatches{grid-template-columns:.88fr 1fr 1fr 1fr}#columns{padding:3px 4px}
  .read{padding:10px 8px}
}
</style>
<article lang="zh-CN" aria-label="画面来源与颜色对照">
<p id="err" role="status"></p>
<div id="body" hidden>
  <header>
    <div class="flex"><span class="tag" id="badge"></span><h2 id="title"></h2><span id="effect"></span></div>
    <p id="about"></p>
  </header>
  <div class="flex spread actions">
    <label class="flex">对照项<select id="mode"></select></label>
    <button id="heat" aria-pressed="false">看变化分布</button>
  </div>
  <p id="note"></p>
  <div id="phone" role="group" aria-label="切换同一帧"><button id="showA">对照</button><button id="showB">当前</button></div>
  <div class="views" data-side="b">
    <figure id="a"><figcaption><b>对照</b><span></span></figcaption><div class="zone"><canvas width="960" height="540" tabindex="0" aria-label="对照画面，点按或用方向键取样"></canvas><i></i></div></figure>
    <figure id="b"><figcaption><b>当前</b><span></span></figcaption><div class="zone"><canvas width="960" height="540" tabindex="0" aria-label="当前画面，点按或用方向键取样"></canvas><i></i></div></figure>
  </div>
  <p id="legend" hidden>黑处未变，越亮变化越大。差值放大 4 倍，亮部会饱和。取样仍读原画。</p>
  <div class="flex spread"><b id="signal"></b><small id="global"></small></div>
  <div class="lower">
    <section id="palette">
      <h3 id="trackTitle"></h3>
      <div id="columns" class="swatches"></div><div id="tracks"></div>
      <p id="mix"></p>
    </section>
    <section class="read" aria-label="局部取色">
      <div class="flex spread"><h3 id="pos"></h3><small id="coords"></small></div>
      <div id="tones" class="flex"></div><div id="local" aria-live="polite"></div>
      <p id="hint">点画面或用方向键移动取样圈。</p>
      <div class="flex"><button id="hot">变化大处</button><button id="cold">变化小处</button><button id="pin">隐藏圈</button></div>
    </section>
  </div>
  <details><summary>核对来源与读数方法</summary><div id="facts"></div>
    <p id="counts"></p><p>只比较同一种子、同一开场帧。色值是取样圈中心 13 × 13 像素的 RGB 均值。差值先逐像素求各通道绝对差，再取平均，范围 0 至 255。灰度图由差值生成。大处和小处从完整的 13 × 13 网格中选取。</p>
    <p>读数来自造场的最终渲染，含可读性保护。位置相同不保证物体相同。差值不能衡量好坏、玩家感知或对原作的还原度。</p>
  </details>
</div>
</article>`

const value=n=>n>0&&n<.005?'<0.005':n.toFixed(2)
function details(a){
  const g=a.grade
  return [a.title,a.badge,a.effect,a.note,g&&g.slice(0,3).join(' / '),
    g&&'明度 '+g[3]+' · 彩度 '+g[4]+' · 对比 '+g[5]+' · 冷暖 '+g[6],
    a.source&&'商店页 '+a.source,a.digest&&'记录摘要 '+a.digest].filter(Boolean).join('  ')
}
// paint(canvas, config, valid) must independently draw the real opening frame.
// The component never reads, advances or replaces a running game instance.
export function mountLookbook(host,initial){
  const doc=host.ownerDocument
  function node(tag,txt,cls){
    const element=doc.createElement(tag)
    if(txt!=null)element.textContent=txt
    if(cls)element.className=cls
    return element
  }
  const wrap=node('div'),root=wrap.attachShadow({mode:'open'})
  root.innerHTML=template
  host.append(wrap)
  const $=selector=>root.querySelector(selector)
  const set=(id,s)=>$('#'+id).textContent=s
  const press=(b,pressed)=>b.setAttribute('aria-pressed',String(pressed))
  for(const button of root.querySelectorAll('button'))button.type='button'
  let opt,epoch=0,disposed=false,ready,result,local,showPin=true,displayHeat=false
  const areas=['#a','#b'].map(id=>$(id+' canvas'))
  function swatch(color){
    const chip=node('span',color.toUpperCase(),'chip'),e=node('em')
    e.style.backgroundColor=color
    chip.prepend(e)
    return chip
  }
  function chooseSide(b){
    $('.views').dataset.side=b?'b':'a'
    press($('#showA'),!b);press($('#showB'),b)
  }
  $('#showA').onclick=()=>chooseSide(false)
  $('#showB').onclick=()=>chooseSide(true)
  function sample(x,y,which='',idx=-1){
    if(!result)return null
    const f=result.frame.point(x,y)
    if(!f)return null
    showPin=true
    local=f
    const num=idx>=0?String(idx+1):''
    set('pin','隐藏圈')
    set('pos',num?num+' · '+which+'附近':which||'自选位置')
    set('coords','('+f.x+', '+f.y+')')
    $('#tones').replaceChildren(swatch(f.before),' → ',swatch(f.after))
    set('local',f.different?'局部差值 '+value(f.mean)+' · '+f.different+' / 169 像素变化':'这 169 个像素完全相同')
    for(const el of root.querySelectorAll('i')){
      el.hidden=false;el.dataset.pin=num||'＋'
      el.style.left=f.x/width*100+'%';el.style.top=f.y/height*100+'%'
      el.classList.toggle('rev',f.x>width*.84);el.classList.toggle('low',f.y>height*.82)
    }
    Array.from($('#tracks').children).forEach((el,j)=>press(el,j===idx))
    return f
  }
  for(const c of areas){
    c.onclick=e=>{
      const r=c.getBoundingClientRect()
      if(r.width&&r.height)sample((e.clientX-r.left)*width/r.width,(e.clientY-r.top)*height/r.height)
    }
    c.onkeydown=e=>{
      const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
      if(!result||!dir||e.altKey||e.metaKey||e.ctrlKey)return
      e.preventDefault();const d=e.shiftKey?1:13
      sample(local.x+d*dir[0],local.y+d*dir[1])
    }
  }
  $('#pin').onclick=()=>{
    showPin=!showPin
    for(const el of root.querySelectorAll('i'))el.hidden=!showPin
    set('pin',showPin?'隐藏圈':'显示圈')
  }
  $('#hot').onclick=()=>result&&sample(result.frame.peak.x,result.frame.peak.y,'变化大处')
  $('#cold').onclick=()=>result&&sample(result.frame.quiet.x,result.frame.quiet.y,'变化小处')
  function heat(on){
    if(!result)return
    const ctx=areas[1].getContext('2d')
    if(on){
      const im=ctx.createImageData(width,height)
      result.frame.heat(im.data);ctx.putImageData(im,0,0)
    }else ctx.putImageData(result.currentFrame,0,0)
    displayHeat=on
    set('heat',on?'返回当前画面':'看变化分布')
    $('#b b').textContent=on?'差值图':'当前'
    $('#b span').textContent=on?'原画差值 × 4':result.pair.source.effect
    set('showB',on?'差值图':'当前')
    $('#legend').hidden=!on
    press($('#heat'),on);chooseSide(true)
  }
  $('#heat').onclick=()=>heat(!displayHeat)
  $('#mode').onchange=()=>update({...opt,mode:$('#mode').value})
  function present(pair,frame,images,startAt){
    const a=pair.source,points=probes(pair,frame)
    result={pair,frame,currentFrame:images[1]}
    set('badge',a.badge);set('title',a.title||a.effect)
    set('effect',a.title?a.effect:'');set('about',a.note)
    const d=pair.otherGrade&&a.grade?['明度','彩度','对比','冷暖'].flatMap((k,i)=>
      pair.otherGrade[i+3]===a.grade[i+3]?[]:[k+' '+pair.otherGrade[i+3]+' → '+a.grade[i+3]]):[]
    const intro=pair.reference?'对照「'+pair.caption+'」 · '+pair.reference.badge+'。':''
    set('note',intro+pair.note+(d.length?' '+d.join('，'):''))
    $('#note').style.color=pair.sameArt?'#f3d398':''
    $('#mode').replaceChildren(...pair.choices.map(q=>{
      const item=node('option',q.title);item.value=q.key;return item
    }))
    $('#mode').value=pair.mode
    $('#a span').textContent=pair.caption
    $('#facts').replaceChildren(node('p','当前 · '+details(a)),node('p','对照 · '+(pair.reference?details(pair.reference):pair.caption)))
    areas[0].getContext('2d').putImageData(images[0],0,0)
    heat(false)
    set('signal',!frame.different?(pair.sameArt?'同配置，首帧完全相同':'参数有别，首帧完全相同'):
      pair.sameArt?'同配置复绘有波动，不能归因给作品':
      frame.mean<1?'平均不足 1 个色阶，未必能看出来':'同一开场帧 · 点画面看局部')
    set('counts',frame.different.toLocaleString('zh-CN')+' / 518,400 像素有变化，单通道最大差 '+frame.maxChannel+'。任一通道相差 1 也会计入。')
    $('#signal').style.color=pair.sameArt||frame.mean<1?'#f3d398':'';
    set('global','全图平均差值 '+value(frame.mean)+' / 255')
    $('#palette').classList.toggle('noGrade',!a.grade)
    const two=!!(a.grade&&pair.otherGrade)
    set('trackTitle',a.grade?'从参数色到实景':'实景取样')
    $('#palette').classList.toggle('both',two)
    const cols=['位置',...two?['对照色','当前色']:a.grade?['参数色']:[],'对照实测','当前实测']
    $('#columns').replaceChildren(...cols.map(t=>node('span',t)))
    $('#tracks').replaceChildren(...points.map((p,j)=>{
      const b=node('button',null,'swatches')
      b.type='button'
      b.append(node('span',(j+1)+' '+p.name),...two?[swatch(p.other),swatch(p.color)]:p.color?[swatch(p.color)]:[],swatch(p.before),swatch(p.after))
      b.onclick=()=>sample(p.x,p.y,p.name,j)
      return b
    }))
    set('mix',a.grade?'点色条定位当前渐变附近。三色混合打光，不会逐点替换。'+(two&&Math.sign(a.grade[6])!==Math.sign(pair.otherGrade[6])?'两边渐变方向可能不同。':''):'点色条定位同一坐标。这里只显示画面实测色。')
    const p=points[1]
    if(startAt==='quiet'&&frame.different&&pair.mode!=='other')sample(frame.quiet.x,frame.quiet.y,'变化小处')
    else sample(p.x,p.y,p.name,1)
    $('#cold').hidden=$('#hot').hidden=!frame.different
    $('#err').hidden=true;$('#body').hidden=false
  }
  async function render(options,ticket){
    const ours=()=>!disposed&&epoch===ticket
    const valid=()=>ours()&&(!options.valid||options.valid())
    function fail(msg){
      if(ours()){
        result=local=null
        set('err',msg);$('#body').hidden=true;$('#err').hidden=false
      }
      return false
    }
    const expired=()=>fail('画面已更新，请重新打开对照。')
    let pair
    try{pair=planPair(options.current,options)}
    catch(e){return fail(e.message||'不能核对画面配置。')}
    try{
      const images=[]
      for(const c of [pair.before,pair.after]){
        if(!valid())return expired()
        const canvas=node('canvas');canvas.width=width;canvas.height=height
        await options.paint(canvas,c,valid)
        if(!valid())return expired()
        if(canvas.width!==width||canvas.height!==height)return fail('画面尺寸改变，无法对照。')
        images.push(canvas.getContext('2d').getImageData(0,0,width,height))
      }
      const frame=observe(...images)
      present(pair,frame,images,options.startAt)
      return true
    }catch{return fail('未能读取两张完整画面，暂不提供色值。')}
  }
  function update(options){
    if(disposed)return Promise.resolve(false)
    opt=options;result=local=null
    $('#body').hidden=true;$('#err').hidden=false;set('err','正在绘制同一开场帧…')
    return ready=render(options,++epoch)
  }
  function destroy(){disposed=true;++epoch;opt=result=local=null;wrap.remove()}
  update(initial)
  return {update,destroy,sample,get ready(){return ready},get reading(){return local&&{...local}},
    get result(){if(!result)return null;const {pair,frame}=result;return {pair,frame}}}
}
