import {readFileSync,writeFileSync,existsSync,realpathSync,mkdtempSync,rmSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join,dirname} from 'node:path'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {entries} from './scenes.mjs'

const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const json=name=>JSON.parse(read(name+'.json'))
const digest=x=>createHash('sha256').update(x).digest('hex')
const source=json('matrix').source
const data=json('tapes'),extras=json('counterexamples')
for(const [k,t] of Object.entries(json('pairs').examples))if(t.format)data[t.config.engine+'.'+t.config.pattern].slow=t
for(const [k,t] of Object.entries(extras)){
  const suffix=k.split('.')
  const label=t.config.engine==='story'?
    (k.includes('recover')?'偏向同伴后两边都有风险':k.includes('noSafe')?'固定选左后两边都有风险':'固定选左时灯油不足'):
    '晚跳 '+Number(suffix[1].replace('late',''))+' 帧 · '+({flow:'平顺',weight:'厚重',snap:'灵敏'})[suffix[2]]
  data[t.config.engine+'.'+t.config.pattern][label]=t
}
function engineFile(key){
  const original=read('../../../production/'+key+'/index.mjs')
  assert.equal(digest(original),source[key],key+' 来源已经变化，请先复核对应版本')
  return original.replace(/^export function /gm,'function ')
}
function moduleSource(file){
  return read(file).replace(/^import [^\r\n]+/gm,'').replace(/^export \{[^\r\n]+/gm,'').replace(/^export /gm,'')
}
const js=[
  ...entries.map(pair=>{
    const name=pair.split('.')[0]
    return 'const '+name+'=(()=>{\n'+engineFile('forge/'+name)+'\nreturn createScene\n})()'
  }),
  engineFile('variants/budget'),engineFile('variants/consequence'),
  moduleSource('driver.mjs'),moduleSource('index.mjs'),moduleSource('scenes.mjs')
].join('\n;\n')
assert.doesNotMatch(js,/^\s*(?:import|export)\b|<\/script/i)
const page=read('viewer.template').replace('/* SOURCE */',()=>js).replace('/* CASES */{}',()=>JSON.stringify(data))
const tapes=Object.values(data).flatMap(x=>Object.values(x))
const passed=tapes.filter(t=>t.result.status==='won').length
const base=realpathSync(fileURLToPath(new URL('./',import.meta.url)))
const name=join(base,'replay.html')
const save=process.argv.includes('--save')
if(save)writeFileSync(name,page,{flag:'wx'})
else assert.equal(digest(readFileSync(name)),digest(page),'单文件与验证的公开模块不一致')
const exe=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p=>existsSync(p))
if(!exe)throw Error('未找到本机 Chrome 或 Edge，请设置 CHROME')
const dir=mkdtempSync(join(base,'profile-'))
assert.equal(dirname(realpathSync(dir)),base)
try{
  const args=['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
    '--disable-default-apps','--disable-background-networking','--disable-sync','--disable-extensions',
    '--disable-component-update','--host-resolver-rules=MAP * ~NOTFOUND','--user-data-dir='+dir,
    '--window-size=1100,950']
  const run=(flag,file=name)=>{
    const r=spawnSync(exe,[...args,flag,pathToFileURL(file).href],{cwd:dir,windowsHide:true,timeout:60000,
      encoding:'utf8',maxBuffer:8*1024*1024,env:{...process.env,TEMP:dir,TMP:dir}})
    if(r.error)throw r.error
    assert.equal(r.status,0,r.stderr.slice(-200))
    return r.stdout
  }
  const out=run('--dump-dom')
  const summary=out.match(/<span id="verified">([^<]+)/)?.[1]
  console.log('单文件',digest(page),summary)
  assert.ok(out.includes('data-checked="'+tapes.length+'"')&&out.includes('data-wins="'+passed+'"'),summary)
  // 在隔离目录内另建测试页，通过页面真实控件进行同步交互，无需服务器或调试端口。
  const testFile=join(dir,'controls.html')
  const probe=`
  let checked=0
  function click(id){$(id).click()}
  function select(id,key){$(id).value=key;$(id).dispatchEvent(new Event('change'))}
  for(const name of options){
    select('scene',name)
    for(const key of Object.keys(data[name])){
      select('case',key)
      click('play');click('play')
      if(running||at!==0)throw Error('暂停')
      click('issue')
      if(at<=0)throw Error('关键帧')
      click('end')
      if(at!==tape.ticks||$('stats').dataset.value!==tape.result.status)throw Error('末帧')
      select('mode','off')
      if(at!==tape.ticks||scene.snapshot().budget||scene.snapshot().consequence)throw Error('关挑战')
      if(tape.result.base&&$('stats').dataset.value!==tape.result.base)throw Error('普通版状态')
      $('scrub').value=10;$('scrub').dispatchEvent(new Event('input'))
      select('mode','on')
      if(at!==10)throw Error('拖动跳转')
      click('first')
      if(at!==0||scene.snapshot().score!==0)throw Error('开局')
      checked++
    }
  }
  document.body.dataset.controls=checked
  `
  writeFileSync(testFile,page.replace('</script>',()=>probe+'</script>'),{flag:'wx'})
  const ui=run('--dump-dom',testFile)
  assert.ok(ui.includes('data-controls="'+tapes.length+'"'),'普通与挑战回放切换未通过')
  console.log('控件切换与回看',tapes.length)
  if(save){
    const dest=join(base,'preview.png')
    assert.ok(!existsSync(dest))
    run('--screenshot='+dest)
    assert.ok(readFileSync(dest).length>5000)
  }
}finally{
  assert.equal(dirname(realpathSync(dir)),base)
  rmSync(dir,{recursive:true,maxRetries:5})
}
