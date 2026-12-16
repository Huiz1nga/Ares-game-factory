// 两条独立合成原话。A 仅凭原话生成，B 的核心动作、配色与容错来自三个参考。
export const examples=[
  {
    name:'A',
    draft:{text:'我想组牌跑商，送三单，必须霓虹，允许重选。',picks:[]},
    initial:{target:3,palette:'neon',pace:'calm',forgiving:true},
    patch:{target:5,pace:'brisk',forgiving:false},
    forbidden:{palette:'mint'}
  },
  {
    name:'B',
    draft:{
      text:'我想选航线，完成五单，紧凑，不要暮色。',
      picks:[
        {gameId:'D5',momentId:'D5-unsupported',priority:'must'},
        {gameId:'G3',momentId:'G3-mint',priority:'prefer'},
        {gameId:'west-cs-2',momentId:'west-cs-2-idea-strict',priority:'must'}
      ]
    },
    initial:{target:5,palette:'mint',pace:'brisk',forgiving:false},
    patch:{target:7,palette:'ink',pace:'calm'},
    forbidden:{forgiving:true}
  }
]
export const refusals=[
  ['unsupported',{text:'我想组牌跑商，必须和朋友联机。',picks:[]}],
  ['unsupported',{text:'组牌，送九单。',picks:[]}],
  ['unsupported',{text:'组牌，必须有牌型倍率。',picks:[]}],
  ['unsupported',{text:'组牌',picks:[{gameId:'D5',momentId:'D5-play-av4vbb',priority:'must'}]}],
  ['needs_input',{text:'组牌，必须霓虹，不要霓虹。',picks:[]}],
  ['needs_input',{text:'选航线，完成五单。',picks:[]}],
  ['needs_input',{text:'组牌',picks:[{gameId:'D5',momentId:'missing',priority:'prefer'}]}],
  ['needs_input',{text:'组牌'}],
  ['needs_input',{text:'组牌',picks:[],script:'test'}]
]
