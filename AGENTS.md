# AGENTS.md — 轻鸿股票（工程目录 WristStocks）

纯 JS `liteWearable` 应用，目标 **HUAWEI WATCH FIT 5 Pro**（408×480 方屏）与 **HUAWEI WATCH GT 系列圆屏**
（466×466 / 454×454 / 390×390，按 466 基准等比缩放）。API 23+，仅深色。
应用显示名称 `轻鸿股票`，包名 `com.liteharmony.stocks`，vendor `liteharmony`，作者 豚鼠；
当前版本 **1.0.8（versionCode 1008）**（1.0.3 起真机可安装可运行）。

## 工程位置与构建

- 工作副本：`C:\Users\Administrator\Documents\DevEcoStudioProjects\WristStocks`（目录名沿用旧代号；
  hvigor 拒绝中文路径，不要放进中文目录）。
- 构建（PowerShell 7）：`pwsh -NoProfile -ExecutionPolicy Bypass -File .\tools\build.ps1`
  依次执行 smoke → hvigor release `assembleHap` → `pack-app.ps1` → `verify-build.ps1`（可 `-SkipSmoke`）。
- 产物：`dist\unsigned\轻鸿股票-v1.0.8-unsigned-final.app` 与 `.hap`。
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
   真机安装上限 112KB（浏览器 1.2.0.r reader 约 99KB 已实机运行）。**v1.0.7 当前 release 页面 JS 112,081 B（约 109.5KB），距上限仅约 2.6KB**，新增功能必须严格控制 HML 绑定字段与页面 JS 体积（多用 `for` 循环 + 复用 `g` 字段），并保持 `verify-build.ps1` 检查通过。
8. 每次发版必须升 versionCode（同号覆盖不同内容曾导致真机安装崩溃重启）。**自制签名工具会把签名包 `config.json` 的 `app.version.code` 归零并把 `app.bundleName` 统一改为 `drt.sign.2diy.nexus.ymarv`**；安装前先卸载旧版轻鸿股票，避免覆盖安装异常。
9. **打包配置保持 v1.0.5 可安装基线（v1.0.8 经验）**：本地 DIY 签名安装链路对多值 `distroFilter`（`screenShape` rect+circle、`screenWindow` 4 个分辨率）或较长 `app_desc` 可能校验失败，v1.0.6/v1.0.7 因此安装失败；`config.json` 的 `distroFilter` 保持单值 `rect` / `408*480`，`app_desc` 保持短描述（18 字以内）。GT 圆屏布局由运行时 `common/layout.js` 适配，不依赖 distroFilter；如需上架应用市场向 GT 分发，另用市场分发配置。
9. **Lite JS 堆上限 512KB（524288 B）**：`Simulator.exe -hs` 最大只接受 524288，模拟器 OOM 日志为
   `[JS Exception]: JS HEAP OOM`，常出现在 WebSocket 抓帧触发重绘时。不要常驻大量对象/长字符串；
   目录用紧凑 RAW 按需解析（`common/catalog.js`），详情指标行用 `indicatorRows/extraRows` 循环渲染，
   详情三页按 `detailPage` 条件挂载，页面不保留 `_geo` 数值表（只用 px 字符串 `g`）。
   **详细看图（v1.0.7）额外约束**：进入详细图必须清空紧凑图数据（`hasChart/showCandleChart/kCandles/kStartText/kEndText`），
   HML 用 `if="{{!showChart}}"` 同时卸载 `detail-swiper`（含 3 个 pager）与页码点；详细图最多同时画 **20 根**蜡烛
   （每根影线+实体 2 个 DOM，30 根必 OOM），因此 `Kline.zoomLevels` 日/月上限 20、年上限 10；详细图 overlay 不放
   重复 nav/title，复用 overlay 之后的共享导航（`onBack` 在 `showChart` 时优先 `onCloseChart`）。
10. **Lite CSS / 组件坑**：
    - `<stack>` 不按 flex 排布子项 → 横向排列外层（周期胶囊行、常亮行、控件行等）用 `<div>`；周期胶囊本身与
      详细图控件用 `<stack>` 作 flex 子项并内嵌绝对定位 `<text>` 实现精确居中（`left:0; top:g.tabTextTop; width:g.tabW; height:g.tabTextH; line-height:g.tabLh; text-align:center`）；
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
  不改源码/交付包）。本机 `%TEMP%\ws107-run.ps1` 是封装好的 helper（参数 `-Inject -Tag -Shape -W -H -Port -Count -Out -Heap -DelayMs`）；
  `%TEMP%\ws106-inject\*.js` 是已生成的真实 fixture 注入（`home.js`/`settings.js`/`add.js`/`detail_packed24.js`/
  `detail_month_packed.js`/`detail_year.js`/`detail_minute.js`/`detail_hkday_packed.js`/`detail_cn*_packed.js`/
  `detail_page2.js`/`detail_page3.js`）；`%TEMP%\ws107-inject\*.js` 为详细看图注入（`full_day40.js`/`full_day40_zoomout.js`/
  `full_month60_zoomin_pan.js`/`full_month60_zoomout.js`/`full_year.js`/`full_minute.js`/`close_day40.js`）。
  大 JSON 注入在 512KB 堆下会 OOM，用紧凑 `PK` 字符串 + 精简 bar 对象。FIT 抓帧注意 `-Shape rect -W 408 -H 480`（勿误传 408×408）。

## 当前状态（1.0.7）

| 项 | 状态 |
|---|---|
| 源码 / UI / 功能 | 1.0.7 完成（周期胶囊文字居中；点击图表进入详细看图：大蜡烛图/三档价格刻度/OHLC+量+根数/周期切换/`− + < >` 缩放翻看/返回关闭；FIT 与 GT 466/454/390 几何同步） |
| `node tools\smoke.js` | **343 passed, 0 failed** |
| release 构建 + BIN-only + verify（含兼容性检查） | 通过（HAP 46,433 B / APP 39,726 B；页面 JS 112,081 B < 112KB） |
| 模拟器（无头 CLI，-hs 524288，最终 HAP） | FIT 408×480：首页/设置/添加/紧凑日K/紧凑分时/紧凑月K/年K/详细日K 16/40 根/详细日K 20/40 根/详细月K 10/60 根（放大+前移）/详细月K 20/60 根/详细年K 5/5/详细分时/详细图关闭恢复紧凑日K 正常/港股 HK00700 日K/A股 SH600519 年K 均正常；GT 466：首页/设置/紧凑日K/详细日K/详细月K 放大前移/详细年K/详细图关闭恢复正常；GT 454：首页/紧凑日K/详细日K；GT 390：首页/紧凑日K/详细日K/详细年K；全部无 JS 异常/OOM |
| 真机 | 1.0.3 已确认可安装可运行；1.0.7 待用户自行签名安装后复验（详细看图点击/缩放/翻看/返回、周期胶囊居中、GT 圆屏与表冠交互） |

## 产品事实

- 默认自选 NVDA、AAPL、TSLA；最多 6 只；重复/非法代码拒绝。
- 三市场：美股（`NVDA`，USD，ET，usMinute）、港股（`HK00700` 5 位、可输 700，HKD，香港时间，hkMinute）、
  A 股（`SH600519`/`SZ000001`/`SZ300750`，CNY，北京时间，minute）。`normalizeSymbol` 支持纯数字输入：
  ≤5 位补 0 为港股；6 位 6/9/5 开头→SH、0/1/2/3 开头→SZ；字母开头为美股。
- 报价/分时：腾讯 `qt.gtimg.cn` 批量报价（`q=usNVDA,hk00700,sh600519`）+
  `web.ifzq.gtimg.cn/appstock/app/{usMinute|hkMinute|minute}/query` 分时；美股标记 `delay` 时显示“延迟行情”；不伪造价格。
- K 线（`common/kline.js`）：`web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=<code>,<period>,,,<count>,qfq`
  （港股路径 `hkfqkline/get`；美股代码带交易所后缀如 `usNVDA.OQ`，缺失先 `.OQ` 后回退 `.N`）。
  日K/月K 请求 60 根，紧凑视图展示最近 24 根；年K 请求 240 根月K按自然年聚合展示最近 10 年；
  响应内 `qt` 同时更新报价；剔除前复权 ≤0 的历史行；月K/年K 不自动轮询，手动刷新，失败保留旧数据并提示。
- 详细看图（v1.0.7，`pages/index/index.js` + `common/kline.js`）：
  - 入口：紧凑图表的 `chart-box` / `chart` / `k-chart` 绑定 `onclick="onOpenFullChart"`；仅 `view==='detail' && !showChart` 生效，
    `_chartLevel=-1`、`_chartEnd=0`，清空紧凑图数据后 `updateFullChart()`。
  - 数据：`Kline.zoomLevels(period)` 日/月 `[6,10,16,20]`、年 `[4,6,8,10]`；`defaultZoomIndex` 目标 16/8，
    数据不足目标时向上取一次显示全部的最小档，超过目标取 ≤ 目标最大档；`windowBars(bars,count,endOffset)` 截取
    `[total-offset-count, total-offset)`；`axisPrice` 千元以上 1 位小数、≥10000 缩写 k；`volumeShort` 亿/万缩写。
  - K 详细图：`fullCandles` 蜡烛（`fullCandleChart`），`fullAxisRows` 三档价格（max / 中值 / min），
    `fullInfoRows` 两行：`开 高 低` / `收 量 可见/总根`；`fullStartText/fullEndText` 区间首尾日期。
  - 控件：`ctrlButtons` 固定四个 `− + < >`，`onCtrl(0..3)` 分别 `onZoomOut / onZoomIn / onPanOlder / onPanNewer`。
    `−` `stepZoom(+1)` 显示更多根（视图缩小），`+` `stepZoom(-1)` 放大（显示更少根），自动跳过有效根数不变档位；
    `<` `panChart(+1)` 向更早、`>` `panChart(-1)` 向更新，步长 `max(1,floor(visible/2))`，clamp 到 `[0,total-visible]`；
    可用状态颜色 `CTRL_ON=#FFFFFF` / `CTRL_OFF=#4A4A4E`。
  - 分时详细图：`fullMinuteChart` 复用 `chartSets` 在 `fullPlotW×fullPlotH` 放大绘制；不显示 K 线刻度/信息/控件。
  - 周期胶囊：紧凑详情与详细图共用 `periodTabs`（`{key,label,bg,fg}`），`onPeriodTab(index)` → `onPeriod(key)`；
    详细图切周期时重置 `_chartLevel=-1/_chartEnd=0` 并刷新数据。
  - 关闭：共享返回 `onBack` 在 `showChart` 时调 `onCloseChart` → `showChart=false`、`clearFullChart(false)`、
    `updateDetail(selected)` 恢复紧凑图与数据集，再 `applyCrown()`。详细图无独立 nav/title，复用共享导航。
  - 布局（`common/layout.js`）：复用 `chartBoxX/chartBoxW`、`periodX/W/H`、`tabW/H/R/Fs/Lh/tabTextH/tabTextTop`、
    `kDateH/Fs/Lh`；FIT：`fullChartY 96 / fullChartH 200 / fullPlotW 294 / fullPlotH 200 / fullAxisX 298 / fullAxisW 54 /
    fullDateY 296 / fullInfo1Y 316 / fullInfo2Y 338 / fullPeriodY 364 / ctrl (28,410,352×44)`，4 按钮 `82×44 r22` 字号 26，
    文字 `top 6`；ROUND 466 基准：`fullChartY 126 / fullChartH 158 / fullPlotW 268 / fullPlotH 158 / fullAxisX 272 / fullAxisW 48 /
    fullDateY 286 / fullInfo1Y 304 / fullInfo2Y 324 / fullPeriodY 346 / ctrl (111,388,244×36)`，4 按钮 `52×36 r18` 字号 22，
    文字 `top 5`；其余尺寸按 `round(base*min(w,h)/466)` 缩放。
- 周期胶囊文字居中：`.period-tab` 改为 `<stack>` 仅保留背景色；内部 `<text class="period-text">` 绝对定位
  `left:0; top:g.tabTextTop; width:g.tabW; height:g.tabTextH; line-height:g.tabLh; text-align:center`。
  FIT 胶囊 40 高：`tabLh 30 / tabTextH 30 / tabTextTop 5`；ROUND 466 基准 36 高：`tabLh 26 / tabTextH 26 / tabTextTop 5`。
  GT390 无需额外补偿（曾加 `if(w<=400) tabTextTop-=2` 经像素测量反而偏上，已回退）。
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
  `轻鸿股票 v1.0.7 (1007)`（y=336, h26, 22px）、作者行 `作者：豚鼠`（y=360, h26, 22px, #BFBFBF）、
  三行声明（21px，y=386/406/426）。
- 应用标识：`AppScope/app.json5` 与 `entry/src/main/config.json` 的 bundleName `com.liteharmony.stocks`、
  vendor `liteharmony`、versionCode 1007 / versionName 1.0.7；`distroFilter` 含 rect `408*480` 与 circle
  `466*466 / 454*454 / 390*390`。
- 最近一次发布产物（v1.0.7）：HAP 46,433 B SHA256 `CA690BE17045040122F27729A7250ADB111969D5598FF056DBF4686A239085D4`；
  APP 39,726 B SHA256 `202FA323527EA2F7BFA0B2C3914B96B9E4EE168443BCF265C649473CFA237263`。