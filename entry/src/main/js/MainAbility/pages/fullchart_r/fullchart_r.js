import Net from '../../common/net.js';
import Quote from '../../common/quote.js';
import Kline from '../../common/kline.js';
import Session from '../../common/session.js';
import Market from '../../common/market.js';
import Layout from '../../common/layout.js';
import Gesture from '../../common/gesture.js';
import Screen from '../../common/screen.js';
import Nav from '../../common/nav.js';
import Fmt from '../../common/format.js';

var REFRESH_MS = 15000;
var PERIOD_LABELS = { minute: '分时', day: '日K', month: '月K', year: '年K' };
var PERIOD_ACTIVE_BG = '#0091FF';
var PERIOD_ACTIVE_FG = '#FFFFFF';
var PERIOD_IDLE_BG = '#1C1C1E';
var PERIOD_IDLE_FG = '#B3B3B8';
var CTRL_ON = '#FFFFFF';
var CTRL_OFF = '#4A4A4E';
var GREY = '#BFBFBF';

export default {
  data: {
    g: {},
    ready: false,
    detailSymbol: '',
    period: 'day',
    periodTabs: [],
    fullCandleChart: false,
    fullMinuteChart: false,
    fullCandles: [],
    fullStartText: '',
    fullEndText: '',
    fullAxisRows: [],
    fullInfoRows: [],
    showChartMessage: false,
    chartMessage: '',
    chartOptions: {
      xAxis: { min: 0, max: 31, display: false },
      yAxis: { min: 0, max: 100, display: false },
      series: {
        lineStyle: { width: '4px', smooth: true },
        headPoint: { shape: 'circle', size: 8, strokeWidth: 2, fillColor: '#FFFFFF', strokeColor: '#FFFFFF', display: true }
      }
    },
    chartSets: [],
    zoomOutColor: CTRL_OFF,
    zoomInColor: CTRL_OFF,
    panOlderColor: CTRL_OFF,
    panNewerColor: CTRL_OFF,
    ctrlButtons: []
  },

  onInit() {
    var that = this;
    this._active = false;
    this._timer = 0;
    this._state = Session.get();
    var d = this._state.detail;
    this.symbol = d.symbol || (this._state.symbols.length ? this._state.symbols[0] : '');
    this.period = d.period || 'day';
    this._chartLevel = typeof d.chartLevel === 'number' ? d.chartLevel : -1;
    this._chartEnd = typeof d.chartEnd === 'number' ? d.chartEnd : 0;
    this.detailSymbol = this.symbol;
    this.g = Layout.geometry(null);
    this.applyPeriodUI(this.period);
    this.updateFullChart();
    Layout.init(function (profile) {
      that.g = Layout.geometry(profile);
      that.updateFullChart();
      that.ready = true;
    });
    Session.ensure(function () {
      if (that._active) {
        Screen.apply(that._state.keepOn);
      }
      that.updateFullChart();
    });
  },

  onShow() {
    this._active = true;
    Screen.apply(this._state.keepOn);
    if (this.symbol && !this.hasPeriodData()) {
      Net.cancel();
      this.refreshChart(true);
    }
    this.startAuto();
  },

  onHide() {
    this._active = false;
    this.stopAuto();
    Net.cancel();
  },

  onDestroy() {
    this.onHide();
  },

  startAuto() {
    var that = this;
    if (this._timer) {
      return;
    }
    this._timer = setInterval(function () {
      that.refresh();
    }, REFRESH_MS);
  },

  stopAuto() {
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = 0;
    }
  },

  applyPeriodUI(period) {
    var active = period;
    if (active !== 'minute' && active !== 'day' && active !== 'month' && active !== 'year') {
      active = 'day';
    }
    this.period = active;
    var pMinuteBg = active === 'minute' ? PERIOD_ACTIVE_BG : PERIOD_IDLE_BG;
    var pMinuteFg = active === 'minute' ? PERIOD_ACTIVE_FG : PERIOD_IDLE_FG;
    var pDayBg = active === 'day' ? PERIOD_ACTIVE_BG : PERIOD_IDLE_BG;
    var pDayFg = active === 'day' ? PERIOD_ACTIVE_FG : PERIOD_IDLE_FG;
    var pMonthBg = active === 'month' ? PERIOD_ACTIVE_BG : PERIOD_IDLE_BG;
    var pMonthFg = active === 'month' ? PERIOD_ACTIVE_FG : PERIOD_IDLE_FG;
    var pYearBg = active === 'year' ? PERIOD_ACTIVE_BG : PERIOD_IDLE_BG;
    var pYearFg = active === 'year' ? PERIOD_ACTIVE_FG : PERIOD_IDLE_FG;
    this.periodTabs = [
      { label: '分时', bg: pMinuteBg, fg: pMinuteFg },
      { label: '日K', bg: pDayBg, fg: pDayFg },
      { label: '月K', bg: pMonthBg, fg: pMonthFg },
      { label: '年K', bg: pYearBg, fg: pYearFg }
    ];
  },

  hasPeriodData() {
    var d = this._state.detail;
    if (this.period === 'minute') {
      return !!(d.chart && d.chart.data.length);
    }
    var cache = d.klines[this.period];
    return !!(cache && cache.bars && cache.bars.length);
  },

  refresh() {
    if (!this._active) {
      return;
    }
    if (this.period === 'month' || this.period === 'year') {
      return;
    }
    this.refreshChart(false);
  },

  refreshChart(force) {
    var that = this;
    var symbol = this.symbol;
    var period = this.period;
    if (!this._active || !symbol || Net.isBusy()) {
      return;
    }
    if (!force && (period === 'month' || period === 'year')) {
      return;
    }
    if (period === 'minute') {
      Market.fetchMinute(symbol, function (result) {
        if (!that._active || that.symbol !== symbol || that.period !== 'minute') {
          return;
        }
        if (!result) {
          that.chartFailed();
          return;
        }
        that.updateFullChart();
      });
      return;
    }
    Market.fetchKline(symbol, period, true, function (result) {
      if (!that._active || that.symbol !== symbol || that.period !== period) {
        return;
      }
      if (!result) {
        that.chartFailed();
        return;
      }
      var hasBars = result.bars && result.bars.length > 0;
      if (!hasBars && (!result.quote || !result.quote.ok)) {
        that.chartFailed();
        return;
      }
      if (!hasBars && !that.hasPeriodData()) {
        that.clearFullChart();
        that.showChartMessage = true;
        that.chartMessage = (PERIOD_LABELS[period] || '日K') + '暂无数据';
        return;
      }
      that.updateFullChart();
    });
  },

  chartFailed() {
    if (this.hasPeriodData()) {
      return;
    }
    this.clearFullChart();
    this.showChartMessage = true;
    this.chartMessage = (PERIOD_LABELS[this.period] || '分时') + '获取失败 · 自动重试';
  },

  clearFullChart() {
    this.fullCandleChart = false;
    this.fullMinuteChart = false;
    this.fullCandles = [];
    this.fullStartText = '';
    this.fullEndText = '';
    this.fullAxisRows = [];
    this.fullInfoRows = [];
    this.zoomOutColor = CTRL_OFF;
    this.zoomInColor = CTRL_OFF;
    this.panOlderColor = CTRL_OFF;
    this.panNewerColor = CTRL_OFF;
    this.syncCtrlButtons();
  },

  syncCtrlButtons() {
    this.ctrlButtons = [
      { label: '−', color: this.zoomOutColor },
      { label: '+', color: this.zoomInColor },
      { label: '<', color: this.panOlderColor },
      { label: '>', color: this.panNewerColor }
    ];
  },

  updateFullChart() {
    var st = this._state;
    var period = this.period;
    this.detailSymbol = this.symbol;
    if (period === 'minute') {
      var chart = st.detail.chart;
      var hasMinute = !!(chart && chart.data.length);
      this.clearFullChart();
      this.fullMinuteChart = hasMinute;
      this.showChartMessage = !hasMinute;
      this.chartMessage = hasMinute ? '' : '正在加载分时…';
      if (hasMinute) {
        var quote = Market.currentQuote(this.symbol);
        var color = quote && quote.ok ? Fmt.changeColor(quote.change, st.redUp) : GREY;
        this.chartSets = [{ strokeColor: color, fillColor: color, gradient: false, data: chart.data }];
      }
      return;
    }
    var cache = st.detail.klines[period];
    var bars = cache && cache.bars ? cache.bars : [];
    if (!bars.length) {
      this.clearFullChart();
      this.showChartMessage = true;
      this.chartMessage = '正在加载' + (PERIOD_LABELS[period] || '日K') + '…';
      return;
    }
    this.fullMinuteChart = false;
    this.showChartMessage = false;
    this.chartMessage = '';
    var levels = Kline.zoomLevels(period);
    var level = typeof this._chartLevel === 'number' ? this._chartLevel : -1;
    if (level < 0 || level >= levels.length) {
      level = Kline.defaultZoomIndex(period, bars.length);
    }
    var win = Kline.windowBars(bars, levels[level], this._chartEnd);
    this._chartLevel = level;
    this._chartEnd = win.offset;
    st.detail.chartLevel = level;
    st.detail.chartEnd = win.offset;
    var plotW = this.g && this.g.fullW ? this.g.fullW : 294;
    var plotH = this.g && this.g.fullH ? this.g.fullH : 200;
    var built = Kline.buildCandles(win.bars, plotW, plotH, st.redUp, win.visible);
    this.fullCandles = built.candles;
    this.fullCandleChart = built.candles.length > 0;
    this.fullStartText = this.fullCandleChart ? Kline.dateLabel(period, built.firstDate) : '';
    this.fullEndText = this.fullCandleChart ? Kline.dateLabel(period, built.lastDate) : '';
    var round = !!(this.g && this.g.round);
    var axisTops = round ? [0, 71, 142] : [0, 91, 182];
    var infoTops = round ? [304, 324] : [316, 338];
    if (this.fullCandleChart) {
      this.fullAxisRows = [
        { top: axisTops[0] + 'px', text: Kline.axisPrice(built.max) },
        { top: axisTops[1] + 'px', text: Kline.axisPrice((built.max + built.min) / 2) },
        { top: axisTops[2] + 'px', text: Kline.axisPrice(built.min) }
      ];
    } else {
      this.fullAxisRows = [];
    }
    var last = win.bars[win.bars.length - 1];
    if (last && this.fullCandleChart) {
      this.fullInfoRows = [
        {
          top: infoTops[0] + 'px',
          text: '开 ' + Quote.price(last.open) + '  高 ' + Quote.price(last.high) + '  低 ' + Quote.price(last.low)
        },
        {
          top: infoTops[1] + 'px',
          text: '收 ' + Quote.price(last.close) + '  量 ' + Kline.volumeShort(last.volume) + '  ' + win.visible + '/' + win.total + '根'
        }
      ];
    } else {
      this.fullInfoRows = [];
    }
    var minEff = Math.min(levels[0], win.total);
    var maxEff = Math.min(levels[levels.length - 1], win.total);
    this.zoomInColor = win.visible > minEff ? CTRL_ON : CTRL_OFF;
    this.zoomOutColor = win.visible < maxEff ? CTRL_ON : CTRL_OFF;
    this.panOlderColor = win.start > 0 ? CTRL_ON : CTRL_OFF;
    this.panNewerColor = win.end < win.total ? CTRL_ON : CTRL_OFF;
    this.syncCtrlButtons();
  },

  onPeriodTab(index) {
    var order = ['minute', 'day', 'month', 'year'];
    this.onPeriod(order[Number(index)] || 'day');
  },

  onPeriod(period) {
    var next = period === 'minute' || period === 'day' || period === 'month' || period === 'year' ? period : 'day';
    this._state.detail.period = next;
    if (next === this.period) {
      if (this._active) {
        this.refreshChart(true);
      }
      return;
    }
    this.applyPeriodUI(next);
    Net.cancel();
    this._chartLevel = -1;
    this._chartEnd = 0;
    this._state.detail.chartLevel = -1;
    this._state.detail.chartEnd = 0;
    this.updateFullChart();
    if (this._active) {
      this.refreshChart(true);
    }
  },

  onCtrl(index) {
    var i = Number(index);
    if (i === 0) {
      this.onZoomOut();
    } else if (i === 1) {
      this.onZoomIn();
    } else if (i === 2) {
      this.onPanOlder();
    } else if (i === 3) {
      this.onPanNewer();
    }
  },

  stepZoom(direction) {
    if (this.period === 'minute') {
      return;
    }
    var bars = this._bars();
    var total = bars.length;
    if (!total) {
      return;
    }
    var levels = Kline.zoomLevels(this.period);
    var idx = this._chartLevel;
    if (idx < 0 || idx >= levels.length) {
      idx = Kline.defaultZoomIndex(this.period, total);
    }
    var cur = Math.min(levels[idx], total);
    var next = idx;
    if (direction > 0) {
      next = idx + 1;
      while (next < levels.length && Math.min(levels[next], total) <= cur) {
        next += 1;
      }
      if (next >= levels.length) {
        return;
      }
    } else {
      next = idx - 1;
      while (next >= 0 && Math.min(levels[next], total) >= cur) {
        next -= 1;
      }
      if (next < 0) {
        return;
      }
    }
    this._chartLevel = next;
    this.updateFullChart();
  },

  onZoomOut() {
    this.stepZoom(1);
  },

  onZoomIn() {
    this.stepZoom(-1);
  },

  panChart(direction) {
    if (this.period === 'minute') {
      return;
    }
    var bars = this._bars();
    var total = bars.length;
    if (!total) {
      return;
    }
    var levels = Kline.zoomLevels(this.period);
    var idx = this._chartLevel;
    if (idx < 0 || idx >= levels.length) {
      idx = Kline.defaultZoomIndex(this.period, total);
    }
    var visible = Math.min(levels[idx], total);
    var step = Math.floor(visible / 2);
    if (step < 1) {
      step = 1;
    }
    var maxOffset = total - visible;
    var next = this._chartEnd + (direction > 0 ? step : -step);
    if (next < 0) {
      next = 0;
    }
    if (next > maxOffset) {
      next = maxOffset;
    }
    if (next === this._chartEnd) {
      return;
    }
    this._chartEnd = next;
    this.updateFullChart();
  },

  onPanOlder() {
    this.panChart(1);
  },

  onPanNewer() {
    this.panChart(-1);
  },

  _bars() {
    var cache = this._state.detail.klines[this.period];
    return cache && cache.bars ? cache.bars : [];
  },

  onBack() {
    var d = this._state.detail;
    d.period = this.period;
    d.chartLevel = this._chartLevel;
    d.chartEnd = this._chartEnd;
    Nav.go(Nav.DETAIL);
  },

  onSwipe(event) {
    if (Gesture.swipeDir(event) === 'right') {
      this.onBack();
    }
  },

  onTouchStart(event) {
    Gesture.remember(this, event);
  },

  onTouchEnd(event) {
    if (Gesture.take(this, event) === 'right') {
      this.onBack();
    }
  }
};

