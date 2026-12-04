# dsh-plugin-dayflow

[![CI](https://github.com/tailong-wu/dsh-plugin-dayflow/actions/workflows/ci.yml/badge.svg)](https://github.com/tailong-wu/dsh-plugin-dayflow/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%E2%89%A522.5-brightgreen.svg)](https://nodejs.org)

[English](README.md) | 中文

> 深入参考文档为英文，下文链接指向 `docs/` 目录下的对应页面。

把你的屏幕活动时间线变成 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（`dsh`）的个人工作记忆。`dsh-plugin-dayflow` 提供 23 个原生工具、8 个技能、5 条斜杠命令、预算化记忆上下文，以及一个右侧栏 Web 面板——既可以通过内置的 macOS 原生录屏与自有 SQLite 日志**独立运行**，也可以对接开源 Mac 应用 [Dayflow](https://github.com/JerryZLiu/Dayflow)。除非你显式开启云端分析，数据绝不离开这台 Mac；且所有模型调用均严格保持纯文本。

> “我今天做了什么？” · “这周屏幕时间都去哪了？” · “帮我写今天的 standup。” · “你还记得我一般怎样安排一周吗？”

![dsh Web GUI 中的 Dayflow 面板：月历圆环、带悬停卡片的周泳道，以及展开的一天](docs/demo.zh.gif)

> **当前状态（`v0.15.0`）：** 最新 GitHub Release（`938` 个测试通过、schema `v10`、`29` 条面板路由）。目前请从源码检出安装——npm 正式发布将在完成面向 `1.0.0` 的 7 天[真实一周验证](docs/REAL_WEEK.md)后执行。原生采集与分析授权默认均处于**关闭状态**（`capture.enabled: false`、`analysis.consent: 'none'`）。变更记录与规划见 [CHANGELOG.md](CHANGELOG.md) · [docs/ROADMAP.md](docs/ROADMAP.md)。

## 两种运行方式

| 模式 | 配置 | 工作方式 |
| --- | --- | --- |
| **原生独立运行** *（直接取代 Dayflow）* | `source: owned` + `capture.enabled: true` | 在 macOS 上通过 `ScreenCaptureKit` 录制本机分段 MP4 视频并提取去重 JPEG 帧，将活动窗口分析写入 `$DSH_HOME/dayflow/journal.sqlite`，自动执行每日/每周收盘。无需安装 Dayflow.app。 |
| **Dayflow 伴侣模式** *（已有数据库时的默认）* | `source: dayflow` | 以严格只读方式（`PRAGMA query_only`）读取 Dayflow 的 `chunks.sqlite`；开启 Dayflow 的 **Allow edits** 开关后，通过本地 Unix socket（`agent.sock`）执行卡片编辑。 |

已经在用 Dayflow？首次打开 Web 面板时点击引导卡片中的**导入历史并切换**（或调用 `journal_import`），即可一键将既有时间线幂等导入插件自有日志、切换至 `source: owned` 并开启原生采集 → [docs/MIGRATION.md](docs/MIGRATION.md)。

## 数据边界（它是什么，不是什么）

时间线**只记录屏幕活动**：前台是哪个应用或网站、窗口标题是什么、持续了多久。

- **不感知屏幕之外的世界**：没有位置、日历、麦克风、摄像头或在场数据。它不知道你人在哪里、和谁在一起，也不知道 Mac 锁屏或合盖期间发生了什么——系统提示词要求模型如实说明“无法回答”，绝不猜测。
- **静默不等于休息**：无屏幕活动的时段记为 `Idle`，仅代表*未采集到屏幕画面*，不等同于休息、开会或离开。某天没有卡片，既可能是开了一天线下会、整天未用电脑，也可能是录屏仍在等待分析。
- **按凌晨 04:00 切分一天**：一天定义为本机时区的 **04:00 至次日 04:00**，使熬夜收尾的工作归入当天。时长统计仅计算已记录的屏幕活动，并自动排除 `System` 分类。

## 核心能力

- **23 个 Agent 工具**（`edits: false` 时为 `17` 个）：12 个只读查询工具，配合 `journal_import`、`journal_review`、`journal_task`、`journal_memory`、`journal_reflection` 及 6 个受控编辑工具 → [docs/TOOLS.md](docs/TOOLS.md)。
- **8 个内置技能**：`dayflow`、`onboarding`、`standup`、`weekly-review`、`review-queue`、`long-task`、`memory`、`reflection`。
- **5 条斜杠命令**：3 条无需经过模型回合的快速记录命令（`/dayflow-task`、`/dayflow-remember`、`/dayflow-reflect`），以及 2 条手动触发命令（`/dayflow-analyze`、`/dayflow-run-close`）→ [docs/QUICK_CAPTURE.md](docs/QUICK_CAPTURE.md)。
- **预算化记忆上下文**：活跃长任务与近期有效记忆会自动注入系统提示词，严格限制在 1,000 字节以内并带 60 秒缓存；无有效内容时零注入。
- **可选四视图 Web 面板**：单头部按钮、单右侧栏标签页内集成 **月历**、**周泳道**、**洞察（Journal insights）** 与 **设置（Settings）** 四个视图，支持下钻查看**单日详情**、卡片内联编辑、**Quick look（快速回看）** 本机视频/帧播放，以及磁盘 **Storage（存储）** 清理 → [docs/PANEL.md](docs/PANEL.md)。
- **原生录屏、纯文本分析与定时收盘**：本机 H.264 分段录像与截图、受授权门禁保护的纯文本分析（支持宿主模型路由或直连 OpenAI 兼容 API）、每日 `04:00` 日报/洞察收盘，以及每周一记忆健康检查与周报汇总 → [docs/NATIVE_CAPTURE.md](docs/NATIVE_CAPTURE.md)。
- **零额外运行时依赖**：SQLite 来自 Node 内置 `node:sqlite`；macOS 采集来自按需懒编译的内置 Swift helper；`@deepseek-ai/*` 均由宿主提供。

## 环境要求

| 要求 | 说明 |
| --- | --- |
| **macOS** | 原生采集依赖 macOS `ScreenCaptureKit`；Dayflow 应用数据位于 `~/Library/Application Support/Dayflow`。 |
| **Node.js ≥ 22.5** | Node 22.13+ 与 23.4+（含 24）原生开箱支持 `node:sqlite`；Node 22.5–22.12 与 23.0–23.3 需附带 `--experimental-sqlite`。 |
| **`dsh` ≥ 0.2.0-rc.2** | 兼容 `0.2.0-rc.2`、`0.2.1-rc.2` 与 `0.2.2-rc.5`（当前构建与测试基于 `0.2.2-rc.5`）。仅执行 `dsh plugin add` 时需要 `pnpm`。 |
| **[Dayflow](https://dayflow.so)** *（可选）* | 仅在 `source: dayflow` 模式或首次导入历史记录时需要。开启 `allowInstall: true` 后，经你确认可由 Agent 执行 `brew install --cask dayflow`。 |

## 安装

包尚未发布至 npm registry，当前请从本地源码构建安装（发布后可直接执行 `dsh plugin --profile web add dsh-plugin-dayflow`）。

### 从源码安装（Web CLI）

克隆并构建仓库，然后软链接至 `web` profile：

```sh
git clone https://github.com/tailong-wu/dsh-plugin-dayflow.git
cd dsh-plugin-dayflow
npm install && npm run build

mkdir -p ~/.dsh/profiles/web/node_modules
ln -sfn "$PWD" ~/.dsh/profiles/web/node_modules/dsh-plugin-dayflow
```

在 `~/.dsh/profiles/web/package.json` 的 `dsh.profile.bundles` 中加入 `"dsh-plugin-dayflow"`。开启 HMR 的 profile 会自动重载，否则重启 `dsh web`。拉取新代码后重新执行 `npm run build`；卸载时删除软链接与 bundles 条目即可。

### Desktop 桌面端

DSH 桌面应用使用独立的 `desktop` profile。将构建好的目录链接进桌面 profile 并修改配置后，退出并重开客户端：

```sh
mkdir -p ~/.dsh/profiles/desktop/node_modules
ln -sfn "$PWD" ~/.dsh/profiles/desktop/node_modules/dsh-plugin-dayflow
```

在 `~/.dsh/profiles/desktop/package.json` 的 `dependencies` 中加入 `"dsh-plugin-dayflow": "link:<路径>"`，并在 `dsh.profile.bundles` 中加入 `"dsh-plugin-dayflow"`。

### 首次运行引导

点击对话头部的 **Dayflow** 按钮打开面板。在全新环境或尚未迁移的 Dayflow 环境上，面板会自动展示首次设置卡片：

1. **授予屏幕录制权限并开启采集**（提供跳转 macOS 系统设置的快捷链接），或一键**导入 Dayflow 历史记录并切换为自有日志**。
2. **开启纯文本分析**：可直接使用宿主默认模型，或在 **Settings** 视图中配置直连的 OpenAI 兼容供应商接口。

Dayflow 伴侣模式的引导细节见 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#setting-dayflow-up)。

## 快速开始

直接在对话中提问：

```text
我今天完成了什么？
这周屏幕时间都花在哪了？
把昨天的记录整理成 standup。
你还记得我一般怎样安排一周吗？
```

或使用斜杠命令直接记录与触发（前三条直接写入自有日志，不消耗模型回合）：

```text
/dayflow-task 完成 v1.0 发布检查清单
/dayflow-remember 深度编码尽量安排在上午
/dayflow-reflect 今天数据迁移很顺利，下午专注度还可以再紧凑些
/dayflow-analyze
/dayflow-run-close
```

## Web 面板

面板入口为对话头部的单个 **Dayflow** 按钮（窄窗口下自动收起为图标），在右侧栏打开单一标签页，由 29 条宿主 Fetch 路由（31 个 HTTP 方法条目）提供支撑。不打开不加载；设置 `panel: false` 可彻底隐藏入口。

![dsh 右侧栏中的 Dayflow 月历](docs/panel.zh.png)

- **月历与周泳道**：月视图绘制分类占比圆环，周视图展示自动避让重叠的时段泳道，并标记当日目标（day goal）与回顾评分。视觉状态严格区分：未采集日期为淡点线、已采集但无活动卡片为浅色素轨、分析排队中呈琥珀色脉冲、已有记录才绘制彩色弧段，绝不把缺失数据伪装成零活动。
- **单日详情与 Quick look（快速回看）**：点击任意日期进入时间线详情，支持设定当日目标、内联修改卡片标题/分类或确认删除。每张卡片均带有播放按钮，可按顺序流式回看对应时段的本机视频（`owned` 模式优先播放插件原生 MP4，`dayflow` 模式优先播放 Dayflow 片段），无视频覆盖时以 1 秒间隔播放采集帧——全程本机只读。
- **Journal insights（洞察）与存储管理**：汇总进行中的长任务（含停滞提示、最近 14 天历史扫描关联与解绑）、待决回顾队列（面板内直接决定，无需调用模型）、带日期的记忆声明、反思记录、可展开阅读的日/周 **briefs**（含周报记忆健康摘要），以及采集、分析与定时收盘三条状态行。底部可折叠的 **Storage** 面板统计原生帧与录像占用，支持二次确认后按需清理过期或全部媒体文件，且不破坏日志卡片。
- **Settings（设置）**：可视化编辑 `source`、`capture`（含视频录制开关、分段时长、帧率与保留天数）、`analysis`（授权级别、宿主模型列表或**直连供应商 endpoint** 预设与先测后存）、`automation` 及面板开关，通过宿主配置编辑器安全落盘。

![面板中展开的一天](docs/day.zh.png)

> 所有演示截图与 GIF 均由 `scripts/demo/` 基于脱敏后的真实一周时间线自动渲染生成 → [docs/PANEL.md](docs/PANEL.md) · [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#demo-recordings)。

## 自有日志、记忆与洞察

除只读对接 Dayflow 外，插件在 `$DSH_HOME/dayflow/journal.sqlite` 维护一套可移植的自有 SQLite 日志（schema `v10`）：

- **人在回路的回顾队列**：提炼总结（distillation）、重复低效循环（loop）、改进建议与任务/记忆提案均先进入待审队列，由你在面板中或通过 `journal_review` 决定采纳、拒绝或延后。
- **长任务与历史证据关联**：按日追踪跨天任务进度与停滞状态，提供可解释的关联推荐；14 天历史扫描会先预览匹配日期，仅绑定你确认的记录，并随时支持解绑。
- **带日期的记忆与反思**：记忆声明保留时间戳与更替链（supersede），不静默覆盖旧结论；日/周反思随时可查，并配合 1,000 字节上限的提示词快照让 Agent 跨会话保持上下文。

存储结构与写入路径详见 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)。

## 原生采集、纯文本分析与自动化

当开启 `capture.enabled: true` 时，插件在 macOS 本机运行完整的采集与洞察流水线：

1. **屏幕录制与截图采集（`src/capture/`）**：长驻的 `ScreenCaptureKit` + `AVAssetWriter` Swift helper（按源码摘要懒编译缓存）将主显示器录制为分段 H.264 `.mp4`（保存在 `$DSH_HOME/dayflow/videos/<day>/`），同时从同一条视频流提取去重 JPEG 帧（`9×8` dHash，保存在 `$DSH_HOME/dayflow/frames/`）。手动暂停（`SIGUSR1`/`SIGUSR2`）、空闲超时、锁屏/休眠及 `capture.pauseApps` 应用黑名单门禁**在 helper 进程内每秒执行**，触发门禁时立即封口当前视频分段，不落盘任何画面。设 `capture.videoEnabled: false` 或环境不支持录制时自动平滑回退至纯帧采集。
2. **纯文本窗口分析（`src/analyse/`）**：当 `analysis.enabled: true` 且 `analysis.consent` 设为 `'cloud'` 或 `'local'` 时，后台 worker 按时间窗口（默认每 `5` 分钟）聚合帧记录，**仅提取纯文本元数据**（前台应用名、窗口标题与帧哈希，绝不含图像像素或视频）交由模型生成幂等的 `activities` 与 `observations`。支持两种模型路由方式：
   - **直连 OpenAI 兼容接口**（`analysis.endpoint`）：内置 **DeepSeek**、**智谱 GLM**、**Kimi**、**OpenRouter** 及自定义预设，API Key 独立存入 DSH 凭据库（`DAYFLOW_ANALYSIS_API_KEY`），保存前自动发送 1-token 连通性探测。
   - **宿主模型服务**：通过 `ctx.llm` 调用 `analysis.models` 具名模型列表（`1–8` 项）或 `analysis.provider` / `analysis.model` 组合 → [docs/PROVIDERS.md](docs/PROVIDERS.md)。
   内置每日调用次数上限与调用后硬性 Token 预算门禁（`dailyTokenBudget`）；因配置暂缺导致的跳过窗口在配置就绪后会自动在今明两天窗口内重放，并在 `04:00` 跨日后自动补跑一次昨日收尾（day tail）。
3. **每日与每周自动收盘（`src/automation/`、`src/briefs/`）**：随分析栈挂载（`automation.enabled: true`）。每天在 `automation.dailyAt`（默认 `04:00`）收盘前一日，写入 standup 摘要、当日反思、最多 3 条回顾提案、持久记忆声明及匹配的任务 session；每周在 `automation.weeklyOn`（默认周一）先执行只读 **memory lint（记忆健康检查）**，再生成附带记忆健康摘要的周报 brief。错过的收盘会在 `automation.catchUpDays`（默认 `2` 天）窗口内幂等补跑。

在不触碰真实数据的前提下做本机冒烟验证：

```sh
npm run native:smoke         # 仅检测录屏权限、帧抓取与尺寸（不落盘任何数据）
npm run native:engine-smoke  # 使用临时目录与临时日志验证完整采集引擎
```

实现细节与授权设计见 [docs/NATIVE_CAPTURE.md](docs/NATIVE_CAPTURE.md) · [docs/NATIVE_PORT.md](docs/NATIVE_PORT.md)。

## 配置示例

在 profile patch 的 `dayflow` 条目下按需覆盖（完整默认值见 [`cordis.patch.yml`](cordis.patch.yml)）：

```yaml
- id: dayflow
  config:
    source: dayflow            # 'dayflow' 或 'owned'（开启采集且无 Dayflow 库时自动选 owned）
    journalPath: ''            # 默认：$DSH_HOME/dayflow/journal.sqlite
    edits: true                # 注册 6 个活动编辑工具
    skills: true               # 注册 8 个内置技能
    panel: true                # 启用 Web 右侧栏面板与头部入口
    icons: true                # 抓取站点 favicon（除可选分析外唯一的联网请求）
    memoryContext: true        # 向系统提示词注入预算化的长任务与记忆上下文
    allowInstall: false        # 注册 dayflow_install_dayflow（会改动本机软件）
    searchLimit: 50            # 单次 dayflow_search 最大返回条数（1–200）
    capture:
      enabled: false           # 原生采集总开关（默认关闭）
      videoEnabled: true       # 采集开启时同步录制本机分段 mp4（默认开启）
      videoSegmentSeconds: 60  # 单段视频时长（10–600 秒）
      videoFps: 2              # 视频帧率（1–15 fps）
      videoKeepDays: 7         # 视频保留天数（0–90，0 表示关闭自动清理）
    analysis:
      consent: cloud           # 'none'（默认，拦截全部模型调用）| 'local' | 'cloud'
      endpoint:                # 可选：直连 OpenAI 兼容接口（优先级高于宿主模型路由）
        baseUrl: https://api.deepseek.com
        model: deepseek-chat
        label: DeepSeek        # 可选显示名；API Key 存于宿主凭据库
      models:                  # 可选：具名宿主模型路由列表（1–8 项）
        - id: flash
          provider: deepseek
          model: deepseek-flash
          label: DeepSeek Flash
      model: flash             # models 非空时指定生效的条目 id
```

当 `databasePath` 为空时，环境变量 `DAYFLOW_DB` 可覆盖默认 Dayflow 数据库路径。清除 `analysis.endpoint` 后会自动回退至 `analysis.models` 或 `analysis.provider` / `analysis.model`。完整键表与供应商配置见 [docs/CONFIGURATION.md](docs/CONFIGURATION.md) · [docs/PROVIDERS.md](docs/PROVIDERS.md)。

## 隐私与安全

- **默认完全静默且留在本机**：原生采集（`capture.enabled: false`）与分析授权（`analysis.consent: 'none'`）默认均关闭；Dayflow 数据库始终以只读模式打开。
- **严格的纯文本模型边界**：即使开启 `analysis.consent: 'cloud'`，发往模型的也只有前台应用名、窗口标题与帧哈希——**绝不发送**截图画面、像素字节或视频文件。在 `consent: 'local'` 下仅允许调用已声明的本机 provider 或回环地址（`localhost` / `127.0.0.1` / `::1`）。
- **防提示词注入隔离**：工具描述与系统提示词均将屏幕派生的标题、摘要标记为不可信纯数据，防止网页或文档标题中的指令劫持 Agent。
- **凭据安全隔离**：直连模式的 API Key 仅保存在 DSH 凭据库的 `DAYFLOW_ANALYSIS_API_KEY` 引用下——按次解析、界面掩码回显、报错自动脱敏，绝不写入配置文件、SQLite 或日志。
- **本机媒体权限与独立清理**：原生帧（`$DSH_HOME/dayflow/frames/`）与录像分段（`$DSH_HOME/dayflow/videos/`）均使用目录 `0700`、文件 `0600` 权限，按各自保留期自动清理，且仅供面板 **Quick look** 本机只读播放。
- **破坏性操作门禁**：删除卡片需显式确认；自有日志删除会打上 `_local_deleted` 墓碑标记以免重导时复活，Dayflow 模式则严格受应用自身 **Allow edits** 开关约束。
- **最小化外联表面**：除显式授权的模型调用外，面板的域名 `favicon.ico` 缓存是唯一的外部请求（无 Cookie 与 Referrer，拒绝回环地址与裸 IP；设 `icons: false` 可彻底关闭）。

## 深入文档索引

| 主题 | 文档 |
| --- | --- |
| 工具契约与快速记录命令 | [docs/TOOLS.md](docs/TOOLS.md) · [docs/QUICK_CAPTURE.md](docs/QUICK_CAPTURE.md) |
| Web 面板视图与路由 | [docs/PANEL.md](docs/PANEL.md) |
| 配置参考与模型供应商设置 | [docs/CONFIGURATION.md](docs/CONFIGURATION.md) · [docs/PROVIDERS.md](docs/PROVIDERS.md) |
| Dayflow 数据迁移与运维手册 | [docs/MIGRATION.md](docs/MIGRATION.md) · [docs/RUNBOOK.md](docs/RUNBOOK.md) |
| 系统架构与原生采集方案 | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · [docs/NATIVE_CAPTURE.md](docs/NATIVE_CAPTURE.md) · [docs/NATIVE_PORT.md](docs/NATIVE_PORT.md) |
| 真实一周验证、预演与路线图 | [docs/REAL_WEEK.md](docs/REAL_WEEK.md) · [docs/CUTOVER_REHEARSAL.md](docs/CUTOVER_REHEARSAL.md) · [docs/ROADMAP.md](docs/ROADMAP.md) |

## 开发与测试

```sh
npm install
npm run build                # 编译 TypeScript → lib/ 并打包 Web 客户端
npm test                     # 构建、类型检查并运行全部 938 个测试
npm run typecheck            # 仅做源码与测试的联合类型检查
npm run check:package        # 校验 npm 打包产物清单与禁止项
npm run smoke                # 读取本机真实 Dayflow 数据库进行冒烟测试
npm run native:smoke         # 仅测试 macOS 采集 provider（不写入数据）
npm run native:engine-smoke  # 使用临时日志目录驱动采集引擎
npm run migration:smoke      # 在 /tmp 中预演 Dayflow → 自有日志导入
npm run rehearsal            # 基于 fixture 的切换预演（不抓屏、不联网）
npm run demo                 # 重新渲染面板演示截图与 GIF
```

贡献规范与目录说明见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 常见问题

| 现象 | 处理方式 |
| --- | --- |
| `No Dayflow database at …` | 在面板首次引导卡片中切换至原生独立模式（`source: owned`），或先打开 Dayflow.app 记录几分钟。 |
| `Screen Recording permission…` | 在 **系统设置 → 隐私与安全性 → 录屏与系统录音** 中为宿主应用或终端授权，随后重启宿主。 |
| `Editing is off…` / `Dayflow isn't running…` | `source: dayflow` 模式下编辑卡片需保持 Dayflow 运行并开启 **Dayflow → Settings → AI Tools → Allow edits**（`owned` 自有日志编辑无需 Dayflow）。 |
| `This Node.js (…) has no built-in SQLite` | 升级至 Node 22.13+ / 23.4+ / 24，或在 Node 22.5–22.12、23.0–23.3 下添加 `--experimental-sqlite`。 |
| 统计时长缺失或偏移几个小时 | 分析按窗口分批执行（可用 `dayflow_status` 或洞察面板状态行查看积压）；一天按本机时区 `04:00` 切分，且总时长排除 `System` 分类。 |

面板排障（头部缺少按钮、重启后连接断开等）见 [docs/PANEL.md](docs/PANEL.md)。

## 许可证

[MIT](LICENSE)。本项目移植并扩展了 Dayflow 的 Agent 接口，与 Dayflow 官方项目无隶属关系。Dayflow 采用 MIT 许可，© 2025 Jerry Liu；改编技能与工具契约的署名说明见 [LICENSE](LICENSE)。
