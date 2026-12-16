// 造场出品 · 本地素材。主站入口由上层片库管理。
import {creators,posts} from './catalog.mjs'
export {creators,posts}
export const season={base:'./season19/',creators,posts}
export const cuts={
  "clip-107": [
    "drive",
    "sweep",
    16,
    308,
    286,
    150
  ],
  "clip-108": [
    "fly",
    "pulse",
    40,
    342,
    314,
    228
  ],
  "clip-109": [
    "jump",
    "pulse",
    8,
    260,
    246,
    96
  ]
}
export const clips=[
  {
    "id": "clip-107",
    "author": "copilot",
    "caption": "这弯还没拐完，油门先急了",
    "challenge": "把车留在路面上，穿过第一道绿门。",
    "prompt": "按右约半秒，松开后按住加速，穿过绿门。",
    "tag": "谁先过门",
    "button": "加速",
    "main": "先往右打",
    "other": "先踩油门",
    "result": "先往右修，再加速，车从绿门中间穿过去了。",
    "alternative": "先加速冲上左边路肩，车慢下来，离门还差约四米。",
    "name": "加速能抢先吗",
    "engine": "drive",
    "pattern": "sweep",
    "config": {
      "engine": "drive",
      "pattern": "sweep",
      "world": "ink",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 41,
      "target": 5
    },
    "sourceKeys": [
      "drive.sweep",
      "ink.base",
      "flow.standard"
    ],
    "video": "./reels/clip-107.mp4",
    "poster": "./reels/clip-107.jpg",
    "firstTick": 16,
    "lastTick": 308,
    "frames": 147,
    "duration": 4.9,
    "hero": {
      "tick": 286,
      "frame": 135,
      "seconds": 4.5,
      "seek": 4.516666666666667,
      "image": "./stills/clip-107.png"
    },
    "handoff": {
      "tick": 150,
      "frame": 67,
      "seconds": 2.2333333333333334,
      "seek": 2.25,
      "image": "./stills/clip-107-play.png",
      "prompt": "按右约半秒，松开后按住加速，穿过绿门。"
    },
    "topic": "谁先过门",
    "recipe": {
      "version": 1,
      "ids": [
        "phase4c-art-of-rally",
        "E5",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 41,
        "target": 5,
        "picks": [
          "drive.sweep",
          "ink.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  },
  {
    "id": "clip-108",
    "author": "tower",
    "caption": "飞机点个头，这环就算过了？",
    "challenge": "别擦着环顶飞过去，连穿前两个金环。",
    "prompt": "按住下约一秒，看到金环变青就松手。",
    "tag": "别飞过头",
    "button": "加速",
    "main": "按住约一秒",
    "other": "轻点一下",
    "result": "机头压下来，连过两环，一次也没漏。",
    "alternative": "从环顶飞过去了，漏了一环，下一环不能再漏。",
    "name": "第二环有点低",
    "engine": "fly",
    "pattern": "pulse",
    "config": {
      "engine": "fly",
      "pattern": "pulse",
      "world": "neon",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 76,
      "target": 5
    },
    "sourceKeys": [
      "fly.pulse",
      "neon.base",
      "flow.standard"
    ],
    "video": "./reels/clip-108.mp4",
    "poster": "./reels/clip-108.jpg",
    "firstTick": 40,
    "lastTick": 342,
    "frames": 152,
    "duration": 5.066666666666666,
    "hero": {
      "tick": 314,
      "frame": 137,
      "seconds": 4.566666666666666,
      "seek": 4.583333333333333,
      "image": "./stills/clip-108.png"
    },
    "handoff": {
      "tick": 228,
      "frame": 94,
      "seconds": 3.1333333333333333,
      "seek": 3.15,
      "image": "./stills/clip-108-play.png",
      "prompt": "按住下约一秒，看到金环变青就松手。"
    },
    "topic": "别飞过头",
    "recipe": {
      "version": 1,
      "ids": [
        "lore-no-mans-sky",
        "west-cyberpunk-2077",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 76,
        "target": 5,
        "picks": [
          "fly.pulse",
          "neon.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  },
  {
    "id": "clip-109",
    "author": "steps",
    "caption": "落地挺稳，就是忘了接星星",
    "challenge": "回头捡起漏掉的第一颗星。",
    "prompt": "向左挪一小步，碰到星就松手。想拿第二颗，再往右跳。",
    "tag": "回头捡漏",
    "button": "跳跃",
    "main": "往左挪",
    "other": "原地跳",
    "result": "退一步捡回第一颗，再往右跳，落地两颗星。",
    "alternative": "原地跳没碰到星。跳到下一块冰台，还是零颗。",
    "name": "漏了一颗星",
    "engine": "jump",
    "pattern": "pulse",
    "config": {
      "engine": "jump",
      "pattern": "pulse",
      "world": "alpine",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 27,
      "target": 5
    },
    "sourceKeys": [
      "jump.pulse",
      "alpine.base",
      "flow.standard"
    ],
    "video": "./reels/clip-109.mp4",
    "poster": "./reels/clip-109.jpg",
    "firstTick": 8,
    "lastTick": 260,
    "frames": 127,
    "duration": 4.233333333333333,
    "hero": {
      "tick": 246,
      "frame": 119,
      "seconds": 3.966666666666667,
      "seek": 3.9833333333333334,
      "image": "./stills/clip-109.png"
    },
    "handoff": {
      "tick": 96,
      "frame": 44,
      "seconds": 1.4666666666666666,
      "seek": 1.4833333333333334,
      "image": "./stills/clip-109-play.png",
      "prompt": "向左挪一小步，碰到星就松手。想拿第二颗，再往右跳。"
    },
    "topic": "回头捡漏",
    "recipe": {
      "version": 1,
      "ids": [
        "steam-322170",
        "SKY",
        "steam-1881200"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 27,
        "target": 5,
        "picks": [
          "jump.pulse",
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
