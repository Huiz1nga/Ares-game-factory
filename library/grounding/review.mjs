// Local review console. Never print raw store sentences, title, rule, score,
// screenshot, name, catalog ID, store ID, filename, revision or pairing.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {cache,read,once,hash,byToken} from './frame.mjs'
import {verify} from './draw.mjs'
import {byId,describe,label} from '../../fusion/weave/catalog.mjs'
import {games,tempos} from '../../fusion/weave/components.mjs'
import {paletteFor} from '../photometry/index.mjs'
import {matches} from '../semantics/extract.mjs'

const context=verify()
function source(r){
  if (!Number.isSafeInteger(r.steamId))return null
  const file=new URL('../../.local/semantics/english-'+r.steamId+'.json',import.meta.url)
  if(!existsSync(file))return null
  const item=read(file)
  return item.lang==='english'&&matches(r,item)&&item.digest===hash([item.name,item.summary,item.description].join('\n'))?item:null
}
function within(text,span){
  return Number.isSafeInteger(span.at)&&Number.isSafeInteger(span.size)&&span.at>=0&&span.size>0&&span.at+span.size<=text.length&&Boolean(text.slice(span.at,span.at+span.size).trim())
}
function precheck(t,r,f,en){
  const flags=[]
  let trace='archive'
  if(f.store) {
    const txt=en&&en.summary+'\n'+en.description
    const ok=txt&&en.digest===f.store.digest&&f.store.evidence.length&&f.store.evidence.every(span=>within(txt,span))
    trace=ok?'span':'invalid'
    if(ok&&f.store.evidence.every(s=>s.at>en.summary.length))flags.push('body')
  }
  if(f.archive){
    const a=f.archive
    const ok=a.field==='play'?r.play?.[a.at]?.length===a.size:a.field==='summary'&&within(r.summary||'',a)
    trace=ok?'position':'invalid'
  }
  if(f.measurement){
    const p=paletteFor(r)
    const grade=p&&[...p.colors,...[p.light,p.chroma,p.contrast,p.temperature].map(v=>Math.round(v*100))]
    trace=p&&p.digest===f.measurement.digest&&p.samples===f.measurement.count&&hash(grade)===hash(f.measurement.grade)?'pixels':'invalid'
    if(f.measurement.count===1)flags.push('one-frame')
    if(f.measurement.grade[5]<22)flags.push('flat')
  }
  if(!r.summary&&!en?.summary)flags.push('no-brief')
  if(t.i===2&&f.confidence!=='strong')flags.push('transfer')
  if(t.i===1&&!f.measurement&&!/黑白|单色|像素|卡通|国画|水墨|漫画|二次元|手绘|动画|几何/.test((r.art||[]).join('/')))flags.push('theme')
  if(t.i===0&&/^(?:quest|traverse|duel|tactics|logic|story|survive|workshop)\./.test(f.key))flags.push('scope')
  return {trace,flags,status:trace==='invalid'?'broken':flags.length?'review':'linked',brief:r.summary?(en?.summary?'both':'catalog'):en?.summary?'store':'missing',material:hash([r.summary,r.play,r.genre,r.art,en?.digest])}
}
const short={think:'松键减速规划',watch:'静止减速观察',quick:'短按加快',steady:'匀速连贯',relaxed:'动作时钟放慢',strike:'短按完成停顿'}
const response={flow:'平顺',weight:'惯性与间隔',snap:'立即收住'}
function prompt(t,r,f){
  const [group,type]=f.key.split('.')
  if(t.i===0)return games[group].variants[type]
  if(t.i===2)return response[group]+(short[type]?'/'+short[type]:'')
  const live=byId.get(r.id).available[t.i].find(v=>hash(v)===f.fingerprint)
  assert.ok(live && hash([label(live,1),describe(live,1),live.grade||null])===f.target,'Missing visual snapshot')
  // These descriptions are local scene recipes. No store sentences.
  return f.measurement&&type==='spectrum'?'单帧取色 '+live.label:
    group+' '+describe(live,1).replace(/，叠加截图光色/,'')
}
const dictionary=Object.fromEntries(('you=你 your=己 player=玩家 players=玩家 game=游戏 choose=选 control=控制 manage=管理 command=指挥 explore=探索 play=扮演 build=建造 race=赛 run=跑 jump=跳 drive=驾驶 defeat=击败 evade=闪避 dodge=回避 enemies=敌 battle=对战 adventure=冒险 character=角色 heroes=英雄 across=跨越 strategic=策略 action=动作 fantasy=奇幻 role=角色 survival=生存 skill=能力 levels=关卡 team=队 world=世界 combat=对抗 monster=怪 physical=物理 story=故事 life=生活 simulator=模拟 time=时间 puzzles=谜 puzzle=谜 solving=解 story=故事 unique=独特 fantasy=幻想 fast=快 slow=慢 relaxing=轻松 deck=牌组 cards=卡牌 avoid=躲 challenging=挑战 compete=竞赛 explore=探索 create=创造 defend=守 unlock=解锁 enjoy=体验 fight=战斗 survive=生存 town=城镇 characters=角色 help=帮助 using=使用 turn=回合 classic=经典 solve=解 gather=采集 game=游戏 make=制作 journey=旅行 resources=资源 take=接手 space=空间 shooting=射击 different=不同 ship=船 based=制 choose=选 real=实时 choices=抉择 powerful=强力 own=自己 only=仅 can=可 will=将 must=须 have=有 play=玩 hidden=隐藏 not=不 no=无 never=从不 without=无需 while=同时 against=对抗 between=之间 collect=收集 earn=赚取').split(' ').map(p=>p.split('=')))
const stop=/^(?:the|an?|it|to|of|in|on|do|for|is|with|as|and|or|at|that|from|be|this|which|his|her|its|into|over|how|who|are|our|has|was|so|up|their|we|by|where|also|out|these|all|through|more|when|about|one|been|than|new|like|what|us|there|them|it's|you'll|you've|you're)$/i
function unname(s,r,en){
  let text=(s||'').replace(/https?:\S+|《[^》]+》|【[^】]+】/giu,' ')
  const names=[r.title,r.en,r.series,en?.name,...(r.aliases||[])].filter(v=>typeof v==='string'&&v.trim().length>=2).sort((a,b)=>b.length-a.length)
  for(const name of names)text=text.replace(new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'gi'),'□')
  return text.replace(/\s+/g,' ').replaceAll('|','/').trim()
}
function tokens(s,r,en){
  // Individual normalized concept words only, common verbs paraphrased.
  const words=unname(s,r,en).match(/[A-Za-z]+(?:'[a-z]+)?|[23]D/gi)||[]
  return words.filter(w=>!stop.test(w))
    .filter(w=>!/^[A-Z]/.test(w)||Object.hasOwn(dictionary,w.toLowerCase())||/^(?:rpg|rts|td|fps|vr|pvp|mmo|roguelike|turn|strategy|simulation|deckbuilding|rhythm|casual|online|multiplayer|race|puzzle|sandbox|platformer|side|scroller|shooter|idle|clicker|point|click|sports|cozy|open|arcade|horror|visual|novel|tactical|rhythm|roguelite|racing|pixel|platform|action|arcade|pvp|adventure|fast|beat|indie|hand|drawn|auto|physics|realistic|third|person|stealth|scifi|fantasy|mmorpg|management|dungeon|hardcore|single|party|horror|card|shooter|base|survive|jump|move|timing|rhythm)$/i.test(w))
    .map(w=>w.toLowerCase()).map(w=>Object.hasOwn(dictionary,w)?dictionary[w]:w)
    .filter(w=>w.length<19).join('/')
}
function show(t,r,f,en,item){
  const bits=[t.ticket,item.prompt,r.genre,(t.i===1?r.art:r.play)?.join('/')||'-']
  if(r.summary)bits.push(unname(r.summary,r,en))
  if(en?.summary)bits.push(tokens(en.summary,r,en))
  if(f.measurement)bits.push('亮彩差温'+f.measurement.grade.slice(3).join('/'))
  if(f.store&&en?.digest===f.store.digest){
    const full=en.summary+'\n'+en.description
    for(const span of f.store.evidence){
      if(span.at<en.summary.length)continue
      const start=full.lastIndexOf(' ',Math.max(0,span.at-54))+1
      const end=full.indexOf(' ',span.at+span.size+60)
      bits.push('邻'+tokens(full.slice(start,end<0?undefined:end),r,en))
    }
  }
  return bits.join('|')
}
function collect(t){
  const f=context[t.time].output[t.key][t.i].first,r=byToken.get(t.key),en=source(r)
  return {f,r,en,item:{prompt:prompt(t,r,f),precheck:precheck(t,r,f,en)}}
}
const [mode,from,to]=process.argv.slice(2)
if(mode==='--freeze'){
  const data={}
  for(const t of context.samples)data[t.ticket]=collect(t).item
  once(cache('precheck.json'),data)
  once(new URL('precheck.json',import.meta.url),{count:context.samples.length,digest:hash(data),at:new Date().toISOString()})
  console.log('Masked',context.samples.length)
}else if(mode==='--view'){
  const frozen=read(cache('precheck.json'))
  assert.equal(hash(frozen),read(new URL('precheck.json',import.meta.url)).digest)
  for(const t of context.samples.filter(t=>t.ticket>=from&&t.ticket<=to&&t.ticket[0]===from[0])){
    const r=byToken.get(t.key),en=source(r),f=context[t.time].output[t.key][t.i].first,item=frozen[t.ticket]
    assert.equal(item.precheck.material,hash([r.summary,r.play,r.genre,r.art,en?.digest]))
    console.log(show(t,r,f,en,item))
  }
}
