// 造场出品 · 本地素材。主站入口由上层片库管理。
import {creators,posts} from './catalog.mjs'
export {creators,posts}
export const season={base:'./season12/',creators,posts}
export const cuts={
  "clip-86": [
    "quest",
    "sweep",
    94,
    430,
    334,
    236
  ],
  "clip-87": [
    "quest",
    "switch",
    0,
    450,
    284,
    32
  ],
  "clip-88": [
    "relay",
    "sweep",
    96,
    470,
    372,
    260
  ]
}
export const clips=[
  {
    "id": "clip-86",
    "author": "stars",
    "caption": "都摘两颗星了，怎么还欠个果子？",
    "challenge": "按住右，贴地捡果。最后那颗星就让它挂着吧。",
    "prompt": "一直按右，最后一处别跳。",
    "main": "贴地捡果",
    "other": "再跳一次",
    "result": "两颗星、两个果子，刚好交单。",
    "alternative": "摘到了第三颗星，果子却少一个。这单没送成。",
    "tag": "别贪星",
    "name": "溪畔水车",
    "button": "跳跃",
    "engine": "quest",
    "pattern": "sweep",
    "config": {
      "engine": "quest",
      "pattern": "sweep",
      "world": "ink",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 324,
      "target": 5,
      "composition": "waterwheel"
    },
    "sourceKeys": [
      "quest.sweep",
      "ink.base",
      "flow.standard"
    ],
    "video": "./reels/clip-86.mp4",
    "poster": "./reels/clip-86.jpg",
    "firstTick": 94,
    "lastTick": 430,
    "frames": 169,
    "duration": 5.633333333333334,
    "hero": {
      "tick": 334,
      "frame": 120,
      "seconds": 4,
      "seek": 4.016666666666667,
      "image": "./stills/clip-86.png"
    },
    "handoff": {
      "tick": 236,
      "frame": 71,
      "seconds": 2.3666666666666667,
      "seek": 2.3833333333333333,
      "image": "./stills/clip-86-play.png",
      "prompt": "一直按右，最后一处别跳。"
    },
    "topic": "别贪星",
    "recipe": {
      "version": 1,
      "ids": [
        "console-pokemon-lets-go-pikachu",
        "E5",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 324,
        "target": 5,
        "picks": [
          "quest.sweep",
          "ink.base",
          "flow.standard"
        ],
        "composition": "waterwheel"
      }
    },
    "note": "造场出品 · 编辑部脚本操作，采用原创自选构图。"
  },
  {
    "id": "clip-87",
    "author": "steps",
    "caption": "同一秒起跳，谁够得着第二颗星？",
    "challenge": "往右选泡芙，确认后一直向右。第一处起跳，第三处试试早一点跳。",
    "prompt": "右选泡芙再确认，跑起来。第一、三处跳。",
    "main": "带泡芙",
    "other": "带青豆",
    "result": "泡芙这队跳得高，第三处还够得着星。两星到站。",
    "alternative": "换青豆，同样早起跳，落下来只吃到果子。还差一星。",
    "tag": "差一点点",
    "name": "高架星站",
    "button": "确认",
    "engine": "quest",
    "pattern": "switch",
    "config": {
      "engine": "quest",
      "pattern": "switch",
      "world": "neon",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 131,
      "target": 5,
      "composition": "station"
    },
    "sourceKeys": [
      "quest.switch",
      "neon.base",
      "flow.standard"
    ],
    "video": "./reels/clip-87.mp4",
    "poster": "./reels/clip-87.jpg",
    "firstTick": 0,
    "lastTick": 450,
    "frames": 226,
    "duration": 7.533333333333333,
    "hero": {
      "tick": 284,
      "frame": 142,
      "seconds": 4.733333333333333,
      "seek": 4.75,
      "image": "./stills/clip-87.png"
    },
    "handoff": {
      "tick": 32,
      "frame": 16,
      "seconds": 0.5333333333333333,
      "seek": 0.55,
      "image": "./stills/clip-87-play.png",
      "prompt": "右选泡芙再确认，跑起来。第一、三处跳。"
    },
    "topic": "差一点点",
    "recipe": {
      "version": 1,
      "ids": [
        "B3",
        "steam-1139900",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 131,
        "target": 5,
        "picks": [
          "quest.switch",
          "neon.base",
          "flow.standard"
        ],
        "composition": "station"
      }
    },
    "note": "造场出品 · 编辑部脚本操作，采用原创自选构图。"
  },
  {
    "id": "clip-88",
    "author": "wick",
    "caption": "团团离终点就一步，凭啥还得等？",
    "challenge": "先让团团踩住踏板。按上换阿栗，向右走三格，再按下换团团走最后一格。",
    "prompt": "先按上换阿栗，让团团留在踏板上。",
    "main": "让阿栗先过",
    "other": "团团先到",
    "result": "阿栗过桥，团团再走。四步正好，两人一起点亮灯。",
    "alternative": "团团先到，踏板一松桥就关了。阿栗没过桥，脚力见底。",
    "tag": "作者改编",
    "name": "双桨灯会",
    "button": "换人",
    "engine": "relay",
    "pattern": "sweep",
    "config": {
      "engine": "relay",
      "pattern": "sweep",
      "world": "dusk",
      "feel": "flow",
      "difficulty": "hard",
      "seed": 431,
      "target": 5
    },
    "sourceKeys": [
      "~relay.sweep",
      "dusk.base",
      "flow.standard"
    ],
    "video": "./reels/clip-88.mp4",
    "poster": "./reels/clip-88.jpg",
    "firstTick": 96,
    "lastTick": 470,
    "frames": 188,
    "duration": 6.266666666666667,
    "hero": {
      "tick": 372,
      "frame": 138,
      "seconds": 4.6,
      "seek": 4.616666666666666,
      "image": "./stills/clip-88.png"
    },
    "handoff": {
      "tick": 260,
      "frame": 82,
      "seconds": 2.7333333333333334,
      "seek": 2.75,
      "image": "./stills/clip-88-play.png",
      "prompt": "先按上换阿栗，让团团留在踏板上。"
    },
    "topic": "先别下班",
    "recipe": {
      "version": 1,
      "ids": [
        "B4",
        "F2",
        "G7"
      ],
      "options": {
        "difficulty": "hard",
        "seed": 431,
        "target": 5,
        "picks": [
          "~relay.sweep",
          "dusk.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 作者改编。编辑部自行选择玩法，不代表参考作品的原有规则。"
  }
]
export const manifest={credit:'造场出品',synthetic:true,humanEvidence:false,width:1280,height:720,fps:30,hz:60,
  timeline:'./timeline.json',recipes:'./recipes.json',origins:'./origins.json',choices:'./choices.json',clips}
