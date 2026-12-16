// 可选的本机中文换行测量。仅测试依赖已安装的 Playwright 和 Chrome。
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {census} from './audit.mjs'

const local=fileURLToPath(new URL('../../../.local/clarity/',import.meta.url))
mkdirSync(local,{recursive:true})
process.env.TEMP=process.env.TMP=process.env.TMPDIR=local
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const {lines}=census()
const source=readFileSync(new URL('../index.mjs',import.meta.url))
const browser=await chromium.launch({executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args:['--disable-background-networking','--disable-sync','--no-first-run']})
try{
  const page=await browser.newPage({offline:true,isMobile:true,hasTouch:true,locale:'zh-CN',viewport:{width:320,height:640}})
  await page.route('**/*',route=>route.abort())
  await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0 24px;font:14px/21px "Microsoft YaHei",sans-serif}p{margin:0;overflow-wrap:anywhere}</style><main></main>')
  const browserResult=await page.evaluate(async ({lines,esm})=>{
    const {explainQuestion}=await import(esm)
    const main=document.querySelector('main')
    for(const line of lines){
      const p=document.createElement('p')
      p.textContent=line
      main.appendChild(p)
    }
    return explainQuestion({available:[[],[],[]]},2,{choices:[{value:'flow',text:'平顺'},{value:'snap',text:'敏捷'}]},null)
  },{lines,esm:'data:text/javascript;base64,'+source.toString('base64')})
  assert.equal(browserResult.kind,'unsupported')
  const results=[]
  for(const width of [320,352,390]){
    await page.setViewportSize({width,height:700})
    const layout=await page.evaluate(()=>{
      const ps=Array.from(document.querySelectorAll('p'))
      return {viewport:innerWidth,available:ps[0].clientWidth,lines:ps.length,
        wrapped:ps.filter(p=>p.clientHeight>21).length,maxRows:Math.max(...ps.map(p=>p.clientHeight/21)),
        overflows:ps.filter(p=>p.scrollWidth>p.clientWidth).length}
    })
    assert.equal(layout.viewport,width)
    assert.equal(layout.overflows,0)
    assert.ok(layout.maxRows<=2)
    results.push(layout)
  }
  const report={browser:browser.version(),font:'Microsoft YaHei 14px/21px',sidePadding:24,results}
  if(process.argv.includes('--write'))writeFileSync(new URL('../readability.json',import.meta.url),JSON.stringify(report,null,2)+'\n')
  console.log(report)
}finally{
  await browser.close()
}
