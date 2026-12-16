// Explicitly copy only production media in the approved manifests and playable HTMLs.
// The workshop and feed keep their real browser entry points, not an imitation gallery.
import {readFile,writeFile,mkdir,readdir,stat} from 'node:fs/promises'
import {dirname,resolve,posix} from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {makePage as makeLunchPage} from '../../studio/orchard/queue-trial/package.mjs'
import {makeDecisionHTML} from '../../studio/orchard/decision17/page.mjs'
import {makeMarketHTML} from '../../studio/orchard/market16/page.mjs'
import {buildPassAlong} from '../../studio/orchard/pass-along/index.mjs'
import {shorts} from '../phase5d/shorts.mjs'
import {feed,signature} from '../../studio/highlights/model.mjs'
import {makePortable} from '../../studio/highlights/portable/index.mjs'
import {samples} from '../../studio/highlights/tasting/launch.mjs'
import {stories,readPairs} from '../../studio/highlights/story-bank.mjs'
import {buildKit,buildDiscovery,kitPath} from './standalone.mjs'
import {makeShow} from '../phase6/relay20/show.mjs'

export const out=resolve(process.env.ZC_RELEASE_DIR||'.local/releases','造场-离线创作套件')
const dir='studio/highlights/'
const sha=data=>createHash('sha256').update(data).digest('hex')
const raw=f=>readFile(dir+f,'utf8')
const read=async f=>JSON.parse(await raw(f))
export async function makeCollection(){
  const stats=new Map(),timelines={},meta=new Map()
  const keep=async(file,bytes,want)=>{
    const name=posix.normalize(file)
    assert(!name.startsWith('.')&&!posix.isAbsolute(name)&&!name.includes('\\')&&!name.includes(':'))
    assert(!stats.has(name),name)
    const digest=sha(bytes)
    if(want)assert.equal(digest,want,name)
    const target=resolve(out,name)
    await mkdir(dirname(target),{recursive:true})
    await writeFile(target,bytes)
    stats.set(name,digest)
  }
  async function copy(file,want){
    assert(/^[a-zA-Z0-9./_-]+$/.test(file)&&!file.includes('..')&&!file.startsWith('/'),file)
    const bytes=await readFile(dir+file)
    return keep(file,bytes,want)
  }
  const captions=['造场出品　 /　 从视频里接着玩','解压整个文件夹，用桌面浏览器打开 index.html。','']
  for(const base of new Set(feed.map(p=>p.base))){
    timelines[base]=await read(base+'timeline.json')
    meta.set(base,(await read(base+'reels/metadata.json')).clips)
  }
  await mkdir(out,{recursive:true})
  for(const row of feed){
    const {id,base,recipe}=row, clip=meta.get(base).find(x=>x.id===id)
    const trace=timelines[base][id]
    assert.ok(clip&&trace)
    assert.deepEqual(clip.ids,recipe.ids)
    assert.deepEqual(trace.ids,recipe.ids)
    assert.equal(trace.sig,signature(recipe),id)
    for(const ext of ['mp4','jpg']){
      const name=id+'.'+ext
      await copy(base+'reels/'+name,clip.media[name].sha256)
    }
    const pack=await makePortable(recipe)
    await keep('play/'+id+'.html',pack.html)
    captions.push(id+'　 /　 '+row.channel.name+'　 /　 '+row.title,row.caption,row.challenge,'')
  }
  const pairs=await readPairs(read)
  assert.equal(pairs.length,stories.length)
  for(const item of stories){
    const row=pairs.find(r=>r.id===item.id)
    assert.ok(row&&feed.some(p=>p.id===row.id))
    for(const side of [item.a,item.b])for(const file of [side.video,side.poster]){
      await copy(file,row.media[posix.basename(file)].sha256)
    }
  }
  const cuts=pairs.map(({id,frame,seconds})=>({id,frame,seconds}))
  const gallery=await raw('tasting/index.html')
  const experiments=JSON.parse(gallery.match(/id="pairs">(.*?)<\/script>/s)[1])
  assert.equal(experiments.length*2,samples.size)
  for(const {a,b} of experiments)for(const item of [a,b]){
    assert.equal(signature(item.recipeData),signature(samples.get(item.sample)))
    for(const file of [item.video,item.poster,item.game,item.recipe])await copy('tasting/'+file)
  }
  const player=(await raw('tasting/player.js'))
    .replace("const served=location.protocol==='http:'||location.protocol==='https:'","const served=true")
    .replace("back.href='/studio/highlights/'","back.href='../index.html'")
    .replace("action.href='/studio/forge/?sample='","action.href='../editor.html?sample='")
  assert(!player.includes('/studio/'))
  await keep('tasting/index.html',gallery)
  await keep('tasting/player.js',player)
  await copy('tasting/tasting.css')
  const reels=await shorts()
  for(const file of reels.files)await copy(file)
  await keep('实机文案.txt','\uFEFF'+captions.join('\r\n'))
  const workbench='research/opensource/workbench/'
  const index=JSON.parse(await readFile(workbench+'manifest.json','utf8'))
  for(const item of index.normal){
    const rel=posix.normalize(workbench+item)
    assert(/^research\/opensource\/[a-z-]+\/(?:play\/)?[a-z-]+\.html$/.test(rel),rel)
    const info=index.files.find(x=>x.file===item)
    if(item!=='index.html')assert.match(info?.sha256,/^[0-9a-f]{64}$/)
    await keep(rel,await readFile(rel),info?.sha256)
  }
  const orchard=await buildPassAlong({target:3,difficulty:'easy'})
  await keep('orchard/index.html',orchard.html)
  const lunch=makeLunchPage(2,await readFile('studio/orchard/queue-trial/style.css','utf8'))
  assert.equal(lunch,await readFile('studio/orchard/queue-trial/橘子山午市.html','utf8'))
  await keep('orchard/lunch.html',lunch)
  const market=makeMarketHTML()
  assert.equal(market,await readFile('studio/orchard/market16/index.html','utf8'))
  await keep('orchard/market.html',market)
  const quote=makeDecisionHTML()
  assert.equal(quote,await readFile('studio/orchard/decision17/index.html','utf8'))
  await keep('orchard/quote.html',quote)
  const labs=[
    ['orchard/returning.html','studio/orchard/two-shifts18/index.html'],
    ['practice/travel.html','studio/forge/practice18/travel.html'],
    ['practice/survival.html','studio/forge/practice18/survival.html'],
    ['practice/ferry.html','research/opensource/choices18/index.html']
  ]
  for(const [name,source] of labs)await keep(name,await readFile(source))
  const stand=await buildKit(kitPath)
  const show=await makeShow(resolve(kitPath,'..'),kitPath)
  await keep('choose.html',show.gallery)
  const editor=await buildKit(resolve(out,'editor.html'),{gallery:true})
  const home=await buildDiscovery(resolve(out,'index.html'),{timelines,cuts})
  stats.set('editor.html',editor.sha256)
  stats.set('index.html',home.sha256)
  const guide=[
    '造场  /  离线创作套件','',
    '解压整个文件夹。请用桌面版 Edge 或 Chrome 打开 index.html，别在压缩包预览中打开。',
    '换你选　打开 choose.html 看 '+show.summary.sources.length+' 段团队实机。先试一个选择，再试另一边。可在选择前接手，自己玩或留给朋友。默认只分享已附上的接力点。',
    '传这一刻　发现页暂停后点“从这儿接手”。有有效操作的局面可点“带走这一刻”。“推荐起点”会另开团队预设局面。收到片段后可以拖动进度条，再从片中接手。',
    '看一局　发现页有 '+feed.length+' 个实机片段。等到你想加入的时候，点“从这儿接手”。',
    '试改法　每条实机片段各有两个改法。挑一个，新游戏保留三款参考，只改一项。打开后可以接着调整。',
    '改一局　点“做我的版本”带着三款参考进入工作台。每次改动都重新开局，撤销可恢复配方。',
    '选一局　打开 shorts/index.html，竖屏精选共 '+reels.episodes+' 集、'+reels.rounds+' 局。选一局点“接手”，或从 A、B 两版里挑一份改。',
    '自己做　打开 editor.html，点“只挑三款”，从 '+stand.titles.toLocaleString('en-US')+' 款里选喜欢的作品。可先固定任一款的玩法来源，再比较另外两款。确认后才改稿。',
    '接回改版　朋友用“下载我的版本”存下分享版。打开 editor.html，点“打开朋友的版本”，选择分享版 HTML 或本局设置 JSON。可先单独改，再点“用三款改版”。确认后另开一份，原稿保留。三款灵感由你确认，不推测朋友的原始参考。设置 JSON 与副本均从头开局。要传进度请另存带接力点的 HTML。',
    '试手感　从工作台选第三项。部分有操作说明的作品可与本局做同键对照。这里测本局响应，不能推算原作参数。',
    '试后果　打开 orchard/returning.html 看前一天的定价、practice/travel.html 对照同一时刻松手、practice/survival.html 改一次闪避、practice/ferry.html 看同样的船电为什么不能走同一条路。这四项为独立实验。',
    '找片段　点“找片”输入片号 041 找到小城，或输入 089 找到果汁作坊。片号和播放顺序是两回事。',
    '做对照　从片段进工作台，目标改到 7，勾选附上目标对照再导出。朋友能切换试玩，改了画面后可以勾选附上改动说明。默认不带上次的说明。',
    '留一步　工作台试玩区可以附上片中的一步，或从头玩，在前 60 秒内留一步。点“导出接力版”，朋友断网也能接手或从头玩。只记局内方向和动作，改设置或再次下载不会转发收到的记录。',
    '试抉择　打开 orchard/quote.html，先卖一杯。改掉第一口价，看下一笔订单怎么变。',
    '试定价　打开 orchard/market.html，每三步可重新定价，查看每位客人的预算，打烊后能只改一个报价对账。',
    '试午市　打开 orchard/lunch.html，先出餐还是先备货？九步打烊后能交换两步试算，也能改运输速度、另存新版本。独立经营试作。',
    '开果园　打开 orchard/index.html，采果、榨汁、交付。能重新选择目标与难度，另存一份可供朋友再次修改的单文件。',
    '换手玩　在“对比玩法”里打开动作目录，搜索“接力”，可选踩盘、交灯或轮流划桨。两人共用一台设备。',
    '分工固定　选“按分工挑选”或“全库盲抽”。参考不足时保留三款，按提示指定缺少的特征。',
    '对照看　tasting/index.html 可左右比较 '+experiments.length+' 组短片。发现页另有 '+cuts.length+' 个选择分岔，能从同一刻自己尝试。',
    '试玩法　工作台点「玩法实验室」，在 '+index.entries.length+' 个独立实验里比较改变一个选择会怎样。实验不会自动改写你的游戏。',
    '送朋友　从工作台导出可改分享版，或单独发送 play 文件夹内按编号命名的 HTML。接收人可再改版和下载。','',
    '草稿只保存在当前浏览器，文件存储行为因浏览器而异。换设备或发给同事继续编辑，请先点“存配方”，到工作台“导入配方”。',
    '离线包收录中文或英文作品名与参考线索，不含第三方封面或素材。打开资料来源链接需要联网。',
    '精选由团队用造场原创网页游戏的真实按键回放录制，栏目不代表外部作者。演练结果不代表真人评价。',
    '所有玩法均为局部特征试作。标为“联想”或“由你改编”的部分需作者自行确认，不能视作原作体验。'
  ]
  await keep('请先读我.txt','\uFEFF'+guide.join('\r\n'))
  const files=[...stats.keys()].sort()
  await writeFile(resolve(out,'SHA256SUMS.txt'),files.map(file=>stats.get(file)+'  '+file+'\n').join(''))
  const contents=(await readdir(out,{recursive:true,withFileTypes:true})).filter(x=>x.isFile())
  assert.equal(contents.length,stats.size+1,'Unexpected file in destination, choose a fresh folder')
  let bytes=0
  for(const [name,hash] of stats){
    const file=resolve(out,name)
    const body=await readFile(file)
    assert.equal(sha(body),hash,name);bytes+=body.length
  }
  return {out,clips:feed.length,playable:feed.length,shorts:reels.episodes,chapters:reels.rounds,decisions:cuts.length*2,comparisons:experiments.length*2,files:stats.size+1,bytes,standalone:stand.bytes}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)console.log(await makeCollection())
