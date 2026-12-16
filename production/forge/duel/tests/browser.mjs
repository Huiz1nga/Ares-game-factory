import {mkdir,readFile,mkdtemp,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

export const dir=fileURLToPath(new URL('../evidence/',import.meta.url))
export const read=p=>readFile(new URL(p,import.meta.url),'utf8')
export const runtime=await read('../index.mjs')
export const hash=b=>createHash('sha256').update(b).digest('hex')
export const data=src=>'data:text/javascript;base64,'+Buffer.from(src).toString('base64')
export const record=process.argv.includes('--record')

export async function isolated(work){
  const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
  await mkdir(dir,{recursive:true})
  const scratch=await mkdtemp(join(dir,'.test-profile-'))
  process.env.TEMP=process.env.TMP=process.env.TMPDIR=scratch
  let browser
  try{
    browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking']})
    const errors=[]
    async function open(width){
      const mobile=width===352
      const p=await browser.newPage({viewport:{width,height:mobile?560:710},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,offline:true,serviceWorkers:'block'})
      p.on('request',r=>{if(!r.url().startsWith('data:'))errors.push('非页面内请求')})
      p.on('pageerror',e=>errors.push(e.message))
      p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,150))})
      return p
    }
    const report=await work(open)
    assert.deepEqual(errors,[])
    return {...report,synthetic:true,humanEvidence:false,engineSha256:hash(runtime),browser:browser.version(),errors}
  }finally{
    await browser?.close()
    await rm(scratch,{recursive:true,force:true,maxRetries:3})
  }
}
