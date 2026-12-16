import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
export const root=new URL('../../../../',import.meta.url)
export const source='http://127.0.0.1:47361'
export const hash=b=>createHash('sha256').update(b).digest('hex')
export const local=new URL('.local/visual-release/i/',root)
export const tested=['story','deck','idle','workshop']
export const destination=tag=>{assert.match(tag,/^[a-z0-9-]+$/i);return new URL(tag+'/',local)}
export async function begin(label){
  const dir=destination(label)
  await mkdir(dir)
  const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
  const browser=await chromium.launch({headless:true,channel:process.env.CHANNEL||'msedge',
    args:['--disable-gpu','--disable-background-networking'],downloadsPath:fileURLToPath(dir)})
  const data={label,synthetic:true,version:browser.version(),started:new Date().toISOString(),assets:{},console:[],errors:[],cases:[]}
  const save=async()=>{data.ended=new Date().toISOString();await writeFile(new URL('report.json',dir),JSON.stringify(data,null,2)+'\n')}
  async function open(width,height,offline=false){
    const touch=width<1000
    const context=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,
      deviceScaleFactor:1,acceptDownloads:true,locale:'zh-CN',serviceWorkers:'block',offline})
    const jobs=[]
    await context.route('**/*',r=>{
      const req=r.request(),u=new URL(req.url())
      const permitted=offline?u.protocol==='file:'&&u.href.startsWith(local.href):
        req.method()==='GET'&&u.origin===source&&(u.pathname==='/'||u.pathname==='/api/forge/ideas'||/^\/(studio|production|library|lab|fusion|covers|media)\//.test(u.pathname))
      if(permitted||['blob:','data:'].includes(u.protocol))return r.continue()
      data.errors.push('blocked '+u.pathname)
      return r.abort()
    })
    const p=await context.newPage()
    p.setDefaultTimeout(5000)
    p.on('console',m=>{if(['warning','error'].includes(m.type()))data.console.push({width,type:m.type(),text:m.text().slice(0,180)})})
    p.on('pageerror',e=>data.errors.push(e.message.slice(0,190)))
    p.on('response',r=>{
      const u=new URL(r.url())
      if(!/\.(mjs|css)$/.test(u.pathname)&&!u.pathname.endsWith('timeline.json'))return
      jobs.push((async()=>{
        try{
          const digest=hash(await r.body())
          const record=data.assets[u.pathname]??={}
          record[digest]=(record[digest]||0)+1
        }catch(e){if(!/closed|Protocol error/i.test(e.message))data.errors.push(e.message.slice(0,100))}
      })())
    })
    const wait=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
    const activate=async selector=>{
      const b=p.locator(selector).first()
      await b.scrollIntoViewIfNeeded()
      if(touch)await b.tap()
      else await b.click()
      await wait()
    }
    const go=async(url,selector)=>{
      // No cached fulfillment or service worker. Open twice and use the reloaded page.
      await p.goto(url,{waitUntil:'domcontentloaded',timeout:20000})
      await p.waitForSelector(selector)
      await wait()
      await p.reload({waitUntil:'domcontentloaded',timeout:20000})
      await p.waitForSelector(selector)
      await wait()
    }
    const finish=async()=>{await Promise.allSettled(jobs);await context.close()}
    return {p,context,activate,go,finish,wait,touch}
  }
  return {dir,browser,data,save,open}
}
export async function bundle(tag,engines=tested){
  const {dir,browser,data,save,open}=await begin(tag)
  try{
    for(const engine of engines){
      assert.ok(tested.includes(engine))
      const {p,go,finish,activate}=await open(1440,900)
      try{
        await go(source+'/studio/forge/?mode='+engine,'.zcplay[data-state=ready]')
        await activate('#challenge')
        await p.waitForSelector('.zc-goal')
        const target=await p.locator('.zc-goal').innerText()
        assert.equal(await p.locator('#challenge').getAttribute('aria-pressed'),'true')
        const event=p.waitForEvent('download')
        await p.locator('#html').click()
        const download=await event,filename=engine+'.html',path=new URL(filename,dir)
        await download.saveAs(fileURLToPath(path))
        const html=await readFile(path,'utf8'),sha256=hash(html)
        assert.equal(download.suggestedFilename(),'zaochang-'+engine+'-'+sha256.slice(0,10)+'.html')
        const css=await readFile(new URL('studio/forge/player.css',root),'utf8')
        assert.ok(html.includes(css),'CSS does not match current disk')
        data.cases.push({engine,target,filename,sha256,bytes:Buffer.byteLength(html),css:hash(css),time:new Date().toISOString()})
        console.log('downloaded',engine,sha256.slice(0,10),hash(css).slice(0,10))
      }finally{await finish()}
    }
  }finally{await browser.close();await save()}
  assert.deepEqual(data.errors,[])
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])await bundle(process.argv[2])





