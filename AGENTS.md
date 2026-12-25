# AGENTS.md — 轻鸿股票（工程目录 WristStocks）

纯 JS `liteWearable` 应用，仅适配 **HUAWEI WATCH FIT 5 Pro 方屏 408×480** 与 **HUAWEI WATCH GT 圆屏 466×466**（不再含 454/390）。兼容基线 **API 10**（`4.0.0(10)`）/ 目标 API 23，仅深色。
应用显示名称 `轻鸿股票`，包名 `com.liteharmony.stocks`，vendor `liteharmony`，作者 豚鼠；
当前版本 **1.1.1（versionCode 1101）**。

## 工程位置与构建

- 工作副本：`C:\Users\Administrator\Documents\DevEcoStudioProjects\WristStocks`（目录名沿用旧代号；hvigor 拒绝中文路径）。
- 构建：`pwsh -NoProfile -ExecutionPolicy Bypass -File .\tools\build.ps1`
  依次执行 smoke → hvigor release `assembleHap` → 原始 HAP 校验（8 页 JS `<48KB` 且 8 页 `.bc` 存在）→ `pack-app.ps1` → `verify-build.ps1`。
- 最终未签名产物：`dist\unsigned\轻鸿股票-v1.1.1-unsigned-final.app` / `.hap`（BIN-only，22 条目、0 PNG、0 `.bc`）。
- 发布图标：`python tools\gen_release_icon.py <输出路径>` 生成 1024×1024 `应用图标.png`（沿用 1.0.5 设计）。
- node：`C:\Program Files\Huawei\DevEco Studio\tools\node\node.exe`；工具链 DevEco Studio 26.0.1.450 / SDK 26.0.1.130 / hvigor 6.26.22。
- Git：`origin=https://github.com/ydbeggar/LiteHarmonyStocks.git`；`.sign/` 禁止提交（已在 `.gitignore`）。本机 7897 代理经常未监听，直连推送失败时重试或临时 `-c http.proxy=<可用端口>`。

## 平台硬限制（踩坑，务必遵守）

1. **禁止正则字面量**：`/.../` 会让整页 `Eval JS file failed` → 黑屏。`String.prototype.trim` 也用逐字符实现替代（`common/quote.js` 的 `isBlank/trimBlank`）。
2. **纯 ES5**：只用 `var`/`function`，不用箭头函数、模板字符串、`const/let/class`、Promise/async。
3. **防回归**：`tools/check-lite-compat.js` 扫描源码与最终 HAP 内 JS；smoke 与 verify-build 已接入。
4. **单页 JS < 48KB（v1.0.9 安装“转换BC文件失败”的根因，v1.0.10+ 保持）**：Lite Wearable 官方错误码 34 规定单个 js 页面不得超过 48KB；v1.0.6（98,837 B）/v1.0.7/v1.0.8（112,081 B）单页超限导致安装 BC 转换失败。华为文档提到 API 23 起**预览器**取消 48KB 限制，但手表安装链在 v1.0.9 拆分后才实测成功，因此 v1.1.1 继续保持 8 页拆分与 `<48KB` 校验（不做单页合并实验）。`tools/build.ps1` 校验原始 HAP 8/8 页 JS `<48KB` 且同名 `.bc` 存在，`tools/verify-build.ps1` 强制 `<48KB`。新增功能必须严格控制各页 JS 体积（v1.1.1 最大 47,042 B，余量很小）。打包时 `pack-app.ps1` 按 v1.0.5 惯例移除 `.bc`。
5. **静态多页架构（8 页）**：FIT 与 ROUND 各 4 页，共 8 页（`index/detail/add/settings` 与 `index_r/detail_r/add_r/settings_r`），全部列入 `entry/src/main/config.json` 的 `module.js.pages`。启动入口 `pages/index/index`；检测圆屏后 `common/nav.js` 用 `router.replace` 进入 `pages/index_r/index_r`；`index_r.js` 不得再带重定向分支（会自重定向/OOM）。**详细看图模式已于 v1.0.10 删除**，不要恢复 `pages/fullchart*`、`Nav.FULL`、`onOpenFullChart` 或图表点击跳转。
6. **跨页状态交接（v1.0.10 修复“点任意股票都进 NVDA”的关键）**：
   - FIT 5 Pro 的 `@system.router` 只有 `replace/replaceUrl`，**没有 `getParams`**；不要用 router 传参。
   - 多页各自独立运行，`globalThis.__wsState` 不保证跨页共享。`Session` 只适合同一页面运行时内（例如详情页内切周期/页）。
   - 首页 `onOpen(index)` 必须先用 `Store.saveActiveSymbol(symbol, done)` 把点击标的写入 `@system.storage` 的 `ws_active_symbol`（`index`/`index_r` 都要 `import Store`，缺少 import 时 `try/catch` 会静默吞错），v1.1.1 起同时用 `Store.saveActiveQuote(quote)` 把轻量报价写入 `ws_active_quote`（<128 字节），完成后再 `Nav.go(Nav.DETAIL)`，带防重与 200ms 超时兜底。
   - 详情页 `onInit` 在已有 `_state.detail.symbol` 时沿用；否则 `Store.loadActiveSymbol(function(symbol, rawQuote){...})` 读取交接值，并用 `Quote.unpackBrief(rawQuote, symbol)` 校验标的后恢复缓存报价；仍读不到才回退 `symbols[0]`；页面用 `_layoutReady && _symbolReady` 门控，`ready=true` 后再挂载舞台，避免首帧误显示 NVDA。
   - smoke 有独立运行时的端到端回归：首页 `onOpen(1)` 写入 `ws_active_symbol=AAPL`，随后 `Session._reset()` 模拟新页面运行时，detail/detail_r 必须分别绑定对应标的。
7. **控件文字居中（v1.0.10 起，v1.1.0 全量覆盖）**：
   - 所有带文字的可点击控件必须为 `<stack class="...-button"><text class="...-text">...</text></stack>` + 绝对定位文字；禁止用 `div`/flex/整高 `line-height` 居中（真机会偏上/偏左）。公式 `top = (容器高 − 行高) / 2`，文字 `left:0; width:容器宽; text-align:center`。
   - FIT（408×480）：状态胶囊 `(28,402,250×60)` / `.status-text` `top:15px; 250×30; f24/lh30`；取消订阅 `(28,352,352×84)` / `.remove-text` `top:21px; 352×42; f32/lh42`；空状态“添加股票” `(352×96)` / `.primary-text` `top:27px; 352×42; f32/lh42`；添加页“搜索” `(284,112,96×76)` / `.search-text` `top:19px; 96×38; f30/lh38`；设置页“开/关” `(82×52)` / `.keep-opt-text` `top:9px; 82×34; f26/lh34`。
   - ROUND（466×466）：状态胶囊 `(113,314,240×36)` / `.status-text` `top:6px; 240×24; f20/lh24`；取消订阅 `(113,336,240×64)` / `.remove-text` `top:16px; 240×32; f24/lh32`；空状态“添加股票” `(260×68)` / `.primary-text` `top:18px; 260×32; f24/lh32`；添加页“搜索” `(291,112,86×62)` / `.search-text` `top:15px; 86×32; f24/lh32`；设置页“开/关” `(62×40)` / `.keep-opt-text` `top:6px; 62×28; f21/lh28`；添加结果行 60px 卡片内 `.result-symbol top:14px h32`、`.result-name/.result-badge top:16px h28`。
   - 周期胶囊 `.period-tab` 与圆钮图标（70/58 圆内 40/34 图标居中）同样遵循此规则；新增按钮必须沿用，改几何同步重算 `top`。smoke 有“全控件居中断言”（8 项）防回归。
8. **Lite HML / CSS 限制**：
   - HML 不允许 class 数据绑定（`class selector does not support data binding`）；几何全部写在各页静态 CSS，行位置用 `style="top: {{item.top}};"`（JS 输出 px 字符串）。唯一允许的 `{{g.*}}` 是原生 `<chart>` 的宽高水平绑定：`style="width: {{g.chartW}}; height: {{g.chartBoxH}};"`。
   - 整段动态 `style="{{...}}"` 不可用，改为字段绑定。
   - `<stack>` 不按 flex 排布子项；横向排列（周期胶囊行、常亮行、控件行）用 `<div>`；胶囊/控件用 `<stack>` 内嵌绝对定位 `<text>` 居中。
   - `list-item` 行高创建时测量一次；不得给 `.stock-item` 写死高度，先用 `ready:false` + `<stack class="stage" if="{{ready}}">` 等 `Layout.init` 后再挂载；根节点加 `if` 不触发重渲染，条件必须放在内部子 stack 上。
   - 页面标题 `.nav-title` 需要 `text-align: center`（缺了会与左上返回圆钮重叠）。
9. **Lite `input` 规则**：`input` 必须首帧在 vdom（`show="{{showAdd}}"` 常驻，不能放在首帧为 false 的 `if/elif` 分支里后创建）；`type` 只写 `text`；绝不能 `value="{{...}}"` 响应式绑定或每次输入 `setData`；输入写实例字段 `_query`，点“搜索”后才刷新结果列表。
10. **可用系统能力**：无 `@system.prompt` / `notification` / `network` / `mediaquery`；`@system.router` 仅 `replace/replaceUrl`（无 `getParams`）；可用 `@system.brightness.setKeepScreenOn`、`@system.device.getInfo`、`@system.storage`（4 方法）。
11. **Lite JS 堆上限 512KB（524288 B）**：`Simulator.exe -hs` 最大 524288，OOM 日志 `[JS Exception]: JS HEAP OOM`。目录用紧凑 RAW 按需解析；详情三页按 `detailPage` 条件挂载；详细看图已删除，不再保留大图 DOM/缩放状态。
12. **版本号与签名**：每次发版升 versionCode；自制签名工具会把签名包 `config.json` 的 `app.version.code` 归零并把 `app.bundleName` 统一为 `drt.sign.2diy.nexus.ymarv`，安装前先卸载旧版轻鸿股票。
13. **原生 `<chart type="line">`**：`chartOptions` 必须保留 `xAxis: {min:0,max:31,display:false}` 与 `yAxis: {min:0,max:100,display:false}`（以及 4px 平滑线 + 白色 headPoint），否则 32 点分时线只画在约 100px 宽；宽度通过 `<chart>` 上绑定 `g.chartW/chartBoxH` 生效。
14. **无头模拟器 `@system.device.getInfo` 晚到**：需 WebSocket 抓帧触发 `HalGetProductModel` 才回调（约 250ms）；首帧可能 blank，抓帧用 `--count 2`。`common/layout.js` 提供 `Layout.init(cb, waitMs)` 形态判定（宽高 1:1 优先判圆屏；仅 408×480 与 466×466）。

## 目录与模块

- `entry/src/main/js/MainAbility/pages/{index,detail,add,settings}`：FIT 408×480 静态页（各含 `.js/.hml/.css`）。
- `entry/src/main/js/MainAbility/pages/{index_r,detail_r,add_r,settings_r}`：GT 466×466 静态页。
- `common/`：`layout.js`（形态判定与绘图数值）、`nav.js`（Fit/Round 路由映射，无 FULL）、`session.js`（同运行时状态）、`market.js`（`fetchKline/fetchMinute/currentQuote`）、`quote.js`、`kline.js`、`catalog.js`、`format.js`、`net.js`、`store.js`（含 `saveActiveSymbol/loadActiveSymbol`）、`screen.js`、`crown.js`、`gesture.js`。
- `common/layout.js` 数值：FIT `{round:false,shape:'rect',w:408,h:480,chartW:352,chartH:88,chartBoxH:106}`；ROUND `{round:true,shape:'circle',w:466,h:466,chartW:320,chartH:84,chartBoxH:102}`（已无 `fullW/fullH`）。
- `entry/src/main/config.json`：version 1.1.1 / 1101；apiVersion compatible=40000010 / target=60100023；pages 共 8 页；distroFilter `screenShape:["rect","circle"]`、`screenWindow:["408*480","466*466"]`。
- 设置页：配色卡 `.scheme-red/.scheme-green`（FIT y100/190，ROUND y104/180）、`.keep-row`、`.version-line`（`轻鸿股票 v1.1.1 (1101)`）、`.author-line`（`作者：豚鼠`）、`.decl-1/.decl-2/.decl-3` 三行声明。
- 行情与 K 线：`qt.gtimg.cn` 批量报价；`web.ifzq.gtimg.cn` `usMinute/hkMinute/minute` 分时；`fqkline/hkfqkline` 前复权 K 线（日/月 30 根，年由 132 根月K聚合展示最近 10 年）；A 股成交量手×100、成交额万元×1e4、市值亿元×1e8；目录 274 条（US 140 / HK 60 / CN 74）。
- 低 fetch 性能（v1.1.1）：`net.js` 慢网 `SLOW_MS=4000` + `autoBlocked(baseMs)`；手动刷新/进入详情/切换周期强制请求；`market.js` 超时分时/日K/月K 20000ms、年K 25000ms，缓存带 `at`；详情周期缓存 日K/分时 8000ms、月K/年K 300000ms；`@system.storage` 单值必须 <128 字节（`Store.saveActiveQuote` 内含长度保护）。

## 模拟器验证方法（无头 CLI）

- `Simulator.exe`：`C:\Program Files\Huawei\DevEco Studio\sdk\default\hms\previewer\liteWearable\bin\Simulator.exe`；**工作目录必须是 `bin`**（否则 `InitFontEngine` 失败、文字不渲染）。
- 解压最终 HAP 到临时目录，`-j <tmp>\assets\js\MainAbility`，参数示例：
  `-refresh region -projectID 283135113 -ts trace_test_commandPipe -j <js> -s litewearable_<tag> -device liteWearable -shape rect -sd 160 -bn com.liteharmony.stocks -or 408 480 -cr 408 480 -hs 524288 -n entry -url pages/index/index -ilt false -lws <port>`
  圆屏 `-shape circle -or 466 466 -cr 466 466`。
- 抓帧：`node tools\capture-frame.js --port <port> --out <jpg> --timeout 6000 --count 2`。
- 本机 helper：`%TEMP%\ws109-run.ps1`（参数 `-Page -Inject -Tag -Shape -W -H -Port -Count -Out -Heap -DelayMs -AppendCode`；默认 `-Hap` 仍指 v1.0.9，抓当前版本必须显式传 `-Hap`）；它把注入脚本**前置到 staging 的 `assets/js/MainAbility/app.js`**（不要注入页面 JS，否则页面 >48KB 警告/超限），并直接以 `-url pages/xxx/xxx` 启动指定页面。
- 状态注入：`%TEMP%\ws109-state.js` 生成 `%TEMP%\ws109-inject\{home_live,home_clean,detail_day,detail_minute,detail_month,detail_year,detail_p2,detail_p3,add,settings}.js`；v1.0.10 夹具 `%TEMP%\ws110-home.js`（状态行 `19:19:07 已更新`）、`%TEMP%\ws110-aapl-p3.js`；v1.1.0 空状态夹具 `%TEMP%\ws110-home-empty.js`（symbols=[]、loaded=true，用于截取首页空状态“添加股票”按钮）。
- 独立无头模拟器不驱动定时器/网络；日志关注无 `Eval JS file failed` / `JS TypeError` / `JS HEAP OOM` / `Nothing to render`。注意：详情日K/首页 loaded:true 在 WS 断开后可能打印 teardown 期 `TypeError: Expected a function`，发生在截图完成之后；交付截图优先用无 teardown 报错的夹具（如 `detail_month`、`detail_p3`）。FIT 抓帧注意 `-Shape rect -W 408 -H 480`。

## 当前状态（1.1.1）

| 项 | 状态 |
|---|---|
| 源码 / UI / 功能 | 1.1.1 完成：API 10 基线（compatible 40000010 / target 60100023 / minPlatformVersion=10）+ 低 fetch 性能优化（慢网节流、轻量报价交接、周期缓存、K线载荷减半、超时放宽）；8 页静态架构、无详细看图 |
| `node tools\smoke.js` | **300 passed, 0 failed**（新增 API 10 配置、brief 报价、Net 慢网、Market 超时/条数、详情缓存、版本等 14 项） |
| 完整构建 + 原始 HAP 校验 + verify | 通过；8/8 页 JS < 48KB（最大 47,042 B）且 8/8 页 `.bc` 转换成功；BIN-only HAP 22 条目 / 0 PNG / 0 `.bc`；Lite 兼容性扫描通过；verify-build 校验 API/版本/distroFilter 通过 |
| 最终产物 | HAP 118,695 B SHA256 `31434FCE3E9A5E6EE93ECA07FA56632359BD596AF250942B2A6265A53E71FDF1`；APP 108,263 B SHA256 `163DEB025645509AB38543981E71047B4C737F9684FEE8ED5CC9E5444AA742BE` |
| 模拟器验收（-hs 524288，最终 HAP） | FIT 408×480：首页、首页空状态、日K、分时、月K、年K、详情第 3 页、设置页（v1.1.1 (1101)）、添加页；GT 466×466：首页、首页空状态、日K、详情第 3 页、设置页、添加页；全部 errlines=0（15 张截图随交付归档）；详情抓帧以符合 v1.1.1 载荷上限且带当前 `at` 的缓存样本验证新鲜缓存路径 |
| 真机 | v1.1.0 待验；v1.1.1 待用户自行签名安装验收（重点：API 10 真机安装运行、弱网节流与详情缓存报价首帧、K 线载荷与周期缓存） |

## 文档与交付

- 工程文档：`README.md`、`使用说明.txt`、`docs/design-spec.md`（含 §16 v1.1.1）、`docs/v1.1.1.md`；`docs/v1.1.0.md`、`docs/v1.0.10.md`、`docs/v1.0.9.md` 保留为历史记录。
- `docs/images/` 已更新为 v1.1.1 截图（首页/日K/分时/月K/年K/设置/添加/详情第3页/GT466 首页与日K等）。
- 工作区交付：`C:\Users\Administrator\Documents\轻鸿蒙开发\交付-轻鸿股票-v1.1.1\`（`.app/.hap`、应用图标、FIT 与 GT466 抓帧、使用说明、design-spec、v1.1.1 说明、源码 ZIP）；桌面放 `轻鸿股票-v1.1.1-unsigned-final.app` / `.hap` 与 `应用图标.png`。
- Git：本地 main 提交并打附注 tag `v1.1.1`；`.sign/` 不提交；推送 GitHub 视本机网络情况执行。
