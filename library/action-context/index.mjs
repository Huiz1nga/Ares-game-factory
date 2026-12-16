// Isolate what the author wants to do before matching verbs. No plan,
// catalogue, defaults or side effects. Offsets always refer to the raw text.
import {rankActions} from '../verb-rank/index.mjs'
import {describeMechanism} from '../decision-contracts/index.mjs'
import {excludedMoves} from '../../studio/forge/boundaries.mjs'

const quotes=new Map([['《','》'],['「','」'],['『','』'],['【','】'],['“','”'],['‘','’'],['"','"'],["'","'"]])
const ref='◊'
function shield(raw,ignored){
  const stack=[],positions=[]
  let s='',open
  for(let i=0;i<raw.length;i++){
    const c=raw[i]
    if(stack.length&&stack.at(-1)===c){
      stack.pop()
      if(!stack.length)ignored.push({kind:'quote',at:open,size:i+1-open,text:raw.slice(open,i+1)})
    }else if(quotes.has(c)&&!(c==="'"&&/[a-z\d]/i.test(raw[i-1]||''))){
      if(!stack.length)open=i
      stack.push(quotes.get(c))
    }else if(!stack.length){
      if(/[》」』】”’]/.test(c))return null
      if(/[^\S\r\n]/u.test(c))continue
      s+=c;positions.push(i);continue
    }
    s+=ref;positions.push(i)
  }
  if(stack.length)return null
  const read=(a,b)=>{
    const at=positions[a],end=positions[b-1]+1
    return {at,size:end-at,text:raw.slice(at,end)}
  }
  return {s,read}
}

// Split only at a change of speaker/role or a marked turn. Keep the rest
// of a sentence intact so that timing across commas remains available.
const turn=/[，,。；;：:！？!?\r\n、]+|而是|但是|不过|可是|但(?=我|想|要|只|别|不|这次|现在|手动|亲自|自己)|轮到我|至于我|现在我|这(?:回|次)我|(?<![让叫替要说])我(?:自己|本人)(?=要|想|来|负责)|(?<![不没])真正想|(?<![不计核估预结清换合打推盘运决])算了(?!算|一下|吧?(?:[，,。；;！!?？]|$))|改主意了?|改口了?|说错了?|想了想还是/g
// A refusal of delegated input can be followed immediately by the player's
// own move. Keep both spans in the original string, including UTF-16 offsets.
const manualStart=/^(?:同时|但|也|仍然|还是|只|就)*(?:要我|要|想|让我|请让我|希望|我要|我想|允许)?(?:手动|亲手|亲自|自己|我自己|我来|由我)/
const delegate=/(?:自动|代我|替我|帮我|系统|电脑|AI|机器人|程序)/i
const pairedControl=/(?:不管|不论|无论)?是?(?:手动(?:或者|或是?|还是|和|跟|与|及|也不要|也不想|也别)自动|自动(?:或者|或是?|还是|和|跟|与|及|也不要|也不想|也别)手动)/
const controlPrefix=/^(?:\p{Extended_Pictographic}\uFE0F?)*(?:我|请|也|再|就|同时|绝对|千万|先|不要再|都|这次|还是|又|更|这回|希望|无论|不管|不论)*(?:拒绝|不想要?|别|不要|不愿意?|不用|不允许|不接受|不希望|不需要|不准|不许|禁止|不能|无需|不(?=自动|手动|让(?:系统|电脑|AI|机器人|程序)))/iu
const controlSuffix=/(?:也|都|一律)?(?:不行|不要了?|不接受|不允许|不想要?|不需要|禁止|免了|别用|别做|不能用)(?:啊|吧)?$/
function controlDenial(t){
  if(!delegate.test(t)&&!/(?:手动|自己|亲手|亲自)/.test(t))return false
  return controlPrefix.test(t)||controlSuffix.test(t)||/^(?:自动|代我|帮我|替我).{1,48}(?:也|还)?(?:不想|别|不要|拒绝)(?:让我|自己|手动)/.test(t)
}
function split(s){
  const parts=[]
  let pos=0
  function push(end){
    if(end<=pos)return
    const t=s.slice(pos,end)
    if(controlPrefix.test(t)&&delegate.test(t)&&!past.test(t)&&!scenery.test(t)&&!mentioned.test(t)){
      const resume=/(?:自动|代我|替我|帮我|系统|电脑|AI|机器人|程序).{1,50}?(?=(?:但(?:是)?|同时|而是|仍然|只|就)?(?:我(?:只|就|更)?(?:想|要)|想|要|只想|只要|让我)(?:自己|亲手|亲自|手动)|(?:我来|由我)(?:亲自|手动)?)/i.exec(t)
      if(resume&&!/(?:不|别|替|代|帮|给|让|希望不)$/.test(resume[0])){
        const b=pos+resume.index+resume[0].length
        parts.push({a:pos,b,t:s.slice(pos,b)},{a:b,b:end,t:s.slice(b,end)})
        return
      }
    }
    // In uninterrupted speech "不想做 X 只想做 Y" has no punctuation.
    const cut=/(?:不想要?|不要|不用|别|不做|不玩).{2,60}?(?=(?:我(?:就|只|更)?(?:想|要)|只想|只要|只做|就想|换成|改做|改成))/.exec(t)
    if(cut&&!/(?:让|替|告诉|对|把|将|帮|说).{0,25}$/.test(cut[0])&&!otherActor.test(t)&&!observed.test(t)&&!past.test(t)&&!scenery.test(t)){
      const b=pos+cut.index+cut[0].length
      parts.push({a:pos,b,t:s.slice(pos,b)},{a:b,b:end,t:s.slice(b,end)})
    }else parts.push({a:pos,b:end,t})
  }
  for(const m of s.matchAll(turn)){
    const sep=/^[，,。；;：:！？!?\r\n、]/.test(m[0])
    push(m.index)
    pos=m.index+(sep?m[0].length:0)
  }
  push(s.length)
  return parts
}

const past=/旧(?:的)?(?:版|稿|方案|玩法|作)|老版|老办法|上(?:个|一|一[个次])(?:版本|版|次|局|轮|回|方案|原型)|上一把|上回|上次|原作(?:里|是|只有|有|中|的)|原版(?:是|里|中|有|做)|原来(?:是|在|想|说|的|做|玩)|之前|从前|以前|曾经|原先|原计划|早就|最初|起初|本来|原本|一开始想|刚才(?:想|说|提|那)|玩过|做过|见过|当时|当初|早先/
const otherActor=/^(?:我(?:的)?|有个|有位|那个)?(?:别人|朋友|同事|同学|老板|室友|主播|他们|她们|对手|队友|其他人|有人|人家|他|她)(?!的|给我挑|的确)|(?:看|演示|由|让|交给|是|有)(?:到|见|着|了|过|个)?(?:AI|有人|小人|行人|路人|别人|其他玩家)|(?:自动|代我|替我)(?:推箱|推木箱|开车|搭桥|踩踏板|拍照|出牌|过弯|跳跃)/i
const mentioned=/写着|写的是|招牌|标语|台本|解说|旁白|旁边看|找一款|搜一款|查一下|搜索|搜个|搜一下|推荐一款|类似的游戏/
const observed=/(?:看|见|围观|听|刷到|观摩|展示|演示|让|叫|交给|交由|由)(?:到|见|过|着|了|一下|一眼|看|的是|的)?(?:别人|别的玩家|其他人|人家|人玩|他|她|朋友|好友|室友|同学|主播|队友|对手|路人|小孩|机器人|电脑|系统|角色|主角|场景里|敌人|小怪|NPC)|(?:别人|其他人|朋友|室友|同学|队友|主播|同事|对方|有人|他|她|他们|网上|网友|大家)(?:都|还|在|想|要|喜欢|推荐|说|提议|建议|让我|叫我|觉得|会|玩|正|负责|来)|(?:^|让|由|给|是|有)(?:npc|电脑|机器人|系统|路人|配角|观众|主播|对手|敌人|小怪|其他玩家)|(?:只|就)(?:是|想|要)?(?:围观|看热闹|看[看着]?别人|旁观)|代我|替我玩|自动帮我|演示用|旁观|看看就好|别人(?:在|把|推|开|跳|搭|做|玩|自己)|直播|回放|录像|视频里|视频中|教程|说明书|操作说明|宣传片|举个?例|例子|示例|比如|打个比方|听说/i
const scenery=/背景(?!下)|场景里|远处(?:有|是|的)|布景|装饰|壁纸|贴图|封面|海报|过场|演出|动画|台词|旁白|字幕|故事里|剧情[里中]|镜头|插画|图标|屏保|音效|剪辑|展示|描绘|画出|配乐|旁边[有的]|只看|观赏|(?:的|种)(?:感觉|画面|视觉|美术|画风|风格|手感|配色|操作感)|^(?:(?:我|就|请|只|仅|要|想|改|换|借|参考|用|当|是|让|保留|一下|成|的|作|把|◊))*(?:画面|画风|美术|配色|视觉|手感|操控感|操作感|光影|风格|色调)|(?:只|仅|就)(?:想|要)?(?:借|取|参考|看|用|保留).{0,35}(?:画面|风格|美术|视觉|手感|配色|画风|色调|光影)/
const preserve=/(?:别|不(?:要|用|必)?)(?:改|动|换|调整|替换|去掉|取消).{1,40}(?:玩法|机制|动作|规则|画面|画风|手感)|(?:别|不要|不用|不必|不)(?:再|给我|帮我|随便)?(?:(?:把|将).{1,44}(?:改成|换成|改为|替换)|(?:替换|换|改|动|删|去掉|取消|改变|调整)(?:掉|了|原|旧|以前|之前|玩法|机制|手感|画风|画面|动作|规则|方案|设置|这个|那|成|为|$)|(?:玩法|机制|规则).{0,3}(?:调整|更新|改动|变化))|(?:保留|保持|继续用).{0,24}(?:玩法|机制|规则|不变|原样)$|(?:保留|保持|沿用|照旧|维持)(?:原先|原来|以前|当前|现在|旧版|上次|原有|之前|原版|这个|这套|我的)?的?(?:核心)?(?:玩法|机制|操作|动作|设定|规则|方案|画面|画风|手感)|(?:不动|不改|不变|照旧|留着|别动|别改|保持原样)$/
const no=/(?:不想要?|并非|没有要|没(?:有)?(?:想|让|叫|说要|打算)|不打算|不考虑|不接受|不允许|不希望|不要|不需要|不喜欢|不爱|不愿意?|不准|不必|不用|不是|禁止|禁用|无须|无需|拒绝|去掉|取消|剔除|删掉|舍弃|放弃|排除掉|不再|不做|不玩|不加|不选|不带|不含|不搞|不让|不许|不碰|不(?:靠|用|开|推|踩|按|建|搭|跳|捡|采|连|拍|驾|转|玩|走|打|选|换|调|跑|滑|飞|躲|卖|收|运|派|送|接|给|分|挑|合|点|踢|建|摆|穿|出牌)|(?<![区分别个识特类性])别(?!人|的|称|名|处|针|样))/
const suffix=/(?:就|先|都|还是)?(?:算了|免了|作废|划掉|去掉|不要了?|不做了?|放一边|不考虑了?|先搁着|别加了?|别做了?|取消了?|不想玩了?|不需要了?)吧?$/
const uncertain=/在.{2,35}(?:和|与).{2,35}二选一|除了.+(?:都行|随便|都可以|以外|之外)|不是不|并非不|不一定|不排斥|不排除|不反对|不能不|没有不|(?:别|不要|不想|不必|不能)(?:再)?(?:只|光|仅|太|一直|总是|没有|不)|不确定|没想好|没决定|犹豫|拿不准|要不要|要么|或者|(?:不知道|想问).{0,12}能不能|(?:能不能|可不可以)(?:不|别)|替我(?:选|决定)|让我自己(?:定|选)|自己挑玩法|还在想|也许|假如|假设|如果|除非/
const correction=/^(?:后来|最终|最后|现在|这次|这回)(?:我)?(?:还是|决定|确定|选定)|^(?:(?:我|现在|还是|后来|干脆|再|那|就|然后|这次|请|最后|最终|先|想|要|玩法|核心玩法|直接))*(?:改成|改为|改玩|改做|改用|换成|换为|改回|换回|改主意了?|改口了?|说错了?|算了|想了想还是|反悔了?|不对$|作废$)/
const self=/^(?:但|可是|不过|而是|至于|轮到|现在|这次|这回|实际(?:上)?|真正|后来|最后|最终|那(?:么)?|还是|就|请|另外|其实|只|更|最|也|还)*(?:我(?:们|来|负责|本人|自己|亲自|亲手|想|要|希望|打算|把|在|能|得|就|只|更|也|真正|的玩法|实际|这[次回]|现在)|亲[自手]|自己|由我|让我|玩家自己|新玩法|玩法|核心|主玩法|想|要|希望|做的是|决定|来个|做个|做成|改成|换成|保留|加上)/
const explicit=/^(?:玩家|而是|轮到我|这(?:次|回)|现在|新玩法|玩法|核心玩法|真正想|我(?:自己|本人|亲[自手]|来|想|要|希望|负责|只|更)|自己|亲[自手])|(?:就行|就好|即可)$/
const contrast=/^(?:但是|但|不过|可是|而是|轮到|至于|真正)/

// Compressed oral verbs where rankActions requires two longer, non-overlapping
// tokens. Each supplement still needs both a specific action and its object.
const short=[
  ['deck.switch',/(?:手动|自己|亲手|亲自|我来|由我|我负责)(?:来|去|负责)?(换)(卡牌|牌)(?!照|号|子|匾|桌|面|店|名)/],
  ['fly.sweep',/(?:调(?:整)?(?:高度|高低)|升降|滑翔|飞行|飞着|空中)(?:来|去|再)?(穿过?|钻过?)(环|圈)/],
  ['pulse.pulse',/(?:跟着|跟随|合着|照着)?(打|敲)(拍子|节拍|鼓点)/],
  ['logic.switch',/(压住|踩上)(踏板|机关|开关)/],
  ['expedition.sweep',/(采)(贝壳?)/]
]
function rank(t){
  const found=rankActions(t)
  if(found.length||/跳舞|指挥|音乐会|表演|体操|演奏|配音|配乐|穿环节|打拍子机|贸易|买卖|销售|装饰|摄影|钓鱼/.test(t))return found
  for(const [code,re] of short){
    const m=re.exec(t)
    if(!m)continue
    const at=m.index+m[0].length-m[1].length-m[2].length
    const [engine,pattern]=code.split('.')
    const verb={at,size:m[1].length},object={at:at+verb.size,size:m[2].length}
    return [{code,reason:describeMechanism({engine,pattern}).verb,evidence:{at,size:verb.size+object.size,verb,object,constraint:null}}]
  }
  return []
}

// Returns proposals only. Never recover a default from the full raw text when
// guarded is true. On ambiguity or conflicting instructions, ask the author.
export function actionContext(raw){
  const ignored=[],blocked=new Set(),active=[]
  let ambiguous=false,mode='',lockPlay=false
  const result=(actions=[])=>({actions,blocked:[...blocked],ignored,guarded:ambiguous||!!ignored.length,ambiguous})
  if(typeof raw!=='string'||!raw.trim()||raw.length>1200){ambiguous=true;return result()}
  const masked=shield(raw,ignored)
  if(!masked){ambiguous=true;return result()}
  const {s,read}=masked
  const ignore=(p,kind)=>ignored.push({kind,...read(p.a,p.b)})
  const retire=kind=>{for(const p of active.splice(0))ignore(p,kind)}
  function deny(p){
    const previous=ignored.at(-1)
    ignore(p,'refusal')
    const location=read(p.a,p.b),sentence=location.text
    // Ordinary speech quotes can enclose the verb under a refusal. Never
    // promote a quote, nor treat the title of a rejected work as an action.
    const quoted=/^(?:我|请|这次|现在|就|先)*(?:不要|不想|拒绝|别|去掉|不需要|不玩)(?:做|玩|再)?\s*[“"'‘]([^“”"'‘’]{1,80})[”"'’]$/.exec(sentence)
    const source=quoted?quoted[1]:p.t.replace(contrast,'')
    // “手动或自动” and “自动或手动” share one object. A manual
    // refusal must survive regardless of which controller comes first.
    const input=source.replace(pairedControl,'手动')
    const bare=input.replace(controlSuffix,'').replace(suffix,'')
    let t=(delegate.test(bare)?bare.replace(controlPrefix,''):bare.replace(no,''))
      .replace(/^(?:也|都|再|同时|这次|不管|无论|一律|请|绝对|千万|希望|先|就|更|还)+/,'')
    // Only an immediately adjacent refusal can supply an omitted object.
    // Never turn an ellipsis into a positive recommendation.
    if(previous?.kind==='refusal'&&/^[，,、\s]+$/.test(raw.slice(previous.at+previous.size,location.at))){
      const last=previous.text.replace(/\s+/gu,'').replace(controlPrefix,'').replace(controlSuffix,'')
      if(/^(?:手动|自己|亲手|亲自)$/.test(t)&&/^(?:全?自动|代我|替我|帮我)/.test(last))
        t=last.replace(/^(?:全?自动|代我|替我|帮我)+/,'')
      else if(last==='手动'&&/^全?自动/.test(t))t=t.replace(/^全?自动/,'')
    }
    if(t==='手动'&&pairedControl.test(source)){
      // Both modes refused without a named action. Only use a single adjacent
      // object to restrict the menu. Do not guess from older subjects.
      const last=active.at(-1)
      if(last&&/^[，,、。；;]+$/.test(s.slice(last.b,p.a))){
        const prior=s.slice(last.a,last.b)
        const matches=rank(prior)
        const ids=matches.length?new Set(matches.map(x=>x.code)):excludedMoves(prior)
        if(ids.size===1)blocked.add([...ids][0])
      }
      ambiguous=true
      return
    }
    if(delegate.test(t)){
      // Never run a second unguarded rank or a blanket "换牌" rule.
      // Common, unavoidable costs (e.g. drawing a new card) still apply.
      for(const code of excludedMoves(t,rank))blocked.add(code)
      return
    }
    for(const code of excludedMoves(t))blocked.add(code)
    for(const {code} of rank(t))blocked.add(code)
    if(/长按|按住|蓄力/.test(t))blocked.add('jump.pulse')
    if(/换牌|替换.{0,3}牌/.test(t))blocked.add('deck.switch')
  }
  for(const p of split(s)){
    const {b,t}=p
    let a=p.a
    const body=t.replace(contrast,'')
    if(!body||/^◊+$/.test(body))continue
    if(mode==='observer'&&contrast.test(t)&&manualStart.test(body)&&!/(?:我|玩家)/.test(body)&&
       /^(?:我(?:的)?)?(?:朋友|别人|同事|同学|室友|他们|他|她)/.test(ignored.at(-1)?.text||'')){
      ignore(p,'observer');continue
    }
    if(mode==='speech'&&!contrast.test(t)&&!/^现在|^这次|^我自己|^我本人|^真正/.test(t)){ignore(p,'observer');mode='observer';continue}
    if(/^(?:我|后来|还是|就|先|算了|这次|现在)*(?:不想了|不要了|不做了|不玩了|不考虑了|都别做了|撤回|作废了)$/.test(body)){
      for(const old of active.splice(0))deny({...old,t:s.slice(old.a,old.b)})
      ignore(p,'refusal');mode='';continue
    }
    if(/^(?:这|那|上面|前面|刚才)(?:句|个|段|些|说的|提到的)?(?:其实|原本|只)?是.{1,15}(?:说的|提议的|建议的|要求的)$/.test(body)||/^(?:这|那|上面|前面|刚才)(?:句|个|段|些|说的|提到的)?(?:只|就|仅)?(?:是|当作)(?:个|一个|在)?(?:举例|例子|示例|旧方案|旧版|原方案|旧稿|背景|参考|比方)/.test(body)){
      retire('reference');ignore(p,'reference');mode='reference';continue
    }
    const choosing=delegate.test(body)&&/手动|亲手|自己/.test(body)&&/(?:选哪|用哪|哪个好|哪种好|哪个更|哪个合适|(?:手动还是自动|自动还是手动)$)/.test(body)
    const either=choosing||/.+还是.+(?:好[呀呢吗]?|呢|吗)$/.test(body)||/^(?:还是).+(?:好[呀呢吗]?|呢|吗)$/.test(body)||/(?:我想|想要|要做|需要|到底).{2,40}还是(?!算了|决定|改|换|想|要)/.test(body)
    // Selecting a new card in a round is different from picking a game.
    let scope=body.replace(/(?:替我|让我自己)选(?=(?:一张)?(?:新牌|旧牌|手牌|卡牌|牌(?!照|子)))/g,'选')
    if(controlDenial(body)){
      scope=scope.replace(pairedControl,'手动')
      if(/(?:手动.{1,20}或者自动|自动.{1,20}或者手动).{1,20}(?:都|一律)(?:不|别)/.test(scope))scope=scope.replace('或者','和')
    }
    if(either||uncertain.test(scope)||/^(?:我)?(?:先)?(?:别|不要|不用).{0,4}(?:建议|推荐|替我选)/.test(scope)){
      ambiguous=true;ignore(p,'uncertain');continue
    }
    if(preserve.test(body)){
      if(/玩法|机制|规则|动作/.test(body)&&!/^(?:只|仅)(?:换|改)(?:玩法|机制)/.test(body))lockPlay=true
      ignore(p,'preserve');mode='';continue
    }
    if(past.test(body)&&!correction.test(body)&&!/(?:把|将).{1,40}(?:改成|换成|改为|换为)/.test(body)&&!/(?:照|沿用|保留|继续|还是用|想再玩).{0,5}(?:原|旧|老|以前|之前)/.test(body)){
      ignore(p,'history');mode='history';continue
    }
    // A negative about who operates is a refusal, not a spectator action.
    // Keep observer/history/quote guards for other speakers and old drafts.
    if(controlDenial(body)&&!scenery.test(body)&&!mentioned.test(body)&&
       !/^(?:我(?:的)?)?(?:朋友|别人|室友|同事|同学|他|她|对方|他们|队友|主播)|^(?:我)?(?:只看|围观|看到|听到)|(?:说|示范|建议|推荐|提议|声称)/.test(body)){
      deny(p);mode='refusal';continue
    }
    // A picture on a board can supply the setting. It does not narrate
    // subsequent commands for the player as a spectator would.
    if(/招牌.{0,4}(?:画着|印着|装饰着)/.test(body)&&!observed.test(body)&&!otherActor.test(body)){
      ignore(p,'reference');mode='reference';continue
    }
    if(observed.test(body)||otherActor.test(body)||mentioned.test(body)){ignore(p,'observer');mode=/(?:说|建议|推荐|提议|举例|例子|比如)$/.test(body)?'speech':'observer';continue}
    if(scenery.test(body)||/自动驾驶|^(?:改成|换成|改为)(?:夜景|雪地|霓虹|水墨|黑白|复古|沙漠|灵敏|顺滑|丝滑|惯性)$/.test(body)){
      if(/^(?:(?:这|那|它|刚才说的|前面)(?:个|句|种|段)?)?(?:只|仅|就)(?:是|当|用|借|参考|作|要|取)(?:借|个|它的|其)?(?:画面|风格|手感|画风|视觉|美术)(?:参考|而已|就好|就行)?$/.test(body))retire('reference')
      ignore(p,'reference');mode='reference';continue
    }
    if(correction.test(body)){
      retire('superseded');mode=''
      if(/^(?:那就|就|我)?(?:算了|改主意了?|说错了?|改口了?|不对|反悔了?|作废)$/.test(body)){
        ignore(p,'correction');continue
      }
      const end=a+t.indexOf(body)+body.match(correction)[0].length
      ignore({a,b:end},'correction')
      if(end===b)continue
      a=end
    }
    const answer=mode==='refusal'&&(manualStart.test(body)||/^再(?:看|按).{0,7}(?:预算|行情).{0,4}(?:自己|亲自|我来)(?:报价|定价|选择|决定)/.test(body)||/^(?:是(?!否|不是)|只(?!有|能)|那么还是)/.test(t))
    // The art clause is complete when the author starts a new control instruction.
    // An observer, a quote, or scenery on its own still cannot supply a verb.
    const resumePlay=mode==='reference'&&/^(?:玩法(?:要|是|就|想)?|玩(?!具|家)|(?:玩家|角色|人物|主角)(?:要|能|得|需要|必须|可以)|操控|控制|亲手|把相邻.{1,7}(?:交换|换位|对调))/.test(body)
    if(mode&&!answer&&!resumePlay&&!self.test(t)&&!explicit.test(t)&&!contrast.test(t)&&!no.test(body)&&!suffix.test(body)){
      if(mode==='refusal'&&(s[a-1]==='、'||/^(?:以及|和|还有|也|再)/.test(t)))deny(p)
      else ignore(p,mode==='refusal'?'uncertain':mode)
      continue
    }
    mode=''
    const pair=/^(?:(?:我|想|请|打算|帮我|要|就))*(?:把|将)(.+?)(?:改成|换成|改为|换为|换做)(.+)$/.exec(body)
    if(pair&&!no.test(body)&&!/(?:每次|过关|换取|手牌|新卡|新牌|金币|能量)/.test(body)){
      retire('superseded')
      const cut=b-pair[2].length
      ignore({a,b:cut},'superseded')
      active.push({a:cut,b});continue
    }
    if(no.test(body)||suffix.test(body)){
      deny(p);mode='refusal';continue
    }
    // Join adjacent steps only. A dropped interjection, prior draft or
    // rejection must not lend its verb, object or timing to another clause.
    const prev=active.at(-1)
    if(prev&&/^[，,：:、]+$/.test(s.slice(prev.b,a)))prev.b=b
    else active.push({a,b})
  }
  if(lockPlay){retire('preserve');return result()}
  const actions=[]
  for(const {a,b} of active){
    for(const {code,reason,evidence:e} of rank(s.slice(a,b))){
      const shift=span=>span&&read(a+span.at,a+span.at+span.size)
      if(s.slice(a+e.at,a+e.at+e.size).includes(ref))continue
      if(blocked.has(code)||blocked.has(code.split('.')[0])){ambiguous=true;continue}
      if(actions.some(r=>r.code===code))continue
      const evidence={...shift(e),verb:shift(e.verb),object:shift(e.object),constraint:shift(e.constraint)}
      actions.push({code,reason,evidence,strong:false})
    }
  }
  return result(ambiguous?[]:actions.slice(0,3))
}
