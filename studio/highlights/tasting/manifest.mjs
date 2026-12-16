// 造场出品 · 每对只替换一个参考位。路径均以本模块为基准。
// 三个 key 都明确保存，含原档案项。两个输入配方可分别交给工作台 readRecipe。
function pair(n,kind,title,effect,frames,posterFrame,base,swap,labels){
  const index=({play:0,grade:1,brush:1,world:1,feel:2})[kind]
  const id='taste-'+String(n).padStart(2,'0')
  const take=(side,slots,label)=>{
    const name=id+'-'+side
    return {
      label,video:'./reels/'+name+'.mp4',poster:'./reels/'+name+'.jpg',
      game:'./games/'+name+'.html',recipe:'./games/'+name+'.json',
      ids:slots.map(x=>x[0]),
      options:{difficulty:'normal',seed:42,target:5,picks:slots.map(x=>x[1])}
    }
  }
  return {id,kind,index,title,effect,frames,posterFrame,
    a:take('a',base,labels[0]),b:take('b',base.map((x,i)=>i===index?swap:x),labels[1])}
}

export const tastings=[
  pair(1,'grade','这一弯，橘子汽水还是冰蓝苏打？',
    '同一条夜路保留像素画法，只换商店截图取出的光色。',145,91,
    [['F1','drive.switch'],['E2','neon.pixel'],['steam-2193540','snap.standard']],
    ['steam-1868140','neon.pixel'],['暖橙像素','冷蓝像素']),
  pair(2,'brush','在纸上蹦两下，怎么冒泡了？',
    '跳台和落点没动，暖色纸纹换成了蓝绿水光和上浮的气泡。',132,77,
    [['A1','jump.switch'],['phase4c-dicey-dungeons','ink.paper'],['SKY','flow.standard']],
    ['phase4d-feeding-frenzy-2','ink.ocean'],['暖纸纹','水光气泡']),
  pair(3,'brush','穿个圈，给这架飞机加点戏',
    '同一段沙海滑翔，画边的漫画放射线换成了有暗角的旧片颗粒。',150,119,
    [['lore-no-mans-sky','fly.pulse'],['steam-2942950','dusk.manga'],['F4','weight.standard']],
    ['east-sanfu','dusk.duskfilm'],['漫画网点','旧片暖光']),
  pair(4,'brush','雪下得好好的，怎么飘起了心？',
    '雪地追逐的路线没变，场边的冷色极光换成了粉色光斑和飘心。',135,108,
    [['steam-1145350','survive.switch'],['west-far-cry-4','alpine.aurora'],['steam-3808690','flow.standard']],
    ['phase4c-donut-county','alpine.candy'],['极光雪幕','糖霜飘心']),
  pair(5,'world','山路搬了家，灯还认得路吗？',
    '从霓虹夜色走到雪山，沿同一条路线补给，再去点亮第一盏灯。',200,156,
    [['west-ac-origins','traverse.sweep'],['steam-1139900','neon.base'],['jp-ds-remastered','weight.standard']],
    ['steam-892970','alpine.base'],['夜色巡灯','雪山巡灯']),
  pair(6,'play','这球，松手还是拍回去？',
    '踢球要瞄准蓄力再松手，接网球得跑到落点，等绿圈亮了再回击。',244,67,
    [['F5','sport.sweep'],['steam-460950','neon.base'],['SKY','flow.standard']],
    ['steam-1785650','sport.switch'],['松手射门','跑位回击']),
  pair(7,'play','同一块地，先通水还是先通电？',
    '一边挨着水塔盖房、修公园添人口，一边得有风塔和矿场，工坊才开工。',127,111,
    [['E3','settle.sweep'],['east-where-winds-meet','ink.base'],['SKY','flow.standard']],
    ['D2','settle.switch'],['住宅拉人口','工坊靠产出']),
  pair(8,'feel','手没换，怎么少穿了俩圈？',
    '同样按住加速再转向，快节奏穿过两环，慢节奏错过第一环。',121,111,
    [['lore-no-mans-sky','fly.pulse'],['west-cyberpunk-2077','neon.base'],['console-warioware-move-it','snap.quick']],
    ['lore-ftl','flow.relaxed'],['快响应','舒缓滑行']),
  pair(9,'feel','都往左按了，谁还在往右滑？',
    '同时往左拐，惯性大的还在往右滑，再按闪避也没冷却好。',121,93,
    [['steam-1145350','survive.switch'],['E5','ink.base'],['steam-2193540','snap.standard']],
    ['GTA','weight.standard'],['干脆转身','惯性滑行'])
]
