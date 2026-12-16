# 雪山果汁铺

用 Node.js 24 在此目录运行下面两条命令，无需安装依赖。输出路径下的作品和版本目录必须是新建的。

```sh
node --test tests/rules.test.mjs
node tools/pack.mjs build . ../rebuilt
```

`config.json` 是完整开局规则，`project.json` 独立记录版本、来源、存储和可改字段。仅开放 target 为 3、5、7 单。二创可在已解压目录执行 `node tools/pack.mjs fork ../rebuilt/snow-juice/v1/full.json.gz v3 target 7 ../rebuilt`。示例按原版 v1 编写，使用其他版本时替换路径和目标。版本目录存在会拒写。

`src/rules.mjs` 是不依赖浏览器的固定步长规则。`render.js` 读取快照绘制 960×540 画面。`game.js` 管理输入、结算和资源释放。`index.html` 是有内联占位符的源码模板，打包器会把脚本插入其中。原规则及画面来自造场第 19 轮《雪山果汁铺从头开局》，原始输入映射改为本地键盘、按键和点工位，首次操作才开始倒计时。

宿主只需解压 play.json.gz 并读取 game_code，在文档末尾安全注入 window.gameConfig = game_config，调用 window.run('play') 或 window.run('preview')。返回对象的 destroy() 会解除事件、取消动画并清空画布。重新调用入口也会销毁原实例。游戏不要求同源、存储、登录或网络。运行时不得将任意用户文本拼接成脚本。

点击采果、榨汁、交单循环，或按空格、右、空格、右、空格完成首单。上键选大单，下键选小单。画面中的钟、金币、苹果和果汁显示当前库存。
