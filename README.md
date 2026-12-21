<p align="center">
  <img src="docs/images/icon.png" width="128" alt="轻鸿股票图标">
</p>

<h1 align="center">轻鸿股票 · LiteHarmonyStocks</h1>

<p align="center">
面向 <strong>HUAWEI WATCH FIT 5 Pro</strong>（408×480 方屏）的纯 JS <code>liteWearable</code> 股票行情应用：<br>
美股、港股、A 股自选股，日内分时走势，红涨绿跌 / 绿涨红跌切换，内建输入法搜索。
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.0.5%20(1005)-0091FF" alt="version">
  <img src="https://img.shields.io/badge/HarmonyOS-liteWearable-30D158" alt="liteWearable">
  <img src="https://img.shields.io/badge/device-408×480%20rect-FF4245" alt="408x480">
  <img src="https://img.shields.io/badge/license-personal%20project-lightgrey" alt="personal project">
</p>

## 界面预览

| 自选首页 | 设置 | 添加股票 |
| :---: | :---: | :---: |
| ![首页](docs/images/home.jpg) | ![设置](docs/images/settings.jpg) | ![添加股票](docs/images/add.jpg) |
| 标题、报价卡片、底部状态行与渐隐遮罩 | 配色切换、屏幕常亮、版本号、作者与数据来源声明 | 内建输入法按代码/英文缩写/中文名搜索 |

> 截图为无头模拟器对 release HAP 的实际抓帧；独立无头模式不驱动 JS 定时器与网络，因此报价显示“等待更新”。

## 功能特性

- **三市场行情**：美股（如 `NVDA`）、港股（如 `HK00700`，可只输 `700`）、A 股（如 `SH600519` / `SZ000001` / `SZ300750`，可只输 6 位数字），同一自选列表混排。
- **自选股**：默认 `NVDA`、`AAPL`、`TSLA`，最多订阅 6 只；前台每 15 秒自动刷新，支持点击刷新与取消订阅（二次确认）；`@system.storage` 本地持久化。
- **详情页**：垂直三页——报价与日内分时折线（32 点并保留真实极值）/ 日内数据 / 更多指标（今开、昨收、最高、最低、成交量、成交额、总市值、52 周高低等）。
- **多市场口径**：美股 USD（ET，延迟时显示“延迟行情”）、港股 HKD（香港时间）、A 股 CNY（北京时间）；按市场自动换算成交量/额与市值单位。
- **配色切换**：红涨绿跌 / 绿涨红跌，选中状态本地保存。
- **屏幕常亮**：设置页开/关胶囊，通过 `@system.brightness.setKeepScreenOn` 生效，默认开启。
- **搜索添加**：内建输入法输入股票代码、英文缩写或中文名（如 `NVDA`、`700`、`600519`、`TENCENT`、`茅台`），点击“搜索”列出结果，点击结果行添加；内置 274 条目录（美股 140 / 港股 60 / A 股 74）。
- **首页底部布局**：刷新状态行贴底，底部渐隐遮罩 + 黑色底栏 + 悬浮设置按钮，列表向下渐隐。
- **版本与声明**：设置页显示版本号 `轻鸿股票 v1.0.5 (1005)`、作者：豚鼠、三行数据来源与风险声明。

## 技术要点

- HarmonyOS **liteWearable** 纯 JS 应用（API 23+，`rect / 408×480`，仅深色）。
- 单页面四视图（首页 / 详情 / 设置 / 添加），无路由库，页面内自行管理返回与右滑手势。
- **纯 ES5 且零正则字面量**：FIT 5 Pro 的 ACELite JS 引擎遇到 `/.../` 字面量会导致整页 `Eval JS file failed` → 黑屏；`String.prototype.trim` 亦用逐字符实现替代。`tools/check-lite-compat.js` 在 smoke 与构建校验中自动扫描源码及最终 HAP 内 JS。
- 添加页 `input` 遵循 Lite 输入法约束：首帧常驻（`show="{{showAdd}}"`）、无响应式 `value` 绑定、输入只写非响应式字段，点“搜索”后才 `setData` 结果列表。
- 行情来自腾讯财经公开接口：`qt.gtimg.cn` 批量报价 + `web.ifzq.gtimg.cn` 分时（`usMinute` / `hkMinute` / `minute`）。
- 构建工具链：DevEco Studio 26.0.1.450 / SDK 26.0.1.130 / hvigor 6.26.22；产物为未签名 `.app` / `.hap`。

## 项目结构

```text
AppScope/                         应用级配置（包名 com.liteharmony.stocks、图标、名称）
entry/src/main/
  config.json                     模块配置（versionCode 1005 / versionName 1.0.5）
  resources/                      字符串、颜色、图标资源
  js/MainAbility/
    app.js
    common/                       行情 quote.js、目录 catalog.js、常亮 screen.js、存储 store.js、网络 net.js 等
    pages/index/                  唯一页面 index.hml / index.css / index.js
docs/
  design-spec.md                  设计与安全区评审规格
  images/                         README 截图与发布图标
frames/                           设计预览图（gen_assets.py 生成）
tools/
  build.ps1 / build.cmd           构建入口（smoke → hvigor release → pack-app → verify-build）
  smoke.js                        静态与逻辑回归测试（171 项）
  check-lite-compat.js            Lite JS 兼容性扫描（零正则 / 纯 ES5）
  pack-app.ps1 / verify-build.ps1 打包未签名 .app 与产物校验
  capture-frame.js                无头模拟器抓帧
  gen_release_icon.py             生成 1024×1024 发布图标
  fixtures/                       三市场报价/分时真实响应样本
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
   node tools\smoke.js          # 预期 171 passed, 0 failed
   node tools\check-lite-compat.js
   ```

3. 未签名产物输出到 `dist/unsigned/轻鸿股票-v1.0.5-unsigned-final.app` 与 `.hap`，使用自己的签名工具签名后安装到手表。

> 注意：工程路径不要包含中文，否则 hvigor 会报 `00306003`。

## 安装说明

- 仓库不直接托管签名后的安装包；请使用 DevEco Studio 或自制签名工具对构建产物自行签名。
- 包名为 `com.liteharmony.stocks`，与早期 `com.example.wriststocks` 的“腕上行情”不互通；如手表上装有旧包，建议先卸载。
- 建议真机重点验证：应用图标与名称、添加股票页输入法弹起与搜索、三市场实时报价刷新、屏幕常亮开关、首页底部渐隐效果。

## 数据与免责声明

- 行情数据来自腾讯财经公开接口，可能存在延迟、限流、变更或不可用；应用会在美股返回 `delay` 标记时提示“延迟行情”。
- 本项目为个人学习与自用项目，不提供任何投资建议，不承诺交易所直连实时行情或服务可用性（SLA）。据此操作，风险自担。
- 应用仅面向非商业用途；请勿用于商业发行或违反相关数据服务条款的用途。

## 版本

- **v1.0.5（1005）**：正式更名“轻鸿股票”，包名改为 `com.liteharmony.stocks`（vendor `liteharmony`），设置页新增“作者：豚鼠”，版本行 `轻鸿股票 v1.0.5 (1005)`；新增发布图标生成脚本。
- **v1.0.4（1004）**：首页底部状态行贴底 + 渐隐遮罩 + 黑色底栏；设置页新增屏幕常亮、版本号与数据来源声明；修复“添加股票”崩溃并改为内建输入法搜索；行情扩展至美股 + 港股 + A 股。
- **v1.0.3（1003）**：修复 Lite JS 引擎不支持正则字面量导致的黑屏，新增 Lite 兼容性检查。
- **v1.0.0 – v1.0.2**：首版自选股与美股分时行情、圆形应用图标与颜色资源补齐。

---

作者：**豚鼠** · 应用名称：**轻鸿股票** · 包名：`com.liteharmony.stocks`