# Vibe Coding 小游戏合集

四个 AI 辅助开发的独立小游戏。克隆仓库或下载 ZIP 并解压，用 Chrome 或 Edge 打开对应的 HTML 即可离线游玩。

| 游戏 | 简介 | 游玩入口 | 项目说明 |
| --- | --- | --- | --- |
| 云顶远征 | 横版动作射击 RPG | [横版射击 Demo](cloudspire-expedition/outputs/横版射击Demo.html) | [项目说明](cloudspire-expedition/README.md) |
| 神之殇 · 厄里昂：万家微火 | 史诗奇幻横版动作游戏 | [神之殇](the-demise-of-the-gods/神之殇.html) | [项目说明](the-demise-of-the-gods/README.md) |
| 晴天以后 · 留一盏灯 · 漫游版 | 校园群像视觉小说 | [网页版](after-the-sunshine/成品/留一盏灯·漫游版（网页版）.html) · [安卓 APK](after-the-sunshine/成品/留一盏灯·漫游版.apk) | [项目说明](after-the-sunshine/README.md) |
| 蚀线 · UMBRA STATION | 单人战术 FPS，含战役与无尽模式 | [游戏 HTML](umbra-station/umbra_station.html) | [项目说明](umbra-station/README.md) |

各游戏的源码及相关文件位于对应目录。支持导出存档的游戏可在换目录前导出存档，再从新位置导入。

## 开发

- `cloudspire-expedition/` 中执行 `npm run build` 生成离线版。
- `the-demise-of-the-gods/` 中执行 `npm start` 启动开发服务，执行 `npm test` 运行单元测试。`npm run build` 生成 `神之殇.html`。
- `after-the-sunshine/` 中执行 `node v4/tools/build.mjs --out 留一盏灯-本地构建.html` 生成 HTML 至 `v4/dist/`。安卓和电脑版打包见项目说明。
