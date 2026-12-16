// 只在本次 Node 审查进程中为两次独立的目录导入替换这一条依赖。
// 保留原目录构造、候选顺序与去重，避免从已去重的选项中删除后丢失旧候选。
import {registerHooks} from 'node:module'
const catalog=new URL('../../../fusion/weave/catalog.mjs',import.meta.url)
const pacing=new URL('../index.mjs',import.meta.url)
export async function compareCatalogs(){
  const controls=new Map(['no-pacing','phrases'].map(name=>[
    catalog.href+'?control='+name,new URL('./'+name+'.mjs',import.meta.url).href
  ]))
  const hook=registerHooks({
    resolve(specifier,context,next){
      const substitute=controls.get(context.parentURL)
      const resolved=next(specifier,context)
      if(substitute&&resolved.url===pacing.href)return {...resolved,url:substitute}
      return resolved
    }
  })
  try{
    const [baseline,phrases]=await Promise.all([...controls.keys()].map(url=>import(url)))
    return {baseline:baseline.byId,phrases:phrases.byId}
  }finally{
    hook.deregister()
  }
}
