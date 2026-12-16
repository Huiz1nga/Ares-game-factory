// 造场出品 · 本地素材。主站入口由上层片库管理。
import {creators,posts} from './catalog.mjs'
export {creators,posts}
export const season={base:'./season17/',creators,posts}
export const cuts={
  "clip-101": [
    "story",
    "sweep",
    182,
    606,
    546,
    270
  ],
  "clip-102": [
    "tactics",
    "pulse",
    128,
    542,
    478,
    390
  ],
  "clip-103": [
    "aim",
    "pulse",
    100,
    450,
    426,
    300
  ]
}
export const clips=[
  {
    "id": "clip-101",
    "author": "wick",
    "caption": "暖手炉给错了，船还真开不动了",
    "challenge": "把暖手炉给小砚，到雪驿也让他引航，看看灯油还剩多少。",
    "prompt": "右选暖小砚的翅，确认两次。再右选小砚引航，确认看结局。",
    "main": "暖翅膀",
    "other": "暖手",
    "result": "给小砚暖翅膀，再请他引航。两盏灯都亮了，还剩一份油。",
    "alternative": "给阿柚暖手，再请小砚引航。差一份油，信停在岸边。",
    "tag": "暖手费油",
    "name": "谁拿暖手炉",
    "button": "确认",
    "engine": "story",
    "pattern": "sweep",
    "config": {
      "engine": "story",
      "pattern": "sweep",
      "world": "alpine",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 1,
      "target": 5
    },
    "sourceKeys": [
      "story.sweep",
      "alpine.base",
      "flow.standard"
    ],
    "video": "./reels/clip-101.mp4",
    "poster": "./reels/clip-101.jpg",
    "firstTick": 182,
    "lastTick": 606,
    "frames": 213,
    "duration": 7.1,
    "hero": {
      "tick": 546,
      "frame": 182,
      "seconds": 6.066666666666666,
      "seek": 6.083333333333333,
      "image": "./stills/clip-101.png"
    },
    "handoff": {
      "tick": 270,
      "frame": 44,
      "seconds": 1.4666666666666666,
      "seek": 1.4833333333333334,
      "image": "./stills/clip-101-play.png",
      "prompt": "右选暖小砚的翅，确认两次。再右选小砚引航，确认看结局。"
    },
    "topic": "暖手费油",
    "recipe": {
      "version": 1,
      "ids": [
        "B2",
        "SKY",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 1,
        "target": 5,
        "picks": [
          "story.sweep",
          "alpine.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  },
  {
    "id": "clip-102",
    "author": "move",
    "caption": "右边那只先别管，家都快没了",
    "challenge": "在芽旁边补一盏灯，和老灯各拦一只。",
    "prompt": "往左一格，按确认布灯。下方的旧灯还能再照一次。",
    "main": "左边补灯",
    "other": "右边补灯",
    "result": "新灯拦住门口那只，旧灯在下面又拦一只，剩一心。",
    "alternative": "往右也能布灯，可门口那只先到，芽没守住。",
    "tag": "门口留灯",
    "name": "先守家门",
    "button": "确认",
    "engine": "tactics",
    "pattern": "pulse",
    "config": {
      "engine": "tactics",
      "pattern": "pulse",
      "world": "ink",
      "feel": "snap",
      "difficulty": "hard",
      "seed": 1,
      "target": 5
    },
    "sourceKeys": [
      "tactics.pulse",
      "ink.base",
      "snap.standard"
    ],
    "video": "./reels/clip-102.mp4",
    "poster": "./reels/clip-102.jpg",
    "firstTick": 128,
    "lastTick": 542,
    "frames": 208,
    "duration": 6.933333333333334,
    "hero": {
      "tick": 478,
      "frame": 175,
      "seconds": 5.833333333333333,
      "seek": 5.85,
      "image": "./stills/clip-102.png"
    },
    "handoff": {
      "tick": 390,
      "frame": 131,
      "seconds": 4.366666666666666,
      "seek": 4.383333333333334,
      "image": "./stills/clip-102-play.png",
      "prompt": "往左一格，按确认布灯。下方的旧灯还能再照一次。"
    },
    "topic": "门口留灯",
    "recipe": {
      "version": 1,
      "ids": [
        "D4",
        "E5",
        "F1"
      ],
      "options": {
        "difficulty": "hard",
        "seed": 1,
        "target": 5,
        "picks": [
          "tactics.pulse",
          "ink.base",
          "snap.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  },
  {
    "id": "clip-103",
    "author": "wait",
    "caption": "四号拍得挺清楚，怎么还扣一次？",
    "challenge": "别急着补拍左边那颗。先往右找金色三号，亮绿环再拍。",
    "prompt": "按住右，到金色三号松手，绿环亮时点拍摄。",
    "main": "右拍三号",
    "other": "左拍四号",
    "result": "这回拍对了，第三颗亮起。现在才轮到四号。",
    "alternative": "又拍到四号，顺序不对，再少一次机会。",
    "tag": "作者改编",
    "name": "别让星星插队",
    "button": "拍摄",
    "engine": "aim",
    "pattern": "pulse",
    "config": {
      "engine": "aim",
      "pattern": "pulse",
      "world": "neon",
      "feel": "snap",
      "difficulty": "normal",
      "seed": 59,
      "target": 5
    },
    "sourceKeys": [
      "~aim.pulse",
      "neon.base",
      "snap.standard"
    ],
    "video": "./reels/clip-103.mp4",
    "poster": "./reels/clip-103.jpg",
    "firstTick": 100,
    "lastTick": 450,
    "frames": 176,
    "duration": 5.866666666666666,
    "hero": {
      "tick": 426,
      "frame": 163,
      "seconds": 5.433333333333334,
      "seek": 5.45,
      "image": "./stills/clip-103.png"
    },
    "handoff": {
      "tick": 300,
      "frame": 100,
      "seconds": 3.3333333333333335,
      "seek": 3.35,
      "image": "./stills/clip-103-play.png",
      "prompt": "按住右，到金色三号松手，绿环亮时点拍摄。"
    },
    "topic": "星星排队",
    "recipe": {
      "version": 1,
      "ids": [
        "A5",
        "F1",
        "A1"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 59,
        "target": 5,
        "picks": [
          "~aim.pulse",
          "neon.base",
          "snap.standard"
        ]
      }
    },
    "note": "造场出品 · 作者改编。编辑部自行选择玩法，不代表参考作品的原有规则。"
  }
]
export const manifest={credit:'造场出品',synthetic:true,humanEvidence:false,width:1280,height:720,fps:30,hz:60,
  timeline:'./timeline.json',recipes:'./recipes.json',origins:'./origins.json',choices:'./choices.json',clips}
