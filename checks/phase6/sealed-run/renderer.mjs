// No debug port. Only the chosen engine is packed. Variable arguments never occur
// in plaintext in a file or the command line. The fragment holds a disposable pad.
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import assert from 'node:assert/strict'
import {owned,dropProfile} from './paths.mjs'
export const chrome=join(process.env.ProgramFiles,'Google/Chrome/Application/chrome.exe')
export const switches=['--headless=new','--disable-sync','--disable-gpu','--no-first-run','--disable-background-networking',
  '--no-default-browser-check','--disable-component-update','--disable-extensions','--disable-pings','--disable-breakpad',
  '--disable-crash-reporter','--host-resolver-rules=MAP * ~NOTFOUND','--renderer-process-limit=1','--incognito',
  '--disable-default-apps','--disable-domain-reliability','--disable-client-side-phishing-detection','--dump-dom']
const blank='<!doctype html><meta charset=utf-8><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; connect-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><body>'
export async function browser(code,dir,args){
  assert.ok(!/<\/script/i.test(code))
  const secret=randomBytes(4096)
  const payload=Buffer.from(JSON.stringify(args),'utf8')
  assert.ok(payload.length<secret.length)
  const masked=Buffer.from(secret)
  for(let i=0;i<payload.length;i++)masked[i]^=payload[i]
  const page=blank+'<script>try{const pad=atob(location.hash.slice(1)),bytes=atob("'+masked.toString('base64')+'");'+
    'const plain=Uint8Array.from(bytes,(x,i)=>x.charCodeAt(0)^pad.charCodeAt(i));'+
    'const params=JSON.parse(new TextDecoder().decode(plain.subarray(0,plain.indexOf(0))));'+
    'const result=(()=>{\n'+code+'\n})();document.body.textContent=JSON.stringify(result)}catch{document.body.textContent="{}"}</script>'
  const tmp=mkdtempSync(join(owned(dir),'profile-'))
  try{
    const file=join(tmp,'shell.html')
    writeFileSync(file,page,{flag:'wx'})
    const url=pathToFileURL(file).href+'#'+secret.toString('base64')
    const dom=await new Promise((resolve,reject)=>{
      const p=spawn(chrome,[...switches,'--user-data-dir='+join(tmp,'user'),url],{cwd:tmp,timeout:120000,
        windowsHide:true,env:{SystemRoot:process.env.SystemRoot,USERPROFILE:tmp,TEMP:tmp,TMP:tmp,LOCALAPPDATA:tmp,APPDATA:tmp},
        stdio:['ignore','pipe','ignore']})
      let buf='',over=false
      p.stdout.setEncoding('utf8')
      p.stdout.on('data',s=>{if(buf.length<65536)buf+=s;else over=true})
      p.on('error',()=>reject(Error('renderer')))
      p.on('close',(status,signal)=>status===0&&!over?resolve(buf):reject(Error(signal?'timeout':'renderer')))
    })
    const text=dom.match(/<body>([^<]+)<\/body>/)?.[1]
    if(!text||text.length>8000)throw Error('envelope')
    const row=JSON.parse(text)
    if(!row?.long)throw Error('missing')
    return row
  }finally{
    secret.fill(0);payload.fill(0)
    try{dropProfile(dir,tmp)}catch{throw Error('cleanup')}
  }
}
