import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {inspectIdea,digest} from './plan.mjs'
import {inputProbe} from './probe.mjs'
import {reviewFeedback} from '../feedback/index.mjs'
import {readRecipe,compact} from '../../studio/forge/all.mjs'
import {assemble} from '../../studio/forge/export.mjs'
import {makePortable} from '../../studio/highlights/portable/index.mjs'
import {productionNote} from '../../studio/forge/production-note.mjs'

export async function deliver(input,{review,allowPartial=false,advice=null}={}){
  const {report,p}=inspectIdea(input,{advice})
  if(!p||!report.review)throw Error(report.question||'先选择一个可运行的动作。')
  if(review!==report.review)throw Error('本次方案尚未确认或已经改变，请重新查看制作单。')
  if(report.status==='partial'&&allowPartial!==true)throw Error('仍有未覆盖的要求，先确认是否只试玩已实现的部分。')
  const next=readRecipe(compact(p))
  if(digest(next.config)!==digest(p.config))throw Error('恢复配方与原方案不符。')
  const proof=await inputProbe(next)
  if(proof.status==='failed')throw Error('重开或重复操作有差异，停止交付。')
  const feedback=await reviewFeedback(compact(next))
  const [fixed,shared]=await Promise.all([assemble(next,u=>readFile(u,'utf8')),makePortable(compact(next))])
  if(digest(fixed.html)!==fixed.recipe.sha256)throw Error('导出指纹不符。')
  // Shareable pages are generated solely from allowlisted ids and typed game
  // parameters. The owner's text, declined requests and diagnostics remain local.
  const files={
    'play.html':fixed.html,
    'remix.html':shared.html,
    'recipe.json':JSON.stringify(fixed.recipe,null,2)+'\n',
    'production.md':productionNote(next)
  }
  const receipt={
    version:1,tool:'zaochang-authoring',stage:'local-prototype',review,partial:report.status==='partial',
    changed:report.changed,locked:report.locked,protected:report.protected,rows:report.rows,
    ...(report.playSource?{playSource:report.playSource}:{}),
    scope:report.limits.map(v=>v.label),deferredCount:report.parked.length,decision:report.decision,
    config:next.config,proof,feedback,sha256:Object.fromEntries(Object.entries(files).map(([name,data])=>[name,digest(data)])),
    humanAcceptance:null,paidModelCall:false,published:false
  }
  const owner=['# '+next.title+' · 本地交付','',
    '直接打开 play.html 试玩。把 remix.html 交给朋友即可让对方在离线状态下继续修改。其他文件用于团队检查。','',
    ...(receipt.partial?['**本次仅交付已确认的部分。** '+receipt.scope.join('、')+'。另有 '+receipt.deferredCount+' 项想法留待后续。','']:[]),
    ...(report.playSource?['已指定《'+report.playSource.title+'》提供玩法。请核对下面的动作依据，自选动作仍归作者。','']:[]),
    ...report.rows.map(r=>'- '+r.role+'　'+r.title+'　'+r.proof+'　'+r.effect),'',
    '## 先试第一步','',report.decision.first,report.decision.choice,report.decision.cost,'',
    '## 内部复测','',proof.guide,
    proof.observation?'第 '+proof.observation.frame+' 帧首次读到区别。静置时为“'+proof.observation.idle+'”，操作时为“'+proof.observation.active+'”。':'本次短操作未能区分结果，请手动复核。',
    '相同起点已复验重开与重复输入。这里只检查操作反应，不代表已经通关、玩家喜欢或通过美术验收。','',
    '## 一段示例操作能走到哪一步','',
    ...Object.entries({response:'按键有响应',feedback:'动作改变了局面',point:'首次得分',win:'本局胜利'}).map(([key,name])=>{
      const result=feedback.levels[key]
      return '- '+name+'　'+(result.status==='observed'?'第 '+result.frame+' 帧观察到':'此片段未确认')
    }),
    '','以上四项分开记录。示例操作时间很短，未确认的项目要继续实玩，不能据此判定失败。','',
    '## 仍需人工确认','',
    '- 对照需求检查参考贡献，特别是待确认的联想和未做部分。',
    '- 在电脑和触屏上各玩一轮，包含失败、重来和胜利。试一次与预期相反的选择。',
    '- 断网打开分享版，只改一项后再下载。使用空白浏览器打开新版本，核实其余选择不变。',''
  ].filter(v=>v!==undefined).join('\n')
  return {receipt,files:{...files,'receipt.json':JSON.stringify(receipt,null,2)+'\n','请先读我.md':owner}}
}
export async function writeDelivery(output,materials){
  const dir=resolve(output)
  await mkdir(resolve(dir,'..'),{recursive:true})
  await mkdir(dir) // A prior build, even an incomplete one, is never overwritten.
  for(const [file,data] of Object.entries(materials.files)){
    const path=join(dir,file)
    await writeFile(path,data,{flag:'wx'})
    if(digest(await readFile(path,'utf8'))!==digest(data))throw Error('写入后校验失败。')
  }
  return dir
}
