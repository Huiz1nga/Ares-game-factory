// Only the browser's local canvas renderer is used. We create an isolated profile inside tests.
import {spawnSync} from 'node:child_process'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join,dirname} from 'node:path'
import {mkdtempSync,readFileSync,realpathSync,rmSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const base=realpathSync(fileURLToPath(new URL('./',import.meta.url)))
const root=mkdtempSync(join(base,'render-'))
const code=readFileSync(new URL('../index.mjs',import.meta.url),'utf8')
const chrome=process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'
function capture(){
  const base={engine:'promise',pattern:'sweep',world:'alpine',feel:'flow',difficulty:'normal',seed:42,target:5}
  const art={}
  for(const [world,keys] of [['dusk',[]],['alpine',['action']],['ink',['right','action']],['neon',['action','right','action']]]){
    const g=createScene({...base,world})
    const canvas=document.createElement('canvas')
    canvas.width=960;canvas.height=540
    for(const key of keys){
      g.step(1/60,{[key]:true})
      for(let j=0;j<44;j++)g.step(1/60,{})
    }
    const s=JSON.stringify(g.snapshot())
    g.draw(canvas.getContext('2d'))
    if(JSON.stringify(g.snapshot())!==s)throw Error('draw mutated state')
    art[world]=canvas.toDataURL().split(',')[1]
    if(world==='ink'||world==='dusk'){
      const small=document.createElement('canvas')
      small.width=352;small.height=198
      const ctx=small.getContext('2d')
      ctx.imageSmoothingQuality='high'
      ctx.drawImage(canvas,0,0,352,198)
      art[world+'-352']=small.toDataURL().split(',')[1]
    }
  }
  document.body.textContent=JSON.stringify(art)
}
try{
  const file=join(root,'paint.html')
  writeFileSync(file,'<!doctype html><meta charset="utf-8"><body><script>'+code.replace('export function','function')+'\n('+capture.toString()+')()</script>')
  const p=spawnSync(chrome,['--headless','--disable-extensions','--no-first-run','--disable-background-networking',
    '--disable-sync','--disable-component-update','--disable-gpu','--no-default-browser-check','--mute-audio',
    '--host-resolver-rules=MAP * ~NOTFOUND','--user-data-dir='+join(root,'profile'),'--dump-dom',pathToFileURL(file).href],
    {encoding:'utf8',cwd:root,env:{...process.env,TMP:root,TEMP:root},windowsHide:true,timeout:35000,maxBuffer:12*1024**2})
  const data=p.stdout?.match(/<body>(\{.*\})<\/body>/)?.[1]
  assert.ok(data,p.error?.message||p.stderr?.slice(-400)||'No renders')
  const pictures=JSON.parse(data),hashes=new Set()
  assert.equal(Object.keys(pictures).length,6)
  for(const [name,b64] of Object.entries(pictures)){
    assert.match(name,/^(ink|alpine|neon|dusk)(-352)?$/)
    const png=Buffer.from(b64,'base64')
    assert.equal(png.readUInt32BE(16),name.endsWith('352')?352:960)
    hashes.add(createHash('sha256').update(png).digest('hex'))
    if(process.argv.includes('--save'))writeFileSync(join(base,'../evidence',name+'.png'),png)
  }
  assert.equal(hashes.size,6)
  console.log('Chrome Canvas 2D · 4 scenes + 2 scaled previews. draw() preserved state.')
}finally{
  assert.equal(dirname(realpathSync(root)),base)
  rmSync(root,{recursive:true,maxRetries:3,retryDelay:200})
}
