// 造场出品 · 本地素材。主站入口由上层片库管理。
import {creators,posts} from './catalog.mjs'
export {creators,posts}
export const season={base:'./season9/',creators,posts}
export const cuts={
  "clip-71": [
    "story",
    "sweep",
    254,
    632,
    516,
    360
  ],
  "clip-72": [
    "dispatch",
    "switch",
    476,
    926,
    864,
    604
  ],
  "clip-73": [
    "settle",
    "pulse",
    364,
    722,
    646,
    516
  ],
  "clip-74": [
    "workshop",
    "pulse",
    72,
    514,
    366,
    248
  ],
  "clip-75": [
    "tactics",
    "switch",
    48,
    478,
    352,
    224
  ],
  "clip-76": [
    "deck",
    "sweep",
    48,
    448,
    380,
    248
  ]
}
export const clips=[
  {
    "id": "clip-71",
    "author": "mail",
    "caption": "想让船往右走，得先按一下左",
    "challenge": "向左选「改口」再确认。回到石桥，确认「听小砚靠右」，再确认继续送信。",
    "prompt": "先往左选「改口」，再确认。",
    "main": "左选改口",
    "other": "少按一次左",
    "result": "小砚留下了，还带船穿过了急流。",
    "alternative": "直接收下结局，小砚飞走了。",
    "tag": "临时改口",
    "name": "同舟之约",
    "button": "确认",
    "engine": "story",
    "pattern": "sweep",
    "config": {
      "engine": "story",
      "pattern": "sweep",
      "world": "ink",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 16,
      "target": 5
    },
    "sourceKeys": [
      "story.sweep",
      "ink.base",
      "flow.standard"
    ],
    "video": "./reels/clip-71.mp4",
    "poster": "./reels/clip-71.jpg",
    "firstTick": 254,
    "lastTick": 632,
    "frames": 190,
    "duration": 6.333333333333333,
    "hero": {
      "tick": 516,
      "frame": 131,
      "seconds": 4.366666666666666,
      "seek": 4.383333333333334,
      "image": "./stills/clip-71.png"
    },
    "handoff": {
      "tick": 360,
      "frame": 53,
      "seconds": 1.7666666666666666,
      "seek": 1.7833333333333334,
      "image": "./stills/clip-71-play.png",
      "prompt": "先往左选「改口」，再确认。"
    },
    "topic": "临时改口",
    "recipe": {
      "version": 1,
      "ids": [
        "A3",
        "E5",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 16,
        "target": 5,
        "picks": [
          "story.sweep",
          "ink.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  },
  {
    "id": "clip-72",
    "author": "pack",
    "caption": "这单差颗果，借纸坊的船救个急",
    "challenge": "果园已经选好。轻按 ↓ 调来纸坊的艇，别动装箱那艘。",
    "prompt": "按一次 ↓，从纸坊调艇。",
    "main": "调艇摘果",
    "other": "少按一次下",
    "result": "果子凑齐，第二盒也送到了。",
    "alternative": "纸倒是满了，第二单还差一颗果。",
    "tag": "临时调岗",
    "name": "双艇接力",
    "button": "派艇",
    "engine": "dispatch",
    "pattern": "switch",
    "config": {
      "engine": "dispatch",
      "pattern": "switch",
      "world": "dusk",
      "feel": "snap",
      "difficulty": "normal",
      "seed": 36,
      "target": 5
    },
    "sourceKeys": [
      "dispatch.switch",
      "dusk.base",
      "snap.standard"
    ],
    "video": "./reels/clip-72.mp4",
    "poster": "./reels/clip-72.jpg",
    "firstTick": 476,
    "lastTick": 926,
    "frames": 226,
    "duration": 7.533333333333333,
    "hero": {
      "tick": 864,
      "frame": 194,
      "seconds": 6.466666666666667,
      "seek": 6.483333333333333,
      "image": "./stills/clip-72.png"
    },
    "handoff": {
      "tick": 604,
      "frame": 64,
      "seconds": 2.1333333333333333,
      "seek": 2.15,
      "image": "./stills/clip-72-play.png",
      "prompt": "按一次 ↓，从纸坊调艇。"
    },
    "topic": "临时调岗",
    "recipe": {
      "version": 1,
      "ids": [
        "console-age-of-empires-4",
        "F2",
        "A1"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 36,
        "target": 5,
        "picks": [
          "dispatch.switch",
          "dusk.base",
          "snap.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  },
  {
    "id": "clip-73",
    "author": "ledger",
    "caption": "中间少盖一栋，反倒多住了两户",
    "challenge": "按 ↑ 把住宅换成花树，确认后数数有几户。",
    "prompt": "轻按 ↑ 换成花树，再确认。",
    "main": "种花树",
    "other": "少按一次上",
    "result": "左右两家都住进了人，还连成一条街。",
    "alternative": "又添一间空房，住户还是只有一家。",
    "tag": "街坊邻里",
    "name": "街区建造",
    "button": "确认",
    "engine": "settle",
    "pattern": "pulse",
    "config": {
      "engine": "settle",
      "pattern": "pulse",
      "world": "alpine",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 37,
      "target": 5
    },
    "sourceKeys": [
      "settle.pulse",
      "alpine.base",
      "flow.standard"
    ],
    "video": "./reels/clip-73.mp4",
    "poster": "./reels/clip-73.jpg",
    "firstTick": 364,
    "lastTick": 722,
    "frames": 180,
    "duration": 6,
    "hero": {
      "tick": 646,
      "frame": 141,
      "seconds": 4.7,
      "seek": 4.716666666666667,
      "image": "./stills/clip-73.png"
    },
    "handoff": {
      "tick": 516,
      "frame": 76,
      "seconds": 2.533333333333333,
      "seek": 2.55,
      "image": "./stills/clip-73-play.png",
      "prompt": "轻按 ↑ 换成花树，再确认。"
    },
    "topic": "街坊邻里",
    "recipe": {
      "version": 1,
      "ids": [
        "east-my-time-at-sandrock",
        "steam-892970",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 37,
        "target": 5,
        "picks": [
          "settle.pulse",
          "alpine.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  },
  {
    "id": "clip-74",
    "author": "ledger",
    "caption": "大单差一杯，升级差一币。小单救场！",
    "challenge": "按 ↓ 换成小单，确认交货。再往右，确认花六币升精酿。",
    "prompt": "按 ↓ 换小单，确认后往右升精酿。",
    "main": "接小单",
    "other": "少按一次下",
    "result": "这杯卖了四币，够升精酿了。",
    "alternative": "大单还缺一杯，精酿也差一币。",
    "tag": "小店算账",
    "name": "果汁小铺",
    "button": "确认",
    "engine": "workshop",
    "pattern": "pulse",
    "config": {
      "engine": "workshop",
      "pattern": "pulse",
      "world": "neon",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 71,
      "target": 5
    },
    "sourceKeys": [
      "workshop.pulse",
      "neon.base",
      "flow.standard"
    ],
    "video": "./reels/clip-74.mp4",
    "poster": "./reels/clip-74.jpg",
    "firstTick": 72,
    "lastTick": 514,
    "frames": 222,
    "duration": 7.4,
    "hero": {
      "tick": 366,
      "frame": 147,
      "seconds": 4.9,
      "seek": 4.916666666666667,
      "image": "./stills/clip-74.png"
    },
    "handoff": {
      "tick": 248,
      "frame": 88,
      "seconds": 2.933333333333333,
      "seek": 2.95,
      "image": "./stills/clip-74-play.png",
      "prompt": "按 ↓ 换小单，确认后往右升精酿。"
    },
    "topic": "小店算账",
    "recipe": {
      "version": 1,
      "ids": [
        "E2",
        "steam-1139900",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 71,
        "target": 5,
        "picks": [
          "workshop.pulse",
          "neon.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  },
  {
    "id": "clip-75",
    "author": "move",
    "caption": "守家守到只剩一颗心，赶紧挪个窝",
    "challenge": "往左一格，确认拦住红圈。再确认一次，看芽还在不在。",
    "prompt": "往左一格，确认拦住，再确认等一回合。",
    "main": "左移拦截",
    "other": "少按一次左",
    "result": "拦住了，下一回合也保住了最后一颗心。",
    "alternative": "原地再等一回合，最后一颗心没了。",
    "tag": "守芽换位",
    "name": "守芽",
    "button": "确认",
    "engine": "tactics",
    "pattern": "switch",
    "config": {
      "engine": "tactics",
      "pattern": "switch",
      "world": "dusk",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 1,
      "target": 5
    },
    "sourceKeys": [
      "tactics.switch",
      "dusk.base",
      "flow.standard"
    ],
    "video": "./reels/clip-75.mp4",
    "poster": "./reels/clip-75.jpg",
    "firstTick": 48,
    "lastTick": 478,
    "frames": 216,
    "duration": 7.2,
    "hero": {
      "tick": 352,
      "frame": 152,
      "seconds": 5.066666666666666,
      "seek": 5.083333333333333,
      "image": "./stills/clip-75.png"
    },
    "handoff": {
      "tick": 224,
      "frame": 88,
      "seconds": 2.933333333333333,
      "seek": 2.95,
      "image": "./stills/clip-75-play.png",
      "prompt": "往左一格，确认拦住，再确认等一回合。"
    },
    "topic": "守芽换位",
    "recipe": {
      "version": 1,
      "ids": [
        "D3",
        "F2",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 1,
        "target": 5,
        "picks": [
          "tactics.switch",
          "dusk.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  },
  {
    "id": "clip-76",
    "author": "hand",
    "caption": "就差一点光，月贝偏偏下班了",
    "challenge": "中间那张还在休息。往右选露芽，确认点灯。",
    "prompt": "往右选露芽，确认补最后一点光。",
    "main": "换到露芽",
    "other": "少按一次右",
    "result": "露芽补齐第六点光，灯亮了。",
    "alternative": "月贝这回合出不了，还差一点光。",
    "tag": "作者改编",
    "name": "点灯牌局",
    "button": "确认",
    "engine": "deck",
    "pattern": "sweep",
    "config": {
      "engine": "deck",
      "pattern": "sweep",
      "world": "ink",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 71,
      "target": 5
    },
    "sourceKeys": [
      "~deck.sweep",
      "ink.base",
      "flow.standard"
    ],
    "video": "./reels/clip-76.mp4",
    "poster": "./reels/clip-76.jpg",
    "firstTick": 48,
    "lastTick": 448,
    "frames": 201,
    "duration": 6.7,
    "hero": {
      "tick": 380,
      "frame": 166,
      "seconds": 5.533333333333333,
      "seek": 5.55,
      "image": "./stills/clip-76.png"
    },
    "handoff": {
      "tick": 248,
      "frame": 100,
      "seconds": 3.3333333333333335,
      "seek": 3.35,
      "image": "./stills/clip-76-play.png",
      "prompt": "往右选露芽，确认补最后一点光。"
    },
    "topic": "最后一光",
    "recipe": {
      "version": 1,
      "ids": [
        "D5",
        "E5",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 71,
        "target": 5,
        "picks": [
          "~deck.sweep",
          "ink.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 作者改编。编辑部自行选择玩法，不代表参考作品的原有规则。"
  }
]
export const manifest={credit:'造场出品',synthetic:true,humanEvidence:false,width:1280,height:720,fps:30,hz:60,
  timeline:'./timeline.json',recipes:'./recipes.json',origins:'./origins.json',choices:'./choices.json',clips}
