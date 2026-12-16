// Ordered visual evidence. A camera tag alone is never a licence to invent a style.
// Worlds select the scene layout. Finishes affect how geometry, atmosphere and edges are painted.
export const finishes={
  spectrum:['截图光色','用取样色彩调整环境光和阴影','ink'],
  pixel:['街机像素','低分辨率阶梯边缘与像素微光','neon'],
  paper:['印刷纸本','纸纹、纤维和晕开的水墨边界','ink'],
  manga:['漫画网点','半色调网点与边缘放射线','dusk'],
  anime:['风中花瓣','粉紫天光与飘落的樱色花瓣','ink'],
  candy:['糖霜色','柔亮奶油色、漂浮的心形糖粒和星光','alpine'],
  duskfilm:['旧片暖光','暖色褪色、胶片颗粒和暗角','dusk'],
  gallery:['天然光影','消减高饱和色和高光，保留冷暖环境光','alpine'],
  deep:['幽夜薄雾','压低边缘明度、蓝灰月色和流动的冷雾','ink'],
  aurora:['极光雪原','极光、雪幕和冰蓝轮廓','alpine'],
  ocean:['潮汐水光','蓝绿波光和上浮气泡','ink'],
  field:['林荫','葱绿色的树枝剪影、摇曳落叶和日光','ink'],
  mystic:['流萤幻境','青紫光晕、萤光和缓慢浮升的晶簇','ink'],
  cosmos:['深空星轨','行星光环、星尘与流星','neon'],
  tech:['冷光电子','蓝紫霓虹、电路节点与扫描光','neon'],
  ember:['余烬沙尘','赭红天空、积灰与火星','dusk'],
  mono:['黑白剪影','单色明暗与银白描边','ink'],
  clean:['几何平涂','降低纹理细节，加入几何色块与分明边线','alpine'],
  pastel:['暖阳斑影','暖黄散景和缓慢浮动的绒花','dusk'],
  vintage:['铜色旧梦','旧铜棕与扇形饰纹、纸面斑痕','dusk'],
  noir:['夜雨灯影','暗蓝都市、斜雨和远处灯晕','neon'],
  violet:['梦境色散','弧形光晕、紫蓝渐层和漂移星点','neon']
}
const tests=[
  ['pixel',/像素|体素|点阵|8 位|街机画面|复古格/],
  ['mono',/黑白|水墨剪影|单色|剪影|默片/],
  ['paper',/水墨|泼墨|纸艺|宣纸|素描|版画|水彩|水粉|手绘|油画|剪纸|绘本|武侠|国风|国画|书法|古风|东方山水/],
  ['cosmos',/宇宙|星际|星空|外星|星云|太空|银河|星球|星海|深空|天文|星舰/],
  ['aurora',/极光|雪|冰川|冬季|冰原|严寒|极地|北极|冻土|寒冬|冰霜/],
  ['tech',/赛博|霓虹|电子|全息|激光|数字空间|未来|科幻|机器人|机甲|人工智能|蓝紫|机械|工业/],
  ['ocean',/海上|海战|海底|海洋|远洋|海岛|海滩|航海|海滨|港口|海盗|潜水|太平洋|帆船|水下|深海|湖泊|河流|水乡|热带|水面|海军/],
  ['manga',/美漫|漫画|漫改|网点|描边|油墨|涂鸦|赛璐璐/],
  ['anime',/动漫|日漫|二次元|日式动画|日系动画|日系立绘|樱花|日式校园|日式插画|日系角色/],
  ['deep',/恐怖|暗黑|惊悚|黑暗|阴暗|阴森|悬疑|幽暗|哥特|鬼怪|恶魔|血腥|诡异|阴影|惊魂|克苏鲁|洛夫克拉夫特|邪典|压抑|阴郁|阴冷|黑色电影|浓雾|迷雾|幽灵/],
  ['ember',/废土|沙漠|沙地|荒漠|火焰|地狱|火山|末日|末世|黄沙|荒原|荒野|熔岩|沙尘|戈壁|废墟|战火|僵尸|丧尸|干旱|西部/],
  ['noir',/雨夜|夜景|都市|城市|夜色|街头|现代街区|城镇夜|街景|雨天|大都会|都市风光|街区|公路|纽约|不夜城|反乌托邦/],
  ['candy',/可爱|萌系|萌宠|卡通|糖果|玩具|软萌|毛绒|大头|迷你角色|夸张比例|童趣|Q版|乐高|彩色|积木|黏土|粘土|童话|明亮|明快|彩虹/],
  ['field',/自然(?!光)|森林|山林|雨林|树木|树林|绿野|植物|丛林|田园|农场|草地|山野|牧场|绿意|花园|草原|风景|乡村|田野|绿洲|动物|庭院|花海/],
  ['mystic',/奇幻|梦幻|神话|仙侠|神怪|魔法|精灵|幻想|巨龙|玄幻|魔幻|魔界|西幻|宗教|龙族|妖怪/],
  ['violet',/超现实|迷幻|梦境|梦中|抽象|霓彩|幻觉|唯美|梦游|异空间|空灵|太虚/],
  ['pastel',/温馨|治愈|惬意|暖色|暖调|柔和|浪漫|夕阳|日落|黄昏|暮色|暖光|童年|宁静|柔光|日常|日出|阳光/],
  ['vintage',/蒸汽朋克|历史|二战|一战|古代|古典|中世|战国|维京|城堡|古罗马|时代剧|古埃及|古文明|古城|文艺复兴|古装|古迹|古老|考古|年代感|古堡|古希腊|传统建筑/],
  ['clean',/极简|几何|低多边形|平涂|扁平|抽象|矢量|方块|色块|平面插画|多边形|低模|简约/],
  ['duskfilm',/复古|怀旧|老式|上世纪|年代|胶片|老电影|老派|经典街机|电影|录像带|手持拍摄|颗粒|老照片/],
  ['gallery',/写实|真实感|拟真|自然光|实景|光照|光影|真实比例|照片|实拍|真实环境|真实赛车|金属漆面|金属质感|写照/]
]
const accent=[
  ['deep',/夜晚|漆黑|昏暗|深夜|黑色|阴天|暗色|幽深|冷色|雾气/],
  ['field',/户外|山脉|田地|花朵|花草|村庄/],
  ['tech',/机电|自动化|机械化|机车|未来感|城市灯光/],
  ['paper',/铅笔|油彩|工笔|卷轴|素色/],
  ['manga',/动画渲染|动画风格|动画电影|动画感/],
  ['noir',/现代题材|现代建筑|现代背景|现代世界/]
]
const themes=[
  ['cosmos',/太空探索|星际旅行|星际贸易|太空模拟/],
  ['tech',/机器人|机甲|^科幻$/],
  ['field',/园艺|种植|农场模拟|农耕|森林探险/],
  ['ocean',/钓鱼|水下探索|航海|海战/],
  ['mystic',/魔法|奇幻冒险|神话/],
  ['deep',/生存恐怖|心理恐怖/],
  ['ember',/末日|僵尸|废土/]
]
function find(tags,rules){
  for(const [look,re] of rules)for(const tag of tags)if(re.test(tag))return {look,tag}
}
export function appearance(r){
  const a=Array.isArray(r?.art)?r.art.filter(t=>typeof t==='string').map(t=>t.trim()).filter(Boolean):[]
  const primary=find(a,tests),secondary=primary||find(a,accent)
  const hit=secondary||find(r?.play||[],themes)
  if(!hit)return null
  const {look,tag}=hit,[label,detail,world]=finishes[look]
  const weak=['gallery','vintage','duskfilm','clean','anime','mystic','deep','pastel'].includes(look)
  const field=secondary?'画风':'题材'
  return {look,world,label,cues:[tag],field,confidence:primary&&!weak?'strong':'partial',
    reason:field+'「'+tag+'」→ '+detail,
    limit:secondary?'只取色光、笔触或场景气氛，不沿用原人物、素材、镜头或建模。':'场景按题材推演，百科没有足够的具体绘画信息。'}
}

// Retain more than the first matching art direction so an explicit texture cue can
// outrank a broad genre cue. Ambiguous associations stay selectable as interpretations.
export function appearances(r){
  const tags=Array.isArray(r?.art)?r.art.filter(t=>typeof t==='string'&&t.trim()):[]
  const out=[],seen=new Set()
  for(const [look,re] of [...tests,...accent]){
    if(seen.has(look))continue
    const cue=tags.find(t=>re.test(t))
    if(!cue)continue
    const [label,detail,world]=finishes[look]
    seen.add(look)
    out.push({look,world,label,cues:[cue],field:'画风',origin:'画风',rule:'art.'+look,confidence:'partial',
      reason:'画风「'+cue+'」→ '+detail,limit:'只借一项色光、笔触或气氛，不沿用原人物、素材、镜头或建模。'})
  }
  if(!out.length){
    const x=appearance(r)
    if(x)out.push({...x,origin:x.field,rule:'art.'+x.look})
  }
  return out
}
