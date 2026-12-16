// 合成演练。用真实时刻编号选取抽象机制与参数。界面只显示生成结果。
const pick=(gameId,suffix,priority='prefer')=>({gameId,momentId:gameId+'-'+suffix,priority})
const deck=id=>pick(id,'play-jt3h3n','must')
export const samples=[
  {name:'清晨短邮',text:'选航线，允许重选。',picks:[deck('D5'),pick('G3','mint'),pick('G7','short')]},
  {name:'霓虹急件',text:'选路线，送5单，紧凑。',picks:[deck('BAL'),pick('west-cyberpunk-2077','idea-neon'),pick('west-cs-2','idea-strict')]},
  {name:'墨岭长途',text:'允许重选。',picks:[deck('steam-2868840'),pick('steam-2868840','idea-route'),pick('steam-1030300','idea-ink'),pick('steam-2694490','idea-long')]}
]
export const brief=({text,picks})=>({text,picks})
