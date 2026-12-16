// 浏览器可直接加载。season.base 相对于发现页，clips 内的资源路径相对于本文件。
import {creators,posts} from './catalog.mjs'
export {creators,posts}
export const season={base:'./season5/',creators,posts}

// 首末逻辑步均入镜。手动选出动作转折、英雄帧与下一次能作出有效选择的接手点。
export const cuts={
  'clip-43':['workshop','sweep',148,486,464,386],
  'clip-44':['stealth','switch',267,631,525,585],
  'clip-45':['pulse','pulse',197,581,525,513],
  'clip-46':['story','pulse',170,514,458,434],
  'clip-47':['deck','switch',110,426,242,274],
  'clip-48':['quest','switch',280,690,444,412],
  'clip-49':['idle','switch',1144,1504,1450,1210],
  'clip-50':['merge','switch',142,514,450,440],
  'clip-51':['settle','switch',160,588,460,444],
  'clip-52':['logic','sweep',32,292,144,136],
}
// 片内从 0 帧计时。推荐先定位到同一帧的中点，避免毫秒舍入落入前一帧。
const mark=(tick,first)=>{
  const frame=(tick-first)/2
  return {tick,frame,seconds:frame/30,seek:(frame+.5)/30}
}
const prompts={
  'clip-43':'确认建厂，花五币换一次升级。',
  'clip-44':'盖齐两枚爪印了，按确认投信。',
  'clip-45':'等蓝点进圈，点出第九连。',
  'clip-46':'确认继续送信，下一站用绳搭桥。',
  'clip-47':'能量用光了，打出零费月贝。',
  'clip-48':'按住向右，起跳拿两颗星。',
  'clip-49':'按确认卖一颗晶，三枚币变九枚。',
  'clip-50':'确认合并两颗二级柠檬，收下第二顶皇冠。',
  'clip-51':'确认开工，再看电和矿还剩多少。',
  'clip-52':'向左推一步，点亮第三个圈。',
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
    note:engine==='idle'?'造场从生产线平衡推演出本局买卖，玩法来源待确认。':null,
  }
})
export const manifest={
  credit:'造场出品',synthetic:true,humanEvidence:false,width:1280,height:720,fps:30,hz:60,
  timeline:'./timeline.json',recipes:'./recipes.json',origins:'./origins.json',clips,
}
