// The same builder serves the local editor and reproducible Node exports.
import {portableEditor,questEditorSource,revisionTag,targetLabel} from './editor.mjs'
import {receiptFor,receiptLine} from './notice.mjs'
import {batonKit,mountBaton} from './baton.mjs'
import {challengeKit} from './choice/challenge.mjs'
import {takeKit} from './take.mjs'
import {choiceSource} from './choice/index.mjs'
import {readRecipe} from '../../forge/all.mjs'
import {manualGame} from '../../../fusion/weave/designed.mjs'
import {decodeReturn} from './return.mjs'
import {describeMechanism} from '../../../library/decision-contracts/index.mjs'
import {goalsFor} from '../../../production/goals/index.mjs'
import {gameSource,playerSource} from '../../forge/embed.mjs'

async function getSource(file){
  if(file.protocol==='file:')return (await import('node:fs/promises')).readFile(file,'utf8')
  const response=await fetch(file)
  if(!response.ok)throw new Error('无法读取本地组件')
  return response.text()
}
const engineFile=engine=>new URL('../../../production/forge/'+engine+'/index.mjs',import.meta.url)
const runtimeFile=new URL('../../forge/runtime.mjs',import.meta.url)
const playerCssFile=new URL('../../forge/player.css',import.meta.url)
const toData=source=>{
  const bytes=new TextEncoder().encode(source)
  let text=''
  for(let start=0;start<bytes.length;start+=16384)text+=String.fromCharCode(...bytes.subarray(start,start+16384))
  return 'data:text/javascript;base64,'+btoa(text)
}
const cleanStyle=value=>String(value).replaceAll('</style>','<\\/style>')
const json=value=>JSON.stringify(value).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026')

export async function makePortable(recipe,read=getSource,options={}){
  return compose(readRecipe(recipe).config,read,options)
}
export async function reopenPortable(text,read=getSource){
  const {config,point,targetFrom,editsFrom,discarded,ticket,take}=decodeReturn(text)
  const pack=await compose(config,read,{point,targetFrom,editsFrom,ticket,take})
  return {...pack,config,discarded,hasPoint:!!point,hasTicket:!!ticket,hasTake:!!take}
}
async function compose(config,read,{targetFrom=null,editsFrom=null,point=null,ticket=null,take=null}){
  const finalConfig={engine:config.engine,world:config.world,feel:config.feel,pattern:config.pattern,difficulty:config.difficulty,seed:config.seed,target:config.target,...(config.look?{look:config.look}:{}),...(config.grade?{grade:config.grade.slice()}:{}),...(config.tempo?{tempo:config.tempo}:{}),...(config.challenge?{challenge:config.challenge}:{})}
  if(targetFrom!==null&&(![3,5,7].includes(targetFrom)||targetFrom===config.target))throw Error('请用不同的有效目标作对照。')
  const note=receiptFor(editsFrom,finalConfig)
  const quest=config.engine==='quest'
  if(quest&&((config.world==='ink'&&config.composition==='waterwheel')||
    (config.world==='neon'&&config.composition==='station')))finalConfig.composition=config.composition
  const baton=point===null?null:batonKit().clean(point,finalConfig)
  if(point!==null&&!baton)throw Error('接力点与当前设置不同。')
  const cut=takeKit().clean(batonKit(),finalConfig,take)
  if(take!==null&&(!cut||ticket||point))throw Error('操作回放只能单独附上，且要和当前设置相同。')
  const invite=challengeKit().clean(ticket,batonKit(),finalConfig,baton)
  if(ticket&&!invite)throw Error('挑战题与当前设置不同。')
  // Ship only three short, trusted descriptions of the local rules. No catalogue or publisher data.
  const manual=manualGame(config.engine)
  const patterns=manual?Object.keys(manual.variants):['sweep','switch','pulse']
  const variations=Object.fromEntries(patterns.map(pattern=>{
    const c={...finalConfig,pattern}
    const {verb,choice,cost}=describeMechanism(c)
    const goal=goalsFor(c)
    const tasks=goal?Object.fromEntries([3,5,7].map(target=>[target,goalsFor({...c,target}).conditions[1]])):null
    return [pattern,{verb,choice,cost,...(goal?{goal:goal.title,tasks}:{})}]
  }))
  const allowGoalChange=Object.values(variations).some(x=>x.goal)
  const [game,player,style]=await Promise.all([engineFile(finalConfig.engine),runtimeFile,playerCssFile].map(read))
  const scene=toData(await gameSource(game,finalConfig,read,toData,{allowWorldChange:true,allowGoalChange}))
  const runtime=toData(await playerSource(player,finalConfig,read))
  const playerCss=cleanStyle(style)
  const configText=json(finalConfig)
  // Match the browser's HTML serialization, including empty attributes and
  // LF in inline scripts/styles. The same design must have one byte sequence.
  const page=[
    '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
    '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\' data:; img-src data:; connect-src \'none\'; base-uri \'none\'; form-action \'none\'">',
    '<title>造场离线分享版</title><style>',playerCss,
    'body{margin:0;background:#08121d;color:#eef6f1;font:15px/1.55 system-ui,"Microsoft YaHei UI",sans-serif}main{width:min(1080px,94vw);margin:clamp(20px,4vw,48px) auto}.top{display:flex;justify-content:space-between;gap:16px;align-items:start;margin-bottom:18px}.eyebrow{color:#bcf693;font:700 12px/1.5 ui-monospace,monospace;letter-spacing:.13em}.objective{display:block;color:#bcf693;font-weight:700;font-size:14px;line-height:1.6;overflow-wrap:anywhere}#objective{margin:0 0 10px}#save-goal{margin:16px 0 -6px}.top h1{font-size:clamp(25px,4vw,42px);margin:5px 0}.top p,.notes{margin:0;color:#afc0c8}.share{color:#8da4ad;text-align:right;font-size:12px}.sheet{display:grid;grid-template-columns:minmax(0,2fr) minmax(245px,1fr);gap:18px}.panel{background:#111d29;border:1px solid #253847;border-radius:18px;padding:16px}.sheet>*{min-width:0}.changes{display:grid;grid-template-columns:minmax(0,1fr);gap:13px}.changes select{font:inherit;max-width:100%;min-height:44px}.changes .rules{font-size:14px;color:#bcf693;font-weight:700}.rules p{margin:7px 0 0;color:#d4e0e5;font-weight:500;line-height:1.55}.rules small{display:block;color:#a8bdc9;font-size:12px;font-weight:400;margin-top:2px}.changes .layer{font-size:14px}.layer input{flex:none}#task{color:#aac4cb;font-size:13px;display:block}.sheet>div.panel{align-self:start;width:100%;box-sizing:border-box}.changes label{color:#b5c2c7;font-size:13px}.changes .layer{display:flex;align-items:center;gap:8px;min-height:38px;color:#eff6ec;cursor:pointer}.changes .layer[hidden]{display:none}.layer input{margin:0;accent-color:#bcf693;width:19px;height:19px}.changes select{width:100%;display:block;margin-top:5px;padding:10px;border-radius:10px;border:1px solid #314757;background:#0a1722;color:#eef6f1}.changes button,.download{border:0;border-radius:11px;padding:11px 14px;font:700 14px system-ui;cursor:pointer}.changes button{background:#233447;color:#eef6f1}.download{background:#bcf693;color:#13251b;width:100%;margin-top:14px}.notes{font-size:12px;margin-top:15px}.notes b{color:#d7e9dd}@media(max-width:760px){main{width:min(96vw,680px);margin:17px auto}.top{display:block}.share{text-align:left;margin-top:10px}.sheet{display:flex;flex-direction:column}.panel{padding:12px}.top h1{font-size:28px}}',
    '.goal-tools{border:0;margin:0;padding:0;min-width:0}.goal-tools legend{font-weight:700;font-size:14px;margin-bottom:7px}#targets{display:flex;gap:6px}#targets button{flex:1;min-height:44px;font-size:16px;background:#192c3e;border:1px solid #34495c;color:#d0dce7}#targets button[aria-pressed=true]{color:#10261f;border-color:#98e3c4;background:#a7ebcb}.target-explain{color:#a8bbcd;font-size:12px;margin:6px 0 0}.changes button:focus-visible,.download:focus-visible,#compare-switch:focus-visible{outline:3px solid #f8d79a;outline-offset:2px}#compare-panel{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;margin-bottom:12px;background:#1b333b;color:#e9ffef;border-radius:12px;font-size:14px}#compare-panel[hidden]{display:none}#compare-info{display:block;font-weight:750;font-variant-numeric:tabular-nums}#compare-panel small{display:block;color:#adc7ca;font-size:12px}#compare-switch{color:#c5f7d7;background:#173039;border:1px solid #86c9ae;border-radius:9px;padding:7px 12px;min-height:42px;white-space:nowrap;cursor:pointer;font-weight:700}#received-note{padding:8px 12px;margin-bottom:10px;font-size:13px;line-height:1.6;color:#fff1c6;background:#343126;border-radius:10px;overflow-wrap:anywhere}#carry-row,#note-row{background:#193038;border-radius:10px;padding:6px 10px;font-size:13px;line-height:1.5}#delta{overflow-wrap:anywhere;font-weight:650;color:#ecdaae;margin-top:10px;font-size:13px}.share-col{align-self:start}.changes .pair{display:grid;grid-template-columns:1fr 1fr;gap:10px}.pair label{min-width:0}.changes .pair select{padding:8px 6px}.changes label{font-weight:600}.top h1{letter-spacing:.01em}.rules label{display:block}button:hover{filter:brightness(1.08)}.panel .notes{line-height:1.65}.sheet>div.panel{position:sticky;top:12px}@media(max-width:760px),(max-height:620px){.sheet>div.panel{position:static}.sheet>aside{align-self:stretch}.share-col{width:auto}.top{margin-bottom:13px}.top .share{margin-top:3px}.share br{display:none}.share br+span{margin-left:8px}.top h1{font-size:24px}.top p{font-size:13px}.top .eyebrow{font-size:10px}.sheet{gap:12px}}@media(max-width:380px){#compare-panel{padding:8px;gap:6px}#compare-info{font-size:13px}#compare-switch{padding:5px 8px}}',
    '.jump-form{display:none}@media(max-width:760px){.top{position:relative}.top h1{padding-right:108px}button.jump-form{display:block;min-height:44px;border:1px solid #3d655c;background:#162e30;color:#bcf6e1;padding:8px 14px;border-radius:12px;font-size:14px;font-weight:650}#jump-form{position:absolute;right:0;top:8px}#jump-game{width:100%;margin:14px 0 0}.share-col,#objective{scroll-margin-top:10px}}</style></head><body><main><header class="top"><div><div class="eyebrow">ZAOCHANG · OFFLINE REMIX</div><h1>这局拿去改</h1><p>改一项就会重新开局。下载后，朋友也能继续改。</p></div><div class="share">造场离线分享版<br><span>不联网 · 不收集数据</span></div><button type="button" class="jump-form" id="jump-form">改这局 ↓</button></header><section class="sheet"><div class="panel"><div id="received-note" hidden=""></div><div id="compare-panel" hidden=""><div><span id="compare-info"></span><small>只换目标，重新开局</small></div><button type="button" id="compare-switch"></button></div><div id="objective" class="objective"></div><div id="game"></div></div><aside class="panel share-col"><div class="changes"><fieldset class="goal-tools"><legend>目标　<span id="target-caption"></span></legend><div id="targets"><button type="button" data-target="3">3</button><button type="button" data-target="5">5</button><button type="button" data-target="7">7</button></div></fieldset><div class="rules"><label for="pattern">换个玩法</label><select id="pattern" data-change="pattern" aria-describedby="decision risk"></select><p id="decision"></p><small id="risk"></small></div><label class="layer" id="advanced" hidden=""><input type="checkbox" data-challenge="" aria-describedby="task"><span>进阶目标 <small id="task"></small></span></label><label>场景<select data-change="world"><option value="neon">夜色都市</option><option value="alpine">雪岭晨光</option><option value="dusk">落日沙海</option><option value="ink">水墨江山</option></select></label><div class="pair"><label>操控<select data-change="feel"><option value="flow">平顺</option><option value="snap">灵敏</option><option value="weight">惯性</option></select></label><label>难度<select data-change="difficulty"><option value="easy">轻松</option><option value="normal">标准</option><option value="hard">挑战</option></select></label></div><label class="layer" hidden=""><input type="checkbox" data-keep="look"><span></span></label><label class="layer" hidden=""><input type="checkbox" data-keep="tempo"><span></span></label><button type="button" id="restore">复原这一局</button><label class="layer" id="carry-row" hidden=""><input type="checkbox" id="carry"><span id="carry-label"></span></label><label class="layer" id="note-row" hidden=""><input type="checkbox" id="send-note"><span id="note-label"></span></label></div><p id="delta" role="status"></p><button type="button" id="jump-game" class="jump-form">↑ 回去试玩</button><span id="save-goal" class="objective"></span><small id="share-start" style="display:block;color:#a8dacd;margin:6px 0 0"></small><button type="button" class="download" id="download" aria-describedby="save-goal share-start">下载我的版本 ↓</button><button type="button" id="save-settings" style="width:100%;min-height:44px;margin-top:10px;border:1px solid #395061;border-radius:11px;background:#182c3a;color:#e2eef5;font:650 14px system-ui;cursor:pointer" aria-describedby="return-hint">只存本局设置 ↓</button><p class="notes" id="return-hint">回造场后点「打开朋友的版本」，选分享版 HTML 或设置 JSON。只存设置会从头开始，不带接力进度。</p><p class="notes"><b>这一版的设定</b><br><span id="state" role="status"></span></p><p class="notes">原创网页小样，不含原作素材、个人信息或跟踪代码。</p></aside></section></main>',
    '<script type="application/json" id="zc-take">',json(cut),'</script><script type="application/json" id="zc-ticket">',json(invite),'</script><script type="application/json" id="zc-baton">',json(baton),'</script><script type="application/json" id="zc-note">',json(note),'</script><script type="application/json" id="zc-compare">',json(targetFrom),'</script><script type="application/json" id="zc-variations">',json(variations),'</script><script type="application/json" id="zc-config">',configText,'</script><script type="module">import {createScene} from "',scene,'";import {mountPlayer,createGestures,openingPrompt} from "',runtime,'";',
    '(',quest?questEditorSource():portableEditor.toString(),')(createScene,mountPlayer,createGestures,openingPrompt,',revisionTag.toString(),',',targetLabel.toString(),',',receiptFor.toString(),',',receiptLine.toString(),',',batonKit.toString(),',',mountBaton.toString(),',null,',choiceSource(finalConfig),')',
    '</script></body></html>'
  ].join('').replace(/\r\n?/g,'\n')
  return {html:page,filename:'zaochang-remix-'+finalConfig.engine+'-'+revisionTag({...finalConfig,...(targetFrom===null?{}:{targetFrom}),...(note?{note}:{}),...(baton?{baton}:{}),...(invite?{ticket:invite}:{}),...(cut?{take:cut}:{})})+'.html'}
}
