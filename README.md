<p align="center">
  <img src="docs/images/icon.png" width="128" alt="轻鸿股票图标">
</p>

<h1 align="center">轻鸿股票 · LiteHarmonyStocks</h1>

<p align="center">
面向 <b>HUAWEI WATCH FIT 5 Pro</b>（408×480 方屏）与 <b>HUAWEI WATCH GT 圆屏</b>（466×466）的纯 JS <code>liteWearable</code> 股票行情应用：<br>
美股、港股、A 股自选股，分时 / 日K / 月K / 年K 切换与蜡烛图，点击图表进入详细看图模式（价格刻度、OHLC、缩放与前后翻看），红涨绿跌 / 绿涨红跌切换，内建输入法搜索。
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.0.9%20(1009)-0091FF" alt="version">
  <img src="https://img.shields.io/badge/HarmonyOS-liteWearable-30D158" alt="liteWearable">
  <img src="https://img.shields.io/badge/device-FIT%20408%C3%97480%20%C2%B7%20GT%20466%C3%97466-FF4245" alt="devices">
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
| 配色切换、屏幕常亮、版本号、作者与声明 | 内建输入法按代码/英文缩写/中文名搜索 | 居中标题、安全栏列表、底部双按钮 | 圆屏静态页蜡烛图与周期胶囊 |

| 详细看图 · 日K | 详细看图 · 月K | 详细看图 · 年K | GT 466 详细看图 |
| :---: | :---: | :---: | :---: |
| ![详细日K](docs/images/full-kline.jpg) | ![详细月K](docs/images/full-month.jpg) | ![详细年K](docs/images/full-year.jpg) | ![圆屏详细看图](docs/images/full-round.jpg) |
| 点击图表进入：大蜡烛图、三档价格刻度、OHLC/量、缩放与翻看 | 默认 16 根，可放大到 10 根并前移 | 年K 4/6/8/10 年档位，数据不足自动显示全部 | 466 圆屏专用静态页面与几何 |

> 截图为无头模拟器对 release HAP（v1.0.9）的实际抓帧；独立无头模式不驱动 JS 定时器与网络，报价与 K 线数据通过临时 staging 注入工程 `tools/fixtures/` 中保存的真实腾讯接口响应样本展示，不修改交付包。

## 功能特性

- **三市场行情**：美股（如 `NVDA`）、港股（如 `HK00700`，可只输 `700`）、A 股（如 `SH600519` / `SZ000001` / `SZ300750`，可只输 6 位数字），同一自选列表混排。
- **自选股**：默认 `NVDA`、`AAPL`、`TSLA`，最多订阅 6 只；前台每 15 秒自动刷新，支持点击刷新与取消订阅（二次确认）；`@system.storage` 本地持久化。
- **详情页**：垂直三页——报价与图表（分时折线 / 日K / 月K / 年K 蜡烛图）/ 日内数据 / 更多指标（今开、昨收、最高、最低、成交量、成交额、总市值、52 周高低等）。
- **周期切换与 K 线**：报价下方四个周期胶囊（分时、日K、月K、年K），文字在胶囊内水平垂直居中；点按即可切换，选中项蓝色高亮。日K/月K 请求 60 根、紧凑视图展示最近 24 根；年K 由 240 根月K按自然年聚合展示最近 10 年；红涨绿跌 / 绿涨红跌联动；K 线响应同时刷新报价；月K/年K 不自动轮询，手动点按刷新，失败保留旧数据并提示。
- **详细看图模式**：点击详情页图表区域进入独立详细看图页：
  - K 线：更大的蜡烛图（FIT 绘图区 294×200，GT 466 为 268×158）、三条网格线与右侧三档价格刻度（最高 / 中间 / 最低）、两行信息（开 / 高 / 低；收 / 量 / 可见根数与总根数，如 `16/40根`）、底部区间首尾日期。
  - 缩放：日K/月K 档位 `6 / 10 / 16 / 20` 根（默认 16，数据不足时显示全部）；年K 档位 `4 / 6 / 8 / 10` 年（默认 8）。`−` 显示更多根（缩小蜡烛），`+` 放大（显示更少根），到达边界时按钮置灰。
  - 翻看：`<` 向更早数据前移、`>` 向更新数据回移，每次移动半屏（可见根数一半，至少 1 根），到达最早/最新时按钮置灰。
  - 周期切换：详细图内保留四个周期胶囊，可直接切换；分时详细图显示放大的原生折线图（无 K 线控件）；按返回键或返回按钮回到详情页。
- **双分辨率专属页面**：只为 408×480（FIT 方屏）与 466×466（GT 圆屏）提供静态页面目录与静态样式；启动时 `@system.device.getInfo` 识别为圆屏后路由到 `_r` 圆屏页面，不再做 454/390 临时缩放。
- **多市场口径**：美股 USD（ET，延迟时显示“延迟行情”）、港股 HKD（香港时间）、A 股 CNY（北京时间）；按市场自动换算成交量/额与市值单位；K 线支持美股（带交易所后缀）、港股、A 股三市场。
- **配色切换**：红涨绿跌 / 绿涨红跌，选中状态本地保存。
- **屏幕常亮**：设置页开/关胶囊，通过 `@system.brightness.setKeepScreenOn` 生效，默认开启。
- **搜索添加**：内建输入法输入股票代码、英文缩写或中文名（如 `NVDA`、`700`、`600519`、`TENCENT`、`茅台`），点击“搜索”列出结果，点击结果行添加；内置 274 条目录（美股 140 / 港股 60 / A 股 74）。
- **首页底部布局**：刷新状态行贴底，底部渐隐遮罩 + 黑色底栏 + 悬浮设置按钮，列表向下渐隐。
- **版本与声明**：设置页显示版本号 `轻鸿股票 v1.0.9 (1009)`、作者：豚鼠、三行数据来源与风险声明。

## 技术要点

- HarmonyOS **liteWearable** 纯 JS 应用（API 23+，`rect 408×480` 与 `circle 466×466`，仅深色）。
- **静态多页（10 页）**：FIT 与 ROUND 各一套独立页面目录与 CSS：`index / detail / fullchart / add / settings` 与 `index_r / detail_r / fullchart_r / add_r / settings_r`。Lite HML 的 class 不支持数据绑定，因此几何全部写成各页面静态 CSS；`common/nav.js` 维护形态路由，`common/session.js` 保存跨页状态，`common/market.js` 统一行情/K线请求。
- **单页 JS < 48KB（安装“转换BC文件失败”的修复）**：Lite Wearable 安装/编译链对单个页面 JS 有 48KB 上限（官方错误码 34）。v1.0.6–v1.0.8 单页 99–112KB 导致安装时 BC 转换失败；v1.0.9 拆分为 10 页后最大页面 45,819 B（44.7KB），hvigor 原始产物 **10/10 页 `.bc` 转换成功**。`tools/build.ps1` 会校验每页 JS 严格 `<48KB` 且存在同名 `.bc`，`tools/verify-build.ps1` 同步强制该上限。
- **纯 ES5 且零正则字面量**：FIT 5 Pro 的 ACELite JS 引擎遇到 `/.../` 字面量会导致整页 `Eval JS file failed` → 黑屏；`String.prototype.trim` 亦用逐字符实现替代。`tools/check-lite-compat.js` 在 smoke 与构建校验中自动扫描源码及最终 HAP 内 JS。
- **512KB Lite JS 堆优化**：`catalog.js` 274 条目录改为紧凑字符串按需解析；详情指标行用数据循环渲染；详情三页按 `detailPage` 条件挂载；详细看图独立成页，数据与紧凑图不并存；详细图 K 线最多同时绘制 20 根蜡烛（每根 2 个 DOM 节点，30 根会触发 `JS HEAP OOM`），这是缩放档位上限的由来。
- **原生分时图**：`<chart type="line">` 使用动态宽高绑定（`style="width: {{g.chartW}}; height: {{g.chartBoxH}};"` / `g.fullW/g.fullH`）并保留 `xAxis {min:0,max:31}`、`yAxis {min:0,max:100}`，确保 32 点分时折线满宽绘制。
- 添加页 `input` 遵循 Lite 输入法约束：首帧常驻、无响应式 `value` 绑定、输入只写非响应式字段，点“搜索”后才 `setData` 结果列表。
- 行情与 K 线来自腾讯财经公开接口：`qt.gtimg.cn` 批量报价；`web.ifzq.gtimg.cn` 分时（`usMinute` / `hkMinute` / `minute`）与 K 线（`fqkline` / `hkfqkline`，前复权 `qfq`；年K由月K聚合）。
- 构建工具链：DevEco Studio 26.0.1.450 / SDK 26.0.1.130 / hvigor 6.26.22；产物为未签名 `.app` / `.hap`。

## 项目结构

```text
AppScope/                         应用级配置（包名 com.liteharmony.stocks、图标、名称、versionCode 1009）
entry/src/main/
  config.json                     模块配置（1.0.9 / 1009、10 个页面、distroFilter rect+circle / 408*480 + 466*466）
  resources/                      字符串、颜色、图标资源
  js/MainAbility/
    app.js
    common/                       行情 quote.js、K线 kline.js、会话 session.js、市场请求 market.js、路由 nav.js、
                                  几何 layout.js、目录 catalog.js、常亮 screen.js、存储 store.js、网络 net.js 等
    pages/index, detail, fullchart, add, settings          FIT 408×480 静态页面（HML/CSS/JS）
    pages/index_r, detail_r, fullchart_r, add_r, settings_r GT 466×466 静态页面（HML/CSS/JS）
docs/
  design-spec.md                  设计与安全区评审规格（含 1.0.9 多页与静态几何章节）
  v1.0.9.md                       v1.0.9 安装修复、架构重构与验收记录
  images/                         README 截图与发布图标
frames/                           设计预览图（gen_assets.py 生成）
tools/
  build.ps1 / build.cmd           构建入口（smoke → hvigor release → 原始 HAP <48KB + .bc 校验 → pack-app → verify-build）
  smoke.js                        静态与逻辑回归测试（272 项）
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
   node tools\smoke.js          # 预期 272 passed, 0 failed
   node tools\check-lite-compat.js
   ```

3. 未签名产物输出到 `dist/unsigned/轻鸿股票-v1.0.9-unsigned-final.app` 与 `.hap`，使用自己的签名工具签名后安装到手表。

> 注意：工程路径不要包含中文，否则 hvigor 会报 `00306003`。

## 安装说明

- 仓库不直接托管签名后的安装包；请使用 DevEco Studio 或自制签名工具对构建产物自行签名。
- 包名为 `com.liteharmony.stocks`，与早期 `com.example.wriststocks` 的“腕上行情”不互通；如手表上装有旧包，建议先卸载再安装 v1.0.9。
- 若此前安装 v1.0.6–v1.0.8 时报“转换BC文件失败”，原因是单页 JS 超过 48KB；v1.0.9 已拆成 10 个静态页面，每页均小于 48KB，hvigor 原始产物 10/10 页 `.bc` 转换成功。
- 建议真机重点验证：FIT 5 Pro 与 GT 466 圆屏安装、启动、页面跳转与返回、添加股票输入法搜索、三市场实时报价与 K 线刷新、分时图满宽、详细看图缩放/翻看、屏幕常亮开关与底部渐隐效果。

## 数据与免责声明

- 行情与 K 线数据来自腾讯财经公开接口，可能存在延迟、限流、变更或不可用；应用会在美股返回 `delay` 标记时提示“延迟行情”。K 线为前复权（qfq）口径，年K由 240 根月K按自然年聚合。
- 本项目为个人学习与自用项目，不提供任何投资建议，不承诺交易所直连实时行情或服务可用性（SLA）。据此操作，风险自担。
- 应用仅面向非商业用途；请勿用于商业发行或违反相关数据服务条款的用途。

## 版本

- **v1.0.9（1009）**：修复安装“转换BC文件失败”。根因为单页 JS 超过 Lite Wearable 48KB 上限（官方错误码 34）；重构为 FIT 408×480 与 GT 466×466 各 5 页共 10 个静态页面（index/detail/fullchart/add/settings 与对应 `_r` 页），最大页面 JS 45,819 B，原始产物 10/10 页 `.bc` 转换成功；只保留 408×480 与 466×466 两个分辨率；恢复原生分时图轴范围与满宽、补齐静态几何 class、标题居中与按钮文字居中。smoke 272 项。
- **v1.0.8（1008）**：曾尝试回退 `distroFilter`/`app_desc` 以排查安装失败，但未解决“转换BC文件失败”；该版本仍为单页 112KB 结构，已被 v1.0.9 多页架构取代。
- **v1.0.7（1007）**：修复周期胶囊文字未垂直居中；新增 K 线详细看图模式（大图、三档价格刻度与网格、OHLC/成交量/根数信息、周期切换、`− + < >` 缩放翻看与返回）；日K/月K 请求 60 根；详细图最多同时绘制 20 根蜡烛。
- **v1.0.6（1006）**：详情页新增分时 / 日K / 月K / 年K 周期切换与蜡烛图（三市场支持）；512KB Lite 堆优化与冷启动门控。
- **v1.0.5（1005）**：正式更名“轻鸿股票”，包名改为 `com.liteharmony.stocks`（vendor `liteharmony`），设置页新增“作者：豚鼠”与发布图标。
- **v1.0.4（1004）**：首页底部状态行贴底 + 渐隐遮罩 + 黑色底栏；设置页新增屏幕常亮、版本号与数据来源声明；修复“添加股票”崩溃并改为内建输入法搜索；行情扩展至美股 + 港股 + A 股。
- **v1.0.3（1003）**：修复 Lite JS 引擎不支持正则字面量导致的黑屏，新增 Lite 兼容性检查。
- **v1.0.0 – v1.0.2**：首版自选股与美股分时行情、圆形应用图标与颜色资源补齐。

---

作者：**豚鼠** · 应用名称：**轻鸿股票** · 包名：`com.liteharmony.stocks`