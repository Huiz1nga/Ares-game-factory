// User edits only. No catalogue, engine defaults, ranking, persistence or generated features.
// All offsets are UTF-16 half-open spans of the input, independent of any displayed rewrite.
const quotes=new Map([['《','》'],['「','」'],['『','』'],['【','】'],['“','”'],['‘','’'],['"','"'],["'","'"]])
function mask(raw){
  const chars=raw.split(''),stack=[]
  for(let i=0;i<raw.length;i++){
    const c=raw[i]
    if(stack.length&&c===stack.at(-1)){stack.pop();chars[i]='◊';continue}
    if(quotes.has(c)&&!(c==="'"&&/[a-z\d]/i.test(raw[i-1]||'')))stack.push(quotes.get(c))
    if(stack.length)chars[i]='◊'
  }
  return {value:chars.join(''),open:stack.length}
}

const words=['核心玩法|主要玩法|游戏玩法|玩法|游戏机制|机制|游戏规则','画面风格|美术风格|场景风格|画面|画风|美术|视觉|背景|配色|颜色|色调|光影','操控手感|操作手感|操作响应|响应速度|动作响应|动作反应|操作感|手感|操控']
const all='(?:'+words.join('|')+')'
const labels=['玩法','画面','手感']
const slotOf=token=>words.findIndex(s=>s.split('|').includes(token))
const roleHead=new RegExp('^('+all+')(?:方面|这块|上)?[：: ]*')
const labeledRequest=new RegExp('^(?:要|希望|我希望|请让|让|把那个|想让)(?='+all+')')
const protectField=new RegExp('^(?:但|不过|还是|请|我|也|就|先)*(?:(?:别|不要|不用|不必|不)(?:动|换|改|变|更换|修改|改变)|保留|保持|沿用)(?:原来|原有|原本|之前|刚才|当前)?(?:的)?'+all+'(?:不变|原样)?$')
// Within a repeated prefix, 我 + 想 and 只 + 想 already cover 我想 and 只想.
const editMissing=new RegExp('^(?:只|仅|只要|就|想|我|还是|请|先)*(?:改|换|更换|修改|改变)(?:个|一下)?'+all+'$')
const roleTail=new RegExp('(?:用来当|拿来做|作为|当成|用于|用作|当|作|做|的)?('+all+')(?:参考)?$')
const onlyTail=new RegExp('^(.{1,140}?)(?:只|仅|就只)(?:能|想|要)?(?:拿来|用来)?(?:借用|借|参考|用|作|做|当作|当成|当|是|提供|保留)(?:它的|它|其中的|其|这款的|一下|个|的)?('+all+')(?:参考|就好|就行)?$')
const asTail=new RegExp('^(.{1,130}?)(?:当作|用作|当成|作为|作为我的|当)('+all+')(?:参考)?$')
const prefix=/^(?:那就|那么|然后|其实|现在|而是|改为|不过|但是|但(?!凡)|可是|然而|我希望|我想要|我想|我们|我(?:的)?|请你|请|麻烦|希望|最好|能不能|可以|也|又|还|再|先|想要|想|就|只想|原先|本来|最初|刚才|刚说|一开始|原本|之前|开始|打算|计划|考虑过|考虑|还是|要么|只要|只借|只用|只保留|要|用|借|参考|像|学(?!习)|选(?!择)|做个|做|玩(?!家|具|法)|喜欢|换成|改成|改用|必须是|就是|是|给我|拿|采用|改为|保持|选用|一定要|来|了|\s)+/
// Keep "只" visible when interpreting the head.
const speaker=/^(?:那么|那就|然后(?=把|将|改|换)|可是|但是|但(?!凡)|不过|然而|而是|我希望|我们|我想要|我想|我(?:的)?|请你|请|希望|能不能|麻烦|想要|想|也|又|还|先|就|\s)+/
const no=/^(?:不要紧|不用说|不必说|不用担心|不妨|不限|不管|不论|不影响|不一定|不排斥|不介意|不怕|不光|不仅|不是每|别的|别人|别处|别看|别说|别名|再不|无论)/
const negative=/^(?:不接受|不能接受|不允许|拒绝|不希望|不想要|不想|不需要|不喜欢|不考虑|不打算|不要|不用|别再|别|并非|不是|避免|禁止|去掉|取消|排除|无需|不必|不能|不(?=区分|开|走|分|等|合并|拼接|驾驶|骑|拍|选|碰|点|计|收|上|下|接|玩|跑|跳|追|打|滑|捡|堆|动|推|踩|种|交换|互换|操控|操作|拖|拿|转|旋|旋转|连|用|换|长按|按|弹|看|要|做|借|学|演奏|飞|游|建|加|支持|带|画|放|生成|唱|划|靠|射|进行|装|冲|移|穿|限))/
const rev=/^(?:现在|然后|后来|后面|我|那|刚才|我又|先|这次|但|不过|再|\s)*(?:(?:后来|最后|最终)(?:想来)?还是|算了(?!算|一下|一算|半天|一会)|(?:改变|改了?|换了?)(?:个)?主意了?|想了想还是|想想还是|考虑后还是|重新想了想还是|改口了?|说错了?|不对(?=$|[，。]|还是|改|换)|反悔了?)\s*/
const revise=/^(?:请|我|还是|干脆|就|现在|后来|后面|然后|打算|想|直接|再|\s)*(?:换成|改成|改为|改用|换为|改做|改玩|改选|换做|换作|换回|改回|转而选择)\s*/
import {cardTrade} from '../intent-scope/inventory.mjs'
import {scopedClauses} from '../intent-scope/index.mjs'
const binding=/^(?:把|将)(.+?)(?:换成|换为|改成|改为|替换成|替换为|换作|改用|换回|变更为)(.*)$/
const ambiguous=/(?:不是|并非|不是说|并不是说|没说|没让|没有说|不是让|并不代表|不是指)(?:我|你|完全|真的|一定|不能|再|想|要|就|\s){0,4}(?:不|别|拒绝|去掉|取消|没|无需)|不(?:要|想|能|必|可以)?不(?:要|做|玩|加|带|选|用)|(?:不能|不许|不得)没有|(?:没|没有)说不要|不一定(?:非|就)?(?:得|要|想|是)|(?:不要|别|不想|不用)(?:只是?|光|仅|太|每|总是|过于|经常|一直)|(?:先问我|不要替我|不想让你替我|别替我|让我自己|由我自己).{0,10}(?:定|选|决定|吧|怎么做|选项)|拿不准|没想好|没决定|没想清楚|能不能不要|要么.+要么|(?:和|与|或).{1,22}哪(?:个|种|一)|(?:能不能|要不要).{0,20}(?:还是|同局)|(?:要不要|改不改|换不换|选不选|用不用)(?:做|玩|选|换|改|加|飞|跳|开)/
const askAction=/^(?:如果|要是|假如|假设|除非|倘若|当|每当).{0,90}(?:就|再|才|别|不要|改成|换成)|^(?:开场|开局|结尾|后期|前期|偶尔|第一关|前半段|某些|有时|只在).{0,20}(?:不要|别|不想|不用)/
const deictic=/^(?:它|他|这个|那个|这一个|这两个|两个|那个玩法|前者|后者|那种|原来那个|刚才那个|上一个|之前的|上一款|刚才的|它的|那款|这款|这个方向)$/
const proper=/^◊+$/
const canon=t=>t.replace(/\s/g,'').toLowerCase()
const trim=(s,a,b)=>[a+(s.slice(a,b).match(/^\s*/)[0].length),b-(s.slice(a,b).match(/\s*$/)[0].length)]
function pieces(s){
  // Split only a few explicit transitions. "按住不放" and "一边…另一边" stay intact.
  const cuts=new Set([0,s.length])
  for(const m of s.matchAll(/[，,。；;！!？?\n\r]+/g)){cuts.add(m.index);cuts.add(m.index+m[0].length)}
  for(const m of s.matchAll(/(?<![不计估核打结清预换合划测总演心推盘运决])算了(?!算|一算|一下)|(?:后来|现在|重新)?想(?:了)?想还是|(?<!不)而是|而(?=要|想)|但是(?=我|想|只|要|别|不)|但(?=我|想|只|要|别|不)|(?:也|又)(?=不(?:想|要|分|做|用|计|爱|喜欢|需要|长按|区分|按|选|玩|拖|换|开|转|支持|愿意|接受|用|打|要|限)|别)/g)){
    if(m.index)cuts.add(m.index)
  }
  // A clearly repeated request after a prohibition starts a new scope.
  // A bare second 要 is ambiguous (e.g. 需要). Ask below instead of guessing.
  for(const m of s.matchAll(/(?:不要|别|不想要?|不用|不必|无需|不需要)(?:(?!只要|只想|我要|我想)[^，,。；;！!？?\n\r]){1,80}?(?=只要|只想|我要|我想)/g)){
    if(!/(?:我说的|让我|对|告诉|替)$/.test(m[0]))cuts.add(m.index+m[0].length)
  }
  for(const m of s.matchAll(new RegExp('('+all+')(?='+all+'(?:不|别|只|要|参考|用|改|换))','g'))){
    cuts.add(m.index+m[0].length)
  }
  const sorted=[...cuts].sort((a,b)=>a-b),result=[]
  for(let i=1;i<sorted.length;i++){
    const [a,b]=trim(s,sorted[i-1],sorted[i])
    if(a<b&&!/^[，,。；;！!？?\n\r]+$/.test(s.slice(a,b)))result.push([a,b])
  }
  return result
}

/**
 * Returns a proposed input, never an adopted plan.
 * slots 0/1/2 = play/art/feel. null denotes no stated slot, never "all slots".
 * An unresolved result retains the whole input and must not be offered as a match.
 */
export function reviseIntent(raw){
  if(typeof raw!=='string')throw new TypeError('请输入一句文字。')
  const r={text:raw,discarded:[],avoid:[],roles:[],unresolved:[]}
  if(!raw.trim())return r
  if(raw.length>1200){r.unresolved.push(raw);return r}
  const {value:s,open}=mask(raw)
  if(open){r.unresolved.push(raw);return r}
  const keep=[],facts=[],named=new Set()
  let pending=null,lastTitle=null,changed=false
  function ask(part){if(!r.unresolved.includes(part))r.unresolved.push(part)}
  function span(a,b){
    const [start,end]=trim(s,a,b)
    return {start,end,text:raw.slice(start,end),mask:s.slice(start,end)}
  }
  const remove=(p,re)=>span(p.start+(p.mask.match(re)?.[0].length||0),p.end)
  const left=(p,n)=>span(p.start,p.start+n)
  const tail=(p,n)=>span(p.end-n,p.end)
  function fact(kind,slot,p,src,extra={}){
    if(!p.text)return
    const o={kind,slot,text:p.text,start:p.start,end:p.end,source:src.text,...extra}
    facts.push(o)
    return o
  }
  function discard(p,slot,src){
    fact('discard',slot,p,src)
    changed=true
  }
  function avoid(p,slot,src,force=false){
    if(!p.text){ask(src.text);return}
    if(deictic.test(p.mask)){
      if(slot===null||!lastTitle||named.size>1){ask(src.text);return}
      p=lastTitle
    }
    if(proper.test(p.mask)){lastTitle=p;named.add(p.text)}
    fact(force?'refuse':'avoid',slot,p,src)
    changed=true
  }
  function avoidList(p,slot,src,force=false){
    let pos=p.start
    for(const m of p.mask.matchAll(/以及|或者|或(?!许)|、|和(?!风|平|缓|好|谐)|与(?!其)/g)){
      if(!m.index||m.index+m[0].length===p.mask.length)continue
      avoid(span(pos,p.start+m.index),slot,src,force)
      pos=p.start+m.index+m[0].length
    }
    avoid(span(pos,p.end),slot,src,force)
  }
  function oldValue(p,src){
    const a=remove(p,prefix)
    if(!a.text||deictic.test(a.mask)){ask(src.text);return null}
    return a
  }
  // A named replacement may remove only a matching value in that role.
  // A revision without a named object needs exactly one eligible earlier intent.
  function replace(slot,prior,src,required,target){
    const live=keep.filter(k=>k.active)
    if(!prior&&slot===null&&target&&live.length){
      // Resolve a bare quality only against an already labelled field.
      // Do not attach it to the main action, or infer a new feature.
      const style=/^(?:水墨|黑白|霓虹|木刻|油画|炭笔|水彩|像素|雪山|沙海|暖色|冷色|夜景|雪岭|黄昏|晚霞|夕阳|落日|清晨)(?:风格|风|色调)?$/
      const feel=/^(?:更|很|要)?(?:灵敏|柔和宽容|平顺|平滑过渡|顺滑|惯性|厚重|丝滑|轻盈|响应快)(?:些|点|一点)?$/
      const hint=style.test(target.mask)?1:feel.test(target.mask)?2:null
      if(hint!==null){
        if(!live.some(k=>k.slot===hint)){ask(src.text);return slot}
        slot=hint
      }else if((proper.test(target.mask)||/^(?:快|慢|轻松|简单|困难|柔和|明快|快点|慢点|[a-z\d]{1,2})$/i.test(target.mask))&&new Set(live.map(k=>k.slot)).size>1){
        ask(src.text);return slot
      }
    }
    let pool=live.filter(k=>slot===null||slot===k.slot||(slot===0&&k.slot===null))
    if(prior){
      pool=pool.filter(k=>canon(k.value.text)===canon(prior.text))
    }else if(slot===null){
      const main=pool.filter(k=>k.slot===0||k.slot===null)
      if(main.length)pool=main
      else if(pool.length){ask(src.text);return slot}
    }
    if(pool.length>1){ask(src.text);return slot}
    const item=pool[0]
    if(item){
      if(!prior&&(/(?:先.+再|一边.+一边)/.test(item.source.mask)||/(?:以及|要么|还是|或(?:者)?|又要|还有)/.test(item.value.mask))){ask(item.source.text);return slot}
      item.active=false
      if(item.fact)item.fact.deleted=true
      slot??=item.slot
      if(item.slot===null&&slot===null)slot=0
    }else if(required&&!prior){ask(src.text);return slot}
    if(prior||item)discard(prior||item.value,slot,prior?src:item.source)
    return slot
  }
  function add(value,slot,src,kind='keep',rewrite=false){
    if(!value.text){ask(src.text);return}
    if(proper.test(value.mask)){lastTitle=value;named.add(value.text)}
    const show=rewrite?(slot===null?'':labels[slot]+(proper.test(value.mask)?'参考':''))+value.text:src.text
    const entry={slot,value,source:src,active:true,show}
    if(slot!==null)entry.fact=fact(kind,slot,value,src)
    keep.push(entry)
    if(rewrite)changed=true
  }
  function process(src){
    let p=src
    if(ambiguous.test(p.mask)||askAction.test(p.mask)||editMissing.test(p.mask)||/^(?:还是.+[吗呢]|(?:不要|别)说(?:不|别))|(?:^|[，,])只换.+不要换/.test(p.mask)||/^(?:先问我|你先问我|先别替我|别替我(?!(?:走路?|跑步?|移动|前进|操控角色|操纵角色)(?:了|啊|吧)?$)|可不可以不要)|^不是.{0,30}(?:吗|么)$/.test(p.mask)||
       /(?:.+还是.+[吗呢]|先.+还是先|(?:还是|改成|换成).{0,4}(?:刚才那个|上一个|前者|后者))/.test(p.mask)||
       (/还是/.test(p.mask)&&/[?？]/.test(raw[p.end]||''))){ask(src.text);return}
    // A user's distinction is neither a literal prohibition of either term nor a generated preference.
    const separate=/^(?:请|我|也|但|千万|能不能)*(?:别|不要|不能|不要再|不要总)(?:把|将)(.+?)(?:当作|当做|当成|当|搞成|理解为|理解成|看成|等于|等同于|解读成|解读为|翻译成|算作|视作|视为)(.+)$/.exec(p.mask)
    if(separate){
      const v=span(p.start+p.mask.indexOf(separate[1]),p.start+p.mask.indexOf(separate[1])+separate[1].length)
      fact('distinguish',null,v,src,{to:tail(p,separate[2].length).text});changed=true;return
    }
    if(/^(?:请|我|也|但)*(?:别|不要|不能)(?:把|将).{1,100}(?:改成|换成|替换|改为)/.test(p.mask)){ask(src.text);return}
    if(/^(?:别的|其他|其它|其余|剩下的).{0,5}(?:照旧|不动|不改|别改|别动|不要动|保持|保留|不变)/.test(p.mask)){
      fact('preserve',null,p,src);changed=true;return
    }
    if(protectField.test(p.mask)||/(?:(?:别|不|不要|不用)(?:动|改|换|变|改变|更换)|保持不变|照旧|保留原样)$/.test(p.mask)||new RegExp('^'+all+'(?:先|都)?保留$').test(p.mask)){
      const tokens=[...p.mask.matchAll(new RegExp(all,'g'))]
      if(tokens.length){
        for(const m of tokens)fact('preserve',slotOf(m[0]),span(p.start+m.index,p.start+m.index+m[0].length),src)
        changed=true;return
      }
    }
    const guard=/^(?:我|请|还|想)*(?:要)?(自己选|自己定|自己挑|自己决定)/.exec(p.mask)
    if(guard){const i=p.mask.indexOf(guard[1]);fact('preserve',null,span(p.start+i,p.start+i+guard[1].length),p);add(p,null,p);return}
    if(/^(?:别|不用|不要).{0,4}(?:建议|举例|推荐|帮我定)/.test(p.mask)){
      fact('preserve',null,p,p);changed=true;return
    }
    if(/^(?:如果|要是|若|假如|除非|关卡中|关卡里|局内|游戏中|游戏里|角色|玩家|剧情里|故事里|每次|每轮|任务中|每当)/.test(p.mask)){
      add(p,null,src);return
    }
    const mark=p.mask.match(rev)
    if(mark){
      pending=src
      p=span(p.start+mark[0].length,p.end)
      if(!p.text)return
    }
    if(no.test(p.mask)){add(p,null,src);return}
    p=remove(remove(p,speaker),labeledRequest)
    if(!p.text){add(src,null,src);return}
    const body=p
    if(/^(?:玩法|画面|画风|手感|操控|美术|背景)(?:和|及|与|、)(?:玩法|画面|画风|手感|操控|美术|背景)/.test(p.mask)){ask(src.text);return}
    if(/^(?:不能|不要|别)(?:拿来|用来|拿(?:它|这个|那款)来?|用(?:它|这个|那款)来?)(?:当|作|做)/.test(p.mask)&&roleTail.test(p.mask)){
      if(lastTitle&&named.size===1)avoid(lastTitle,slotOf(p.mask.match(roleTail)[1]),src)
      else ask(src.text)
      return
    }
    if(/^(?:当作|当成|作为|也作|用作|拿来做)/.test(p.mask)&&roleTail.test(p.mask)){
      if(!lastTitle||named.size>1){ask(src.text);return}
      add(lastTitle,slotOf(p.mask.match(roleTail)[1]),src,'keep',true)
      return
    }
    const post=new RegExp('^(.{1,100}?)(?:的)?('+all+')(?:先)?(?:不要|不借|不用|别用|不要了)$').exec(p.mask)
    if(post){avoid(left(p,post[1].length),slotOf(post[2]),src);return}
    const late=onlyTail.exec(p.mask)
    if(late&&!negative.test(p.mask)){
      const v=remove(remove(left(p,late[1].length),/^(?:把|将|拿)/),prefix)
      add(v,slotOf(late[2]),src,'only',true);return
    }
    let slot=null
    if(/^背景(?:音乐|音效|故事|设定|介绍|旁白|资料)/.test(p.mask)){add(src,null,src);return}
    const head=roleHead.exec(p.mask)
    if(head){slot=slotOf(head[1]);p=span(p.start+head[0].length,p.end)}
    if(!p.text){add(src,null,src);return}
    if(no.test(p.mask)){add(body,null,src);return}
    const n=negative.exec(p.mask)
    if(n){
      if(pending){ask(src.text);return}
      if(/(?:得分|过关|通关|成功|才算|才能|触发|会扣|就会|才能赢)|^(?:不要|别|不能)(?:被|掉|撞|丢|碰到|触碰|卡在|惊动|吓到)/.test(p.mask)){add(src,null,src);return}
      let v=span(p.start+n[0].length,p.end)
      if(!v.text||/^(?:再不|不|没有|只|太|所有|某些|每|总|一直|全部|完全|先.+再)/.test(v.mask)){ask(src.text);return}
      if(/^(?:无|没有|不带|不含|不能|不用|不需要|无需)/.test(p.mask)&&/的.{1,18}$/.test(v.mask)&&!roleTail.test(v.mask)){
        add(src,null,src);return
      }
      if(/(?:[^需想必只主重次要不]要(?:做|玩|换|改|加|用|借|选|[^的求素点害紧]{2,})|(?:只想|只要|我要|我想).+)/.test(v.mask)){ask(src.text);return}
      if(n[0]==='不是'&&/^.{1,50}?是.+$/.test(v.mask)){
        const i=v.mask.indexOf('是')
        if(i>0){
          avoid(left(v,i),slot,src)
          add(tail(v,v.mask.length-i-1),slot,src,'keep',true);return
        }
      }
      const suf=roleTail.exec(v.mask)
      if(suf&&suf.index>0){
        const k=slotOf(suf[1])
        if(slot!==null&&slot!==k){ask(src.text);return}
        slot=k;v=left(v,suf.index)
      }
      if(slot!==null&&v.mask.endsWith('的')&&(/^◊+的$/.test(v.mask)||keep.some(k=>k.active&&canon(k.value.text)===canon(v.text.slice(0,-1)))))v=left(v,v.mask.length-1)
      if(suf)v=remove(v,/^(?:拿|把|将)/)
      v=remove(v,/^(?:再|让我|给我|借用|借|参考|选|去|改成|换成|采用|用|做成|做|玩|来|\s)+/)
      if(!v.text){ask(src.text);return}
      // Preserve "按住不放", "左右" etc. Coordinated objects share the same scope.
      avoidList(v,slot,src,/接受|拒绝/.test(n[0]))
      return
    }
    const bound=remove(p,/^(?:只想|只要|只|要|还是|决定|打算|\s)+/)
    const pair=binding.exec(bound.mask)
    if(pair){
      // Swapping cards inside the game is a mechanic, not an edit to a design brief.
      if(cardTrade(pair[1],pair[2])||/(?:然后|再|换取|每次|过关|关卡里|才能|用来|之后)/.test(pair[2])){add(src,null,src);return}
      let old=span(bound.start+1,bound.start+1+pair[1].length)
      let next=tail(bound,pair[2].length)
      const leftRole=old.mask.match(roleHead),rightRole=old.mask.match(roleTail)
      if(leftRole||rightRole){
        const k=slotOf((leftRole||rightRole)[1])
        if(slot!==null&&slot!==k){ask(src.text);return}
        slot=k
        old=leftRole?span(old.start+leftRole[0].length,old.end):left(old,rightRole.index)
        old=remove(old,/^(?:从|原来(?:的)?|以前的|当前的)\s*/)
      }
      if(!next.text||deictic.test(old.mask)||deictic.test(next.mask)){ask(src.text);return}
      if(slot===null&&/换(?:成|为)/.test(bound.mask)&&/^(?:若干|一些|更多|[零一二三四五六七八九十百两0-9]+(?:枚|份|个|点)?)?(?:金币|银币|分数|积分|原料|能源|资源|材料|木材|燃料|能量|经验值?)$/.test(next.mask)&&!keep.some(k=>canon(k.value.text)===canon(old.text))){ask(src.text);return}
      if(slot!==null&&/^◊+的$/.test(next.mask))next=left(next,next.mask.length-1)
      slot=replace(slot,old.text?old:null,src,!!pending)
      pending=null
      add(next,slot,src,'keep',true)
      return
    }
    const direct=bound.mask.match(revise)
    if(direct||pending){
      let target=remove(bound,revise)
      const suffix=target.mask.match(roleTail)
      if(suffix&&suffix.index>0){
        const k=slotOf(suffix[1])
        if(slot!==null&&slot!==k){ask(src.text);return}
        slot=k;target=left(target,suffix.index)
      }
      if(pending)target=remove(target,/^改(?:做|玩|选)?(?!造|善|变|编|进|装)/)
      const v=oldValue(target,src)
      if(!v||/^(?:算了|再说|待定|那个|这个|不|别)/.test(v.mask)){ask(src.text);return}
      slot=replace(slot,null,src,!!pending,v)
      pending=null
      add(v,slot,src,'keep',true);return
    }
    const as=asTail.exec(remove(bound,/^(?:把|将|用)/).mask)
    if(as&&slot===null){
      const first=remove(bound,/^(?:把|将|用)/)
      const value=left(first,as[1].length)
      // Ordinary art language should stay in the author's words; the UI can use
      // the slot separately. A named work needs its label before the title.
      add(value,slotOf(as[2]),src,'keep',proper.test(value.mask));return
    }
    const changeField=new RegExp('^换('+all+')(?:为|成)(.+)$').exec(bound.mask)
    if(changeField){
      slot=slotOf(changeField[1]);replace(slot,null,src,false)
      add(tail(bound,changeField[2].length),slot,src,'keep',true);return
    }
    const suf=p.mask.match(roleTail)
    const restricted=/^(?:只想|只要|只用|只留|只取|只借|仅|就只)/.test(p.mask)
    if(suf&&suf.index>0&&slot===null&&(restricted||/^(?:参考|借|要|用|像|仅借|喜欢|采用|只想要|◊)/.test(p.mask))){
      const v=remove(left(p,suf.index),prefix)
      if(!v.text&&restricted&&lastTitle&&named.size===1){add(lastTitle,slotOf(suf[1]),src,'only',true);return}
      if(!v.text){ask(src.text);return}
      add(v,slotOf(suf[1]),src,restricted?'only':'keep',restricted);return
    }
    const v=remove(p,prefix)
    add(v.text?v:p,slot,src,slot!==null&&restricted?'only':'keep')
  }
  for(const piece of scopedClauses(s)){
    const {start,end,kind,from,to}=piece
    if(kind==='plain'){
      for(const [a,b] of pieces(s.slice(start,end)))process(span(start+a,start+b))
      continue
    }
    const src=span(start,end),object=span(from,to)
    if(kind==='manual'||kind==='deduction'){
      if(pending)process(src)
      else add(src,null,src)
      continue
    }
    if(kind==='uncertain'){ask(src.text);continue}
    changed=true
    if(kind==='preserve'){fact('preserve',null,src,src);continue}
    if(kind==='aside')continue
    if(kind==='scenery'){
      // Record the original art/material span, never turn an object into
      // an action or ban the separately stated act of manipulating it.
      fact('only',1,object,src)
      continue
    }
    if(pending){ask(src.text);continue}
    if(kind==='remove'||kind==='retract'){
      const earlier=keep.filter(k=>k.active&&canon(k.value.text)===canon(object.text))
      if(earlier.length>1||deictic.test(object.mask)){ask(src.text);continue}
      const slot=earlier[0]?.slot??null
      if(earlier.length){
        earlier[0].active=false
        if(earlier[0].fact)earlier[0].fact.deleted=true
      }
      if(earlier.length||kind==='retract')discard(object,slot,src)
      if(kind==='remove')avoidList(object,slot,src)
      continue
    }
    if(kind==='exclude')avoidList(object,null,src)
  }
  if(pending)ask(pending.text)
  if(/要么[^。！？!?]{0,100}要么|(?:先|要么|想选).{1,80}还是.{1,50}[?？]|(?:如果|假如|要是|若|除非)[^。；;]{0,100}(?:就|，|,).{0,40}(?:换成|改为|改成)/.test(s))ask(raw)
  r.roles=facts.filter(f=>!f.deleted)
  for(const f of r.roles){
    if(f.kind==='discard')r.discarded.push(f.text)
    if((f.kind==='avoid'||f.kind==='refuse')&&f.slot===null)r.avoid.push(f.text)
  }
  const alive=keep.filter(k=>k.active)
  for(const {value,slot,source} of alive){
    if(r.roles.some(f=>f.kind==='preserve'&&f.slot!==null&&(f.slot===slot||(slot===null&&f.slot===0))&&/(?:改成|改为|换成|改用)/.test(source.mask)))ask(source.text)
    for(const f of r.roles){
      if(canon(f.text)!==canon(value.text))continue
      if((f.kind==='avoid'||f.kind==='refuse')&&(f.slot===null||slot===null||slot===f.slot))ask(source.text)
      if(f.kind==='only'&&slot!==null&&slot!==f.slot)ask(source.text)
    }
  }
  if(!r.unresolved.length&&changed)r.text=alive.map(p=>p.show).join('，')
  return r
}
