// 全部为合成设计单。仅在本次随机测试目录下生成并清理文件。
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {createRequire} from 'node:module'
import {mkdtemp,readFile,writeFile,readdir,rmdir,unlink} from 'node:fs/promises'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join} from 'node:path'
import {chooseGame} from '../../choice.mjs'
import {createVersion,editVersion} from '../../deck/delivery.mjs'
import {sha} from '../input.mjs'

const here=fileURLToPath(new URL('.',import.meta.url))
const tool=join(here,'../harness.mjs')
const grid=join(here,'../examples/edition-grid.json')
const cli=(args,input)=>spawnSync(process.execPath,[tool,...args],{input,encoding:'utf8',windowsHide:true})
const original={text:'我还没想好，选航道控速度穿过三个光环，或者组牌送三件快递。先做其中一个，薄荷绿，允许重选一次。',picks:[]}
const route=chooseGame(original,'route')
const cards=chooseGame(original,'deck')
const prototype=(engine,palette,target)=>({engine,params:{palette,target,forgiving:true,pace:'calm'}})
const standard={format:'zaochang/reference-brief/1',picks:[],references:[],sourceCount:0}
const samples={
  grid:JSON.parse(await readFile(grid)),
  garden:{...standard,intent:'按订单采摘水果，手动发货，完成5笔订单。',prototype:prototype('garden','dusk',7)},
  route:{...standard,original,choice:'route',intent:route.input.text,prototype:prototype('route','mint',3)},
  deck:{format:'zaochang/deck-brief/1',original,choice:'deck',
    version:editVersion(createVersion(cards.input),{forgiving:false})}
}
async function temp(t) {
  const dir=await mkdtemp(join(here,'build-'))
  t.after(async()=>{
    for(const name of await readdir(dir))await unlink(join(dir,name))
    await rmdir(dir)
  })
  return dir
}
function success(result){
  assert.equal(result.status,0,result.stderr)
  return JSON.parse(result.stdout)
}

async function offline(browser,engine,path,target) {
  const page=await browser.newPage({offline:true})
  page.setDefaultTimeout(12000)
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('外部请求')})
  await page.goto(pathToFileURL(path).href)
  const keys={grid:['up','up'],garden:['berry','pear','ship'],route:['left'],deck:['near','card2','send']}
  const score=page.locator(engine==='deck'?'.zd-hud':'.zcp-score')
  const selector=engine==='deck'?'data-act':'data-zc-action'
  for(const key of keys[engine])await page.click('['+selector+'="'+key+'"]')
  await score.filter({hasText:new RegExp('1\\s*/\\s*'+target)}).waitFor()
  await page.locator('['+selector+'="reset"]').first().click()
  await score.filter({hasText:new RegExp('0\\s*/\\s*'+target)}).waitFor()
  assert.deepEqual(errors,[])
  await page.context().close()
}

test('build 文件和管道入口覆盖四类，产物与 edition 摘要一致，不输出原稿',async t=>{
  const dir=await temp(t)
  let browser
  if(process.env.ZC_OFFLINE_BUILD==='1'){
    process.env.TMP=process.env.TEMP=dir
    const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
    browser=await chromium.launch({channel:'msedge',headless:true})
  }
  try{
    for(const [engine,doc] of Object.entries(samples)){
      const path=join(dir,engine+' 实选版.html')
      const input=JSON.stringify(doc)
      const checked=success(cli(['edition','-','--atlas'],input))
      const made=success(cli(['build',engine==='grid'?grid:'-','--atlas','--out',path],input))
      const html=await readFile(path)
      assert.equal(made.operation,'build')
      assert.equal(made.config.engine,engine)
      assert.deepEqual(made.config,checked.config)
      assert.deepEqual(made.standalone,checked.standalone)
      assert.deepEqual(made.output,{verified:true,bytes:html.length,sha256:sha(html)})
      assert.equal(made.output.bytes,checked.standalone.bytes)
      assert.equal(made.output.sha256,checked.standalone.sha256)
      assert.equal(made.humanEvidence,false)
      assert.equal(made.version,engine==='deck'?'v2':null)
      for(const term of [doc.intent,doc.note,doc.original?.text,doc.version?.draft.text].filter(Boolean)){
        assert.ok(!html.includes(term) && !JSON.stringify(made).includes(term))
      }
      assert.match(html.toString(),/^<!doctype html>/i)
      if(browser)await offline(browser,engine,path,made.config.params.target)
      t.diagnostic(engine+' '+html.length+' '+sha(html)+(browser?' 断网 0→1→0':''))
    }
  }finally{await browser?.close()}
})

test('build 不覆盖已有文件，未确认、篡改、超范围与非法输出路径不落盘',async t=>{
  const dir=await temp(t)
  const target=join(dir,'拒绝.html'),kept=join(dir,'已有.html')
  await writeFile(kept,'原有内容',{flag:'wx'})
  const args=path=>['build','-','--atlas','--out',path]
  const bad=structuredClone(samples.deck)
  bad.version.params.target=7
  for(const [flags,data=samples.grid] of [
    [args(kept)],[args(target),bad],[args(target),{...samples.route,choice:null}],
    [args(target),{...samples.deck,original:{...original,text:original.text+'必须联机。'}}],
    [args(target),{...samples.grid,intent:'走格子，必须目标3个'}],
    [args(target),{format:'zaochang/intent-only/1'}], [args(join(dir,'文件.txt'))],
    [args('https://example.invalid/test.html')],[args('//invalid/share/test.html')],
    [args(join(dir,'已有.html:流.html'))],[args('-')],[['build','-','--atlas']],
    [['build','-','--out',target]],[args(target).concat(['--out',target])]
  ]){
    const result=cli(flags,JSON.stringify(data))
    assert.notEqual(result.status,0)
    assert.equal(result.stdout,'')
    assert.ok(JSON.parse(result.stderr).error)
  }
  assert.deepEqual(await readdir(dir),['已有.html'])
  assert.equal(await readFile(kept,'utf8'),'原有内容')
})
