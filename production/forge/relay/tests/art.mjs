import {browser} from './host.mjs'
import {writeFileSync,readFileSync} from 'node:fs'
const source=readFileSync(new URL('../index.mjs',import.meta.url),'utf8')
const data='data:text/javascript;base64,'+Buffer.from(source,'utf8').toString('base64')
await browser(async({js,call})=>{
  const html='<!doctype html><meta charset="utf-8"><style>*{margin:0}canvas{display:block}</style><canvas width=1920 height=1080></canvas><script type="module">import{createScene}from "'+data+'";window.factory=createScene</script>'
  await call('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false})
  await call('Page.navigate',{url:'data:text/html;base64,'+Buffer.from(html).toString('base64')})
  for(let n=0;n<50&&!await js('!!window.factory');n++)await new Promise(r=>setTimeout(r,50))
  const frames=[['sweep','ink'],['switch','alpine'],['pulse','dusk'],['sweep','neon']]
  await js('('+function(cases){
    const c=document.querySelector('canvas').getContext('2d')
    cases.forEach(([pattern,world],i)=>{
      const s=factory({engine:'relay',world,pattern,feel:'flow',target:5,difficulty:'normal',seed:41})
      const before=JSON.stringify(s.snapshot())
      c.save();c.translate(i%2*960,Math.floor(i/2)*540);s.draw(c);c.restore()
      if(before!==JSON.stringify(s.snapshot()))throw Error('绘制改变状态')
    })
  }.toString()+')('+JSON.stringify(frames)+')')
  const image=await call('Page.captureScreenshot')
  if(process.argv.includes('--record'))writeFileSync(new URL('../samples/first.png',import.meta.url),Buffer.from(image.data,'base64'),{flag:'wx'})
  if(process.argv.includes('--preview'))writeFileSync(new URL('tmp/first.png',import.meta.url),Buffer.from(image.data,'base64'))
  console.log('首帧',frames)
})
