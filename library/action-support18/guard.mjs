// 前置规则冻结后的额外弃权。只防手写反例中的否定、取消、菜单和演示语境，从不补命中。
import {recognize as scan} from './recognize.mjs'
const before=/取消|放弃|并未|不允许|不可以|未开放|不可用|还未|尚无|并没有|不提供|不包含|不能够|无须|移除|假设|假如|宣称|菜单|选项设置|过场|宣传动画|录制画面|画外音|镜头里|演示视频|\b(?:[a-z]+n['’]t|neither|unavailable|disabl(?:e|ed)|removed?|cancel(?:led)?|menu|cinematic|opponents?|cpu|ai)\b/iu
const after=/^(?:[^。.!?！？\n]{0,16})(?:无法使用|并不可用|仅作展示|实则|纯属虚构|不受支持|已取消|并不存在|is unavailable|was removed|not supported)/iu
export function recognize(text){
  return scan(text).filter(({at,size})=>{
    const start=text.slice(Math.max(0,at-110),at).split(/[。！？.!?\n；;]/u).at(-1)
    return !before.test(start+text.slice(at,at+size))&&!after.test(text.slice(at+size,at+size+46))
  })
}
