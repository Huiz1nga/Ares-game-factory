// Emit a local browser check. Only the host's frame clock is controlled.
// The page receives ordinary keyboard events / accessible button activations.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createScene} from '../index.mjs'
import {makeDriver} from './replay.mjs'
const dir = new URL('../../../../.local/forge-deduce/',import.meta.url)
mkdirSync(dir,{recursive:true})
const html=readFileSync(new URL('../play.html',import.meta.url),'utf8')
const configs=[
  {world:'ink',pattern:'switch',seed:71,feel:'flow',difficulty:'easy',target:3},
  {world:'alpine',pattern:'sweep',seed:460,feel:'weight',difficulty:'normal',target:3},
  {world:'dusk',pattern:'pulse',seed:7181,feel:'snap',difficulty:'normal',target:3},
  {world:'neon',pattern:'pulse',seed:314,feel:'flow',difficulty:'hard',target:3}
]
const runs=configs.map(cfg=>{
  const drive=makeDriver(cfg), game=createScene(cfg), actions=[]
  for(let n=0;n<600;n++) {
    const s=game.snapshot()
    if(s.status!=='playing') break
    const input=s.settling&&!s.held?{action:true}:drive(s,n)
    actions.push(Object.keys(input).find(k=>input[k])||'')
    game.step(1/60,input)
  }
  if(game.snapshot().status!=='won')throw Error('replay failed')
  return {cfg,actions}
})
const source=html.replace('<script>', '<script>window.requestAnimationFrame=callback=>{window.advance=callback};</script><script>')
const fixture = `<!doctype html><meta charset="utf-8"><style>
body{margin:0;background:#102535;display:grid;grid-template-columns:320px 320px}
iframe{display:block;border:0;width:320px;height:432px}
div{background:#582d34;color:#fff;text-align:center;font:14px/28px "Microsoft YaHei UI"}
</style><body>
<script>
const content=${JSON.stringify(source).replaceAll('<','\\u003c')}
const cases=${JSON.stringify(runs)}
for(const [i,{cfg,actions}] of cases.entries()){
  const panel=document.createElement('section')
  const frame=document.createElement('iframe')
  const status=document.createElement('div')
  status.textContent='等待'
  panel.append(frame,status)
  document.body.append(panel)
  frame.onload=()=>{
    try{
      const w=frame.contentWindow
      const d=w.document
      const get=sel=>d.querySelector(sel)
      const form=get('form')
      for(const k in cfg)form.elements.namedItem(k).value=cfg[k]
      form.requestSubmit()
      const codes={action:'Space',left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown'}
      let tick=1
      const advance=()=>w.advance(1000*tick++/60)
      advance()
      for(const key of actions){
        if(key && i%2===0)d.body.dispatchEvent(new w.KeyboardEvent('keydown',{code:codes[key],bubbles:true}))
        if(key && i%2===1)get('[data-k="'+key+'"]').click()
        advance()
        if(key && i%2===0)d.body.dispatchEvent(new w.KeyboardEvent('keyup',{code:codes[key],bubbles:true}))
      }
      const result=get('output').textContent
      if(result!=='3 / 3'|| !get('#status').textContent.includes('顺利交班')) throw Error('未通关 '+result)
      get('#again').click()
      if(get('output').textContent!=='0 / 3')throw Error('重置失败')
      if(d.documentElement.scrollWidth>320 || get('canvas').clientWidth!==320)throw Error('布局溢出')
      status.textContent='通过 · '+(i%2===0?'键盘':'按钮')+' · '+result+' 后重开 · 320 px'
      status.style.background='#186453'
    }catch(e){status.textContent='失败 '+e.message}
  }
  frame.srcdoc=content
}
</script>`
writeFileSync(new URL('capture.html',dir),process.argv[2]==='desktop'?html:fixture)
