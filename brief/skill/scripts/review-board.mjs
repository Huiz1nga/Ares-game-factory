// A private, inert review board. Source HTML and author code are never embedded.
import path from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {read,write,safeFile,fileHash} from './content.mjs'
import {inspectSuite} from './suite.mjs'

const modes=['desktop','phone']
const escape=s=>String(s).replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]))
const url=(base,f)=>path.relative(base,f).split(path.sep).map(encodeURIComponent).join('/')
const view=(frame=-1)=>({frame,witness:''})
export function reviewTemplate(plan,record){
 return {schema:1,slug:plan.slug,reviewer:'',decision:'pending',blockers:['需要独立试玩与审阅'],deviceScope:'chromium-touch-emulation',
  reviewKey:record.results[0].reviewKey,suiteKey:record.suiteKey,
  desktop:view(plan.desktop.proof.win),phone:view(plan.phone.proof.win),
  gap:'',change:'',observation:'',limitation:'',art:'',handsOn:'',regression:'',
  checks:plan.reject.map((rule,i)=>({rule,clear:false,desktop:plan.evidence?.desktop?.[i]?.[0]??-1,phone:plan.evidence?.phone?.[i]?.[0]??-1,observation:''})),
  variations:record.results.slice(1).map(row=>({id:row.id,difference:'',desktop:view(),phone:view()}))}
}
export function prepareReview(work,take,folder,alternate=path.join(folder,'second')){
 const p=read(safeFile(work,'plan.json')),r=read(safeFile(work,'recipe.json'))
 const suite=inspectSuite(work,take)
 const second=inspectSuite(work,alternate)
 assert.equal(second.slug,suite.slug)
 assert.notEqual(second.suiteKey,suite.suiteKey)
 const out=path.join(folder,'review.html'),form=path.join(folder,'decision.draft.json')
 assert(!fs.existsSync(out)&&!fs.existsSync(form),'fresh review board only')
 const rows=suite.results.map((row,i)=>{
   const b=second.results[i]
   assert.equal(row.sha256,b.sha256)
   const sub=i?row.id:''
   const dir=path.join(take,sub)
   const label=r.settings.map(s=>s.options.find(o=>o.value===row.patch[s.key]).label).join(' · ')
   const media=[]
   const columns=modes.map(mode=>{
    assert.notEqual(row.modes[mode].log,b.modes[mode].log)
    const log=read(safeFile(dir,mode+'/'+r.slug+'.json'))
    const src=ext=>url(folder,safeFile(dir,mode+'/'+r.slug+ext))
    if(log.film)media.push('<video controls playsinline muted preload="metadata" src="'+src('.webm')+'"></video>')
    if(log.mix)media.push('<div><b>操作音轨</b><audio controls preload="metadata" src="'+src('.audio.webm')+'"></audio></div>')
    const flags=Object.entries((i?{}:p[mode].proof)||{})
    const terms=p.evidence?.[mode]??[]
    const frames=log.shots.map((s,n)=>{
      const file=safeFile(dir,mode+'/'+s.file)
      assert.equal(fileHash(file),s.sha256)
      const clipped=s.controls?.clipped??[]
      const warning=clipped.length?'<em>控件越出视口 · '+clipped.map(v=>escape(v.control)+' '+Math.max(v.crop,v.text)+'px').join('，')+'</em>':''
      const names=flags.filter(([,idx])=>idx===n).map(([name])=>({mistake:'试错',recovery:'恢复',win:'通关',restart:'重开',replay:'重玩'}[name]||name))
      const badges=i?'':terms.map(([index,text],k)=>index===n?'<em>检查 '+(k+1)+' · '+escape(text)+'</em>':'').join('')
      return '<figure><figcaption>'+n+'　'+escape(names.join(' · '))+' <small>'+s.events+' 次输入</small>'+badges+'</figcaption>'+
       '<a href="'+url(folder,file)+'"><img loading="lazy" alt="'+n+'" src="'+url(folder,file)+'"></a>'+
       '<details><summary>画面文字</summary><pre>'+escape(s.text)+'</pre></details></figure>'
    })
    const other=read(safeFile(path.join(alternate,sub),mode+'/'+r.slug+'.json'))
    return '<div><h3>'+(mode==='desktop'?'桌面':'触屏模拟')+'　'+log.size.width+' × '+log.size.height+'</h3>'+
      '<p>两次实测的帧间隔 P95 为 '+log.readings.rafP95Ms+' / '+other.readings.rafP95Ms+' ms</p>'+
      frames.join('')+'</div>'
   })
   return '<section><h2>'+escape(label)+'</h2><code>'+escape(row.sha256)+'</code><div class="media">'+media.join('')+'</div><div class="pair">'+columns.join('')+'</div></section>'
 })
 const intro='<header><b>造场　 /　内审样片</b><h1>'+escape(r.title)+'</h1><p>'+escape(p.brief)+'</p><p>'+escape(r.keys)+'　'+escape(r.touch)+'</p></header>'+
   '<section><h2>审阅顺序</h2><p>先独立试玩，再对照图像和操作音轨。确认时为每条条件写出证据。触屏为模拟，帧间隔只代表当前测试机。</p>'+
   '<h3>'+escape(p.reference.title)+'</h3><p>'+escape(p.reference.observe)+'</p><code>'+escape(p.reference.url)+'</code>'+
   '<ol>'+p.reject.map(rule=>'<li>'+escape(rule)+'</li>').join('')+'</ol></section>'
 const head='<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="referrer" content="no-referrer">'+
  '<meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src \'self\' file:; media-src \'self\' file:; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>'+escape(r.title)+' · 审阅</title>'+
  '<style>*{box-sizing:border-box}body{max-width:1370px;padding:3vw 4vw;margin:auto;color:#e8edf6;background:#11131b;font:16px/1.65 system-ui,sans-serif}li{margin-bottom:7px}figure{margin:14px 0 26px}code,pre{overflow-wrap:anywhere;white-space:pre-wrap;color:#a9bdce}b,em,summary{color:#fcd48c}h1,h2,h3{line-height:1.2;margin:14px 0}h1{font-size:clamp(32px,5vw,70px)}h2{font-size:1.65rem}small{color:#b6bfcc}em{display:block;font-style:normal;font-size:14px}summary{cursor:pointer}img,video{width:100%;border-radius:12px;background:#080b12}figure img{max-height:440px;object-fit:contain}figcaption{margin-bottom:6px}audio{display:block;width:min(100%,440px);margin-top:12px}section{border-top:1px solid #373d50;padding:24px 0 28px;margin-top:24px}.pair,.media{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:26px;margin-top:18px}.media{align-items:center}.pair p{font-size:14px;color:#c0c6d1}@media(max-width:760px){.pair,.media{grid-template-columns:1fr}}</style></head><body>'
 fs.writeFileSync(out,head+intro+rows.join('')+'</body></html>',{flag:'wx'})
 write(form,reviewTemplate(p,suite))
 return {board:out,template:form}
}
