# 云顶远征源码

执行 `npm run build` 会把源码与 WebP 主视觉组装为可离线运行的单文件。

- `index.template.html`：完整页面壳，含 `__STYLE__` / `__SCRIPT__` 两个占位符。
- `styles.css`：冻结构建保留的大厅/通用样式；旧多代HUD段已删除。
- `ui/combat-layout.css`：唯一战斗布局样式，负责桌面侧栏、紧凑屏、触控、原生/降级全屏与旧结算浮层。
- `ui/run-screens.css`：肉鸽页面与CTA样式，替代原rogue2.js中的EX_CSS运行时注入。
- `runtime.js`：核心初始化之前安装运行错误记录、诊断和兼容服务；不写存档、不联网。
- `ui/runtime.css`：恢复页、诊断文本与降级弹窗布局。
- `ui/beautify.css`：v0.11.0「极光远征」视觉层，主要处理绘制属性（玻璃面板、金色描边、稀有度配色、HUD 层级、动效与 reduced-motion），不改变既有布局结构和 DOM。
- `ui/expedition.css`：云港主视觉、任务信息和闪避反馈的界面样式。
- `assets/cloudport.webp`：大厅主视觉，在构建时内嵌。
- `presentation/`：原创 Web Audio 配乐与音效、Canvas 场景和战斗反馈。
- `combat-context.js`：reset前的地形/幕/Boss/难度/seed输入；统一敌人、技能与压力参数。
- `game.js`：从冻结构建抽取的旧核心；存档读写、归一化与启动已移出，其余旧覆盖链仍待清理。
- `rogue2.js`：主线任务部署与战斗接线，并兼容旧远征的路线和成长流程。
- `rogue/run.js`：版本化种子计划、每幕候选池与六次路线选择、新局创建；v1生成契约冻结。
- `rogue/rewards.js`：唯一边界流程 owner；完成关卡、奖励、武器、商店、路线的候选提交与重试。
- `ui/run-screens.js`：`exRenderPending`只读绘制已保存候选，`exResumeRunPhase`明确分派进场/待结算。
- `rogue/save-v4.js`：唯一存档 owner；纯迁移、校验、原文保护、候选提交、恢复与关卡边界快照。
- `boot.js`：所有定义加载后，唯一一次启动读档。
- `../tools/extract-current.mjs`：只向新的快照目录抽取；目标含源码时拒绝覆盖，避免把已合并的rogue2再次拼接。
- `../tools/build.mjs`：按`build.config.json`的固定顺序拼装单文件，输出内容哈希、最终文件哈希和源文件清单。

构建：

```bash
node tools/build.mjs
npm run build:check
npm run verify:engineering
npm run verify
```

默认构建时间来自已提交的`build.config.json`发布输入，支持`--timestamp <ISO>`或`SOURCE_DATE_EPOCH`覆盖；不是每次写入墙钟时间。同一源码与发布输入可逐字重建。HTML注释的12位哈希是**不含注释的内容哈希**，完整最终文件SHA256见旁边的`.build.json`。

`npm run build:check`检查完整产物。冻结v0.10快照和逐字抽取在`review/phase0-baseline-v010`；工程测试分别检查冻结原文还原和当前构建模块和资源一致。重构后模块相互依赖，不再支持 core-only 产物。

v0.13.0 历史验证为 53/78，通过的新增专项覆盖闪避、补给和音频。25 项失败在 v0.12.0 基线已存在。`npm run verify`同时运行工程测试和全部历史测试，即使工程测试失败也收集历史结果；任何未解决失败均返回非零，不把旧失败自动豁免为通过。完整stdout、stderr、耗时、脚本及产物哈希写入`review/verify-latest.json`。后续玩法迁移需要替换旧假设的断言，同时保留有效覆盖。

注意：`work/_game.js` 是 2026-10-24 的旧抽取件，不再是当前源码；行号请以 `src/game.js` 为准。

存档专项：`node work/verify-save-v4.cjs`；边界流程：`node work/verify-run-flow-v4.cjs`。已覆盖19组存档、10组待选流程、24种副武器专项；完整schema、死亡/放弃交叉与其它工程债继续处理。浏览器夹具：`node tools/serve-save-fixtures.mjs`，访问独立本机8811端口；按钮备份该测试端口主档后写合成夹具，含仅结算写失败的测试控件，均不打包到交付HTML。受控通过不等于自然难度通关或真人试玩完成。
