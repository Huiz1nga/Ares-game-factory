// 造场出品 · 本地素材。主站入口由上层片库管理。
import {creators,posts} from './catalog.mjs'
export {creators,posts}
export const season={base:'./season21/',creators,posts}
export const cuts={
  "clip-113": [
    "pulse",
    "switch",
    94,
    462,
    422,
    370
  ],
  "clip-114": [
    "stealth",
    "sweep",
    104,
    398,
    370,
    224
  ],
  "clip-115": [
    "sport",
    "switch",
    330,
    772,
    740,
    624
  ]
}
export const clips=[
  {
    "id": "clip-113",
    "author": "rhythm",
    "caption": "左、右、左、右、左……右手忍住",
    "challenge": "下一拍别断，接成六连。",
    "prompt": "下一枚箭头进左圈时，点一下 ←。",
    "tag": "惯性翻车",
    "button": null,
    "main": "再点左",
    "other": "换到右",
    "result": "左边再来一下，六连！第七拍才轮到右手。",
    "alternative": "右手按准了拍子，可惜按错了边。连击清零，掉一心。",
    "name": "第六拍",
    "engine": "pulse",
    "pattern": "switch",
    "config": {
      "engine": "pulse",
      "pattern": "switch",
      "world": "alpine",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 22,
      "target": 5
    },
    "sourceKeys": [
      "pulse.switch",
      "alpine.base",
      "flow.standard"
    ],
    "video": "./reels/clip-113.mp4",
    "poster": "./reels/clip-113.jpg",
    "firstTick": 94,
    "lastTick": 462,
    "frames": 185,
    "duration": 6.166666666666667,
    "hero": {
      "tick": 422,
      "frame": 164,
      "seconds": 5.466666666666667,
      "seek": 5.483333333333333,
      "image": "./stills/clip-113.png"
    },
    "handoff": {
      "tick": 370,
      "frame": 138,
      "seconds": 4.6,
      "seek": 4.616666666666666,
      "image": "./stills/clip-113-play.png",
      "prompt": "下一枚箭头进左圈时，点一下 ←。"
    },
    "topic": "惯性翻车",
    "recipe": {
      "version": 1,
      "ids": [
        "east-muse-dash",
        "SKY",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 22,
        "target": 5,
        "picks": [
          "pulse.switch",
          "alpine.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  },
  {
    "id": "clip-114",
    "author": "mail",
    "caption": "第一盏灯能从下面溜，第二盏呢？",
    "challenge": "送到第一封信，三颗心都留住。",
    "prompt": "先上两格，再往右走到金色信箱，点投信。",
    "tag": "屋顶绕路",
    "button": "投信",
    "main": "从上边绕",
    "other": "从下边绕",
    "result": "从屋脊上边绕过去，信投进去了，三颗心都在。",
    "alternative": "又走下面，被灯照个正着。掉一心，回到起点。",
    "name": "屋顶送信",
    "engine": "stealth",
    "pattern": "sweep",
    "config": {
      "engine": "stealth",
      "pattern": "sweep",
      "world": "neon",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 2,
      "target": 5
    },
    "sourceKeys": [
      "stealth.sweep",
      "neon.base",
      "flow.standard"
    ],
    "video": "./reels/clip-114.mp4",
    "poster": "./reels/clip-114.jpg",
    "firstTick": 104,
    "lastTick": 398,
    "frames": 148,
    "duration": 4.933333333333334,
    "hero": {
      "tick": 370,
      "frame": 133,
      "seconds": 4.433333333333334,
      "seek": 4.45,
      "image": "./stills/clip-114.png"
    },
    "handoff": {
      "tick": 224,
      "frame": 60,
      "seconds": 2,
      "seek": 2.0166666666666666,
      "image": "./stills/clip-114-play.png",
      "prompt": "先上两格，再往右走到金色信箱，点投信。"
    },
    "topic": "屋顶绕路",
    "recipe": {
      "version": 1,
      "ids": [
        "steam-860510",
        "F1",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 2,
        "target": 5,
        "picks": [
          "stealth.sweep",
          "neon.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  },
  {
    "id": "clip-115",
    "author": "court",
    "caption": "斜线连赢两球，第三球还包赢吗？",
    "challenge": "第三球别被接住，拿下第三分。",
    "prompt": "脚下变绿，按住 → 的同时点回击，打直线。",
    "tag": "空当换边",
    "button": "回击",
    "main": "向右加回击",
    "other": "只点回击",
    "result": "打向右边空当，第三分到手。",
    "alternative": "球又斜着回左边，正好被接住。还剩两颗心。",
    "name": "第三拍",
    "engine": "sport",
    "pattern": "switch",
    "config": {
      "engine": "sport",
      "pattern": "switch",
      "world": "dusk",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 14,
      "target": 5
    },
    "sourceKeys": [
      "sport.switch",
      "dusk.base",
      "flow.standard"
    ],
    "video": "./reels/clip-115.mp4",
    "poster": "./reels/clip-115.jpg",
    "firstTick": 330,
    "lastTick": 772,
    "frames": 222,
    "duration": 7.4,
    "hero": {
      "tick": 740,
      "frame": 205,
      "seconds": 6.833333333333333,
      "seek": 6.85,
      "image": "./stills/clip-115.png"
    },
    "handoff": {
      "tick": 624,
      "frame": 147,
      "seconds": 4.9,
      "seek": 4.916666666666667,
      "image": "./stills/clip-115-play.png",
      "prompt": "脚下变绿，按住 → 的同时点回击，打直线。"
    },
    "topic": "空当换边",
    "recipe": {
      "version": 1,
      "ids": [
        "steam-1785650",
        "F2",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 14,
        "target": 5,
        "picks": [
          "sport.switch",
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
