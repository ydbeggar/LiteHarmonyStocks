# 设计规格：轻鸿股票 1.1.1

> Apple watchOS 风格 × HUAWEI WATCH FIT 5 Pro（408×480 方屏）+ HUAWEI WATCH GT 系列圆屏（466×466）。仅深色；1.0.6 起支持圆屏适配，1.0.7 起周期胶囊文字精确居中，1.0.9 拆分为 FIT / ROUND 两套静态多页并仅保留 408×480 与 466×466；**1.0.10 修复状态胶囊与取消订阅文字居中、彻底删除详细看图模式、修复点击任意股票进入 NVDA 详情；1.1.0 全量修复控件文字居中（首页空状态“添加股票”、添加页“搜索”、设置页“开/关”、圆屏结果行）；1.1.1 将最低兼容基线降到 API 10 并针对极低 fetch 性能设备优化请求链路**。旧 §4 中以 1.0.5 为准的部分与 §8–§16 更新章节共同构成历史与现行规格，现行规格以 §16 为准（§11 中详细看图模式已删除，§13 中 10 页结构现为 8 页）。

## 1. 设计概览

| 项 | 内容 |
|---|---|
| 抬腕 3 秒要回答的问题 | 我关注的股票现在报价多少，今天涨跌多少？ |
| 主数据 | 当前报价（常规交易时段最近成交价） |
| 辅助数据 | 相对昨收的涨跌额/涨跌幅、分时趋势 |
| 主操作 | 点击自选股进入详情 |
| 强调色 | Blue `#0091FF`：选中、已订阅、主强调 |
| 数据色 | Red `#FF4245` / Green `#30D158`，由用户选择映射 |
| 字体 | 全部 `SourceHanSansSC-Regular`，单字重，不使用自定义字体 |
| 最低平台 | HarmonyOS 4.0.0（API 10）兼容 / 目标 API 23（6.1.0）；仅 `liteWearable`、`rect`/`circle`、`408*480`/`466*466` |
| 性能预算 | 列表请求一次批量返回；折线抽稀至 32 点；单次请求超时 12 秒；最多 6 只自选股 |

## 2. 能力裁剪

| 需求 | 判定 | 落地与降级 |
|---|---|---|
| 实时价格 | 🟡 | 仅前台每 15 秒轮询；退出停止。接口有 `delay` 标记时明确显示“延迟行情”，不宣称交易所直连实时。 |
| 分时折线 | ✅ | 原生 `chart` 绘制，分钟数据抽稀为 32 点并保留真实极值；无复杂轴、无交互提示框。 |
| 订阅美股 | ✅ | 文本输入最长 10 字符，另有 MSFT/GOOGL 快捷入口；不要求密码或账号。 |
| 取消订阅 | ✅ | 详情第三页二次点击确认，避免误触；无系统弹窗。 |
| 红涨绿跌 / 绿涨红跌 | ✅ | 全局配色立即作用于列表、详情和折线，`@system.storage` 持久化。 |
| 详细信息 | ✅ | 详情垂直三页：报价与折线 / 日内数据 / 52 周区间、总市值和市盈率。 |
| 断网 | 🟡 | 保留当前会话最后成功报价并显示失败状态；自动重试，首页也可点按重试。不伪造价格。 |
| 系统通知、后台刷新 | ❌ | FIT 5 Pro 无对应能力，不设计。 |
| 毛玻璃、阴影、复杂转场 | ❌ | 使用纯色、细描边、胶囊与 160 ms 入场，不做虚假材质。 |

## 3. 页面流

`home → detail（3 个垂直子页）`，`home → add`，`home → settings`。

四个视图在同一轻量页面内切换，避免 Lite 路由限制；右滑或左上按钮返回。所有子页均有 84×84 热区、70×70 视觉圆按钮。

## 4. 逐屏规格

### 4.1 自选股 `home`

- 标题 `(28,30,240×46)`，Title 3 38 px。
- 添加按钮：热区 `(302,16,84×84)`，视觉圆按钮 `(309,23,70×70)`。
- 列表 `(16,104,376×268)`；每行 `376×112`，卡片 `376×104 r24`；代码 32 px、公司 23 px、报价 32 px、涨跌 26 px。
- 刷新/状态热区 `(28,372,238×84)`；设置热区 `(302,372,84×84)`，底边 456。
- 表冠：`homeList.rotation({focus:true})`，触摸与表冠均可滚动。
- 状态：等待、更新中、成功（本地更新时间）、部分代码无效、全部失败；失败不清空旧报价。
- 空态：居中“还没有自选股 / 添加后自动获取报价”，主按钮“添加股票”。

### 4.2 行情详情 `detail`

**子页 1：报价与折线**

- 返回：热区 `(21,16,84×84)`，视觉圆 `(28,23,70×70)`。
- 标题 `(112,30,184×46)`，当前代码。
- 主价格 `(28,120,264×76)`，Title 1 66 px；币种 `(300,156,80×29)`，23 px。
- 涨跌 `(28,200,352×42)`，32 px；同时带 `+/-`，不只靠颜色表达。
- 图表 `(28,246,352×144)`，线宽 4 px、平滑、白色端点；y 轴固定 0–100，价格归一化到 8–92，不显示技术坐标。
- 来源/时间 `(28,400,352×32)`，23 px，底边 432。

**子页 2：日内数据**

六行 `(28,120/172/224/276/328/380,352×52)`：开盘、昨收、日内最高、日内最低、成交量、成交额。标签 26 px / 值 28 px。

**子页 3：更多指标**

四行 `(28,120/176/232/288,352×56)`：52 周最高、52 周最低、总市值、市盈率。取消订阅按钮 `(28,352,352×84 r42)`，底边 436，需二次点击。

页码点位于 y=440–452，三页，当前页 18×8，其余 8×8。表冠聚焦 `detailSwiper`，上下滑动切页。

### 4.3 添加股票 `add`

- 输入框 `(28,120,352×88 r24)`，30 px，占位“股票代码 · 如 NVDA”。
- 主按钮“订阅” `(28,224,352×84 r42)`。
- 校验信息 `(28,318,352×32)`，23 px。
- 快捷订阅 MSFT / GOOGL：各 `168×84`，位置 x=28/212，y=360，底边 444。
- 重复、格式错误、超过 6 只均有行内文字反馈；不弹系统对话框。

### 4.4 配色设置 `settings`

- 两张选项卡 `(28,128)` 与 `(28,248)`，均 `352×104 r24`。
- 红涨绿跌 / 绿涨红跌；选中项 Blue 2 px 描边并显示“已选”。
- 说明文字位于 y=376/405，底边 434；不进入底部渐隐带。

## 5. 状态与数据口径

- 来源：腾讯美股批量报价与专用分时接口；不内置或生成任何演示价格。
- 当前报价、昨收与涨跌使用同一响应字段；涨跌幅缺失时才以报价/昨收计算。
- 报价时间按接口美东时间显示；更新时间按手表本地时间显示。
- 数据源延迟标记原样呈现；不承诺 SLA 或交易用途。
- 请求串行执行；视图切换取消旧请求，过期回调不得更新页面。

## 6. 图标与资源

| 文件 | 用途 | 规格 |
|---|---|---|
| `ic_back.png` | 返回 | 80×80 透明 PNG，显示 40×40 |
| `ic_plus.png` | 添加 | 80×80 透明 PNG，显示 40×40 |
| `ic_settings.png` | 设置/调节 | 80×80 透明 PNG，显示 40×40 |
| `app_icon.png`、`icon.png` | 桌面图标 | 92×92，Blue 圆形底、白色折线，四角透明预裁切 |
| `icon_small.png` | 小图标 | 92×92，同款透明圆形预裁切 |

## 7. 评审结论

- 字号：最小 23 px，通过。
- 触控：所有可操作区域高/宽 ≥84 px；角落按钮热区与视觉图形分离，通过。
- 死区：文字列 x=28–380；角落热区按圆角边界内收；主控件底边不超过 456，通过。
- 渐隐带：静止正文从 y≥120 起；底部说明均在 y≤444，通过。
- 对比：正文白/75% 白；辅助 #8C8C8C；涨跌色同时带正负号，通过。
- 单主操作：每屏仅一个主按钮；无底部 Tab、无三级路由，通过。
- 加载/空/错三态齐全；失败有重试或自动重试。
- 性能：首页一次批量请求；同屏主要位图组 ≤5；图表固定 32 点。
- 结论：release 构建与产物检查已通过；真机触摸、输入法和表冠手感仍需设备复验。

## 8. 1.0.4 变更

### 8.1 首页（自选股）

- 列表 `(16,104,376×376)`，尾部增加 140 px 留白项，保证末条卡片可完整滚到遮罩与底栏上方。
- 底部新增**渐隐遮罩** `common/shader.png`（408×48 预渲染 alpha 贴图，Lite 无 backdrop-filter）：
  `(0,348,408×48)`，贴在底栏上方，列表向下渐隐（替代高斯模糊材质）。
- 底部常驻黑色底栏 `.bottom-bar` `(0,396,408×84)`，压住列表截断处。
- 刷新状态行 `.status-button` `(28,402,250×60 r30)`，文字 24 px，中心 y≈432；不再悬在列表上方留出大片空白。
- 设置按钮 `(302,390,84×84)` 浮于底栏右侧；两者仅在有自选股时显示。
- 自选列表代码字号 30 px（适配 8 字符 `SH600519`/`SZ300750`）。

### 8.2 设置 `settings`

- 红涨绿跌 / 绿涨红跌两张紧凑选项卡：y=100 / 190，高 84，r24，选中 Blue 2 px 描边 + “已选”。
- **屏幕常亮**行 y=280，高 60：左侧标签 26 px，右侧“开 / 关”胶囊各 82×52 r26（选中 Blue 底白字）。
  通过 `@system.brightness.setKeepScreenOn` 应用，`@system.storage` 键 `ws_keep_on`（默认开）。
- 软件版本行 y=346，23 px 辅助色：`腕上行情 v1.0.4 (1004)`。
- 数据来源声明三行 21 px（y=376/398/420）：
  “A股、港股、美股数据来自腾讯财经” / “数据可能有延迟，仅供参考” / “不构成任何投资建议”。

### 8.3 添加股票 `add`（崩溃修复 + 内建输入法搜索）

- 崩溃根因（按轻鸿浏览器 v1.1.3/v1.1.4 真机经验）：Lite 页面 `input` 若首帧不在 vdom 中
  （位于 `if/elif` 分支，后创建时无法拿到输入法）或响应式绑定 `value="{{draft}}"` 并在输入时
  `setData`，会触发 IME 内存尖峰导致崩溃/软重启；点“推荐添加”改写 `draft` 同样命中此缺陷。
- 修复：添加视图改为根 `stack` 最后一个兄弟 `show="{{showAdd}}"`，首帧即创建；`input` 无 `value`
  绑定，`onchange` 只写非响应式 `this._query`；点“搜索”按钮后本地目录匹配并 `setData` 结果列表；
  推荐项改为结果行点击添加。设置视图为 `elif="{{showSettings}}"`，首页为 `if="{{showHome}}"`，
  详情为 `elif="{{showDetail}}"`。
- 布局：输入框 `(28,112,244×76 r22)`（占位“代码或英文缩写”）+ 搜索按钮 `(284,112,96×76 r38)`；
  提示行 `(28,196,352×30)` 22 px；结果列表 `(28,232,352×212)`，行高 84、卡片 76 r22；
  行内代码 24 px（x=16,w132）、名称 21 px（x=150,w114）、右侧“添加/已添加” 22 px（x=268,w70）。
- 搜索：支持股票代码（美股 `NVDA`、港股 `00700/700/HK00700`、A 股 `600519/000001/300750/SH600519`）、
  英文名或缩写（`APPLE/TENCENT/MOUTAI`）、中文名（`茅台/腾讯`）；无匹配但代码合法时给出
  “按代码直接添加”行；非法输入显示红色“没有匹配”。

### 8.4 多市场数据（美股 + 港股 + A 股）

- 代码规范：美股 `NVDA`；港股 `HK00700`（5 位，数字不足补 0）；A 股 `SH600519` / `SZ000001` / `SZ300750`。
- 批量报价：`qt.gtimg.cn/q=usNVDA,hk00700,sh600519`；分时：美股 `usMinute`、港股 `hkMinute`、A 股 `minute`。
- 字段口径：美股/港股 52 周高低取 f48/f49；A 股该接口 f48/f49 为跌停价/量比，52 周高低显示“—”；
  A 股成交量接口单位为手（×100 股）、成交额万元（×1e4 元）、总市值亿元（×1e8 元）；
  港股成交额港元、总市值亿港元；币种分别显示 USD / HKD / CNY(元)。
- 时间显示：美股 `12-18 16:00 ET`；港股 `12-21 16:08 香港时间`；A 股 `12-21 16:14 北京时间`。
- 名称统一取本地目录 `Catalog.nameOf()`，不依赖接口 GBK 中文名；目录共 274 条（美股 140、港股 60、A 股 74）。

## 9. 1.0.5 变更（正式更名“轻鸿股票”）

### 9.1 品牌与包标识

- 应用显示名称：`轻鸿股票`（AppScope/res/element/string.json 的 `app_name`、entry 的
  `MainAbility_label` / `MainAbility_desc` / `app_name`；首页标题 `.home-title`；设置页版本行）。
- 包名 `bundleName`：`com.liteharmony.stocks`；`vendor`：`liteharmony`；工程目录仍为 `WristStocks`。
- 版本：`1.0.5`（versionCode `1005`）。
- 发布图标：桌面 `应用图标.png` 1024×1024 RGBA（透明四角、蓝 `#0091FF` 圆、白色上升折线、
  底部半透明白线），与 `AppScope/res/media/app_icon.png` 等 92×92 launcher 图标同一设计，
  由 `tools/gen_release_icon.py` 生成。

### 9.2 设置页（作者行与重排）

- 屏幕常亮行：y=276，高 56（标签 26 px；右侧开/关胶囊各 82×52 r26）。
- 版本行：y=336，高 26，22 px 辅助色：`轻鸿股票 v1.0.5 (1005)`。
- **作者行**（新增）：y=360，高 26，22 px，`#BFBFBF`：`作者：豚鼠`。
- 数据来源声明三行：21 px，行高 22，y=386 / 406 / 426（底边约 448，位于 456 安全底线内）；
  文案不变：“A股、港股、美股数据来自腾讯财经” / “数据可能有延迟，仅供参考” / “不构成任何投资建议”。
- 模拟器抓帧确认：版本行、作者行、三行声明均完整显示，无重叠、无截断。

## 10. 1.0.6 变更（分时 / 日K / 月K / 年K + GT 圆屏缩放 + Lite 内存优化）

### 10.1 详情页周期切换与蜡烛图

- 详情第 1 页（408×480 FIT）：
  - 返回 `(21,16,84×84)` 热区 / 70×70 圆钮；标题 `(112,30,184×46)` 34 px 居中。
  - 主价格 `(28,120,264×76)` 66 px；币种 `(300,156,80×29)` 23 px；涨跌 `(28,200,352×42)` 32 px。
  - **周期行** `(28,220,352×36)`：四个胶囊 分时 / 日K / 月K / 年K，宽 85、高 36、圆角 18、字号 24；
    选中 Blue `#0091FF` 底 + 白字，未选中 `#141416` 底 + 辅助色字。使用 `<div class="period-row">`
    （Lite 中 `stack` 不按 flex 排布子项，曾导致四胶囊重叠）。
  - **图表区** `(28,268,352×106)`：分时使用原生 `chart` 折线（32 点抽稀）；日K/月K/年K 使用绝对定位
    `view` 组成蜡烛：影线宽 1–2 px，实体宽 2–14 px（>12 根时上限 9 px），柱间距按图表宽度等分。
    蜡烛颜色遵循红涨/绿涨设置（涨 `#FF4245`/`#30D158`，跌反向，平盘 `#8C8C8C`）。
  - 日期标签：k 线区下方左右各一（`kDateTop=84`，字号 14）：日K/月K 为 `YY-MM-DD`，年K 为 `YYYY`。
  - 来源/时间行 `(28,400,352×32)`；页码点 y=440–452。
  - 第 2/3 页沿用 1.0.4 指标布局；第 3 页取消订阅 `(28,352,352×84 r42)` 二次确认。
- 数据周期规格（`common/kline.js`）：
  - 日K：请求 `day` 30 根，展示最近 24 根；月K：请求 `month` 30 根，展示最近 24 根；
    年K：请求 `month` 240 根，按自然年聚合（首开/最高/最低/末收/量合计），展示最近 10 年。
  - URL：`https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=<code>,<period>,,,<count>,qfq`
    （港股用 `hkfqkline/get`；美股 `<code>` 为 `usNVDA.OQ` 等带交易所后缀，缺失先试 `.OQ` 再回退 `.N`）。
  - 解析：统一行 `[date, open, close, high, low, volume, ...]`；剔除任一价格 ≤0 的前复权历史行；
    响应内 `qt` 同时更新报价。失败保留已有报价和旧图，并显示“<周期>获取失败 · 自动重试”。
  - 15 秒自动轮询只针对分时；月K/年K 需点按当前周期或重新切换周期手动刷新。
- 内存与渲染：详情三页按 `detailPage` 条件挂载（`if="{{detailPage === 0/1/2}}"`）；
  “日内数据”6 行与“更多指标”4 行由 `syncIndicatorRows()` 生成 `indicatorRows/extraRows` 循环渲染；
  页面不再常驻 `_geo` 数值表，蜡烛绘制宽高从预拼字符串 `g.chartBoxW/chartPlotH` 解析。

### 10.2 GT 圆屏适配（466 基准等比缩放）

- 判定（`common/layout.js`）：`@system.device.getInfo` 返回 `windowWidth/windowHeight`；
  宽高相等（±2）优先判圆屏（即使 `screenShape` 误报 `rect`）；其次 `screenShape === 'circle'`；
  `rect` 判方屏；无尺寸时型号含 `GT` 判圆屏、含 `FIT` 判方屏；异常/600ms 超时兜底 FIT 408×480。
- 缩放：`s = min(w,h)/466`，所有圆屏几何数值按 `Math.round(base * s)`；周期胶囊宽度按
  `floor((periodW - 12)/4)` 重算；页码点保持 26×12 槽位、整体水平居中；语言/对齐字段保持字符串。
- 支持尺寸：466×466（GT 6/5/4/3 等）、454×454（GT 2 Pro 等）、390×390（GT 2 42mm 等）；
  `config.json` 的 `distroFilter` 同时声明 rect `408*480` 与 circle `466*466 / 454*454 / 390*390`。
- 圆屏关键几何（466 基准）：
  - 首页标题居中 y=34，字号 32；添加/设置圆按钮并排底部：`(146,360,68×68)` 与 `(252,360,68×68)`，
    视觉圆 58×58、图标 34×34。
  - 自选列表居中安全栏 `(63,94,340×214)`，行高 100、卡片 340×92 r20；列表行高**必须**由
    `g.stockItemH` 控制，CSS 不得固定 `.stock-item` 高度；`ready` 门控保证列表按设备几何一次性创建。
  - 底部渐隐 `shaderY=276, h=32`；黑色底栏 y=308；状态行 `(113,314,240×36 r18)` 字号 20；
    单行最多 2 张完整卡片 + 底部渐隐提示可滚动。
  - 详情：返回 `(96,56,68×68)`；标题 `(123,58,220×44)` 28 px；价格 `(73,128)` 50 px；
    涨跌 `(73,192)` 26 px；周期行 `(73,230,320×36)` 四胶囊宽 77；图表 `(73,270,320×102)`，
    绘图高 84；日期 y=84+；来源行 `(73,386,320×26)` 18 px；指标行 `(73,124 起, 320×44/48)`；
    取消订阅 `(113,336,240×64 r32)`；页码点 y=420。
  - 设置：配色卡 `(83,104/180,300×68 r20)`；常亮行 y=252；版本 y=300、作者 y=324、声明 y=350/368/386。
  - 添加：输入框 `(73,112,206×62 r18)` + 搜索 `(291,112,86×62 r31)`；推荐列表 `(73,220,320×170)`，
    行高 66 / 卡片高 60。
- 渲染门控：页面 data 增加 `ready:false`，根 stack 内新增 `<stack class="stage" if="{{ready}}">`；
  在 `Layout.init` 回调中先应用几何再置 `ready=true`。避免先用 FIT 几何建列表/挂载后再切圆屏时
  `list-item` 行高缓存为 112px 的问题。`getInfo` 晚到且与兜底不同（仅 fallback 状态）会再次通知页面切换。

### 10.3 其他稳定性修复与验证

- `common/catalog.js` 274 条目录压缩为单条 `RAW` 字符串（`|` 分行、`,` 分列）按需解析，
  降低运行时对象堆占用；`search/bySymbol/nameOf/hot` 接口保持不变。
- `common/net.js` 的 `request(url, callbacks, timeoutMs)` 支持每请求超时；K 线请求使用更长超时。
- 头文件/共享详情 header 只渲染一次，减少重复绑定；`period-row` 使用 div（不用 stack）。
- smoke 增至 **304** 项；release 构建 BIN-only（HAP 15 条目 / 0 PNG / 0 `.bc`），
  单页 JS 约 98KB（上限 112KB），Lite 兼容性扫描通过。
- 无头模拟器（`-hs 524288`）抓帧验证：FIT（首页/日K 24 根/月K/年K/分时/指标第 2、3 页/设置/添加，
  含 SH600519 日/月/年K、HK00700 日K 真实 fixture）与 GT 466/454/390 圆屏各视图均正常无 JS 异常；
  真机各型号圆屏观感与实时网络 K 线仍待用户签名安装后复验。

## 11. 1.0.7 变更（周期胶囊文字居中 + K 线详细看图模式；**详细看图模式已于 v1.0.10 删除，仅作历史记录**）

### 11.1 周期胶囊文字居中

- 问题：1.0.6 胶囊内 `<text>` 以普通流式布局排在 36/40 px 高胶囊内，文字相对胶囊中心偏上。
- 方案：胶囊外层 `<div class="period-row">` 仍负责横向 flex 排布；每个胶囊改为
  `<stack class="period-tab">`（只保留背景色/圆角，内联宽高与 `border-radius`），内部
  `<text class="period-text">` 绝对定位：
  `left:0; top:g.tabTextTop; width:g.tabW; height:g.tabTextH; line-height:g.tabLh; text-align:center; font-size:g.tabFs; color:tab.fg`。
- 几何（`common/layout.js`）：
  - FIT：`tabW 85 / tabH 40 / tabR 20 / tabFs 22`，`tabLh 30 / tabTextH 30 / tabTextTop 5`（(40-30)/2=5）。
  - GT 466 基准：`tabW 77 / tabH 36 / tabR 18 / tabFs 20`，`tabLh 26 / tabTextH 26 / tabTextTop 5`（(36-26)/2=5）；
    454/390 按 `round(base * min(w,h)/466)` 缩放（390 下 tabH≈30、tabTextTop≈4）。
  - 不在 GT390 做额外像素补偿：曾试验 `w<=400 时 tabTextTop-=2`，像素测量证明反而偏上 2px，已回退。
- 数据绑定：`periodTabs = [{key,label,bg,fg}, ...]` 由 `applyPeriodUI(period)` 生成（紧凑详情与详细图共用）；
  HML `for="{{(index, tab) in periodTabs}}"`，`onclick="onPeriodTab(index)"` → `onPeriod(key)`。
- 验证：FIT / GT466 / GT454 / GT390 活跃胶囊文字相对背景中心垂直约 -1~0px、水平 0~+2px（“日 K”字形本身非对称），
  smoke 增加居中几何断言。

### 11.2 详细看图模式：入口、结构与交互

- 入口：详情第 1 页紧凑图表 `<stack class="chart-box" onclick="onOpenFullChart">`，内部原生 `<chart>` 与
  `.k-chart` 也绑定 `onclick="onOpenFullChart"`；仅 `view==='detail' && !showChart` 时生效。
- 打开：`showChart=true`、`_chartLevel=-1`、`_chartEnd=0`；清空紧凑图数据
  （`hasChart=false`、`showCandleChart=false`、`kCandles=[]`、`kStartText=''`、`kEndText=''`），
  `updateFullChart()` 生成详细图数据，随后 `applyCrown()`。
- 页面卸载：HML 中 `detail-swiper`、三个页码点均加 `if="{{!showChart}}"`，打开详细图时整棵卸载；
  详细图 `<stack class="full-chart" if="{{showChart}}">` 不重复 nav/title，复用 overlay 之后的共享导航
  （返回钮 + `detailSymbol` 标题）；共享 `onBack` 在 `showChart` 为 true 时优先 `onCloseChart()`。
- 关闭：`onCloseChart()` → `showChart=false`、`clearFullChart(false)`、清空 `fullStartText/fullEndText`、
  `updateDetail(selected)` 重新生成紧凑图/指标、`applyCrown()`。
- 详细图结构（自上而下）：
  1. `.full-chart-box` 大图表区：3 条 `.full-grid` 网格线（top 0 / 中线 / 底线，宽 `fullPlotW`）；
     `.full-k-chart` 内 `fullCandles` 循环渲染影线 `.k-wick` + 实体 `.k-body`（颜色跟随红涨/绿涨）；
     分时模式改为 `<chart class="full-line-chart">`（宽 `fullPlotW`、高 `fullPlotH`，数据复用 `chartSets`）；
     右侧三档价格刻度 `fullAxisRows`（top 0 / `fullAxisMid` / `fullAxisLow`，文案 `Kline.axisPrice(max/mid/min)`）；
     加载/失败提示复用 `.chart-message`（`showChartMessage`）。
  2. 区间首尾日期：`fullStartText`（左）/ `fullEndText`（右），top `fullDateY`，字号/行高复用 `kDateFs/kDateLh`（仅 K 线）。
  3. 两行信息 `fullInfoRows`（仅 K 线，针对窗口最后一根 K 线）：
     - `开 <open>  高 <high>  低 <low>`（top `fullInfo1Y`）
     - `收 <close>  量 <volumeShort>  <visible>/<total>根`（top `fullInfo2Y`）
  4. 周期胶囊 `.period-row.full-period-row`：位置 `periodX / fullPeriodY / periodW / periodH`，与紧凑页相同的
     `periodTabs` 循环；详细图内切周期由 `onPeriod(key)` 重置 `_chartLevel=-1/_chartEnd=0` 并刷新数据。
  5. 控件行 `.ctrl-row`（仅 `fullCandleChart`，分时详细图不显示）：`ctrlButtons` 固定 4 个
     `<stack class="ctrl-btn">`，内嵌绝对定位 `<text class="ctrl-text">`；标签 `<` / `>` 由 JS 字符串提供
     （避免 HML 实体转义问题）。
- 控件语义与状态：
  - 顺序：`−`（显示更多根/缩小）、`+`（放大/显示更少根）、`<`（向更早翻看）、`>`（向更新回看）。
  - `onCtrl(index)`：0→`onZoomOut`、1→`onZoomIn`、2→`onPanOlder`、3→`onPanNewer`。
  - 缩放档位 `Kline.zoomLevels(period)`：日K/月K `[6,10,16,20]`，年K `[4,6,8,10]`。
  - 默认档位 `Kline.defaultZoomIndex(period,total)`：日/月目标 16 根、年目标 8 年；数据不足目标时选
    “能一次显示全部数据的最小档”（如 5 年年K 选 8 档显示 5/5）；数据超过目标时选 ≤ 目标的最大档（默认 16）。
  - `−`：`stepZoom(+1)` 向更大档位（更多根）前进并自动跳过 `min(level,total)` 不变的档位（如 total=12 时 16→20 显示根数同为 12，会跳过）。
  - `+`：`stepZoom(-1)` 向更小档位（更少根、蜡烛更宽）后退，同样跳过有效根数不变档位。
  - 翻看：`windowBars(bars,visible,endOffset)`，`endOffset` 为右侧隐藏（更新的）根数；
    `<` `panChart(+1)` 增加偏移看更早，`>` `panChart(-1)` 减少偏移看更新；步长 `max(1, floor(visible/2))`，
    夹取到 `[0, total-visible]`；打开时默认 `endOffset=0`（最新）。
  - 可用态颜色：`CTRL_ON #FFFFFF`、`CTRL_OFF #4A4A4E`。`zoomInColor`（`visible > min(level[0],total)`）、
    `zoomOutColor`（`visible < min(level[last],total)`）、`panOlderColor`（`start > 0`）、
    `panNewerColor`（`end < total`）；不可用时置灰且对应操作不改变状态。
- 数据：`Kline.periodSpec` 日K/月K 请求根数由 30 提升为 **60**（`maxBars` 仍 24，紧凑图仍显示最近 24 根），
  使详细图可在最多 60 根历史上缩放/翻看；年K 仍请求 240 根月K聚合并最多保留 10 年。
  详细图每根蜡烛按 `Kline.buildCandles(win.bars, fullPlotW, fullPlotH, redUp, win.visible)` 生成。

### 11.3 详细看图几何（`common/layout.js`）

| 字段 | FIT 408×480 | ROUND 466 基准 | 说明 |
|---|---:|---:|---|
| chartBoxX / chartBoxW | 28 / 352 | 73 / 320 | 复用紧凑图表横坐标与宽 |
| fullChartY / fullChartH | 96 / 200 | 126 / 158 | 大图表区 top / 高 |
| fullPlotW / fullPlotH | 294 / 200 | 268 / 158 | 绘图宽（让出右侧刻度）/ 高 |
| fullAxisX / fullAxisW | 298 / 54 | 272 / 48 | 价格刻度 left / width |
| fullGridMidY / fullPlotBottomY | 100 / 199 | 79 / 157 | 中线 / 底线相对 top |
| fullAxisMid / fullAxisLow | 91 / 182 | 71 / 142 | 中/低价格文案 top |
| fullAxisH / fullAxisFs / fullAxisLh | 18 / 16 / 18 | 16 / 14 / 16 | 刻度文本 |
| fullDateY | 296 | 286 | 区间首尾日期 top |
| fullInfo1Y / fullInfo2Y | 316 / 338 | 304 / 324 | 两行 OHLC 信息 top |
| fullInfoH / fullInfoFs / fullInfoLh | 22 / 21 / 22 | 20 / 18 / 20 | 信息行文本 |
| fullPeriodY | 364 | 346 | 详细图周期胶囊行 top |
| periodX / periodW / periodH | 28 / 352 / 40 | 73 / 320 / 36 | 复用紧凑周期行 |
| tabW / tabH / tabR / tabFs | 85 / 40 / 20 / 22 | 77 / 36 / 18 / 20 | 复用周期胶囊 |
| ctrlX / ctrlY / ctrlW / ctrlH | 28 / 410 / 352 / 44 | 111 / 388 / 244 / 36 | 四控件行 |
| ctrlBtnW / ctrlBtnH / ctrlBtnR | 82 / 44 / 22 | 52 / 36 / 18 | 单个控件 |
| ctrlBtnFs / ctrlBtnLh | 26 / 32 | 22 / 26 | 控件文字字号/行高 |
| ctrlBtnTextH / ctrlBtnTextTop | 32 / 6 | 26 / 5 | 控件文字高/垂直居中偏移 |

- FIT 安全：控件行底边 `410+44=454`，位于 455 底部安全线内；图表顶 y96 在返回圆钮（可视圆 70×70 于 (28,23)，底 y93）下方不遮挡。
- GT 圆屏：466 基准下控件行 y388~424、周期行 y346~382、信息行至 y344，均在圆弧安全区内；
  454 / 390 通过 `round(value * min(w,h)/466)` 等比缩放（390 下 s≈0.837），实测 390 详细日K/年K 无溢出。

### 11.4 内存与稳定性（512KB 堆）

- 详细图与紧凑图互斥：打开时清空紧凑图数组；`updateDetail` 在 `showChart` 为 true 时跳过紧凑 K 线构建并隐藏紧凑分时；
  HML 卸载 `detail-swiper` 与页码点；close 后由 `updateDetail` 重新构建。
- 详细图蜡烛上限 **20 根**：每根需影线 + 实体 2 个 DOM 节点；30 根在模拟器 `-hs 524288` 下触发
  `[JS Exception]: JS HEAP OOM`，故档位上限定为日/月 20、年 10。
- 体积：HML 用循环渲染 `periodTabs / fullAxisRows / fullInfoRows / ctrlButtons`，`layout.js` 复用既有字段；
  release 页面 JS 112,081 B（上限 112KB），需继续控制增量。
- 最终验证：smoke **343 passed, 0 failed**；release 构建 + BIN-only（15 条目 / 0 PNG / 0 `.bc`）+ Lite 兼容性扫描通过；
  最终 v1.0.7 HAP 在无头模拟器（`-hs 524288`）抓帧：
  FIT 首页/设置/添加/紧凑日K/月K/年K/分时/详细日K 16 与 20 根/详细月K 10 与 20 根/详细年K/详细分时/关闭恢复；
  GT466 首页/设置/紧凑日K/详细日K/详细月K 放大前移/详细年K/关闭恢复；GT454 首页/紧凑日K/详细日K；
  GT390 首页/紧凑日K/详细日K/详细年K；全部无 JS 异常/OOM。
- 产物：HAP 46,433 B SHA256 `CA690BE17045040122F27729A7250ADB111969D5598FF056DBF4686A239085D4`；
  APP 39,726 B SHA256 `202FA323527EA2F7BFA0B2C3914B96B9E4EE168443BCF265C649473CFA237263`。
- 真机待验：点击进入详细图、四个控件的触摸响应、周期胶囊切换、返回关闭、GT 圆屏实际观感与表冠/滑动交互。


## 12. v1.0.8 安装兼容性修复（打包元数据；结论已于 v1.0.9 修正）

> 修正说明：v1.0.8 回退 `distroFilter`/`app_desc` 后用户仍报“转换BC文件失败”。真实根因为单页 JS 超过 Lite Wearable 48KB 上限（官方错误码 34），不是 distroFilter。以下为历史记录。

- 背景：v1.0.5 自制签名包可在 FIT 5 Pro 安装，v1.0.6 / v1.0.7 安装失败。逐项解包对比确认唯一实质打包差异为 `module.distroFilter`（v1.0.5 单值 `rect` / `408*480` → v1.0.6/1.0.7 多值 `rect,circle` / `408*480,466*466,454*454,390*390`）与 `app_desc` 变长；`manifest.json` / 图标 / 权限 / 页面路由未变，签名包的 `config.json` 结构一致且签名内容完整。
- 处理：v1.0.8（versionCode 1008）将 `distroFilter` 与 `app_desc` 回退为 v1.0.5 同款（单值 `rect` / `408*480`、短描述），配置与资源索引条目尺寸恢复为 v1.0.5 字节长度；保留 v1.0.7 所有功能与 GT 运行时等比缩放布局（`common/layout.js` 不依赖 distroFilter）。
- 安装注意：DIY 签名工具会将 `app.version.code` 归零并统一 `app.bundleName`，v1.0.6/v1.0.7 亦可能叠加同 ID 覆盖安装问题；升级前建议先卸载手表上的旧版轻鸿股票。若仍需向应用市场分发 GT 圆屏，需按市场规则另行配置多值分发策略。
- 验证：smoke 343/343；release 构建 BIN-only 15 条目 / 0 PNG / 0 `.bc`；Lite 兼容性扫描通过；无头模拟器 FIT 设置页显示 `轻鸿股票 v1.0.8 (1008)`，无 JS 异常。
- 产物：HAP 46,319 B SHA256 `5EECD1469AA879C1EBA79C4254AFCF819A3A765D605B772AC45AA8DBAB8D1893`；APP 39,618 B SHA256 `2A843238D757A3F7F618A17CF3CB596151C717AC5D0A14195A1E617817F5F7F6`。

## 13. v1.0.9 变更（安装“转换BC文件失败”修复 + 10 页静态化 + 仅 408×480 / 466×466；**其中 fullchart 两页已于 v1.0.10 删除，现为 8 页**）

### 13.1 根因与约束

- 安装器报错“转换BC文件失败”对应 Lite Wearable 官方错误码 34：单个页面 JS 超过 48KB。v1.0.6 单页 JS 98,837 B、v1.0.7/v1.0.8 112,081 B，均远超上限；第一轮 5 页拆分后 index 48,500 / detail 69,920 / fullchart 62,791 B 仍超限，只有 settings 生成 `.bc`。
- Lite HML 不允许 class 数据绑定（`class selector does not support data binding`），因此最终放弃运行时几何映射，改为 FIT 与 ROUND 各一套静态页面目录和独立 CSS。
- 仅适配 **408×480（FIT 方屏）** 与 **466×466（GT 圆屏）**；`config.json` distroFilter 为 `screenShape:["rect","circle"]`、`screenWindow:["408*480","466*466"]`，不再含 454/390。

### 13.2 页面与路由

| 页面 | FIT 408×480 | GT 466×466 |
|---|---|---|
| 首页 | `pages/index/index` | `pages/index_r/index_r` |
| 详情 | `pages/detail/detail` | `pages/detail_r/detail_r` |
| 详细看图 | `pages/fullchart/fullchart` | `pages/fullchart_r/fullchart_r` |
| 添加股票 | `pages/add/add` | `pages/add_r/add_r` |
| 设置 | `pages/settings/settings` | `pages/settings_r/settings_r` |

- 启动入口 `pages/index/index`；首页 `Layout.init` 检测圆屏后 `Nav.go(Nav.HOME)` 用 `router.replace` 到 `index_r`；`index_r.js` 已删除重定向分支避免自重定向/OOM。
- `common/nav.js` 维护页面映射；`common/session.js` 保存跨页状态；`common/market.js` 导出 `fetchKline/fetchMinute/currentQuote`；`common/layout.js` 只保留形态判定与绘图数值：
  - FIT：`round:false, shape:'rect', w:408, h:480, chartW:352, chartH:88, chartBoxH:106, fullW:294, fullH:200`
  - ROUND：`round:true, shape:'circle', w:466, h:466, chartW:320, chartH:84, chartBoxH:102, fullW:268, fullH:158`
- 每页静态 CSS 直接写 px 几何；行位置用 `style="top: {{item.top}};"`（JS 输出 px 字符串）；仅原生 `<chart>` 保留 `style="width: {{g.chartW}}; height: {{g.chartBoxH}};"` / `g.fullW/g.fullH`。

### 13.3 关键回归修复

- `fullchart` HML 日期标签补 `.full-date`、周期行补 `.full-period`；网格线静态 top（FIT 0/100/199px，ROUND 0/79/157px）。
- `settings` HML 配色卡补 `.scheme-red/.scheme-green`、声明补 `.decl-1/.decl-2/.decl-3`。
- 所有页面 `.nav-title` 恢复 `text-align: center` 并移除误加的 `font-weight: bold`，避免标题与返回圆钮重叠。
- 原生 `<chart type="line">` 恢复 `xAxis {min:0,max:31}`、`yAxis {min:0,max:100}`、4px 平滑线 + 白色 headPoint；FIT 352×106 / ROUND 320×102、详细图 294×200 / 268×158 满宽显示。
- `.remove-text` 整高行高（FIT 84px / ROUND 64px）使取消订阅文字居中。

### 13.4 验证与产物

- smoke **272 passed, 0 failed**；`tools/build.ps1` 新增原始 HAP 校验：10 页 JS 必须 `<48KB` 且每页存在同名 `.bc`，否则构建失败。
- 完整构建日志：`10/10 页 JS < 48KB，10/10 页 .bc 转换成功，最大页面 45,819 B`；最终 HAP 24 条目 / 0 PNG / 0 `.bc`；Lite 兼容性检查 11 个 JS 文件通过。
- 无头模拟器（-hs 524288）最终 HAP：FIT 首页/详情全周期/指标第 2、3 页/详细看图全周期/添加/设置正常；GT 466 首页（自动替换到 index_r）/详情全周期/指标三页/详细看图全周期/添加/设置正常；无 JS 异常 / OOM。
- 产物：HAP 142,088 B SHA256 `C400A07BF827DAF2BE121273C45F271B8F9F770541E285CD4A0D6DECFA1C662F`；APP 133,609 B SHA256 `7BB58A28C91B2B6725F59E875E0F37905659C8916CF4E7961004D04E21AF76DD`。
- 详细记录见 `docs/v1.0.9.md`。


## 14. v1.0.10 变更（居中修复 + 删除详细看图模式 + 点击股票进入对应详情）

### 14.1 胶囊文字居中（真机截图为据）

- 真机反馈：详情第 3 页“取消订阅”文字偏上约 23px；首页底部“19:19:07 已更新”文字偏上约 16px。模拟器旧截图看似居中，说明 Lite 真机不会把直接子文本按父容器 `line-height` 整高居中。
- 统一方案：按钮使用 `<stack class="...-button"><text class="...-text">{{...}}</text></stack>`，按钮 `stack` 只负责胶囊背景与点击，文字 `<text>` 绝对定位并按胶囊高度显式计算 `top`、`line-height`：

| 元素 | FIT 408×480 | GT 466×466 |
|---|---|---|
| 首页状态胶囊 | `(28,402,250×60)` r30 | `(113,314,240×36)` r18 |
| `.status-text` | `left:0; top:15px; width:250px; height:30px; font-size:24px; line-height:30px; text-align:center` | `left:0; top:6px; width:240px; height:24px; font-size:20px; line-height:24px; text-align:center` |
| 取消订阅胶囊 | `(28,352,352×84)` r42 | `(113,336,240×64)` r32 |
| `.remove-text` | `left:0; top:21px; width:352px; height:42px; font-size:32px; line-height:42px; color:#FF4245; text-align:center` | `left:0; top:16px; width:240px; height:32px; font-size:24px; line-height:32px; color:#FF4245; text-align:center` |

- `top = (胶囊高 − 文字行高) / 2`；FIT 60−30=30→15、84−42=42→21；ROUND 36−24=12→6、64−32=32→16。
- 新增胶囊按钮必须沿用“stack 背景 + 绝对定位居中 text”的写法，不再用 `div` 整高 `line-height` 依赖真机行为。
- 像素测量（无头模拟器最终 HAP）：FIT 首页文字 bbox 中心 (153, 431.5) 与胶囊中心 (153, 431.5) 一致；取消订阅文字中心 (203.0, 392.5)、胶囊中心 (204.0, 394.0)，误差 ≤1.5px；GT466 目视居中。

### 14.2 删除详细看图模式

- 删除 `entry/src/main/js/MainAbility/pages/fullchart/` 与 `pages/fullchart_r/`（6 个文件：HML/CSS/JS）。
- `entry/src/main/config.json` 页面由 10 页改为 8 页：FIT `index/detail/add/settings` + ROUND `index_r/detail_r/add_r/settings_r`。
- 路由与状态清理：`common/nav.js` 删除 `full` 映射与 `Nav.FULL`；`common/layout.js` 删除 `fullW/fullH`；`common/session.js` 删除 `chartLevel/chartEnd`。
- 交互清理：`detail/detail.hml`、`detail_r/detail_r.hml` 移除图表区 `onclick="onOpenFullChart"`；`detail.js`、`detail_r.js` 删除 `onOpenFullChart()` 及详细图状态重置。点击紧凑图表不再跳转，仅保留分时 / 日K / 月K / 年K 紧凑视图。
- 构建与测试同步：`tools/build.ps1`、`tools/verify-build.ps1` 页面清单 10→8、删除 fullchart 必需项；smoke 删除详细看图用例，新增“fullchart 页面/路由/入口已移除”断言。

### 14.3 首页点击股票正确进入对应详情（跨页交接）

- 现象：v1.0.9 真机上首页点击任意股票都进入 NVDA 详情。
- 根因：v1.0.9 多页拆分后每个页面是独立 JS 运行时，`globalThis.__wsState` 不保证跨页保留；同时 FIT 5 Pro 的 `@system.router` 仅支持 `replace/replaceUrl`，没有 `getParams`。详情页 `Session.get()` 得到空白状态，`detail.symbol` 为空便回退 `symbols[0]`（默认自选首项 NVDA）。
- 方案（不改用 router 参数、不依赖 globalThis）：
  1. `common/store.js` 新增 `KEY_ACTIVE_SYMBOL = 'ws_active_symbol'`、`saveActiveSymbol(symbol, done)`、`loadActiveSymbol(done)`，复用 `@system.storage` 600ms 超时/RESET 清理逻辑。
  2. 首页 `index/index.js`、`index_r/index_r.js` 引入 `Store`，`onOpen(index)` 先 `Session.openDetail(symbol)`，再 `Store.saveActiveSymbol(symbol, go)`；`go()` 带 `navigated` 防重与 200ms 超时兜底，随后 `Nav.go(Nav.DETAIL)`。
  3. 详情 `detail/detail.js`、`detail_r/detail_r.js` 的 `onInit` 用 `_layoutReady` / `_symbolReady` 双门控：已有 `detail.symbol` 则 `bindSymbol`；否则 `Store.loadActiveSymbol` 读取交接值，仍读不到才用 `_state.symbols[0]`。`bindSymbol` 统一归一化并写入 `Session`（`symbol/detailSymbol='AAPL'`）、刷新 UI 与绘图；`Layout.init` 与 `Session.ensure` 回调配合门控，只有两者都就绪才 `ready=true` 挂载舞台。
  4. 详情页 `onRemove` 取消订阅逻辑保持不变。
- 回归测试：smoke 新增端到端用例——mock 环境实例化首页 `onInit` 后调用 `onOpen(1)`，断言 `@system.storage` 写入 `ws_active_symbol='AAPL'` 且路由到 `pages/detail/detail`；再调用 `Session._reset()` 模拟新页面运行时，实例化 `detail` 与 `detail_r`，断言 FIT 的 `symbol/detailSymbol='AAPL'`、ROUND 的 `symbol/detailSymbol='TSLA'`，不得落回 NVDA。

### 14.4 48KB 限制说明与保留策略

- 用户提供的华为文档（canvasrenderingcontext2d 页面说明）指出：**从 API 23 开始，预览器已取消 JS 文件 48KB 大小限制；API 22 及之前 JS 文件不能超过 48KB**。
- 但本应用在 FIT 5 Pro 真机的实际安装表现：v1.0.6–v1.0.8 单页 99–112KB 报“转换BC文件失败”，v1.0.9 拆为静态多页（每页 <48KB）后真机安装成功。v1.0.10 未取得“API 23 手表安装器 BC 转换已取消 48KB”的实机证据，因此继续保持 8 页拆分与 `<48KB` 构建校验，避免重新引入已知安装故障；该文档信息已写入文档与回复，供后续真机验证后再决定是否放宽。

### 14.5 版本、测试与产物

- 版本升至 **1.0.10 / 1010**（`AppScope/app.json5`、`entry/src/main/config.json`、`settings` 与 `settings_r` 版本行 `轻鸿股票 v1.0.10 (1010)`）。
- smoke：**278 passed, 0 failed**；完整构建通过：hvigor release 26 tasks；原始 HAP `8/8 页 JS < 48KB，8/8 页 .bc 转换成功，最大页面 45,999 B`；最终 BIN-only HAP 22 条目 / 0 PNG / 0 `.bc`；Lite 兼容性扫描 9 个 JS 文件通过。
- 无头模拟器（-hs 524288，最终 HAP）抓帧正常：FIT 首页、详情第 3 页、AAPL 第 3 页、AAPL 日K（标题与数据均 AAPL）、NVDA 日K / 分时、设置、添加；GT466 首页、详情第 3 页、AAPL 第 3 页、月K、设置；无运行态 JS 异常 / OOM（详情日K 夹具在 WS 断开后出现 teardown `Expected a function`，截图已完成，非运行态错误）。
- 产物：HAP 115,765 B SHA256 `A23D48D1C302557F332B6F918B98F69C40AF3C0FED5B8B43529E240EC3CFAFA6`；APP 107,153 B SHA256 `AD16460AFAED5C5419E86334D1DE7AA5A1B24D50ADAE7B5FB4C558EB22158A9C`。
- 详细记录见 `docs/v1.0.10.md`。

## 15. v1.1.0 变更（全量控件文字居中）

### 15.1 真机截图问题

- 首页空状态蓝色胶囊“添加股票”文字贴在按钮顶部；添加页蓝色“搜索”胶囊文字明显偏上偏左（真机截图实测）。
- 根因：`.primary-button`、`.search-button` 仍为 `<div>` 背景 + 子 `<text>`，文字缺少 `left/top` 绝对定位，依赖父容器 `text-align`/行盒布局；与 v1.0.10 的状态胶囊、取消订阅属于同类问题。
- 设置页“开/关”胶囊旧实现依赖 `keep-opt` div 的 flex `justify-content/align-items:center`，虽在模拟器正常，但真机存在同源风险。

### 15.2 统一居中规范

带文字的可点击控件一律使用 `<stack>` 背景 + 绝对定位 `<text>`：
`left: 0; top: (H − lineHeight) / 2; width: 容器宽; height: lineHeight; line-height: lineHeight; text-align: center`。禁止 `div` 文本控件、flex 居中或整高行高依赖。

| 控件 | 尺寸 / 位置 | 行高 | 文字 top | 文本规格 |
|---|---|---|---|---|
| FIT 空状态“添加股票” | 352×96 r48 | 42 | 27 | 352×42, 32px |
| GT466 空状态“添加股票” | 260×68 r34 | 32 | 18 | 260×32, 24px |
| FIT 添加页“搜索” | (284,112) 96×76 r38 | 38 | 19 | 96×38, 30px |
| GT466 添加页“搜索” | (291,112) 86×62 r31 | 32 | 15 | 86×32, 24px |
| FIT 设置页“开/关” | 82×52 r26 | 34 | 9 | 82×34, 26px |
| GT466 设置页“开/关” | 62×40 r20 | 28 | 6 | 62×28, 21px |
| FIT 状态胶囊 / 取消订阅 | 250×60 / 352×84 | 30 / 42 | 15 / 21 | 24px / 32px |
| GT466 状态胶囊 / 取消订阅 | 240×36 / 240×64 | 24 / 32 | 6 / 16 | 20px / 24px |
| 周期胶囊（既有） | FIT 85×40 / GT 77×36 | 30 / 26 | 5 / 5 | 已居中，保持不变 |

- HML：`index/index_r` 空状态按钮、`add/add_r` 搜索按钮由 `div` 改 `stack`；`settings/settings_r` 两个常亮胶囊由 `div` 改 `stack`。
- CSS：对应容器移除 `text-align:center` / flex 居中；文字增加 `left:0; top:...`。
- ROUND 添加结果行 60px 卡片：`.result-symbol top:14px h32`（中心 30）、`.result-name/.result-badge top:16px h28`（中心 30），修正原 top 12/14 的 2px 偏上。
- 全量复核：所有页面圆钮图标（FIT 70 圆内 40px 图标 `15,15`；GT 58 圆内 34px 图标 `12,12`）预居中；导航标题 `text-align:center`；首页卡片两行与指标行按设计基线对齐。

### 15.3 回归测试与像素验收

- smoke 新增 8 项断言：FIT/ROUND 空状态按钮、搜索按钮、开/关胶囊均为 `stack` + 指定 `left/top/宽高`；圆屏结果行 60px 卡片居中；所有页面不存在 `div` 文本控件。smoke **286 passed, 0 failed**。
- 无头模拟器（-hs 524288，最终 HAP，全部 errlines=0）：
  - FIT：空状态首页按钮（蓝区中心 y=367.5、白字中心 y=367.5，垂直偏差 0.0px）；添加页搜索（蓝区中心 149.5、白字中心 149.5，垂直 0.0px，水平 0.5px）；设置页开/关；正常首页状态胶囊；详情第 3 页；日K；AAPL 第 3 页。
  - GT466：空状态首页、正常首页、添加页、设置页、详情第 3 页、日K。
- 版本升至 **1.1.0 / 1100**；`AppScope/app.json5`、`entry/src/main/config.json`、`settings/settings.js`、`settings_r/settings_r.js` 一致。
- 构建：8/8 页 JS < 48KB（最大 45,999 B）、8/8 页 `.bc` 转换成功；最终 BIN-only HAP 22 条目 / 0 PNG / 0 `.bc`。
- 产物：HAP 115,750 B SHA256 `334FE7D747E5330C85CC755515E56F440A722AD990A80D218E6D396CA81E1287`；APP 107,214 B SHA256 `82DFDB98B527B7579DD71042B6641F8569CB33B5DA13881185582495E5EC77A5`。
- 详细记录见 `docs/v1.1.0.md`。

## 16. v1.1.1 变更（API 10 基线 + 低 fetch 性能优化）

### 16.1 版本与 API 配置

- `build-profile.json5` / `build-profile.example.json5`：`compatibleSdkVersion: "4.0.0(10)"`，`targetSdkVersion: "6.1.0(23)"`。
- `entry/src/main/config.json`：`version = 1.1.1 / 1101`，`apiVersion.compatible = 40000010`，`target = 60100023`。
- 最终 HAP：`manifest.json.minPlatformVersion = 10`、`versionCode = 1101`、`versionName = 1.1.1`；`distroFilter` 保持 `rect,circle` 与 `408*480,466*466`。
- 仅适配 408×480（FIT 方屏）与 466×466（GT 圆屏），界面几何与 v1.1.0 完全一致（静态 CSS 不变）。

### 16.2 低 fetch 性能优化

- **慢网检测与自动轮询节流**（`common/net.js`）：耗时 ≥4000ms 进入慢网模式；自动轮询调用 `autoBlocked(15000)` 在距上次完成不足 15 秒时跳过；手动刷新、进入详情、切换/重按周期强制请求。
- **轻量报价交接**（`common/quote.js`、`common/store.js`）：`packBrief/unpackBrief` 11 段 ASCII，含 symbol 校验，严格 <128 字节（Lite storage 单值上限）；首页点击写入 `ws_active_quote`，详情页首帧先展示缓存报价；失败提示“连接失败 · 保留缓存报价”。
- **详情周期缓存**（`detail/detail_r`、`common/market.js`）：`klines[period].at` / `chart.at` 时间戳；日K/分时 8 秒、月K/年K 5 分钟；新鲜缓存直接复用（来源行“已显示缓存”）；过期先显示旧图并后台更新；月K/年K 不自动轮询。
- **K 线载荷减半**（`common/kline.js`）：日K/月K 请求 30 根（展示 24 根）；年K 请求 132 根月K（聚合 10 年）；删除详细看图残留死代码。
- **超时放宽**（`common/market.js`）：分时/日K/月K 20000ms，年K 25000ms；保留美股 `.OQ→.N` 回退与失败保留旧数据。

### 16.3 验收

- smoke **300 passed, 0 failed**（新增 API 10 配置、brief 报价长度/往返/错配拒绝、Net 慢网状态与节流、Market 超时与条数、详情缓存复用/过期强制刷新、v1.1.1 版本等 14 项）。
- 构建：8/8 页 JS < 48KB（最大 47,042 B）、8/8 页 `.bc` 转换成功；BIN-only HAP 22 条目 / 0 PNG / 0 `.bc`；verify-build 校验 API/版本/distroFilter 通过。
- 模拟器（-hs 524288，最终 HAP，errlines=0）：FIT 首页/日K/分时/月K/年K/详情第3页/设置页（v1.1.1 (1101)）/添加页；GT466 首页/日K/设置页/添加页。
- 产物：HAP 118,695 B SHA256 `31434FCE3E9A5E6EE93ECA07FA56632359BD596AF250942B2A6265A53E71FDF1`；APP 108,263 B SHA256 `163DEB025645509AB38543981E71047B4C737F9684FEE8ED5CC9E5444AA742BE`。
- 详细记录见 `docs/v1.1.1.md`。

