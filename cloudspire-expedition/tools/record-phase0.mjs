import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const root=path.resolve(import.meta.dirname,'..'),out=path.join(root,'outputs');
const manifest=JSON.parse(fs.readFileSync(path.join(out,'横版射击Demo.html.build.json'),'utf8'));
const report=JSON.parse(fs.readFileSync(path.join(root,'review/phase0-npm-verify.json'),'utf8'));
if(!report.engineering.ok||report.newFailures.length||report.removedChecks.length||report.artifactChanges.length)throw Error('Engineering/baseline gate failed');
const entry=`

## 2026-10-27 · 新肉鸽计划 · Phase 0 工程首批

目标已切换为3幕9关、临时构筑、三币和Save v4，取代旧永久逐关强化/9级改装方向。发现目录已有v0.10源码与肉鸽层，本次继承现状，不把其既有玩法算作本轮实现，也没有改动game.js/styles.css/rogue2.js。当前只验收工程首批，不代表整个Phase 0或新玩法完成。

冻结现有544848字节HTML，原UTF8快照逐字抽取/还原；抽取器拒绝覆盖现有源码。构建按配置固定模块顺序，固定发布时间输入可复现，区分不含注释的内容SHA与最终文件SHA；build:check校验完整生产文件。新Git本地基线纳入必要源码/历史测试/夹具；提交信息见phase0-git.json。

工程10/10；真实npm全量${report.passed}/${report.total}，21项既有失败保留、0新增失败、0移除，不豁免或隐藏，npm verify仍返回非零。浏览器真实开始/暂停/设置/恢复无error/warn；不代替9关自然通关、4K/移动矩阵或真人试玩。

AI实际贡献：Sol负责现状审计、构建/抽取保护/完整测试记录、10专项、浏览器、Git与交付；Astra规划，独立10专项及生产校验、指出并复核build:check/一键收集/产物变更先留证问题；其它Sol子代理与DeepSeek本轮未调用。

后续：逐项处理21个失败（含旧规则冲突、DOM夹具和待诊断问题），审计现有v4迁移/损坏档出口及HUD/移动CTA，再推进模块原地清理与RUN机制验收。重掷研究上限、挑战解锁条件有文档冲突，已异步询问；不影响本轮工程工作。
`;
const failed=report.results.filter(r=>!r.ok).map(r=>'- '+r.file).join('\n');
const body=`# 新肉鸽计划：Phase 0 工程首批验收\n\n${entry}\n\n命令：\n\n\`\`\`text\nnpm run build\nnpm run build:check\nnpm run verify:engineering\nnpm run verify\n\`\`\`\n\n构建${manifest.bytes}字节。内容SHA256：${manifest.contentSha256}；最终文件SHA256：${manifest.artifactSha256}。固定时间是版本输入，不是本次墙钟时间。\n\n完整日志：review/phase0-npm-verify.json；冻结文件：review/phase0-baseline-v010/original.html。原v0.10的三幕、存档、音频等代码是接续已有工作，本轮未新增玩法。旧builder保留作历史，本轮构建不调用它。\n\n未解决的21个历史测试（不统一归类为过期，逐项待查）：\n\n${failed}\n\n当前浏览器仍有旧12关航线、关卡选择、旧暂停文案；src/game.js仍包含旧肉鸽包装链，src/rogue2.js仍是覆盖层。它们是后续明确工作，不因工程通过而视作完成。\n`;
const docs=['更新记录.md','验证记录.md','操作指南.md','试玩说明.md','迭代优化记录.md','评测整改记录.md'];
for(const name of docs){const p=path.join(out,name);if(fs.readFileSync(p,'utf8').includes('新肉鸽计划 · Phase 0 工程首批'))throw Error('already recorded '+name);}
fs.writeFileSync(path.join(out,'工程地基验收-20261027.md'),body);
for(const name of docs)fs.appendFileSync(path.join(out,name),entry);
const matrix=path.join(out,'肉鸽目标验收.md');fs.writeFileSync(matrix,'# 当前目标：三幕九关单局肉鸽 · 2026-10-27\n\n当前以goal-objective.md的新计划为准；旧永久强化/9级改造不再作为当前成功标准。工程首批已完成源码冻结、可复现构建、Git基线与透明测试记录；Phase 0其余项及Phase 1–4仍需逐项按现有代码/实机验收，不能套用旧22轮结论。\n\n详见[工程地基验收-20261027.md](工程地基验收-20261027.md)。\n\n## 以下为旧目标历史，不代表当前目标已完成\n\n'+fs.readFileSync(matrix,'utf8'));
const mirror='C:/Users/MR/Documents/Codex/2026-10-14/new-chat-4/outputs';
const files=['横版射击Demo.html','横版射击Demo.html.build.json','工程地基验收-20261027.md','phase0-v010-browser.png','肉鸽目标验收.md',...docs];
for(const file of files){const a=path.join(out,file),b=path.join(mirror,file);fs.copyFileSync(a,b);const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');if(hash(a)!==hash(b))throw Error('mirror mismatch '+file)}
console.log(files.length+' files mirrored; SHA256 equal');
