# 101 暖手炉复审 · 第 19 轮

**主流程通过。移除后的顶部提示和进阶预演说明未通过。** 现在能从原片的 3/5 加进阶、保留首幕带路人、主动附上团队接力点，再由朋友关掉进阶回到原处。双方都不需要重玩前三幕。移除后导出的新文件确实从头开始。

## 最影响交接的两处问题

1. **分享提示冲突，可稳定复现。** 在[指定工作台](http://127.0.0.1:47361/studio/forge/?mix=eyJ2IjoxLCJwIjoiY2xpcC0xMDEiLCJyIjp7InZlcnNpb24iOjEsImlkcyI6WyJCMiIsIlNLWSIsIkc3Il0sIm9wdGlvbnMiOnsic2VlZCI6MSwidGFyZ2V0Ijo1LCJkaWZmaWN1bHR5Ijoibm9ybWFsIiwicGlja3MiOlsic3Rvcnkuc3dlZXAiLG51bGwsbnVsbF19fX0#step1-bbc46ec4-7cb7f07b-EAQAFIAEABSABAAUCAQAFIAEABSABAAUEAQAFIAEAEqABAAU)顶端点「导出分享版」，在试玩区点「移除」，再看分享按钮。上方仍说“已附接力点，朋友能直接接手”，下方已说“接力点已移除，分享版会从头开始”。[原版同屏截图](32-contradiction.jpg)，[进阶版移除后](13-removed.jpg)也有[同样的顶部提示](14-stale.jpg)。再下载才更新。[移除前的文件](original/zaochang-remix-story-4a553c11.html)从 3/5 接手，[移除后](original/zaochang-remix-story-7fe9f12f.html)实测 [0/5](33-removed-new.jpg)。建议移除时同步切换为「本次分享从头开始」，把上一次下载的提示标成历史消息。按钮旁应在下载前显示起点。
2. **进阶预演不能解释为什么同样送达却没完成。** [普通局](04-preview-b.jpg)与[进阶局](06-preview-rule.jpg)都只说明小砚能进港、再确认才收下结局。实际[确认前](18-before-confirm.jpg)画面各 4 心，下方标出“已确认”各 3 心，仍可改口。[确认后](19-after-confirm.jpg)才显示各 4 心、5/5、首尾相同、进阶未达成。数值阶段已可区分，预演仍缺规则后果。建议看过结果后加一句“按这条路收下结局会送达，但首尾都是小砚，接力未完成”。不要在选择前替朋友作答。

## 主流程复验

- 从 `.local/p19/check-clip-101.html` 点[这一步怎么选](01-clip.jpg)，两路看完再点「从这一步亲自玩」，仍在 3/5。工作台实按，先暖阿柚再选小砚引航会[缺油停船](07-desk-b.jpg)，先暖小砚再引航会[余油 1 送达](08-desk-a.jpg)。预演结果与实按吻合。团队弹窗 [A 在左却对应画面右选项](02-order.jpg)，自录[弹窗 A 则对应左](26-alt-preview.jpg)。复验按人名，不按字母。
- 只开「接力送信」，点「用原选择试新规则」。[工作台](09-desk-restored.jpg)和[离线版](05-applied.jpg)均恢复到桂花香、3/5、柚 4 油 1 砚 2、首幕小砚。此时未附上。[主动附上](11-explicit.jpg)后，下载[进阶接力版](desk/zaochang-remix-story-22fd50bd.html)，[新环境收到 3/5](17-friend.jpg)。每个方向按一次，再确认两次。右、右进阶失败，回到接力点改按右、左则[进阶完成](20-switch-wins.jpg)。
- 朋友只取消进阶，回试玩区点「用原选择试新规则」，[首幕和题面保留](21-disabled.jpg)。此时右、右[普通局完成](22-off-win.jpg)。明确附上后[朋友的普通版](friend/zaochang-remix-story-ab859253.html)重新打开仍为 [3/5](30-off-export.jpg)。
- **同分反例通过。** 另从头自录左、左、左，在暖手炉前「留给朋友这一步」。打开[自录件](friend/zaochang-remix-story-582dbefd.html)，同样只开进阶并复演。虽然仍是 3/5、4 心 1 油 2 心，[星图近路、首幕阿柚](27-alt-replay.jpg)被保留，右、右[进阶成功](28-alt-win.jpg)。区分了同分不同来路。

## 转交边界

| 实际下载路径 | 新环境起点 |
| --- | --- |
| 进阶复演，未附上就从[工作台](desk/zaochang-remix-story-0a743aeb.html)或[离线页](incoming/zaochang-remix-story-0a743aeb.html)下载 | 0/5，与[移除后](removed/zaochang-remix-story-0a743aeb.html)文件 SHA-256 相同 |
| 明确附上团队步骤，[离线导出接力版](incoming/zaochang-remix-story-22fd50bd.html)与工作台分享版 | 3/5，两份 SHA-256 相同 |
| 朋友[收到后直接下载](friend/zaochang-remix-story-255bf244.html)或[关进阶并移除后下载](friend/zaochang-remix-story-afca156d.html) | 均 0/5 |
| 收到自录件[直接下载](other/zaochang-remix-story-7fe9f12f.html)或[改规则复演后下载](other/zaochang-remix-story-255bf244.html) | 均 [0/5](29-alt-clean.jpg)，复演时没有附上团队步骤的按钮 |

原工作台链接自带团队步骤，首次导出就带 3/5。收到 HTML 后直接下载不自动带出进度。以上只证明所测文件的可见起点，未审计内部字段。Chrome 159 独立上下文，390×844 模拟触屏，冲突图扩高到 1220。只从指定本机链接和离线 HTML 操作，未读实现、未注入状态。内部演练，未测真人意见。原工作台为动态页面，[文件指纹](SHA256.txt)仅固定输入 HTML、下载件和截图。
