// 只看动作说明。捕获词和位置都来自同一份文字，不接受题材、作品名、标签或目录入参。
// 第一组要求动作对象 + 明确的控制条件。第二组只容许作者选择类比，不能当作原手感。
const en=[
  ['follow',/\b(training tasks?|training drills?|training routines?|training scenarios?|practice tasks?)\b[^.;?!\n]{0,36}\b(tracking),? (?:and |or )?(flicking),? (?:and )?(target switching)\b/giu],
  ['follow',/\b(?:keep|move|adjust) (?:your |the )?(cursor|pointer|marker|reticle|aim|viewfinder)\b[^.;?!\n]{0,32}\b(on|over|aligned with|centered on)\s+(?:(?:a|the|one|each|every) )?(moving|drifting|flying) (targets?|objects?|points?|markers?|subjects?)\b/giu],
  ['follow',/\b(track|follow) (?:the |a |each )?(moving|flying|drifting) (targets?|objects?|markers?|points?)\b[^.;?!\n]{0,28}\b(?:with|using) (?:the |your )?(cursor|pointer|aim|mouse|marker|reticle|viewfinder)\b/giu],
  ['reverse',/\b(move|steer|roll|shift)\b[^.;?!\n]{0,25}\b(forward(?:s)? and backward(?:s)?|back and forth|left and right)\b[^.;?!\n]{0,60}(?:\. )?[^.;?!\n]{0,52}\b(?:the )?(same direction|one direction)\b[^.;?!\n]{0,64}\b(faster|fast|speed|accelerate|momentum)\b[^.;?!\n]{0,40}\b(balance|fall|tip|topple|crash)\b/giu],
  ['rudder',/\b(steer|turn|brake)\s+(early|ahead of time|in advance)\b[^.;?!\n]{0,44}\b(inertia|momentum|drift|skid)\b/giu],
  ['rudder',/\b(release|let go of) (?:your |the )?(steering wheel|steering input|turn key|direction key)\b[^.;?!\n]{0,30}\b(continues?|still|keeps?) (?:to )?(turning|turns?|drifting|drifts?|sliding|slides?)\b/giu],
  ['gentle',/\b(?:(?:a|one) )?(sharp|tight|abrupt|sudden) (turn)\b[^.;?!\n]{0,28}\b(spill|scatter|spread|throw|send|drop|lose|toss)\w* (?:the |your |all |whole |entire )*(cargo|load|haul|boxes|passengers)\b/giu],
  ['gentle',/\b(?:one |a )?(sharp|tight|sudden|abrupt) (turn)\b[^.;?!\n]{0,21}\b(cargo|load|haul|passengers|boxes) (?:go |goes |can )?(flies|spills|tumbles|falls|flying|falling|flying off)\b/giu],
  ['gentle',/\b(turn) (too hard|too fast|too quickly|too sharply)\b[^.;?!\n]{0,16}\b(people|boxes|passengers|cargo) (?:go |goes |can )?(flying|fall|fly|tumble|spill)\b/giu],
  ['balance',/\b(?:keep|maintain) (?:your |the )?(balance) (?:on|while riding) (?:a |an |the |your )?(?:constantly )?(spinning|moving|rolling|wobbling|tilting) (poles?|logs?|platforms?|beams?|pipes?)\b/giu],
  ['balance',/\b(tilt),? (balance)\b[^.;?!\n]{0,28}\b(load|boxes?|coffin|stretcher)\b[^.;?!\n]{0,35}\b(falling|tumbling|spilling|slipping)\b/giu],
  ['edge',/\b(navigate|move|guide|roll)\b[^.;?!\n]{0,32}\b(platforms?|ledges?) and (ramps?|slopes?)\b (?:while avoiding|without) (falling off|falling|slipping off)\b/giu],
  ['cursor',/\b(?:use |using |with )?(?:the |a |your )?(cursor|mouse|pointer)[ -]based (aiming) (?:system |controls? )?(?:and |with )?(?:fully )?(manual) (movement)\b/giu],
  ['cursor',/\b(WASD|keyboard|arrow keys)\b[^.;?!\n]{0,18}\b(movement|move)\b[^.;?!\n]{0,20}\b(precise aiming|manual aiming|aim precisely|aim manually)\b (?:with|using) (?:your |the )?(mouse|cursor)\b/giu],
  ['direct',/\b(?:character |player )?(moves?) (?:directly )?in the (direction) of (?:an? |the |your )?(analogu?e? stick|joystick|left stick)\b/giu],
  ['direct',/\b(push|tilt) (?:your |the )?(analogu?e? stick|joystick|left stick) to (move) in (?:the |that )?(direction)(?: you want)?\b/giu],
  ['height',/\b(hold)(?: down)? (?:your |the )?(jump(?: key| button)?) (longer|down) to (jump higher|go higher|reach greater heights)\b/giu],
  ['height',/\b(?:the )?(longer) you (hold) (?:down )?(?:the )?(jump(?: key| button)?),? the (higher) you (jump|go|rise)\b/giu],
  ['lift',/\b(hold)(?: down)?(?: (?:the |your )?(?:button|action key|space|key|jump button))? (?:to )?(charge|build power|power up)[^.;!?\n]{0,24}\b(release|let go) to (leap|jump|launch|swing|throw|serve|kick)\b/giu],
  ['redirect',/\b(adjust|change|control|correct) (?:your |the )?(direction|path|trajectory|landing point) (?:while |in )?(mid-air|in midair|airborne|in the air)\b/giu]
]
const zh=[
  ['follow',/((?:训练|练习)(?:项目|任务|场景|课程))[^。！？；\n]{0,16}(跟枪|追踪目标|目标跟踪)[、，和与](甩枪|快速定位)[、，和与](目标切换|切换目标)/gu],
  ['follow',/(?:持续|不断|手动|反复)(调整|移动|控制)(?:你的)?(光标|取景框|镜头|星标|指针|准星)[^。！？；\n]{0,16}(对准|跟随|跟上|追踪)(?:不断)?(移动|飞行|飘动|运动)(?:中)?的?(目标|圆点|图形|物体|主体)/gu],
  ['reverse',/(?:玩家|你|您)(?:可以|能够|需要|必须)?(控制|操控|让)[^。！？；\n]{0,9}(前后移动|左右移动|往返移动|向前和向后移动|来回移动)[^。！？；\n]{0,16}(?:。 *)?[^。！？；\n]{0,15}(?:持续|保持|一直)(?:朝|往|向|沿)(同一方向|一个方向)(前进|滚动|移动|行驶)[^。！？；\n]{0,16}(加速|变快|快|更快|速度越高)[^。！？；\n]{0,11}(?:打破|失去|破坏|难以保持|难以维持)(平衡)/gu],
  ['rudder',/(加速)(?:需要|要)(时间)[，、 ]*(转向|转弯)(?:需要|要|必须)(预判|提前量|提前操作)/gu],
  ['rudder',/(?:提前|提早)(松开|松手|刹车|回正|转向)(?:方向键|转向键|油门)?[^。！？；\n]{0,15}(惯性|余势)[^。！？；\n]{0,10}(打滑|转向|过弯|偏离|滑出|前进)/gu],
  ['rudder',/(松开|放开)(方向键|转向键|方向盘)[^。！？；\n]{0,7}(依然|仍会|还会|继续)(?:继续)?(转弯|转向|打滑|滑行)/gu],
  ['gentle',/(急转弯|猛打方向|转弯太急|急转向)[^。！？；\n]{0,9}(乘客|货物|箱子|货箱|乘员|行李)[^。！？；\n]{0,5}(飞出去|撒满|撒出|洒落|掉下|飞出|甩出|跌落|摔下|掉落)/gu],
  ['balance',/(?:在|站在)(?:不断|正在)?(旋转|滚动|移动|摇晃|倾斜)(?:的)?(杆|平台|木板|原木|圆木|木桩|横杆|圆盘)(?:上|上面)(保持|维持)(?:身体)?(平衡)/gu],
  ['balance',/(保持|维持|控制)(担架|木板|箱子|平台|车辆|平衡车|吊篮|木筏)(?:的)?(平衡)[^。！？；\n]{0,15}(?:坠落|跌落|掉落|摔下|翻倒|落水)[^。！？；\n]{0,10}(折返|重来|失败|重新开始)/gu],
  ['balance',/(?:在|骑着)(独轮车|平衡车|单车|单轮车)上?(保持|维持)(平衡)(?:的同时|时还要|时也要)[^。！？；\n]{0,12}(扔给|传递|传给|接住|躲避)/gu],
  ['balance',/(?:不断|持续|反复)(倾斜|摆动)[、，](调整)(?:担架|木箱|箱子|棺材|木板)(?:的)?(角度)[^。！？；\n]{0,25}(翻出去|掉下|翻倒|跌落)/gu],
  ['cursor',/(?:用|使用|依靠|通过) *(WASD|方向键|键盘) *(?:键)?(?:进行|来)?(移动|走位)[，、 ]*(?:并|同时|再)?(?:用|使用|通过)(鼠标|光标)(?:进行|来)?(精确瞄准|精细瞄准|手动瞄准|精确定位)/giu],
  ['direct',/(推动|按下|拨动)(?:左)?(摇杆|Analog Stick)(?:就|便|即)?(?:可以|可|会|能)?(?:朝|沿|往)[^。！？；\n]{0,7}(方向)(移动|前进)/giu],
  ['height',/(按住|长按)(跳跃键|跳跃按钮|跳键|起跳键)(?:时间|的时间)?(越长|越久)[， ]*(?:你|就|可以|能|角色|会|将){0,4}(跳得越高|跳得更高|跳越高)/gu],
  ['height',/(提前松开|提早松开|松开)(跳跃键|跳跃按钮|跳键|起跳键)[^。！？；\n]{0,9}(降低|减少|缩短)(?:起跳|跳跃|腾空)(高度|距离|时间)/gu],
  ['lift',/(按住|长按)(?:按键|鼠标|跳跃键|按钮|空格键)?[）) ]?(蓄力)[^。！？；\n]{0,17}(松开|松手|放开)(?:按键|鼠标|空格键|按钮|后|时|即可|就能){0,3}(跳起|起跳|出手|发球|击球|跃起|投出)/gu],
  ['redirect',/(?:在)?(空中|半空中)(?:仍|还|也|时|依然|可以|能|继续){0,4}(调整|修正|改变)(?:自己的|移动|跳跃|角色的)?(方向|轨迹|落点)/gu]
]
const boundary=/[。！？；.!?;\n]/u
const no=/不能|不可以|不可|不必|不再|不要|不需要|不支持|无需|无须|未开放|尚未|不能够|没有|不允许|搁置|废止|取消开发|不予采用|无效操作|曾经可以|过时的|未完成|未实现|无法|不会|不用|不要求|并非|并不|未提供|取消|被移除|不可用|禁止|移除了|并无|废弃|已删|摆脱|未推出|自动|代劳|系统帮|替你|计划加入|考虑加入|未来版本|计划在|希望加入|即将推出|将加入|拟加入|电影中|影片中|照片中|拍出|拍摄|录像|宣传片|视频中|仅供展示|愿望清单|演示视频|过场动画|剧情里|预告|观看|购买|仅作演示|只是演示|规划中|将在未来|如果以后|若能|如果可以|有人说|据传|故事里|剧情设定|希望能|考虑让|可能会|传言|计划让|有望|将来|会考虑|希望开发|前作|续作|其他游戏|聊天|赠品|解锁成就|\b(?:automatic(?:ally)?|autopilot|auto[- ]?(?:aim|targeting|steering|tracking|lock)|passive|not|never|no(?: longer)?|without(?! falling off\b| slipping off\b| falling\b)|nor|cannot|can['’]t|won['’]t|don['’]t|doesn['’]t|couldn['’]t|isn['’]t|aren['’]t|avoid having to|instead of|required only to watch|would like|plans? to|planned|planning to|unavailable|not yet|disabled|removed|ignore|disregard|deprecated|obsolete|abandoned|cancelled|canceled|in development|coming soon|will be added|future update|incoming update|next update|next patch|if implemented|cutscene|watch as|movie|movies|film|films|ads?|trailer|footage|teaser|wishlist|advert|achievement|animated|merchandise|dlc|cosmetic|preview video|previous game|upcoming|other games?|buy|purchase|screenshots?|rumou?r)\b/iu
const observer=/属于敌人|帮你|别人|代替你|只需旁观|由(?:系统|同伴|电脑|其他人|AI|NPC|他人)|剧情中|队友会|会替你|系统会|被安排|敌方会|展示了|故事中|想象|例如有人|介绍视频|过场中|\b(?:performed by|controlled by|watch the|handled by|other players|the ai|meanwhile|cinematic|advertisement|rumor|performed for you|imagine|hypothetical|in the trailer)\b/iu
const actor=/(?:旁人|敌人|敌队|对手|敌方|敌军|盟友|同伴|队友|其他玩家|其他角色|电脑|系统|搭档|机器人|同桌玩家|其余玩家|其余角色|另一名玩家|旁边的人|别人|AI|敌机|NPC|队长|助手|观众|摄像机|镜头|提示|他们|怪物)(?:们|会|将|总是|可|可以|必须|能够|能|只需|都|来|也|需要|帮忙|负责|正在|自己|自行|主动|使用|试图|的|技能|能力|角色|来帮你|正在|完成|操作|[， ,：:]){0,9}$|\b(?:npc[s]?|monsters?|enemies|enemy|opponents?|teammates?|allies|bots?|robots?|the rest of the team|other characters?|they|he|she|ai|computer|system|other players?|assistant|opposing team|guards?|rivals?|camera|ships?)\b(?:['’]s)?(?:\s+(?:will|can|could|may|might|need to|must|should|are|automatically|also|to|help|help you|have to|always|their|own|use|using|do|perform|try to|that|who|now|the|a|have|learn to)){0,6}\s*[:,]?\s*$/iu
const revoked=/^(?:[.。；;!！,，—\s]+)(?:(?:实际上|这些|本项|不过|但|此项|该|该功能|这种|此|以上|此操作|操作|已|是|均|都|被|将|由|实际|只|仅|尚未|还|仍){0,5}(?:移除|取消|删除|系统代办|电脑完成|自动|不可用|未实现|未开放|无法|展示|系统完成|系统执行|只作展示|没有实现)|(?:(?:but|that feature|it|this|these controls|this feature|is|are|was|has|been|will|only|currently|now|actually|performed|by|the)\s+){0,7}(?:disabled|removed|not (?:available|implemented|supported)|unavailable|automatically|automatic|npc|computer|ai)\b)/iu
function status(text,m,type){
  const start=m.index,size=m[0].length,raw=m[0]
  const before=text.slice(Math.max(0,start-158),start),lead=before.split(boundary).at(-1)
  const after=text.slice(start+size,start+size+93),tail=after.split(boundary)[0]
  const heading=before.match(/([^。！？；.!?;\n]{1,70})[：:]\s*\n(?:[ •·◆*-]*[^\n。！？]{0,20})$/u)?.[1]||''
  // “不再点地移动，而是用方向键”否定的是旧输入。只切开明确更正了主语和谓词的前半句。
  const scope=type==='cursor'&&/(?:不再(?:使用|通过|靠|用)?(?:点击|点地|点选)(?:操作|鼠标|地面|来|进行|控制|移动|角色|人物|行走){1,6}[，,] *而是|instead of (?:using )?(?:point-and-click|clicking|click-to-move)(?: to move (?:your|the) (?:character|avatar|player))?, *(?:we|you) (?:rely on|use) )$/iu.test(lead)&&
    !/(?:cannot|can['’]t|do not|not (?:possible|true)|不允许|不支持|传闻|预告|演示|不会|未实现|只需观看|他人|队友|敌人|自动|NPC|system|trailer|watch)/iu.test(lead)?'':lead
  const sentence=scope+raw+tail
  if(no.test(sentence)||no.test(heading)||revoked.test(after))return 'blocked'
  if((/想要$/u.test(lead)&&!(type==='balance'&&/的同时/u.test(raw)&&/要把|还要|仍需/u.test(raw)))||actor.test(lead)||actor.test(heading)||observer.test(sentence)||observer.test(heading)||
    /(?:别|不|未|勿|无|非|并非|不准|为你|代你|能否|是否|设想|只能观看|计划|准备加入|未来可以|本来|打算|选择让|让它|据说|假如|叫做|名为|《|“|「|["'])\s*$/u.test(lead)||
    /(?:由|交给|交由|属于)(?:同伴|AI|系统|敌人|电脑|队友|他人|NPC)|\b(?:by|for) (?:the |an? )?(?:ai|npc|enemy|computer|opponent)\b/iu.test(raw+tail)||
    /^(?:[》」”"]|[^。！？.!?\n]{0,12}[？?])/u.test(after)||
    /[？?《》「」“”]/u.test(raw)||
    /\b(?:if only|would you|should we|could you|hope to|wish to|you won['’]t need to|might add)\b/iu.test(lead))return 'reject'
  if(/(?:拍|捕捉|记录|收集).{0,30}(?:图片|照片|画面|影像|视频)|\b(?:photograph|portraits?|photos?|images? of|videos? of|movies? of)\b/iu.test(sentence))return 'reject'
  if(type==='reverse'&&/(?:[.。]\s*[^.。]{0,15}(?:敌人|对手|队友|好友|其他玩家|同伴|他们|你以外|\b(?:the other|enemies|others|teammates?|opponents?|they|he|she)\b))/iu.test(raw))return 'reject'
  if(type==='follow'&&/追踪进度|回放|战绩|自动锁定|视线跟踪|眼球追踪|面部|数据统计|锁住|员工|雇佣|解锁角色|观战|eye[- ]tracking|progress|spectators?|analysts?|statistics|face tracking|replay|lock-on|locked on|management|roster|coaching|manag(?:e|ing) a team/iu.test(sentence))return 'reject'
  if(['rudder','reverse','gentle','balance','edge'].includes(type)&&/市场|份额|金融|感情|叙事|经济|道德|工作与生活|成长|法则|谈判|配置|材质|抗锯齿|更新|修复|重播|军心|视频|亮度|提案|\b(?:market|diplomacy|replay|rendering|configuration|video|economy|economics|prices|budget|strategy shift|narrative|story|player stats|patch notes?|politics|rebalancing)\b/iu.test(sentence))return 'reject'
  if(type==='lift'&&/(?:提前松手|跳过|自动|取消|失败|重置|skip|fail|reset|cancel)/iu.test(raw+tail))return 'reject'
  if(['cursor','direct','redirect'].includes(type)&&/(?:视角控制|按键设置|游戏菜单|回放|视角旋转|设置|镜头方向|控制台命令|方向盘|平衡性|球体飞行|子弹|投射物|菜单|设置|camera angle|menu|configuration|key bindings?|camera direction|particles?|projectiles?|trajectory of|missiles?|bullets?|equipment|view mode|replay)/iu.test(sentence))return 'reject'
  return 'ok'
}
export function inspect(text,locale){
  const hits=[],denied=new Set()
  if(!['english','schinese'].includes(locale)||typeof text!=='string'||!text||text.length>400000)return {hits,denied}
  for(const [type,rx] of locale==='english'?en:zh){
    for(const m of text.matchAll(rx)){
      if(/[\r\n\u2028\u2029]/u.test(m[0]))continue
      const verdict=status(text,m,type)
      if(verdict==='blocked')denied.add(type)
      if(verdict!=='ok')continue
      const words=[...new Set(m.slice(1).filter(Boolean))]
      if(words.length>=3)hits.push({type,at:m.index,size:m[0].length,words})
    }
  }
  return {hits,denied}
}
export function extract(text,locale){
  const {hits,denied}=inspect(text,locale)
  return hits.filter(h=>!denied.has(h.type))
}
