# 《雪烬问道》三章扩展验收

## 阶段与提交

| 阶段 | 提交 | 验收 |
| --- | --- | --- |
| 1 内部与存档 | `04f6179` | 真实打到山门后刷新，恢复至同一检查点。坏档进入第一章。 |
| 2 战斗与修行 | `040c389` | 实际完美闪避、42 点行云反击、切换镇岳印后刷新并摇铃护身。 |
| 3 地图与剧情 | `2cbfb7f`、`4293e8f` | 两路入观，支线盐纹符、潮卫、听潮使及两个故灯分支。 |
| 4 体验与验收 | `fa732e4`、`90b197f` | 潮浪与回潮视听反馈、地形裁剪、全流程与生产复验。 |

## 实测记录

- [阶段 1](evidence/campaign/stage-one.json) 与 [阶段 2](evidence/campaign/stage-two.json) 保留实际输入和检查点回归。
- [桌面前两章](evidence/campaign/release-snow.json) 从空白会话打到留灯，保存真实结局，再从该存档进入 [西线和第三章](evidence/campaign/release-west.json)。涨潮时试走西路会被挡住，降水后可过。漂流信交还盐九得到一次抵挡，最终调查澄潮镜。
- [竖屏触控与东线](evidence/campaign/release-east.json) 从合法的携灯章节结束存档开始。真实触点操作止风铃、摇杆与战斗按钮，完成完美闪避、反击、首领和澄潮镜结尾。触控复验使用 430×932 Chrome 模拟视口。
- [潮生庭重试、海潮音频及渲染比较](evidence/campaign/release-quality.json) 覆盖两段潮招耗尽气血、从听潮洞门重来及刷新续玩。NVIDIA RTX 4050 同机位从 175,262 降到 138,022 个绘制三角形，约减少 21%。
- [生产预览](evidence/campaign/release-production.json) 检查实际键盘、元素克制、三段剑击和 Web Audio 启动。浏览器记录无页面错误和外部资源请求，生产页已剔除诊断接口。

`npm test` 通过 12 项，`npm run build` 通过。开发与生产预览的地址见 [README](../README.md)。
