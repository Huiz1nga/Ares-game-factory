// 只跑当前目录里预录的六对样例。真实外壳负责输入缓冲与画布，逻辑时间由共享回放时钟推进。
import {readFile,writeFile} from 'node:fs/promises'
import {strict as assert} from 'node:assert'
import {inflateSync} from 'node:zlib'
import {headless} from './edge.mjs'
import {factory,apply,applyTouches,displaySchedule,touchSchedule,virtualClock,runKeyboard} from './playback.mjs'
import * as construct from '../../../production/forge/construct/adapter.mjs'
import * as expedition from '../../../production/forge/expedition/adapter.mjs'
const src=p=>readFile(new URL(p,import.meta.url),'utf8')
const rows=Object.values(JSON.parse(await src('./evidence/examples.json')))
const scheme={construct,expedition}
const native=process.argv.includes('--native')
const code=(await src('../../../studio/forge/runtime.mjs')).replaceAll('export function ','function ')
const host=native?code:code.replace('function controlScheme(','function otherControls(')
const select=native?'':'function controlScheme(c){return modules[c.engine].controls(c)}'
const bundled={}
for(const {c} of rows){
  const {engine}=c
  const module=scheme[engine]
  bundled[engine]='{scene:'+factory(c).toString()+',gestures:'+module.createGestures.toString()+',controls:'+module.controlScheme.toString()+'}'
}
const templates=Object.entries(bundled).map(([k,v])=>k+':'+v).join(',')
function simulate(rows,touch){
  const $=q=>document.querySelector(q)
  const data=document.querySelector('#cases')
  const log=$('#verdict')
  const check=(yes,m)=>{if(!yes)throw Error(m)}
  const issues=[]
  window.addEventListener('error',e=>issues.push(e.message))
  const titles={construct:['连桥送礼','花岛拼形','筑堤围池'],expedition:['深湾负重','日月配对','趁潮取珠']}
  try{
    const savedClock=window.advanceDisplay
    for(const {c,schedule,events,expected} of rows){
      const id=c.engine+'.'+c.pattern,mod=modules[c.engine],mount=$('#mount')
      const p=mountPlayer(mount,mod.scene,c,mod.gestures)
      const surface=mount.querySelector('canvas')
      check(mount.querySelector('[data-key=action]').textContent===mod.controls(c)[0],id+' 动作按钮')
      check(mount.querySelectorAll('[data-key]').length===5,id+' 键位数')
      const view=document.createElement('article')
      const canvas=document.createElement('canvas')
      canvas.width=960;canvas.height=540
      view.append(canvas);data.append(view)
      const context=canvas.getContext('2d')
      let final,at=0,i=0,shown=false,points=0
      const history=[[0,0]]
      window.advanceDisplay=ms=>{
        const k=schedule[i++]
        savedClock(ms)
        final=p.snapshot();at+=k[touch?3:1]
        check(final.tick===at,id+' 帧偏移 '+final.tick+' / '+at)
        if(final.score!==history.at(-1)[1])history.push([at,final.score])
        if(!shown&&final.score>=1){
          context.drawImage(surface,0,0)
          shown=true
        }
      }
      if(touch){
        // 合成事件无系统触点，只替代 DOM 指针捕获，不改变外壳状态和场景。
        surface.setPointerCapture=()=>{}
        mount.querySelector('[data-start]').click()
        const r=surface.getBoundingClientRect()
        check(r.width===352,'非 352 画布')
        for(const [frame,x,y,n,ms] of schedule){
          check(frame===at,'触点时间偏移')
          if(x!==null){
            points++
            const init={button:0,isPrimary:true,pointerId:6,pointerType:'touch',clientX:r.left+x*r.width/960,
              clientY:r.top+y*r.height/540,cancelable:true,bubbles:true}
            surface.dispatchEvent(new PointerEvent('pointerdown',init))
            surface.dispatchEvent(new PointerEvent('pointerup',init))
          }
          window.advanceDisplay(ms)
        }
        mount.querySelector('[data-reset]').click()
      }else{
        check(surface.getBoundingClientRect().width===960,'非 960 画布')
        const state=runKeyboard(schedule)
        check(state.outcome==='won'&&state.restart.state==='playing',id+' 外壳结算/重开')
      }
      const {mode,...actual}=final
      check(mode==='won'&&final.score===c.target,id+' 未赢')
      check(JSON.stringify(expected)===JSON.stringify(actual),id+' 终局快照不同')
      check(JSON.stringify(history)===JSON.stringify(events),id+' 计分不同')
      check(p.snapshot().tick===0&&p.snapshot().score===0,id+' 重开残留')
      check(issues.length===0,'浏览器异常 '+issues[0])
      const label=document.createElement('div')
      label.textContent=titles[c.engine][['sweep','switch','pulse'].indexOf(c.pattern)]+'　'+at+' 帧'+(touch?' · '+points+' 点':'')+' · '+final.score+'/'+c.target
      view.append(label)
      p.destroy()
    }
    check(rows.length===6,'缺样例')
    log.textContent=(touch?'352 像素画布 · 合成触点':'960 像素画布 · 键盘')+'　6 / 6 终局一致　·　以下为首次得分画面'
    log.style.background='#19ce72'
  }catch(e){log.textContent=String(e.stack||e)+' '+issues.join(' | ')}
}
for(const touch of [false,true]){
  const plan=rows.map(({c,keys,touch:finger})=>{
    const tape=touch?finger:keys
    const g=factory(c)(c)
    if(touch)applyTouches(g,c,tape)
    else apply(g,tape.runs)
    return {c,events:tape.events,expected:g.snapshot(),schedule:(touch?touchSchedule:displaySchedule)(c,tape)}
  })
  const html='<!doctype html><meta charset=utf-8><meta http-equiv="Content-Security-Policy" content="default-src \'none\';style-src \'unsafe-inline\';script-src \'unsafe-inline\'">'+
    '<style>'+await src('../../../studio/forge/player.css')+
    'body{margin:0;background:#0c2437;color:#e1f4ff;font:16px/1.65 system-ui;overflow:hidden}#verdict{padding:7px 18px;background:#f86874;color:#052238;font-weight:700}#mount{position:absolute;top:900px;width:'+(touch?352:960)+'px}#cases{display:grid;grid-template-columns:repeat(3,1fr);gap:15px;padding:16px}article canvas{display:block;width:100%;border-radius:9px}article div{padding:7px 2px}</style>'+
    '<div id=verdict>等待复验</div><main id=cases></main><div id=mount></div><script>'+host+
    '\nconst modules={'+templates+'};'+select+'\n'+
    virtualClock.toString()+'\n'+runKeyboard.toString()+'\nvirtualClock();('+simulate.toString()+')('+JSON.stringify(plan)+','+touch+')</script>'
  const png=await headless(html,1280,650)
  const chunks=[]
  for(let i=8;i<png.length;){
    const n=png.readUInt32BE(i)
    if(png.toString('ascii',i+4,i+8)==='IDAT')chunks.push(png.subarray(i+8,i+8+n))
    i+=n+12
  }
  const first=inflateSync(Buffer.concat(chunks)).subarray(1,4).toString('hex')
  const label=touch?'touch':'keys'
  if(first!=='19ce72'){
    const file=new URL('tmp/'+label+'-'+Date.now()+'.png',import.meta.url)
    await writeFile(file,png,{flag:'wx'});console.log(file.pathname)
  }
  assert.equal(first,'19ce72','页面断言未通过，请查看错误画面')
  if(process.argv.includes('--record'))await writeFile(new URL('evidence/'+label+'.png',import.meta.url),png,{flag:'wx'})
  console.log(native?'native':'adapter',label,'6/6',png.length)
}
