// These short rules can only be chosen explicitly. Never feed them to auto-matching,
// title evidence, official presets, or claims that a source game has these mechanics.
import {relayGame,relayChoice} from '../../production/forge/relay/bridge/index.mjs'
const roster={
  label:'轮换排阵',short:'风铃球场',unit:'轮',discrete:true,
  variants:{sweep:'选队员上场，把下一轮需要的人留在场边'},
  omits:'三名伙伴轮流上场，出场后休一轮。没有真实赛季、伤病模拟或多人比赛。'
}
const promise={
  label:'承诺与代价',short:'海灯邮局',unit:'封',discrete:true,
  variants:{sweep:'先决定留下灯油还是送给船家，下一步只能走当时保住的路线'},
  omits:'一封信两次选择。资源和余时跨信延续，没有长篇分支剧情或原作人物。'
}
export const promiseRule=Object.freeze({
  verb:'决定灯油去留，再选路送信',choice:'留油自己点灯，还是送油换一次船？',
  cost:'留油就请不到船，送油就不能点灯。绕岸会用掉一次余时。',
  visible:'看选择之后哪条路还在，以及下一封剩多少油和人情',limit:promise.omits
})
const menu=Object.freeze({relay:relayGame,roster,promise})
export const manualEngines=Object.freeze(Object.keys(menu))
export const manualGame=engine=>typeof engine==='string'&&Object.hasOwn(menu,engine)?menu[engine]:null
export function designChoice(slot,key){
  if(slot!==0||typeof key!=='string')return null
  if(key==='~promise.sweep')return {
    mode:'custom',confidence:'manual',origin:'自己设计',cues:[],rule:'author-design',key,
    limit:'你指定了先许诺再选路，原选作品只保留为灵感。',engine:'promise',pattern:'sweep',reason:promise.variants.sweep
  }
  if(key==='~roster.sweep')return {
    mode:'custom',confidence:'manual',origin:'自己设计',cues:[],rule:'author-design',key,
    limit:'你指定了出场轮休，原选作品只保留为灵感。',engine:'roster',pattern:'sweep',reason:roster.variants.sweep
  }
  return relayChoice(slot,key)
}
export const rosterRule=Object.freeze({
  verb:'看下轮预告，选人上场',choice:'现在派最合适的人，还是留给下一轮？',
  cost:'上场后要休一轮。派错会少一颗心，也能让场边的队员回来。',
  visible:'看哪个队员坐上长凳，下一轮还剩谁能得分',limit:roster.omits
})
