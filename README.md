# SC2 Protoss Coach — 星际争霸2神族实时战术悬浮教练

> 🌐 **在线神族战术与 2026 运营百科主站**：[https://sc2.macmeng.com](https://sc2.macmeng.com)  
> 📦 **Windows & macOS 安装包下载**：前往本仓库 [Actions](https://github.com/mactive/sc2-coach/actions) 页面下载最新构建的 `sc2-protoss-coach-windows`（`.exe` / `.msi`）或 `sc2-protoss-coach-macos-universal`（支持 Apple Silicon 与 Intel Mac 的 `.dmg`）

![SC2 神族实时战术悬浮教练 HUD](docs/promo/promo-1-hud-overlay.jpg)
![AI 识图实时指挥 + .SC2Replay 录像一键复盘](docs/promo/promo-2-ai-vision-replay.jpg)
![一站式星际2神族宗师工具箱](docs/promo/promo-3-ecosystem-portal.jpg)

基于 **Tauri v2 (Rust) + React + TypeScript** 开发的极轻量级星际争霸2桌面实时教练程序，专为解决实战中**忘记补农民、忘记侦查、漏点关键科技升级、分不清对手战术与进攻时间点**而设计。

## 核心特性

1. **内置 21 套详细神族天梯实战与万能基本功战术（支持按对抗筛选、设为开局默认、自由编排与云端同步）**
   - **PvT（7 套）**：
     - 【万能基本功】双 BF 满攻防猛男流（不朽冲锋白球闪电）
     - 标准单 BG 开局 → 闪烁追猎转巨像
     - 温柔棱镜三兵营压制流 → 转三矿运营
     - 野兵营追猎前压（新手高胜率必学）
     - 猛男流：双锻炉冲锋叉 + 白球 + 闪电平推
     - 破机械化：风暴战舰 + 妈妈船压制流
     - 空投 8BG 提速叉极限进攻（32农断气一波）
   - **PvZ（6 套）**：
     - 【万能基本功】双机场航母无限开矿防守流（炮台电池阵 → 黄金舰队）
     - 二矿堵口先知三开 → 不朽执政官冲锋叉 (CIA)
     - 经典神皇流：先知 + 攻速使徒强势压制
     - 投隐刀合白球 → 二矿冲锋叉白球一拳
     - 闪追巨像一拳（专杀刺蛇狗毒爆）
     - 7分半 150 人口三矿家长会一波
   - **PvP（6 套）**：
     - 【万能基本功】标准两气 4BG 追猎压制（能打能转）
     - 【万能基本功】单矿 3BG + VR 不朽棱镜（克制一切野建筑与裸双）
     - 稳健双 BG 双气 → 机械台反隐转闪烁白球
     - 版本答案：野 VR 不朽棱镜强攻一波
     - 认真一拳：三矿闪烁不朽白球 Timing
     - 标准单矿 4BG 速攻（野 1 水晶 + 野 1 兵营 · 家里堵口）
   - **人机专项基本功打卡（2 套）**：
     - 【人机基本功训练①】5分钟两矿 50 农 · 0 卡人口节奏打卡
     - 【人机基本功训练②】8分钟 150 人口三矿暴兵 · 不卡钱进阶打卡
2. **Windows 和 macOS 置顶透明 HUD 悬浮窗**
   - v1.4.1 在悬浮窗和控制台预览中显示关键建筑、升级与里程碑的独立图标。悬停查看全名和目标时间，点击标记完成，再次点击撤销。临近目标显示金色，超时显示红色。只有人口要求的检查点按人口显示，不按时间催促。
   - 内置战术按实际建造步骤显示时间。自定义战术可在步骤标题中写「拍二矿」「下机械台」等明确指令，使用「+」分隔多个动作。侦查说明不会触发建造提醒。

   ![PvT 关键建筑、升级图标与目标时间](docs/hud-checkpoints.png)

   - 独立悬浮窗常驻屏幕最顶层 (`alwaysOnTop`)，按 **`F8`** 一键开启/关闭鼠标穿透 (`set_ignore_cursor_events`)，实战操作完全不被遮挡。
   - 零外挂风险：不读取游戏内存、不注入 DirectX 钩子。
3. **实时游戏时间与对局状态感知**
   - 自动轮询暴雪官方本地 Client API (`http://127.0.0.1:6119/game` & `/ui`)，实时同步游戏时钟，开局自动识别对手种族并切换对应 PvT / PvZ / PvP 战术！
   - **防漏运营循环引擎**：定时循环语音+HUD 闪烁提醒「补农民 (Probe)」「拍星空加速」「提前补水晶」，并提供关键升级（折跃门、闪烁、一攻、冲锋等）超时催促与敌方关键进攻时间点预警。
4. **多模态视觉大模型接入 (AI 看图辨战术)**
   - 支持 **OpenAI 兼容接口**（GPT-4o-mini / 通义千问 Qwen-VL / 硅基流动 / 本地 Ollama）与 **Google Gemini API**（如 `gemini-2.5-flash`）。
   - 游戏内按 **`F9`**（或开启定时自动截屏）调用 Rust 原生高速截屏并发送给大模型，实时读取人口、晶体矿堆积、空闲农民与侦查到的敌方建筑，给出**对手战术判断、预计进攻时间点与一句话语音应对建议**。
5. **Cloudflare 云端预设同步（`https://sc2.macmeng.com`）**
   - 预设战术与云端配置托管在 Cloudflare Workers + KV（源码位于 `cloudflare/worker/`）。
   - 客户端启动时默认自动从 `https://sc2.macmeng.com/api/bundle` 拉取最新预设战术并智能合并（保留你的本地自定义战术，且绝不覆盖本机 AI API Key）。
   - 在「语音 / 悬浮窗设置」中填入同步管理令牌 (`SYNC_ADMIN_TOKEN`) 后，可一键把你在控制台编排好的战术直接推送发布到 `sc2.macmeng.com`。
6. **内置 `.SC2Replay` 录像复盘分析器（v1.3.0 新增 · 零外部依赖）**
   - 自动扫描本机 Windows `文档\StarCraft II\Accounts\...\Replays` 目录（含 OneDrive 文档路径）列出最近对局，同时支持任意拖入 `.SC2Replay` 文件。
   - 纯本地自研 MPQ + 暴雪 `VersionedDecoder` 解析器，通吃所有星际2版本（实测支持最新 **Patch 5.0.15** 及中文客户端）。
   - 自动对照 2026 神族运营基准给出评分 (`S/A/B/C/D`)、2/3/4 矿实际落地偏差、4/5/6 分钟农民曲线、卡人口总时长、断农空窗、平均余矿、掉农波次、对手战术还原，并支持一键调用已配置的大模型生成 **AI 宗师深度复盘报告**。
7. **内置 SC2 对局模拟器（macOS / Windows 均可直接调试）**
   - 无需启动星际2即可在 Mac 上模拟 PvT/PvZ/PvP 全流程时间轴、1x/2x/4x 变速调试语音播报、上传截图或生成模拟游戏帧测试 AI 识图。

---

## 游戏内全局热键

| 快捷键 | 功能 |
| --- | --- |
| `F8` | 锁定 / 解锁 HUD 悬浮窗鼠标穿透（先拖动到合适位置，再按 `F8` 锁定） |
| `F9` | 一键截取游戏画面并让多模态大模型分析敌方战术与运营状态，并语音播报 |
| `F7` | 手动计时器 / 对局模拟器 启动与暂停 |
| `F6` | 临时隐藏 / 显示 HUD 悬浮窗 |

## Windows 实战设置要点

1. 打开《星际争霸2》→ **选项 → 图像 → 显示模式**，选择 **「窗口模式 (全屏)」**（无边框窗口模式），确保置顶 HUD 悬浮窗稳定覆盖在游戏画面最上层。
2. 开局后程序会自动连接 `http://127.0.0.1:6119`，无需任何额外插件或启动参数。

---

## 开发与打包指南

### 1. macOS 本地开发与模拟器调试（仅需 Node.js）

```bash
npm install
npm run dev
```

打开浏览器访问 `http://localhost:1420` 即可使用完整控制台、战术编排器、对局模拟器、中文语音播报与 AI 识图调试台。  
如果本机已安装 Rust (`rustup`)，可运行 `npm run tauri:dev` 同时拉起原生双窗口桌面端。

### 2. Windows 一键运行或打包 `.exe`

在 Windows 电脑上安装 [Node.js 20+](https://nodejs.org/) 和 [Rust (rustup)](https://rustup.rs/)（以及 Visual Studio C++ Build Tools）后：

- 开发运行：双击运行 `scripts/windows-dev.bat`
- 打包安装程序：双击运行 `scripts/windows-build.bat`，生成的 `.exe` / `.msi` 安装包位于 `src-tauri/target/release/bundle/`

### 3. 自动打包 Windows 和 macOS 安装包

推送到 `main`、`master` 或创建 `v*` 标签后，GitHub Actions 会运行检查点测试（Node.js 22 下执行 `npm test`）并分别构建两个平台的安装包。也可在 [Actions](https://github.com/mactive/sc2-coach/actions) 中手动运行。构建产物保留 30 天。

- `sc2-protoss-coach-windows` 包含 NSIS 安装包、MSI 安装包和独立可执行文件。
- `sc2-protoss-coach-macos-universal` 包含支持 Apple Silicon 与 Intel 的 DMG 和保留可执行权限的应用压缩包。当前使用本地临时签名，未经 Apple 公证。

在已安装 Rust 和 Xcode 命令行工具的 Mac 上，可以用以下命令生成通用安装包。

```bash
rustup target add aarch64-apple-darwin x86_64-apple-darwin
APPLE_SIGNING_IDENTITY=- npx tauri build --target universal-apple-darwin --bundles dmg,app
```
