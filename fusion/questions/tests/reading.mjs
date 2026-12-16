// 只在隔离的临时文档中测字宽和换行，不接入工作台、不产生正式页面。
import {census} from './catalog.mjs'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const dir=new URL('../evidence/',import.meta.url)
await mkdir(dir,{recursive:true})
process.env.TEMP=process.env.TMP=fileURLToPath(dir)
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const source=await readFile(new URL('../index.mjs',import.meta.url))
const mod='data:text/javascript;base64,'+source.toString('base64')
const {lines,report}=census()
const browser=await chromium.launch({headless:true,executablePath:process.env.GAME_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args:['--disable-background-networking','--disable-gpu','--host-resolver-rules=MAP * ~NOTFOUND']})
const evidence={synthetic:true,human:false,fixture:'isolated typography only',version:browser.version(),
  module:createHash('sha256').update(source).digest('hex'),responses:lines.length,distinct:report.distinctQuestions,widths:[],errors:[]}
try{
  const page=await browser.newPage({viewport:{width:352,height:680},deviceScaleFactor:1,offline:true,serviceWorkers:'block'})
  page.on('pageerror',e=>evidence.errors.push(e.message))
  page.on('request',r=>{if(!r.url().startsWith('data:'))evidence.errors.push(r.url())})
  await page.setContent(`<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' data:; style-src 'unsafe-inline'"><style>
    body{margin:0;background:#f5f7f3;color:#102c29;font-family:"Microsoft YaHei",system-ui,sans-serif}
    main{max-width:580px;margin:auto;padding:18px}
    h2,b,p,span{display:block;margin:0}
    h2{font-size:18px;line-height:27px}
    p{font-size:14px;line-height:22px;color:#36574c;margin:5px 0 15px}
    div{border:1px solid #cddbd3;padding:12px 14px;background:#fff;border-radius:12px;margin:10px 0}
    b{font-size:16px;line-height:24px}
    span{font-size:14px;line-height:22px;margin-top:4px;color:#36574c}
  </style><main></main><script type="module">
    import {questionsFor} from '${mod}'
    window.ask=questionsFor
    window.render=q=>{
      const m=document.querySelector('main');m.replaceChildren()
      const node=(tag,v,parent=m)=>{const x=document.createElement(tag);x.textContent=v;parent.append(x);return x}
      node('h2',q.question);node('p',q.reason)
      for(const opt of q.choices){
        const cell=node('div','')
        node('b',opt.text,cell);node('span',opt.detail,cell)
      }
    }
  </script>`)
  await page.waitForFunction(()=>typeof window.ask==='function',null,{timeout:5000})
  for(const width of [320,352,390,960]){
    await page.setViewportSize({width,height:680})
    const metrics=await page.evaluate(all=>{
      let maxHeight=0
      const wrap={h2:0,p:0,b:0,span:0}
      for(const q of all){
        render(q)
        if(document.documentElement.scrollWidth>innerWidth)throw Error('水平溢出')
        maxHeight=Math.max(maxHeight,document.querySelector('main').offsetHeight)
        for(const tag in wrap)for(const el of document.querySelectorAll(tag)){
          if(el.scrollWidth>el.clientWidth+1)throw Error('字串溢出')
          const count=Math.round(el.offsetHeight/parseFloat(getComputedStyle(el).lineHeight))
          wrap[tag]=Math.max(wrap[tag],count)
        }
      }
      return {maxHeight,wrap}
    },lines)
    assert.equal(metrics.wrap.b,1)
    assert.ok(Object.values(metrics.wrap).every(n=>n<=2))
    evidence.widths.push({width,...metrics})
  }
  const cases=[['manage',0,{genre:'经营'},[]],
    ['adventure',0,{genre:'动作角色扮演'},[{engine:'duel',pattern:'switch',confidence:'partial',proof:{decision:'confirm'}}]],
    ['world',1,{},[]],['feel',2,{},[]],
    ['lane',0,{genre:'团队分路推塔竞技'},[]],['territory',0,{genre:'领地争夺'},[]],
    ['racing',0,{genre:'竞速',play:['体育']},[]],['party',0,{genre:'派对游戏'},[]],
    ['pin',0,{genre:'弹珠'},[]],['sport',0,{genre:'体育运动'},[]],
    ['life',0,{genre:'生活角色扮演'},[]]]
  const outputs=[]
  for(const [name,slot,row,opts] of cases){
    await page.setViewportSize({width:352,height:680})
    const height=await page.evaluate(({slot,row,opts})=>{
      const q=ask(row,slot,opts)
      render(q)
      return document.querySelector('main').offsetHeight
    },{slot,row,opts})
    const img=await page.screenshot({clip:{x:0,y:0,width:352,height}})
    if(process.argv.includes('--record'))await writeFile(new URL(name+'-352.png',dir),img)
    outputs.push({name,height,digest:createHash('sha256').update(img).digest('hex')})
  }
  assert.deepEqual(evidence.errors,[])
  evidence.outputs=outputs
  console.log(evidence.widths,evidence.responses,'errors',evidence.errors.length)
  if(process.argv.includes('--record'))await writeFile(new URL('reading.json',dir),JSON.stringify(evidence,null,2)+'\n')
}finally{await browser.close()}
