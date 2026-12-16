// 自包含试玩页，仅使用本组件和本地外壳，不内嵌通关走法。
import {readFile,writeFile} from 'node:fs/promises'
import {strict as assert} from 'node:assert'
const src=p=>readFile(new URL(p,import.meta.url),'utf8')
const core=await src('../index.mjs')
const adapter=(await src('../adapter.mjs')).split('// 测试用。')[0]
const runtime=(await src('../../../../studio/forge/runtime.mjs')).replace('function controlScheme(','function unusedScheme(')
const style=await src('../../../../studio/forge/player.css')
const code=[core,adapter,runtime].join('\n').replace(/^export /gm,'')
assert.ok(!code.includes('makeDriver'))
function boot(){
  const $=id=>document.getElementById(id)
  let active
  const choices={
    pattern:['路线',{sweep:'深湾负重',switch:'日月配对',pulse:'趁潮取珠'}],
    world:['海域',{ink:'水墨江湾',alpine:'雪岭冰湖',dusk:'红沙海峡',neon:'霓虹夜港'}],
    feel:['手感',{flow:'平顺',snap:'灵敏',weight:'厚重'}],
    difficulty:['难度',{normal:'普通',easy:'简单',hard:'困难'}],
    target:['目标',{3:'3',5:'5',7:'7'}]
  }
  for(const [key,[name,options]] of Object.entries(choices)){
    const label=document.createElement('label'),select=document.createElement('select')
    select.id=key
    for(const [id,value] of Object.entries(options))select.add(new Option(value,id))
    label.append(name,select);$('choices').append(label)
  }
  $('target').value=5
  $('choices').append($('seedField'),$('restart'))
  function mount(){
    const seed=$('seed').valueAsNumber
    if(!Number.isInteger(seed)||seed<1||seed>9999)return
    const config={engine:'expedition',seed}
    for(const key in choices)config[key]=$(key).value
    config.target=Number(config.target)
    active?.destroy()
    active=mountPlayer($('play'),createScene,config,createGestures)
    $('help').textContent=firstStep(config)
    const d=decisionFor(config)
    $('question').textContent=d.prompt
    $('path').textContent=d.move+d.cost
    $('other').textContent=d.alternative
    $('label').textContent=$('pattern').selectedOptions[0].text
  }
  $('choices').onsubmit=e=>{e.preventDefault();mount()}
  mount()
}
const html='<!doctype html><html lang="zh-CN"><head><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">'+
  '<meta http-equiv="Content-Security-Policy" content="default-src \'none\';style-src \'unsafe-inline\';script-src \'unsafe-inline\'">'+
  '<title>潜湾归航 · 远征采集</title><style>'+style+
  '*{box-sizing:border-box}body{margin:0;background:#071827;color:#f3fbfd;font:15px/1.55 system-ui,"Microsoft YaHei",sans-serif}main{max-width:980px;margin:auto;padding:12px 10px}h1{display:flex;align-items:center;gap:14px;font-size:24px;margin:0}#label{font-size:15px;font-weight:600;color:#88e9d6}#help{margin:7px 0 12px}aside{padding:9px 0;margin-top:12px;border-top:1px solid #364657;color:#bdd7de}summary{cursor:pointer;color:#9bf8db}aside p{margin:4px 0}form{display:flex;align-items:end;gap:10px;flex-wrap:wrap;margin-top:10px}form label{display:grid;gap:4px;font-size:13px;color:#a4bfd0}form :is(input,select),#restart{font:inherit;color:#f4fbff;background:#183343;border:1px solid #355269;padding:9px;border-radius:8px}#seed{width:88px}#restart{background:#9ef5db;color:#082135;cursor:pointer;font-size:13px;font-weight:700}small{display:block;margin:12px 0;color:#aac4d4}@media(max-width:570px){main{padding:7px}h1{font-size:19px}body{font-size:13px}.zcpad button{min-width:40px}.zcpad{gap:5px}.zcpad button[data-key=action]{margin-left:0}form{gap:6px}}</style>'+
  '</head><body><main><h1>潜湾归航 <span id=label></span></h1><p id=help></p><div id=play></div>'+
  '<aside><details><summary id=question></summary><p id=path></p><p id=other></p></details></aside>'+
  '<form id=choices><label id=seedField>种子<input type=number id=seed value=42 min=1 max=9999 required></label><button id=restart type=submit>按选择开新局</button></form>'+
  '<small>点贝采集，点灯船等金环合拢，或用方向键和空格。两侧气泉可补氧，缺氧会丢掉本趟收获并扣 4 秒。换局会重置当前进度。</small></main><script>'+
  code+'\n;('+boot.toString()+')()</script></body></html>'
const page=new URL('../evidence/play.html',import.meta.url)
if(process.argv.includes('--record'))await writeFile(page,html,{flag:'wx'})
else assert.equal(await src('../evidence/play.html'),html)
console.log('离线试玩',Buffer.byteLength(html),'bytes')
if(process.argv.includes('--smoke')){
  const {headless}=await import('./edge.mjs')
  const {inflateSync}=await import('node:zlib')
  const probe=()=>{
    const find=q=>document.querySelector(q)
    if(!find('[data-start]'))throw Error('尚未挂载')
    for(const pattern of ['switch','pulse','sweep']){
      find('#pattern').value=pattern
      find('#restart').click()
      if(find('#label').textContent!==find('#pattern').selectedOptions[0].text)throw Error('路线未更新')
      find('[data-start]').click()
      if(!find('.zcplay[data-state=playing]'))throw Error('未启动')
      find('[data-pause]').click()
      if(!find('.zcplay[data-state=paused]'))throw Error('未暂停')
    }
    find('#restart').click()
    const tag=document.createElement('i')
    tag.style.cssText='position:fixed;top:0;left:0;width:3px;height:3px;background:#19ce72'
    document.body.append(tag)
  }
  const png=await headless(html.replace('</body>','<script>('+probe.toString()+')()</script></body>'),1000,1020)
  const chunks=[]
  for(let i=8;i<png.length;){
    const n=png.readUInt32BE(i)
    if(png.toString('ascii',i+4,i+8)==='IDAT')chunks.push(png.subarray(i+8,i+8+n))
    i+=n+12
  }
  const marker=inflateSync(Buffer.concat(chunks)).subarray(1,4).toString('hex')
  assert.equal(marker,'19ce72')
  console.log('Edge 试玩页 3/3 切换、启动、暂停、重开')
}
