// 只读取同语、同一段中的指令和动作关系。两个锚点不能跨字段拼接。
import {spec} from './contract.mjs'
const zh=[
  ['meter',/(按键音|按键声音)(?:效|反馈|回馈)[^。！？;\n]{0,26}(音符)(?:有|带有|拥有)(?:专属|独立|独有|真)?(乐器音效|音效|键音|KEY音)/giu,
    /(?:(演奏数据统计系统|音乐成绩系统|节奏统计系统|演奏反馈系统)\s*)?(?:提供|包含|拥有|设置)(?:可调节|可调整|高)?(?:精度|时间|时机)?的?(误差提示器|时机偏差|早晚偏差|偏差提示)[^。！？;\n]{0,18}(演奏数据|成绩统计|演奏统计|演奏分析)/gu,240],
  ['keyTone',/(按键音|按键声音)(?:效|反馈|回馈)[^。！？;\n]{0,26}(音符)(?:有|带有|拥有)(?:专属|独立|独有|真)?(乐器音效|音效|键音|KEY音)/giu],
  ['beat',/(?:踩在|跟着|跟随|随着)(节拍|节奏)(?:上)?(连续击中|敲击|击打|点按|按下)(?:[一二三四五六七八九0-9或个轨道的全部]{0,16})(音符|按键|按钮|鼓点|节拍键)/gu],
  ['beat',/(?:跟着|随着|按照|踩准)(乐曲|歌曲|乐曲的|音乐|音乐的)(节奏|节拍)(敲打|敲击|按下|点按)(和太鼓|太鼓|鼓面|按键|按钮|音符|鼓点)/gu],
  ['beat',/(?:在|数到|对准)(?:歌曲|音乐|乐曲)?(第[一二三四五六七八九十0-9]{1,2}拍)(?:处|时|上)?(按下|点击|轻按|敲击|点按)(空格键|鼓面|鼓点|节奏键|按钮)/gu],
  ['move',/(?:玩家|你|您|请)(?:将|必须|需|要|可|可以|需要)?(跟随|配合|跟着|踩准)(?:音乐的|音乐|歌曲的|乐曲)?(节拍|节奏)(移动|跳跃|进攻|舞动|攻击|闪躲)/gu],
  ['move',/(踩准|跟着|跟随)(节拍|拍点)(?:进行|发动|即时)(攻击|进攻|移动|跳跃)[^。！？;\n]{0,12}(更高伤害|额外伤害|更高分数|额外分数)/gu],
  ['rising',/(?:玩家|你|您)(?:必须|要|需要)(?:一边)?(配合|跟上|跟随)(?:不断|逐步|逐渐)(加速|加快)的(?:音乐|歌曲|乐曲)?(BPM|节奏|节拍)[^。！？;\n]{0,36}(作战|对抗|打拍子|击打|演奏)/giu,
    /(击败|通过|完成)[^。！？;\n]{0,28}(BPM|速度|节奏|节拍)[^。！？;\n]{0,6}(加快|加速|提高)/giu,55],
  ['answer',/(?:抓准|看准|把握|找准|抓住)(时机)[，、 ]?(格挡|闪避|招架)[、， ]*(?:闪避|格挡|招架)?(?:和|与|并|再|后|、|，|并且){1,3}(反击|还击|回击)/gu],
  ['answer',/(闪避|躲避|招架|格挡)(?:、|和|再|并|后|与|，){1,2}(?:招架|格挡|闪避)?(?:和|再|并|后|，|、|与){0,2}(反击|还击)[^。！？;\n]{0,25}(?:把握|抓住|抓准|看准|掌握)(时机)/gu],
  ['answer',/(?:通过|利用|抓住)(?:精准|适时|刹那|瞬间|精确|及时)(?:的)?(格挡|闪避|招架)(?:即可|可以|能|可)(发动|触发|进行)(?:强劲|强力|有力)?(反击|还击)/gu],
  ['evade',/(?:观察|看清|读懂)(?:地面|提示|预兆|动作)[，,](?:侧身|及时|立刻)?(闪避|躲避)[，,](再行|然后|再|接着)(反击|还击)/gu],
  ['state',/(?:依照|根据|依靠|随着)(敌人|对手|对方)(状态|动作)(?:的)?(变化)[^。！？;\n]{0,24}(?:依据|依照|根据)(玩家|你|自身)与(?:对手|敌人|对方)[^。！？;\n]{0,9}(时机)(?:而|所)?(?:变化|改变)(?:的)?[「“]?(反应攻击|反击|回应|回击)/gu]
]
const en=[
  ['meter',/\b(key sounds?|key ?tones?|keysounds?)\b[^.!?\n]{0,55}\b(notes?) (?:have|has|feature|features|play|plays) (?:individual |unique |its own )?(instrument sounds?|sound effects?)\b/giu,
    /\b(timing feedback|timing indicator)\b[^.!?;\n]{0,29}\b(result analysis|performance statistics)\b/giu,480],
  ['keyTone',/\b(key sounds?|key ?tones?|keysounds?)\b[^.!?\n]{0,55}\b(notes?) (?:have|has|feature|features|play|plays) (?:individual |unique |its own )?(instrument sounds?|sound effects?)\b/giu],
  ['beat',/\b(press|hit|tap|click)(?: the (?:button|key))? (?:right )?(?:on|to) (every|each|the) (beat)(?: of (?:the )?(?:song|music|track))? to (move|jump|play|score|perform|dance)\b/giu],
  ['beat',/\b(press|hit|tap) (?:the )?(space bar|spacebar|button|key) on (?:the )?(first|second|third|fourth|fifth|sixth|seventh|eighth|[0-9]+th) (beat)\b/giu],
  ['move',/\b(move|jump|step|dance|strike|dodge)(?: bullets| attacks)? (?:on|to) the (beat|rhythm) (?:of (?:the |a )?(drum|music|song|track)|to (navigate|advance|move|bring))\b/giu],
  ['answer',/\b(time) (?:your|each) (blocks?|parries|dodges?)[, ]+(?:(?:dodges?|parries|blocks?)[, ]+)?(?:and |then |or )?(counters?|counterattacks?)\b/giu],
  ['evade',/\b(dodge|roll|sidestep)(?: roll)? to (avoid|evade) (?:an? |the )?(counter-?attack|retaliation|attack),? (?:and )?then (finish|counter|strike|follow up)\b/giu],
  ['cue',/\b(pressing|press|tap|tapping) (?:the )?(action button|button|key) (in sync with|in time with|as you see) (?:the )?(animations?|visual cues?) (?:will |to )?(increases?|boosts?) (damage|score|points)\b/giu]
]
const barrier=/[。！；.!;\n\r]/u
const negative=/不再|不能|不会|无法|无需|不用|不需要|不要求|不必|不允许|不支持|未提供|未开放|并非|没有|无须|自动|代劳|无需操作|仅供观看|不可以|禁止|请勿|不要|相反|取消|移除|尚未|已删|暂不|尚无|计划|即将|筹备|希望加入|还不能|不需|不支持|或许|可能加入|将来|未来版本|预告|预计|可望|拟在|规划|开发中|打算|未来更新|想象|只看|\b(?:not|no|never|without|can't|cannot|won't|don't|doesn't|isn't|isn’t|can’t|don’t|won’t|no longer|automati(?:c|cally)|autoplay|cancelled|removed|disabled|optional video|in development|soon|plans? to|planning|imagined|upcoming|future|wishlist|haven't|doesn’t|hasn't|rather than|instead of|ignore|obsolete|you wish)\b/iu
const context=/(?:剧中|视频|配角|预告片|成就|预想|电影|过场|旁白|录播|回放|观众|观看|旁观|主播|广告|仅演示|购买|前作|续作|其他游戏|别的游戏|截图|录像|心愿单|员工|亮度|字幕|新闻|动画中|展览|宣传片|设想|加载画面)|\b(?:credits?|adverts?|trailer|sequel|dlc|previous (?:title|game)|video|cutscene|cinematic|movie|advertising|advertisement|achievements?|imagine|hypothetical|demo footage|watch|replay|footage|spectator|streamer|purchase|earlier game|other games?|screenshot|gallery|ad|film|fictional)\b/iu
const actor=/(?:舞者|替身|替身演员|替补|示范者|表演者|路人|旁人|别人|队友|对手|敌人|敌方|搭档|同伴|电脑|系统|怪物|机器人|人偶|他们|NPC|AI|敌军|其他玩家|对方|观众|对面)(?:也|就|会|能|需要|将|能够|来|帮|帮你|可|替你|负责|的|操作|必须|都|可以|时|，|：|、|\s){0,6}$|\b(?:they|he|she|npcs?|bots?|allies|opponents?|teammates?|enemies|enemy|rivals?|characters?|others|computer|ai|robots?|system|other players?)\b(?:\s+(?:are|may|can|will|do|must|need to|also|to|have to|always|the|who|that|try to|able to)){0,5}[\s:,]*$/iu
function check(t,m){
  const at=m.index,end=at+m[0].length
  const lead=t.slice(Math.max(0,at-125),at),before=lead.split(barrier).at(-1)
  const rest=t.slice(end,end+95),tail=rest.split(barrier)[0]
  const heading=lead.match(/([^\n。.!！？]{1,66})[:：]\s*\n\s*(?:[-*•] *)?$/u)?.[1]||''
  const scope=before+m[0]+tail
  // 前置撤回、外设校准或观摩他人的操作不适合作证。
  if(/(?:该功能|此操作|此功能|以下操作|此模式).{0,9}(?:移除|不支持|取消|停用|禁用)|\b(?:this|that|the following) (?:feature|input|mode|control|action) (?:is |has been |was )?(?:disabled|removed|not available|unavailable|unsupported)\b/iu.test(lead.split(/[。！.!;；\n]/u).slice(-2).join(' ')))return 'deny'
  if(/演示|展示.{0,12}如何|示范|同步设备|校准|设备测试|节拍测试器|\b(?:recordings?|demonstrates?|demonstration|calibrat(?:e|ion|ing)|sync(?:hroni[sz]e)? (?:your |the )?(?:device|hardware|display|controller))\b/iu.test(scope+heading))return 'reject'
  if(negative.test(scope)||negative.test(heading)||/^[。！.!；;,\s，]+(?:目前|这|此|已|但|该功能|该操作|功能|已被|系统|操作|尚|仍|只|实际上){0,4}(?:取消|移除|自动|尚未开放|不支持|不可用|已废弃|未实现|禁用)|^[.!,;\s]+(?:this|it|these controls|that feature) (?:is |was |has been )?(?:removed|unavailable|disabled|not supported|automatic|done for you)/iu.test(rest))return 'deny'
  if(context.test(scope)||context.test(heading)||actor.test(before)||actor.test(heading)||/[？?]/u.test(scope)||
    /(?:“|「|《|‘|["']|所谓|例如|如果|假若|别|希望|并非|剧情|据说|试图|非|不|禁止|并未|未|没|只要观看|并不是|能否|是否|让他|让它|让她|让对方|让你的人物)\s*$/u.test(before)||
    /(?:由|交给|留给)(?:AI|电脑|敌人|队友|系统|他们|其他玩家|助手)|\b(?:by (?:the |an? )?(?:computer|ai|enemy|bot)|if only|would like|hope to|want to add)\b/iu.test(scope))return 'reject'
  return 'ok'
}
function part(m){
  const words=m.slice(1).filter(Boolean)
  return {at:m.index,size:m[0].length,words}
}
export function inspect(text,locale){
  const hits=[],denied=new Set()
  if(typeof text!=='string'||!text||text.length>400000||!['schinese','english'].includes(locale))return {hits,denied}
  for(const [type,left,right,maxGap] of locale==='schinese'?zh:en){
    for(const m of text.matchAll(left)){
      const a=check(text,m)
      if(a==='deny')denied.add(type)
      if(a!=='ok')continue
      const parts=[part(m)]
      if(right){
        const stop=m.index+m[0].length
        const sample=text.slice(stop,stop+maxGap+115)
        const second=sample.matchAll(right).next().value
        if(!second||second.index>maxGap)continue
        const between=sample.slice(0,second.index)
        if(/[\r\n?？]|(?:下一章|另一模式|另一款|其他模式|不同模式|previous game|other mode|another mode)/iu.test(between)||context.test(between)||negative.test(between))continue
        second.index+=stop
        const b=check(text,second)
        if(b==='deny')denied.add(type)
        if(b!=='ok')continue
        parts.push(part(second))
      }
      const words=parts.flatMap(x=>x.words)
      const at=parts[0].at,size=parts.at(-1).at+parts.at(-1).size-at
      if(/[\r\n\u2028\u2029]/u.test(text.slice(at,at+size))||words.length<3||words.some(w=>!w||w.length>24))continue
      hits.push({type,at,size,words,parts})
    }
  }
  return {hits,denied}
}
export function extract(text,locale){
  const {hits,denied}=inspect(text,locale)
  return hits.filter(h=>!denied.has(h.type))
}
export function select(sources){
  const denied=new Set(),items=[]
  for(const source of sources){
    const result=inspect(source.text,source.locale)
    for(const k of result.denied)denied.add(k)
    if(source.nameCheck==='same')for(const hit of result.hits)items.push({source,hit})
  }
  const seen=new Map()
  for(const item of items){
    const {hit:{type}}=item
    if(denied.has(type))continue
    const existing=seen.get(type)
    if(!existing||existing.source.locale==='english'&&item.source.locale==='schinese')seen.set(type,item)
  }
  if(seen.has('meter')&&!denied.has('keyTone'))seen.delete('keyTone')
  if(denied.has('keyTone')||denied.has('meter')){seen.delete('keyTone');seen.delete('meter')}
  const distinct=[...seen.values()]
  const direct=distinct.filter(x=>spec(x.hit.type).confidence==='strong')
  const family=new Set(distinct.map(x=>spec(x.hit.type).engine))
  const blocked=items.filter(x=>denied.has(x.hit.type)).length
  // 不凭标题或备案选择主玩法，不把一种语言的动作与另一种的条件拼在一起。
  if(family.size>1||direct.length>1)return {items,blocked,conflict:true}
  return {items,blocked,chosen:direct[0]||(distinct.length===1?distinct[0]:undefined),conflict:!direct.length&&distinct.length>1}
}
