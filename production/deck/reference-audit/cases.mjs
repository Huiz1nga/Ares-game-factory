// 全部合成。查询词、作品与时刻是测试输入，效果和删除结果必须由真实接口计算。
export const cases=[
  {
    id:'ridge',text:'选路线，投递七封信，高风阻。',
    picks:[
      ['邪恶冥刻','steam-1092790','steam-1092790-play-jt3h3n','prefer'],
      ['一方灵田','east-immortal-life','east-immortal-life-idea-mint','must'],
      ['冰与火之舞','F7','F7-strict','must']
    ],
    patch:{pace:'calm'},forbidden:{forgiving:true},
    boundary:'仅采用选牌入组、薄荷配色与失误即败。没有卡牌对战、种植或节拍判定。'
  },
  {
    id:'ink',text:'经营邮路，允许重选一次。',
    picks:[
      ['大师决斗','east-yugioh-master-duel','east-yugioh-master-duel-play-ihzajy','prefer'],
      ['无主之地3','B3','B3-ink','prefer'],
      ['地铁跑酷','A2','A2-long','must']
    ],
    patch:{palette:'neon'},forbidden:{target:3},
    boundary:'仅采用组建卡组、墨线轮廓与七单目标。没有对战、射击或实时跑酷。'
  }
]
