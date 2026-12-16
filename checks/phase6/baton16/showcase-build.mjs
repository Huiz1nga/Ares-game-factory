// Build one offline demonstrator from the three exact, independently downloadable games.
// The preview imports their own compiled scene, not a mock or separate animation.
import {strict as assert} from 'node:assert'
import {resolve,join} from 'node:path'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {batonKit} from '../../../studio/highlights/portable/baton.mjs'
import {factory,apply} from '../../phase5c/playback.mjs'
const folder=resolve(process.env.ZC_SAMPLE_DIR||'.local/p16/单局试玩')
const inputs=JSON.parse(await readFile(join(folder,'../samples.json'),'utf8')).proof
const hash=x=>createHash('sha256').update(x).digest('hex')
const read=name=>readFile(new URL(name,import.meta.url),'utf8')
const kit=batonKit()
const cases=[
  {title:'果汁作坊',group:'经营',titleLine:'两杯果汁，交单还是补货？',
    detail:'接手时有两杯果汁和 3 枚金币。右边有笔大单，左边能补苹果。',
    note:'先按左或右，再按确认。',choices:[
      ['先补苹果',[[1,3],[0,18],[16,3],[0,53]],'苹果从 2 个补到 5 个。果汁还在，手上仍有 3 币。',{score:1,raw:5,coins:3,goods:2}],
      ['先交大单',[[2,3],[0,18],[16,3],[0,53]],'两杯全交，到账 14 币。现在有 17 币，完成第 2 单。',{score:2,raw:2,coins:17,goods:0}]
    ]},
  {title:'雪峰巡灯',group:'探索',titleLine:'灯就在右边。要不要冲刺？',
    detail:'接手时第一盏已亮。要点亮第二盏，得在灯圈里停稳。',
    note:'按住右约一秒再松手。空格或冲刺键能提速。',choices:[
      ['走进灯圈',[[2,54],[0,48]],'稳稳停住，第二盏亮了。下一段可以往蓝泉补给。',{score:2,status:'playing'}],
      ['向右冲刺',[[18,54],[0,48]],'跑过了灯圈，还是 1 盏。往左走几步，停下来能补救。',{score:1,status:'playing'}]
    ]},
  {title:'夜城追光',group:'生存',titleLine:'只剩一颗心，还要追第二枚吗？',
    detail:'影兽正在靠近。上方有一枚能量星，碰到追兵就会结束这局。',
    note:'先按上，再点闪避，贴着顶边左转。',choices:[
      ['原地等一等',[[0,116]],'停在原地被追上。这一局只拿到了 1 枚。',{score:1,status:'lost'}],
      ['向上闪避',[[0,24],[4,6],[20,3],[4,21],[1,90]],'先闪避再左转，拿到第 2 枚。此刻仍然存活。',{score:2,status:'playing'}]
    ]}
]
const checks=[]
for(const [i,item] of cases.entries()){
  const prev=inputs[i],html=await readFile(join(folder,prev.file),'utf8')
  assert.equal(hash(html),prev.sha256)
  const field=name=>JSON.parse(html.split('id="zc-'+name+'">')[1].split('</script>')[0])
  const config=field('config'),point=field('baton'),create=await factory(config)
  const opened=kit.open(create,config,point)
  assert(opened&&opened.count===prev.step)
  assert.match(html,/import \{createScene\} from "data:text\/javascript;base64,[a-zA-Z0-9+/=]+"/)
  for(const [label,route,,expect] of item.choices){
    const scene=kit.open(create,config,point).scene
    apply(scene,route)
    const s=scene.snapshot()
    for(const key in expect)assert.equal(s[key],expect[key],item.title+label+key)
    checks.push({clip:prev.id,tick:prev.step,action:label,route,expect,sha256:prev.sha256})
  }
  item.file=prev.file
  item.html=html
}
const [markup,css,js]=await Promise.all(['showcase.html','showcase.css','showcase.mjs'].map(read))
const page=markup.replace('/*DESIGN*/',()=>css)
  .replace('/*JS*/',()=>batonKit.toString()+'\n'+js)
  .replace('<!--LOCAL-->',()=>JSON.stringify(cases).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026'))
assert(!/https?:\/\//.test(page))
assert.equal((page.match(/<\/script\s*>/gi)||[]).length,2,'unescaped script boundary')
const dst=resolve(process.env.ZC_SHOWCASE_DIR||'.local/p16/showcase')
await mkdir(dst,{recursive:true})
await writeFile(join(dst,'index.html'),page)
await writeFile(join(dst,'proof.json'),JSON.stringify({internal:true,humanEvidence:false,source:'compiled game input tape',checks,bytes:Buffer.byteLength(page),sha256:hash(page)},null,2)+'\n')
console.log('Three games, six checked endings, bytes',Buffer.byteLength(page),'sha256',hash(page))
