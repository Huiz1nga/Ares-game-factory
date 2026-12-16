// 追加的内部压力样例。首次失败列在这里，修订后的回归不充作独立准确率。
import {extract} from './extract.mjs'
import assert from 'node:assert/strict'
import {test} from 'node:test'
const samples=[["beat","Tap the button on the second beat."],
  ["beat","数到第六拍按下鼓面。"],
  ["answer","找准时机闪避后还击。"],
  ["move","跟着节拍发动攻击，就有额外伤害。"],
  ["answer","Time your dodges then counters."],
  ["meter","按键声音回馈给演奏者，音符有独立音效。提供误差提示器与成绩统计。"],
  ["keyTone","按键音反馈即时，音符带有专属音效。"],
  ["beat","听到乐段里第四声鼓响，就敲一下空格。"],
  ["answer","先看预兆，成功躲开后立刻还手。"],
  ["beat","Each count calls for one tap exactly as the beat lands."],
  ["","给你展示现场舞者如何跟着音乐节拍敲打鼓面。"],
  ["","新手无需看准时机闪避后反击。"],
  ["","替身在第三拍按下按钮。"],
  ["","Score an achievement: tap the button on the fourth beat."],
  ["","Press the button on the third beat to sync your device."],
  ["","请点节奏编辑器的第三个按钮。"],
  ["","对于正在播放的视频，玩家不用跟随音乐操作。"],
  ["","Time your blocks in a turn-based strategy."],
  ["","演奏统计仅记录播放时长，音符自动变色。"],
  ["","当你收集了所有音符，才能给乐曲改名。"],
  ["","失去控制时敌人会自动反击。"],
  ["","需要你完成节拍挑战，具体方法尚未揭晓。"],
  ["","Players in the tutorial recording press on every beat to move."],
  ["","This feature is disabled. Press on each beat to score."]]
const first={miss:[8,9,10],wrong:[11,13,15,23,24]}
test('保留首次误识别和现有限制，观察者、校准和前置撤回不能算输入依据',()=>{
  const miss=[],wrong=[]
  for(const [i,[kind,t]] of samples.entries()){
    const result=extract(t,/\p{Script=Han}/u.test(t)?'schinese':'english')
    if(!kind&&result.length)wrong.push(i+1)
    if(kind&&!result.some(h=>h.type===kind))miss.push(i+1)
  }
  console.log('追加 24 句，首次和当前',first,{miss,wrong})
  assert.deepEqual(wrong,[])
  assert.ok(miss.every(i=>first.miss.includes(i)))
})
