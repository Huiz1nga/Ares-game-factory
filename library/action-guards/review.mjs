// Preferred integration boundary. A risky edit is suspended as a whole.
// Keep the already confirmed decisions, including prior vetoes, untouched.
import {actionGuards as parse,checkAction} from './index.mjs'
export {checkAction}
const risks=[
  [/(?:不(?:能|可以|许|准|要|想|打算|希望|愿意)?|别|禁止)(?:再|随便|直接|把|给我)?(?:把.{1,26})?(?:删|舍弃|去除|去掉|移除|拿掉|放弃|取消|撤销|抹掉|砍掉|禁用|禁止|排除|省掉)/u,
    'negative-edit','这里说的是要保留这项操作，还是要去掉它？'],
  [/(?:别|不要|不用|不想|不许|不能)(?:直接|再)?(?:改|换|改动|调整)(?:成|为)/u,
    'source-required','不能改成这一项。要保留上一版的哪一步？'],
  [/(?:我|玩家|咱们|你|他|她|还|就|又|都|总|一定|非|可|那|也|必须|总是)得(?!有|到|分|起|着|出|多|[，。；！？])|(?:我|玩家|作者)(?:强烈|明确)?要求|务必要保留的|无论如何都要/u,
    'force','这是非有不可的要求吗？请用“必须”标清具体动作。'],
  [/(?:别|不要|不能|不想|不准|不该|想要|希望|要求|想|要去)(?:再|去)?(?:让|叫|交给|由)(?:队友|同伴|朋友|别人|其他人|路人|NPC|电脑|系统|角色|对手|人家|主播)|你(?:来|负责)(?!帮我)/iu,
    'subject','这句在限制谁的操作？请把玩家要做的部分单独写出来。'],
  [/(?:不[许准要]|必须|一定).{0,36}(?:除非|如果|否则)|(?:仅当|万一|除非|只有).{1,32}(?:才|就|应该|必须)/u,
    'conditional','这项约束在什么情况下生效？请先确认条件。']
]
export function actionGuards(raw,previous={}){
 const proposed=parse(raw,previous)
 if(typeof raw!=='string'||raw.length>1200||!raw.trim())return proposed
 for(const [match,type,question] of risks){
   if(type==='source-required'&&previous?.current&&proposed.kept.includes(proposed.current))continue
   const m=match.exec(raw)
   if(!m)continue
   const start=m.index,end=start+m[0].length
   if(type==='force'&&proposed.rules.some(r=>r.origin==='utterance'&&r.kind==='require'&&r.state==='active'&&r.start<=start&&r.end>=end))continue
   const saved=parse(null,previous)
   saved.questions=saved.questions.filter(x=>x.type!=='malformed')
   const id=saved.rules.length+1
   saved.rules.push({id,kind:'uncertain',state:'pending',origin:'utterance',code:null,hard:false,
     start:0,end:raw.length,text:raw,evidence:{start,end,text:m[0]},options:[],reason:type})
   saved.questions.push({type,question,rules:[id]})
   return {...saved,needsAnswer:true,suspended:true}
 }
 return {...proposed,suspended:false}
}
