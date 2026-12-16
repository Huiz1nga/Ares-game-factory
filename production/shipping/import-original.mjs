// Read the signed-off local delivery. Never write back to the original release.
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
const read = path => readFileSync(new URL(path, import.meta.url))
const asText = bytes => bytes.toString('utf8').replaceAll('\r\n','\n').trim()
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const path = '../../output/交付/第19轮/朋友接力/'
const html = read(path + '02-雪山果汁铺从头开局.html')
const settings = read(path + '03-雪山果汁铺设置.json')
assert.equal(sha(html),'03259922c63daab971a6f2ea89034807e03138e625bed81d2d666696af4e89a5')
assert.equal(sha(settings),'1aac0687ac01fb82820fc12e35ea45e09bab17686f3c590b9dd0601a1004e129')
const extract = text => [...text.matchAll(/data:text\/javascript;base64,([A-Za-z0-9+/=]+)/g)]
  .map(match => asText(Buffer.from(match[1], 'base64')))
const embedded = extract(extract(asText(html))[0])
const engine = asText(read('../forge/workshop/index.mjs'))
const art = asText(read('../../studio/forge/finish.mjs'))
assert(embedded.includes(engine) && embedded.includes(art), '新版工坊或美术与第 19 轮不符，需人工复核')
assert.deepEqual(JSON.parse(asText(html).split('id="zc-config">')[1].split('</script>')[0]), JSON.parse(settings))
const part = (str, a, b) => {
  const start = str.indexOf(a), end = str.indexOf(b, start + a.length)
  assert(start >= 0 && end > start, '源文件结构变更，需要复核')
  return str.slice(start, end).trimEnd()
}
const boundary = '  // 背景、建筑和道具'
const rules = part(engine, '// 风车集', boundary).replace('function createScene(', 'function createRules(')
  + '\n  // 仅提供画面需要的快照副本，渲染端不能写入本局账本。\n'
  + '  function frame(){return {...snapshot(),at:s.at,bonus:s.bonus,invested:s.invested,names:[...names],pads:[...pads]}}\n'
  + '  return {step,snapshot,reset,frame}\n}'
const paint = [
  '// 第 19 轮内嵌工坊画面、雪山远景与调色。只读取规则快照。',
  'function createPainter(config,rules){',
  '  const {world,seed,pattern,engine,look}=config',
  '  const {min,max,sin,cos,PI,floor,ceil}=Math, tau=2*PI',
  "  const orchard=pattern==='pulse',shop=pattern==='switch',base=pattern==='sweep'",
  '  let s=rules.frame()',
  '  const {names,pads,travel,recipe}=s,price=s.upgrade.price',
  '  const levelMax=()=>s.level===s.maxLevel,rawLimit=()=>s.rawLimit,goodLimit=()=>s.goodLimit',
  '  const restock=()=>s.restock,crop=()=>s.crop,upgradeName=()=>s.upgrade.name',
  '  const order=()=>s.order,blocked=i=>!s.available[i],recommend=()=>s.recommended',
  part(engine,'  function roll(i)', '  let s\n'),
  part(engine,boundary,'  return {step,draw,snapshot,reset}'),
  '  const vista=worldLayer(config),brush=brushes(look,engine),guard=protect(config,rules.snapshot)',
  '  return ctx=>{',
  '    s=rules.frame()',
  '    vista.drawScene(ctx,{draw},s.time)',
  '    guard?.capture(ctx);brush(ctx,s.time);guard?.finish(ctx)',
  '  }',
  '}',
  part(art, 'function brushes(', '// Embedded from vista/'),
  part(art, 'function worldLayer(', '// A close foreground'),
  part(art, 'function protect(', 'const secondary='),
].join('\n')
const files = {'config.json':asText(settings),'src/rules.mjs':rules,'render.js':paint}
for (const [name, source] of Object.entries(files)) {
  const url = new URL('./sample/' + name, import.meta.url)
  // Re-running the importer checks local changes instead of discarding them.
  try { writeFileSync(url, source+'\n', {flag:'wx'}) }
  catch (e) { if(e.code!=='EEXIST')throw e; assert.equal(asText(readFileSync(url)),source,name+' 已变更') }
}
console.log('第 19 轮 HTML 和设置散列一致，内嵌工坊与美术模块和工作树逐字一致。')
