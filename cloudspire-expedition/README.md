# 云顶远征

打开 [横版射击Demo.html](outputs/横版射击Demo.html) 即可离线游玩。《云顶远征》v0.19.0「检修室交火」的美术和音频随单个 HTML 交付。更新后在原浏览器里打开同一路径可继续读取本地存档。需要换浏览器或移动游戏文件时，可先在设置中导出存档。

大厅的「开始主线」进入《云顶远征》的横版动作 RPG 战役。三章共九项固定任务，每关把合同报酬和沿途废料结成金币。补给站可购买战技、武器、装甲与研究核心，前五站每站限训两次，第六至八站各三次，余额可留到后面。装备和研究跨周目保留。出发前可选难度，回大厅可更换装备或在收藏的装甲页使用核心研究。

按左 Shift 沿移动方向闪避。躲过一次攻击可获得 15 点技能能量。趁角色头顶的金色计时条仍在，按 E 命中敌人可造成双倍基础近战伤害。三章共九处高处补给，分别提供能量、维修或弹匣补充。按 Esc 暂停并保存返回大厅。战败或中途返回后，从当前任务的部署点继续，已完成的任务、天赋和装备保留。旧版进行中的远征可以照常继续，结算后从大厅开始主线。

| 位置 | 用途 |
| --- | --- |
| [outputs](outputs/) | 正式游戏、构建清单、[快速上手](outputs/快速上手.md)与[更新记录](outputs/更新记录.md) |
| [outputs/history](outputs/history/) | 历史文档、截图和验收夹具 |
| [src](src/) | 源码。资产见 `assets/`，场景、交互反馈和音频见 `presentation/`，界面见 `ui/`，存档见 `rogue/save-v4.js` |
| [tools](tools/) | 构建、测试运行和浏览器夹具服务 |
| [work](work/) | 自动化专项检查、开发夹具和历史草稿。旧版浏览器脚本集中在 `browser-legacy/` |
| [review](review/) | [本版实机证据](review/annex-combat/)、[上一版体验诊断](outputs/云顶远征体验诊断.md)及历史验证。测试临时夹具在 `archived-fixtures/`，旧版专项的新报告在 `legacy-reports/` |

```powershell
npm run build
npm run build:check
npm run verify:engineering
node work/verify-stability-v0101.cjs
node work/verify-save-v4.cjs
node work/verify-run-flow-v4.cjs
node work/verify-campaign.cjs
node work/verify-combat-overhaul.cjs
node work/verify-quartermaster.cjs
node work/verify-audio-overhaul.cjs
```

`npm run verify` 还会运行历史专项。它会把失败保存在 `review/verify-latest.json`，并以非零状态退出。
