# 1.2 美术与音乐重制

2026-10-17。制作说明，不新增剧情或关卡。完整剧情蓝图另含剧透。

## 美术

采用冷青石色、象牙纸白、古金与少量暗红。背景表现被遗弃的神权建筑，角色与可交互机关保留清楚的轮廓。场景绘景与碰撞地图分离：画中的桥梁、门洞不是可站立平台；真正地面、断口、攻击预警仍由原游戏绘制。

内置 imagegen 为本游戏新生成六幅 1672×941 背景；最终文件为 `assets/art/v2/*.jpg`，逐文件来源和 SHA-256 见该目录 `manifest.json`。原始生成 PNG 留在本机生成图库，项目内 JPEG 已随离线版内嵌。以下为最终制作提示词规格归档：

共同规格：wide 16:9 premium dark-fantasy 2D side-scrolling background; handcrafted painterly engraved gouache and oil on aged paper; ancient European Gothic ruins; slate teal, antique gold, restrained dark crimson; quiet readable lower quarter with dark atmospheric mist; distant structures only; no foreground platform or obstacles, no characters, text, logo, watermark, neon, cartoon or Asian pagodas.

| 文件 | 对应内容 | 各幅提示词 |
|---|---|---|
| prologue.jpg | 序章、主菜单 | Enormous ruined aqueduct city, carved dead god face far right, hanging bridges and architectural ribs, calm dark left for title, golden cloud shafts on right, faded crimson banners. |
| district.jpg | 第一幕 | Inhabited forgotten-names quarter, slate-roof houses and small window lamps, bell tower on right, arched river bridge, winter dusk, linen awnings, fragile human warmth. |
| covenant.jpg | 第二幕 | Ocean coast and curved dead god ribs to right, shattered lighthouse, hanging bells, wind shrine on left, distant muted ochre grain terraces, cold clouds and sea foam. |
| fate.jpg | 第三幕 | Lost-memory archive cathedral canyon, worn niches and vaulted ribs, thin old-gold threads between pillars and abandoned loom, suspended bronze lamps, collapsed war memorial, indigo and muted plum. |
| dawn.jpg | 第四幕 | Royal city collapsing at night, throne palace on right, broken bronze sun mechanism, three fire streams over ruined spires, inhabited refuge on left, charcoal and muted copper. |
| finale.jpg | 第五幕 | Huge freestanding broken Nameless Gate center-right, cold void beyond doorway, dead god ruins and collapsed aqueduct valley, fractured bronze rings and gold dust, storm-white rays, mournful mortal grandeur. |

人物仍采用程序绘制，新增兜帽面腔、披风折面、衣甲分层、金属边光与铆钉，不把角色换成图片。小兵、巨像、执炬王分别增加皮革/板甲/石刻/袍服细节。石桥、路砖、木板与部分障碍增加世界坐标纹理，固定纹理词表，不逐帧创建图像或增长缓存。跑步骨架与攻击判定沿用原实现。

UI 使用本地衬线标题字、古金按钮、蚀刻边框与纸张纹理；正文保留系统字体，创作者新增字符可回退。纸纹只用于阅读面板，不覆盖战斗画面。六幅画不是 145 页故事的逐页插画，原故事 SVG 分镜与结局短片仍保留。

## 音乐与音效来源

主代理实际读取官方来源并下载；DeepSeek 根据回传证据筛选。下列曲目均来自 Scott Buckley 官方音乐库，使用 CC BY 4.0。使用条件见 [Using This Music](https://www.scottbuckley.com.au/library/using-this-music/) 与 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。所有曲目按原速截取、响度处理、首尾短淡化并转码；不是本项目原创管弦录音。原《葬火》合成动机作为载入/失败备用保留。

| 游戏段落 | 曲目与官方出处 | 原曲起点 / 片段时长 |
|---|---|---|
| 菜单、序章 | [The Long Dark](https://www.scottbuckley.com.au/library/the-long-dark/) — Scott Buckley | 45 / 90 秒 |
| 第一幕 | [Undertow](https://www.scottbuckley.com.au/library/undertow/) — Scott Buckley | 26 / 88 秒 |
| 第二幕 | [Titan](https://www.scottbuckley.com.au/library/titan/) — Scott Buckley | 32 / 90 秒 |
| 第三幕 | [Reverie](https://www.scottbuckley.com.au/library/reverie/) — Scott Buckley | 28 / 84 秒 |
| 第四幕、终幕行进 | [Juggernaut](https://www.scottbuckley.com.au/library/juggernaut/) — Scott Buckley | 20 / 82 秒 |
| Boss、终战第一阶段 | Juggernaut — Scott Buckley，同上 | 66 / 48 秒 |
| 终战第二阶段 | [Legionnaire (Original)](https://www.scottbuckley.com.au/library/legionnaire/) — Scott Buckley | 20 / 48 秒 |
| 终战第三阶段 | Legionnaire (Original) — Scott Buckley，同上 | 72 / 48 秒 |
| 结尾 | [Last and First Light](https://www.scottbuckley.com.au/library/last-and-first-light/) — Scott Buckley | 50 / 90 秒 |

视频发布者仍应在视频描述署名，例如：Music by Scott Buckley — “Juggernaut”, CC BY 4.0, https://www.scottbuckley.com.au/library/ 。列出视频实际使用曲目并注明剪辑。游戏内“操作指南 → 音乐与素材鸣谢”离线显示完整曲目和链接。

| 资源 | 作者 / 许可 | 实际用途与修改 |
|---|---|---|
| [Impact Sounds](https://kenney.nl/assets/impact-sounds) | Kenney / CC0 | 4 个原始 OGG：石击、金属、碎玻璃、布料脚步。低音量叠加于原合成音效；不替代原预警。原包 License.txt 随资源保留 |
| [Wind Whoosh Loop](https://opengameart.org/content/wind-whoosh-loop) | SketchMan3 / CC0 | 户外风声，限频、400ms 首尾循环拼接、转立体声 OGG；运行时单源循环 |
| [Beach Ocean Waves](https://opengameart.org/content/beach-ocean-waves) | jasinski，qubodup 提交 / CC0；原 Freesound 18363 | 第一段 FLAC 转 OGG，限频、400ms 首尾循环拼接；仅渡口及潮汐海域 |
| [Paper001](https://ambientcg.com/view?id=Paper001) | ambientCG / [CC0](https://docs.ambientcg.com/license/) | 1K 颜色贴图，JPEG 再编码；阅读面板纸纹 |
| [Source Han Serif SC Heavy](https://github.com/adobe-fonts/source-han-serif) | Adobe、Google / SIL OFL 1.1 | 按当前文本字符子集化并改名 Requiem Display Heavy，转 WOFF2。保留作者、许可元数据，避免使用保留名称 Source。完整许可在 assets/art/v2/OFL-SourceHanSerif.txt 及游戏鸣谢页 |

精确文件名、源文件哈希、运行时哈希与处理方法：`assets/music/score/manifest.json`。生成绘景的来源是内置 imagegen，不把它们登记为 CC0 素材。

## 播放与资源边界

音乐总线与音效总线独立；环境声跟随音效设置，战斗进一步降低环境声。管弦曲目原速播放，换曲和循环采用 1.6 秒增益交叠；快速换场最多保留新旧两个音源。解码串行，主配乐 PCM 缓存最多 4 条且 80 MiB 上限；短音效 4 条/4 MiB，环境声 2 条/16 MiB。暂停保存播放位置，关闭声音取消待加载请求；失败回退原合成配乐。

96 秒试音文件：[配乐片段试听](score-preview-1.2.mp3)。每段 12 秒，依次为序章、第一幕、第二幕、第三幕、终战三个阶段、结尾。它是选曲试听，不代表实际战斗混音。循环交叠不等于逐拍对齐的重新编曲；音量、循环听感、悲壮程度和不同耳机/手机上的预警辨识仍应人工听测，自动解码不能代替听感评价。

## 实际分工

- Astra：需求整理、美术音乐整体方案、交付前复核。
- 主代理 Sol：真实网页证据、下载/许可核对、六幅 imagegen 背景、字体/纸纹、资源剪辑转码、场景系统、离线内嵌、鸣谢、集成与验证。
- Sol 视觉工作代理：人物/Boss/前景材质绘制与相应测试。
- Sol 音频工作代理：管弦播放、场景路由、环境声、缓存与测试。
- DeepSeek 官方 API `deepseek-flash`：美术背景、音乐、音效环境、字体 UI 四条资源任务，多轮筛选与取舍。其独立 App Server 无法联网/读取本地资源，由主代理执行真实检索并回传证据；不声称 DeepSeek 亲自浏览、听音或运行本地验证。
