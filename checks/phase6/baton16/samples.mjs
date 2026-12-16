// Three self-contained intervention samples. Only normalized command tapes travel.
// Always recreate each game through the production compiler.
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
import {makePortable} from '../../../studio/highlights/portable/index.mjs'
import {lookup} from '../../../studio/highlights/model.mjs'
import {batonKit} from '../../../studio/highlights/portable/baton.mjs'
import {clipCommands} from '../../../studio/highlights/portable/cuts.mjs'
import {factory} from '../../phase5c/playback.mjs'
import {makeMarketHTML} from '../../../studio/orchard/market16/page.mjs'
const kit=batonKit(),dir=resolve(process.env.ZC_SAMPLE_DIR||'.local/p16/单局试玩')
const read=async x=>JSON.parse(await readFile(new URL('../'+x+'/sample.json',import.meta.url),'utf8'))
const a=await read('challenge16'),b=await read('traverse-relay16'),proof=[]
const hash=data=>createHash('sha256').update(data).digest('hex')
await mkdir(dir,{recursive:true})
for(const [id,file,tape]of [
  ['clip-89','01-果汁作坊-两杯果汁先交单还是补货.html',[...a.source,...a.keys]],
  ['clip-90','02-雪峰巡灯-冲刺还是停稳.html',b.runs],
  ['clip-91','03-夜城追光-只剩一心.html',null]
]){
  const {config:c,recipe}=lookup.get(id),create=await factory(c)
  const baseline=kit.seal(create,c,tape||clipCommands(id,kit.tag(c)))
  const point=tape?baseline:kit.earlier(create,c,baseline)
  const check=kit.open(create,c,point)
  assert(check&&check.s.status==='playing')
  const {html,filename}=await makePortable(recipe,undefined,{point})
  assert(!html.includes('<script src=')&&!html.includes('https://')&&!html.includes('http://'))
  const body=JSON.parse(html.match(/id="zc-baton">([^<]+)<\/script>/)[1])
  assert.deepEqual(body,point)
  await writeFile(join(dir,file),html)
  proof.push({id,file,filename,step:check.count,score:check.s.score,pointBytes:Buffer.byteLength(JSON.stringify(body)),bytes:Buffer.byteLength(html),sha256:hash(html)})
}
const html=makeMarketHTML(),file='04-橘子山果铺-涨价还卖得掉吗.html'
assert.equal(html,await readFile('studio/orchard/market16/index.html','utf8'))
await writeFile(join(dir,file),html)
proof.push({file,bytes:Buffer.byteLength(html),sha256:hash(html),separateExperiment:true})
await writeFile(join(dir,'先试哪一局.txt'),'\uFEFF'+[
  '造场出品 · 接力试玩　｜　内部演练，非真人或在线对战',
  '请用电脑上的 Edge 或 Chrome 打开 HTML。每份可以单独复制，断网也能玩。',
  '',
  '01　两杯果汁　｜　先看库存和金币。点左再点确认，记下结果。回到接力点，改成右再确认，看看还剩几杯果汁。',
  '02　雪峰巡灯　｜　先按住右约一秒，松开，等灯亮。回到接力点，向右同时按空格冲刺，再试试。冲过了可向左补救。',
  '03　夜城追光　｜　点任意方向或接手按钮就开始计时。先向上，再点闪避，到顶边往左冲。测试版本比原片提早了 0.2 秒。',
  '04　橘子山果铺　｜　独立定价小样。开店时加两币，第二轮改回原价。打烊后，试算另一档价格，看看少卖几单。',
  '',
  '前三局均可从头玩。改动一项设置会重新开局。要给下个人留不同的局面，请自己玩几步，点“留给朋友这一步”，再点“导出接力版”。',
  '只有你主动留的一步会随文件转交。普通下载不会转发收到的动作。接力仅记录游戏内的方向和动作，不含账号、按键原文或胜负存档。'
].join('\r\n'))
await writeFile(resolve(dir,'../samples.json'),JSON.stringify({humanEvidence:false,proof},null,2)+'\n')
console.log(proof.map(p=>[p.id||'market',p.step,p.pointBytes,p.sha256.slice(0,10)]))
