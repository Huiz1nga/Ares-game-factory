# 自动制作和独立验收

适合带浏览器和文件工具的模型。用自然语言交给作者，制作人控制任务、复核、审批、托管和成本。模型负责完成可执行作品和自测，作者不签收。代码、画面和演示路径每次都要重新查看。技能不会承诺用户必然认可。

## 1　准备独立环境

- 在只装有该技能、Node 22+、Playwright、Chromium 及录像组件的受限环境运行。新作者使用一个没有聊天历史的全新会话。为每一单分配独立私有目录，工作目录与技能目录平级。不要在个人家目录、线上服务器、存有账户资料的环境执行任意生成代码。验证服务只开放给本机。
- 在技能根目录运行 `npm ci --include=dev` 和 `npx playwright install chromium`。设置 GAME_CHROME 可切换到已安装的 Chrome。需要录制时仍要有 Playwright 对应的 FFmpeg。用 `npm test` 检查组件，运行 `node scripts/check-interaction.mjs ../check-01` 实测快速触控、取消、键鼠、音色与越界检查。
- 以下示范中每一个输出目录必须不存在。保存技能版本和 prepare 返回的 skill 摘要，单独保管。已完成的制作单禁止再执行计费请求。

~~~sh
node scripts/studio.mjs prepare ../order-01 --text "让一只小鹿在溪谷里跳过断桥，沿途点亮路灯并回家。"
node scripts/studio.mjs prepare ../order-02 --brief ../private-brief.json
~~~

也能使用造场网站下载的 zc-brief/1 制作单。保留用户原件和选择，提取需求和会改变画面或操作的条件。标题、检查列表和内部记录留给制作人。先读 order-02/handoff.private.txt 核实是否仍忠实于原话。若需求带有姓名、密钥或未授权资料，先在本地去除。不要将完整目录发给作者。

## 2　两种作者入口任选其一

**独立会话**　仅把对应的 author 目录暴露给模型，按 handoff.private.txt 给出技能入口和一句话需求。确保它可以使用浏览器和查公开参考，工具不能访问其他订单、运营信息或凭证。手工交付时在 author 上一级预装锁文件指定的 Playwright，或在单独工具环境内提供解析路径。返回后用原先保存的摘要替换 PIN。

~~~sh
node scripts/studio.mjs check ../order-01 PIN ../review-01
~~~

默认选择编号最大的 take，最后一次失败不会静默使用旧通过记录。作者确实交付了另一份终稿时可显式追加 take-03。作者脚本留在作者环境，制作人通过自有脚本读取声明式配方、输入与截图，不执行作者提供的 Node 或系统脚本。

**专用 Codex CLI 工作机**　先按 [OpenAI 非交互模式说明](https://developers.openai.com/codex/noninteractive/) 与 [CLI 参考](https://developers.openai.com/codex/cli/reference/) 确认模型、权限、费用和版本。只在隔离的一次性工作环境运行，限制其文件读取、网络访问和额度，向操作者进程注入 ZC_STUDIO_CODEX_EXE 的绝对路径和专用 ZC_STUDIO_CODEX_API_KEY。用 ZC_STUDIO_CODEX_MODEL 和 ZC_STUDIO_CODEX_EFFORT 填写该账户可用的型号和档位。默认字符串不能证明有该型号的 API 权限。模型需要浏览器、命令工具和可检索实机画面的能力。没有视觉工具时按未完成处理。个人登录或历史会话不会被复用。

~~~sh
node scripts/studio.mjs codex ../order-02 PIN ../review-02 --dry
~~~

dry 不发请求，不核对额度，也不证明密钥有效。取得费用授权并落实工作机隔离后，把 ZC_STUDIO_DEDICATED_WORKER 设为 1。确认再把 --dry 换成 --run。它启动临时会话，标准输入传入任务，完成后自动进入 check。启动前写入一次性回执，失败保留现场，禁止反复自动扣费。若作者已交付而复核中断，重用 check 和新的复核目录。临时会话与目录约束不能替代操作系统隔离。运营端应将作者工作机和复核工作机分开，控制服务的密钥禁止进网页、日志或模型上下文。

## 3　复核

check 验证原文、技能、配方、默认及其他设置的全部产物，核对作者每端的证据。它在制作人环境按相同设置分别重跑两遍。第一遍保留每档桌面原始操作视频和单独的浏览器合成音轨，两遍均保留桌面与模拟触屏的输入、画面、状态和统计。锁只由持有者释放。缺少档位、无声、裁切、引用不符、通关后残留进度、不同版本混用都可能导致停止。

1. 先在独立受限环境打开 work/game/index.html，用与作者路线不同的方式试玩一次，故意出错、恢复、通关、再开局。小屏另试，观察角色、场景、碰撞、输入和声音。站在新手视角，先不看作者结论。
2. 在制作人环境打开 review.html。与同类实机比较构图、场景层次、主体、落点、反馈、失误与二次操作。看第一遍的所有档位，在 second 下抽查相同场景。音轨单独播放，开头由首次输入触发，不代表扬声器音量。图像、文本与证据编号绑定，文字相符仍须人工核对含义。
3. 条件缺证据时，对独立分支用 scripts/challenge.mjs 或退回。存在问题时不签收。保留失败记录和旧版本，处理根因后从新目录重跑。记录可复用问题并加回归。连续两次同因失败时改变方案。
4. 通过后另存 decision.draft.json 为 director.json。填独立审阅者、所见差距与修正、实玩经过、限制、美术、回归结果，逐条确认 checks。desktop 和 phone 的 frame 从零计，witness 填对应画面上的通关原文。变体要填真实玩法差异和各端结果。确认没有阻断项，清空 blockers，decision 才填 accept。

~~~sh
node scripts/studio.mjs confirm ../review-01 ../director.json ../ready-01
node scripts/seal.mjs check ../ready-01
~~~

通过后只输出已批准的默认单页与公开配置清单。清单绑定各组合的字节摘要，非默认档通过 kits/compose.mjs 的 configure 从同一单页生成。发布前仍要核对作品中无私人信息、原创或素材许可、宿主沙箱、链接、实机画面、手机交互和降级提示。发布只由获得授权的平台执行，保留上一版本和恢复记录。真机、外部玩家和付费生产请求均需分别取证。
