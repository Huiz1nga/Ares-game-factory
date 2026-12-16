// 浏览器可直接加载。season.base 相对于发现页，clips 内的资源路径相对于本文件。
import {creators,posts} from './catalog.mjs'
export {creators,posts}
export const season={base:'./season6/',creators,posts}

// 首末逻辑步均入镜。手动选出动作转折、英雄帧与下一次能作出有效选择的接手点。
export const cuts={
  'clip-53':['dispatch','sweep',168,540,200,234],
  'clip-54':['dispatch','switch',422,892,468,666],
  'clip-55':['dispatch','pulse',602,1018,924,808],
  'clip-56':['deduce','switch',612,890,846,800],
  'clip-57':['deduce','pulse',326,648,600,556],
  'clip-58':['deduce','sweep',284,564,518,472],
}
// 片内从 0 帧计时。推荐先定位到同一帧的中点，避免毫秒舍入落入前一帧。
const mark=(tick,first)=>{
  const frame=(tick-first)/2
  return {tick,frame,seconds:frame/30,seek:(frame+.5)/30}
}
const prompts={
  'clip-53':'按确认派艇去西港，再向右给云桥派一艘。',
  'clip-54':'按一次 ↓，把果园的艇调来装箱。',
  'clip-55':'向右选东港，按一次 ↓，给云桥腾个位置。',
  'clip-56':'确认四道纹的星扣，把信交给云顶。',
  'clip-57':'沿竹里的海线，确认寄回茶山。',
  'clip-58':'确认星街这班车，八点零五正好发车。',
}
export const clips=posts.map(({id,ids,options,author,caption,challenge,tag})=>{
  const [engine,pattern,firstTick,lastTick,stillTick,handoffTick]=cuts[id]
  const frames=(lastTick-firstTick)/2+1
  return {
    id,author,caption,challenge,tag,engine,pattern,recipe:{version:1,ids,options},
    video:'./reels/'+id+'.mp4',poster:'./reels/'+id+'.jpg',
    firstTick,lastTick,frames,duration:frames/30,
    hero:{...mark(stillTick,firstTick),image:'./stills/'+id+'.png'},
    handoff:{...mark(handoffTick,firstTick),image:'./stills/'+id+'-play.png',prompt:prompts[id]},
    note:tag==='作者改编'?'作者改编。这个变体由造场编辑部指定，不计作参考作品的原有规则。':null,
  }
})
export const manifest={
  credit:'造场出品',synthetic:true,humanEvidence:false,width:1280,height:720,fps:30,hz:60,
  timeline:'./timeline.json',recipes:'./recipes.json',origins:'./origins.json',clips,
}
