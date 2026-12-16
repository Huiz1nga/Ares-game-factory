// 可独立挂进发现页，保留完整官方配方。无需加载试片页和分享包。
import {choices} from './catalog.mjs'
export {choices}
export const forClip=id=>choices.find(row=>row.id===id)?.variants||[]
export function mountChoices(node,id,onChoice){
  const group=document.createElement('div')
  group.setAttribute('role','group')
  group.setAttribute('aria-label','我想改这局')
  for(const item of forClip(id)){
    const button=document.createElement('button')
    button.type='button'
    button.dataset.key=item.key
    button.textContent=item.action
    button.title=item.note+' · '+item.effect
    button.onclick=()=>onChoice(structuredClone(item.recipe),item)
    group.append(button)
  }
  if(group.children.length)node.append(group)
  return ()=>group.remove()
}
export function guideUrl(key){
  if(!choices.some(c=>c.variants.some(v=>v.key===key)))return null
  return new URL('./index.html#'+key,import.meta.url).href
}

