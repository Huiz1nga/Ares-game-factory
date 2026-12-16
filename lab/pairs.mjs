// Synthetic, one independent author per arm. No real participant records.
export const pairs = [
  {
    "id": "S02",
    "raw": "能不能搞个像极品飞车那样在霓虹灯下送花的？我跟同桌轮流跑，看谁绕小巷还不迟到。",
    "followup": "先试左右选路和控速过关。",
    "excluded": "轮流计分、街道送花、计时",
    "text": "能不能搞个像极品飞车那样在霓虹灯下送花的？我跟同桌轮流跑，看谁绕小巷还不迟到。 先试左右选路和控速过关。",
    "picks": [
      {
        "gameId": "F1",
        "momentId": "F1-neon",
        "priority": "prefer"
      },
      {
        "gameId": "F1",
        "momentId": "F1-brisk",
        "priority": "prefer"
      }
    ],
    "oral": {
      "maker": "T",
      "plan": {
        "engine": "route",
        "params": {
          "palette": "neon",
          "pace": "brisk",
          "forgiving": true,
          "target": 5
        }
      }
    },
    "reference": {
      "maker": "V",
      "plan": {
        "engine": "route",
        "params": {
          "palette": "neon",
          "pace": "brisk",
          "forgiving": true,
          "target": 5
        }
      }
    }
  },
  {
    "id": "S04",
    "raw": "我有个仓库原型，箱子只能推不能拉。想看看加了冰面以后会不会走一步就卡死，可以退一步最好。",
    "followup": "先给我走格子找东西，走错能重新试。",
    "excluded": "推箱、冰面和单步撤回",
    "text": "我有个仓库原型，箱子只能推不能拉。想看看加了冰面以后会不会走一步就卡死，可以退一步最好。 先给我走格子找东西，走错能重新试。",
    "picks": [
      {
        "gameId": "C1",
        "momentId": "C1-grid",
        "priority": "prefer"
      },
      {
        "gameId": "B3",
        "momentId": "B3-ink",
        "priority": "prefer"
      }
    ],
    "oral": {
      "maker": "T",
      "plan": {
        "engine": "grid",
        "params": {
          "palette": "dusk",
          "pace": "calm",
          "forgiving": true,
          "target": 5
        }
      }
    },
    "reference": {
      "maker": "V",
      "plan": {
        "engine": "grid",
        "params": {
          "palette": "ink",
          "pace": "calm",
          "forgiving": true,
          "target": 5
        }
      }
    }
  },
  {
    "id": "S05",
    "raw": "喜欢光遇里安静的天，还有星露谷物语每天起来有菜收。就我自己玩，别让菜枯了。",
    "followup": "先从果园采收和按订单配货开始。",
    "excluded": "昼夜系统和作物生长",
    "text": "喜欢光遇里安静的天，还有星露谷物语每天起来有菜收。就我自己玩，别让菜枯了。 先从果园采收和按订单配货开始。",
    "picks": [
      {
        "gameId": "SKY",
        "momentId": "SKY-calm",
        "priority": "prefer"
      },
      {
        "gameId": "E2",
        "momentId": "E2-mint",
        "priority": "prefer"
      },
      {
        "gameId": "E2",
        "momentId": "E2-garden",
        "priority": "prefer"
      }
    ],
    "oral": {
      "maker": "T",
      "plan": {
        "engine": "garden",
        "params": {
          "palette": "dusk",
          "pace": "calm",
          "forgiving": true,
          "target": 5
        }
      }
    },
    "reference": {
      "maker": "V",
      "plan": {
        "engine": "garden",
        "params": {
          "palette": "mint",
          "pace": "calm",
          "forgiving": true,
          "target": 5
        }
      }
    }
  },
  {
    "id": "S11",
    "raw": "给我朋友出道题，走格子拿齐三颗星，踩过的路就塌，算错让我俩立刻再试。",
    "followup": "先试玩走格子收集，收满三颗。",
    "excluded": "动态塌陷和双人",
    "text": "给我朋友出道题，走格子拿齐三颗星，踩过的路就塌，算错让我俩立刻再试。 先试玩走格子收集，收满三颗。",
    "picks": [
      {
        "gameId": "C1",
        "momentId": "C1-grid",
        "priority": "prefer"
      },
      {
        "gameId": "F1",
        "momentId": "F1-neon",
        "priority": "prefer"
      }
    ],
    "oral": {
      "maker": "T",
      "plan": {
        "engine": "grid",
        "params": {
          "palette": "dusk",
          "pace": "calm",
          "forgiving": true,
          "target": 3
        }
      }
    },
    "reference": {
      "maker": "V",
      "plan": {
        "engine": "grid",
        "params": {
          "palette": "neon",
          "pace": "calm",
          "forgiving": true,
          "target": 3
        }
      }
    }
  },
  {
    "id": "S15",
    "raw": "我哥嫌我开车太飘。我想发他一条一模一样的弯道，让他自己踩刹车，看看能不能比我稳。",
    "followup": "先试玩选路和控速度的部分。",
    "excluded": "真实漂移物理与好友成绩",
    "text": "我哥嫌我开车太飘。我想发他一条一模一样的弯道，让他自己踩刹车，看看能不能比我稳。 先试玩选路和控速度的部分。",
    "picks": [
      {
        "gameId": "F1",
        "momentId": "F1-neon",
        "priority": "prefer"
      },
      {
        "gameId": "SKY",
        "momentId": "SKY-calm",
        "priority": "prefer"
      }
    ],
    "oral": {
      "maker": "T",
      "plan": {
        "engine": "route",
        "params": {
          "palette": "dusk",
          "pace": "calm",
          "forgiving": true,
          "target": 5
        }
      }
    },
    "reference": {
      "maker": "V",
      "plan": {
        "engine": "route",
        "params": {
          "palette": "neon",
          "pace": "calm",
          "forgiving": true,
          "target": 5
        }
      }
    }
  },
  {
    "id": "S19",
    "raw": "给发小做。就一根手指上下滑，错过路口还能掉头，开到海边就放烟花，跟 GTA 里瞎逛差不多。",
    "followup": "先做海上选路，节奏慢一点。",
    "excluded": "自由掉头、烟花和开放地图",
    "text": "给发小做。就一根手指上下滑，错过路口还能掉头，开到海边就放烟花，跟 GTA 里瞎逛差不多。 先做海上选路，节奏慢一点。",
    "picks": [
      {
        "gameId": "G7",
        "momentId": "G7-forgiving",
        "priority": "prefer"
      },
      {
        "gameId": "E2",
        "momentId": "E2-mint",
        "priority": "prefer"
      }
    ],
    "oral": {
      "maker": "T",
      "plan": {
        "engine": "route",
        "params": {
          "palette": "dusk",
          "pace": "calm",
          "forgiving": true,
          "target": 5
        }
      }
    },
    "reference": {
      "maker": "V",
      "plan": {
        "engine": "route",
        "params": {
          "palette": "mint",
          "pace": "calm",
          "forgiving": true,
          "target": 5
        }
      }
    }
  },
  {
    "id": "S21",
    "raw": "我有一关纸上迷宫，想要传送门 2 的空间错觉、无主之地 3 的粗描边和蔚蓝那种失败就重来的速度。",
    "followup": "先做走方格找东西，允许再试。",
    "excluded": "传送错觉、粗描边的几何表现",
    "text": "我有一关纸上迷宫，想要传送门 2 的空间错觉、无主之地 3 的粗描边和蔚蓝那种失败就重来的速度。 先做走方格找东西，允许再试。",
    "picks": [
      {
        "gameId": "B3",
        "momentId": "B3-ink",
        "priority": "prefer"
      },
      {
        "gameId": "F1",
        "momentId": "F1-brisk",
        "priority": "prefer"
      },
      {
        "gameId": "C1",
        "momentId": "C1-grid",
        "priority": "prefer"
      }
    ],
    "oral": {
      "maker": "T",
      "plan": {
        "engine": "grid",
        "params": {
          "palette": "dusk",
          "pace": "calm",
          "forgiving": true,
          "target": 5
        }
      }
    },
    "reference": {
      "maker": "V",
      "plan": {
        "engine": "grid",
        "params": {
          "palette": "ink",
          "pace": "brisk",
          "forgiving": true,
          "target": 5
        }
      }
    }
  },
  {
    "id": "S25",
    "raw": "测试我的点心铺：只有两块地，种豆收豆，再照清单交三份。不要倒计时，也别自动交货。",
    "followup": "先做果园接单，交出三份订单。",
    "excluded": "种植、指定用地面积和豆子品种",
    "text": "测试我的点心铺：只有两块地，种豆收豆，再照清单交三份。不要倒计时，也别自动交货。 先做果园接单，交出三份订单。",
    "picks": [
      {
        "gameId": "E2",
        "momentId": "E2-mint",
        "priority": "prefer"
      },
      {
        "gameId": "SKY",
        "momentId": "SKY-calm",
        "priority": "prefer"
      }
    ],
    "oral": {
      "maker": "T",
      "plan": {
        "engine": "garden",
        "params": {
          "palette": "dusk",
          "pace": "calm",
          "forgiving": true,
          "target": 3
        }
      }
    },
    "reference": {
      "maker": "V",
      "plan": {
        "engine": "garden",
        "params": {
          "palette": "mint",
          "pace": "calm",
          "forgiving": true,
          "target": 3
        }
      }
    }
  },
  {
    "id": "S31",
    "raw": "找个比手速的给朋友玩，半分钟，谁先收七个就算赢。说不上来收什么。",
    "followup": "先做走格子收集七个目标。",
    "excluded": "半分钟竞速和双人胜负",
    "text": "找个比手速的给朋友玩，半分钟，谁先收七个就算赢。说不上来收什么。 先做走格子收集七个目标。",
    "picks": [
      {
        "gameId": "F1",
        "momentId": "F1-brisk",
        "priority": "prefer"
      },
      {
        "gameId": "F1",
        "momentId": "F1-neon",
        "priority": "prefer"
      }
    ],
    "oral": {
      "maker": "T",
      "plan": {
        "engine": "grid",
        "params": {
          "palette": "dusk",
          "pace": "brisk",
          "forgiving": true,
          "target": 7
        }
      }
    },
    "reference": {
      "maker": "V",
      "plan": {
        "engine": "grid",
        "params": {
          "palette": "neon",
          "pace": "brisk",
          "forgiving": true,
          "target": 7
        }
      }
    }
  },
  {
    "id": "S32",
    "raw": "办个线下比赛，像地平线5那种兜风，车要一直自己往前走，过岔口大伙举手表决往哪儿拐。",
    "followup": "先做岔路选方向，调整速度，少走几段。",
    "excluded": "汽车、自动前进和现场投票",
    "text": "办个线下比赛，像地平线5那种兜风，车要一直自己往前走，过岔口大伙举手表决往哪儿拐。 先做岔路选方向，调整速度，少走几段。",
    "picks": [
      {
        "gameId": "F3",
        "momentId": "F3-brisk",
        "priority": "prefer"
      },
      {
        "gameId": "B3",
        "momentId": "B3-ink",
        "priority": "prefer"
      }
    ],
    "oral": {
      "maker": "T",
      "plan": {
        "engine": "route",
        "params": {
          "palette": "dusk",
          "pace": "calm",
          "forgiving": true,
          "target": 3
        }
      }
    },
    "reference": {
      "maker": "V",
      "plan": {
        "engine": "route",
        "params": {
          "palette": "ink",
          "pace": "brisk",
          "forgiving": true,
          "target": 3
        }
      }
    }
  },
  {
    "id": "S33",
    "raw": "想验证一局里能不能先像星露谷那样采菜，然后用杀戮尖塔的选牌决定下一轮种子。只先做前两轮。",
    "followup": "先做果园采收与订单。",
    "excluded": "卡牌、种子传递与指定两轮",
    "text": "想验证一局里能不能先像星露谷那样采菜，然后用杀戮尖塔的选牌决定下一轮种子。只先做前两轮。 先做果园采收与订单。",
    "picks": [
      {
        "gameId": "E2",
        "momentId": "E2-mint",
        "priority": "prefer"
      },
      {
        "gameId": "E2",
        "momentId": "E2-garden",
        "priority": "prefer"
      },
      {
        "gameId": "F1",
        "momentId": "F1-brisk",
        "priority": "prefer"
      }
    ],
    "oral": {
      "maker": "T",
      "plan": {
        "engine": "garden",
        "params": {
          "palette": "dusk",
          "pace": "calm",
          "forgiving": true,
          "target": 3
        }
      }
    },
    "reference": {
      "maker": "V",
      "plan": {
        "engine": "garden",
        "params": {
          "palette": "mint",
          "pace": "brisk",
          "forgiving": true,
          "target": 3
        }
      }
    }
  },
  {
    "id": "S37",
    "raw": "我的网页小样要兼容键盘，左右选路、按住减速。一次撞墙就停，练习模式才给重来。",
    "followup": "先试选路与控速，一次机会。",
    "excluded": "持续按住减速和练习模式切换",
    "text": "我的网页小样要兼容键盘，左右选路、按住减速。一次撞墙就停，练习模式才给重来。 先试选路与控速，一次机会。",
    "picks": [
      {
        "gameId": "F1",
        "momentId": "F1-brisk",
        "priority": "prefer"
      },
      {
        "gameId": "F1",
        "momentId": "F1-neon",
        "priority": "prefer"
      }
    ],
    "oral": {
      "maker": "T",
      "plan": {
        "engine": "route",
        "params": {
          "palette": "dusk",
          "pace": "calm",
          "forgiving": false,
          "target": 5
        }
      }
    },
    "reference": {
      "maker": "V",
      "plan": {
        "engine": "route",
        "params": {
          "palette": "neon",
          "pace": "brisk",
          "forgiving": false,
          "target": 5
        }
      }
    }
  }
]
