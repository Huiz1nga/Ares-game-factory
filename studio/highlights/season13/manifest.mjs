// 造场出品 · 本地素材。主站入口由上层片库管理。
import {creators,posts} from './catalog.mjs'
export {creators,posts}
export const season={base:'./season13/',creators,posts}
export const cuts={
  "clip-89": [
    "workshop",
    "pulse",
    338,
    804,
    744,
    526
  ],
  "clip-90": [
    "traverse",
    "sweep",
    148,
    568,
    532,
    360
  ],
  "clip-91": [
    "survive",
    "sweep",
    24,
    324,
    206,
    144
  ]
}
export const clips=[
  {
    "id": "clip-89",
    "author": "ledger",
    "caption": "满筐苹果，硬是交不出一杯汁",
    "challenge": "先升精酿，往左两格榨一次，再往右交大单。",
    "prompt": "在精酿摊按确认，左两格榨汁，再右一格交单。",
    "main": "先升精酿",
    "other": "省下六币",
    "result": "一口气榨出两杯，大单到账十四币。",
    "alternative": "这次只榨出一杯，大单还缺一杯。",
    "tag": "一榨两杯",
    "name": "溪畔果摊",
    "button": "确认",
    "engine": "workshop",
    "pattern": "pulse",
    "config": {
      "engine": "workshop",
      "pattern": "pulse",
      "world": "ink",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 408,
      "target": 5
    },
    "sourceKeys": [
      "workshop.pulse",
      "ink.base",
      "flow.standard"
    ],
    "video": "./reels/clip-89.mp4",
    "poster": "./reels/clip-89.jpg",
    "firstTick": 338,
    "lastTick": 804,
    "frames": 234,
    "duration": 7.8,
    "hero": {
      "tick": 744,
      "frame": 203,
      "seconds": 6.766666666666667,
      "seek": 6.783333333333333,
      "image": "./stills/clip-89.png"
    },
    "handoff": {
      "tick": 526,
      "frame": 94,
      "seconds": 3.1333333333333333,
      "seek": 3.15,
      "image": "./stills/clip-89-play.png",
      "prompt": "在精酿摊按确认，左两格榨汁，再右一格交单。"
    },
    "topic": "一榨两杯",
    "recipe": {
      "version": 1,
      "ids": [
        "east-immortal-life",
        "E5",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 408,
        "target": 5,
        "picks": [
          "workshop.pulse",
          "ink.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  },
  {
    "id": "clip-90",
    "author": "scenery",
    "caption": "跑过头了，往回冲会不会又过头？",
    "challenge": "按住下往回走，进金圈就松手，站稳点灯。",
    "prompt": "按住下，别冲刺。走回金圈再停下。",
    "main": "慢慢退回",
    "other": "冲刺回头",
    "result": "退回金圈停稳，第一盏灯亮了。",
    "alternative": "回头又冲过了金圈，灯还没亮。",
    "tag": "倒车入圈",
    "name": "雪岭回头路",
    "button": "冲刺",
    "engine": "traverse",
    "pattern": "sweep",
    "config": {
      "engine": "traverse",
      "pattern": "sweep",
      "world": "alpine",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 171,
      "target": 5
    },
    "sourceKeys": [
      "traverse.sweep",
      "alpine.base",
      "flow.standard"
    ],
    "video": "./reels/clip-90.mp4",
    "poster": "./reels/clip-90.jpg",
    "firstTick": 148,
    "lastTick": 568,
    "frames": 211,
    "duration": 7.033333333333333,
    "hero": {
      "tick": 532,
      "frame": 192,
      "seconds": 6.4,
      "seek": 6.416666666666667,
      "image": "./stills/clip-90.png"
    },
    "handoff": {
      "tick": 360,
      "frame": 106,
      "seconds": 3.533333333333333,
      "seek": 3.55,
      "image": "./stills/clip-90-play.png",
      "prompt": "按住下，别冲刺。走回金圈再停下。"
    },
    "topic": "倒车入圈",
    "recipe": {
      "version": 1,
      "ids": [
        "steam-2567870",
        "steam-892970",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 171,
        "target": 5,
        "picks": [
          "traverse.sweep",
          "alpine.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  },
  {
    "id": "clip-91",
    "author": "chase",
    "caption": "就剩一颗心，还往怪堆里钻？",
    "challenge": "按住上闪避，冲到顶边就往左，吃掉双箭头。",
    "prompt": "按住上再点闪避，到顶边往左走。",
    "main": "向上闪避",
    "other": "直接往上跑",
    "result": "从追兵中间挤出来，第二枚双箭头到手。",
    "alternative": "直接跑没能脱身，最后一颗心没了。",
    "tag": "夹缝求生",
    "name": "夜城脱身",
    "button": "闪避",
    "engine": "survive",
    "pattern": "sweep",
    "config": {
      "engine": "survive",
      "pattern": "sweep",
      "world": "neon",
      "feel": "flow",
      "difficulty": "hard",
      "seed": 103,
      "target": 5
    },
    "sourceKeys": [
      "survive.sweep",
      "neon.base",
      "flow.standard"
    ],
    "video": "./reels/clip-91.mp4",
    "poster": "./reels/clip-91.jpg",
    "firstTick": 24,
    "lastTick": 324,
    "frames": 151,
    "duration": 5.033333333333333,
    "hero": {
      "tick": 206,
      "frame": 91,
      "seconds": 3.033333333333333,
      "seek": 3.05,
      "image": "./stills/clip-91.png"
    },
    "handoff": {
      "tick": 144,
      "frame": 60,
      "seconds": 2,
      "seek": 2.0166666666666666,
      "image": "./stills/clip-91-play.png",
      "prompt": "按住上再点闪避，到顶边往左走。"
    },
    "topic": "夹缝求生",
    "recipe": {
      "version": 1,
      "ids": [
        "steam-2163330",
        "steam-1139900",
        "G7"
      ],
      "options": {
        "difficulty": "hard",
        "seed": 103,
        "target": 5,
        "picks": [
          "survive.sweep",
          "neon.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  }
]
export const manifest={credit:'造场出品',synthetic:true,humanEvidence:false,width:1280,height:720,fps:30,hz:60,
  timeline:'./timeline.json',recipes:'./recipes.json',origins:'./origins.json',choices:'./choices.json',clips}
