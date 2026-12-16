// Cross-check actual Windows browser downloads against the narrowly supported
// payloads. No Swift, WKWebView, simulator, signing or native claim here.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {dirname,join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..')
const out=join(root,'.local/p19',process.argv[2]||'phone-e')
const gallery=join(root,'.local/p19',process.argv[3]||'show-e')
mkdirSync(out,{recursive:true})
const media=join(root,'ios-lab/Pocket/Media')
const catalog=JSON.parse(read(join(media,'Catalog.json')))
const hash=b=>createHash('sha256').update(b).digest('hex')
const tag='<script type="application/json" id="zc-config">'
const fields='difficulty,engine,feel,pattern,seed,target,world'
const numbered=c=>catalog.find(item=>['engine','pattern','seed','difficulty'].every(k=>item.config[k]===c[k]))?.id
function match(c,id){
  if(!c||!numbered(c)||numbered(c)!==id)return 'not-this-game-or-rule'
  if(Object.keys(c).sort().join(',')!==fields)return 'web-only-extras'
  if(![3,5,7].includes(c.target)||!['alpine','neon','ink','dusk'].includes(c.world)||!['flow','weight','snap'].includes(c.feel))return 'out-of-range'
  return 'candidate'
}
function parse(text){
  assert(Buffer.byteLength(text)<4194305)
  const parts=text.split(tag);assert.equal(parts.length,2)
  const block=parts[1].split('</script>')[0]
  assert(Buffer.byteLength(block)<4097&&!block.match(/[<\\]/))
  assert.equal((block.match(/:/g)||[]).length,7)
  return JSON.parse(block)
}
const safeName=(id,tag)=>String(id).padStart(3,'0')+'-'+tag
const errors=[],requests=[],runs=[],attempts=[],round18=[],blocked=[],native=read(join(root,'ios-lab/Pocket/Source/Recipe.swift'),'utf8')
const browser=await chromium.launch({headless:true,executablePath:process.env.GAME_CHROME})
async function open(url){
  const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,offline:true,acceptDownloads:true})
  p.setDefaultTimeout(8200)
  await p.route(/^https?:/i,r=>{requests.push('outbound');return r.abort()})
  p.on('pageerror',e=>errors.push(e.message.slice(0,90)))
  await p.goto(pathToFileURL(url).href)
  await p.locator('#game .zcplay').waitFor()
  return p
}
async function getExport(p,name){
  const [download]=await Promise.all([p.waitForEvent('download'),p.locator('#download').tap()])
  const url=join(out,name+'.html')
  await download.saveAs(url)
  return {url,html:read(url,'utf8')}
}
try{
  for(const {id,config:c,htmlSHA256:sha} of catalog){
    assert(native.includes('case ("'+c.engine+'", '+c.seed+', "'+c.pattern+'", "'+c.difficulty+'"): return '+id))
    let origin=join(media,'clip-'+id+'.html'),src=read(origin,'utf8')
    assert.equal(hash(src),sha)
    assert.deepEqual(parse(src),c)
    const last=JSON.parse(read(join(root,'output/交付/第18轮/手机交接',safeName(id,'after')+'.json')))
    round18.push({id,verdict:match(last,id)})
    assert.equal(match(last,id),'candidate')
    let before=c
    for(const [target,world,feel]of [[3,'dusk','weight'],[7,'neon','snap']]){
      const p=await open(origin),name=safeName(id,String(target))
      try{
        assert.deepEqual(JSON.parse(await p.locator('#zc-config').textContent()),before)
        await p.locator('#targets [data-target="'+target+'"]').tap()
        await p.locator('select[data-change=world]').selectOption(world)
        await p.locator('select[data-change=feel]').selectOption(feel)
        const now=await getExport(p,name),parsed=parse(now.html)
        const expected={...before,target,world,feel}
        assert.deepEqual(parsed,expected)
        assert.equal(match(parsed,id),'candidate')
        write(join(out,name+'.json'),JSON.stringify(parsed,null,2)+'\n')
        const label=await p.locator('#target-caption').innerText()
        assert(label.includes(String(target)))
        if(id===89){
          await p.locator('#targets').evaluate(e=>e.scrollIntoView({block:'center'}))
          await p.screenshot({type:'jpeg',quality:89,path:join(out,name+'.jpg')})
        }
        const sorted=JSON.stringify(parsed,Object.keys(parsed).sort())
        const rebuilt=src.replace(tag+src.split(tag)[1].split('</script>')[0],tag+sorted)
        assert.deepEqual(parse(rebuilt),parsed)
        origin=join(out,name+'-regenerated.html');write(origin,rebuilt)
        const q=await open(origin)
        try{
          assert.equal(await q.locator('#target-caption').innerText(),label)
          assert.equal(await q.locator('select[data-change=feel]').inputValue(),feel)
          assert.equal(await q.locator('select[data-change=world]').inputValue(),world)
          assert.equal(await q.locator('#game canvas').count(),1)
        }finally{await q.close()}
        runs.push({id,before,after:parsed,visible:label,file:hash(now.html),rebuilt:hash(rebuilt),reopened:true})
        before=parsed
        const mode=c.difficulty==='hard'?'normal':'hard'
        await p.locator('select[data-change=difficulty]').selectOption(mode)
        const other=await getExport(p,name+'-web')
        const web=parse(other.html)
        assert.equal(web.difficulty,mode)
        assert.notEqual(match(web,id),'candidate')
        blocked.push({id,target,reason:match(web,id)})
      }finally{await p.close()}
    }
    console.log('opened two generations, two more web-only',id)
  }
  // Inventory new production samples by rule, without executing them on the native device.
  const proof=JSON.parse(read(join(gallery,'audit.json')))
  for(const item of proof.launch){
    const html=read(join(gallery,item.id+'-gallery.html'),'utf8')
    const c=JSON.parse(html.split(tag)[1].split('</script>')[0])
    const id=numbered(c)
    attempts.push({name:item.id,config:c,possible:id||null,verdict:match(c,id)})
  }
  const other=JSON.parse(read(join(root,'.local/p19/friend-juice-alpine.json')))
  attempts.push({name:'friend-juice-alpine',config:other,verdict:match(other,89)})
  assert.equal(attempts.length,10)
  assert.equal(runs.length,8);assert.equal(blocked.length,8)
  assert.deepEqual(requests,[]);assert.deepEqual(errors,[])
  const accepted=attempts.filter(x=>x.verdict==='candidate').length
  const report={probe:'browser files + catalogue rules only',nativeBuilt:false,nativeRun:false,person:false,round18,runs,blocked,attempts,accepted,requests,errors}
  write(join(out,'check.json'),JSON.stringify(report,null,2)+'\n')
  console.log('confirmed downloaded and regenerated browser variants',runs.length,'changed rules retained on web',blocked.length,'compatible settings from new samples',accepted,'of',attempts.length)
}finally{await browser.close()}
