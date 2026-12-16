// A word with the right object may still place the player on the other
// side of a transaction, describe a genre, or describe a different result.
export function check(rule,t,m,field,record){
 const e=rule.engine,p=rule.patterns
 const tags=[record.genre,...record.play||[]].join('、')
 const before=t.slice(0,m),after=t.slice(m)
 if(/(?:旁观|观看|阻止|阻挡|阻挠|阻止对手|防止|抵御|防御对方|扑救|目睹|围观|观察对手|代替你|避免自己|无需自己|由别人|让对方|禁止)[^，。、]{0,15}$|\b(?:watch|stop|prevent|forbid|observe|defend against|react to|keep (?:them|others) from)\b[^,.;!?]{0,28}$/i.test(before))return 'reverse'
 if(e==='sport'&&p==='sweep'&&/守门|门将|扑救|防住|封堵|人墙|\b(?:goalkeepers?|keeper|save (?:it|the|a)|block (?:the |a )?(?:kick|shot)|defend the goal|protect the net|stop the ball)\b/i.test(t))return 'reverse'
 if(e==='workshop'&&/出售给你|卖给你|向你兜售|为你制作|替你做|顾客的身份|sells? (?:you|to you)|for you to buy/i.test(t))return 'reverse'
 if(e==='jump'&&/跳转|跳过剧情|跳入.{0,5}(?:世界|宇宙)|\bjump (?:into|between) (?:different |the |new |[a-z-]+ )?(?:dimensions|worlds|action|adventure|universe|matches)\b/i.test(t))return 'metaphor'
 if(e==='deck'&&/牌型|扑克|麻将|倍率|自动对战|老虎机|\b(?:poker|hand ranks?|auto[ -]?battler|slot machines?|scoring hands?)\b/i.test(t))return 'other'
 if(e==='settle'&&/谈恋爱|恋爱关系|恋人|交友|社交关系|谈判|经营店铺|\b(?:friendship|romance|dating|relationship)\b/i.test(t))return 'other'
 if(e==='jump'&&/砍杀|连击|近战|快节奏战斗|投掷|双人配合|动作解谜|\b(?:hack and slash|melee|fast-paced combat|beat 'em up)\b/i.test(tags+' '+t))return 'other'
 if(e==='collect'&&/(?:摆放|整理|收纳)(?:游戏|区域|挑战|类型)|^(?:sort|clean|match) (?:them|it|the) [A-Z][a-z]+ (?:is|offers)\b/i.test(after))return 'nominal'
 if(e==='jump'&&(!/跨过|跳过|跳向|跳上|跳到|越过|越障|避开|躲开|落脚|高台|跳跃躲避|缺口|陷阱|障碍|起跳|落点|蹬墙|\b(?:across|gaps?|cliffs?|over|obstacles?|traps?|ledges?|land on|onto)\b/i.test(t)||/跳跃游戏|平台游戏|跳跃动作游戏|平台跳跃类/.test(t)))return 'nominal'
 if(e==='drive'&&!/选线|过弯|转向|走线|弯道|车线|漂移|压弯|漂移|\b(?:turns?|bends?|racing lines?|drift\w*|corners?|steer\w*)\b/i.test(t))return 'insufficient'
 if(e==='settle'&&!/居民.{0,8}(?:需求|入住|所需|满意)|市民.{0,8}(?:需求|入住|所需|满意)|吸引|容纳|住房|人口.{0,4}(?:增长|增加)|\b(?:attract|needs?|satisfy|population growth|housing)\b/i.test(t)&&p==='sweep')return 'insufficient'
 if(e==='deck'&&/老虎机|筹码结算|自动对战/.test(t))return 'other'
 if(e==='collect'&&p==='switch'&&!/归位|放回|各就各位|收纳到|位置|上架|书架|货架|分类放|架子|\b(?:shel(?:f|ves?|ving)|drawers?|where they belong|right place|fit into|put away)\b/i.test(t))return 'insufficient'
 if(e==='workshop'&&p==='pulse'&&/饵料|诱饵|造房|手作空间|\b(?:bait|craft extra space|craft your own (?:tale|story))\b/i.test(t))return 'metaphor'
 return ''
}
