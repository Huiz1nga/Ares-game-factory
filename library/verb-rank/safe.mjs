// Recommended public entry. Keep the locked lexical pass in index.mjs for
// reproducible comparisons. No text or profile is retained between calls.
import {rankActions as lexical} from './index.mjs'

const other=/(?:其他人|别人|他人|搭档|同伴|队友|对手|敌人|对方|选手|工作人员|助手|路人|演员|商贩|乘客|司机|机器人|电脑|系统|角色|npc)(?:来|会|负责|去|帮我|自动|自己|表演|进行|在|执行|代替)|(?:让|交给|由|看着?|观看|旁观|观察|围观)(?:其他|另[一外]|[一两几]个)?(?:选手|别人|他人|伙伴|搭档|同伴|队友|对手|敌人|对方|助手|电脑|系统|路人|演员|角色|机器人|npc)/i
const depicted=/动画|视频|片头|旁白|剧情(?:中|里|描写|内容)|背景(?:中|里|故事|是)|字幕|台词|海报|壁纸|插画|录像|过场|演示|故事设定|讲述|宣传|配音|教程|手册|说明书|镜头中|文本框|提示语|介绍文字|对白|配图|封面/
const observer=/(?:只|负责|仅|旁边|一旁|旁|边上|从旁)(?:会|能|需|要|负责|在|是|当|做|有)?(?:旁观|观战|看|观看|统计|计数|记分|计分|当裁判|评分|打分|欣赏|解说|拍手)/
const resetRole=/(?:^|轮到|换成|这次|接下来|而|但是?|改由|交给|然后|接着|再由)(?:我|玩家|自己|本人|操作者|用户|主角)|亲自(?:操作|来|动手)|手动操作/
const newClause=/[^。！？!?;；\r\n，,]+/gu
const maybe=/(?:想不清|没想好|要不要|用不用|是[否不]|犹豫|或许|或者|可能|也许|选一个|二选一|之后再|先.{1,32}[，,；;].{0,4}(?:再|接着|然后)|一边.{1,22}一边|同时|顺便|或者|此外|还想|还要|另一种|备选|改成|还没|尚未|有点像|看情况)/
function positiveView(text){
 let hidden=false,last=0,output=''
 for(const match of text.matchAll(newClause)){
   const gap=text.slice(last,match.index),part=match[0]
   if(/[。！？!?;；\r\n]/.test(gap))hidden=false
   const trimmed=part.trim()
   if(resetRole.test(trimmed))hidden=false
   if(other.test(trimmed)||depicted.test(trimmed)||observer.test(trimmed))hidden=true
   output+=gap+(hidden?'。'.repeat(part.length):part)
   last=match.index+part.length
 }
 return output+text.slice(last)
}
export function rankActions(text){
 if(typeof text!=='string'||!text.trim()||text.length>1200||/[《》「」【】]/.test(text))return []
 const view=positiveView(text)
 const options=lexical(view)
 // Any disputed role, unresolved sequence or missing constraint needs a question.
 const check=view!==text||maybe.test(text)
 return options.filter(x=>{
   const e=x.evidence
   return e.text===text.slice(e.at,e.at+e.size)
 }).map(x=>check&&x.strong?{...x,strong:false}:x)
}
