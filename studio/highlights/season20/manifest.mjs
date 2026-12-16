// 造场出品 · 本地素材。主站入口由上层片库管理。
import {creators,posts} from './catalog.mjs'
export {creators,posts}
export const season={base:'./season20/',creators,posts}
export const cuts={
  "clip-110": [
    "workshop",
    "switch",
    46,
    292,
    244,
    166
  ],
  "clip-111": [
    "traverse",
    "pulse",
    40,
    484,
    462,
    246
  ],
  "clip-112": [
    "survive",
    "pulse",
    10,
    244,
    188,
    126
  ]
}
export const clips=[
  {
    "id": "clip-110",
    "author": "ledger",
    "caption": "同款蛋糕，上一块还卖七币呢",
    "challenge": "第二块蛋糕卖出去，别让新客人走掉。",
    "prompt": "看预算，点一下 ↓ 报四币，再点确认。",
    "tag": "看准预算",
    "button": "确认",
    "main": "改报四币",
    "other": "还报七币",
    "result": "两块都卖了，钱袋里有十三币。",
    "alternative": "新客人只带四币。蛋糕没卖掉，还扣了四秒。",
    "name": "这块卖多少",
    "engine": "workshop",
    "pattern": "switch",
    "config": {
      "engine": "workshop",
      "pattern": "switch",
      "world": "ink",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 17,
      "target": 5
    },
    "sourceKeys": [
      "workshop.switch",
      "ink.base",
      "flow.standard"
    ],
    "video": "./reels/clip-110.mp4",
    "poster": "./reels/clip-110.jpg",
    "firstTick": 46,
    "lastTick": 292,
    "frames": 124,
    "duration": 4.133333333333334,
    "hero": {
      "tick": 244,
      "frame": 99,
      "seconds": 3.3,
      "seek": 3.316666666666667,
      "image": "./stills/clip-110.png"
    },
    "handoff": {
      "tick": 166,
      "frame": 60,
      "seconds": 2,
      "seek": 2.0166666666666666,
      "image": "./stills/clip-110-play.png",
      "prompt": "看预算，点一下 ↓ 报四币，再点确认。"
    },
    "topic": "看准预算",
    "recipe": {
      "version": 1,
      "ids": [
        "east-my-time-at-sandrock",
        "E5",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 17,
        "target": 5,
        "picks": [
          "workshop.switch",
          "ink.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  },
  {
    "id": "clip-111",
    "author": "wick",
    "caption": "蓝泉都跑过了，突然又想回去补一口",
    "challenge": "先别回蓝泉，把前面那盏金灯点亮。",
    "prompt": "先按左约一秒，再按上，进金圈就松手站稳。",
    "tag": "回头加油",
    "button": "冲刺",
    "main": "往左去点灯",
    "other": "回头去蓝泉",
    "result": "左拐再往前，停稳点亮金灯，余油四十多。",
    "alternative": "蓝泉把油补到了六十左右，金灯还没亮。",
    "name": "要不要回头",
    "engine": "traverse",
    "pattern": "pulse",
    "config": {
      "engine": "traverse",
      "pattern": "pulse",
      "world": "dusk",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 47,
      "target": 5
    },
    "sourceKeys": [
      "traverse.pulse",
      "dusk.base",
      "flow.standard"
    ],
    "video": "./reels/clip-111.mp4",
    "poster": "./reels/clip-111.jpg",
    "firstTick": 40,
    "lastTick": 484,
    "frames": 223,
    "duration": 7.433333333333334,
    "hero": {
      "tick": 462,
      "frame": 211,
      "seconds": 7.033333333333333,
      "seek": 7.05,
      "image": "./stills/clip-111.png"
    },
    "handoff": {
      "tick": 246,
      "frame": 103,
      "seconds": 3.433333333333333,
      "seek": 3.45,
      "image": "./stills/clip-111-play.png",
      "prompt": "先按左约一秒，再按上，进金圈就松手站稳。"
    },
    "topic": "回头加油",
    "recipe": {
      "version": 1,
      "ids": [
        "steam-391220",
        "F2",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 47,
        "target": 5,
        "picks": [
          "traverse.pulse",
          "dusk.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  },
  {
    "id": "clip-112",
    "author": "chase",
    "caption": "给盾再套个盾，能多扛一下吗？",
    "challenge": "下一枚拿提速，别掉心。",
    "prompt": "按住上，吃到青色双箭头就松手。",
    "tag": "盾能叠吗",
    "button": "闪避",
    "main": "上去拿提速",
    "other": "下去再拿盾",
    "result": "吃到提速，原来的盾挡了一次，三颗心都在。",
    "alternative": "第二面盾没叠上去，挡一次就没了，也没提速。",
    "name": "再来一面盾",
    "engine": "survive",
    "pattern": "pulse",
    "config": {
      "engine": "survive",
      "pattern": "pulse",
      "world": "alpine",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 32,
      "target": 5
    },
    "sourceKeys": [
      "survive.pulse",
      "alpine.base",
      "flow.standard"
    ],
    "video": "./reels/clip-112.mp4",
    "poster": "./reels/clip-112.jpg",
    "firstTick": 10,
    "lastTick": 244,
    "frames": 118,
    "duration": 3.933333333333333,
    "hero": {
      "tick": 188,
      "frame": 89,
      "seconds": 2.966666666666667,
      "seek": 2.9833333333333334,
      "image": "./stills/clip-112.png"
    },
    "handoff": {
      "tick": 126,
      "frame": 58,
      "seconds": 1.9333333333333333,
      "seek": 1.95,
      "image": "./stills/clip-112-play.png",
      "prompt": "按住上，吃到青色双箭头就松手。"
    },
    "topic": "盾能叠吗",
    "recipe": {
      "version": 1,
      "ids": [
        "steam-1942280",
        "SKY",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 32,
        "target": 5,
        "picks": [
          "survive.pulse",
          "alpine.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  }
]
export const manifest={credit:'造场出品',synthetic:true,humanEvidence:false,width:1280,height:720,fps:30,hz:60,
  timeline:'./timeline.json',recipes:'./recipes.json',origins:'./origins.json',choices:'./choices.json',clips}
