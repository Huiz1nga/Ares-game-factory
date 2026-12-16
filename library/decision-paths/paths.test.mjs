import test from 'node:test'
import assert from 'node:assert/strict'
import {decisionPath} from './index.mjs'
import {allPairs} from './words.mjs'
import {pairs,families} from './lexicon.mjs'
import {games} from '../../fusion/weave/components.mjs'

const cell=(key,word,extra={})=>{
 const [engine,pattern]=key.split('.')
 return {key,engine,pattern,mode:'rule',rule:'tags',confidence:'partial',cues:[word],proof:{decision:'pass'},...extra}
}
const branch=()=>cell('story.sweep','故事推进')
const anchor=()=>cell('logic.sweep','推动木箱')
function probe({play=['故事推进','推动木箱'],summary='',genre='冒险',list=[branch(),anchor()],row={},options={},record={}}={}){
 const r={id:'locally-bound',genre,play,summary,...record}
 const p={id:'locally-bound',genre,tags:play,available:[list,[],[]],...row}
 const readers={record:r,scopeFor:(_,x)=>({kind:x.strict||'analogy'}),decisionScope:(_,x)=>({kind:x.ui||'analogy'})}
 const prior=JSON.stringify([p,r])
 const a=decisionPath(p,{...readers,...options})
 assert.equal(JSON.stringify([p,r]),prior)
 assert.deepEqual(a,decisionPath(p,{...readers,...options}))
 return a
}
function hold(q){
 assert.equal(q.before,q.after)
 assert.equal(q.suggestion,null)
}
test('all published branches have an explicitly scoped lexicon entry',()=>{
 for(const [engine,g] of Object.entries(games)){
   assert.ok(Object.hasOwn(families,engine))
   for(const p of Object.keys(g.variants))assert.ok(pairs[engine+'.'+p]||pairs[engine])
 }
})
test('direct structured pair, UTF-16 location and nominal order',()=>{
 const q=probe()
 assert.equal(q.reason,'suggest')
 assert.equal(q.suggestion.key,'logic.sweep')
 assert.deepEqual(q.suggestion.source,{field:'play',index:1,term:'推动木箱',at:0,object:'木箱',verb:'推动',bound:true})
 const p=probe({list:[branch(),cell('deck.switch','卡组构筑')],play:['剧情推进','卡组构筑']})
 assert.equal(p.suggestion.source.verb,'构筑')
 assert.equal(p.suggestion.source.object,'卡组')
 const a=probe({play:['故事推进'],summary:'🌿。玩家可以推动木箱。'})
 assert.equal(a.suggestion.source.at,7)
})
test('story can win when the verb has a narrative operand',()=>{
 for(const [key,cue] of [['story.sweep','对话选择'],['story.switch','核对证词'],['story.pulse','取舍物资']]){
   const q=probe({play:['探索',cue,'剧情'],list:[cell('traverse.sweep','探索'),cell(key,cue)]})
   assert.equal(q.after,key)
   assert.equal(q.suggestion.kind,'analogy')
 }
})
test('protect genuine story choices and core / local from either reader',()=>{
 for(const cue of ['对话选择','影响结局','恋爱模拟','视觉小说','分支选择','选择回应','选择会影响同伴的信任'])
   hold(probe({play:[cue,'推动木箱']}))
 for(const kind of ['core','part','none','custom','dossier']){
   for(const reader of ['ui','strict']){
     hold(probe({list:[{...branch(),[reader]:kind},anchor()]}))
     hold(probe({list:[branch(),{...anchor(),[reader]:kind}]}))
   }
 }
 hold(probe({list:[{...branch(),confidence:'strong'},anchor()]}))
})
test('no cross-tier exchange or confidence laundering',()=>{
 const confirm={decision:'confirm',issue:'indirect'}
 const a={...branch(),proof:confirm},b={...anchor(),proof:confirm}
 hold(probe({list:[a,anchor()]}))
 hold(probe({list:[branch(),b]}))
 hold(probe({list:[a,{...b,proof:{decision:'veto'}}]}))
 hold(probe({list:[a,{...b,proof:{decision:'confirm',issue:'actor-not-player'}}]}))
 const q=probe({list:[a,b]})
 assert.equal(q.suggestion.proof,'confirm')
 assert.equal(q.suggestion.kind,'analogy')
})
test('authored, editorial, historic, challenge and ambiguous paths stay put',()=>{
 for(const options of [{selected:branch()},{picks:[]},{recipe:{}},{locked:true},{options:{challenge:'decision'}},{first:branch()}])
   hold(probe({options}))
 for(const row of [{editorial:true},{selection:'~duel.pulse'},{options:{picks:[null,null,null]}}])hold(probe({row}))
 for(const patch of [{mode:'dossier'},{mode:'custom'},{key:'~logic.sweep'},{confidence:'manual'},{key:'?logic.sweep'},{extractor:'chains'},{key:'@logic.sweep'},{rule:'manual-choice'}])
   hold(probe({list:[branch(),{...anchor(),...patch}]}))
 hold(probe({list:[branch(),anchor(),anchor()]}))
 const other=cell('deck.switch','组建卡组')
 for(const list of [[branch(),anchor(),other],[branch(),other,anchor()]]){
   const q=probe({play:['故事推进','推动木箱','组建卡组'],list})
   assert.equal(q.reason,'ambiguous')
   hold(q)
 }
})
test('missing and mismatched content cannot drive recommendations',()=>{
 hold(probe({list:[]}))
 hold(probe({list:[branch()]}))
 hold(probe({record:{id:'another'}}))
 hold(probe({row:{tags:['推动木箱']}}))
 hold(probe({list:[branch(),{...anchor(),store:{appid:2,digest:'0'.repeat(64),evidence:[{at:1,size:3}]}}],record:{steamId:1}}))
 hold(probe({options:{scopeFor:null}}))
 const original=probe()
 const renamed=probe({record:{id:'unrelated',title:'卡牌'},row:{id:'unrelated',title:'视觉小说',aliases:['射击'],play:'选择回应'}})
 assert.deepEqual(renamed,original)
})
test('no third-party actor, negative, planned, optional or title cues',()=>{
 for(const summary of ['不能推动木箱。','还没有推箱功能。','只能观看你推动木箱。','对手会推动木箱。','只在过场中推动木箱。','这是支线小游戏。','自动完成解谜。','预告片里玩家可以推动木箱。','《推动木箱》','计划加入推动木箱。','如果选择这种改编。','由其他人负责操作。'])
   hold(probe({summary}))
 for(const summary of ['玩家需要推动一扇门。木箱里有灯。','村民推动木箱。','假设有人去推动木箱。','玩家不能推动木箱。'])
   hold(probe({play:['故事推进'],summary}))
})
test('cannot cite a proposed adaptation as source or infer an unrelated operand',()=>{
 for(const [key,cue] of [['collect.switch','整理证词'],['story.sweep','选择路线'],['story.pulse','交换物品'],['story.pulse','取舍物资'],['story.switch','判断方向'],['story.sweep','分支选择'],['workshop.switch','时间管理'],['quest.switch','组建卡组'],['aim.sweep','射击'],['collect.sweep','建造基地'],['settle.switch','基地经营'],['circuit.sweep','解谜'],['traverse.sweep','交易路线规划']])
   hold(probe({play:['动作',cue],list:[cell('duel.switch','动作'),cell(key,cue)]}))
 hold(probe({play:['故事推进'],list:[branch(),{...anchor(),reason:'推动木箱',limit:'推动木箱',label:'推动木箱'}]}))
 hold(probe({play:['故事推进','推动','木箱']}))
 hold(probe({play:['故事推进','推动木箱'],list:[branch(),cell('logic.sweep','空间机关')]}))
})
test('single-domain anchor leads to an optional question only',()=>{
 const q=probe({play:['多结局','平台解谜'],list:[branch(),cell('jump.pulse','平台解谜')]})
 hold(q)
 assert.deepEqual(q.question.keys,['story.sweep','jump.pulse'])
 assert.equal(q.question.kind,'analogy')
 assert.equal(probe({play:['多结局','平台解谜','潜行'],list:[branch(),cell('jump.pulse','平台解谜'),cell('stealth.sweep','潜行')]}).question,null)
})
test('foreground conflict is held and missing offers stay missing even with words',()=>{
 const q=probe({genre:'竞速驾驶',play:['竞速驾驶','推动木箱'],list:[cell('drive.switch','竞速驾驶'),anchor()]})
 hold(q)
 const r={genre:'益智',play:['推动木箱'],summary:''}
 assert.ok(allPairs(r).hits.some(h=>h.key==='logic.sweep'))
 hold(probe({...r,list:[]}))
})


test('weak single cue explains its missing object without clearing any confirmation',()=>{
 for(const [key,t] of [['story.switch','悬疑'],['story.sweep','选择取向'],['tactics.switch','策略'],['traverse.pulse','探索']]){
   const a=cell(key,t,{proof:{decision:'confirm'}})
   const q=probe({play:[t],list:[a]})
   hold(q)
   assert.equal(q.question,null)
   assert.equal(q.clarify.key,key)
   assert.equal(q.clarify.source.term,t)
   assert.equal(q.clarify.kind,'analogy')
   assert.equal(probe({play:[t],list:[{...a,ui:'part'}]}).clarify,null)
   assert.equal(probe({play:[t],list:[a],options:{selectedKey:key}}).clarify,null)
 }
})
