// 将公共外壳和本组件装入临时离线文档，只在内存里给外壳选择本组件的控制说明。
import {readFile,writeFile} from 'node:fs/promises'
import {inflateSync} from 'node:zlib'
import {strict as assert} from 'node:assert'
import {headless} from './edge.mjs'
const src=async p=>readFile(new URL(p,import.meta.url),'utf8')
const css=await src('../../../../studio/forge/player.css')
const api=(await src('../../../../studio/forge/runtime.mjs')).replace('function controlScheme(','function otherScheme(')
const program=[api,await src('../index.mjs'),await src('../adapter.mjs')].join('\n').replace(/^export /gm,'')
const cases=[['ink','sweep','flow'],['alpine','switch','weight'],['dusk','pulse','snap'],['neon','switch','flow']]
function check(samples,narrow){
  const status=document.getElementById('status')
  const test=(v,m)=>{if(!v)throw Error(m)}
  const events=[]
  window.addEventListener('error',e=>events.push(e.message))
  const dt=1/60
  let clock=500,callback=0,count=0
  const frames=new Map()
  window.requestAnimationFrame=fn=>{frames.set(++callback,fn);return callback}
  window.cancelAnimationFrame=id=>frames.delete(id)
  Object.defineProperty(performance,'now',{value:()=>clock})
  function advance(){
    clock+=1000*dt
    const current=[...frames.values()];frames.clear()
    for(const tick of current)tick(clock)
  }
  const keyed={left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown',action:'Space'}
  const key=(name,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:keyed[name],cancelable:true}))
  function play(c){
    const holder=document.createElement('div')
    document.getElementById('grid').appendChild(holder)
    let nav,at,taps=0
    const capture=config=>{
      const g=createGestures(config)
      nav=g
      return g
    }
    const factory=config=>{
      at=createScene(config)
      return at
    }
    const player=mountPlayer(holder,factory,c,capture)
    const el=q=>holder.querySelector(q)
    const canvas=el('canvas')
    test(el('[data-key=action]').textContent==='采集','采集键')
    test(canvas.getBoundingClientRect().width===(narrow?352:960),'画布尺寸')
    // 合成的 PointerEvent 没有系统级活动触点，仅跳过浏览器的指针捕获。
    for(const b of holder.querySelectorAll('canvas,[data-key]'))b.setPointerCapture=()=>{}
    function pointer(el,down,x=0,y=0){
      el.dispatchEvent(new PointerEvent(down?'pointerdown':'pointerup',{pointerId:5,pointerType:'touch',isPrimary:true,
        clientX:x,clientY:y,bubbles:true,button:0,cancelable:true}))
    }
    function tap(p){
      const r=canvas.getBoundingClientRect()
      const x=r.left+r.width*p.x/960,y=r.top+r.height*p.y/540
      pointer(canvas,true,x,y);pointer(canvas,false,x,y)
      test(nav.pending(),'点按未排队 '+JSON.stringify(p))
      taps++
    }
    el('[data-start]').click()
    test(player.snapshot().mode==='playing','启动')
    tap(player.snapshot().sites[0]);advance()
    const b=el('[data-key=right]')
    pointer(b,true);advance()
    test(!nav.pending()&&player.snapshot().held===2,'屏幕按钮抢占')
    pointer(b,false);advance()
    tap(player.snapshot().sites[0]);el('[data-pause]').click()
    test(!nav.pending()&&player.snapshot().mode==='paused','暂停清除')
    el('[data-reset]').click()
    test(player.snapshot().tick===0,'重开')
    if(narrow){
      // 用户逐点指定贝和灯船。直接对画布发坐标，决策不依赖测试驱动器。
      const click=p=>{
        tap(p)
        for(let i=0;i<550&&nav.pending();i++)advance()
        test(!nav.pending(),'移动未结束')
        for(let i=0;i<5;i++)advance()
      }
      for(let n=0;n<9&&player.snapshot().mode==='playing';n++){
        const s=player.snapshot()
        const all=s.sites.filter(p=>p.state==='ready')
        const closest=list=>list.sort((a,b)=>Math.hypot(a.x-s.x,a.y-s.y)-Math.hypot(b.x-s.x,b.y-s.y))[0]
        const p=closest(all.filter(p=>!p.shut))||closest(all)
        click(p)
        if(c.pattern==='switch'){
          const q=all.find(a=>a.side===p.side&&a.kind!==p.kind&&Math.abs(a.x-p.x)<165)
          if(q)click(q)
        }
        click(s.home)
        for(let i=0;i<55;i++)advance()
      }
    }else{
      // 由公开走法产生按键，逐个从真实外壳的 keyboard 监听器进入。
      let s=player.snapshot(),last={}
      const drive=makeDriver(c)
      while(s.status==='playing'&&s.tick<5200){
        const k=drive(s,s.tick)
        for(const name of Object.keys(keyed))if(!!k[name]!==!!last[name])key(name,!!k[name])
        advance()
        const after=player.snapshot()
        test(after.tick===s.tick+1,'逻辑帧不同步')
        last=k;s=after
      }
    }
    const end=player.snapshot()
    test(end.status==='won'&&end.mode==='won'&&end.score===c.target,c.pattern+' 未通关 '+end.score+' '+end.mode)
    test(!events.length,events.join(','))
    const note=c.world+' '+c.pattern+'  '+end.score+'/'+end.target+' · '+end.tick+' 帧'
    count++
    // 将结算后重开的同一场景停在采集和运货过程，便于复核原始像素与提示。
    el('[data-reset]').click()
    const pick=player.snapshot().sites.find(v=>v.id===(c.world==='neon'?6:c.world==='alpine'?4:3))
    if(c.world!=='ink'){
      tap(pick)
      for(let i=0;i<290&&nav.pending();i++)advance()
      for(let i=0;i<15;i++)advance()
      test(player.snapshot().cargo.length===1,'重开后采集')
    }else advance()
    const old=holder.cloneNode(true)
    old.querySelector('canvas').getContext('2d').drawImage(canvas,0,0)
    old.querySelector('.zcline').textContent=note
    player.destroy()
    holder.replaceWith(old)
    return note
  }
  try{
    for(const [world,pattern,feel] of samples)play({engine:'expedition',pattern,world,feel,seed:42,target:3,difficulty:'normal'})
    test(count===4&&events.length===0,'组数或异常')
    status.style.background='#19ce72';status.textContent=(narrow?'352 像素 · 画布触点':'960 像素 · 键盘')+'  4 / 4 通关 · 重开画面'
  }catch(err){status.textContent=String(err.stack||err)+' '+events.join(' | ')}
}
function documentFor(narrow){
  const w=narrow?352:960
  return '<!doctype html><meta charset=utf-8><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'"><style>'+css+
    'body{margin:0;overflow:hidden;background:#07172b;color:white;font:14px system-ui}#status{background:#e56352;color:#051629;font-weight:700;padding:6px 12px;min-height:22px;overflow-wrap:anywhere}#grid{display:grid;grid-template-columns:repeat('+(narrow?1:2)+','+w+'px)}.zcline{padding:6px 12px!important}.zcpad{margin:0!important}.zcpad button{height:46px!important}</style>'+
    '<div id=status>等待验证</div><div id=grid></div><script>'+program+'\n;('+check.toString()+')('+JSON.stringify(cases)+','+narrow+')</script>'
}
for(const narrow of [false,true]){
  const h=narrow?1358:1290,w=narrow?352:1920
  const html=documentFor(narrow)
  const view=narrow?'<meta charset=utf-8><body style="margin:0;overflow:hidden;background:#07172b"><iframe style="border:0;width:352px;height:'+h+'px" srcdoc="'+html.replaceAll('&','&amp;').replaceAll('"','&quot;')+'"></iframe>':html
  const png=await headless(view,w,h)
  const chunks=[]
  for(let i=8;i<png.length;){
    const size=png.readUInt32BE(i)
    if(png.toString('ascii',i+4,i+8)==='IDAT')chunks.push(png.subarray(i+8,i+8+size))
    i+=size+12
  }
  const first=inflateSync(Buffer.concat(chunks)).subarray(1,4).toString('hex')
  const id=narrow?'mobile':'desktop'
  if(first!=='19ce72'||process.argv.includes('--dry')){
    const tmp=new URL('tmp/'+id+'-'+Date.now()+'.png',import.meta.url)
    await writeFile(tmp,png,{flag:'wx'})
    console.log(tmp.pathname)
  }
  assert.equal(first,'19ce72','浏览器断言未全部通过')
  if(process.argv.includes('--record'))await writeFile(new URL('../evidence/'+id+'.png',import.meta.url),png,{flag:'wx'})
  console.log(id,'4/4',png.length)
}
