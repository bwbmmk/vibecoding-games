# Vibe Coding 小游戏合集

四个 AI 辅助开发的独立小游戏。点击「立即试玩」即可在浏览器里开始，下载 HTML 后也可以离线游玩。

| 游戏 | 简介 | 在线试玩 | 离线文件 | 项目说明 |
| --- | --- | --- | --- | --- |
| 云顶远征 | 横版动作射击 RPG | [立即试玩](https://bwbmmk.github.io/vibecoding-games/cloudspire-expedition/outputs/%E6%A8%AA%E7%89%88%E5%B0%84%E5%87%BBDemo.html) | [HTML](cloudspire-expedition/outputs/横版射击Demo.html) | [项目说明](cloudspire-expedition/README.md) |
| 神之殇 · 厄里昂：万家微火 | 史诗奇幻横版动作游戏 | [立即试玩](https://bwbmmk.github.io/vibecoding-games/the-demise-of-the-gods/%E7%A5%9E%E4%B9%8B%E6%AE%87.html) | [HTML](the-demise-of-the-gods/神之殇.html) | [项目说明](the-demise-of-the-gods/README.md) |
| 晴天以后 · 留一盏灯 · 漫游版 | 校园群像视觉小说 | [立即试玩](https://bwbmmk.github.io/vibecoding-games/after-the-sunshine/%E6%88%90%E5%93%81/%E7%95%99%E4%B8%80%E7%9B%8F%E7%81%AF%C2%B7%E6%BC%AB%E6%B8%B8%E7%89%88%EF%BC%88%E7%BD%91%E9%A1%B5%E7%89%88%EF%BC%89.html) | [HTML](after-the-sunshine/成品/留一盏灯·漫游版（网页版）.html) · [安卓 APK](after-the-sunshine/成品/留一盏灯·漫游版.apk) | [项目说明](after-the-sunshine/README.md) |
| 蚀线 · 自由行动 9.3 | 单人动作 FPS，可与三秒前的残影协作 | [立即试玩](https://bwbmmk.github.io/vibecoding-games/umbra-station/umbra_station.html) | [HTML](umbra-station/umbra_station.html) | [项目说明](umbra-station/README.md) |

各游戏的源码及相关文件位于对应目录。支持导出存档的游戏可在换目录前导出存档，再从新位置导入。

## 开发

- `cloudspire-expedition/` 中执行 `npm run build` 生成离线版。
- `the-demise-of-the-gods/` 中执行 `npm start` 启动开发服务，执行 `npm test` 运行单元测试。`npm run build` 生成 `神之殇.html`。
- `after-the-sunshine/` 中执行 `node v4/tools/build.mjs --out 留一盏灯-本地构建.html` 生成 HTML 至 `v4/dist/`。安卓和电脑版打包见项目说明。
