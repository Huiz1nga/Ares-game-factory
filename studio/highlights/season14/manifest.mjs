// 造场出品 · 本地素材。主站入口由上层片库管理。
import {creators,posts} from './catalog.mjs'
export {creators,posts}
export const season={base:'./season14/',creators,posts}
export const cuts={
  "clip-92": [
    "merge",
    "sweep",
    28,
    416,
    384,
    148
  ],
  "clip-93": [
    "stealth",
    "pulse",
    24,
    310,
    272,
    126
  ],
  "clip-94": [
    "duel",
    "sweep",
    48,
    426,
    382,
    264
  ]
}
export const clips=[
  {
    "id": "clip-92",
    "author": "move",
    "caption": "挪了一颗梨，果盘连着塌了七回",
    "challenge": "青梨左右都能换，试试哪边连消七轮。",
    "prompt": "选好的青梨往右一格，按确认跟桃子换位。",
    "main": "青梨右移",
    "other": "青梨左移",
    "result": "先消五个桃，连着七轮消了二十三个果子。",
    "alternative": "桃子也消了，只有三个，这一轮就停了。",
    "tag": "七连消",
    "name": "果铺下雨了",
    "button": "确认",
    "engine": "merge",
    "pattern": "sweep",
    "config": {
      "engine": "merge",
      "pattern": "sweep",
      "world": "dusk",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 2707,
      "target": 5
    },
    "sourceKeys": [
      "merge.sweep",
      "dusk.base",
      "flow.standard"
    ],
    "video": "./reels/clip-92.mp4",
    "poster": "./reels/clip-92.jpg",
    "firstTick": 28,
    "lastTick": 416,
    "frames": 195,
    "duration": 6.5,
    "hero": {
      "tick": 384,
      "frame": 178,
      "seconds": 5.933333333333334,
      "seek": 5.95,
      "image": "./stills/clip-92.png"
    },
    "handoff": {
      "tick": 148,
      "frame": 60,
      "seconds": 2,
      "seek": 2.0166666666666666,
      "image": "./stills/clip-92-play.png",
      "prompt": "选好的青梨往右一格，按确认跟桃子换位。"
    },
    "topic": "七连消",
    "recipe": {
      "version": 1,
      "ids": [
        "C2",
        "F2",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 2707,
        "target": 5,
        "picks": [
          "merge.sweep",
          "dusk.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  },
  {
    "id": "clip-93",
    "author": "mail",
    "caption": "三条命送一封信，邮费谁报？",
    "challenge": "只剩一颗心，等右边灯灭再跑到信箱投信。",
    "prompt": "等右边灯灭，按住右走到金色信箱，再点投信。",
    "main": "灯灭再走",
    "other": "提前迈步",
    "result": "灯灭后穿过屋顶，最后一颗心保住了，信也送到了。",
    "alternative": "灯马上就灭，猫先睡着了。",
    "tag": "作者改编",
    "name": "月邮末班车",
    "button": "投信",
    "engine": "stealth",
    "pattern": "pulse",
    "config": {
      "engine": "stealth",
      "pattern": "pulse",
      "world": "ink",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 15,
      "target": 5
    },
    "sourceKeys": [
      "~stealth.pulse",
      "ink.base",
      "flow.standard"
    ],
    "video": "./reels/clip-93.mp4",
    "poster": "./reels/clip-93.jpg",
    "firstTick": 24,
    "lastTick": 310,
    "frames": 144,
    "duration": 4.8,
    "hero": {
      "tick": 272,
      "frame": 124,
      "seconds": 4.133333333333334,
      "seek": 4.15,
      "image": "./stills/clip-93.png"
    },
    "handoff": {
      "tick": 126,
      "frame": 51,
      "seconds": 1.7,
      "seek": 1.7166666666666666,
      "image": "./stills/clip-93-play.png",
      "prompt": "等右边灯灭，按住右走到金色信箱，再点投信。"
    },
    "topic": "作者改编",
    "recipe": {
      "version": 1,
      "ids": [
        "steam-860510",
        "A3",
        "G7"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 15,
        "target": 5,
        "picks": [
          "~stealth.pulse",
          "ink.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 作者改编。编辑部自行选择玩法，不代表参考作品的原有规则。"
  },
  {
    "id": "clip-94",
    "author": "beat",
    "caption": "连跳三台才给一分？还得接铃！",
    "challenge": "第三跳落左台，等光圈亮再把铃弹回去。",
    "prompt": "先按左跳到亮台，等光圈亮再点回弹。",
    "main": "跳回左台",
    "other": "再往右跳",
    "result": "三跳蓄满，正中节拍，星铃弹回去了。",
    "alternative": "右台没亮，蓄力断了，最后一颗心也没了。",
    "tag": "三步一拍",
    "name": "三跳回铃",
    "button": "回弹",
    "engine": "duel",
    "pattern": "sweep",
    "config": {
      "engine": "duel",
      "pattern": "sweep",
      "world": "neon",
      "feel": "snap",
      "difficulty": "hard",
      "seed": 18,
      "target": 5
    },
    "sourceKeys": [
      "duel.sweep",
      "neon.base",
      "snap.standard"
    ],
    "video": "./reels/clip-94.mp4",
    "poster": "./reels/clip-94.jpg",
    "firstTick": 48,
    "lastTick": 426,
    "frames": 190,
    "duration": 6.333333333333333,
    "hero": {
      "tick": 382,
      "frame": 167,
      "seconds": 5.566666666666666,
      "seek": 5.583333333333333,
      "image": "./stills/clip-94.png"
    },
    "handoff": {
      "tick": 264,
      "frame": 108,
      "seconds": 3.6,
      "seek": 3.6166666666666667,
      "image": "./stills/clip-94-play.png",
      "prompt": "先按左跳到亮台，等光圈亮再点回弹。"
    },
    "topic": "三步一拍",
    "recipe": {
      "version": 1,
      "ids": [
        "east-muse-dash",
        "F1",
        "A1"
      ],
      "options": {
        "difficulty": "hard",
        "seed": 18,
        "target": 5,
        "picks": [
          "duel.sweep",
          "neon.base",
          "snap.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  }
]
export const manifest={credit:'造场出品',synthetic:true,humanEvidence:false,width:1280,height:720,fps:30,hz:60,
  timeline:'./timeline.json',recipes:'./recipes.json',origins:'./origins.json',choices:'./choices.json',clips}
