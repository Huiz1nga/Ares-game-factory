// 造场出品 · 本地素材。主站入口由上层片库管理。
import {creators,posts} from './catalog.mjs'
export {creators,posts}
export const season={base:'./season16/',creators,posts}
export const cuts={
  "clip-98": [
    "quest",
    "switch",
    336,
    802,
    614,
    416
  ],
  "clip-99": [
    "expedition",
    "sweep",
    48,
    408,
    358,
    212
  ],
  "clip-100": [
    "deck",
    "switch",
    8,
    356,
    304,
    138
  ]
}
export const clips=[
  {
    "id": "clip-98",
    "author": "stars",
    "caption": "栗宝歇一趟，青豆和泡芙能行吗？",
    "challenge": "换青豆和泡芙上场，前两跳把两颗星都摘了。",
    "prompt": "右选青豆和泡芙，确认。往右跑，前两处点行动跳，后面贴地跑。",
    "main": "青豆和泡芙",
    "other": "栗宝和青豆",
    "result": "青豆和泡芙摘到两颗星，带着两个果子交差。",
    "alternative": "同样的起跳时机，老搭档抱回四个果子，一颗星都没捞着。",
    "tag": "换个搭档",
    "name": "栗宝放假",
    "button": "行动",
    "engine": "quest",
    "pattern": "switch",
    "config": {
      "engine": "quest",
      "pattern": "switch",
      "world": "dusk",
      "feel": "snap",
      "difficulty": "normal",
      "seed": 9,
      "target": 5
    },
    "sourceKeys": [
      "quest.switch",
      "dusk.base",
      "snap.standard"
    ],
    "video": "./reels/clip-98.mp4",
    "poster": "./reels/clip-98.jpg",
    "firstTick": 336,
    "lastTick": 802,
    "frames": 234,
    "duration": 7.8,
    "hero": {
      "tick": 614,
      "frame": 139,
      "seconds": 4.633333333333334,
      "seek": 4.65,
      "image": "./stills/clip-98.png"
    },
    "handoff": {
      "tick": 416,
      "frame": 40,
      "seconds": 1.3333333333333333,
      "seek": 1.35,
      "image": "./stills/clip-98-play.png",
      "prompt": "右选青豆和泡芙，确认。往右跑，前两处点行动跳，后面贴地跑。"
    },
    "topic": "换个搭档",
    "recipe": {
      "version": 1,
      "ids": [
        "B3",
        "F2",
        "F1"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 9,
        "target": 5,
        "picks": [
          "quest.switch",
          "dusk.base",
          "snap.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部脚本操作。玩法按造场配方生成。"
  },
  {
    "id": "clip-99",
    "author": "release",
    "caption": "路过自家船，怎么一颗都没卸？",
    "challenge": "带两颗浅贝回船，在金环合拢前别急着走。",
    "prompt": "按住左游回船下，在船底松手，等金环合拢。",
    "main": "船下松手",
    "other": "多游半秒",
    "result": "在船下停满一圈，两珠入库，背包也扩了。",
    "alternative": "多游半秒，出了锚圈。氧补满了，两颗浅贝还在包里。",
    "tag": "到站停车",
    "name": "灯船等一等",
    "button": "采集",
    "engine": "expedition",
    "pattern": "sweep",
    "config": {
      "engine": "expedition",
      "pattern": "sweep",
      "world": "alpine",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 4,
      "target": 5
    },
    "sourceKeys": [
      "expedition.sweep",
      "alpine.base",
      "flow.standard"
    ],
    "video": "./reels/clip-99.mp4",
    "poster": "./reels/clip-99.jpg",
    "firstTick": 48,
    "lastTick": 408,
    "frames": 181,
    "duration": 6.033333333333333,
    "hero": {
      "tick": 358,
      "frame": 155,
      "seconds": 5.166666666666667,
      "seek": 5.183333333333334,
      "image": "./stills/clip-99.png"
    },
    "handoff": {
      "tick": 212,
      "frame": 82,
      "seconds": 2.7333333333333334,
      "seek": 2.75,
      "image": "./stills/clip-99-play.png",
      "prompt": "按住左游回船下，在船底松手，等金环合拢。"
    },
    "topic": "到站停车",
    "recipe": {
      "version": 1,
      "ids": [
        "B7",
        "SKY",
        "F2"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 4,
        "target": 5,
        "picks": [
          "expedition.sweep",
          "alpine.base",
          "flow.standard"
        ]
      }
    },
    "note": "造场出品 · 编辑部手选改编。该玩法需要手动确认。"
  },
  {
    "id": "clip-100",
    "author": "hand",
    "caption": "差一格能量，把鲸鱼拿去充电？",
    "challenge": "回收潮鲸换能量，再用星焰点灯。",
    "prompt": "按 ↓ 再确认回收潮鲸。左选星焰，确认点灯。",
    "main": "回收潮鲸",
    "other": "打出潮鲸",
    "result": "回收补到三格能量，星焰点亮一盏灯，还余两点光。",
    "alternative": "先打潮鲸只有五点光，星焰能量不够，只能回收。",
    "tag": "鲸鱼充电",
    "name": "潮鲸充电站",
    "button": "确认",
    "engine": "deck",
    "pattern": "switch",
    "config": {
      "engine": "deck",
      "pattern": "switch",
      "world": "neon",
      "feel": "flow",
      "difficulty": "normal",
      "seed": 4,
      "target": 5
    },
    "sourceKeys": [
      "deck.switch",
      "neon.base",
      "flow.standard"
    ],
    "video": "./reels/clip-100.mp4",
    "poster": "./reels/clip-100.jpg",
    "firstTick": 8,
    "lastTick": 356,
    "frames": 175,
    "duration": 5.833333333333333,
    "hero": {
      "tick": 304,
      "frame": 148,
      "seconds": 4.933333333333334,
      "seek": 4.95,
      "image": "./stills/clip-100.png"
    },
    "handoff": {
      "tick": 138,
      "frame": 65,
      "seconds": 2.1666666666666665,
      "seek": 2.183333333333333,
      "image": "./stills/clip-100-play.png",
      "prompt": "按 ↓ 再确认回收潮鲸。左选星焰，确认点灯。"
    },
    "topic": "鲸鱼充电",
    "recipe": {
      "version": 1,
      "ids": [
        "D5",
        "F1",
        "SKY"
      ],
      "options": {
        "difficulty": "normal",
        "seed": 4,
        "target": 5,
        "picks": [
          "deck.switch",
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
