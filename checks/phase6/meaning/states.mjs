// Observe the published, decorated frame and visible labels without writing to a scene.
import {readFileSync,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {gameSource} from '../../../studio/forge/embed.mjs'
import {source,cfg,here,patterns,sha,save,fingerprint} from './helpers.mjs'
process.env.TEMP=process.env.TMPDIR=process.env.TMP=here
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args:['--disable-background-networking','--disable-sync','--mute-audio','--no-first-run']})
const out={start:new Date().toISOString(),finish:fingerprint('studio/forge/finish.mjs'),browser:browser.version(),cases:[]}
try{
  const ctx=await browser.newContext({offline:true,serviceWorkers:'block',viewport:{width:960,height:540}})
  await ctx.route('**/*',r=>r.abort())
  const page=await ctx.newPage()
  await page.setContent('<style>body{margin:0}</style><canvas width="960" height="540"></canvas>')
  const data=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
  const read=async u=>readFileSync(u,'utf8')
  for(const [name,c] of [['deck-wrong',cfg('deck','pulse')],['deck-right',cfg('deck','pulse')],...patterns.map(p=>['aim-'+p,cfg('aim',p)]),['traverse-mid',cfg('traverse','sweep')]]){
    const core=await read(source('production/forge/'+c.engine+'/index.mjs'))
    const code=await gameSource(core,c,read,data)
    const observed=await page.evaluate(async({uri,c,name})=>{
      const {createScene}=await import(uri)
      const scene=createScene(c)
      const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
      const texts=[]
      const fill=ctx.fillText
      ctx.fillText=function(s,...args){texts.push(String(s));return fill.call(this,s,...args)}
      let q=scene.snapshot()
      function press(what,n=1){
        for(let i=0;i<n;i++)scene.step(1/60,typeof what==='string'?{[what]:true}:what||{})
        q=scene.snapshot()
      }
      if(c.engine==='deck'){
        press('action');press(null,30)
        const next=q.hand.findIndex(a=>a.playable&&Boolean(a.preview.bonus)===name.endsWith('right'))
        if(next!==q.selected)press((next-q.selected+3)%3===1?'right':'left')
        press(null,35)
      }
      if(c.engine==='aim')for(let t=0;t<300&&!q.ready;t++){
        const dx=q.subject.x-q.x,dy=q.subject.y-q.y
        press({left:dx<-14,right:dx>14,up:dy<-14,down:dy>14})
      }
      if(c.engine==='traverse')for(let i=0;i<100&&q.z<4.15;i++){
        press({up:true,right:q.next.spring.x>q.x+.4,left:q.next.spring.x<q.x-.4})
      }
      scene.draw(ctx);ctx.fillText=fill
      const d={texts,hint:q.hint,tick:q.tick,ready:q.ready,chain:q.chain,selected:q.hand?.[q.selected],score:q.score}
      if(c.engine!=='traverse'){
        press('action')
        d.next={hint:q.hint,score:q.score,bonus:q.last?.bonus,chain:q.chain}
      }
      return d
    },{uri:data(code),c,name})
    const bytes=await page.screenshot()
    if(process.argv.includes('--save'))writeFileSync(new URL(name+'.png',import.meta.url),bytes,{flag:'wx'})
    out.cases.push({name,c,source:sha(core),...observed})
    console.log(name,observed.hint,observed.texts.filter(x=>x.includes('已含')),observed.next)
  }
  await ctx.close()
  out.end=new Date().toISOString()
  save('states.json',out)
}finally{await browser.close()}
