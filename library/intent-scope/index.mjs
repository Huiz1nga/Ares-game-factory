// Chinese intent preflight. All offsets are UTF-16 half-open ranges in the unmodified input.
// No title lookup, generation, engine selection, capability inference or storage.
import {cardTrade} from './inventory.mjs'
const quotes = new Map([['《','》'],['「','」'],['『','』'],['“','”'],['‘','’'],['【','】'],['"','"'],["'","'"]])
function shield(raw) {
  const stack = [], units = raw.split('')
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i]
    if (stack.length && stack.at(-1) === ch) {
      stack.pop()
      units[i] = '◊'
      continue
    }
    if (quotes.has(ch) && !(ch === "'" && /[a-z0-9]/i.test(raw[i-1] || ''))) stack.push(quotes.get(ch))
    if (stack.length) units[i] = '◊'
  }
  return {mask:units.join(''), unclosed:stack.length > 0}
}

const roleWords = [
  ['art',/^(?:画面|美术|视觉|画风|配色|光照|色调|场景风格)/],
  ['feel',/^(?:手感|操控|操作感|操作响应|响应速度|按键)/],
  ['play',/^(?:玩法|机制|核心玩法|游戏规则)/]
]
const roleOf = s => roleWords.find(([,re])=>re.test(s))?.[0] || null
const head = /^(?:我(?:们)?|请|麻烦|我希望|可以|希望|最好|能不能|能否|想玩的|想要的|也|又|先|就|暂时|绝对|一定|想|请你|要|能|只|是|的|更|偏|用|必须|得|务必|需要|想要|保留|喜欢|做成|做个|做|加上|加|参考|借|有|玩|支持|提供|让|还|再)+/
const removeLead = s => s.replace(/^(?:我(?:们)?|请|希望|既|又|也|但|不过|可是|然而|更|想玩的|想要的|又|只|更|要|是|喜欢|必须|一定|不用|最好|优先|最重要的是|想|保留|用|做成|加上|参考|需要|做|玩|偏|会|能|有|加|让|支持|提供|得)+/,'')
function nucleus(part) {
  let text = part.text.normalize('NFKC').toLowerCase().replace(/\s/g,'')
  for (const [role,re] of roleWords) if (role===part.role) text=text.replace(re,'')
  return removeLead(text).replace(/[。！？!?.]/g,'')
}
const short = (s,n=10) => {
  const units = Array.from(s.replace(/\s+/g,' ').trim())
  return units.length>n ? units.slice(0,n-1).join('')+'…' : units.join('')
}
const positive = /^(?:我|请|要|想|保留|更想|只要|改为|改成|需要|希望|让|必须|请给|偏好|能否|可以|可以有|最重要|优先|把|能不能|能用)/
const hardNo = /不想要|不要用|别再用|别用(?!力)|不希望|不想|不接受|不允许|不需要|不喜欢|不要|不用(?!说)|不必|不能(?:有|是|用|加|带|做|玩|提供|出现)|拒绝|禁止|禁用|免去|去掉|剔除|取消掉|取消(?!键)|不含|不采用|不使用|不考虑|不参考|不包含|不加入|不做|不玩|不加|不选|不带|不能联网|不能联机|不联机|不联网|排除掉|排除|不是|(?<![分区别特识个告性类])别(?!的|处|人|称|名|针|致|样|扭)/
const transitions = /而是|但是|不过|可是|然而|(?<!不)但(?:是)?|却(?:想|要)?|换成|改为|改成|更想|只想|只要(?!是)|也(?=不|别)|又(?=不|别)/g
const unclear = /不能同时|(?:之后|以后|之前|以前|期间|时才|当.{1,12}时)(?:不要|不想|禁止|别|不能|不用)|(?:不要|不用|不想|别).{1,14}(?:也行|也可以|都行|都行吧|的时候|的那种|就做|才做|就去|也没关系)$|不强求|并不是不|不怎么|不至于|未必|不能完全|不排除|除非.{1,30}才|(?:不想|不要|别|不能|不用)(?:再|去)?(?:取消|禁止|去掉|删除|禁用|排除|没有|不(?!用)|舍弃)|要不要|想不想|(?:不要|别)(?:丢|失去|弄丢|丢失)|(?:暂时|部分|有时|偶尔|这次|只在|仅在).{0,14}(?:别用|不要|不能有|不用)|不是不|并非不|不能不|不能没有|不可不|没有不|不一定|不怎么|不太(?:想|喜欢|需要)|不排斥|不完全|不全是|(?:不要|不想|别|不用|并非|不希望)(?:做得|做成|有|来|给我|让我|让|再|加|要)?(?:只|仅|光|太|过于|所有|全部|每(?:次|局|回|场|关|轮|天|隔|.{1,6}都)|总是|一直|频繁|先.{1,30}再)|(?:开场|开局|结尾|前期|后期|第一关|只在.{1,15}|时候|阶段)(?:时|里)?(?:不要|别|不用|不想)|(?:少点|少放|少来|尽量少|别太多|少一些|少一点)/
const goal = /^(?:不要|别|不能|不想)(?:被|让.{1,8}被)|^(?:不|避免)(?:触发|惊动|碰到|落入|弄丢|被).{1,18}(?:才能|才算|才得|就能|即可|通过|过关|得分)/
const inference = /排除(?:掉)?(?:所有|那些|这些|一切)?(?:不合格|不合法|不符合|法|错误|不符|不对|不可能|不合理|无效|错误的|多余|嫌疑|重复|干扰|[一二两三四五六七八九十\d]+[个名张扇项种位条])|(?:玩家|线索|依据|证据|推断|推理|核对|逐一|逐项|一步步|先后|逐步|利用|根据).{0,18}排除/
const preference = /优先|为主|为辅|最重要|其次|有余力|有空再|有时间再|尽量|可有可无|以后(?:再)?做|以后(?:再)?加|暂缓|次要|可选项|择一|只能(?:做|选|留|保留)一|宁可|宁愿/
const negList = /以及|或者|还有|或(?!许)|和(?!风|平|谐|缓|好)|与(?!其)/g
const leadingTurn = /^(?:可是|但是|然而|不过|但(?!凡)|而是|可(?=别|不要|不想)|却)/
const joinCue = /(?:同时|一边|既想|既要|还要|又要|又想|既能|想|又能|两套|两种)/
const special = /^(?:(?:我|我们)?(?:还)?(?:没想好|没想清楚|拿不准|拿不定主意|在想)|(?:请)?(?:帮我)?(?:比较|选|对比|推荐)(?:一下|一下吧)?|都(?:可以|行|要)|(?:两|三|这几)(?:件事|项|个|种)(?:缺一不可|都要|都行)|先后都行|(?:如果)?只能(?:选|做|留)(?:一项|一个)|还有|好的|嗯|我想|能不能|请)$/


// Both preflights work on their own quote-masked copy. Keep the actual object
// separate from the full clause so neither consumer needs to synthesise text.
const authorNo=/(?:不要|不想要?|没(?:有)?打算|不打算|不需要|不用|不希望|不是|别(?!处|人|的|致|名|针))/
const playerAct=/(?:玩家|角色|每(?:一)?(?:次|回合|轮)|我(?:想|要|来)|希望|自己|亲自|亲手|手动|让我|点击|按下|才能|才算|过关|得分|触发|的时候|之后|以后|换成|改成)/
const manualChoice=/(?:自己|亲手|亲自|手动)(?:来)?(?:选|挑|放|摆|决定|操作|控制|操控|分配|判断|调|转|走|移动|搭配|按|点)/
const artWord=/^(?:◊+|水墨|黑白|霓虹|木刻|油画|炭笔|水彩|像素|暖色|冷色)(?:风格|风|色调)?$/
const stage=/^(?:只?把|将|用|拿)?(.{1,90}?)(?:(?:仅仅|只是|仅是|只|仅|就|都|全|统统|纯粹|不过)?(?:拿来|用来)?(?:当作|作为|用作|当成|当|做|作|是)|只用于)(?:个|些|一下)?(?:背景(?:和材料|图|板)?|场景装饰|装饰(?:物|品)?|摆设|道具|布景|背景素材|素材|材料|贴图)(?:而已|罢了|就够了?|就好|就行|用的?)?$/
const still=/^(?:(?:都|全|它们|这些|那些|这几个|上面这些|只|仅|就|纯粹)+)(?:是|用作|作为|当成|当作|当|做|作)(?:摆设|背景|装饰|布景|素材|材料|贴图)(?:而已|罢了|就好|就行)?$/
const removal=/^(.{1,64}?)(?:也|都|全|全都|全给我|通通|统统|先|给我|全部)?(?:撤了|撤掉|撤下|撤去|去掉|移除|删掉|删除|作废)(?:了|吧|掉|就行)?$/
const pairedNo=/^(?:但是|但|我|请|这次|也|并|本来|根本|压根|其实)*(?:没(?:有)?打算|不打算)(.+)$/
const noUse=/^(.{1,26}?)(?:也|都)?不(?:拿来|用来|用于)(.+)$/
const explicitNo=/^(?:我|也|又|更|那就|绝对|全程|坚持|请|先|再|就|这次)*(?:不|不能)(踢|开车|跳|打球|打牌|比(?:赛|拼)|抢|驾驶|经营|拍照|滑翔|抽牌|竞速|飞行|跳跃|赛车|跑步|走路)(.*)$/
const clueAction=/^排除(?:掉)?(?:[^，。；]{0,22}(?:不符|不对|不合|对不上|不一致|不可能|错误|矛盾|无效|不匹配|不相符|重复)的|法)/
const listLead=/^(?:请|我|想|只想|我们|希望|可以|打算|亲自|自己|要求|需要|要|动作|玩法|画面|画风|手感|也)+$/
const keepRefs=/^(?:(?:我|还|就|原来|原先|之前|这|那|是|的|同样|保留|沿用|继续用|用|选|请|只|要|先|固定|让)*)(?:[一二两三四几]|[1-9])(?:个|位|款|份|格|组|项|种)?(?:参考|来源|素材|作品|游戏)?(?:都|先|还|原位|分工|谁负责什么都)?(?:不动|不变|保留|留着|照旧|别动|别换|别改|不换|不改)?$/

// Split explicit back-to-back requests. Avoid treating "区别" or a second
// negative in a correction ("不是说不要…") as the start of a new request.
function fragments(s) {
 const cuts=[0]
 if(/^(?:如果|假如|只在|要是|每当|前半|后半|某些|也许|当|除非|开场|开局|第一关|偶尔|暂时)/.test(s))return [0,s.length]
 for(const m of s.matchAll(/不要|不想|不需要|没(?:有)?打算|不打算|不是|(?<![分区别特识个告性类])别(?!处|人|的|名|致|针)|(?=(?:我要|我想|我来|只想|只要|我自己|让我自己|我亲自|是想|而是|而不是|但(?:是)?我?没(?:有)?打算))/g)){
   const i=m.index,lead=s.slice(cuts.at(-1),i)
   if(!lead||/^(?:不是说?|并非|没有说|不是让|我不是说?|并不是说?|别说|不要说|没说)$/.test(lead))continue
   if(!m[0]){
     if(/(?:别|不要|不用|不是|不需要|不想|没打算|不打算|不要再|别再)$/.test(lead))continue
     const next=s.slice(i)
     if(/^而不是/.test(next)){cuts.push(i+1);continue}
     if(/^但/.test(next)){cuts.push(i);continue}
     if(/^(?:而是|是想)/.test(next)&&/没(?:有)?打算|不打算/.test(lead)){cuts.push(i);continue}
     if(/^而是|^是想/.test(next))continue
     // "不是要我自己…" and "别让我自己…" are still governed by the negation.
     if(authorNo.test(lead)&&!/(?:让|要|叫|是|由|请|想|如果|让我|告诉|替|我说的|因为|以为|觉得|认定|以为我|认为|说|理解成|变成|改成)$/.test(lead))cuts.push(i)
     continue
   }
   if(/(?:也|又)$/.test(lead)&&authorNo.test(lead)&&/(?:没(?:有)?打算|不打算)/.test(lead+m[0])){
     cuts.push(i-1);continue
   }
   if(listLead.test(lead)||/^(?:别|不要|不想|请别|不用|我不想|不需要|禁止|不是|我不是|没打算)$/.test(lead))continue
   if(/(?:但|却|也|又|而|还是|并|只|才|的|我|如果|要是|能|和|与|或|及|还|绝对|就|所以|然后|再|时|开场|开局|前期|第一关|暂时|偶尔|结尾|后期|时候|之后|以后|只在|都|也就|能不能)$/.test(lead))continue
   if(/^(?:不要因为|别因为)/.test(lead))continue
   if(/^(?:不要|别|不想|不用|没打算|不需要|我不要|我不想).+/.test(lead)||
      /^(?:想|我要|我想|我说的|我喜欢|请|我来|让我|我只|我自己|我亲|要|亲自|自己|我希望|只想|保留|先|把|只做|只要)/.test(lead)||
      manualChoice.test(lead)||stage.test(lead)||/(?:就好|就行|就够了|[：:])$/.test(lead))cuts.push(i)
 }
 cuts.push(s.length)
 return cuts
}

export function scopedClauses(mask) {
 const chunks=[]
 function add(start,end,kind='plain',from=start,to=end){
   if(end>start&&from<to)chunks.push({start,end,kind,from,to})
 }
 const bits=[...mask.matchAll(/[^，,。；;！!？?\n\r]+/g)]
 for(let i=0;i<bits.length;i++){
   const b=bits[i],t=b[0].trim()
   if(!t)continue
   const start=b.index+b[0].indexOf(t),end=start+t.length
   const previous=chunks.at(-1)
   const before=previous?mask.slice(previous.start,previous.end):''
   if(keepRefs.test(t)&&/参考|来源|素材|作品|游戏|格|款/.test(t)&&/原来|原位|还是|照旧|保留|留着|沿用|都别|别动|不动|不变|不换|不改/.test(t)){
     add(start,end,'preserve');continue
   }
   if(/^(?:等下|等等|等一下)$/.test(t)&&/^(?:.{1,32}作废|算了|改成|还是|不对)/.test(bits[i+1]?.[0]||'')){
     add(start,end,'aside');continue
   }
   if(still.test(t)){
     if(previous?.kind==='plain'&&/^[，,、 ]+$/.test(mask.slice(previous.end,start))&&
        !playerAct.test(before)&&!authorNo.test(before)&&/(?:有|放着|挂着|摆着|画着|停着|贴着|印着|和|、|与)/.test(before))previous.kind='scenery'
     add(start,end,'aside');continue
   }
   const cuts=fragments(t)
   for(let j=1;j<cuts.length;j++){
     const a=start+cuts[j-1],z=start+cuts[j],s=mask.slice(a,z)
     if(!s.trim())continue
     if(s.endsWith('而')&&mask.slice(z,z+2)==='不是'){add(a,z-1);continue}
     // A comma may occur within a rejected inference. Stop before a new sentence.
     const because=/^(?:我|请|也|千万|绝对)*(?:别|不要|不用|不必|别再)因为/.exec(s)
     if(because){
       const next=bits[i+1]
       const more=z===end&&next&&/^[，, ]+$/.test(mask.slice(end,next.index))&&/^\s*就/.test(next[0])
       const stop=more?next.index+next[0].trimEnd().length:z
       const pair=mask.slice(a+because[0].length,stop).match(/^(.{1,90}?)[，, ]*就(?:给我|让我|觉得我想|以为我想|认定我想|认定要|以为要)?(?:改成|换成|做成|变成|加上)?(.+)$/)
       if(pair&&!/^(?:不|别|没|禁|取消|排除|撤掉|删掉|去掉)/.test(pair[2])&&!/(?:我要|我想|只想|但是|而是|我自己)/.test(pair[2])){
         add(a,stop,'exclude',stop-pair[2].length,stop)
       }else add(a,stop,'uncertain')
       if(more)i++
       continue
     }
     if(/^(?:千万|请|也|我)*(?:别|不要|不用|不想|不是说|不是)(?:我|再|说)?(?:撤掉|撤下|撤了|作废|删掉|去掉|移除|取消|把.+撤掉)/.test(s)){
       add(a,z,'uncertain');continue
     }
     const prefix=/^(?:请|帮我|把|将|麻烦)*(?:撤掉|撤下|撤去|删掉|移除)(.+)$/.exec(s)
     if(prefix&&!playerAct.test(s)&&!authorNo.test(s)&&!/^不|^没|的|以后|后再/.test(prefix[1])){
       add(a,z,'remove',z-prefix[1].length,z);continue
     }
     const match=removal.exec(s)
     if(match&&!playerAct.test(s)&&!authorNo.test(s)&&!/(?:不要|别|不用|没|不|如果|假如|要是|当|正在|取消|条件|按住)/.test(s)){
       const lead=s.match(/^(?:请|麻烦|帮我|给我)*(?:把|将)?/)[0].length
       const last=a+match[1].length
       if(last>a+lead){
         add(a,z,s.includes('作废')?'retract':'remove',a+lead,last)
         continue
       }
     }
     const stagePrefix=/^(?:我想要|我想|我要|想要|请|希望|想)(?:把|用|拿|将|让)(?=.+(?:只|仅|就)(?:做|当|作|用|是))/.exec(s)
     const stageStart=stagePrefix?.[0].length||0,description=s.slice(stageStart)
     const prop=stage.exec(description)
     if(prop&&!playerAct.test(description)&&!authorNo.test(s)&&!artWord.test(prop[1])&&!/不|没|如何|能否|是否|作为|选择|挑选|移动|收集/.test(prop[1])){
       const k=stageStart+description.indexOf(prop[1])
       const place=/^(.{1,16}?(?:时|里|边|上))(?=给.{1,12}(?:放|挂|摆|贴|画))/.exec(prop[1])
       const pos=a+(place?place[1].length:0)
       if(pos>a)add(a,pos)
       add(pos,z,'scenery',pos+k,a+k+prop[1].length);continue
     }
     const made=/^(.{1,22}?)(?:制成|做成|折成|拼成|搭成)的(?=.{1,50}(?:摆在|摆到|排成|连成|放在|放到|挪到|拼在|拖到|移到|堆在|铺在))/.exec(s)
     if(made&&!playerAct.test(made[1])&&!authorNo.test(made[1])&&!/把|将|先|需要|用来|想|要/.test(made[1])){
       add(a,a+made[0].length,'scenery',a,a+made[1].length)
       add(a+made[0].length,z);continue
     }
     const correction=/^(?:我|并|其实)?不是(?!说|不|每|别|没|只)(.{1,64}?)(?:而是|是)(?!否|不|没|别)(.+)$/.exec(s)
     if(correction&&!/(?:还|就|谁|都|也|算|只|总|并不|不|于|既|本来)$/.test(correction[1])&&!/^(?:吗|呢|吧)$/.test(correction[2])){
       const first=a+s.indexOf('不是')+2,second=z-correction[2].length
       add(a,first+correction[1].length,'exclude',first,first+correction[1].length)
       add(second,z);continue
     }
     const even=/^(?:(?:就算|即使|哪怕).{1,30}|(?:长按|按|按住|拖|点|滑|推|拉|转|等|停)(?:得)?(?:久|长|久了|再久|再快|再长|再久了|太久了))也(?:别|不要|不用|不应)(?!不|只|太|每|去掉)(.+)$/.exec(s)
     if(even&&!authorNo.test(s.slice(0,s.indexOf('也')))&&!/我要|我想|只想|但是|而是/.test(even[1])){
       add(a,z,'exclude',z-even[1].length,z);continue
     }
     // "别替我选" alone can mean choosing a reference. Only bind the
     // negative to automation when the speaker states their own operation.
     const delegate=/^(?:请|也|千万)*(?:别|不要|不用)(?:再)?(?:替我|帮我)(?:操作|操控|移动|按键|走路|驾驶|按下|点击|调节|放置|选|决定)(.*)$/.exec(s)
     if(delegate&&manualChoice.test(mask)&&!/(?:玩法|画面|手感|参考|版本|题材|方向|主题|答案|风格)/.test(s)&&
        (delegate[1]||!/(?:选|决定)$/.test(s))){
       const offset=s.search(/替我|帮我/)
       add(a,z,'exclude',a+offset,z);continue
     }
     const notPlan=/^(?:别|不要|不用)(?:再|给我|帮我|让我)*(?:改成|换成|做成|定成|急着定成)(?!不|别)(.+)$/.exec(s)
     if(notPlan){
       add(a,z,'exclude',z-notPlan[1].length,z);continue
     }
     const absolute=/^(?:我|坚持|要求|请)*(?:全程|绝对|坚决)不能(?!不|被|让|没有|只|太|每)(.{1,26})$/.exec(s)
     if(absolute&&!/得分|过关|才能|才算|就会|触发|的时候|必须/.test(absolute[1])){
       add(a,z,'exclude',z-absolute[1].length,z);continue
     }
     const n=pairedNo.exec(s),use=noUse.exec(s),bare=explicitNo.exec(s)
     if(n&&/^(?:不|只|每(?:次|局|回|场|隔|轮|天|.{1,6}都)|先.+再)/.test(n[1])){
       add(a,z,'uncertain');continue
     }
     if(n&&!/^(?:先|把.+的)/.test(n[1])&&!/的.{1,14}$|如何|要不要/.test(n[1])){
       add(a,z,'exclude',z-n[1].length,z);continue
     }
     if(use&&!playerAct.test(use[1])&&!/不|没|别/.test(use[1])&&!/^(?:不|别)/.test(use[2])){
       add(a,z,'exclude',z-use[2].length,z);continue
     }
     if(bare&&!/才|就|也|会|能|每|得分|过关|需要|的时候|^(?:过|到|出|进|的)/.test(bare[2])){
       add(a,z,'exclude',z-bare[1].length-bare[2].length,z);continue
     }
     if(/^(?:每(?:一)?(?:回合|局|轮|次)|游戏中|游戏里|局内).{0,15}(?:选择|决定|判断|选).+还是.+/.test(s)&&!authorNo.test(s)){
       add(a,z,'manual');continue
     }
     if(clueAction.test(s)){add(a,z,'deduction');continue}
     if(manualChoice.test(s)&&!authorNo.test(s)&&!/(?:玩法|画面|手感|参考|方向|主题|哪个|怎么|改成|改为|选项|别替|算了|自己决定$|自己选$)/.test(s)&&
        /(?:让我|由我|我要|我想|我来|我希望|是我|亲手|亲自|手动)/.test(s)){
       add(a,z,'manual');continue
     }
     add(a,z)
   }
 }
 // An absolute prohibition and an explicit obligation on the same verb
 // require clarification. Do not infer a conflict from a scenery word.
 for(const x of chunks){
   if(x.kind!=='exclude'||!/(?:全程|绝对|坚决).{0,3}不(?:能)?$/.test(mask.slice(x.start,x.from)))continue
   const verb=mask.slice(x.from,x.to)
   if(!verb||verb.includes('◊'))continue
   if(chunks.some(y=>{
     if(!['plain','manual'].includes(y.kind))return false
     const want=mask.slice(y.start,y.end)
     const force=/(?:必须|一定要|非得)(?:亲自|自己|亲手|手动)/.exec(want)
     if(!force||authorNo.test(want))return false
     const index=want.indexOf(verb,force.index+force[0].length)
     return index>=0&&(verb.length>1||/^(?:到|进|出|过|向|上|下|起|走|动|开|回|完|$)/.test(want.slice(index+1)))
   })){
     x.kind='uncertain'
     x.from=x.start
   }
 }
 return chunks
}

function splitIntent(raw,mask) {
  const parts = [], signals = new Set()
  let pendingRole = null, carry = null
  function emit(start, end, stance, reason, role, cue='') {
    while (start<end && /\s/.test(raw[start])) start++
    while (end>start && /\s/.test(raw[end-1])) end--
    if (start>=end) return
    const text = raw.slice(start,end),src=mask.slice(start,end)
    const priority = /可有可无|以后|有余力|有空再|有时间再|次要|暂缓/.test(src)?'optional':
      /最重要|优先|为主/.test(src)?'first':/必须|一定要|缺一不可|务必|不可少/.test(src)?'required':'normal'
    parts.push({id:parts.length,start,end,text,stance,reason,role,priority,cue})
    
  }
  function leaf(start,end,inherited,role,reason='wish'){
    const src = mask.slice(start,end)
    const put = (stance,why,from=start,to=end,cue='')=>emit(from,to,stance,why,role,cue)
    if (!src.trim()) return
    if (inherited) {enumerate(start,end,'list','、');return}
    function enumerate(from,to,why,cue){
      let pos=from
      for(const link of mask.slice(from,to).matchAll(negList)){
        const i=from+link.index
        if(i<=pos||i+link[0].length===to)continue
        put('avoid',why,pos,i,cue)
        pos=i+link[0].length
      }
      put('avoid',why,pos,to,cue)
    }
    if (/^(?:如果|假如|若|要是|除非|只要).*(?:不要|不想|不用|不需要)/.test(src)){
      put('uncertain','conditional-limit');return
    }
    if (/^(?:第一|第二|偶尔|只在|仅在|某些|某个|前半|后半)/.test(src)&&hardNo.test(src)){
      put('uncertain','qualified');return
    }
    if (/^(?:别|不要|去掉|禁止|排除|不想|不用|别用|不需要|取消)$/.test(src)){
      put('uncertain','missing-object');return
    }
    if (unclear.test(src)){
      put('uncertain','qualified');return
    }
    if (/^(?:不管|无论|不论)/.test(src) || goal.test(src)) {put('keep','goal');return}
    if (/^(?:不用说|(?:我)?不介意|无所谓|都行|没关系)/.test(src)) {put('context','aside');return}
    if (special.test(src)||(/^(?:我|们|想|要|只|就|玩|能|请|得|来|希望|必须)+$/.test(src))) {put('context','aside');return}
    const except=/^(?:除了|除)(.+?)(?:以外|之外|外)$/.exec(src)
    if(except){
      if (/^(?:[，,、\s]*)(?:还|也|我还)/.test(mask.slice(end))) put('keep','addition')
      else if (/^(?:[，,、\s]*)(?:别的|其他|其余|都)/.test(mask.slice(end))) put('avoid','exception',start+src.indexOf(except[1]),start+src.indexOf(except[1])+except[1].length,'除外')
      else put('uncertain','exception')
      return
    }
    // An attributive restriction has two different objects: e.g. a puzzle without a timer.
    const qualifier=/^(.*?)(没有(?:任何)?|无(?!限|穷|缝|数|法|论|所谓|需)|没(?!有)|不要|不带|不含|不用|不需要|无需|不(?=联网|联机|收费|充值|限时))([^的]{1,18})的(.{1,24})$/.exec(src)
    if (qualifier && (!/^(?:不要|不用|不需要)$/.test(qualifier[2]) || /(?:要|想|找|做|来|玩|喜欢)/.test(qualifier[1]))) {
      const [,pre,marker,obj,after]=qualifier
      if (/^(?:让|把|被|是|去|给|做|提供)/.test(obj)||/^(?:时候|话|同时|部分|那种)/.test(after)){
        put('uncertain','qualified');return
      }
      if (pre&&!/^(?:我|想|要|只|就|找|做|个|有|一|款|点|玩|来|喜欢|给|请|能|做成)+$/.test(pre))put('keep','before-limit',start,start+pre.length)
      const from=start+pre.length+marker.length
      enumerate(from,from+obj.length,'modifier',marker)
      put('keep','qualified-object',end-after.length,end)
      return
    }
    const tail=/(?:就算了|就?(?:不要|不用|不需要)了?|先别加|暂时不做|先去掉)$/.exec(src)
    if(tail&&tail.index){put('avoid','suffix',start,start+tail.index,tail[0]);return}
    // A polite proposal contains a negative character, not a ban. Preserve its offsets.
    const no=hardNo.exec(src.replaceAll('能不能','◊◊◊'))
    if(no){
      const lead=src.slice(0,no.index)
      if(no[0].startsWith('排除')&&inference.test(src)){put('keep','deduction');return}
      if(no[0].startsWith('排除')&&!/^(?:请|请你|明确|要|我想|想要|希望|务必|直接|先)$/.test(lead)){
        put('uncertain','exclusion-or-action');return
      }
      const partCount=parts.length
      const before=lead.replace(/(?:里面|里|中|请|能|先|也|又|并|就|千万|绝对|一定|尽量|暂时|而|并且|还是|可|且)$/,'')
      const left=roleOf(before)?'':before.replace(head,'')
      if (left && !roleOf(left) && !/^(?:我这次|这次|这一局|这个|这一关|设计上|这个游戏|这里|请你)$/.test(left)) {
        put('keep','before-limit',start,start+before.length)
      }
      const unresolvedFrom=parts.length>partCount ? start+no.index : start
      const cue=no[0]
      const offset=/^不能?(联网|联机)$/.test(cue)?cue.length-2:cue.length
      let begin=start+no.index+offset
      const rest=mask.slice(begin,end)
      if(cue==='不是'&&role){
        const pair=/^(.{1,45}?)(?<!还|就|谁|也|只|不)是(?!否|不|谁|没有)(.+)$/.exec(rest)
        if(pair){
          put('avoid','prohibited',begin,begin+pair[1].length,cue)
          put('keep','contrast',end-pair[2].length,end)
          return
        }
      }
      if (/^.{1,20}(?:我要|我想|要玩|要做|想要|要用|(?<!需|主|重|只)要(?!素|求|紧)).+/.test(rest) && !/^把/.test(rest)){
        put('uncertain','joined-negation',unresolvedFrom);return
      }
      if(/^\s*(?:那个|它|那项|这个|这些|那个部分|这样|了|吧|啊)?\s*$/.test(rest)){
        put('uncertain','missing-object',unresolvedFrom);return
      }
      const glue=/^(?:给我|让我|再)?(?:做成|参考|采用|加入|添加|出现|使用|加上|设置|来点|来个)/
      const modifier=glue.exec(rest)
      if(modifier && rest.slice(modifier[0].length).trim()&&!roleOf(rest))begin+=modifier[0].length
      enumerate(begin,end,/先|暂时/.test(lead)?'deferred':'prohibited',cue)
      return
    }
    if (/^(?:我)?(?:希望|想要|想做|想|要|要做成)?(?:没有|没法|无需|不能|不许)/.test(src)){
      put('uncertain','qualified');return
    }
    if (/^(?:无|零)(?:广告|抽卡|内购|充值|战斗|付费|强制|弹窗|社交|联网|氪金)/.test(src)){
      put('avoid','prohibited',start+1,end,src[0]);return
    }
    if (/^(?:不想|排除|别用|不要|不用)/.test(src)||/^(?:还是|或)(?:直接|改成)/.test(src)){
      put('uncertain','ambiguous');return
    }
    if (preference.test(src)) signals.add('priority')
    if (/^(?:如果|假如|只有|除非|要是|若是|万一)/.test(src)&&!preference.test(src)) signals.add('conditional')
    if (/^(?:不光|不仅|不但|不只是|既想|还得|还要|而且|并且|同时|再加上|还想|也想|一边|又想|既要|又要)/.test(src)) signals.add('compound')
    if (/^(?:然后|之后|接着|再来|最后|再去|再把|再做|再用)/.test(src)) signals.add('sequence')
    if (/^(?:要么|或者|或是|二选一|还是(?!要))/.test(src)) signals.add('alternative')
    if (/^(?:如果只能|只能(?:选|做|留)一个)/.test(src)) signals.add('priority')
    // Keep meaningful connective text inside the span. Inner segments never override an outer ban.
    const markers = [
      ['alternative',/或者|或是|还是(?!要)|要么|或(?!许)/g],
      ['sequence',/之后才能|后才能|然后|接着|随后|之后|(?<=.)再(?!次|见|也)/g],
      ['compound',/一边|同时|又想|又要|并且|而且|还想|还要|还得|外加/g]
    ]
    let pos=start
    const cuts=[]
    if(joinCue.test(src)&&!role)markers.push(['compound',/(?:以及|和(?!风|平|谐|缓|好)|与(?!其))/g])
    for(const [kind,rx] of markers) {
      for(const hit of src.matchAll(rx)){
        if (!hit.index||hit.index+hit[0].length===src.length)continue
        if (/^(?:接着|然后|之后|随后)$/.test(src.slice(0,hit.index)))continue
        if (/^(?:我|想|做|要|能|喜欢|也|请|希望|可以|再|就|只|还|有|想玩)+$/.test(src.slice(0,hit.index)))continue
        if(kind==='sequence' && (!/先|然后|随后|之后|等到|接着|后才/.test(src)||preference.test(src)))continue
        if(kind==='alternative'&&/不管|无论|不论|都可以|都能/.test(src))continue
        signals.add(kind)
        cuts.push({at:start+hit.index,len:hit[0].length,kind})
      }
    }
    let how=reason
    for(const {at,len,kind} of cuts.sort((a,b)=>a.at-b.at)){
      if (at<=pos)continue
      put('keep',how,pos,at)
      pos=at+len;how=kind
    }
    put('keep',how,pos,end)
  }
  // Explicitly scoped parts bypass generic connector splitting. Dots and lists
  // are still handled by the original parser in the other parts.
  function* units(){
    for(const part of scopedClauses(mask)){
      if(part.kind!=='plain'){yield part;continue}
      for(const m of mask.slice(part.start,part.end).matchAll(/[^.：:、（）()]+/gu)){
        const s=m[0].trim()
        if(!s)continue
        const start=part.start+m.index+m[0].indexOf(s)
        yield {start,end:start+s.length,kind:'plain'}
      }
    }
  }
  for(const {start,end,kind,from,to} of units()){
    const s=mask.slice(start,end),sep=mask.slice(0,start).trimEnd().at(-1)
    if(kind!=='plain'){
      // A named retraction can supersede one matching earlier request only.
      // Two possible roles or an unresolved pronoun still need a question.
      if(kind==='remove'||kind==='retract'){
        const object=mask.slice(from,to)
        const earlier=parts.filter(p=>p.stance==='keep'&&
          mask.slice(p.start,p.end).replace(/^(?:我想|我|原来|本来|给我|要|请|先|想|用|玩法|手感|画面|画风|背景|采用|参考|选择)+/,'')===object&&
          (!object.includes('◊')||p.text.endsWith(raw.slice(from,to))))
        if(earlier.length>1||/^(?:这个|那个|它|前者|后者|它们)$/.test(object)){
          emit(start,end,'uncertain','ambiguous-retraction',pendingRole)
          pendingRole=carry=null
          continue
        }
        if(earlier.length)Object.assign(earlier[0],{stance:'context',reason:'withdrawn'})
      }
      const stance=kind==='uncertain'?'uncertain':
        ['exclude','remove'].includes(kind)?'avoid':
        ['manual','deduction'].includes(kind)?'keep':'context'
      const role=kind==='scenery'?'art':pendingRole
      const cue=mask.slice(start,from)||mask.slice(to,end)
      let pos=from
      if(stance==='avoid'){
        for(const link of mask.slice(from,to).matchAll(negList)){
          const at=from+link.index
          if(at<=pos||at+link[0].length===to)continue
          emit(pos,at,stance,kind,role,cue)
          pos=at+link[0].length
        }
      }
      emit(pos,to,stance,kind,role,cue)
      pendingRole=null
      carry=stance==='avoid'?parts.at(-1):null
      continue
    }
    const id=parts.length
    const role=roleOf(s.replace(leadingTurn,''))||pendingRole
    pendingRole=null
    if (role && roleWords.some(([k,re])=>k===role&&!s.replace(re,'') )&&/[:：]/.test(mask[end]||'')){
      pendingRole=role;emit(start,end,'context','label',role);continue
    }
    if (preference.test(s)) signals.add('priority')
    if (sep==='、'&&carry&&!positive.test(s)&&!hardNo.test(s)&&!/^(?:无|没|不|除了)/.test(s)){
      leaf(start,end,true,role||carry.role)
    }else if (/^(?:不论|不管|无论|如果|若|要是|除非|假如)/.test(s)){
      leaf(start,end,false,role)
    }else{
      let a=start+(leadingTurn.exec(s)?.[0].length||0),why=a>start?'contrast':'wish'
      for (const link of s.matchAll(transitions)){
        if (!link.index)continue
        const at=start+link.index
        if (at<=a||at+link[0].length===end) continue
        if (/^(?:改为|改成|换成)/.test(link[0])&&/(?:别|不要|不用|不想)(?:把|再把|帮我|将)?/.test(mask.slice(a,at))&&/(?:把|将|别|不要|不想|不用|给我|让我|帮我)$|(?:把|将).+/.test(mask.slice(a,at)))continue
        if (/^(?:只想|更想|只要)/.test(link[0])&&/^(?:我|我们|而|也|现在|就|我现在|不|不要|不想|并非)$/.test(mask.slice(a,at)))continue
        const before=mask.slice(a,at)
        const replace=/^(?:改为|改成|换成)/.test(link[0])&&!hardNo.test(before)&&/^(?:我|想|请|希望|能|帮|要|打算|计划|再|就)*(?:把|将)(.+)$/.exec(before)
        if(replace&&cardTrade(replace[1],mask.slice(at+link[0].length,end)))continue
        if(replace)emit(at-replace[1].length,at,'avoid','replacement',role,link[0])
        else leaf(a,at,false,roleOf(before)||role,why)
        a=at+link[0].length;why='contrast'
      }
      leaf(a,end,false,roleOf(mask.slice(a,end))||role,why)
    }
    if (parts.length>id){
      const p=parts.at(-1)
      carry=p.stance==='avoid'?p:null
    }
  }
  return {parts,signals}
}

// A narrower positive can overlap a broader exclusion. Ask rather than treating
// a substring as proof. The reverse (e.g. keep A, omit an A tutorial) is allowed.
function matchLimit(wants,b) {
  const y=nucleus(b)
  if(!y)return null
  const family=y.replace(/(?:这类|类)?(?:玩法|机制|功能|模式|元素)$/,'')
  let overlap=null
  for(const a of wants){
    if(a.role&&b.role&&a.role!==b.role)continue
    const x=nucleus(a)
    if(x===y)return {kind:'conflict',items:[a,b]}
    if(family.length>=2&&x.includes(family)&&!/[《「『“【]/.test(a.text+b.text))overlap={kind:'scope',items:[a,b]}
  }
  return overlap
}
const captions={
  empty:'这局最想亲手做什么？',
  scope:'这部分想完全去掉，还是限制范围？',
  conflict:'同一项既想保留又想去掉，怎么选？',
  priority:'如果只能先试一项，先做哪项？',
  conditional:'这个条件必须触发后面的动作吗？',
  compound:'这几项必须在同一局里一起生效吗？',
  sequence:'这些步骤必须按原顺序连起来吗？',
  alternative:'想先试哪一种？'
}
function ask(kind,items,focus,flags) {
  const cap=captions[kind]
  const choices=[]
  const refs=items.map(p=>p.id)
  const add=(value,text,parts=[])=>choices.push({value,text,parts})
  const change=()=>add('edit','改写原话')
  let question=cap
  switch(kind){
    case 'empty':add('describe','补一个想做的动作');add('browse','自己挑玩法');break
    case 'conflict':
      question='「'+short(items[1].text)+'」要留下吗？'
      add('keep','保留这项',[items[0].id]);add('avoid','去掉这项',[items[1].id]);change()
      break
    case 'scope':{
      const unclear=items[0],phrase=unclear?.text || ''
      if(items.length===2&&items[1].stance==='avoid'){
        question='「'+short(items[1].text,9)+'」和保留项有重叠，怎么拆？'
        add('limit','只排除其中一部分',refs)
        add('clarify','说明要保留的动作',refs)
      }else if(flags==='too-long'||flags==='quote'||!unclear||['missing-object','exclusion-or-action'].includes(unclear.reason)){
        if(flags==='quote')question='引号没有配对，哪些字属于原文？'
        else if(flags==='too-long')question='原话较长，先核对哪段？'
        else if(unclear?.reason==='exclusion-or-action')question='“排除”是玩法动作，还是想去掉某项？'
        else question='想去掉的具体是哪一项？'
        if(unclear?.reason==='exclusion-or-action'){
          add('action','自己推断排除',refs);add('clarify','说明想去掉的内容',refs)
        }else add('clarify','补充说明',refs)
      }else if(/(?:别|不要|不想|不用|不能).{0,3}(?:去掉|禁止|取消|删除|排除|没有|禁用)|不是不|不能不|并非不|没有不|不排除/.test(phrase)){
        question='这项是想保留，还是暂不决定？'
        add('retain','希望保留',refs);add('later','暂不决定',refs)
      }else if(/(?:不要|不想|别|不用).{0,3}(?:只|光|仅)/.test(phrase)){
        question='这项还要保留吗？'
        add('extend','保留，再加别的动作',refs);add('replace','换成另一种',refs)
      }else if(/(?:开场|结尾|开局|前期|后期|只在|仅在|部分|每|频繁|一直|总是|太多|少放|少点)/.test(phrase)){
        question='「'+short(phrase,9)+'」想怎么限制？'
        add('limit','只在特定时候出现',refs);add('reduce','减少次数或程度',refs);add('avoid','完全去掉',refs)
      }else if(/先.+再/.test(phrase)){
        question='想换步骤顺序，还是去掉某一步？'
        add('reorder','换顺序',refs);add('clarify','说明要去掉哪步',refs)
      }else{
        question='「'+short(phrase,9)+'」想保留多少？'
        add('keep','想保留',refs);add('limit','只保留一部分',refs);add('avoid','不保留',refs)
      }
      change()
      break
    }
    default:{
      if(kind==='sequence')add('linked','按原顺序，缺一步也不行',refs)
      if(kind==='compound')add('together','必须在同一局',refs)
      if(kind==='conditional'){
        add('required','必须满足条件',refs)
        add('separate','可以分开考虑',refs)
      }else{
        for(const p of focus.slice(0,3)){
          const name=p.text.replace(/^(?:然后|之后|最后|我既想|既想|还想|一边|要么|是|先|我想|想|优先|最重要的是|同时|只想|就选|或者|不光要|还得|要)/,'').replace(/(?:可有可无|有余力再加|以后再做|可以以后做)$/,'')||p.text
          add('focus-'+p.id,'先看「'+short(name)+'」',[p.id])
        }
        if(focus.length>3)add('more','另选原句中的部分',focus.slice(3).map(p=>p.id))
      }
      change()
    }
  }
  return {kind,question,parts:refs,choices}
}

/** Return suggestions only. candidateText is nullable and must never replace raw or imply support. */
export function scopeIntent(raw=''){
  if(typeof raw!=='string')throw new TypeError('请输入字符串。')
  const long=raw.length>1200
  const {mask,unclosed}=long?{mask:'',unclosed:false}:shield(raw)
  const flag=long?'too-long':unclosed?'quote':null
  const {parts,signals}=flag?{
    parts:[{id:0,start:0,end:raw.length,text:raw,stance:'uncertain',reason:flag,role:null,priority:'normal',cue:''}],
    signals:new Set()
  }:splitIntent(raw,mask)
  const by=stance=>parts.filter(p=>p.stance===stance)
  const wants=by('keep'),limits=by('avoid'),uncertain=by('uncertain')
  const focus=wants.filter(p=>!['art','feel'].includes(p.role))
  const pairs=limits.map(b=>matchLimit(wants,b)).filter(Boolean)
  const questions=[]
  const add=(kind,p)=>questions.push(ask(kind,p,focus,flag))
  for(const kind of ['conflict','scope'])for(const pair of pairs)if(pair.kind===kind)add(kind,pair.items)
  for(const p of uncertain)add('scope',[p])
  if(!wants.length&&!uncertain.length)add('empty',limits)
  if (focus.length>=2){
    if(focus.some(p=>/^(?:我想|想|要|既要)/.test(p.text))&&focus.filter(p=>/^(?:我想|想|要|必须|还得|也要|需要)/.test(p.text)).length>1)
      signals.add('compound')
    if(focus.some((p,i)=>/(?:首先|(?<!优)先)/.test(mask.slice(p.start,p.end))&&focus.slice(i+1).some(next=>/^(?:再|后)/.test(next.text))))signals.add('sequence')
    if(focus.some(p=>/^(?:还要|一边|既想|又想|也要)/.test(p.text)))signals.add('compound')
    if (focus.some(p=>/.+(?:就好|也要|也行|也可以|也保留)$/.test(p.text)) && focus.some(p=>positive.test(p.text)))signals.add('compound')
  }
  if(signals.has('conditional')&&focus.length)add('conditional',focus)
  if(signals.has('alternative')&&wants.length>1){
    const targets=focus.length>=2?focus:wants
    questions.push(ask('alternative',targets,targets,flag))
  }
  if(signals.has('priority')&&focus.length>=2)add('priority',focus)
  if(signals.has('sequence')&&focus.length>=2)add('sequence',focus)
  if(signals.has('compound')&&!signals.has('sequence')&&!signals.has('priority')&&focus.length>=2)add('compound',focus)
  const first=questions[0]
  const keep=wants.map(p=>p.text),avoid=limits.map(p=>p.text)
  return {
    raw,parts,keep,avoid,uncertain:uncertain.map(p=>p.text),
    kind:first?.kind||'none',question:first?.question||'',choices:first?.choices||[],questions,
    needsReview:!!first||!!avoid.length,
    candidateText:first||!keep.length?null:keep.join('，')
  }
}
