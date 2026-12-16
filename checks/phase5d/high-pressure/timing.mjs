// 对照 oldMove 的可复用接口。方向沿用公开回放，闪避改用本目录的统一判断。
// 局外比较用。每局或 reset 后重新构造，每个逻辑步调用一次，tick 从零起。
import {steer} from '../../../production/forge/survive/tests/replay.mjs'
import {makeDriver as observe} from './driver.mjs'

export function makeDriver(config){
  const move=steer(config,'gold',false),react=observe()
  return (s,tick)=>s.status==='playing'?{...move(s,tick),action:react(s,tick).action}:{}
}
