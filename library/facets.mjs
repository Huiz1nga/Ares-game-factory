import {readyGame,rolesForGame} from './support.mjs'
export {rolesForGame,roleForMoment} from './support.mjs'

// A parent category describes discovery only. It never grants an executable game rule.
const profiles=new WeakMap()
const playFamilies=[
 ['开放世界',/开放世界|开放星系|开放道路|开放地图|开放都市/],
 ['探索',/探索|探险|搜寻遗迹|自由漫游|星际跃迁|寻路/],
 ['驾驶',/驾驶|赛车|竞速|拉力赛|漂移/], ['竞速',/赛车|竞速|拉力赛|速度竞赛/],
 ['角色扮演',/角色扮演|RPG|角色养成/iu], ['动作冒险',/动作冒险|动作探险/],
 ['建造',/建造|基建|建设|城市营造/], ['生存',/生存/], ['策略',/策略|战棋|回合战略|即时战略/],
 ['射击',/射击|FPS|TPS/iu],['第一人称射击',/第一人称射击|FPS/iu],
 ['解谜',/解谜|推理|谜题|益智/], ['合作',/合作|协作|联机协力/],
 ['多人',/多人|联机|组队|在线对战|双人|合作闯关/],['模拟经营',/经营|店铺管理|农场模拟|城市营造/],
 ['平台跳跃',/平台跳跃|平台游戏|横版跳跃|精准跳跃/],['卡牌游戏',/卡牌|牌组构建/],
 ['回合制',/回合制|回合战略|回合战术/], ['格斗',/格斗/],['音乐节奏',/音游|音乐节奏|节奏游戏/]
]
const artFamilies=[
 ['科幻',/科幻|赛博朋克|未来都市|机械兽|机械生态|星际|太空|异星|外星|机甲/],
 ['奇幻',/奇幻|魔幻|幻想|魔法世界/],['写实',/写实|拟真|真实系|真实风格/],
 ['手绘',/手绘|水彩|水墨|油画/],['卡通',/卡通|漫画|动画渲染/],['像素图形',/像素/],
 ['赛博朋克',/赛博朋克/],['动漫',/日系动画|二次元|动漫/],['黑暗',/暗黑|黑暗/],
 ['第一人称',/第一人称/],['第三人称',/第三人称/],['恐怖',/恐怖|惊悚/]
]
const editorial={
 'lore-no-mans-sky':[['开放世界','沙盒','太空探索'],['科幻']],
 'console-horizon-forbidden-west':[['开放世界','探索','角色扮演'],['科幻','写实','第三人称']],
 'console-horizon-zero-dawn':[['开放世界','探索','角色扮演'],['科幻','写实','第三人称']],
 'lore-space-marine-ii':[['第三人称射击','射击','合作'],['科幻','第三人称']],
 'west-cyberpunk-2077':[['开放世界','角色扮演','第一人称射击'],['科幻','赛博朋克','第一人称']],
 'west-rdr-2':[['开放世界','探索'],['写实','西部']],
 'GTA':[['开放世界','自由驾驶'],['写实','第三人称']],
 'SKY':[['探索','合作'],['奇幻']],
 'F2':[['竞速','开放世界','驾驶'],['写实']]
}
export function profile(g){
 if(profiles.has(g))return profiles.get(g)
 const isCore=g.series==='使命召唤'&&g.line==='主系列'
 const [p,a]=editorial[g.id]||[[],[]]
 const play=new Set([...g.play,...p]),art=new Set([...g.art,...a])
 if(isCore){play.add('第一人称射击');play.add('射击');art.add('第一人称')}
 if(g.series==='极限竞速 地平线'){play.add('开放世界');play.add('竞速');art.add('写实')}
 const player=[g.genre,...play].join(' / '),style=[...art].join(' / ')
 for(const [name,pattern] of playFamilies)if(pattern.test(player))play.add(name)
 for(const [name,pattern] of artFamilies)if(pattern.test(style))art.add(name)
 const v={art:[...art],play:[...play],store:g.stores,platform:g.platforms,group:[g.group],series:g.series?[g.series]:[],
  scope:[...(g.rank?['chart']:[]),...(g.origin!=='index'?['edited']:[]),g.origin].filter((s,i,t)=>t.indexOf(s)===i),
  line:g.line?[g.line]:[],momentsOnly:readyGame(g)?[true]:[],role:rolesForGame(g)}
 profiles.set(g,v)
 return v
}
const dimensions=['play','art','platform','store','group','scope','momentsOnly','series','line','role']
const storePlatforms={
 Steam:['Windows','Linux','macOS'],GOG:['Windows','Linux','macOS'],Epic:['Windows','macOS','Android','iOS'],
 'Nintendo eShop':['Switch','Switch 2','Wii U','Nintendo 3DS','Nintendo DS','Wii'],
 'PlayStation Store':['PlayStation','PlayStation VR','PSP','PlayStation Vita'],
 'Xbox Store':['Xbox','Windows'],'App Store':['iOS','macOS'],'Google Play':['Android'],
 'Microsoft Store':['Windows','Xbox','Windows Mobile'],'EA app':['Windows','macOS'],
 'Battle.net':['Windows','macOS'],'Ubisoft Store':['Windows','macOS'],'Rockstar 商店':['Windows'],
 'Riot 客户端':['Windows','macOS'],'网页':['浏览器']
}
export const compatible=(platform,store)=>!platform||!store||!Object.hasOwn(storePlatforms,store)||storePlatforms[store].includes(platform)
export const matches=(g,f)=>compatible(f.platform,f.store)&&dimensions.every(k=>!f[k]||profile(g)[k].includes(f[k]))
// Evaluate each menu against all other dimensions. A row failing exactly one condition
// still contributes alternatives for that condition, never to the displayed matches.
export function facets(pool,f={},decorateProfile){
 const counts=Object.fromEntries(dimensions.map(k=>[k,new Map()]))
 const list=[]
 const active=dimensions.filter(k=>f[k])
 const validPair=compatible(f.platform,f.store)
 for(const g of pool){
  const p=decorateProfile?decorateProfile(g,profile(g),f):profile(g)
  let failed=null,skip=false
  for(const k of active)if(!p[k].includes(f[k])){
   if(failed){skip=true;break}
   failed=k
  }
  if(skip)continue
  if(!failed&&validPair)list.push(g)
  for(const k of failed?[failed]:dimensions){
   if(!validPair&&k!=='platform'&&k!=='store')continue
   const c=counts[k]
   for(const v of p[k]){
    if(k==='platform'&&!compatible(v,f.store)||k==='store'&&!compatible(f.platform,v))continue
    c.set(v,(c.get(v)||0)+1)
   }
  }
 }
 return {counts,list}
}
