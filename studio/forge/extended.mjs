// Extend the current UI separately from the frozen first-draw comparison and model shortlist.
import * as original from './recipe.mjs'
import {profiles as expansion} from '../../library/next-dna/index.mjs'
import {compose} from '../../fusion/forge/index.mjs'
export const {roles,defaults,compact}=original
export const profiles=[...original.profiles,...expansion.map(p=>p.engine==='harvest'?{...p,engine:null,orchard:true}:p)]
export const byId=new Map(profiles.map(p=>[p.id,p]))
export const labels={...original.labels,survive:'俯视生存',traverse:'山野探路'}
export const presets={...original.presets,
  survive:['lore-survivors','west-cyberpunk-2077','F1'],
  traverse:['console-ghost-of-tsushima','A3','SKY']}
const kinds={
  survive:{name:'追光',action:'靠近光团，选金色得护盾或青色提速。躲开影兽，按动作键闪避',patterns:{sweep:'沿边轮换',switch:'穿越追逐群',pulse:'远近交替，成对增援'}},
  traverse:{name:'巡灯',action:'沿山路走到金灯旁停步点亮。转去蓝泉补充灯油，移动中按动作键冲刺',patterns:{sweep:'沿平缓长弧前进',switch:'两侧交替绕行',pulse:'长短路段交替'}}
}
const scenery={ink:'松岚',alpine:'雪峰',neon:'夜城',dusk:'沙海'}
export function plan(ids,options={}){
  if(!Array.isArray(ids)||ids.length!==3||!ids.every(id=>byId.has(id)))throw Error('需要三款已有档案')
  const rows=ids.map(id=>byId.get(id)),[a,b,c]=rows
  const opts={seed:options.seed??42,target:options.target??5,difficulty:options.difficulty??'normal'}
  const base={version:1,ids:[...ids],options:opts,rows}
  if(!Object.hasOwn(kinds,a.engine))return {...compose(rows,opts),...base}
  const selected=kinds[a.engine],engine=a.engine,pattern=a.pattern,world=b.world,feel=c.feel
  const gaps=rows.map((p,i)=>roles[i]+' · '+p.title+' · '+p.limit)
  if(new Set(ids).size!==3||![3,5,7].includes(opts.target)||!Number.isInteger(opts.seed)||opts.seed<1||opts.seed>9999||
    !['easy','normal','hard'].includes(opts.difficulty)||!Object.hasOwn(selected.patterns,pattern)||
    !Object.hasOwn(scenery,world)||!['flow','weight','snap'].includes(feel)){
    return {...base,status:'blocked',title:'待调整',summary:'请选择三款不同作品并检查关卡参数。',config:null,contributions:[],alternatives:[],gaps}
  }
  const contributions=[a.play+' → '+labels[engine]+'，'+selected.patterns[pattern],b.art+' → '+labels[world],c.touch+' → '+labels[feel]+'移动']
  return {...base,status:'ready',config:{engine,world,feel,pattern,...opts},gaps,alternatives:[],
    contributions:contributions.map((s,i)=>roles[i]+' · '+rows[i].title+' · '+s),title:scenery[world]+selected.name,
    summary:selected.action+'。本次以'+opts.target+'分为目标。'}
}
export function readRecipe(input){
  if(input?.version!==1)throw Error('版本无效')
  const p=plan(input.ids,input.options)
  if(p.status!=='ready')throw Error(p.summary)
  return p
}
export function search(q,p){return original.search(q,p)||Boolean(p.engine&&labels[p.engine].includes(q.trim()))}
export function parseIdea(text){
  const q=original.parseIdea(text)
  const kind=/割草|生存|幸存者|躲怪|躲避怪|影兽/.test(text)?'survive':
    /探路|探索|远足|徒步|点灯|巡山|补给|第三人称/.test(text)?'traverse':null
  if(!kind)return q
  const ids=[presets[kind][0]]
  for(const [i,field] of ['world','feel'].entries()){
    const choice=byId.get(presets[kind][i+1])
    const want=q.spec[field]||choice[field]
    ids.push([choice,...profiles].find(p=>p[field]===want&&!ids.includes(p.id)).id)
  }
  return {...q,ids,matched:true,spec:{...q.spec,engine:kind},gaps:q.gaps.filter(g=>!g.startsWith('玩法'))}
}
