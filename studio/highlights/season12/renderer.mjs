// 与正式试玩共用构图工厂，先绑定原始场景，再交给播放器。缺少指定构图时停止录制。
import {readFileSync} from 'node:fs'
import {withQuestArt} from '../../forge/visual-choice/live/draw.mjs'
import {hash,base} from './choreography.mjs'
const path='studio/forge/visual-choice/live/draw.mjs'
export const art={path,sha256:hash(readFileSync(base('../../../'+path))),fnSha256:hash(withQuestArt.toString())}
export function sourceFor(raw,strict=true){
  const observer=strict?`{onDraw(){draws++},onFallback(){throw Error("实景构图不可用")}}`:'{}'
  return `function nativeClip(config){
    const create=(${raw})
    const bind=(${withQuestArt.toString()})
    let draws=0
    const scene=bind(create,${observer})(config)
    if(!config.composition||!${strict})return scene
    return {...scene,draw(ctx){
      const old=draws
      scene.draw(ctx)
      if(draws!==old+1)throw Error("实景构图未绘制")
    }}
  }`
}
export async function moduleBytes(raw){
  const {createScene}=await import('data:text/javascript;base64,'+raw.toString('base64'))
  return Buffer.from('export const createScene='+sourceFor(createScene.toString()))
}
