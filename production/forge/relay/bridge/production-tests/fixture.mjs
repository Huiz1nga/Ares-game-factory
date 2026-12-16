// 只链接公开规则。模拟上游特征提取和画面菜单，不加载真实记录或用户数据。
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import * as components from '../../../../../fusion/weave/components.mjs'
import * as bridge from '../index.mjs'
import * as author from '../../author/index.mjs'
import * as lens from '../../../../../studio/forge/lens/index.mjs'
import * as clock from '../../../../../studio/forge/runtime.mjs'
export {components,bridge,author}
const root=new URL('../../../../../',import.meta.url)
const path=k=>new URL(k,root).href
const none=()=>[]
const blank=()=>null
const single=()=>({decision:'pass'})
const clean={engine:'drive',pattern:'sweep',origin:'合成动作',cues:['转向'],rank:20,reason:'连续转向'}
const alternate={...clean,engine:'drive',pattern:'pulse',rank:10,reason:'反向移动'}
const injected=['sweep','switch','pulse'].map((pattern,i)=>({...clean,engine:'relay',pattern,rank:1000,
  ...(i===1?{mode:'dossier'}:{})}))
const records=Array.from({length:3},(_,n)=>({id:'synthetic-'+n,title:'合成'+n,genre:'轮流',play:['接力'],aliases:[],art:[],url:'local'}))
const roles=['玩法','画面','手感']
class Element{
  constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.value=''}
  append(...els){this.children.push(...els)}
  setAttribute(k,v){this[k]=v}
  replaceChildren(){this.children=[];this.value=''}
  add(o){if(!this.children.length)this.value=o.value;this.append(o)}
}
export const hash=data=>createHash('sha256').update(JSON.stringify(data)).digest('hex')
export async function load(includeRelay=false){
  if(!vm.SourceTextModule)throw Error('请使用 node --experimental-vm-modules')
  const ctx=vm.createContext({document:{createElement:t=>new Element(t)},Option:class{constructor(label,value){this.label=label;this.value=value}}})
  const fake={
    'fusion/weave/components.mjs':components,
    'production/forge/relay/bridge/index.mjs':bridge,
    'production/forge/relay/author/index.mjs':author,
    'production/goals/index.mjs':{goalsFor:blank},
    'studio/forge/language.mjs':{anchorIdea:blank},
    'library/live-catalog.mjs':{records},
    'studio/forge/extended.mjs':{byId:new Map(),profiles:[],roles,labels:{},presets:{},
      compact:({version,ids,options})=>({version,ids,options})},
    'studio/forge/lens/index.mjs':lens,
    'studio/forge/runtime.mjs':clock,
    'studio/forge/guidance.mjs':{explainFeel:blank},
    'library/semantics/facts.mjs':{facts:new Map()},
    'library/signals/index.mjs':{inspect:blank},
    'library/visual-parts/index.mjs':{sceneryFor:blank},
    'library/pacing/index.mjs':{pacingFor:none},
    'library/mechanism/index.mjs':{mechanismsFor:none},
    'library/handling/index.mjs':{handlingFor:none},
    'library/actions/index.mjs':{actionsFor:none},
    'library/role-match/index.mjs':{dispatchFor:none,scopeFor:()=>({kind:'none'})},
    'library/cross-evidence/index.mjs':{deduceFor:none},
    'library/store-zh/index.mjs':{localized:()=>({play:[],touch:[]}),localizedWitness:none},
    'library/context-check/index.mjs':{calibrate:single},
    'library/intent-review/index.mjs':{assess:single},
    'fusion/questions/index.mjs':{questionsFor:blank,isPreviousAnswer:()=>false,variantsFor:blank},
    'fusion/weave/operations.mjs':{operations:()=>({play:[],touch:[]})},
    'fusion/weave/chains.mjs':{chainsFor:none},
    'fusion/weave/color.mjs':{lighting:blank},
    'fusion/weave/verbs.mjs':{sense:r=>({play:[...(includeRelay?injected:[]),...(r===records[2]?[]:[alternate,clean])],touch:[]})},
    'fusion/weave/appearance.mjs':{finishes:{pixel:['像素','像素画面','ink']},appearances:none}
  }
  const cache=new Map()
  for(const [k,d] of Object.entries(fake)){
    const names=Object.keys(d)
    cache.set(path(k),new vm.SyntheticModule(names,function(){for(const n of names)this.setExport(n,d[n])},{context:ctx,identifier:path(k)}))
  }
  const modules=['fusion/weave/intent','fusion/weave/evidence','fusion/weave/catalog','studio/forge/all','studio/forge/intent','studio/forge/compare']
  for(const name of modules){
    const url=new URL(name+'.mjs',root)
    const m=new vm.SourceTextModule(readFileSync(url,'utf8'),{context:ctx,identifier:url.href})
    await m.link((key,ref)=>{
      const dep=cache.get(new URL(key,ref.identifier).href)
      if(!dep)throw Error('禁止加载未列明的依赖 '+key)
      return dep
    })
    await m.evaluate()
    cache.set(url.href,m)
  }
  const [intent,evidence,catalog,studio,panel,compare]=modules.map(k=>cache.get(path(k+'.mjs')).namespace)
  return {intent,evidence,catalog,studio,panel,compare}
}
