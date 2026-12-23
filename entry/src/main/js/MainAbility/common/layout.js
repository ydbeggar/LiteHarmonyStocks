/**
 * 屏幕形态判定与几何布局（v1.0.6 起支持 GT 系列圆屏）。
 *
 * 目标设备：
 * - 方屏：HUAWEI WATCH FIT 5 Pro 408×480（几何值与 v1.0.5 固定 px 完全一致）；
 * - 圆屏：HUAWEI WATCH GT 系列 466×466 / 454×454 / 390×390 等 1:1 圆形屏，
 *   按 466 基准几何等比缩放（scale = min(w, h) / 466）。
 *
 * 判定优先级（沿用轻鸿浏览器真机验证过的顺序）：
 * 1) windowWidth 与 windowHeight 相差 ≤2（1:1 是圆屏最强信号）；
 * 2) screenShape === 'circle' / 'rect'；
 * 3) model / product 含 GT / FIT 关键字兜底。
 * getInfo 失败、无回调或 600ms 超时 → 回落 FIT 408×480，保证首屏不空白。
 *
 * 页面通过 data.g 绑定内联几何；g 默认是方屏值，形态判定后一次 setData 切换。
 * 纯 ES5、零正则字面量（Lite JS 引擎硬限制）。
 */
import device from '@system.device';

var ROUND_BASE_SIZE = 466;
var FIT_SOURCE = {
  round: false,
  shape: 'rect',
  w: 408,
  h: 480,
  scale: 1
};

var FIT_GEO = {
  viewW: 408, viewH: 480,

  navX: 21, navY: 16, navW: 84, navH: 84,
  navDiscInset: 7, navDiscSize: 70, navDiscRadius: 35, navIconInset: 15, navIconSize: 40,
  navTitleX: 112, navTitleY: 30, navTitleW: 184, navTitleH: 46, navTitleFs: 34, navTitleLh: 46,

  homeTitleX: 28, homeTitleY: 30, homeTitleW: 240, homeTitleH: 46,
  homeTitleFs: 38, homeTitleLh: 46, homeTitleAlign: 'left',
  homeAddX: 302, homeAddY: 16, homeAddW: 84, homeAddH: 84,
  settingsBtnX: 302, settingsBtnY: 390, settingsBtnW: 84, settingsBtnH: 84,
  cornerDiscInset: 7, cornerDiscSize: 70, cornerDiscRadius: 35, cornerIconInset: 15, cornerIconSize: 40,

  listX: 16, listY: 104, listW: 376, listH: 376,
  stockItemW: 376, stockItemH: 112, listTailH: 140,
  stockCardW: 376, stockCardH: 104, stockCardR: 24,
  stockSymbolX: 20, stockSymbolY: 14, stockSymbolW: 160, stockSymbolH: 42, stockSymbolFs: 30, stockSymbolLh: 42,
  stockNameX: 20, stockNameY: 61, stockNameW: 154, stockNameH: 29, stockNameFs: 23, stockNameLh: 29,
  stockPriceX: 190, stockPriceY: 14, stockPriceW: 162, stockPriceH: 42, stockPriceFs: 32, stockPriceLh: 42,
  stockChangeX: 174, stockChangeY: 59, stockChangeW: 178, stockChangeH: 33, stockChangeFs: 26, stockChangeLh: 33,

  shaderX: 0, shaderY: 348, shaderW: 408, shaderH: 48,
  bottomBarX: 0, bottomBarY: 396, bottomBarW: 408, bottomBarH: 84,
  statusX: 28, statusY: 402, statusW: 250, statusH: 60, statusR: 30, statusFs: 24, statusLh: 30,

  emptyX: 28, emptyY: 154, emptyW: 352, emptyH: 270,
  emptyTitleH: 46, emptyTitleFs: 38, emptyTitleLh: 46,
  emptySubY: 64, emptySubH: 36, emptySubFs: 28, emptySubLh: 36,
  emptyAddY: 166, emptyAddW: 352, emptyAddH: 96, emptyAddR: 48,
  primaryTextFs: 32, primaryTextLh: 42,

  detailPriceX: 28, detailPriceY: 110, detailPriceW: 264, detailPriceH: 68, detailPriceFs: 60, detailPriceLh: 68,
  detailCurX: 300, detailCurY: 142, detailCurW: 80, detailCurH: 29, detailCurFs: 23, detailCurLh: 29,
  detailChangeX: 28, detailChangeY: 180, detailChangeW: 352, detailChangeH: 36, detailChangeFs: 28, detailChangeLh: 36,
  periodX: 28, periodY: 220, periodW: 352, periodH: 40,
  tabW: 85, tabH: 40, tabR: 20, tabFs: 22, tabLh: 30, tabTextH: 30, tabTextTop: 5,
  chartBoxX: 28, chartBoxY: 268, chartBoxW: 352, chartBoxH: 106,
  chartPlotH: 88, kDateTop: 88, kDateH: 18, kDateFs: 15, kDateLh: 18,
  chartMsgX: 0, chartMsgY: 34, chartMsgW: 352, chartMsgH: 39, chartMsgFs: 26, chartMsgLh: 36,
  quoteSourceX: 28, quoteSourceY: 400, quoteSourceW: 352, quoteSourceH: 32, quoteSourceFs: 23, quoteSourceLh: 29,

  /* 详细看图模式（点击图表进入）：大图表 + 价格刻度 + OHLC 信息 + 周期/缩放/翻看控件。
     横坐标/宽度复用 chartBoxX/chartBoxW，周期行复用 periodX/W/H 与 tabW/H/R/Fs/Lh/tabText*，
     日期行复用 kDateH/Fs/Lh，减少绑定字段与页面 JS 体积。 */
  fullChartY: 96, fullChartH: 200,
  fullPlotW: 294, fullPlotH: 200, fullAxisX: 298, fullAxisW: 54,
  fullGridMidY: 100, fullPlotBottomY: 199,
  fullAxisMid: 91, fullAxisLow: 182,
  fullAxisH: 18, fullAxisFs: 16, fullAxisLh: 18,
  fullDateY: 296,
  fullInfo1Y: 316, fullInfo2Y: 338, fullInfoH: 22, fullInfoFs: 21, fullInfoLh: 22,
  fullPeriodY: 364,
  ctrlX: 28, ctrlY: 410, ctrlW: 352, ctrlH: 44,
  ctrlBtnW: 82, ctrlBtnH: 44, ctrlBtnR: 22, ctrlBtnFs: 26, ctrlBtnLh: 32, ctrlBtnTextH: 32, ctrlBtnTextTop: 6,

  metricRowX: 28, metricRowW: 352, metricRowH: 52,
  m1Y: 120, m2Y: 172, m3Y: 224, m4Y: 276, m5Y: 328, m6Y: 380,
  moreRowX: 28, moreRowW: 352, moreRowH: 56,
  more1Y: 120, more2Y: 176, more3Y: 232, more4Y: 288,
  metricLabelW: 142, metricLabelH: 33, metricLabelFs: 26, metricLabelLh: 33,
  metricValueW: 210, metricValueH: 36, metricValueFs: 28, metricValueLh: 36,
  removeX: 28, removeY: 352, removeW: 352, removeH: 84, removeR: 42, removeFs: 32, removeLh: 42,
  pagerY: 440, pagerSlotW: 26, pagerSlotH: 12,
  pager0X: 165, pager1X: 191, pager2X: 217,

  schemeX: 28, schemeW: 352, schemeH: 84, schemeR: 24,
  schemeRedY: 100, schemeGreenY: 190,
  schemeTitleX: 22, schemeTitleY: 6, schemeTitleW: 210, schemeTitleH: 38, schemeTitleFs: 30, schemeTitleLh: 38,
  schemeSelectedX: 244, schemeSelectedY: 11, schemeSelectedW: 84, schemeSelectedH: 29, schemeSelectedFs: 23, schemeSelectedLh: 29,
  schemeUpX: 22, schemeUpY: 47, schemeUpW: 140, schemeUpH: 30, schemeUpFs: 24, schemeUpLh: 30,
  schemeDownX: 186, schemeDownY: 47, schemeDownW: 140, schemeDownH: 30, schemeDownFs: 24, schemeDownLh: 30,

  keepX: 28, keepY: 276, keepW: 352, keepH: 56,
  keepLabelW: 166, keepLabelH: 34, keepLabelFs: 26, keepLabelLh: 34,
  keepOptW: 82, keepOptH: 52, keepOptR: 26, keepOptFs: 26, keepOptLh: 34, keepGap: 10,

  versionX: 28, versionY: 336, versionW: 352, versionH: 26, versionFs: 22, versionLh: 26,
  authorX: 28, authorY: 360, authorW: 352, authorH: 26, authorFs: 22, authorLh: 26,
  declX: 28, declW: 352, declH: 22, declFs: 21, declLh: 22,
  decl1Y: 386, decl2Y: 406, decl3Y: 426,

  addInputX: 28, addInputY: 112, addInputW: 244, addInputH: 76, addInputR: 22,
  addInputPadL: 18, addInputPadR: 12, addInputFs: 28,
  searchBtnX: 284, searchBtnY: 112, searchBtnW: 96, searchBtnH: 76, searchBtnR: 38,
  searchTextW: 96, searchTextH: 38, searchTextFs: 30, searchTextLh: 38,
  addMsgX: 28, addMsgY: 196, addMsgW: 352, addMsgH: 30, addMsgFs: 22, addMsgLh: 28,
  addListX: 28, addListY: 232, addListW: 352, addListH: 212,
  resultItemW: 352, resultItemH: 84,
  resultCardW: 352, resultCardH: 76, resultCardR: 22,
  resultSymbolX: 16, resultSymbolY: 20, resultSymbolW: 132, resultSymbolH: 36, resultSymbolFs: 24, resultSymbolLh: 36,
  resultNameX: 150, resultNameY: 22, resultNameW: 114, resultNameH: 32, resultNameFs: 21, resultNameLh: 32,
  resultBadgeX: 268, resultBadgeY: 22, resultBadgeW: 70, resultBadgeH: 32, resultBadgeFs: 22, resultBadgeLh: 32
};

/* 466×466 圆屏基准布局（四周留出圆弧安全边距；其他 GT 分辨率按比例缩放） */
var ROUND_GEO = {
  viewW: 466, viewH: 466,

  navX: 96, navY: 56, navW: 68, navH: 68,
  navDiscInset: 5, navDiscSize: 58, navDiscRadius: 29, navIconInset: 12, navIconSize: 34,
  navTitleX: 123, navTitleY: 58, navTitleW: 220, navTitleH: 44, navTitleFs: 28, navTitleLh: 44,

  homeTitleX: 0, homeTitleY: 34, homeTitleW: 466, homeTitleH: 46,
  homeTitleFs: 32, homeTitleLh: 46, homeTitleAlign: 'center',
  homeAddX: 146, homeAddY: 360, homeAddW: 68, homeAddH: 68,
  settingsBtnX: 252, settingsBtnY: 360, settingsBtnW: 68, settingsBtnH: 68,
  cornerDiscInset: 5, cornerDiscSize: 58, cornerDiscRadius: 29, cornerIconInset: 12, cornerIconSize: 34,

  listX: 63, listY: 94, listW: 340, listH: 214,
  stockItemW: 340, stockItemH: 100, listTailH: 100,
  stockCardW: 340, stockCardH: 92, stockCardR: 20,
  stockSymbolX: 18, stockSymbolY: 10, stockSymbolW: 140, stockSymbolH: 34, stockSymbolFs: 25, stockSymbolLh: 34,
  stockNameX: 18, stockNameY: 48, stockNameW: 132, stockNameH: 24, stockNameFs: 19, stockNameLh: 24,
  stockPriceX: 158, stockPriceY: 10, stockPriceW: 164, stockPriceH: 36, stockPriceFs: 28, stockPriceLh: 36,
  stockChangeX: 158, stockChangeY: 46, stockChangeW: 164, stockChangeH: 28, stockChangeFs: 21, stockChangeLh: 28,

  shaderX: 0, shaderY: 276, shaderW: 466, shaderH: 32,
  bottomBarX: 0, bottomBarY: 308, bottomBarW: 466, bottomBarH: 158,
  statusX: 113, statusY: 314, statusW: 240, statusH: 36, statusR: 18, statusFs: 20, statusLh: 24,

  emptyX: 83, emptyY: 130, emptyW: 300, emptyH: 230,
  emptyTitleH: 40, emptyTitleFs: 30, emptyTitleLh: 40,
  emptySubY: 52, emptySubH: 32, emptySubFs: 23, emptySubLh: 32,
  emptyAddY: 130, emptyAddW: 260, emptyAddH: 68, emptyAddR: 34,
  primaryTextFs: 24, primaryTextLh: 32,

  detailPriceX: 73, detailPriceY: 128, detailPriceW: 210, detailPriceH: 62, detailPriceFs: 50, detailPriceLh: 62,
  detailCurX: 300, detailCurY: 150, detailCurW: 70, detailCurH: 28, detailCurFs: 20, detailCurLh: 28,
  detailChangeX: 73, detailChangeY: 192, detailChangeW: 320, detailChangeH: 34, detailChangeFs: 26, detailChangeLh: 34,
  periodX: 73, periodY: 230, periodW: 320, periodH: 36,
  tabW: 77, tabH: 36, tabR: 18, tabFs: 20, tabLh: 26, tabTextH: 26, tabTextTop: 5,
  chartBoxX: 73, chartBoxY: 270, chartBoxW: 320, chartBoxH: 102,
  chartPlotH: 84, kDateTop: 84, kDateH: 18, kDateFs: 14, kDateLh: 18,
  chartMsgX: 0, chartMsgY: 28, chartMsgW: 320, chartMsgH: 32, chartMsgFs: 22, chartMsgLh: 30,
  quoteSourceX: 73, quoteSourceY: 386, quoteSourceW: 320, quoteSourceH: 26, quoteSourceFs: 18, quoteSourceLh: 24,

  /* 466 基准的详细看图模式：四周留出圆弧安全区；390 时整体按 0.837 缩放 */
  fullChartY: 126, fullChartH: 158,
  fullPlotW: 268, fullPlotH: 158, fullAxisX: 272, fullAxisW: 48,
  fullGridMidY: 79, fullPlotBottomY: 157,
  fullAxisMid: 71, fullAxisLow: 142,
  fullAxisH: 16, fullAxisFs: 14, fullAxisLh: 16,
  fullDateY: 286,
  fullInfo1Y: 304, fullInfo2Y: 324, fullInfoH: 20, fullInfoFs: 18, fullInfoLh: 20,
  fullPeriodY: 346,
  ctrlX: 111, ctrlY: 388, ctrlW: 244, ctrlH: 36,
  ctrlBtnW: 52, ctrlBtnH: 36, ctrlBtnR: 18, ctrlBtnFs: 22, ctrlBtnLh: 26, ctrlBtnTextH: 26, ctrlBtnTextTop: 5,

  metricRowX: 73, metricRowW: 320, metricRowH: 44,
  m1Y: 124, m2Y: 170, m3Y: 216, m4Y: 262, m5Y: 308, m6Y: 354,
  moreRowX: 73, moreRowW: 320, moreRowH: 48,
  more1Y: 124, more2Y: 174, more3Y: 224, more4Y: 274,
  metricLabelW: 116, metricLabelH: 30, metricLabelFs: 21, metricLabelLh: 30,
  metricValueW: 180, metricValueH: 32, metricValueFs: 23, metricValueLh: 32,
  removeX: 113, removeY: 336, removeW: 240, removeH: 64, removeR: 32, removeFs: 24, removeLh: 32,
  pagerY: 420, pagerSlotW: 26, pagerSlotH: 12,

  schemeX: 83, schemeW: 300, schemeH: 68, schemeR: 20,
  schemeRedY: 104, schemeGreenY: 180,
  schemeTitleX: 18, schemeTitleY: 4, schemeTitleW: 170, schemeTitleH: 32, schemeTitleFs: 24, schemeTitleLh: 32,
  schemeSelectedX: 200, schemeSelectedY: 8, schemeSelectedW: 80, schemeSelectedH: 26, schemeSelectedFs: 18, schemeSelectedLh: 26,
  schemeUpX: 18, schemeUpY: 36, schemeUpW: 120, schemeUpH: 26, schemeUpFs: 20, schemeUpLh: 26,
  schemeDownX: 150, schemeDownY: 36, schemeDownW: 120, schemeDownH: 26, schemeDownFs: 20, schemeDownLh: 26,

  keepX: 103, keepY: 252, keepW: 260, keepH: 40,
  keepLabelW: 112, keepLabelH: 30, keepLabelFs: 22, keepLabelLh: 30,
  keepOptW: 62, keepOptH: 40, keepOptR: 20, keepOptFs: 21, keepOptLh: 28, keepGap: 8,

  versionX: 83, versionY: 300, versionW: 300, versionH: 24, versionFs: 18, versionLh: 24,
  authorX: 83, authorY: 324, authorW: 300, authorH: 24, authorFs: 18, authorLh: 24,
  declX: 93, declW: 280, declH: 20, declFs: 15, declLh: 20,
  decl1Y: 350, decl2Y: 368, decl3Y: 386,

  addInputX: 73, addInputY: 112, addInputW: 206, addInputH: 62, addInputR: 18,
  addInputPadL: 14, addInputPadR: 10, addInputFs: 24,
  searchBtnX: 291, searchBtnY: 112, searchBtnW: 86, searchBtnH: 62, searchBtnR: 31,
  searchTextW: 86, searchTextH: 32, searchTextFs: 24, searchTextLh: 32,
  addMsgX: 78, addMsgY: 186, addMsgW: 310, addMsgH: 26, addMsgFs: 18, addMsgLh: 26,
  addListX: 73, addListY: 220, addListW: 320, addListH: 170,
  resultItemW: 320, resultItemH: 66,
  resultCardW: 320, resultCardH: 60, resultCardR: 18,
  resultSymbolX: 14, resultSymbolY: 12, resultSymbolW: 120, resultSymbolH: 32, resultSymbolFs: 21, resultSymbolLh: 32,
  resultNameX: 134, resultNameY: 14, resultNameW: 104, resultNameH: 28, resultNameFs: 18, resultNameLh: 28,
  resultBadgeX: 244, resultBadgeY: 14, resultBadgeW: 62, resultBadgeH: 28, resultBadgeFs: 18, resultBadgeLh: 28
};

var current = null;
var started = false;
var pending = [];
var listeners = [];
var watchdog = 0;

function copy(source) {
  var out = {};
  var keys = Object.keys(source);
  for (var i = 0; i < keys.length; i += 1) {
    out[keys[i]] = source[keys[i]];
  }
  return out;
}

function toNumber(value, fallback) {
  var n = Number(value);
  return isFinite(n) && n > 0 ? n : fallback;
}

function classify(info) {
  var shape = info && info.screenShape ? String(info.screenShape).toLowerCase() : '';
  var w = info ? toNumber(info.windowWidth, 0) : 0;
  var h = info ? toNumber(info.windowHeight, 0) : 0;
  var model = '';
  if (info) {
    model = String(info.model || info.product || '').toUpperCase();
  }
  var round = false;
  if (w > 0 && h > 0 && Math.abs(w - h) <= 2) {
    round = true;
  } else if (shape === 'circle') {
    round = true;
  } else if (shape === 'rect') {
    round = false;
  } else if (model.indexOf('GT') >= 0) {
    round = true;
  } else if (model.indexOf('FIT') >= 0) {
    round = false;
  }
  var rawApi = info ? info.apiVersion : 0;
  var api = 0;
  if (typeof rawApi === 'number' && isFinite(rawApi)) {
    api = Math.floor(rawApi);
  } else if (typeof rawApi === 'string' && rawApi) {
    api = parseInt(rawApi, 10);
    if (isNaN(api)) {
      api = 0;
    }
  }
  if (round) {
    var rw = Math.round(w > 0 ? w : ROUND_BASE_SIZE);
    var rh = Math.round(h > 0 ? h : ROUND_BASE_SIZE);
    if (rw > 0 && rh > 0 && Math.abs(rw - rh) <= 2) {
      rw = Math.round((rw + rh) / 2);
      rh = rw;
    } else {
      rw = ROUND_BASE_SIZE;
      rh = ROUND_BASE_SIZE;
    }
    return {
      round: true,
      shape: 'circle',
      w: rw,
      h: rh,
      scale: rw / ROUND_BASE_SIZE,
      model: model,
      apiVersion: api,
      source: shape || String(rw) + 'x' + String(rh)
    };
  }
  return {
    round: false,
    shape: 'rect',
    w: FIT_SOURCE.w,
    h: FIT_SOURCE.h,
    scale: 1,
    model: model,
    apiVersion: api,
    source: shape || (w > 0 ? String(Math.round(w)) + 'x' + String(Math.round(h)) : 'fallback')
  };
}

function withMeta(g, profile) {
  g.w = profile.w;
  g.h = profile.h;
  g.round = profile.round;
  g.shape = profile.shape;
  g.scale = profile.scale;
  return g;
}

function geometry(profile) {
  var p = profile || FIT_SOURCE;
  if (!p.round) {
    return withMeta(copy(FIT_GEO), FIT_SOURCE);
  }
  var w = p.w || ROUND_BASE_SIZE;
  var h = p.h || ROUND_BASE_SIZE;
  var s = Math.min(w, h) / ROUND_BASE_SIZE;
  var out = {};
  var keys = Object.keys(ROUND_GEO);
  for (var i = 0; i < keys.length; i += 1) {
    var key = keys[i];
    var value = ROUND_GEO[key];
    if (typeof value === 'number') {
      out[key] = Math.max(1, Math.round(value * s));
    } else {
      out[key] = value;
    }
  }
  out.viewW = w;
  out.viewH = h;
  out.tabW = Math.max(24, Math.floor((out.periodW - 12) / 4));
  /* 分页点尺寸/点距保持 26×12 不缩放：圆点 18/8 与 left 4/9 是按 26px 槽位居中的 */
  out.pagerSlotW = 26;
  out.pagerSlotH = 12;
  out.pager0X = Math.round((w - 78) / 2);
  out.pager1X = out.pager0X + 26;
  out.pager2X = out.pager1X + 26;
  return withMeta(out, p);
}

/**
 * 把几何数值转成带 px 的字符串，供 HML 内联 style 直接绑定（{{g.xxx}} 不带 px 后缀）。
 * 这样编译后的渲染代码不再为每个长度追加 decodeURI("px")，整页 JS 体积从 ~128KB 降到 <112KB 上限。
 */
function styles(geo) {
  var out = {};
  var keys = Object.keys(geo);
  for (var i = 0; i < keys.length; i += 1) {
    var key = keys[i];
    var value = geo[key];
    if (typeof value === 'number') {
      out[key] = String(value) + 'px';
    } else {
      out[key] = value;
    }
  }
  return out;
}

function fitProfile() {
  return copy(FIT_SOURCE);
}

function notify(profile) {
  var queue = listeners;
  for (var i = 0; i < queue.length; i += 1) {
    try {
      queue[i](profile);
    } catch (err) {
      /* 单个回调异常不影响其它等待者 */
    }
  }
}

function finish(profile, fromDevice) {
  if (current) {
    /* getInfo 晚于 600ms 兜底才返回（如首次冷启或模拟器按需触发 HAL）：
       若当前只是 FIT 兜底而设备明确给出了不同形态/尺寸，补一次切换，避免圆屏一直用方屏布局。 */
    if (fromDevice && current.source === 'fallback' &&
        (profile.round !== current.round || profile.w !== current.w || profile.h !== current.h)) {
      current = profile;
      notify(profile);
    }
    return;
  }
  if (watchdog) {
    clearTimeout(watchdog);
    watchdog = 0;
  }
  current = profile;
  notify(profile);
}

function init(cb) {
  if (current) {
    if (typeof cb === 'function') {
      cb(current);
    }
    return;
  }
  if (typeof cb === 'function') {
    listeners.push(cb);
  }
  if (started) {
    return;
  }
  started = true;
  /* getInfo 无回调 / 异常时 600ms 后按 FIT 方屏继续，页面不能一直空等 */
  watchdog = setTimeout(function () {
    finish(classify(null), false);
  }, 600);
  try {
    if (!device || typeof device.getInfo !== 'function') {
      finish(classify(null), false);
      return;
    }
    device.getInfo({
      success: function (info) {
        finish(classify(info), true);
      },
      fail: function () {
        finish(classify(null), false);
      }
    });
  } catch (err) {
    finish(classify(null), false);
  }
}

function resetForTest() {
  current = null;
  started = false;
  pending = [];
  listeners = [];
  if (watchdog) {
    clearTimeout(watchdog);
    watchdog = 0;
  }
}

export default {
  init: init,
  get: function () {
    return current || fitProfile();
  },
  classify: classify,
  geometry: geometry,
  styles: styles,
  isRound: function () {
    return !!(current && current.round);
  },
  _reset: resetForTest
};