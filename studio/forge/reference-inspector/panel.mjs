import {inspectReferences,comparisons,measureInput} from './index.mjs'
import {guidedTouch} from './handling.mjs'

const owners=new WeakMap()
const style=`
:host{display:block;container-type:inline-size;color:var(--fg,#f2f5f8);font:14px/1.55 system-ui,"Microsoft YaHei UI",sans-serif;overflow-wrap:anywhere}
*{box-sizing:border-box}
section{background:var(--panel,#141d28);border:1px solid var(--line,#293644);border-radius:18px;padding:18px}
header,nav,footer,.options,.color,.info{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
header,footer{justify-content:space-between}
h2,h3,p,figure{margin:0}
h2{font-size:16px;letter-spacing:.04em}
h2:before{content:"";display:inline-block;width:4px;height:14px;background:var(--accent,#bef59d);box-shadow:6px 0 var(--accent,#bef59d),12px 0 var(--accent,#bef59d);margin-right:21px;transform:skew(-12deg)}
header span,small,figcaption,summary,.fine,.info{font-size:13px;color:var(--muted,#afbdcc)}
nav{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:14px 0 16px}
button,select{border:1px solid var(--line,#293644);border-radius:10px;padding:9px 13px;font:inherit;color:inherit;background:var(--field,#1c2836);cursor:pointer;max-width:100%;min-height:44px}
button:hover,select:hover{border-color:var(--muted,#afbdcc)}
button:focus-visible,summary:focus-visible,select:focus-visible{outline:3px solid #58b399;outline-offset:2px}
nav button{text-align:left;min-width:0;padding:10px 12px}
nav b{font-weight:650}
nav small{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;line-height:1.45;min-height:2.9em;margin-top:3px}
nav i{font:12px/1 ui-monospace,monospace;opacity:.75;margin-right:6px}
button[aria-pressed=true]{background:var(--soft,#22352f);color:var(--accent,#bef59d);border-color:currentColor}
button[aria-pressed=true] small{color:var(--fg,#f2f5f8)}
.info{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:baseline;gap:5px 10px}
.info strong{color:var(--accent,#bef59d);font-weight:600}
.info strong[data-kind=inspiration]{color:var(--warn,#f7c484)}
h3{font-size:clamp(17px,3.2cqw,22px);line-height:1.4;margin:6px 0 10px}
.line{display:grid;grid-template-columns:4.2em minmax(0,1fr);gap:10px;margin-top:7px}
.line span{color:var(--muted,#afbdcc)}
.line b{font-weight:500}
.fine,.delta{margin-top:7px}
.delta{color:var(--accent,#bef59d);font-size:13px}
.color{gap:5px;margin-top:10px}
.color span{display:block;width:32px;height:20px;border:1px solid #929ca280;border-radius:6px}
.color small{margin-left:4px}
.options{margin:14px 0 4px}
.options select{flex:1;min-width:95px}
.go{background:var(--accent,#bef59d);color:var(--accentink,#162d1f);font-weight:650;border:none}
footer{border-top:1px solid var(--line,#293644);padding-top:10px;margin-top:14px;align-items:flex-start}
details{flex:1;min-width:8em}
summary{cursor:pointer;min-height:40px;padding:10px 0}
details p{font-size:13px;margin-top:5px}
.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:12px}
canvas{width:100%;aspect-ratio:16/9;display:block;border-radius:9px}
figcaption{margin-top:4px;text-align:center}
.reading{padding:11px 13px;background:var(--field,#1c2836);border-radius:11px}
.reading small,.reading b{display:block}
.reading b{font-weight:600;font-variant-numeric:tabular-nums;margin-top:4px}
.reading b+small{margin-top:4px}
:is(button,select,summary){-webkit-tap-highlight-color:transparent}
.result{margin-top:10px}
@container(max-width:420px){
  section{padding:12px;border-radius:14px}
  header span{font-size:12px}
  nav{gap:5px;margin-top:11px}
  nav button{padding:9px 6px}
  nav small{font-size:12px}
  .pair.pictures{grid-template-columns:1fr}
  .line{grid-template-columns:3.2em minmax(0,1fr);gap:5px}
  .options button,.options select{padding:8px 10px}
  .color span{width:22px;height:18px}
  .reading{padding:9px}
}
`

// Compare the mean luma of two actual frames. Include the whole visible canvas.
// This is not a measurement of reference fidelity or a claim about legibility.
function renderPair(doc,create,c,b){
  const frames=[c,b].map(config=>{
    const canvas=doc.createElement('canvas')
    canvas.width=960;canvas.height=540
    const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
    const scene=create(structuredClone(config))
    scene.draw(ctx)
    return {canvas,ctx}
  })
  const [a,z]=frames.map(x=>x.ctx.getImageData(0,0,960,540).data)
  let any=false,shift=0
  for(let i=0;i<a.length;i+=4){
    const r=a[i]-z[i],g=a[i+1]-z[i+1],b=a[i+2]-z[i+2]
    any ||= !!(r||g||b)
    shift+=.2126*r+.7152*g+.0722*b
  }
  const delta=Math.round(shift/(960*540))
  const note=!any?'这两张开局画面逐像素相同。':Math.abs(delta)<3?'开局画面有变化，整张图的平均明暗接近。':
    '比较整张开局画面，本版平均偏'+(delta>0?'亮':'暗')+'。'
  return {frames:frames.map(x=>x.canvas),note}
}

// Passing a new plan replaces only the panel previously installed by this module.
// No player methods are invoked. A missing scene factory leaves a useful text card.
export function mountInspector(host,p,{create,player,previous,opening,acceptTouch}={}){
  if(!host?.ownerDocument)return null
  owners.get(host)?.destroy()
  if(!p?.config||p.status!=='ready')return null
  const doc=host.ownerDocument,c=structuredClone(p.config)
  if(!opening&&typeof create==='function'){
    try{opening=create(structuredClone(c)).snapshot()}catch{}
  }
  const slots=inspectReferences(p,{previous,opening})
  if(!slots)return null
  const make=(tag,text,cls)=>{
    const el=doc.createElement(tag)
    if(text)el.textContent=text
    if(cls)el.className=cls
    return el
  }
  const button=(text,cls)=>{
    const el=make('button',text,cls)
    el.type='button'
    return el
  }
  const shell=make('div'),root=shell.attachShadow({mode:'open'})
  const box=make('section'),header=make('header'),nav=make('nav'),body=make('article')
  header.append(make('h2','参考效果对照'),make('span','不改动当前作品'))
  nav.setAttribute('aria-label','查看三款参考的作用')
  const tabs=slots.map((s,i)=>{
    const tab=button()
    tab.append(make('i','0'+(i+1)),make('b',s.role),make('small',s.title))
    tab.title=s.title
    tab.dataset.slot=i
    tab.onclick=()=>show(i)
    nav.append(tab)
    return tab
  })
  box.append(header,nav,body)
  root.append(make('style',style),box)
  host.append(shell)
  function line(label,text){
    const row=make('p',null,'line')
    row.append(make('span',label),make('b',text))
    body.append(row)
  }
  const live=()=>owners.get(host)===api
  function trial(slot){
    if(typeof create!=='function')return
    const alternatives=comparisons(c,slot,previous)
    const suggested=slot===2&&guidedTouch(p,create)
    if(suggested){
      const note=make('p',suggested.info+'　'+suggested.why+(suggested.found?'':' 这局已经用了这个手感。'),'fine')
      note.dataset.trySource=suggested.rule
      if(suggested.source){
        const link=make('a',' 核对原作介绍')
        link.href=suggested.source;link.target='_blank';link.rel='noreferrer noopener'
        link.style.color='var(--accent,#bef59d)';note.append(link)
      }
      body.append(note)
      if(suggested.found){
        const same=alternatives.findIndex(a=>a.config.feel===suggested.config.feel&&(a.config.tempo||'steady')===(suggested.config.tempo||'steady'))
        if(same>=0)alternatives.splice(same,1)
        alternatives.unshift(suggested)
      }
    }
    if(!alternatives.length)return
    const actions=make('div',null,'options'),select=make('select'),result=make('div')
    select.setAttribute('aria-label','临时对照设置')
    result.setAttribute('role','status')
    alternatives.forEach((alt,i)=>{
      const option=make('option',alt.title)
      option.value=i
      select.append(option)
    })
    const run=button(slot===1?'看两张开局':'试同一段操作','go')
    run.dataset.try=slot
    actions.append(select,run)
    body.append(actions,result)
    select.onchange=()=>result.replaceChildren()
    run.onclick=()=>{
      if(!live()||!body.contains(run))return
      const alt=alternatives[select.selectedIndex]
      const titles=['本版',alt.title]
      const pair=make('div',null,slot===1?'pair pictures':'pair')
      result.replaceChildren()
      try{
        if(slot===1){
          const {frames,note}=renderPair(doc,create,c,alt.config)
          frames.forEach((canvas,i)=>{
            const fig=make('figure')
            canvas.setAttribute('aria-label',titles[i]+'开局')
            fig.append(canvas,make('figcaption',titles[i]))
            pair.append(fig)
          })
          result.append(pair,make('p',note,'fine'))
        }else{
          const reading=measureInput(create,c,alt.config)
          const values=reading.first?.metrics||reading.metrics
          values.forEach((value,i)=>{
            const item=make('div',null,'reading')
            const mark=reading.first?' · '+(reading.first.tick/60).toFixed(2)+' 秒':' · 结束'
            item.append(make('small',titles[i]+mark),make('b',value))
            if(reading.first)item.append(make('small','结束时 '+reading.metrics[i]))
            pair.append(item)
          })
          result.append(pair,make('p',reading.text,'result'))
          if(alt.localExperiment){
            const x=alt.localExperiment
            const report=x.outcomes.map((r,i)=>(i?'灵敏':'平顺')+'档提前 '+r.earlyBy+' 步按，'+(r.buffered?'连跳成功':'落地后停住')).join('。')
            result.append(make('p','另做一次原地连跳试验。第 '+x.tap+' 步按第二跳，每步 1/60 秒。'+report+'。','fine'))
          }
          if(alt===suggested&&acceptTouch&&reading.first){
            const take=button('用这项手感重新开局','go')
            take.dataset.applyTouch=alt.rule
            take.onclick=()=>{
              if(live()&&result.contains(take)&&body.contains(result)&&alternatives[select.selectedIndex]===alt)acceptTouch(alt.recipe)
            }
            result.append(take,make('p','会移除接力点，保留三款分工。记为你自选的手感，可撤销。','fine'))
          }
        }
      }catch{
        result.textContent='这次未能取得对照，原局保留。'
      }
    }
  }
  function show(i){
    if(!live()||![0,1,2].includes(i))return
    tabs.forEach((t,n)=>t.setAttribute('aria-pressed',n===i?'true':'false'))
    const s=slots[i],info=make('div',null,'info'),proof=make('strong',s.proof.tag)
    proof.dataset.kind=s.proof.kind
    info.append(proof,make('span',s.proof.cue))
    body.replaceChildren(info,make('h3',s.name))
    if(i===0){
      line('先试',s.question+' '+s.start)
      if(s.start!==s.controls)line('操作',s.controls)
      line('观察',s.observe)
      body.append(make('p',s.caution,'fine'))
    }else if(i===1){
      line('找一找',s.observe)
      line('画法',s.treatment)
      if(s.colors.length){
        const colors=make('div',null,'color')
        for(const value of s.colors){
          const paint=make('span')
          paint.style.backgroundColor=value
          paint.title=value
          paint.setAttribute('aria-label',value)
          colors.append(paint)
        }
        colors.append(make('small',s.count+' 张截图的参考色'))
        body.append(colors)
      }
      body.append(make('p',s.provenance,'fine'))
    }else{
      line('操控',s.response)
      line('节奏',s.clock)
      line('试一试',s.guide)
      body.append(make('p','同一段输入 · 约 '+s.seconds+' 秒','fine'))
    }
    if(s.delta)body.append(make('p',s.delta.text,'delta'))
    if(i)trial(i)
    const foot=make('footer'),details=make('details')
    details.append(make('summary',i===0?'看依据和取舍':'看依据和限制'))
    if(!i)details.append(make('b',s.choice),make('p',s.move+' '+s.cost),make('p','另一种走法 · '+s.alternative))
    if(i===2)details.append(make('p',s.limit))
    details.append(make('p',s.title+' · '+s.proof.clue))
    for(const text of s.proof.bounds)details.append(make('p',text))
    foot.append(details)
    if(!i&&player?.scrollIntoView){
      const play=button('去试玩区','go')
      play.onclick=()=>{
        if(!live()||!body.contains(play)||!player.isConnected)return
        player.scrollIntoView({block:'nearest'})
        player.querySelector('[data-start]:not([disabled])')?.focus({preventScroll:true})
      }
      foot.append(play)
    }
    body.append(foot)
  }
  const api={show,destroy(){
    if(!live())return
    owners.delete(host)
    shell.remove()
  }}
  owners.set(host,api)
  show(0)
  return api
}
