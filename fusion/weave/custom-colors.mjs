// Three RGB swatches and four bounded integers. A personal colour choice
// never recovers catalogue names or provenance, and never grants a review pass.
import {finishes} from './appearance.mjs'
import {worldName} from './components.mjs'
export function isGrade(g){
  return Array.isArray(g)&&g.length===7&&
    [0,1,2].every(i=>typeof g[i]==='string'&&/^#[0-9a-f]{6}$/i.test(g[i]))&&
    [3,4,5,6].every(i=>Number.isInteger(g[i])&&g[i]>=(i===6?-100:0)&&g[i]<=100)
}
export function paintKey({world,look,grade}){
  const key='~'+world+'.'+(look||'base')
  if(grade===undefined)return key
  if(!isGrade(grade)||!Object.hasOwn(finishes,look))throw Error('无法保留画面设置')
  return key+'.'+grade.slice(0,3).map(v=>v.slice(1)).join('')+
    grade.slice(3).map((v,i)=>(v+(i===3?100:0)).toString(16).padStart(2,'0')).join('')
}
export function personalPaint(key){
  if(typeof key!=='string'||key.length>52)return null
  const m=/^~([a-z]+)\.([a-z]+)\.([0-9a-fA-F]{26})$/.exec(key)
  if(!m||!Object.hasOwn(worldName,m[1])||!Object.hasOwn(finishes,m[2]))return null
  const [,world,look,bytes]=m
  const grade=[...[0,6,12].map(i=>'#'+bytes.slice(i,i+6)),
    ...[18,20,22,24].map(i=>parseInt(bytes.slice(i,i+2),16)-(i===24?100:0))]
  if(!isGrade(grade)||paintKey({world,look,grade})!==key)return null
  return {world,look,grade,key,mode:'custom',confidence:'manual',origin:'收到的设置',rule:'author-design',cues:[],
    reason:worldName[world]+' · 沿用收到的配色',label:worldName[world]+' · 自选配色',
    description:'保留收到的环境光和颜色。换画面参考时会一起更新。',limit:'这是自选配色，没有恢复原作者的画面参考。'}
}
