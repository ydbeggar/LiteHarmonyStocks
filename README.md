<p align="center">
  <img src="docs/images/icon.png" width="128" alt="轻鸿股票图标">
</p>

<h1 align="center">轻鸿股票 · LiteHarmonyStocks</h1>

<p align="center">
面向 <b>HUAWEI WATCH FIT 5 Pro</b>（408×480 方屏）与 <b>HUAWEI WATCH GT 圆屏</b>（466×466）的纯 JS <code>liteWearable</code> 股票行情应用：<br>
美股、港股、A 股自选股，分时 / 日K / 月K / 年K 紧凑图表，红涨绿跌 / 绿涨红跌切换，内建输入法搜索。
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.1.1%20(1101)-0091FF" alt="version">
  <img src="https://img.shields.io/badge/API-compatible%2010%20%2F%20target%2023-0091FF" alt="api">
  <img src="https://img.shields.io/badge/HarmonyOS-liteWearable-30D158" alt="liteWearable">
  <img src="https://img.shields.io/badge/device-FIT%20408%C3%97480%20%C2%B7%20GT%20466%C3%97466-FF4245" alt="devices">
  <img src="https://img.shields.io/badge/license-personal%20project-lightgrey" alt="personal project">
</p>

## 界面预览

| 首页空状态（FIT） | 添加股票（FIT） | 设置页（FIT） | 自选首页（FIT） |
| :---: | :---: | :---: | :---: |
| ![首页空状态](docs/images/home-empty.jpg) | ![添加股票](docs/images/add.jpg) | ![设置](docs/images/settings.jpg) | ![首页](docs/images/home.jpg) |
| “添加股票”胶囊文字水平垂直居中 | “搜索”胶囊文字水平垂直居中 | 屏幕常亮“开/关”居中，版本 v1.1.1 (1101) | 状态胶囊“19:19:07 已更新”居中 |

| GT 466 空状态 | GT 466 添加股票 | GT 466 设置页 | GT 466 自选首页 |
| :---: | :---: | :---: | :---: |
| ![GT空状态](docs/images/round-home-empty.jpg) | ![GT添加股票](docs/images/round-add.jpg) | ![GT设置](docs/images/round-settings.jpg) | ![GT首页](docs/images/round-home.jpg) |
| 圆屏空状态按钮文字居中 | 圆屏“搜索”与结果行文字居中 | 圆屏常亮胶囊居中，版本 v1.1.1 (1101) | 圆屏状态胶囊与双按钮 |

| 详情第 3 页 | GT 466 详情第 3 页 | 日K 紧凑图 | GT 466 日K |
| :---: | :---: | :---: | :---: |
| ![详情第3页](docs/images/detail-p3.jpg) | ![圆屏详情第3页](docs/images/round-detail-p3.jpg) | ![日K](docs/images/kline.jpg) | ![圆屏日K](docs/images/round-day.jpg) |
| 红色“取消订阅”在胶囊中居中 | 圆屏取消订阅胶囊文字居中 | 详情页仅保留紧凑分时 / K 线 | 圆屏静态页面紧凑蜡烛图与周期胶囊 |

> 截图为无头模拟器对 release HAP（v1.1.1）的实际抓帧；独立无头模式不驱动 JS 定时器与网络，报价与 K 线数据通过临时 staging 注入工程 `tools/fixtures/` 中保存的真实腾讯接口响应样本展示，不修改交付包。

## 功能特性

- **三市场行情**：美股（如 `NVDA`）、港股（如 `HK00700`，可只输 `700`）、A 股（如 `SH600519` / `SZ000001` / `SZ300750`，可只输 6 位数字），同一自选列表混排。
- **自选股**：默认 `NVDA`、`AAPL`、`TSLA`，最多订阅 6 只；前台每 15 秒自动刷新，支持点击刷新与取消订阅（二次确认）；`@system.storage` 本地持久化。首页点击任意股票，都会把对应标的写入 `ws_active_symbol` 交接给详情页，不再固定跳到 NVDA。
- **详情页**：垂直三页——报价与图表（分时折线 / 日K / 月K / 年K 蜡烛图）/ 日内数据 / 更多指标（今开、昨收、最高、最低、成交量、成交额、总市值、52 周高低等）。“取消订阅”采用 `stack` 按钮 + 绝对定位文字居中（FIT 84px 高胶囊、文字 top 21px；GT466 64px 高胶囊、文字 top 16px）。
- **周期切换与 K 线**：报价下方四个周期胶囊（分时、日K、月K、年K），文字在胶囊内水平垂直居中；点按即可切换，选中项蓝色高亮。日K/月K 请求 30 根、紧凑视图展示最近 24 根；年K 由 132 根月K按自然年聚合展示最近 10 年（v1.1.1 起载荷减半，适配极低 fetch 性能设备）；红涨绿跌 / 绿涨红跌联动；K 线响应同时刷新报价；月K/年K 不自动轮询；切换周期优先复用 8 秒内日K/分时缓存与 5 分钟内月K/年K 缓存，重按当前周期强制刷新，失败保留旧数据并提示。**仅保留紧凑图表，v1.0.10 已移除详细看图模式**（不再有 `fullchart` 页面与点击入口）。
- **双分辨率专属页面**：只为 408×480（FIT 方屏）与 466×466（GT 圆屏）提供静态页面目录与静态样式；启动时 `@system.device.getInfo` 识别为圆屏后路由到 `_r` 圆屏页面。
- **多市场口径**：美股 USD（ET，延迟时显示“延迟行情”）、港股 HKD（香港时间）、A 股 CNY（北京时间）；按市场自动换算成交量/额与市值单位；K 线支持美股（带交易所后缀）、港股、A 股三市场。
- **配色切换**：红涨绿跌 / 绿涨红跌，选中状态本地保存。
- **屏幕常亮**：设置页开/关胶囊，通过 `@system.brightness.setKeepScreenOn` 生效，默认开启；“开/关”采用 `stack` 背景 + 绝对定位文字居中。
- **搜索添加**：内建输入法输入股票代码、英文缩写或中文名（如 `NVDA`、`700`、`600519`、`TENCENT`、`茅台`），点击“搜索”列出结果，点击结果行添加；内置 274 条目录（美股 140 / 港股 60 / A 股 74）。
- **首页底部布局**：刷新状态胶囊贴底，底部渐隐遮罩 + 黑色底栏 + 悬浮设置按钮；“19:19:07 已更新”状态文字显式绝对定位居中（FIT `top:15px`、GT466 `top:6px`）。
- **版本与声明**：设置页显示版本号 `轻鸿股票 v1.1.1 (1101)`、作者：豚鼠、三行数据来源与风险声明。
- **API 10 基线与低 fetch 性能优化（v1.1.1）**：`compatibleSdkVersion` 降至 `4.0.0(10)`（产物 `config.json` compatible=40000010、`manifest.json` minPlatformVersion=10），目标 API 保持 23；慢网（单次 fetch ≥4 秒）自动进入节流模式，一个 15 秒轮询周期内跳过自动刷新，手动点按刷新/进入详情/切换周期不受节流影响；首页点击标的时把轻量报价（<128 字节，适配 `@system.storage` 单值上限）交给详情页，首帧即显示缓存报价；日/月/年 K 线请求载荷减半，分时与日/月/年 K 线请求超时放宽至 20/25 秒。
- **控件文字居中（v1.1.0 全量审计）**：所有带文字的可点击控件统一使用 `stack` 背景 + 绝对定位 `<text>`，按 `top = (容器高 − 行高) / 2` 显式计算；覆盖首页空状态“添加股票”、添加页“搜索”、设置页“开/关”、首页状态胶囊、详情“取消订阅”、周期胶囊与首页/详情圆钮图标，禁止用 `div` 依赖 flex/整高 `line-height` 居中。

## 技术要点

- HarmonyOS **liteWearable** 纯 JS 应用（兼容基线 **API 10** / 目标 API 23，`rect 408×480` 与 `circle 466×466`，仅深色）。
- **静态多页（8 页）**：FIT 与 ROUND 各一套独立页面目录与 CSS：`index / detail / add / settings` 与 `index_r / detail_r / add_r / settings_r`。Lite HML 的 class 不支持数据绑定，因此几何全部写成各页面静态 CSS；`common/nav.js` 维护形态路由，`common/session.js` 提供同运行时状态，`common/market.js` 统一行情/K线请求。
- **跨页标的交接（v1.0.10 关键修复，v1.1.1 增强）**：实测 FIT 5 Pro 的 `@system.router` 仅提供 `replace / replaceUrl`，没有 `getParams`；多页各自独立运行时不能假定 `globalThis` 状态跨页共享。首页 `onOpen(index)` 先通过 `Store.saveActiveSymbol(symbol)` 把点击标的写入 `@system.storage` 的 `ws_active_symbol`，并把轻量报价（11 段 ASCII，约 80–100 字节，带标的校验）写入 `ws_active_quote`，保存完成（带 200ms 兜底）后再 `router.replace`；详情页在渲染前读取这两项交接值（`Store.loadActiveSymbol`），先恢复报价再请求 K 线，`_layoutReady && _symbolReady` 后才挂载舞台，避免再以默认自选首项 NVDA 兜底。
- **单页 JS < 48KB 约束**：华为文档说明 API 23 起预览器已取消 48KB 显示限制，但本应用在 FIT 5 Pro 上曾因单页 99–112KB 安装报“转换BC文件失败”（官方错误码 34），v1.0.9 拆分后安装成功；v1.1.1 继续保持 8 页拆分，单页最大 47,042 B（45.9KB），hvigor 原始产物 **8/8 页 `.bc` 转换成功**。`tools/build.ps1` 与 `tools/verify-build.ps1` 保留 `<48KB` 校验作为保守回归保护，并新增 API 10/版本/distroFilter 产物校验。
- **纯 ES5 且零正则字面量**：FIT 5 Pro 的 ACELite JS 引擎遇到 `/.../` 字面量会导致整页 `Eval JS file failed` → 黑屏；`String.prototype.trim` 亦用逐字符实现替代。`tools/check-lite-compat.js` 在 smoke 与构建校验中自动扫描源码及最终 HAP 内 JS。
- **512KB Lite JS 堆优化**：`catalog.js` 274 条目录改为紧凑字符串按需解析；详情指标行用数据循环渲染；详情三页按 `detailPage` 条件挂载；删除详细看图后不再有额外大图页与缩放状态。
- **原生分时图**：`<chart type="line">` 使用动态宽高绑定（`style="width: {{g.chartW}}; height: {{g.chartBoxH}};"`）并保留 `xAxis {min:0,max:31}`、`yAxis {min:0,max:100}`，确保 32 点分时折线满宽绘制。
- 添加页 `input` 遵循 Lite 输入法约束：首帧常驻、无响应式 `value` 绑定、输入只写非响应式字段，点“搜索”后才 `setData` 结果列表。
- 行情与 K 线来自腾讯财经公开接口：`qt.gtimg.cn` 批量报价；`web.ifzq.gtimg.cn` 分时（`usMinute` / `hkMinute` / `minute`）与 K 线（`fqkline` / `hkfqkline`，前复权 `qfq`；年K由月K聚合）。
- 构建工具链：DevEco Studio 26.0.1.450 / SDK 26.0.1.130 / hvigor 6.26.22；产物为未签名 `.app` / `.hap`。

## 项目结构

```text
AppScope/                         应用级配置（包名 com.liteharmony.stocks、图标、名称、versionCode 1101）
entry/src/main/
  config.json                     模块配置（1.1.1 / 1101、API compatible 10 / target 23、8 个页面、distroFilter rect+circle / 408*480 + 466*466）
  resources/                      字符串、颜色、图标资源
  js/MainAbility/
    app.js
    common/                       行情 quote.js、K线 kline.js、会话 session.js、市场请求 market.js、路由 nav.js、
                                  几何 layout.js、目录 catalog.js、常亮 screen.js、存储 store.js、网络 net.js 等
    pages/index, detail, add, settings            FIT 408×480 静态页面（HML/CSS/JS）
    pages/index_r, detail_r, add_r, settings_r    GT 466×466 静态页面（HML/CSS/JS）
docs/
  design-spec.md                  设计与安全区评审规格（含 1.1.1 章节）
  v1.1.1.md                       v1.1.1 API 10 基线、低 fetch 性能优化与验收记录
  v1.1.0.md                      v1.1.0 变更、居中审计与验收记录
  v1.0.10.md                     历史版本：居中修复、删除详细看图、跨页标的交接记录
  v1.0.9.md                       历史版本：安装修复与多页重构记录
  images/                         README 截图与发布图标
frames/                           设计预览图（gen_assets.py 生成）
tools/
  build.ps1 / build.cmd           构建入口（smoke → hvigor release → 原始 HAP <48KB + .bc 校验 → pack-app → verify-build）
  smoke.js                        静态与逻辑回归测试（300 项，含 API 10 配置、慢网节流、报价交接与周期缓存回归）
  check-lite-compat.js            Lite JS 兼容性扫描（零正则 / 纯 ES5）
  pack-app.ps1 / verify-build.ps1 打包未签名 .app 与产物校验
  capture-frame.js                无头模拟器抓帧
  gen_release_icon.py             生成 1024×1024 发布图标
  fixtures/                       三市场报价/分时/日K/月K真实响应样本
使用说明.txt                       安装、功能口径与验证记录
```

## 构建与测试

环境：Windows + DevEco Studio（自带 hvigor / node / SDK，无需单独安装 command-line-tools）。

1. 复制构建配置模板并按需配置签名（`build-profile.json5` 已被 `.gitignore` 排除，不提交证书信息）：

   ```powershell
   Copy-Item build-profile.example.json5 build-profile.json5
   ```

2. 在工程根目录执行构建（smoke → release assembleHap → 原始 HAP 校验 → 打包 .app → 产物校验）：

   ```powershell
   pwsh -NoProfile -ExecutionPolicy Bypass -File .\tools\build.ps1
   ```

   或分别运行：

   ```powershell
   node tools\smoke.js          # 预期 300 passed, 0 failed
   node tools\check-lite-compat.js
   ```

3. 未签名产物输出到 `dist/unsigned/轻鸿股票-v1.1.1-unsigned-final.app` 与 `.hap`，使用自己的签名工具签名后安装到手表。

> 注意：工程路径不要包含中文，否则 hvigor 会报 `00306003`。

## 安装说明

- 仓库不直接托管签名后的安装包；请使用 DevEco Studio 或自制签名工具对构建产物自行签名。
- 包名为 `com.liteharmony.stocks`，与早期 `com.example.wriststocks` 的“腕上行情”不互通；如手表上装有旧版轻鸿股票，建议先卸载再安装 v1.1.1（versionCode 1101）。
- v1.1.1 相对 v1.1.0 降低系统兼容基线到 API 10，并针对极低 fetch 性能设备优化：慢网自动轮询节流（不阻断手动刷新/进入详情/切换周期）、跨页轻量报价交接（首帧显示缓存报价）、K 线请求载荷减半、请求超时放宽到 20/25 秒。
- 建议真机重点验证：API 10 基线手表可安装启动、首页刷新与点击不同股票分别进入对应详情、弱网下详情首帧先显示缓存报价且 K 线加载不卡死、周期切换缓存复用、三市场行情/K 线刷新、输入法搜索与屏幕常亮。

## 数据与免责声明

- 行情与 K 线数据来自腾讯财经公开接口，可能存在延迟、限流、变更或不可用；应用会在美股返回 `delay` 标记时提示“延迟行情”。K 线为前复权（qfq）口径，年K由 132 根月K按自然年聚合展示最近 10 年。
- 本项目为个人学习与自用项目，不提供任何投资建议，不承诺交易所直连实时行情或服务可用性（SLA）。据此操作，风险自担。
- 应用仅面向非商业用途；请勿用于商业发行或违反相关数据服务条款的用途。

## 版本

- **v1.1.1（1101）**：API 兼容基线降至 API 10（`4.0.0(10)`，产物 compatible=40000010 / target=60100023 / minPlatformVersion=10）；针对极低 fetch 性能设备优化——Net 慢网检测（≥4 秒）与自动轮询节流、首页→详情轻量报价交接（<128 字节）、详情周期缓存复用（8 秒/5 分钟）、K 线请求载荷减半（日/月 30 根、年K 132 根）并清理详细看图残留死代码、请求超时放宽至 20/25 秒；smoke 300 项，单页 JS 最大 47,042 B。仅保留 408×480 与 466×466 适配。
- **v1.1.0（1100）**：全量审计并修复控件文字居中：首页空状态“添加股票”（FIT 352×96 / ROUND 260×68）与添加页“搜索”（FIT 96×76 / ROUND 86×62）由 `div` 改为 `stack` 背景 + 绝对定位居中文本；设置页“开/关”胶囊同步改为绝对定位文字；ROUND 结果行三列文字在 60px 卡片内精确垂直居中；新增 8 项 smoke 静态回归（286 项）；版本升至 1.1.0 / 1100。
- **v1.0.10（1010）**：修复“取消订阅”“19:19:07 已更新”胶囊文字垂直居中（`stack` 按钮 + 绝对定位居中文本，FIT `top:15/21px`，ROUND `top:6/16px`）；删除详细看图模式（移除 `pages/fullchart*`、路由、HML 点击入口、详情节点击处理与相关配置，共 8 页）；修复首页点击任意股票均进入 NVDA 详情（多页独立运行时通过 `@system.storage` 的 `ws_active_symbol` 交接点击标的，详情页读完交接值后再挂载）；版本 1.0.10 / 1010；smoke 278 项。
- **v1.0.9（1009）**：修复安装“转换BC文件失败”。根因为单页 JS 超过 Lite Wearable 48KB 上限（官方错误码 34）；重构为 FIT 408×480 与 GT 466×466 各 5 页共 10 个静态页面（含已移除的 fullchart 详细看图页），最大页面 JS 45,819 B；只保留 408×480 与 466×466 两个分辨率。
- **v1.0.8（1008）**：曾尝试回退 `distroFilter`/`app_desc` 以排查安装失败，但未解决“转换BC文件失败”；该版本仍为单页 112KB 结构，已被 v1.0.9 多页架构取代。
- **v1.0.7（1007）**：修复周期胶囊文字未垂直居中；新增 K 线详细看图模式（已于 v1.0.10 删除）；日K/月K 请求 60 根；详细图最多同时绘制 20 根蜡烛。
- **v1.0.6（1006）**：详情页新增分时 / 日K / 月K / 年K 周期切换与蜡烛图（三市场支持）；512KB Lite 堆优化与冷启动门控。
- **v1.0.5（1005）**：正式更名“轻鸿股票”，包名改为 `com.liteharmony.stocks`（vendor `liteharmony`），设置页新增“作者：豚鼠”与发布图标。
- **v1.0.4（1004）**：首页底部状态行贴底 + 渐隐遮罩 + 黑色底栏；设置页新增屏幕常亮、版本号与数据来源声明；修复“添加股票”崩溃并改为内建输入法搜索；行情扩展至美股 + 港股 + A 股。
- **v1.0.3（1003）**：修复 Lite JS 引擎不支持正则字面量导致的黑屏，新增 Lite 兼容性检查。
- **v1.0.0 – v1.0.2**：首版自选股与美股分时行情、圆形应用图标与颜色资源补齐。

---

作者：**豚鼠** · 应用名称：**轻鸿股票** · 包名：`com.liteharmony.stocks`