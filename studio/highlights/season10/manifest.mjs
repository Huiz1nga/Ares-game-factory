// 造场出品 · 本地素材。主站入口由上层片库管理。
import {creators,posts} from './catalog.mjs'
export {creators,posts}
export const season={base:'./season10/',creators,posts}
export const cuts={
  "clip-77": [
    "workshop",
    "pulse",
    12,
    482,
    398,
    118
  ],
  "clip-78": [
    "traverse",
    "switch",
    24,
    484,
    402,
    304
  ],
  "clip-79": [
    "survive",
    "switch",
    58,
    518,
    486,
    286
  ],
  "clip-80": [
    "settle",
    "switch",
    314,
    786,
    732,
    556
  ],
  "clip-81": [
    "construct",
    "sweep",
    68,
    538,
    470,
    200
  ],
  "clip-82": [
    "merge",
    "pulse",
    24,
    454,
    368,
    242
  ]
}
export const clips=[
  {
    "id": "clip-77",
    "author": "ledger",
    "caption": "等苹果长齐了，这回敢接大单了",
    "challenge": "等树上再长出苹果，采第二轮。往右榨两次，再往右按上接大单，确认交货。",
    "prompt": "先等果子长回来，再按确认。",
    "main": "等熟再摘",
    "other": "提前伸手",
    "result": "四颗苹果榨了两杯，九币到账。现在往右能升精酿。",
    "alternative": "采早了只够榨一杯，大单交不了。",
    "tag": "再等一茬",
    "name": "果园工坊",
    "button": "确认",
    "engine": "workshop",
    "pattern": "pulse",
    "config": {
      "engine": "workshop",
      "pattern": "pulse",
      "world": "alpine",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 61,
      "target": 5
    },
    "sourceKeys": [
      "workshop.pulse",
      "alpine.base",
      "flow.standard"
    ],
    "video": "./reels/clip-77.mp4",
    "poster": "./reels/clip-77.jpg",
    "firstTick": 12,
    "lastTick": 482,
    "frames": 236,
    "duration": 7.866666666666666,
    "hero": {
      "tick": 398,
      "frame": 193,
      "seconds": 6.433333333333334,
      "seek": 6.45,
      "image": "./stills/clip-77.png"
    },
    "handoff": {
      "tick": 118,
      "frame": 53,
      "seconds": 1.7666666666666666,
      "seek": 1.7833333333333334,
      "image": "./stills/clip-77-play.png",
      "prompt": "先等果子长回来，再按确认。"
    },
    "topic": "再等一茬",
    "recipe": {
      "version": 1,
      "ids": [
        "E2",
        "steam-892970",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 61,
        "target": 5,
        "picks": [
          "workshop.pulse",
          "alpine.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  },
  {
    "id": "clip-78",
    "author": "wick",
    "caption": "进圈还不松手，想把金灯甩身后？",
    "challenge": "按住上，跑进金灯圈就松开，站稳再去找下一盏。",
    "prompt": "按 ↑ 跑进灯圈，松手站稳。",
    "main": "圈里停",
    "other": "再跑几步",
    "result": "灯亮了，下一盏在前面。",
    "alternative": "冲过了头，得先回去把第一盏点亮。",
    "tag": "到站松手",
    "name": "灯火巡山",
    "button": "冲刺",
    "engine": "traverse",
    "pattern": "switch",
    "config": {
      "engine": "traverse",
      "pattern": "switch",
      "world": "dusk",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 118,
      "target": 5
    },
    "sourceKeys": [
      "traverse.switch",
      "dusk.base",
      "flow.standard"
    ],
    "video": "./reels/clip-78.mp4",
    "poster": "./reels/clip-78.jpg",
    "firstTick": 24,
    "lastTick": 484,
    "frames": 231,
    "duration": 7.7,
    "hero": {
      "tick": 402,
      "frame": 189,
      "seconds": 6.3,
      "seek": 6.316666666666666,
      "image": "./stills/clip-78.png"
    },
    "handoff": {
      "tick": 304,
      "frame": 140,
      "seconds": 4.666666666666667,
      "seek": 4.683333333333334,
      "image": "./stills/clip-78-play.png",
      "prompt": "按 ↑ 跑进灯圈，松手站稳。"
    },
    "topic": "到站松手",
    "recipe": {
      "version": 1,
      "ids": [
        "steam-270880",
        "F2",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 118,
        "target": 5,
        "picks": [
          "traverse.switch",
          "dusk.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  },
  {
    "id": "clip-79",
    "author": "chase",
    "caption": "掉头才知道，这面盾真没白捡",
    "challenge": "按住左下奔向盾牌，再向左。拿到盾后掉头往右，保住最后一颗心。",
    "prompt": "往左下拿盾，再向右折返。",
    "main": "左下拿盾",
    "other": "左上提速",
    "result": "掉头撞上追兵，盾碎了，最后一颗心还在。",
    "alternative": "双箭头能提速。这次往右折返时，最后一颗心没保住。",
    "tag": "掉头见分晓",
    "name": "逐光",
    "button": "闪避",
    "engine": "survive",
    "pattern": "switch",
    "config": {
      "engine": "survive",
      "pattern": "switch",
      "world": "ink",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 118,
      "target": 5
    },
    "sourceKeys": [
      "survive.switch",
      "ink.base",
      "flow.standard"
    ],
    "video": "./reels/clip-79.mp4",
    "poster": "./reels/clip-79.jpg",
    "firstTick": 58,
    "lastTick": 518,
    "frames": 231,
    "duration": 7.7,
    "hero": {
      "tick": 486,
      "frame": 214,
      "seconds": 7.133333333333334,
      "seek": 7.15,
      "image": "./stills/clip-79.png"
    },
    "handoff": {
      "tick": 286,
      "frame": 114,
      "seconds": 3.8,
      "seek": 3.816666666666667,
      "image": "./stills/clip-79-play.png",
      "prompt": "往左下拿盾，再向右折返。"
    },
    "topic": "掉头见分晓",
    "recipe": {
      "version": 1,
      "ids": [
        "steam-268910",
        "E5",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 118,
        "target": 5,
        "picks": [
          "survive.switch",
          "ink.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  },
  {
    "id": "clip-80",
    "author": "move",
    "caption": "两间工坊等开张，就差中间这口风",
    "challenge": "正中间按下选风塔，确认。看看隔壁两间工坊能不能一起开工。",
    "prompt": "按 ↓ 选风塔，再确认。",
    "main": "补风塔",
    "other": "再开矿",
    "result": "通上电，两间工坊一起干活。再等一秒还能多出两件货。",
    "alternative": "矿场又添一座，还是没电，两间工坊都停着。",
    "tag": "开工大吉",
    "name": "街区供电",
    "button": "确认",
    "engine": "settle",
    "pattern": "switch",
    "config": {
      "engine": "settle",
      "pattern": "switch",
      "world": "neon",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 118,
      "target": 5
    },
    "sourceKeys": [
      "settle.switch",
      "neon.base",
      "flow.standard"
    ],
    "video": "./reels/clip-80.mp4",
    "poster": "./reels/clip-80.jpg",
    "firstTick": 314,
    "lastTick": 786,
    "frames": 237,
    "duration": 7.9,
    "hero": {
      "tick": 732,
      "frame": 209,
      "seconds": 6.966666666666667,
      "seek": 6.983333333333333,
      "image": "./stills/clip-80.png"
    },
    "handoff": {
      "tick": 556,
      "frame": 121,
      "seconds": 4.033333333333333,
      "seek": 4.05,
      "image": "./stills/clip-80-play.png",
      "prompt": "按 ↓ 选风塔，再确认。"
    },
    "topic": "开工大吉",
    "recipe": {
      "version": 1,
      "ids": [
        "B7",
        "steam-1139900",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 118,
        "target": 5,
        "picks": [
          "settle.switch",
          "neon.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  },
  {
    "id": "clip-81",
    "author": "pack",
    "caption": "这家刚签收，转头就成了下一站的码头",
    "challenge": "先按搭拆送第一份。向右三格补桥，右一格选礼屋，左两格回新码头再发。",
    "prompt": "先按搭拆发船，再往右搭第二座桥。",
    "main": "先送再搭",
    "other": "先搭后送",
    "result": "第一间礼屋成了码头，第二份直接从这里出发。",
    "alternative": "桥板铺了两块，第一份还得回邮局发。",
    "tag": "礼物接力",
    "name": "掌心礼岛",
    "button": "搭拆",
    "engine": "construct",
    "pattern": "sweep",
    "config": {
      "engine": "construct",
      "pattern": "sweep",
      "world": "alpine",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 211,
      "target": 5
    },
    "sourceKeys": [
      "construct.sweep",
      "alpine.base",
      "flow.standard"
    ],
    "video": "./reels/clip-81.mp4",
    "poster": "./reels/clip-81.jpg",
    "firstTick": 68,
    "lastTick": 538,
    "frames": 236,
    "duration": 7.866666666666666,
    "hero": {
      "tick": 470,
      "frame": 201,
      "seconds": 6.7,
      "seek": 6.716666666666667,
      "image": "./stills/clip-81.png"
    },
    "handoff": {
      "tick": 200,
      "frame": 66,
      "seconds": 2.2,
      "seek": 2.216666666666667,
      "image": "./stills/clip-81-play.png",
      "prompt": "先按搭拆发船，再往右搭第二座桥。"
    },
    "topic": "礼物接力",
    "recipe": {
      "version": 1,
      "ids": [
        "console-zelda-echoes-of-wisdom",
        "steam-892970",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 211,
        "target": 5,
        "picks": [
          "construct.sweep",
          "alpine.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部手选改编。该玩法需要手动确认。"
  },
  {
    "id": "clip-82",
    "author": "hand",
    "caption": "多串一颗葡萄，下一单连水果都换了",
    "challenge": "再往左串一颗，确认五连。看看下一单要梨还是柠檬。",
    "prompt": "往左多连一颗葡萄，再确认。",
    "main": "五颗再收",
    "other": "四颗就收",
    "result": "五颗拿两分，接下来找青梨。",
    "alternative": "四颗拿一分，下一单换成了柠檬。",
    "tag": "多串一个",
    "name": "果篮连线",
    "button": "确认",
    "engine": "merge",
    "pattern": "pulse",
    "config": {
      "engine": "merge",
      "pattern": "pulse",
      "world": "dusk",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 153,
      "target": 5
    },
    "sourceKeys": [
      "merge.pulse",
      "dusk.base",
      "flow.standard"
    ],
    "video": "./reels/clip-82.mp4",
    "poster": "./reels/clip-82.jpg",
    "firstTick": 24,
    "lastTick": 454,
    "frames": 216,
    "duration": 7.2,
    "hero": {
      "tick": 368,
      "frame": 172,
      "seconds": 5.733333333333333,
      "seek": 5.75,
      "image": "./stills/clip-82.png"
    },
    "handoff": {
      "tick": 242,
      "frame": 109,
      "seconds": 3.6333333333333333,
      "seek": 3.65,
      "image": "./stills/clip-82-play.png",
      "prompt": "往左多连一颗葡萄，再确认。"
    },
    "topic": "多串一个",
    "recipe": {
      "version": 1,
      "ids": [
        "east-puzzle-dragons",
        "F2",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 153,
        "target": 5,
        "picks": [
          "merge.pulse",
          "dusk.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  }
]
export const manifest={credit:'造场出品',synthetic:true,humanEvidence:false,width:1280,height:720,fps:30,hz:60,
  timeline:'./timeline.json',recipes:'./recipes.json',origins:'./origins.json',choices:'./choices.json',clips}
