// From private, editorial source volumes + offline metadata to a stable public registry.
import fs from 'node:fs'
import {games as starter} from '../lab/reference.mjs'
const load=name=>JSON.parse(fs.readFileSync('library/'+name+'.json','utf8').replace(/^\uFEFF/,''))
const volumes=['cod','console','lore','east','west','jp','fill','classics'].flatMap(s=>load('volumes/'+s+'/games'))
const steam=load('steam-index'),chart=load('chart'),rank=new Map(chart.games)
const names={...load('names-west'),...load('names-tail')}
const vetted=new Map(),reg=new Map(),rows=[]
const norm=s=>s.normalize('NFKC').replaceAll('™','').replace(/[^a-zA-Z0-9\p{Script=Han}]/gu,'').toLowerCase()
const app=g=>Number(g.steamId||g.url?.match(/steampowered\.com\/app\/(\d+)/)?.[1]||0)
const uniq=arr=>[...new Set(arr.filter(Boolean).map(x=>String(x).trim()).filter(Boolean))]
const groups=[...new Set(starter.map(g=>g.group))]
const genreSeries={A1:'蔚蓝',A2:'地铁跑酷',A3:'空洞骑士',A4:'街头霸王',A5:'守望先锋',B3:'无主之地',D1:'文明',D2:'帝国时代',D5:'杀戮尖塔',E3:'城市：天际线',F1:'极品飞车',F2:'极限竞速 地平线',G4:'饼干点击器',H1:'胡闹厨房',GTA:'侠盗猎车手',H5:'英雄联盟',H7:'最终幻想'}
const visual={
A1:'像素图形',A2:'卡通街头',A3:'手绘',A4:'风格化写实',A5:'卡通科幻',A6:'复古像素',A7:'油画质感',B1:'黑暗奇幻',B2:'奇幻写实',B3:'漫画描边',B4:'卡通奇幻',B5:'手绘质感',B6:'暗色剪影',B7:'水下科幻',C1:'低多边形',C2:'彩色卡通',C3:'极简主义',C4:'未来实验室',C5:'单色点阵',C6:'黑白手绘',C7:'卡通剪纸',D1:'风格化地图',D2:'等角视角',D3:'像素图形',D4:'彩色卡通',D5:'手绘卡牌',D6:'卡通奇幻',D7:'桌面模型',E1:'手绘',E2:'像素田园',E3:'写实城市',E4:'工业科幻',E5:'手绘暗黑',E6:'公路写实',E7:'卡通模型',F1:'霓虹夜景',F2:'写实风光',F3:'写实山地',F4:'写实',F5:'转播写实',F6:'数据面板',F7:'几何极简',G1:'幻想童话',G2:'像素图形',G3:'低多边形',G4:'卡通拼贴',G5:'彩色卡通',G6:'3D',G7:'像素风景',H1:'卡通模型',H2:'手绘涂鸦',H3:'平面卡通',H4:'缤纷卡通',H5:'俯视奇幻',H6:'写实',H7:'日式奇幻',SKY:'云海柔光',GTA:'写实都市',BAL:'像素霓虹'}
const ids=new Set()
const idByName=new Map()
const matchKeys=g=>[g.en,g.title].filter(s=>s&&s.length>=2).map(s=>norm(s)+'#'+g.year)
function store(g){
 if(!g.id||ids.has(g.id)||!g.title||!g.en||!g.year||!g.url?.startsWith('https://')||!groups.includes(g.group)||!g.art.length||!g.play.length)throw Error(JSON.stringify(g).slice(0,420))
 g.steamId=app(g);if(g.steamId)reg.set(g.steamId,g)
 if(rank.has(g.steamId))g.rank=rank.get(g.steamId)
 for(const key of matchKeys(g))idByName.set(key,g)
 ids.add(g.id);rows.push(g)
}
function union(g,other) {
 g.aliases=uniq([...g.aliases,other.title,other.en,...other.aliases]).filter(s=>s!==g.title&&s!==g.en)
 g.art=uniq([...g.art,...other.art]).slice(0,6)
 g.play=uniq([...g.play,...other.play]).slice(0,7)
 g.platforms=uniq([...g.platforms,...other.platforms]);g.stores=uniq([...g.stores,...other.stores])
 if(!g.steamId&&app(other))g.steamId=app(other)
 if(g.steamId){reg.set(g.steamId,g);if(rank.has(g.steamId))g.rank=rank.get(g.steamId)}
}
for(const o of starter){
 const {moments,...g}=o
 store({...g,series:genreSeries[g.id]||g.title,art:[visual[g.id]],play:[g.genre],origin:'guide'})
}
const merged=[]
for(const o of volumes) {
 const g={...o,group:groups['ABCDEFGH'.indexOf(o.group)],origin:'edited'}
 const prev=reg.get(app(g))||matchKeys(g).map(k=>idByName.get(k)).find(Boolean)
 if(prev){
  if(prev.origin==='guide')prev.series=g.series
  union(prev,g);merged.push([g.id,prev.id]);continue
 }
 store(g)
}
const editorial=rows.length
const skip=/^EA Play$|^Delta Force: Hawk Ops Playtest$|^Grand Theft Auto V Legacy$|Soundtrack|专用服务器|成人向|成人游戏|恋爱活动|无码|^性[爱欲]|色情|淫[魔乱]|^(?:VR )?Sex\b|Hentai|\bPorn\b|捆绑包|包含.*内容|^Call of Duty®?$|doaxvv/i
let notIncluded=0
const squash=s=>norm(s.replace(/[™®©]/g,'').replace(/\s*(?:Game of the Year|Standard|Definitive|Enhanced|Complete|GOTY) Edition$/i,''))
for(const g of rows)if(g.en.length>=4)vetted.set(squash(g.en),g)
// Deduplicate alternate distribution records, omit non-game or unsuitable candidates.
const editions=new Map([[2426960,'east-summoners-war'],[3717330,'jp-yakuza-kiwami'],[3717340,'jp-yakuza-kiwami2']])
const omit=new Set([4286110,1310990,3499520,5489700,2594620,4537400])
const overrides={
 1178490:['C','恐怖解谜','探索','躲避追逐'],
 1334040:['C','恐怖解谜','探索','生存恐怖'],
 2170370:['G','小游戏冒险','摄影','生活模拟'],
 3384600:['C','推理解谜','探索','剧情冒险'],
 322170:['F','节奏平台跳跃','精准跳跃','关卡编辑'],
 1332010:['B','第三人称冒险','探索','解谜','猫']
}
for(let [steamId,local,en,year,group,art,play,platforms] of steam){
 if(omit.has(steamId)){notIncluded++;continue}
 if(editions.has(steamId)){
  const main=rows.find(g=>g.id===editions.get(steamId))
  if(!main)throw Error('unresolved edition '+steamId)
  main.aliases=uniq([...main.aliases,local,en])
  main.editions=[{steamId,year,url:'https://store.steampowered.com/app/'+steamId+'/'}]
  if(!main.steamId)main.steamId=steamId
  main.stores=uniq([...main.stores,'Steam']);main.platforms=uniq([...main.platforms,...platforms])
  continue
 }
 play=play.filter(v=>!['人工智能','音频制作','动画制作和建模','软件培训'].includes(v))
 if(overrides[steamId])[group,...play]=overrides[steamId]
 const extra=names[steamId]||[]
 if(skip.test(local)||skip.test(en)){notIncluded++;continue}
 const title=extra[0]&&!/\p{Script=Han}/u.test(local)?extra[0]:local.replace(/[™®]/g,'')
 const name=(en||local).replace(/[™®]/g,'')
 const distinguish=[2408920,2961880].includes(steamId)
 const g={id:'steam-'+steamId,steamId,title:distinguish?title+' · '+name:title,en:name,year,genre:play[0],group:groups['ABCDEFGH'.indexOf(group)],series:'',aliases:uniq([local,...extra]).filter(n=>n!==title&&n!==name),art,play,platforms,stores:['Steam'],url:'https://store.steampowered.com/app/'+steamId+'/',origin:'index'}
 const prev=reg.get(steamId)||matchKeys(g).map(k=>idByName.get(k)).find(Boolean)||vetted.get(squash(name))
 if(prev&&(!prev.steamId||prev.steamId===steamId||prev.year===year)){
  if(prev.origin==='guide')union(prev,g)
  else {prev.aliases=uniq([...prev.aliases,...extra,local,name]).filter(x=>x!==prev.title&&x!==prev.en);if(!prev.steamId){prev.steamId=steamId;reg.set(steamId,prev);if(rank.has(steamId))prev.rank=rank.get(steamId)}}
  continue
 }
 if(!g.art.length||!g.play.length){notIncluded++;continue}
 store(g)
}
// Supplement localized names, regional titles and known polyphonic readings.
const extraAliases={
 'steam-3240220':['GTA5增强版','GTA V增强版','GTA V Enhanced','侠盗猎车手5增强版','侠盗猎车手V增强版'],
 'steam-570780':['古剑1','古剑一','古剑奇谭1','古剑奇谭一','古剑奇谭','琴心剑魄今何在','GuJian 1'],
 'steam-1546570':['仙剑1','仙剑一','仙剑奇侠传1','PAL1'],
 'steam-1538460':['仙剑2','仙剑二','仙剑奇侠传2','PAL2'],
 'steam-1536080':['仙剑三外传','仙剑3外传','问情篇'],
 'steam-681820':['仙剑4','仙剑四','仙剑奇侠传4','PAL4'],
 'steam-681830':['仙剑5','仙剑五','仙剑奇侠传5','PAL5'],
 'steam-681840':['仙剑五前传','仙剑5前传','仙五前传'],
 'lore-tw-warhammer':['战锤全面战争','战锤1全面战争'],
 'lore-tw-warhammer-ii':['战锤2全面战争','战锤二全面战争'],
 'lore-tw-warhammer-iii':['战锤3全面战争','战锤三全面战争'],
 'console-horizon-forbidden-west':['埃洛伊','艾洛伊','Aloy'],
 'console-horizon-zero-dawn':['埃洛伊','艾洛伊','Aloy'],
 'west-it-takes-two':['shuangrenchengxing'],
 'console-forza-horizon':['地平线赛车','地平线赛车1']
}
for(const g of rows){
 if(g.id==='A5'){g.title='守望先锋 2（归来）';g.en='Overwatch 2';g.aliases=uniq([...g.aliases,'守望先锋','Overwatch'])}
 if(g.series==='极限竞速 地平线')g.aliases.push('地平线赛车')
 g.aliases=uniq([...g.aliases,...extraAliases[g.id]||[]])
}
const mark=(rx,series)=>{for(const g of rows)if(!g.series&&rx.test(g.en+' '+g.title))g.series=series}
mark(/Forza Horizon|极限竞速.*地平线/i,'极限竞速 地平线');mark(/warhammer|战锤/i,'战锤');mark(/Call of Duty|使命召唤/i,'使命召唤')
mark(/仙剑奇侠传/i,'仙剑奇侠传');mark(/古剑奇谭/,'古剑奇谭');mark(/Grand Theft Auto/i,'侠盗猎车手')
for(const g of rows)if(g.series==='使命召唤'){
 const ordinal=g.aliases.find(s=>/^COD\d+$/.test(s))
 g.line=ordinal?'主系列':'外传与版本'
 if(ordinal)g.sequence=Number(ordinal.slice(3))
}
const facets={count:rows.length,editorial,steam:rows.length-editorial,notIncluded,merged,chart:chart.asOf,tagged:rows.filter(g=>g.art.length&&g.play.length).length}
fs.writeFileSync('library/registry.mjs','// Generated from attributed metadata. English and Chinese titles remain searchable.\nexport const stats='+JSON.stringify(facets)+'\nexport const records='+JSON.stringify(rows)+'\n')
fs.writeFileSync('library/edition.mjs','export const count='+(await import('../library/live-catalog.mjs')).records.length+'\n')
console.log(facets)
console.log('by series',rows.filter(g=>g.series==='使命召唤').length,rows.filter(g=>g.series.includes('战锤')).length)
