import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
export const loc=x=>fileURLToPath(new URL(x,import.meta.url))
export const sha=x=>createHash('sha256').update(x).digest('hex')
export const read=x=>readFileSync(loc(x),'utf8')
export const save=(x,v)=>writeFileSync(loc(x),JSON.stringify(v,null,2)+'\n')
export const seal=sha(read('sealed.sha256').replace(/\r/g,''))
for(const line of read('sealed.sha256').trim().split(/\r?\n/)){
  const [hash,file]=line.split('  ')
  assert.ok(['cards.js','protocol.md'].includes(file))
  assert.equal(sha(readFileSync(loc(file))),hash,'锁定内容有变动，停止。')
}
await import('./cards.js')
export const cards=globalThis.intentCards
assert.equal(cards.length,24)
export const scratch=loc('../../../.local/intent-bench/')
export const origin='http://127.0.0.1:47361'
export async function isolated(){
  mkdirSync(scratch,{recursive:true})
  process.env.TEMP=process.env.TMPDIR=process.env.TMP=scratch
  const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
  return chromium.launch({executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',downloadsPath:scratch,
    args:['--disable-background-networking','--disable-sync','--mute-audio','--no-first-run']})
}
export async function point(el,mobile){
  await el.waitFor({state:'visible',timeout:9000})
  await el.scrollIntoViewIfNeeded()
  const t=await el.evaluate(e=>{
    const b=e.getBoundingClientRect(),x=Math.round(b.left+b.width/2),y=Math.round(b.top+b.height/2)
    return {label:e.getAttribute('aria-label')||e.innerText,x,y,hit:e.contains(document.elementFromPoint(x,y))}
  })
  assert.ok(t.hit,JSON.stringify(t))
  if(mobile)await el.tap()
  else await el.click()
  return t
}
