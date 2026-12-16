// 造场出品 · 本地素材。主站入口由上层片库管理。
import {creators,posts} from './catalog.mjs'
export {creators,posts}
export const season={base:'./season11/',creators,posts}
export const cuts={
  "clip-83": [
    "collect",
    "sweep",
    26,
    494,
    324,
    202
  ],
  "clip-84": [
    "sport",
    "pulse",
    18,
    400,
    356,
    122
  ],
  "clip-85": [
    "circuit",
    "pulse",
    18,
    484,
    428,
    286
  ]
}
export const clips=[
  {
    "id": "clip-83",
    "author": "pack",
    "caption": "猫都挨着垫子角了，还不算？",
    "challenge": "往左挪一格再确认。接着往左、往下，把茶壶摆到茶桌旁。",
    "prompt": "先往左一格，确认把猫摆到垫子上方。",
    "main": "往左挪",
    "other": "往右挪",
    "result": "猫靠上了软垫，茶壶也摆好了。剩一颗心，三分。",
    "alternative": "往右离垫子更远，最后一颗心没了。",
    "tag": "斜角不算",
    "name": "摆件归位",
    "button": "确认",
    "engine": "collect",
    "pattern": "sweep",
    "config": {
      "engine": "collect",
      "pattern": "sweep",
      "world": "ink",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 209,
      "target": 5
    },
    "sourceKeys": [
      "collect.sweep",
      "ink.base",
      "flow.standard"
    ],
    "video": "./reels/clip-83.mp4",
    "poster": "./reels/clip-83.jpg",
    "firstTick": 26,
    "lastTick": 494,
    "frames": 235,
    "duration": 7.833333333333333,
    "hero": {
      "tick": 324,
      "frame": 149,
      "seconds": 4.966666666666667,
      "seek": 4.983333333333333,
      "image": "./stills/clip-83.png"
    },
    "handoff": {
      "tick": 202,
      "frame": 88,
      "seconds": 2.933333333333333,
      "seek": 2.95,
      "image": "./stills/clip-83-play.png",
      "prompt": "先往左一格，确认把猫摆到垫子上方。"
    },
    "topic": "斜角不算",
    "recipe": {
      "version": 1,
      "ids": [
        "console-animal-crossing-new-horizons",
        "E5",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 209,
        "target": 5,
        "picks": [
          "collect.sweep",
          "ink.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  },
  {
    "id": "clip-84",
    "author": "court",
    "caption": "都瞄准了，多蓄半秒能差多远？",
    "challenge": "方向已经对了。按住蓄力，第一次到绿区就松开。",
    "prompt": "不用转向，按住蓄力，进绿区就松手。",
    "main": "绿区松手",
    "other": "再蓄半秒",
    "result": "球滚进了洞，三颗心都在。",
    "alternative": "只多蓄了半秒，球滚过洞口，掉了一颗心。",
    "tag": "手下留力",
    "name": "果岭推杆",
    "button": "蓄力",
    "engine": "sport",
    "pattern": "pulse",
    "config": {
      "engine": "sport",
      "pattern": "pulse",
      "world": "alpine",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 84,
      "target": 5
    },
    "sourceKeys": [
      "sport.pulse",
      "alpine.base",
      "flow.standard"
    ],
    "video": "./reels/clip-84.mp4",
    "poster": "./reels/clip-84.jpg",
    "firstTick": 18,
    "lastTick": 400,
    "frames": 192,
    "duration": 6.4,
    "hero": {
      "tick": 356,
      "frame": 169,
      "seconds": 5.633333333333334,
      "seek": 5.65,
      "image": "./stills/clip-84.png"
    },
    "handoff": {
      "tick": 122,
      "frame": 52,
      "seconds": 1.7333333333333334,
      "seek": 1.75,
      "image": "./stills/clip-84-play.png",
      "prompt": "不用转向，按住蓄力，进绿区就松手。"
    },
    "topic": "手下留力",
    "recipe": {
      "version": 1,
      "ids": [
        "steam-2730810",
        "steam-892970",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 84,
        "target": 5,
        "picks": [
          "sport.pulse",
          "alpine.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  },
  {
    "id": "clip-85",
    "author": "move",
    "caption": "这列再挪一下，刚亮的星还在吗？",
    "challenge": "先往右选隔壁那列，再按移列。试试一次多点亮两颗金星。",
    "prompt": "先按右，再按移列。",
    "main": "右边那列",
    "other": "还移这列",
    "result": "原来的星还亮着，旁边又亮了两颗。",
    "alternative": "这一列又挪了一格，唯一亮着的星灭了。",
    "tag": "隔壁来电",
    "name": "星月移列",
    "button": "移列",
    "engine": "circuit",
    "pattern": "pulse",
    "config": {
      "engine": "circuit",
      "pattern": "pulse",
      "world": "neon",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 93,
      "target": 5
    },
    "sourceKeys": [
      "circuit.pulse",
      "neon.base",
      "flow.standard"
    ],
    "video": "./reels/clip-85.mp4",
    "poster": "./reels/clip-85.jpg",
    "firstTick": 18,
    "lastTick": 484,
    "frames": 234,
    "duration": 7.8,
    "hero": {
      "tick": 428,
      "frame": 205,
      "seconds": 6.833333333333333,
      "seek": 6.85,
      "image": "./stills/clip-85.png"
    },
    "handoff": {
      "tick": 286,
      "frame": 134,
      "seconds": 4.466666666666667,
      "seek": 4.483333333333333,
      "image": "./stills/clip-85-play.png",
      "prompt": "先按右，再按移列。"
    },
    "topic": "隔壁来电",
    "recipe": {
      "version": 1,
      "ids": [
        "east-brown-dust-2",
        "steam-1139900",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 93,
        "target": 5,
        "picks": [
          "circuit.pulse",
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
