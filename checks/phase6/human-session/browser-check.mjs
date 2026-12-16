// Optional Windows UI smoke test. Uses only a copy of these four public files, an isolated
// local browser profile and fabricated button presses. No host account or network required.
import {join,resolve,dirname,basename} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync,realpathSync,mkdirSync,mkdtempSync,rmSync,lstatSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'

const here=dirname(fileURLToPath(import.meta.url))
const parent=resolve(here,'../../../.local/ac-human-session')
const exe=join(process.env.ProgramFiles,'Google/Chrome/Application/chrome.exe')
assert.equal(realpathSync(here),here)
mkdirSync(parent,{recursive:true})
assert.ok(realpathSync(parent)===parent&&lstatSync(parent).isDirectory())
const fixture=mkdtempSync(join(parent,'public-'))
function driver(){
  const $=s=>document.querySelector(s)
  const main=$('#app')
  const ok=(val,id)=>{if(!val)throw Error(id)}
  let downloads=0,file,over=false
  const watch=()=>{if(document.documentElement.scrollWidth>window.innerWidth+1)over=true}
  const cmd=name=>{
    const root=$('dialog[open]')||main
    const button=root.querySelector('[data-cmd="'+name+'"]')
    ok(button&&!button.disabled,'button-'+name)
    button.click();watch()
  }
  const mark=(key,value)=>{
    const input=$('input[name="'+key+'"][value="'+value+'"]')
    ok(input,'input-'+key)
    input.click()
  }
  const clean=()=>{
    ok(!main.querySelector('input:checked'),'preset')
    ok(main.querySelector('.next button')?.disabled,'submit-unlocked')
    ok(!/包 [12]|原版|新版|改良|基准|推荐|改版|更好|换位|得票|统计|名额/.test(main.textContent),'cue')
  }
  try{
    watch()
    ok($('#mode').textContent.includes('演练')&&main.textContent.includes('未知'),'initial')
    URL.createObjectURL=b=>{file=b;return 'blob:null/disabled'}
    HTMLAnchorElement.prototype.click=function(){downloads++;ok(this.download.includes('仅演练'),'label')}
    cmd('start-pair')
    ok(main.textContent.includes('包 1')&&main.textContent.includes('包 2'),'host')
    cmd('hand')
    ok(!main.textContent.includes('包 1'),'hidden')
    cmd('consent')
    const seen=[]
    for(let i=0;i<2;i++){
      const version=main.querySelector('h1').textContent.match(/[AB]/)?.[0]
      ok(version&&!main.textContent.includes('包 '),'version')
      seen.push(version)
      cmd('played');clean()
      mark('intent','yes');ok(main.querySelector('.next button').disabled,'independent')
      mark('replay','no');cmd('review')
    }
    ok(new Set(seen).size===2,'sequence')
    clean()
    ok(document.querySelectorAll('[name="vote"]').length===6,'six-responses')
    if(document.body.dataset.test==='blind'){
      ok(!over,'overflow')
      document.body.dataset.result='ok'
      document.body.dataset.width=innerWidth
      return
    }
    mark('vote','neither');cmd('vote')
    ok(!main.querySelector('input:checked'),'swap-preset')
    mark('swap','unsure');cmd('finish')
    cmd('close');cmd('desk')
    cmd('start-demand');cmd('hand');cmd('consent')
    mark('activity','explore');mark('priority','feel');mark('pace','open');cmd('request')
    cmd('unplayed');mark('swap','no');cmd('finish');cmd('close');cmd('desk')
    cmd('export');cmd('cancel')
    ok(downloads===0,'auto-export')
    cmd('export');cmd('confirm')
    ok(downloads===1&&file instanceof Blob&&file.type==='application/json','export')
    cmd('roster');cmd('void-P01');cmd('confirm')
    ok(main.textContent.includes('已撤回'),'voided')
    cmd('bad-D01');mark('reason','hint');cmd('confirm')
    ok(main.textContent.includes('无效'),'invalid')
    cmd('desk')
    cmd('to-live')
    ok($('dialog [data-cmd="confirm"]').disabled,'source-gate')
    cmd('cancel')
    ok($('#mode').textContent.includes('演练'),'practice')
    ok(!over,'overflow')
    ok(!performance.getEntriesByType('resource').some(r=>!/^(file|data):/.test(r.name)),'remote')
    document.body.dataset.result='ok'
    document.body.dataset.width=innerWidth
  } catch(e) {document.body.dataset.result='error-'+e.message}
}

function run(width,mode) {
  const sub=mkdtempSync(join(fixture,'window-'))
  const src=readFileSync(join(here,'index.html'),'utf8')
  const html=mode==='home'?src:src.replace('<body>','<body data-test="'+mode+'">')
    .replace('</head>','<script defer src="driver.js"></script></head>')
  const file=join(sub,'index.html')
  writeFileSync(file,html,{flag:'wx'})
  for(const k of ['app.js','session.js','style.css'])
    writeFileSync(join(sub,k),readFileSync(join(here,k)),{flag:'wx'})
  writeFileSync(join(sub,'driver.js'),'('+driver.toString()+')();if(parent!==window)parent.postMessage({status:document.body.dataset.result,width:innerWidth},"*")',{flag:'wx'})
  let page=file
  if (mode!=='home') {
    // Desktop window decorations and the minimum headless width vary. Assert the child viewport, not the window.
    page=join(sub,'viewport.html')
    writeFileSync(page,'<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#e1e4df}iframe{display:block;margin:0;border:0}</style><body>'+
      '<script>addEventListener("message",e=>{if(e.source===frames[0]){document.body.dataset.result=e.data.status;document.body.dataset.width=e.data.width}})</script>'+
      '<iframe width="'+width+'" height="864" src="./index.html"></iframe>',{flag:'wx'})
  }
  const args=['--headless=new','--disable-gpu','--no-first-run','--disable-background-networking',
    '--disable-extensions','--disable-breakpad','--disable-sync','--disable-component-update','--disable-pings',
    '--no-default-browser-check','--host-resolver-rules=MAP * ~NOTFOUND','--incognito','--disable-default-apps',
    '--user-data-dir='+join(sub,'profile'),'--window-size='+width+','+(width>500?940:880),
    '--force-device-scale-factor=1','--virtual-time-budget=1000','--dump-dom']
  const img=join(sub,'preview.png')
  if(mode!=='flow')args.push('--screenshot='+img)
  const {stdout,status}=spawnSync(exe,[...args,pathToFileURL(page).href],{cwd:sub,timeout:40000,encoding:'utf8',
    windowsHide:true,env:{SystemRoot:process.env.SystemRoot,TEMP:sub,TMP:sub,LOCALAPPDATA:sub,USERPROFILE:sub,APPDATA:sub},
    maxBuffer:300000,stdio:['ignore','pipe','ignore']})
  assert.equal(status,0)
  if(mode==='home')assert.ok(stdout.includes('data-cmd="start-pair"'))
  else {
    const status=stdout.match(/data-result="([^"]+)"/)?.[1]
    assert.equal(status,'ok')
    assert.equal(Number(stdout.match(/data-width="(\d+)"/)?.[1]),width)
  }
  if(mode!=='flow'){
    const output=join(parent,'preview-'+mode+'-'+width+'-'+basename(fixture)+'.png')
    writeFileSync(output,readFileSync(img),{flag:'wx'})
    console.log('Preview',basename(output))
  }
  console.log('PASS',mode,width)
}
try{
  run(1280,'home')
  run(390,'blind')
  run(390,'flow')
  run(1280,'flow')
}finally{
  assert.ok(dirname(fixture)===parent&&/^public-[a-z0-9]{6}$/i.test(basename(fixture))&&realpathSync(fixture)===fixture)
  rmSync(fixture,{recursive:true,maxRetries:6,retryDelay:250})
}
