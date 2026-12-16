// 造场出品 · 本地素材。主站入口由上层片库管理。
import {creators,posts} from './catalog.mjs'
export {creators,posts}
export const season={base:'./season15/',creators,posts}
export const cuts={
  "clip-95": [
    "deduce",
    "switch",
    8,
    344,
    312,
    160
  ],
  "clip-96": [
    "idle",
    "switch",
    72,
    412,
    398,
    214
  ],
  "clip-97": [
    "fly",
    "switch",
    86,
    492,
    428,
    226
  ]
}
export const clips=[
  {
    "id": "clip-95",
    "author": "mail",
    "caption": "刚才划花桥扣了血，怎么又得划它？",
    "challenge": "只剩一颗心。照片上是奇数道纹，该划掉哪张票？",
    "prompt": "左选花桥，按核对划掉两道纹。再按左选鹤汀，核对送达。",
    "main": "划花桥",
    "other": "划鹤汀",
    "result": "花桥的月扣没错，错在两道纹。鹤汀的花扣和三道纹都对。",
    "alternative": "鹤汀三道纹符合照片。划错，最后一颗心没了。",
    "tag": "重看证物",
    "name": "花桥的月扣",
    "button": "核对",
    "engine": "deduce",
    "pattern": "switch",
    "config": {
      "engine": "deduce",
      "pattern": "switch",
      "world": "ink",
      "feel": "flow",
      "difficulty": "hard",
      "seed": 43,
      "target": 5
    },
    "sourceKeys": [
      "deduce.switch",
      "ink.base",
      "flow.standard"
    ],
    "video": "./reels/clip-95.mp4",
    "poster": "./reels/clip-95.jpg",
    "firstTick": 8,
    "lastTick": 344,
    "frames": 169,
    "duration": 5.633333333333334,
    "hero": {
      "tick": 312,
      "frame": 152,
      "seconds": 5.066666666666666,
      "seek": 5.083333333333333,
      "image": "./stills/clip-95.png"
    },
    "handoff": {
      "tick": 160,
      "frame": 76,
      "seconds": 2.533333333333333,
      "seek": 2.55,
      "image": "./stills/clip-95-play.png",
      "prompt": "左选花桥，按核对划掉两道纹。再按左选鹤汀，核对送达。"
    },
    "topic": "重看证物",
    "recipe": {
      "version": 1,
      "ids": [
        "steam-3101040",
        "A3",
        "F2"
      ],
      "options": {
        "difficulty": "hard",
        "seed": 43,
        "target": 5,
        "picks": [
          "deduce.switch",
          "ink.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  },
  {
    "id": "clip-96",
    "author": "ledger",
    "caption": "矿都堆成山了，楼还在图纸上",
    "challenge": "五块矿，零颗晶。先给哪边加动力，才能赶上这次开工？",
    "prompt": "按 ↓ 让熔炉优先，凑齐两颗晶再确认建楼。",
    "main": "熔炉优先",
    "other": "矿井优先",
    "result": "两颗晶及时到仓，花四币建起第一栋楼。",
    "alternative": "多挖了矿，同一刻建楼还差一颗晶。等下一车还能补。",
    "tag": "动力分配",
    "name": "谁来烧炉子",
    "button": "确认",
    "engine": "idle",
    "pattern": "switch",
    "config": {
      "engine": "idle",
      "pattern": "switch",
      "world": "dusk",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 23,
      "target": 5
    },
    "sourceKeys": [
      "idle.switch",
      "dusk.base",
      "flow.standard"
    ],
    "video": "./reels/clip-96.mp4",
    "poster": "./reels/clip-96.jpg",
    "firstTick": 72,
    "lastTick": 412,
    "frames": 171,
    "duration": 5.7,
    "hero": {
      "tick": 398,
      "frame": 163,
      "seconds": 5.433333333333334,
      "seek": 5.45,
      "image": "./stills/clip-96.png"
    },
    "handoff": {
      "tick": 214,
      "frame": 71,
      "seconds": 2.3666666666666667,
      "seek": 2.3833333333333333,
      "image": "./stills/clip-96-play.png",
      "prompt": "按 ↓ 让熔炉优先，凑齐两颗晶再确认建楼。"
    },
    "topic": "动力分配",
    "recipe": {
      "version": 1,
      "ids": [
        "steam-2487190",
        "F2",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 23,
        "target": 5,
        "picks": [
          "idle.switch",
          "dusk.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部手选改编。该玩法需要手动确认。"
  },
  {
    "id": "clip-97",
    "author": "tower",
    "caption": "白点居中才松手，还能飞偏？",
    "challenge": "已经漏了一环。往左飞，这次敢在白点进圈前松手吗？",
    "prompt": "按住左，白点快到圈边就松手，让飞机滑进圈。",
    "main": "圈外松手",
    "other": "居中再松",
    "result": "松手后还在往左滑，刚好穿过第二环。",
    "alternative": "多按了约三分之一秒才松手，滑过左边界，第二环也漏了。",
    "tag": "惯性背锅",
    "name": "雪山收手课",
    "button": "加速",
    "engine": "fly",
    "pattern": "switch",
    "config": {
      "engine": "fly",
      "pattern": "switch",
      "world": "alpine",
      "feel": "weight",
      "difficulty": "normal",
      "seed": 5,
      "target": 5
    },
    "sourceKeys": [
      "fly.switch",
      "alpine.base",
      "weight.standard"
    ],
    "video": "./reels/clip-97.mp4",
    "poster": "./reels/clip-97.jpg",
    "firstTick": 86,
    "lastTick": 492,
    "frames": 204,
    "duration": 6.8,
    "hero": {
      "tick": 428,
      "frame": 171,
      "seconds": 5.7,
      "seek": 5.716666666666667,
      "image": "./stills/clip-97.png"
    },
    "handoff": {
      "tick": 226,
      "frame": 70,
      "seconds": 2.3333333333333335,
      "seek": 2.35,
      "image": "./stills/clip-97-play.png",
      "prompt": "按住左，白点快到圈边就松手，让飞机滑进圈。"
    },
    "topic": "惯性背锅",
    "recipe": {
      "version": 1,
      "ids": [
        "steam-410340",
        "SKY",
        "F4"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 5,
        "target": 5,
        "picks": [
          "fly.switch",
          "alpine.base",
          "weight.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  }
]
export const manifest={credit:'造场出品',synthetic:true,humanEvidence:false,width:1280,height:720,fps:30,hz:60,
  timeline:'./timeline.json',recipes:'./recipes.json',origins:'./origins.json',choices:'./choices.json',clips}
