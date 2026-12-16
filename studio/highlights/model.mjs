import {creators,posts} from './series.mjs'
import {compact,readRecipe,labels,profiles,changeRoles} from '../forge/all.mjs'
import {changed,toPath,fromParams} from './share/index.mjs'

export {creators,labels,toPath,fromParams,changed}
export const channels=new Map(creators.map(row=>[row.id,row]))
export const feed=posts.map(item=>{
  const p=readRecipe({version:1,ids:item.ids,options:item.options})
  return {...item,channel:channels.get(item.author),recipe:compact(p),config:p.config,title:p.title}
})
export const lookup=new Map(feed.map(item=>[item.id,item]))
export const href=id=>'/studio/highlights/?clip='+encodeURIComponent(id)
export function signature(recipe){
  const c=readRecipe(recipe).config
  return [c.engine,c.world,c.feel,c.pattern,c.difficulty,c.seed,c.target,...(c.look||c.tempo?[c.look||'',c.tempo||'',...(c.grade||[])]:[]),...(c.challenge?[c.challenge]:[]),...(c.composition?[c.composition]:[])].join('/')
}
export function remixChoices(recipe,role){
  const p=readRecipe(recipe)
  const [idx,field,keys]=role==='world'?[1,'world',['alpine','dusk','ink','neon']]:[2,'feel',['flow','weight','snap']]
  return keys.map(key=>{
    const row=profiles.find(r=>r[field]===key&&!p.ids.includes(r.id))
    if(!row||p.config[field]===key)return null
    const ids=[...p.ids];ids[idx]=row.id
    const next=compact(readRecipe({version:1,ids,options:changeRoles(ids,p.ids,p.options)}))
    return {key,title:row.title,label:labels[key],recipe:next}
  }).filter(Boolean)
}
const key='zaochang.highlights.v1.'
export function getLocal(name,def){
  try{return JSON.parse(localStorage.getItem(key+name))??def}catch{return def}
}
export function putLocal(name,data){
  try{localStorage.setItem(key+name,JSON.stringify(data));return true}catch{return false}
}
export function shelf(){
  const store=getLocal('edits',[])
  if(!Array.isArray(store))return []
  return store.slice(0,60).flatMap(entry=>{
    try{
      const {postId,recipe}=fromParams(new URL(entry.path,'https://local.invalid').searchParams)
      if(!lookup.has(postId)||toPath(recipe,postId)!==entry.path||!changed(lookup.get(postId).recipe,recipe).length)return []
      const p=readRecipe(recipe)
      return [{postId,recipe,path:entry.path,title:p.title,config:p.config,changes:changed(lookup.get(postId).recipe,recipe)}]
    }catch{return []}
  })
}
export function saveEdit(postId,recipe){
  const source=lookup.get(postId)
  if(!source||!changed(source.recipe,recipe).length)return false
  const next=toPath(recipe,postId)
  const all=[{path:next},...shelf().filter(x=>x.path!==next).map(({path})=>({path}))].slice(0,60)
  return putLocal('edits',all)
}
export function saveBookmarks(ids){
  return putLocal('favorites',[...new Set(ids)].filter(id=>lookup.has(id)))
}
export function bookmarks(){
  const raw=getLocal('favorites',[])
  return new Set((Array.isArray(raw)?raw:[]).filter(id=>lookup.has(id)))
}
