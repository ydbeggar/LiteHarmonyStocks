# AGENTS.md — 轻鸿股票（工程目录 WristStocks）

纯 JS `liteWearable` 应用，目标 **HUAWEI WATCH FIT 5 Pro**（408×480 方屏）与 **HUAWEI WATCH GT 系列圆屏**
（466×466 / 454×454 / 390×390，按 466 基准等比缩放）。API 23+，仅深色。
应用显示名称 `轻鸿股票`，包名 `com.liteharmony.stocks`，vendor `liteharmony`，作者 豚鼠；
当前版本 **1.0.6（versionCode 1006）**（1.0.3 起真机可安装可运行）。

## 工程位置与构建

- 工作副本：`C:\Users\Administrator\Documents\DevEcoStudioProjects\WristStocks`（目录名沿用旧代号；
  hvigor 拒绝中文路径，不要放进中文目录）。
- 构建（PowerShell 7）：`pwsh -NoProfile -ExecutionPolicy Bypass -File .\tools\build.ps1`
  依次执行 smoke → hvigor release `assembleHap` → `pack-app.ps1` → `verify-build.ps1`（可 `-SkipSmoke`）。
- 产物：`dist\unsigned\轻鸿股票-v1.0.6-unsigned-final.app` 与 `.hap`。
- 发布图标：`python tools\gen_release_icon.py <输出路径>` 生成 1024×1024 `应用图标.png`
  （与 launcher 92×92 图标同一设计）。
- node 使用 DevEco 自带：`C:\Program Files\Huawei\DevEco Studio\tools\node\node.exe`。
- 工具链：DevEco Studio 26.0.1.450 / SDK 26.0.1.130 / hvigor 6.26.22。
- Git：`origin=https://github.com/ydbeggar/LiteHarmonyStocks.git`（公开）；本机 7897 代理经常未监听，
  2026-12-23 推送 v1.0.6 时已移除仓库局部 `http.proxy` 并直连推送成功（若直连失败再临时 `-c http.proxy=<可用端口>`）；
  `.sign/` 是签名凭据，禁止提交，已加入 `.gitignore`。

## 平台硬限制（踩坑，务必遵守）

1. **禁止正则字面量**：FIT 5 Pro 的 liteWearable JS 引擎（ACELite，JerryScript 裁剪版）
   遇到任何 `/.../` 字面量会让整页 `Eval JS file failed` → `TypeError: wrong type of argument`
   → `Nothing to render as it is undefined.` → 模拟器/设备黑屏。`String.prototype.trim` 也
   不要用，改用手写逐字符 trim（见 `common/quote.js` 的 `isBlank/trimBlank`）。
   浏览器工程 `LiteHarmonyBrowser` 的全部模块同样零正则，可作为写法参考。
2. **纯 ES5**：只用 `var`/`function`，不用箭头函数、模板字符串、`const/let/class`、Promise/async。
3. **防回归**：`tools/check-lite-compat.js` 扫描源码与最终 HAP 内 JS；smoke 与 verify-build 已接入。
4. **Lite `input` 规则（v1.1.3/1.1.4 浏览器真机经验，1.0.4 遵循）**：
   - `input` 必须首帧就在 vdom（用 `show="{{showAdd}}"` 常驻隐藏），不能放在首帧为 false 的 `if/elif` 分支里后创建，否则拿不到输入法/崩溃；
   - `type` 只写 `text`；**绝不能** `value="{{...}}"` 响应式绑定或每次输入 `setData`（IME 内存尖峰软重启/崩溃）；
   - 输入内容只写实例非响应式字段（`this._query`），点按钮后再 `setData` 结果列表。
5. `.hml` 四个视图挂载于同一页：根 `stack.root` 内是 `<stack class="stage" if="{{ready}}">`（v1.0.6 起），
   再包首页 `if="{{showHome}}"`、详情 `elif="{{showDetail}}"`、设置 `elif="{{showSettings}}"`、
   添加为最后的 `show="{{showAdd}}"`（首帧常驻）。事件/数据字段名必须与 `index.js` 对应。
6. 无 `@system.prompt`、`@system.notification`、`@system.network`、`@system.mediaquery`；
   `router` 不可用，本应用单页四视图自管返回（右滑/返回按钮）。
   可用 `@system.brightness.setKeepScreenOn`（`common/screen.js`），`@system.device.getInfo` 可取屏幕尺寸。
7. 单页 JS 体积：引擎 >48KB 会打印 `File exceeds size limit but allowed on simulator`，只是警告；
   真机安装上限 112KB（浏览器 1.2.0.r reader 约 99KB 已实机运行）。当前 release 页面 JS 约 98KB，接近上限，新增功能必须控制体积、避免无谓膨胀。
8. 每次发版必须升 versionCode（同号覆盖不同内容曾导致真机安装崩溃重启）。
9. **Lite JS 堆上限 512KB（524288 B）**：`Simulator.exe -hs` 最大只接受 524288，模拟器 OOM 日志为
   `[JS Exception]: JS HEAP OOM`，常出现在 WebSocket 抓帧触发重绘时。不要常驻大量对象/长字符串；
   目录用紧凑 RAW 按需解析（`common/catalog.js`），详情指标行用 `indicatorRows/extraRows` 循环渲染，
   详情三页按 `detailPage` 条件挂载，页面不保留 `_geo` 数值表（只用 px 字符串 `g`）。
10. **Lite CSS / 组件坑**：
    - `<stack>` 不按 flex 排布子项 → 横向排列（周期胶囊行、常亮行等）用 `<div>`；
    - 整段动态 `style="{{...}}"` 或 `class="{{...}}"` 在 Lite HML 编译会失败/被丢弃，改用具体字段或固定 class；
    - `list-item` 的行高只在创建时测量一次；先用 FIT 几何建列表再切圆屏会残留 112px 行距。
      因此用 `ready:false` + `stage if="{{ready}}"` 等 `Layout.init` 回调后再挂载，且 CSS 不得给
      `.stock-item` 写死高度（宽高只由 HML 内联的 `g.stockItemW/H` 控制）；
    - 根节点本身加 `if` 条件变化不会触发重渲染，条件必须放在根内部的子 stack 上（stage）。
11. **无头模拟器 `@system.device.getInfo` 晚到**：无头模式下 getInfo 要等 WebSocket 抓帧触发
    `HalGetProductModel` 才回调（约连接后 250ms），600ms watchdog 前能返回；首帧可能是 blank，
    抓帧用 `--count 2` 取第二帧。`common/layout.js` 支持 fallback 后晚到的 device 信息再次通知替换。

## 模拟器验证方法（无头 CLI）

- `Simulator.exe`：`C:\Program Files\Huawei\DevEco Studio\sdk\default\hms\previewer\liteWearable\bin\Simulator.exe`。
- **工作目录必须是 `bin` 目录**（注意路径里 `DevEco Studio` 带空格；否则 `InitFontEngine: Open font path failed`，所有文字不渲染）。
- 解压发布 HAP 到临时目录，`-j <tmp>\assets\js\MainAbility`，参数示例：
  `-refresh region -projectID 283135113 -ts trace_test_commandPipe -j <js> -s litewearable_<tag> -device liteWearable -shape rect -sd 160 -bn com.liteharmony.stocks -or 408 480 -cr 408 480 -hs 524288 -n entry -url pages/index/index -ilt false -lws <port>`
  圆屏用 `-shape circle -or 466 466 -cr 466 466`（或 454/390）。
- 抓帧：`node tools\capture-frame.js --port <port> --out <jpg> --timeout 6000 --count 2`。
  建议启动后 ~200ms 开始重试连接，让 getInfo 在 watchdog 前返回；`-Count 2` 取设备形态确定后的帧。
- 独立无头模拟器不驱动 JS 定时器，`@system.storage.get` 回调也不返回，也不发真实网络请求；
  页面 `onInit` 已预填默认自选保证首屏可见。日志里确认无 `Eval JS file failed` / `JS TypeError` /
  `JS HEAP OOM` / `Nothing to render`。
- 要截详情 K 线/设置/添加页：在临时解包目录的编译后 `pages/index/index.js` 里，于
  `this.rebuildRows();this.showHotResults();this.applyScheme();` 之后注入 staging JS（只改临时 staging，
  不改源码/交付包）。本机 `%TEMP%\ws106-run.ps1` 是封装好的 helper（参数 `-Inject -Tag -Shape -W -H -Port -Count -Out`）；
  `%TEMP%\ws106-inject\*.js` 是已生成的真实 fixture 注入（`home.js`/`settings.js`/`add.js`/`detail_packed24.js`/
  `detail_month_packed.js`/`detail_year.js`/`detail_minute.js`/`detail_hkday_packed.js`/`detail_cn*_packed.js`/
  `detail_page2.js`/`detail_page3.js`）。大 JSON 注入在 512KB 堆下会 OOM，用紧凑 `PK` 字符串 + 精简 bar 对象。

## 当前状态（1.0.6）

| 项 | 状态 |
|---|---|
| 源码 / UI / 功能 | 1.0.6 完成（分时/日K/月K/年K + 蜡烛图、GT 466/454/390 圆屏缩放、Lite 堆优化、ready 门控） |
| `node tools\smoke.js` | **304 passed, 0 failed** |
| release 构建 + BIN-only + verify（含兼容性检查） | 通过（HAP 43,909 B / APP 37,197 B；页面 JS ~98KB） |
| 模拟器（无头 CLI，-hs 524288） | FIT：首页/日K 24根/月K/年K/分时/指标第2,3页/设置/添加 + SH600519 日/月/年K + HK00700 日K 均正常；GT 466：首页/日K/月K/年K/港股日K/A股年K/第2,3页/设置/添加正常；GT 454：首页/日K/设置/添加正常；GT 390：首页/日K/第2,3页/设置/添加正常；均无 JS 异常/OOM |
| 真机 | 1.0.3 已确认可安装可运行；1.0.6 待用户自行签名安装后复验（三市场实时 K 线、GT 圆屏与表冠交互） |

## 产品事实

- 默认自选 NVDA、AAPL、TSLA；最多 6 只；重复/非法代码拒绝。
- 三市场：美股（`NVDA`，USD，ET，usMinute）、港股（`HK00700` 5 位、可输 700，HKD，香港时间，hkMinute）、
  A 股（`SH600519`/`SZ000001`/`SZ300750`，CNY，北京时间，minute）。`normalizeSymbol` 支持纯数字输入：
  ≤5 位补 0 为港股；6 位 6/9/5 开头→SH、0/1/2/3 开头→SZ；字母开头为美股。
- 报价/分时：腾讯 `qt.gtimg.cn` 批量报价（`q=usNVDA,hk00700,sh600519`）+
  `web.ifzq.gtimg.cn/appstock/app/{usMinute|hkMinute|minute}/query` 分时；美股标记 `delay` 时显示“延迟行情”；不伪造价格。
- K 线（`common/kline.js`）：`web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=<code>,<period>,,,<count>,qfq`
  （港股路径 `hkfqkline/get`；美股代码带交易所后缀如 `usNVDA.OQ`，缺失先 `.OQ` 后回退 `.N`）。
  日K/月K 请求 30 根展示最近 24 根；年K 请求 240 根月K按自然年聚合展示最近 10 年；
  响应内 `qt` 同时更新报价；剔除前复权 ≤0 的历史行；月K/年K 不自动轮询，手动刷新，失败保留旧数据并提示。
- 字段口径：A 股成交量接口单位手（×100 股）、成交额万元（×1e4 元）、总市值亿元（×1e8 元），
  f48/f49 是跌停价/量比不能当 52 周高低（显示“—”）；港股成交额港元、总市值亿港元，f48/49 为 52 周高低；
  美股同 f48/49。名称统一用本地目录 `catalog.js`（274 条：US 140 / HK 60 / CN 74），
  1.0.6 起内部存单条紧凑 `RAW` 字符串（`|` 分行、`,` 分列），`search/bySymbol/nameOf/hot` 按需解析。
- 配色红涨绿跌 / 绿涨红跌，`@system.storage` 持久化（`ws_symbols` / `ws_red_up` / `ws_keep_on`）。
- 单页四视图（自选/详情/设置/添加），详情垂直 swiper 三页；FIT 408×480 与 GT 圆屏共用同一套 HML/逻辑，
  所有尺寸走 `common/layout.js` 的 `g.*` px 字符串。
- 首页底部（FIT）：列表 `(16,104,376×376)` + 尾部留白 140；渐隐遮罩 `shader.png (0,348,408×48)`；
  黑色底栏 `(0,396,408×84)`；状态行 `(28,402,250×60)`；设置钮 `(302,390,84×84)`；添加钮 `(302,16,84×84)`。
- 圆屏（`common/layout.js` `ROUND_GEO`，466 基准，其他尺寸按 `round(base * min(w,h)/466)` 逐项缩放）：
  466 下首页标题居中 y34、添加/设置圆钮并排底部 `(146,360,68×68)`/`(252,360,68×68)`、
  列表 `(63,94,340×214)` 行高100/卡片92、shader `(0,276,466×32)`、底栏 y308、状态行 `(113,314,240×36)`；
  详情周期行 `(73,230,320×36)` 四胶囊宽77、图表 `(73,270,320×102)` 绘图高84；设置/添加页同步缩放。
- 设置页（FIT 1.0.5 重排）：红涨/绿涨卡（y=100/190）、屏幕常亮行（y=276, h56）、版本行
  `轻鸿股票 v1.0.6 (1006)`（y=336, h26, 22px）、作者行 `作者：豚鼠`（y=360, h26, 22px, #BFBFBF）、
  三行声明（21px，y=386/406/426）。
- 应用标识：`AppScope/app.json5` 与 `entry/src/main/config.json` 的 bundleName `com.liteharmony.stocks`、
  vendor `liteharmony`、versionCode 1006 / versionName 1.0.6；`distroFilter` 含 rect `408*480` 与 circle
  `466*466 / 454*454 / 390*390`。
- 最近一次发布产物（v1.0.6）：HAP 43,909 B SHA256 `A3AAB4866425D248D201B33B9708ABE181D30C1B66891AEA4AB9216E5A9C2531`；
  APP 37,197 B SHA256 `DB604DB63A3CCA9A09944B458FB3AECB8E53751DB276D4871F8511EBC0ED4846`。