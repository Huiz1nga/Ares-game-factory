// Diagnostic counterexamples, independent of the public panel. Do not count as wins.
import {recommend} from './index.mjs'
const choices=['sport.sweep','deck.pulse'].map(key=>{
 const [engine,pattern]=key.split('.')
 return {key,engine,pattern,mode:'rule',proof:{decision:'pass'},confidence:'partial'}
})
const checks=[
 ['明确的玩家操作','玩家按顺序出牌触发连锁。','chain'],
 ['否定','本局不支持按顺序出牌触发连锁。','none'],
 ['前作','上一作按顺序出牌触发连锁。','none'],
 ['跨句','玩家按顺序出牌。另一张桌子触发连锁。','partial'],
 ['主语错位','商人按顺序出牌触发连锁，玩家只负责记分。','none'],
 ['近邻异事','按顺序出牌，另一张桌子触发连锁。','partial'],
 ['结果被隔开','由玩家按顺序出牌，每成功收集三枚花色便触发连锁。','chain'],
 ['非主语的干扰','等敌人走后按顺序出牌触发连锁。','chain']
]
const report=checks.map(([label,summary,want])=>{
 const a=recommend({genre:'',play:[],summary},choices)
 const actual=a.suggested?a.code:'none'
 return {label,want,actual,agrees:want===actual}
})
console.table(report)
console.log('诊断分歧',report.filter(r=>!r.agrees).length,'/',report.length,'人造边界，不作总体误判率。')
