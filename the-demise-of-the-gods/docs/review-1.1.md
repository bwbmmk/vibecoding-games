# 1.1 · 难度、设置与玩家备份

2026-10-17。用户选择后续建议中的 3 / 4：难度选择，以及设置持久化与存档备份。剧情、美术和标准难度攻击表沿用 1.0。

## 已交付

- 标准：原有数值。剧情：全程动作模拟 85%，额外两格余火；保留完整机关、Boss 与三结局。计时为模拟时间，难度切换下次重试 / 继续 / 进入生效。
- 设置：音乐与音效音量、静音、减动态、跳 / 滑 / 左 / 右 / 交互 / 暂停 / 手记 / 静音改键，冲突拒绝及恢复默认。Esc 与菜单阅读导航固定。
- 玩家 JSON：保存检查点、通关收集、手记和设置；1 MiB UTF-8 输入上限，明确格式版本、关卡和收集 ID 校验。未知版本 / ID 整档拒绝，扩展字段不执行、不注入界面、不写任意存储键。
- 导入预览与确认分离，预览后存档变化会拒绝旧预览；确认前发起旧档下载。完整玩家数据仅用一个容器键提交，旧键不删除，后续容器优先；写入失败不部分替换。浏览器是否实际保存了下载文件需玩家查看下载目录，代码只报告发起下载。
- 正常保存被禁止时保留本次会话数据，明确提示未持久保存，可导出 JSON。现有存档损坏时，先下载原始玩家数据的诊断备份，再允许有效完整备份恢复；旧版仅检查点备份不能与损坏现档安全合并时会拒绝。创作者文字 / 四心调参使用独立通道。

## 验证

- 总计 208 项 Node 测试通过，其中本轮新增 15 项，包括剧情模式六段路线 / 三结局 / 四场练习可达、标准时间步不变、旧四格档、备份往返、旧手记过滤、配额 / 权限失败、坏档与未知版本拒绝，以及损坏现档的完整备份恢复。
- 45 项浏览器设置专项通过（无页面异常）：真实刷新恢复设置、真实按钮和键盘输入、难度延后、导入预览 / 取消 / 过期 / 写失败 / 成功、创作者隔离；脚本 `tools/verify-player-settings.mjs`。
- 原主流程 595 项断言通过（无页面异常），使用 `tools/verify-chapter.mjs`，仍覆盖五幕 / 三结局 / 四练习 / 创作者。自动策略反映可达性，不代表真人无伤或首次体验。
- 小窗截图：[设置](screenshots/player-settings-small.png)、[备份预览](screenshots/player-import-small.png)。两张截图已由主代理查看。

## 参考与取舍

DeepSeek 官方 API `deepseek-flash`（V4.1 Flash）经 Broker `deepseek_resources` 的两个独立 worker 负责检索方向与证据筛选；主代理实际打开官方页面后回传同 worker。没有新增下载的第三方图像或音乐。

- [XAG107 Input](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/107)：可调速度增加操作时间、改键后更新提示。85% / +2 是本项目设计数值。
- [XAG108 Difficulty](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/108)：提供不同难度完成游戏。本项目保留两档与全部结局；战斗内延后应用是项目取舍，并不宣称完整 XAG 符合。
- [MDN localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage)：存储随 origin / protocol，file URL 行为不保证跨路径；策略可阻止访问。
- [MDN setItem](https://developer.mozilla.org/en-US/docs/Web/API/Storage/setItem)、[配额与驱逐](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)：写入须处理配额失败；本项目 1 MiB 是输入上限，不是浏览器配额保证。
- [WHATWG Web storage](https://html.spec.whatwg.org/multipage/webstorage.html#dom-storage-setitem)：不可存储时在修改 map 前抛错；不提供跨窗口锁。本项目用单次容器写入避免跨键部分导入，不声称跨标签事务。
- [MDN storage event](https://developer.mozilla.org/en-US/docs/Web/API/Window/storage_event)：通知其他同源窗口，本窗口不会收到；本项目确认时比较实际快照，游玩时建议只开一个写档窗口。
- [MDN Blob.text](https://developer.mozilla.org/en-US/docs/Web/API/Blob/text)：读取 UTF-8 文本。文件大小及解析后字节上限均检查。

实际分工：主代理 Sol 实现 / 验证 / 沟通，原 Astra 协调代理规划并做最后检查；两个 DeepSeek worker 做资料策略、官方证据筛选与交互审查。没有将 Broker 连通测试冒充资源检索。

复查修正：Astra 报告的坏现档阻塞恢复与对话翻页提示映射问题均已修复并补入口验证；按钮空格保留原生激活，Ctrl / Alt / 系统组合键不录入动作。DeepSeek 的候选问题逐条对照完整源码核实，已撤回片段缺失导致的误报，最终采用场景化难度提示、失败写入 / 指纹变化验证。Broker worker 无本机读取权限，源码核对部分由主代理传递最小相关片段，未声称其直接运行过浏览器。

最终复查：原 Astra 协调代理已核对修复差异及 595 / 45 两份浏览器报告，确认坏档恢复与对话提示问题闭环，无待修阻断项；208 项 Node 结果依据主代理实测。主代理完成离线构建、git diff --check 与本地预览 HTTP 200 / BUILD 1.1.0 确认。
