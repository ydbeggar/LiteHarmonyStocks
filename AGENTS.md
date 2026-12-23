# AGENTS.md — 轻鸿股票（工程目录 WristStocks）

纯 JS `liteWearable` 应用，仅适配 **HUAWEI WATCH FIT 5 Pro 方屏 408×480** 与 **HUAWEI WATCH GT 圆屏 466×466**（不再含 454/390）。API 23+，仅深色。
应用显示名称 `轻鸿股票`，包名 `com.liteharmony.stocks`，vendor `liteharmony`，作者 豚鼠；
当前版本 **1.0.9（versionCode 1009）**。

## 工程位置与构建

- 工作副本：`C:\Users\Administrator\Documents\DevEcoStudioProjects\WristStocks`（目录名沿用旧代号；hvigor 拒绝中文路径）。
- 构建：`pwsh -NoProfile -ExecutionPolicy Bypass -File .\tools\build.ps1`
  依次执行 smoke → hvigor release `assembleHap` → 原始 HAP 校验（10 页 JS `<48KB` 且 10 页 `.bc` 存在）→ `pack-app.ps1` → `verify-build.ps1`。
- 最终未签名产物：`dist\unsigned\轻鸿股票-v1.0.9-unsigned-final.app` / `.hap`（BIN-only，24 条目、0 PNG、0 `.bc`）。
- 发布图标：`python tools\gen_release_icon.py <输出路径>` 生成 1024×1024 `应用图标.png`（沿用 1.0.5 设计）。
- node：`C:\Program Files\Huawei\DevEco Studio\tools\node\node.exe`；工具链 DevEco Studio 26.0.1.450 / SDK 26.0.1.130 / hvigor 6.26.22。
- Git：`origin=https://github.com/ydbeggar/LiteHarmonyStocks.git`；`.sign/` 禁止提交（已在 `.gitignore`）。本机 7897 代理经常未监听，直连推送失败时重试或临时 `-c http.proxy=<可用端口>`。

## 平台硬限制（踩坑，务必遵守）

1. **禁止正则字面量**：`/.../` 会让整页 `Eval JS file failed` → 黑屏。`String.prototype.trim` 也用逐字符实现替代（`common/quote.js` 的 `isBlank/trimBlank`）。
2. **纯 ES5**：只用 `var`/`function`，不用箭头函数、模板字符串、`const/let/class`、Promise/async。
3. **防回归**：`tools/check-lite-compat.js` 扫描源码与最终 HAP 内 JS；smoke 与 verify-build 已接入。
4. **单页 JS < 48KB（v1.0.9 安装“转换BC文件失败”的根因）**：Lite Wearable 官方错误码 34 规定单个 js 页面不得超过 48KB；v1.0.6（98,837 B）/v1.0.7/v1.0.8（112,081 B）单页超限导致安装 BC 转换失败。v1.0.9 已拆为 10 个静态页面，最大页面 45,819 B；`tools/build.ps1` 校验原始 HAP 10/10 页 JS `<48KB` 且同名 `.bc` 存在，`tools/verify-build.ps1` 强制 `<48KB`。新增功能必须严格控制各页 JS 体积，不可再合并回单页。打包时 `pack-app.ps1` 按 v1.0.5 惯例移除 `.bc`。
5. **静态多页架构**：FIT 与 ROUND 各 5 页，共 10 页（`index/detail/fullchart/add/settings` 与 `index_r/detail_r/fullchart_r/add_r/settings_r`），全部列入 `entry/src/main/config.json` 的 `module.js.pages`。启动入口 `pages/index/index`；检测圆屏后 `common/nav.js` 用 `router.replace` 进入 `pages/index_r/index_r`；`index_r.js` 不得再带重定向分支（会自重定向/OOM）。页面间状态走 `common/session.js`（`globalThis.__wsState`）。
6. **Lite HML / CSS 限制**：
   - HML 不允许 class 数据绑定（`class selector does not support data binding`）；几何全部写在各页静态 CSS，行位置用 `style="top: {{item.top}};"`（JS 输出 px 字符串）。唯一允许的 `{{g.*}}` 是原生 `<chart>` 的宽高水平绑定：`style="width: {{g.chartW}}; height: {{g.chartBoxH}};"`（详细图 `g.fullW/g.fullH`）。
   - 整段动态 `style="{{...}}"` 不可用，改为字段绑定。
   - `<stack>` 不按 flex 排布子项；横向排列（周期胶囊行、常亮行、控件行）用 `<div>`；胶囊/控件用 `<stack>` 内嵌绝对定位 `<text>` 居中。
   - `list-item` 行高创建时测量一次；不得给 `.stock-item` 写死高度，先用 `ready:false` + `<stack class="stage" if="{{ready}}">` 等 `Layout.init` 后再挂载；根节点加 `if` 不触发重渲染，条件必须放在内部子 stack 上。
   - 页面标题 `.nav-title` 需要 `text-align: center`（缺了会与左上返回圆钮重叠）。
7. **Lite `input` 规则**：`input` 必须首帧在 vdom（`show="{{showAdd}}"` 常驻，不能放在首帧为 false 的 `if/elif` 分支里后创建）；`type` 只写 `text`；绝不能 `value="{{...}}"` 响应式绑定或每次输入 `setData`；输入写实例字段 `_query`，点“搜索”后才刷新结果列表。
8. **可用系统能力**：无 `@system.prompt` / `notification` / `network` / `mediaquery`；单页时代曾考虑 router 不可用，但 v1.0.9 已确认 `router.replace` 可用于多页跳转（`common/nav.js`）。可用 `@system.brightness.setKeepScreenOn`、`@system.device.getInfo`。
9. **Lite JS 堆上限 512KB（524288 B）**：`Simulator.exe -hs` 最大 524288，OOM 日志 `[JS Exception]: JS HEAP OOM`。目录用紧凑 RAW 按需解析；详情三页按 `detailPage` 条件挂载；详细看图页独立后不再与紧凑图共用 DOM；详细图最多同时画 20 根蜡烛（每根 2 DOM，30 根必 OOM），故 `Kline.zoomLevels` 日/月上限 20、年上限 10。
10. **版本号与签名**：每次发版升 versionCode；自制签名工具会把签名包 `config.json` 的 `app.version.code` 归零并把 `app.bundleName` 统一为 `drt.sign.2diy.nexus.ymarv`，安装前先卸载旧版轻鸿股票。
11. **原生 `<chart type="line">`**：`chartOptions` 必须保留 `xAxis: {min:0,max:31,display:false}` 与 `yAxis: {min:0,max:100,display:false}`（以及 4px 平滑线 + 白色 headPoint），否则 32 点分时线只画在约 100px 宽；宽度通过 `<chart>` 上绑定 `g.chartW/chartBoxH`（详情）或 `g.fullW/fullH`（详细图）生效。
12. **无头模拟器 `@system.device.getInfo` 晚到**：需 WebSocket 抓帧触发 `HalGetProductModel` 才回调（约 250ms）；首帧可能 blank，抓帧用 `--count 2`。`common/layout.js` 提供 `Layout.init(cb, waitMs)` 形态判定（宽高 1:1 优先判圆屏；仅 408×480 与 466×466）。

## 目录与模块

- `entry/src/main/js/MainAbility/pages/{index,detail,fullchart,add,settings}`：FIT 408×480 静态页（各含 `.js/.hml/.css`）。
- `entry/src/main/js/MainAbility/pages/{index_r,detail_r,fullchart_r,add_r,settings_r}`：GT 466×466 静态页。
- `common/`：`layout.js`（形态判定与绘图数值）、`nav.js`（Fit/Round 路由映射）、`session.js`（跨页状态）、`market.js`（`fetchKline/fetchMinute/currentQuote`）、`quote.js`、`kline.js`、`catalog.js`、`format.js`、`net.js`、`store.js`、`screen.js`、`crown.js`、`gesture.js`。
- `common/layout.js` 数值：FIT `{round:false,shape:'rect',w:408,h:480,chartW:352,chartH:88,chartBoxH:106,fullW:294,fullH:200}`；ROUND `{round:true,shape:'circle',w:466,h:466,chartW:320,chartH:84,chartBoxH:102,fullW:268,fullH:158}`。
- `entry/src/main/config.json`：version 1.0.9 / 1009；pages 共 10 页；distroFilter `screenShape:["rect","circle"]`、`screenWindow:["408*480","466*466"]`。
- 详细看图布局：FIT 绘图区 `(28,96,294×200)`、刻度 `(298,54)`、日期 y296、信息 y316/338、周期行 y364、控件 `(28,410,352×44)`；ROUND(466) 绘图区 `(73,126,268×158)`、刻度 `(272,48)`、日期 y286、信息 y304/324、周期行 y346、控件 `(111,388,244×36)`。网格线 top 静态写死：FIT `0/100/199px`，ROUND `0/79/157px`。
- 设置页：配色卡 `.scheme-red/.scheme-green`（FIT y100/190，ROUND y104/180）、`.keep-row`、`.version-line`（`轻鸿股票 v1.0.9 (1009)`）、`.author-line`（`作者：豚鼠`）、`.decl-1/.decl-2/.decl-3` 三行声明。
- 行情与 K 线：`qt.gtimg.cn` 批量报价；`web.ifzq.gtimg.cn` `usMinute/hkMinute/minute` 分时；`fqkline/hkfqkline` 前复权 K 线（日/月 60 根，年由 240 根月K聚合）；A 股成交量手×100、成交额万元×1e4、市值亿元×1e8；目录 274 条（US 140 / HK 60 / CN 74）。

## 模拟器验证方法（无头 CLI）

- `Simulator.exe`：`C:\Program Files\Huawei\DevEco Studio\sdk\default\hms\previewer\liteWearable\bin\Simulator.exe`；**工作目录必须是 `bin`**（否则 `InitFontEngine` 失败、文字不渲染）。
- 解压最终 HAP 到临时目录，`-j <tmp>\assets\js\MainAbility`，参数示例：
  `-refresh region -projectID 283135113 -ts trace_test_commandPipe -j <js> -s litewearable_<tag> -device liteWearable -shape rect -sd 160 -bn com.liteharmony.stocks -or 408 480 -cr 408 480 -hs 524288 -n entry -url pages/index/index -ilt false -lws <port>`
  圆屏 `-shape circle -or 466 466 -cr 466 466`。
- 抓帧：`node tools\capture-frame.js --port <port> --out <jpg> --timeout 6000 --count 2`。
- 本机 helper：`%TEMP%\ws109-run.ps1`（参数 `-Page -Inject -Tag -Shape -W -H -Port -Count -Out -Heap -DelayMs -AppendCode`）；它把注入脚本**前置到 staging 的 `assets/js/MainAbility/app.js`**（不要注入页面 JS，否则页面 >48KB 警告/超限），并直接以 `-url pages/xxx/xxx` 启动指定页面。
- 状态注入：`%TEMP%\ws109-state.js` 生成 `%TEMP%\ws109-inject\{home_live,detail_day,detail_minute,detail_month,detail_year,detail_p2,detail_p3,full_day,full_month,full_year,full_minute,add,settings}.js`（`globalThis.__wsState=...`，使用 `tools/fixtures/` 真实响应，每份约 11.75KB）。`home_clean.js` 将 `loaded:false` 以避免无头模拟器无网触发失败状态（报价仍显示，状态行正常）。
- 独立无头模拟器不驱动定时器/网络；日志关注无 `Eval JS file failed` / `JS TypeError` / `JS HEAP OOM` / `Nothing to render`。FIT 抓帧注意 `-Shape rect -W 408 -H 480`。FIT 首页注入 `home_live`（loaded:true）时结束时可能在 WS 断开后出现一条 teardown 期 TypeError；交付截图用 `home_clean.js` 可做到 errlines=0。

## 当前状态（1.0.9）

| 项 | 状态 |
|---|---|
| 源码 / UI / 功能 | 1.0.9 完成：FIT/ROUND 各 5 页静态页；仅 408×480 与 466×466；原生分时图轴范围与满宽恢复；标题居中、设置/fullchart 静态几何修复；取消订阅文字居中 |
| `node tools\smoke.js` | **272 passed, 0 failed** |
| 完整构建 + 原始 HAP 校验 + verify | 通过；10/10 页 JS < 48KB（最大 45,819 B）且 10/10 页 `.bc` 转换成功；BIN-only HAP 24 条目 / 0 PNG / 0 `.bc`；Lite 兼容性 11 文件通过 |
| 最终产物 | HAP 142,088 B SHA256 `C400A07BF827DAF2BE121273C45F271B8F9F770541E285CD4A0D6DECFA1C662F`；APP 133,609 B SHA256 `7BB58A28C91B2B6725F59E875E0F37905659C8916CF4E7961004D04E21AF76DD` |
| 模拟器验收（-hs 524288，最终 HAP） | FIT 408×480：首页/设置/添加/详情分时/日K/月K/年K/指标第2、3页/详细看图日K/月K/年K/分时全部正常；GT 466×466：首页（自动替换 index_r）/设置/添加/详情全周期与三页/详细看图全周期全部正常；无 JS 异常/OOM |
| 真机 | 1.0.5 可安装运行；1.0.6–1.0.8 报“转换BC文件失败”（单页超 48KB）；1.0.9 待用户自行签名安装验收（FIT/GT466 页面跳转、输入法、实时行情/K线、触摸/表冠） |

## 文档与交付

- 工程文档：`README.md`、`使用说明.txt`、`docs/design-spec.md`（含 §12 修正与 §13 v1.0.9）、`docs/v1.0.9.md`。
- 工作区交付：`C:\Users\Administrator\Documents\轻鸿蒙开发\交付-轻鸿股票-v1.0.9\`（`.app/.hap`、应用图标、FIT 与 GT466 最终抓帧、使用说明、design-spec、v1.0.9 说明、源码 ZIP）；桌面放 `轻鸿股票-v1.0.9-unsigned-final.app` / `.hap` 与 `应用图标.png`。
- Git：本地 main 提交并打 tag `v1.0.9`，推送 GitHub；`.sign/` 不提交。