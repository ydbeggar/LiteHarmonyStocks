import Net from '../../common/net.js';
import Quote from '../../common/quote.js';
import Kline from '../../common/kline.js';
import Session from '../../common/session.js';
import Market from '../../common/market.js';
import Store from '../../common/store.js';
import Layout from '../../common/layout.js';
import Crown from '../../common/crown.js';
import Gesture from '../../common/gesture.js';
import Screen from '../../common/screen.js';
import Nav from '../../common/nav.js';
import Fmt from '../../common/format.js';

var REFRESH_MS = 15000;
/* 周期切换缓存复用：日K/分时 8 秒内不重复下载；月K/年K 5 分钟内复用，重按当前周期强制刷新。 */
var CACHE_FRESH_MS = 8000;
var LONG_CACHE_MS = 300000;
var PERIOD_LABELS = { minute: '分时', day: '日K', month: '月K', year: '年K' };
var PERIOD_ACTIVE_BG = '#0091FF';
var PERIOD_ACTIVE_FG = '#FFFFFF';
var PERIOD_IDLE_BG = '#1C1C1E';
var PERIOD_IDLE_FG = '#B3B3B8';
var RED = '#FF4245';
var GREY = '#BFBFBF';

function nowMs() {
  return new Date().getTime();
}

export default {
  data: {
    g: {},
    ready: false,
    detailSymbol: '',
    priceText: '—',
    currencyText: 'USD',
    changeText: '—',
    changeColor: GREY,
    sourceText: '正在获取行情…',
    openText: '—',
    previousText: '—',
    dayHighText: '—',
    dayLowText: '—',
    volumeText: '—',
    amountText: '—',
    yearHighText: '—',
    yearLowText: '—',
    marketCapText: '—',
    peText: '—',
    indicatorRows: [],
    extraRows: [],
    period: 'day',
    periodTabs: [],
    hasChart: false,
    showCandleChart: false,
    kCandles: [],
    kStartText: '',
    kEndText: '',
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
    detailPage: 0,
    dot0Width: 18,
    dot1Width: 8,
    dot2Width: 8,
    dot0Left: 4,
    dot1Left: 9,
    dot2Left: 9,
    dot0Color: '#FFFFFF',
    dot1Color: '#8C8C8C',
    dot2Color: '#8C8C8C',
    removeText: '取消订阅'
  },

  onInit() {
    var that = this;
    this._active = false;
    this._timer = 0;
    this._removeTimer = 0;
    this._layoutReady = false;
    this._symbolReady = false;
    this._state = Session.get();
    this.g = Layout.geometry(null);
    this.symbol = '';
    this.period = 'day';
    this.detailPage = 0;
    this.applyPeriodUI(this.period);
    this.updateDots(this.detailPage);

    Layout.init(function (profile) {
      that.g = Layout.geometry(profile);
      that.syncIndicatorRows();
      that._layoutReady = true;
      if (that._symbolReady && that.symbol) {
        that.updateDetail(that.symbol);
      }
      that.maybeReady();
    });
    Session.ensure(function () {
      if (that._active) {
        Screen.apply(that._state.keepOn);
      }
      if (that._symbolReady && that.symbol) {
        that.updateDetail(that.symbol);
      }
    });

    var existing = this._state.detail.symbol;
    if (existing) {
      this.bindSymbol(existing);
    } else {
      // 多页运行时彼此独立：首页已把点击的标的写入 ws_active_symbol，不能用默认列表首项兜底
      Store.loadActiveSymbol(function (saved, cachedRaw) {
        var hasSaved = !!(saved && String(saved));
        var next = hasSaved ? String(saved).toUpperCase() : '';
        if (!next && that._state.symbols.length) {
          next = that._state.symbols[0];
        }
        if (hasSaved && next && cachedRaw) {
          var cachedQuote = Quote.unpackBrief(cachedRaw, next);
          if (cachedQuote && cachedQuote.ok) {
            Session.rememberQuote(next, cachedQuote);
          }
        }
        that.bindSymbol(next);
      });
    }
  },

  bindSymbol(symbol) {
    var normalized = symbol ? String(symbol).toUpperCase() : '';
    if (!normalized) {
      this._symbolReady = true;
      this.maybeReady();
      return;
    }
    var d = this._state.detail;
    if (d.symbol !== normalized) {
      Session.openDetail(normalized);
    }
    this.symbol = normalized;
    this.period = d.period || 'day';
    this.detailPage = d.page || 0;
    this.applyPeriodUI(this.period);
    this.updateDots(this.detailPage);
    this.updateDetail(this.symbol);
    this._symbolReady = true;
    this.maybeReady();
    if (this._active) {
      this.refreshDetail(true);
    }
  },

  maybeReady() {
    if (this._layoutReady && this._symbolReady) {
      this.ready = true;
      this.applyCrown();
    }
  },

  onShow() {
    this._active = true;
    Screen.apply(this._state.keepOn);
    if (this.symbol) {
      if (this.period !== 'month' && this.period !== 'year') {
        // 进入详情属用户主动操作：缓存新鲜直接复用，否则立即请求，不受慢网自动轮询节流影响
        if (this.periodCacheFresh(this.period)) {
          this.sourceText = '已显示缓存';
        } else {
          this.refreshDetail(true);
        }
      }
    }
    this.startAuto();
    this.applyCrown();
  },

  onHide() {
    this._active = false;
    this.stopAuto();
    Net.cancel();
    Crown.cancel(this);
    if (this._removeTimer) {
      clearTimeout(this._removeTimer);
      this._removeTimer = 0;
    }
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

  applyCrown() {
    Crown.applyLater(this, [
      ['detailSwiper', true]
    ]);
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

  onPeriodTab(index) {
    var order = ['minute', 'day', 'month', 'year'];
    this.onPeriod(order[Number(index)] || 'day');
  },

  onPeriod(period) {
    var next = period === 'minute' || period === 'day' || period === 'month' || period === 'year' ? period : 'day';
    this._state.detail.period = next;
    if (next === this.period) {
      if (this._active) {
        this.refreshDetail(true);
      }
      return;
    }
    this.applyPeriodUI(next);
    Net.cancel();
    var hasQuotes = this.hasPeriodCache(next);
    this.updateDetail(this.symbol);
    if (hasQuotes && this.periodCacheFresh(next)) {
      this.sourceText = '已显示缓存';
      return;
    }
    if (hasQuotes) {
      this.sourceText = '已显示缓存 · 正在后台更新';
    }
    if (this._active) {
      this.refreshDetail(true);
    }
  },

  hasPeriodCache(period) {
    var st = this._state;
    if (period === 'minute') {
      var chart = st.detail.chart;
      return !!(chart && chart.data && chart.data.length);
    }
    var cache = st.detail.klines[period];
    return !!(cache && cache.bars && cache.bars.length);
  },

  periodCacheFresh(period) {
    if (!this.hasPeriodCache(period)) {
      return false;
    }
    var st = this._state;
    var at = period === 'minute' ? (st.detail.chart ? st.detail.chart.at : 0) : (st.detail.klines[period] ? st.detail.klines[period].at : 0);
    if (typeof at !== 'number' || !at) {
      return false;
    }
    var ttl = (period === 'month' || period === 'year') ? LONG_CACHE_MS : CACHE_FRESH_MS;
    return (nowMs() - at) < ttl;
  },

  refresh() {
    if (!this._active) {
      return;
    }
    if (this.period === 'month' || this.period === 'year') {
      return;
    }
    this.refreshDetail(false);
  },

  refreshDetail(force) {
    var symbol = this.symbol;
    if (!symbol || Net.isBusy()) {
      return;
    }
    if (force !== true && this.periodCacheFresh(this.period)) {
      this.sourceText = '已显示缓存';
      return;
    }
    if (force !== true && Net.autoBlocked(REFRESH_MS)) {
      return;
    }
    var quote = Market.currentQuote(symbol);
    if (quote && quote.ok) {
      this.sourceText = '正在更新 · 保留报价';
    } else {
      this.sourceText = '正在获取行情…';
    }
    if (this.period === 'minute') {
      this.requestMinute(symbol);
      return;
    }
    this.requestKline(symbol, this.period, true);
  },

  requestMinute(symbol) {
    var that = this;
    Market.fetchMinute(symbol, function (result) {
      if (!that._active || that.symbol !== symbol || that.period !== 'minute') {
        return;
      }
      if (!result) {
        that.detailFailed();
        return;
      }
      that.updateDetail(symbol);
    });
  },

  requestKline(symbol, period, allowAlt) {
    var that = this;
    Market.fetchKline(symbol, period, allowAlt, function (result) {
      if (!that._active || that.symbol !== symbol || that.period !== period) {
        return;
      }
      if (!result) {
        that.detailFailed();
        return;
      }
      var hasBars = result.bars && result.bars.length > 0;
      if (!hasBars && (!result.quote || !result.quote.ok)) {
        that.detailFailed();
        return;
      }
      that.updateDetail(symbol);
    });
  },

  detailFailed() {
    var quote = Market.currentQuote(this.symbol);
    if (quote && quote.ok) {
      this.sourceText = quote.cached ? '连接失败 · 保留缓存报价' : ('刷新失败 · 保留 ' + Quote.quoteTime(quote));
    } else {
      this.sourceText = '连接失败 · 自动重试';
    }
    var hasData = false;
    if (this.period === 'minute') {
      hasData = !!(this._state.detail.chart && this._state.detail.chart.data.length);
    } else {
      var cache = this._state.detail.klines[this.period];
      hasData = !!(cache && cache.bars && cache.bars.length);
    }
    if (!hasData) {
      var label = PERIOD_LABELS[this.period] || '分时';
      this.showChartMessage = true;
      this.chartMessage = label + '获取失败 · 自动重试';
    }
  },

  syncIndicatorRows() {
    var round = !!(this.g && this.g.round);
    var m = round ? [124, 170, 216, 262, 308, 354] : [120, 172, 224, 276, 328, 380];
    var r = round ? [124, 174, 224, 274] : [120, 176, 232, 288];
    this.indicatorRows = [
      { label: '开盘', value: this.openText || '—', top: m[0] + 'px' },
      { label: '昨收', value: this.previousText || '—', top: m[1] + 'px' },
      { label: '日内最高', value: this.dayHighText || '—', top: m[2] + 'px' },
      { label: '日内最低', value: this.dayLowText || '—', top: m[3] + 'px' },
      { label: '成交量', value: this.volumeText || '—', top: m[4] + 'px' },
      { label: '成交额', value: this.amountText || '—', top: m[5] + 'px' }
    ];
    this.extraRows = [
      { label: '52 周最高', value: this.yearHighText || '—', top: r[0] + 'px' },
      { label: '52 周最低', value: this.yearLowText || '—', top: r[1] + 'px' },
      { label: '总市值', value: this.marketCapText || '—', top: r[2] + 'px' },
      { label: '市盈率', value: this.peText || '—', top: r[3] + 'px' }
    ];
  },

  updateDetail(symbol) {
    var st = this._state;
    var quote = Market.currentQuote(symbol);
    this.detailSymbol = symbol;
    if (!quote || !quote.ok) {
      this.priceText = '—';
      this.changeText = '—';
      this.changeColor = GREY;
      this.currencyText = 'USD';
      this.openText = '—';
      this.previousText = '—';
      this.dayHighText = '—';
      this.dayLowText = '—';
      this.volumeText = '—';
      this.amountText = '—';
      this.yearHighText = '—';
      this.yearLowText = '—';
      this.marketCapText = '—';
      this.peText = '—';
    } else {
      this.priceText = Quote.price(quote.price);
      this.changeText = Quote.signed(quote.change) + ' (' + Quote.signed(quote.changePercent, '%') + ')';
      this.changeColor = Fmt.changeColor(quote.change, st.redUp);
      this.currencyText = quote.currency || 'USD';
      this.openText = Quote.price(quote.open);
      this.previousText = Quote.price(quote.previousClose);
      this.dayHighText = Quote.price(quote.high);
      this.dayLowText = Quote.price(quote.low);
      this.volumeText = Quote.volume(quote.volume);
      var unit = Quote.currencyUnit(quote.currency);
      this.amountText = Quote.amount(quote.amount, unit);
      this.yearHighText = Quote.price(quote.yearHigh);
      this.yearLowText = Quote.price(quote.yearLow);
      this.marketCapText = Quote.marketCap(quote.marketCap, unit);
      this.peText = Fmt.validNumber(quote.pe) ? quote.pe.toFixed(2) : '—';
      this.sourceText = Quote.sourceLine(quote);
    }
    this.syncIndicatorRows();
    if (this.period === 'minute') {
      var chart = st.detail.chart;
      var hasMinute = !!(chart && chart.data.length);
      this.hasChart = hasMinute;
      this.showCandleChart = false;
      this.kCandles = [];
      this.kStartText = '';
      this.kEndText = '';
      this.showChartMessage = !hasMinute;
      this.chartMessage = hasMinute ? '' : '正在加载分时…';
      if (hasMinute) {
        var color = quote && quote.ok ? Fmt.changeColor(quote.change, st.redUp) : GREY;
        this.chartSets = [{ strokeColor: color, fillColor: color, gradient: false, data: chart.data }];
      }
      return;
    }
    this.hasChart = false;
    var period = this.period;
    var cache = st.detail.klines[period];
    var bars = cache && cache.bars ? cache.bars : [];
    var label = PERIOD_LABELS[period] || '日K';
    var spec = Kline.periodSpec(period);
    var chartW = this.g && this.g.chartW ? this.g.chartW : 352;
    var chartH = this.g && this.g.chartH ? this.g.chartH : 88;
    var built = Kline.buildCandles(bars, chartW || 352, chartH || 88, st.redUp, spec.maxBars);
    this.showCandleChart = built.candles.length > 0;
    this.kCandles = built.candles;
    this.kStartText = this.showCandleChart ? Kline.dateLabel(period, built.firstDate) : '';
    this.kEndText = this.showCandleChart ? Kline.dateLabel(period, built.lastDate) : '';
    this.showChartMessage = !this.showCandleChart;
    this.chartMessage = this.showCandleChart ? '' : '正在加载' + label + '…';
  },

  onDetailChange(event) {
    var index = event && event.index !== undefined ? Number(event.index) : 0;
    this.detailPage = index;
    this._state.detail.page = index;
    this.updateDots(index);
  },

  updateDots(index) {
    var widths = [8, 8, 8];
    var colors = ['#8C8C8C', '#8C8C8C', '#8C8C8C'];
    if (widths[index] !== undefined) {
      widths[index] = 18;
      colors[index] = '#FFFFFF';
    }
    this.dot0Width = widths[0];
    this.dot1Width = widths[1];
    this.dot2Width = widths[2];
    this.dot0Left = widths[0] === 18 ? 4 : 9;
    this.dot1Left = widths[1] === 18 ? 4 : 9;
    this.dot2Left = widths[2] === 18 ? 4 : 9;
    this.dot0Color = colors[0];
    this.dot1Color = colors[1];
    this.dot2Color = colors[2];
  },

  onRemove() {
    var that = this;
    if (this.removeText !== '再点一次确认') {
      this.removeText = '再点一次确认';
      this._removeTimer = setTimeout(function () {
        that.removeText = '取消订阅';
        that._removeTimer = 0;
      }, 2200);
      return;
    }
    if (this._removeTimer) {
      clearTimeout(this._removeTimer);
      this._removeTimer = 0;
    }
    var st = this._state;
    var removed = this.symbol;
    var next = [];
    for (var i = 0; i < st.symbols.length; i += 1) {
      if (st.symbols[i] !== removed) {
        next.push(st.symbols[i]);
      }
    }
    st.symbols = next;
    delete st.quotes[removed];
    delete st.missing[removed];
    st.detail.symbol = '';
    st.detail.quote = null;
    st.detail.klines = {};
    st.detail.chart = null;
    st.detail.period = 'day';
    st.detail.page = 0;
    this.removeText = '取消订阅';
    Store.saveSymbols(next, function (ok) {
      if (!ok) {
        st.statusText = '已移除 · 保存失败';
      }
    });
    Nav.go(Nav.HOME);
  },

  onBack() {
    Nav.go(Nav.HOME);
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


