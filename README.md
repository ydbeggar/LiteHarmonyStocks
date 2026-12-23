<p align="center">
  <img src="docs/images/icon.png" width="128" alt="轻鸿股票图标">
</p>

<h1 align="center">轻鸿股票 · LiteHarmonyStocks</h1>

<p align="center">
面向 **HUAWEI WATCH FIT 5 Pro**（408×480 方屏）及 **HUAWEI WATCH GT 系列圆屏**（466×466 / 454×454 / 390×390）的纯 JS <code>liteWearable</code> 股票行情应用：<br>
美股、港股、A 股自选股，分时 / 日K / 月K / 年K 切换与蜡烛图，点击图表进入详细看图模式（价格刻度、OHLC、缩放与前后翻看），红涨绿跌 / 绿涨红跌切换，内建输入法搜索。
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.0.8%20(1008)-0091FF" alt="version">
  <img src="https://img.shields.io/badge/HarmonyOS-liteWearable-30D158" alt="liteWearable">
  <img src="https://img.shields.io/badge/device-FIT%20408%C3%97480%20%C2%B7%20GT%20466%2F454%2F390-FF4245" alt="devices">
  <img src="https://img.shields.io/badge/license-personal%20project-lightgrey" alt="personal project">
</p>

## 界面预览

| 自选首页（FIT） | 日K 蜡烛图 | 月K | 年K |
| :---: | :---: | :---: | :---: |
| ![首页](docs/images/home.jpg) | ![日K](docs/images/kline.jpg) | ![月K](docs/images/kline-month.jpg) | ![年K](docs/images/kline-year.jpg) |
| 标题、报价卡片、底部状态行与渐隐遮罩 | 周期胶囊文字居中 + 紧凑蜡烛图 | 最近 24 根月K蜡烛 | 年K按自然年聚合 |

| 设置 | 添加股票 | GT 466 圆屏首页 | GT 466 圆屏日K |
| :---: | :---: | :---: | :---: |
| ![设置](docs/images/settings.jpg) | ![添加股票](docs/images/add.jpg) | ![圆屏首页](docs/images/round-home.jpg) | ![圆屏日K](docs/images/round-day.jpg) |
| 配色切换、屏幕常亮、版本号、作者与声明 | 内建输入法按代码/英文缩写/中文名搜索 | 居中标题、安全栏列表、底部双按钮 | 圆屏等比缩放蜡烛图与周期胶囊 |

| 详细看图 · 日K | 详细看图 · 月K（放大后前移） | 详细看图 · 年K | GT 466 详细看图 |
| :---: | :---: | :---: | :---: |
| ![详细日K](docs/images/full-kline.jpg) | ![详细月K](docs/images/full-month.jpg) | ![详细年K](docs/images/full-year.jpg) | ![圆屏详细看图](docs/images/full-round.jpg) |
| 点击图表进入：大蜡烛图、三档价格刻度、OHLC/量、缩放与翻看 | 默认 16 根，`+` 放大到 10 根、`<` 前移看更早月份（10/60 根） | 年K 4/6/8/10 年档位，数据不足时自动显示全部 | 466 基准等比缩放，390 / 454 同步复用 |

> 截图为无头模拟器对 release HAP（v1.0.7）的实际抓帧；独立无头模式不驱动 JS 定时器与网络，报价与 K 线数据通过临时 staging 注入工程 `tools/fixtures/` 中保存的真实腾讯接口响应样本展示，不修改交付包。

## 功能特性

- **三市场行情**：美股（如 `NVDA`）、港股（如 `HK00700`，可只输 `700`）、A 股（如 `SH600519` / `SZ000001` / `SZ300750`，可只输 6 位数字），同一自选列表混排。
- **自选股**：默认 `NVDA`、`AAPL`、`TSLA`，最多订阅 6 只；前台每 15 秒自动刷新，支持点击刷新与取消订阅（二次确认）；`@system.storage` 本地持久化。
- **详情页**：垂直三页——报价与图表（分时折线 / 日K / 月K / 年K 蜡烛图）/ 日内数据 / 更多指标（今开、昨收、最高、最低、成交量、成交额、总市值、52 周高低等）。
- **周期切换与 K 线**：报价下方四个周期胶囊（分时、日K、月K、年K），文字在胶囊内水平垂直居中；点按即可切换，选中项蓝色高亮。日K/月K 请求 60 根、紧凑视图展示最近 24 根；年K 由 240 根月K按自然年聚合展示最近 10 年；红涨绿跌 / 绿涨红跌联动；K 线响应同时刷新报价；月K/年K 不自动轮询，手动点按刷新，失败保留旧数据并提示。
- **详细看图模式**：点击详情页图表区域（分时折线 / 日K / 月K / 年K 蜡烛图）进入全屏大图：
  - K 线：更大的蜡烛图（FIT 绘图区 294×200，GT 466 为 268×158，其余圆屏等比缩放）、三条网格线与右侧三档价格刻度（最高 / 中间 / 最低）、两行信息（开 / 高 / 低；收 / 量 / 可见根数与总根数，如 `16/40根`）、底部区间首尾日期。
  - 缩放：日K/月K 档位 `6 / 10 / 16 / 20` 根（默认 16，数据不足时显示全部）；年K 档位 `4 / 6 / 8 / 10` 年（默认 8）。`−` 显示更多根（缩小蜡烛），`+` 放大（显示更少根），到达边界时按钮置灰。
  - 翻看：`<` 向更早数据前移、`>` 向更新数据回移，每次移动半屏（可见根数一半，至少 1 根），到达最早/最新时按钮置灰。
  - 周期切换：详细图内保留四个周期胶囊，可直接切换；分时详细图显示放大的原生折线图（无 K 线控件）；按返回键或返回按钮先关闭详细图回到紧凑详情页。
- **GT 圆屏缩放**：`@system.device.getInfo` 识别形态，支持 466×466、454×454、390×390 圆屏（基于 466 基准几何等比缩放）；首页居中标题、安全栏列表、底部刷新状态行与并排“+ / 设置”圆按钮；详情四周期胶囊、紧凑图与详细看图、指标页、设置卡、添加页输入框均按圆屏安全区缩放。
- **多市场口径**：美股 USD（ET，延迟时显示“延迟行情”）、港股 HKD（香港时间）、A 股 CNY（北京时间）；按市场自动换算成交量/额与市值单位；K 线支持美股（带交易所后缀）、港股、A 股三市场。
- **配色切换**：红涨绿跌 / 绿涨红跌，选中状态本地保存。
- **屏幕常亮**：设置页开/关胶囊，通过 `@system.brightness.setKeepScreenOn` 生效，默认开启。
- **搜索添加**：内建输入法输入股票代码、英文缩写或中文名（如 `NVDA`、`700`、`600519`、`TENCENT`、`茅台`），点击“搜索”列出结果，点击结果行添加；内置 274 条目录（美股 140 / 港股 60 / A 股 74）。
- **首页底部布局**：刷新状态行贴底，底部渐隐遮罩 + 黑色底栏 + 悬浮设置按钮，列表向下渐隐。
- **版本与声明**：设置页显示版本号 `轻鸿股票 v1.0.8 (1008)`、作者：豚鼠、三行数据来源与风险声明。

## 技术要点

- HarmonyOS **liteWearable** 纯 JS 应用（API 23+，`rect 408×480` 与 `circle 466×466 / 454×454 / 390×390`，仅深色）。
- 单页面四视图（首页 / 详情 / 设置 / 添加），无路由库，页面内自行管理返回与右滑手势。
- **纯 ES5 且零正则字面量**：FIT 5 Pro 的 ACELite JS 引擎遇到 `/.../` 字面量会导致整页 `Eval JS file failed` → 黑屏；`String.prototype.trim` 亦用逐字符实现替代。`tools/check-lite-compat.js` 在 smoke 与构建校验中自动扫描源码及最终 HAP 内 JS。
- **512KB Lite JS 堆优化**：`catalog.js` 274 条目录改为紧凑字符串按需解析；详情指标行用数据循环渲染；详情三页按 `detailPage` 条件挂载；进入详细图时清空紧凑蜡烛数据并以 `if="{{!showChart}}"` 整棵卸载 swiper 与页码点，详细图与紧凑图共用同一份堆；详细图 K 线最多同时绘制 20 根蜡烛（每根 2 个 DOM 节点，30 根会触发 `JS HEAP OOM`），这是缩放档位上限的由来；冷启动等设备形态确定后再挂载主界面。
- **周期胶囊文字居中**：胶囊为 `<stack>` + 绝对定位 `<text>`（`left:0`、`top:g.tabTextTop`、宽 `g.tabW`、高 `g.tabTextH`、行高 `g.tabLh`、`text-align:center`），避免默认文本基线在胶囊内偏上；FIT 40 高胶囊用 30 行高 + top 5，GT 466 基准 36 高胶囊用 26 行高 + top 5，390 按比例缩放。
- **详细看图布局**：`common/layout.js` 复用既有 `chartBoxX/chartBoxW`、`periodX/W/H`、`tab*`、`kDateH/Fs/Lh`，仅新增 `fullChartY/fullChartH/fullPlotW/fullPlotH/fullAxis*`、`fullDateY/fullInfo*`、`fullPeriodY`、`ctrl*` 等字段；HML 用 `for` 循环渲染周期胶囊、价格刻度、两行信息与四个控件以控制页面 JS 体积。
- **圆屏几何**：`common/layout.js` 以 466 为基准等比缩放；宽高 1:1 优先判圆屏（即使 `screenShape` 误报 `rect`）；`getInfo` 异常/超时 600ms 兜底 FIT，晚到且不同则再次通知切换。
- 添加页 `input` 遵循 Lite 输入法约束：首帧常驻（`show="{{showAdd}}"`）、无响应式 `value` 绑定、输入只写非响应式字段，点“搜索”后才 `setData` 结果列表。
- 行情与 K 线来自腾讯财经公开接口：`qt.gtimg.cn` 批量报价；`web.ifzq.gtimg.cn` 分时（`usMinute` / `hkMinute` / `minute`）与 K 线（`fqkline` / `hkfqkline`，前复权 `qfq`；年K由月K聚合）。
- 构建工具链：DevEco Studio 26.0.1.450 / SDK 26.0.1.130 / hvigor 6.26.22；产物为未签名 `.app` / `.hap`。

## 项目结构

```text
AppScope/                         应用级配置（包名 com.liteharmony.stocks、图标、名称）
entry/src/main/
  config.json                     模块配置（versionCode 1008 / versionName 1.0.8、distroFilter 保持 v1.0.5 同款单值 rect / 408*480 以兼容本地签名安装；GT 布局在运行时自适应）
  resources/                      字符串、颜色、图标资源
  js/MainAbility/
    app.js
    common/                       行情 quote.js、K线 kline.js、屏幕几何 layout.js、目录 catalog.js、常亮 screen.js、存储 store.js、网络 net.js 等
    pages/index/                  唯一页面 index.hml / index.css / index.js
docs/
  design-spec.md                  设计与安全区评审规格（含 1.0.7 详细看图与 1.0.6 K线/圆屏章节）
  images/                         README 截图与发布图标
frames/                           设计预览图（gen_assets.py 生成）
tools/
  build.ps1 / build.cmd           构建入口（smoke → hvigor release → pack-app → verify-build）
  smoke.js                        静态与逻辑回归测试（343 项）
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

2. 在工程根目录执行构建（smoke → release assembleHap → 打包 .app → 产物校验）：

   ```powershell
   pwsh -NoProfile -ExecutionPolicy Bypass -File .\tools\build.ps1
   ```

   或分别运行：

   ```powershell
   node tools\smoke.js          # 预期 343 passed, 0 failed
   node tools\check-lite-compat.js
   ```

3. 未签名产物输出到 `dist/unsigned/轻鸿股票-v1.0.8-unsigned-final.app` 与 `.hap`，使用自己的签名工具签名后安装到手表。

> 注意：工程路径不要包含中文，否则 hvigor 会报 `00306003`。

## 安装说明

- 仓库不直接托管签名后的安装包；请使用 DevEco Studio 或自制签名工具对构建产物自行签名。
- 包名为 `com.liteharmony.stocks`，与早期 `com.example.wriststocks` 的“腕上行情”不互通；如手表上装有旧包，建议先卸载。
- 建议真机重点验证：应用图标与名称、添加股票页输入法弹起与搜索、三市场实时报价刷新、屏幕常亮开关、首页底部渐隐效果；v1.0.8 保留 v1.0.7 全部功能，另请验证从旧版卸载后安装 v1.0.8 成功并可启动；点击图表进入详细看图、`− / + / < / >` 控件与周期胶囊切换、返回关闭详细图、周期胶囊文字居中以及 GT 圆屏各尺寸显示。

## 数据与免责声明

- 行情与 K 线数据来自腾讯财经公开接口，可能存在延迟、限流、变更或不可用；应用会在美股返回 `delay` 标记时提示“延迟行情”。K 线为前复权（qfq）口径，年K由 240 根月K按自然年聚合。
- 本项目为个人学习与自用项目，不提供任何投资建议，不承诺交易所直连实时行情或服务可用性（SLA）。据此操作，风险自担。
- 应用仅面向非商业用途；请勿用于商业发行或违反相关数据服务条款的用途。

## 版本

- **v1.0.8（1008）**：安装兼容性修复。对照可安装的 v1.0.5 发现 v1.0.6/v1.0.7 的打包配置仅有两处实质变化：`module.distroFilter` 改为多值（rect+circle / 4 个分辨率）与 `app_desc` 变长；v1.0.8 将两者回退为 v1.0.5 同款（单值 rect / 408*480、短描述），打包元数据与 v1.0.5 字节结构一致，仅保留 v1.0.7 全部功能代码（页面 JS 112,081 B）。同时签名包内 `app.version.code` 被自制签名工具归零、各版本 `app.bundleName` 相同，存在覆盖安装风险，安装前请先卸载旧版轻鸿股票。smoke 343 项。
- **v1.0.7（1007）**：修复详情页周期胶囊文字未垂直居中（`<stack>` + 绝对定位 `<text>` 居中）；新增 K 线详细看图模式——点击图表进入大图，含三档价格刻度与网格、OHLC/成交量/根数信息、周期胶囊、缩放（日/月 6/10/16/20 根、年 4/6/8/10 年，默认 16/8）与前后翻看（`<` / `>` 半屏步进）；日K/月K 请求根数由 30 提至 60 以支持翻看；详细图卸载紧凑图表并共用 512KB 堆（最多 20 根蜡烛）；FIT 408×480 与 GT 466/454/390 同步适配；smoke 343 项。
- **v1.0.6（1006）**：详情页新增分时 / 日K / 月K / 年K 周期切换与蜡烛图（日/月各 24 根，年K 由月K聚合最近 10 年，三市场支持）；新增 GT 系列圆屏 466×466 / 454×454 / 390×390 等比缩放适配；512KB Lite 堆优化（目录紧凑存储、指标循环渲染、详情条件挂载、去除常驻 `_geo`）与冷启动几何确定后再挂载；smoke 304 项。
- **v1.0.5（1005）**：正式更名“轻鸿股票”，包名改为 `com.liteharmony.stocks`（vendor `liteharmony`），设置页新增“作者：豚鼠”，版本行 `轻鸿股票 v1.0.5 (1005)`；新增发布图标生成脚本。
- **v1.0.4（1004）**：首页底部状态行贴底 + 渐隐遮罩 + 黑色底栏；设置页新增屏幕常亮、版本号与数据来源声明；修复“添加股票”崩溃并改为内建输入法搜索；行情扩展至美股 + 港股 + A 股。
- **v1.0.3（1003）**：修复 Lite JS 引擎不支持正则字面量导致的黑屏，新增 Lite 兼容性检查。
- **v1.0.0 – v1.0.2**：首版自选股与美股分时行情、圆形应用图标与颜色资源补齐。

---

作者：**豚鼠** · 应用名称：**轻鸿股票** · 包名：`com.liteharmony.stocks`