import {profiles} from '../../library/dna/index.mjs'
import {compose} from '../../fusion/forge/index.mjs'
export {profiles}
export const byId=new Map(profiles.map(p=>[p.id,p]))
export const labels={drive:'弯道驾驶',jump:'平台跳跃',fly:'自由滑翔',alpine:'雪岭晨光',neon:'霓虹都市',ink:'水墨江山',dusk:'落日沙海',flow:'平顺',weight:'惯性',snap:'灵敏',switch:'交替折返',sweep:'长弧顺行',pulse:'疏密交替'}
export const roles=['玩法','画面','手感']
export const presets={drive:['F2','west-cyberpunk-2077','F1'],jump:['A1','A3','SKY'],fly:['SKY','F2','F4']}
export const defaults={seed:42,target:5,difficulty:'normal'}
export function plan(ids,options={}){
  if(!Array.isArray(ids)||ids.length!==3||!ids.every(id=>byId.has(id)))throw Error('需要从已整理的参考中选满三款。')
  const rows=ids.map(id=>byId.get(id))
  const recipe={seed:options.seed??42,target:options.target??5,difficulty:options.difficulty??'normal'}
  return {...compose(rows,recipe),version:1,ids:[...ids],options:recipe,rows}
}
export function compact(p){return {version:1,ids:p.ids,options:p.options}}
export function readRecipe(data){
  if(!data||data.version!==1)throw Error('请使用本工作台导出的配方文件。')
  const p=plan(data.ids,data.options)
  if(p.status!=='ready')throw Error(p.summary)
  return p
}
export function randomTrio(rng=Math.random){
  const pick=a=>a[Math.floor(rng()*a.length)]
  const a=pick(profiles.filter(x=>x.engine)),b=pick(profiles.filter(x=>x.id!==a.id))
  return [a.id,b.id,pick(profiles.filter(x=>x.id!==a.id&&x.id!==b.id)).id]
}
const fuzzy=s=>String(s).normalize('NFKC').toLowerCase().replace(/[\s《》：·:,，。.!！\-]/g,'')
const aliases={F2:'forza horizon 5 fh5 地平线5',SKY:'sky 光遇',A1:'celeste 蔚蓝',GTA:'gta5 侠盗猎车手5 侠盗飞车',A3:'hollow knight 空洞骑士',F1:'nfs need for speed 极品飞车热浪','west-cyberpunk-2077':'cyberpunk 2077 赛博朋克2077','lore-no-mans-sky':'no mans sky'}
export function search(q,row){
  const needle=fuzzy(q)
  return !needle||[row.title,row.id,aliases[row.id]||'',row.play,row.art,row.touch,labels[row.engine]||'',labels[row.world],labels[row.feel]].some(v=>fuzzy(v).includes(needle))
}
export function parseIdea(text){
  const find=table=>Object.entries(table).find(([,match])=>match.test(text))?.[0]
  const engine=find({fly:/滑翔|飞行|飞机|飞翔|穿云|穿环|飞越|飞船/,jump:/跳|跑酷|平台|横版|攀登/,drive:/赛道|弯道|赛车|竞速|驾(?!校)|(?<!列|火|电|班|客|风|缆|水|餐|手推)车(?!票|站|窗|间|库|门|厢|轮|照片)|漂移|公路/})
  const world=find({neon:/霓虹|夜色|赛博|高楼|都市/,ink:/山水|水墨|江山|国风/,alpine:/雪|冰川|高山/,dusk:/沙海|沙漠|沙丘|大漠|夕阳|落日|日落|黄昏|晚霞|傍晚|日暮|暮色|夕照|霞光/})
  const feel=find({flow:/放松|平顺|平滑|丝滑|柔和|休闲/,snap:/灵敏|灵活|敏捷|迅速|爽快|松手.{0,5}(?:停|收住)|(?:按|点).{0,3}就(?:有反应|响应|生效)|跟手|(?:手感|响应|控制|操作|操控|移动)(?:要|更|很|偏|想要|比较)?轻快|(?:动作|操作|操控|手感)?(?:反应|响应)(?:要|更|得|很|能)?快/,weight:/沉重|厚重|重量|惯性|沉稳|松(?:手|开).{0,4}(?:还|继续|仍).{0,3}滑|(?:手上|上手|手感|操作|操控|反应|按键)(?:要|有|得|更|很|来|带|有点|一点|点|比较|一些){0,5}分量/})
  const difficulty=find({easy:/简单|轻松|容易|休闲/,hard:/高难|困难|地狱|极难/})||'normal'
  const spec={engine,world,feel}, ids=[]
  for(const [i,key] of ['engine','world','feel'].entries()){
    const v=spec[key], def=presets[engine||'drive'][i]
    const set=profiles.filter(p=>!ids.includes(p.id)&&(!v||p[key]===v)&&(i||p.engine))
    const named=set.find(p=>fuzzy(text).includes(fuzzy(p.title)))
    const chosen=named||set.find(p=>p.id===def)||set[0]
    ids.push(chosen.id)
  }
  const gaps=[]
  for(const [k,f] of Object.entries({engine:'玩法',world:'画面',feel:'手感'}))if(!spec[k])gaps.push(f+'用建议值')
  return {ids,difficulty,gaps,matched:Boolean(engine||world||feel),spec}
}
export function shortlist(text){
  const {ids}=parseIdea(text)
  const named=profiles.filter(p=>fuzzy(text).includes(fuzzy(p.title)))
  const selected=new Set([...ids,...named.map(p=>p.id)])
  for(const key of ['drive','jump','fly',null]){
    for(const p of profiles.filter(p=>p.engine===key).slice(0,6))selected.add(p.id)
  }
  return [...selected].slice(0,32).map(id=>byId.get(id))
}
