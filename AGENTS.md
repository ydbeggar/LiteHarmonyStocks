# AGENTS.md — 轻鸿股票（工程目录 WristStocks）

纯 JS `liteWearable` 应用，目标 **HUAWEI WATCH FIT 5 Pro**（408×480 rect，API 23+）。
应用显示名称 `轻鸿股票`，包名 `com.liteharmony.stocks`，vendor `liteharmony`，作者 豚鼠；
当前版本 **1.0.5（versionCode 1005）**（1.0.3 起真机可安装可运行）。

## 工程位置与构建

- 工作副本：`C:\Users\Administrator\Documents\DevEcoStudioProjects\WristStocks`（目录名沿用旧代号；
  hvigor 拒绝中文路径，不要放进中文目录）。
- 构建（PowerShell 7）：`pwsh -NoProfile -ExecutionPolicy Bypass -File .\tools\build.ps1`
  依次执行 smoke → hvigor release `assembleHap` → `pack-app.ps1` → `verify-build.ps1`。
- 产物：`dist\unsigned\轻鸿股票-v1.0.5-unsigned-final.app`（.hap 另存）。
- 发布图标：`python tools\gen_release_icon.py <输出路径>` 生成 1024×1024 `应用图标.png`
  （与 launcher 92×92 图标同一设计）。
- node 使用 DevEco 自带：`C:\Program Files\Huawei\DevEco Studio\tools\node\node.exe`。
- 工具链：DevEco Studio 26.0.1.450 / SDK 26.0.1.130 / hvigor 6.26.22。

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
5. `.hml` 四个视图挂载于同一页：首页 `if="{{showHome}}"`、详情 `elif="{{showDetail}}"`、
   设置 `elif="{{showSettings}}"`、添加为根 stack 最后的 `show="{{showAdd}}"`。
   事件/数据字段名必须与 `index.js` 对应。
6. 无 `@system.prompt`、`@system.notification`、`@system.network`、`@system.mediaquery`；
   `router` 不可用，本应用单页四视图自管返回（右滑/返回按钮）。
   可用 `@system.brightness.setKeepScreenOn`（`common/screen.js`）。
7. 单页 JS 体积：引擎 >48KB 会打印 `File exceeds size limit but allowed on simulator`，只是警告；
   真机安装上限 112KB（浏览器 1.2.0.r reader 约 99KB 已实机运行）。当前 index.js 约 59KB，安全但不要超过 112KB、避免无谓膨胀。
8. 每次发版必须升 versionCode（同号覆盖不同内容曾导致真机安装崩溃重启）。

## 模拟器验证方法（无头 CLI）

- `Simulator.exe`：`C:\Program Files\Huawei\DevEco Studio\sdk\default\hms\previewer\liteWearable\bin\Simulator.exe`。
- **工作目录必须是 `bin` 目录**（注意路径里 `DevEco Studio` 带空格；否则 `InitFontEngine: Open font path failed`，所有文字不渲染）。
- 解压发布 HAP 到临时目录，`-j <tmp>\assets\js\MainAbility`，参数示例：
  `-refresh region -projectID 283135113 -ts trace_test_commandPipe -j <js> -s litewearable_<tag> -device liteWearable -shape rect -sd 160 -bn com.liteharmony.stocks -or 408 480 -cr 408 480 -hs 524288 -n entry -url pages/index/index -ilt false -lws <port>`
- 抓帧：`node tools\capture-frame.js --port <port> --out <jpg> --timeout 6000 --count 1`。
- 独立无头模拟器不驱动 JS 定时器，`@system.storage.get` 回调也不返回；页面 `onInit` 已预填
  默认自选保证首屏可见，报价显示“等待更新”属预期。日志里只需确认无 `Eval JS file failed` /
  `JS Error` / `Nothing to render`。
- 要截其他视图：在临时解包目录的编译后 `pages/index/index.js` 里，于
  `this.rebuildRows();this.showHotResults();this.applyScheme();` 之后注入 `this.onSettings();`
  或 `this.onAddView();` 再启动模拟器（只改临时 staging，不改源码/交付包）。

## 当前状态（1.0.5）

| 项 | 状态 |
|---|---|
| 源码 / UI / 功能 | 1.0.5 完成（更名轻鸿股票、包名 com.liteharmony.stocks、作者：豚鼠、版本 1.0.5/1005） |
| `node tools\smoke.js` | **171 passed, 0 failed** |
| release 构建 + BIN-only + verify（含兼容性检查） | 通过（HAP 34,683 B / APP 24,870 B） |
| 模拟器（无头 CLI） | 已抓帧：首页 / 设置页 / 添加股票页均正常渲染，无 JS 错误 |
| 真机 | 1.0.3 已确认可安装可运行；1.0.5 待用户自行签名安装后复验 |

## 产品事实

- 默认自选 NVDA、AAPL、TSLA；最多 6 只；重复/非法代码拒绝。
- 三市场：美股（`NVDA`，USD，ET，usMinute）、港股（`HK00700` 5 位、可输 700，HKD，香港时间，hkMinute）、
  A 股（`SH600519`/`SZ000001`/`SZ300750`，CNY，北京时间，minute）。`normalizeSymbol` 支持纯数字输入：
  ≤5 位补 0 为港股；6 位 6/9/5 开头→SH、0/1/2/3 开头→SZ；字母开头为美股。
- 行情：腾讯 `qt.gtimg.cn` 批量报价（`q=usNVDA,hk00700,sh600519`）+ `web.ifzq.gtimg.cn/appstock/app/{usMinute|hkMinute|minute}/query` 分时；
  美股标记 `delay` 时显示“延迟行情”；不伪造价格。
- 字段口径：A 股成交量接口单位手（×100 股）、成交额万元（×1e4 元）、总市值亿元（×1e8 元），
  f48/f49 是跌停价/量比不能当 52 周高低（显示“—”）；港股成交额港元、总市值亿港元，f48/49 为 52 周高低；
  美股同 f48/49。名称统一用本地目录 `catalog.js`（274 条：US 140 / HK 60 / CN 74），不依赖接口 GBK 中文名。
- 配色红涨绿跌 / 绿涨红跌，`@system.storage` 持久化（`ws_symbols` / `ws_red_up` / `ws_keep_on`）。
- 单页四视图（自选/详情/设置/添加），详情垂直 swiper 三页；408×480 安全区布局。
- 首页底部：列表 `(16,104,376×376)` + 尾部留白 140；渐隐遮罩 `shader.png (0,348,408×48)`；
  黑色底栏 `(0,396,408×84)`；状态行 `(28,402,250×60)`；设置钮 `(302,390,84×84)`。
- 设置页（1.0.5 重排）：红涨/绿涨卡（y=100/190）、屏幕常亮行（y=276, h56）、版本行
  `轻鸿股票 v1.0.5 (1005)`（y=336, h26, 22px）、作者行 `作者：豚鼠`（y=360, h26, 22px, #BFBFBF）、
  三行声明（21px，y=386/406/426）。
- 应用标识：`AppScope/app.json5` 与 `entry/src/main/config.json` 的 bundleName `com.liteharmony.stocks`、
  vendor `liteharmony`、versionCode 1005 / versionName 1.0.5；字符串资源见 `AppScope/res/element/string.json`
  与 `entry/src/main/resources/base/element/string.json`。