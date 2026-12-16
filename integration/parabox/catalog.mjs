// The platform owns this registry. Never choose executable code or paths from game messages.
export const catalog = [
  { id:'alpine-line', version:'aw09', title:'燃雪山脊', modes:[
    { id:'free', label:'自由滑行', help:'点击出发，A / D 转向，Q 切换装备。', config:{course:'free',sport:'ski',speed:16} },
    { id:'tour', label:'全山接力', help:'点击出发，穿过 21 道检查点。按住空格蓄力，松开起跳。' }
  ]},
  { id:'echo-crash', version:'0.8.0', title:'回声车场', modes:[
    { id:'race', label:'弯道激斗', help:'W 加速，A / D 转向。八车同场，跑完三圈进入前三。' },
    { id:'crash', label:'连撞挑战', help:'按 W 驶向车队，一次事故中连撞至少 4 辆目标车。' }
  ]},
  { id:'golden-field', version:'1.5.0', title:'金野突围', modes:[
    { id:'road', label:'谷风公路', help:'点击出击，WASD 移动，J 攻击，K 格挡反击。', config:{route:0} },
    { id:'north', label:'北线伏击', help:'点击出击，空格冲刺。按住 J 追斩，注意侧翼。', config:{route:1} }
  ]}
]
export const maxCompressed = 5 * 1024 * 1024
export const maxExpanded = 12 * 1024 * 1024
export const check = (ok, message) => { if(!ok) throw Error(message) }
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const exact = (value,keys) => object(value) && Object.keys(value).sort().join(',') === keys.split(' ').sort().join(',')
const int = (n,lo,hi) => Number.isInteger(n) && n>=lo && n<=hi
export function describe(game,sha256) {
  check(/^[0-9a-f]{64}$/.test(sha256),'无效散列')
  const releaseId = game.version.replaceAll('.','-')+'-'+sha256.slice(0,16)
  return {
    manifestVersion:'0.1', gameId:game.id, releaseId,
    artifact:{path:'artifacts/'+game.id+'/'+releaseId+'/play.json.gz',sha256},
    adapter:game.id+'@1', configSchema:game.id+'@1', capabilities:['pause','restart']
  }
}
export function allowManifest(game,m) {
  const d=describe(game,m?.artifact?.sha256)
  check(exact(m,Object.keys(d).join(' ')) && exact(m.artifact,'path sha256') &&
    ['gameId','releaseId','adapter','configSchema','manifestVersion'].every(k=>d[k]===m[k]) &&
    d.artifact.path===m.artifact.path && JSON.stringify(d.capabilities)===JSON.stringify(m.capabilities),
    '未登记的作品、版本路径或能力')
}
export function validateConfig(id,c) {
  if(id==='alpine-line'){
    check(exact(c,'course sport speed scene gateWidth target') && ['tour','free'].includes(c.course)
      && ['ski','board','bike','mtb'].includes(c.sport) && (c.sport!=='mtb'||c.course==='free')
      && int(c.speed,12,36) && int(c.gateWidth,6,16) && int(c.target,4,24)
      && ['sunset','blue'].includes(c.scene),'雪场配置无效')
  } else if(id==='echo-crash'){
    check(exact(c,'goal acceleration trafficSpeed') && int(c.goal,2,7) &&
      int(c.acceleration,8,14) && int(c.trafficSpeed,9,16),'赛车配置无效')
  } else {
    check(id==='golden-field' && exact(c,'route hp') && [0,1].includes(c.route) &&
      [80,100,140].includes(c.hp),'机甲配置无效')
  }
}
export function validatePlay(game,play) {
  check(exact(play,'game_metadata asset_map game_code game_config persistent_storage_config task_plan'),'玩家包必须为六字段')
  const {game_metadata:meta,game_code:code,persistent_storage_config:store}=play
  check(meta?.game_id===game.id && meta.version===game.version && object(play.asset_map) &&
    object(play.task_plan) && object(store) && Array.isArray(store.fields) && int(store.maxBytes,0,262144),'玩家包标识、版本或存储配置无效')
  check(typeof code==='string' && /^\s*<!doctype html>/i.test(code) && /<\/body>\s*<\/html>\s*$/i.test(code) &&
    /window\.run\b/.test(code) && !/<script\b[^>]*\ssrc\s*=|<link\b[^>]*\brel=["']stylesheet/i.test(code),'需要内联 HTML 与 window.run')
  validateConfig(game.id,play.game_config)
}
export function acceptEvent(game,message) {
  if(!object(message)||message.slug!==game.id||typeof message.type!=='string'||
     !/^ZAOCHANG_(READY|STARTED|PAUSED|END|DISPOSED)$/.test(message.type))return null
  const name=message.type.slice(9)
  if(name==='PAUSED'&&typeof message.paused!=='boolean')return null
  if(name==='END'&&(typeof message.win!=='boolean'||!Number.isFinite(message.score)||
    !Number.isFinite(message.timeMs)||message.timeMs<0))return null
  return name
}
