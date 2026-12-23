import Net from '../../common/net.js';
import Quote from '../../common/quote.js';
import Store from '../../common/store.js';
import Catalog from '../../common/catalog.js';
import Crown from '../../common/crown.js';
import Gesture from '../../common/gesture.js';
import Screen from '../../common/screen.js';
import Kline from '../../common/kline.js';
import Layout from '../../common/layout.js';

var RED = '#FF4245';
var GREEN = '#30D158';
var GREY = '#BFBFBF';
var REFRESH_MS = 15000;
var VERSION_TEXT = '轻鸿股票 v1.0.8 (1008)';
var KEEP_ON_BG = '#0091FF';
var KEEP_OFF_BG = '#1C1C1E';
var KEEP_ON_FG = '#FFFFFF';
var KEEP_OFF_FG = '#8C8C8C';
var PERIOD_ACTIVE_BG = '#0091FF';
var PERIOD_IDLE_BG = '#141416';
var PERIOD_ACTIVE_FG = '#FFFFFF';
var PERIOD_IDLE_FG = '#8C8C8C';
var CTRL_ON = '#FFFFFF';
var CTRL_OFF = '#4A4A4E';
var PERIOD_LABELS = { minute: '分时', day: '日K', month: '月K', year: '年K' };

function validNumber(value) {
  return typeof value === 'number' && isFinite(value);
}

function changeColor(change, redUp) {
  if (!validNumber(change) || change === 0) {
    return GREY;
  }
  var up = change > 0;
  if (redUp) {
    return up ? RED : GREEN;
  }
  return up ? GREEN : RED;
}

function pad(value) {
  return value < 10 ? '0' + value : String(value);
}

function clock() {
  var now = new Date();
  return pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
}

function inputValue(event) {
  if (event === null || event === undefined) {
    return '';
  }
  if (typeof event === 'string') {
    return event;
  }
  if (typeof event.value === 'string') {
    return event.value;
  }
  if (typeof event.text === 'string') {
    return event.text;
  }
  return '';
}

export default {
  data: {
    view: 'home',
    showHome: true,
    showDetail: false,
    showSettings: false,
    showAdd: false,
    hasSymbols: true,
    showEmpty: false,
    symbols: [],
    rows: [],
    statusText: '点按刷新 · 15 秒自动',
    selected: '',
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
    hasChart: false,
    showCandleChart: false,
    kCandles: [],
    kStartText: '',
    kEndText: '',
    period: 'day',
    pMinuteBg: PERIOD_IDLE_BG, pMinuteFg: PERIOD_IDLE_FG,
    pDayBg: PERIOD_ACTIVE_BG, pDayFg: PERIOD_ACTIVE_FG,
    pMonthBg: PERIOD_IDLE_BG, pMonthFg: PERIOD_IDLE_FG,
    pYearBg: PERIOD_IDLE_BG, pYearFg: PERIOD_IDLE_FG,
    showChartMessage: true,
    chartMessage: '正在加载日K…',
    g: Layout.styles(Layout.geometry(null)),
    chartOptions: {
      xAxis: { min: 0, max: 31, display: false },
      yAxis: { min: 0, max: 100, display: false },
      series: {
        lineStyle: { width: '4px', smooth: true },
        headPoint: {
          shape: 'circle', size: 8, strokeWidth: 2,
          fillColor: '#FFFFFF', strokeColor: '#FFFFFF', display: true
        }
      }
    },
    chartSets: [{ strokeColor: GREY, fillColor: GREY, gradient: false, data: Quote.makeChart([], 32).data }],
    detailPage: 0,
    /* 详细看图模式（点击图表进入） */
    showChart: false,
    fullCandles: [],
    fullCandleChart: false,
    fullMinuteChart: false,
    fullStartText: '',
    fullEndText: '',
    fullAxisRows: [],
    fullInfoRows: [],
    zoomOutColor: CTRL_OFF,
    zoomInColor: CTRL_OFF,
    panOlderColor: CTRL_OFF,
    panNewerColor: CTRL_OFF,
    periodTabs: [
      { key: 'minute', label: '分时', bg: PERIOD_IDLE_BG, fg: PERIOD_IDLE_FG },
      { key: 'day', label: '日K', bg: PERIOD_IDLE_BG, fg: PERIOD_IDLE_FG },
      { key: 'month', label: '月K', bg: PERIOD_IDLE_BG, fg: PERIOD_IDLE_FG },
      { key: 'year', label: '年K', bg: PERIOD_IDLE_BG, fg: PERIOD_IDLE_FG }
    ],
    ctrlButtons: [
      { label: '−', color: CTRL_OFF },
      { label: '+', color: CTRL_OFF },
      { label: '<', color: CTRL_OFF },
      { label: '>', color: CTRL_OFF }
    ],
    ready: false,
    dot0Width: 18, dot1Width: 8, dot2Width: 8,
    dot0Left: 4, dot1Left: 9, dot2Left: 9,
    dot0Color: '#FFFFFF', dot1Color: '#8C8C8C', dot2Color: '#8C8C8C',
    redUp: true,
    redUpBg: '#1C1C1E', greenUpBg: '#141416',
    redUpBorder: '#0091FF', greenUpBorder: '#2C2C2E',
    redUpMark: '已选', greenUpMark: '',
    keepOn: true,
    kOnBg: KEEP_ON_BG, kOffBg: KEEP_OFF_BG,
    kOnFg: KEEP_ON_FG, kOffFg: KEEP_OFF_FG,
    versionText: VERSION_TEXT,
    addResults: [],
    hasAddResults: true,
    addMessage: '输入代码或英文缩写，如 NVDA / APPLE',
    addMessageColor: GREY,
    removeText: '取消订阅'
  },

  onInit() {
    var that = this;
    this._quotes = {};
    this._charts = {};
    this._klines = {};
    this._missing = {};
    this._active = false;
    this._initialized = false;
    this._timer = 0;
    this._removeTimer = 0;
    // 输入框内容只放非响应式字段：Lite 的 input 若绑定 value 并在每次输入时 setData，
    // 会触发输入法内存尖峰导致崩溃；搜索只在点按“搜索”或结果行时更新数据。
    this._query = '';
    this._results = [];
    this._chartLevel = -1;
    this._chartEnd = 0;
    // 只保留一份预拼好的样式字符串对象 g；蜡烛图所需的数值宽高从 g 解析，
    // 不再额外常驻 180 个数值字段的 _geo（降低 512KB Lite JS 堆占用）。
    this.g = Layout.styles(Layout.geometry(null));
    this.applyPeriodUI('day');
    // 先用方屏几何渲染首屏；设备形态判定完成后（≤600ms）一次性切换 FIT / GT 圆屏几何。
    Layout.init(function (profile) {
      that.g = Layout.styles(Layout.geometry(profile));
      if (that.view === 'detail' && that.selected) {
        that.updateDetail(that.selected);
      }
      /* 首次拿到设备形态后再挂载界面：list 的行高只在创建时测量一次，
         若先用 FIT 几何建列表再切圆屏，行距会残留 112px，故等几何确定后一次性渲染。 */
      that.ready = true;
    });
    this.applyKeepUI();
    // 先用默认自选渲染首屏，避免 storage 回调较慢或模拟器不回调时列表空白；
    // Store.load 返回后会用本地保存的自选与配色覆盖。
    var preset = Store.defaults();
    this.symbols = preset;
    this.selected = preset.length ? preset[0] : '';
    this.rebuildRows();
    this.showHotResults();
    this.applyScheme();
    Store.load(function (state) {
      that.symbols = state.symbols;
      that.redUp = state.redUp;
      that.keepOn = state.keepOn !== false;
      that.selected = state.symbols.length ? state.symbols[0] : '';
      that.applyKeepUI();
      that.rebuildRows();
      that.applyScheme();
      Screen.apply(that.keepOn);
      that._initialized = true;
      if (that._active) {
        that.startAuto();
        that.refresh();
      }
    });
  },

  onShow() {
    this._active = true;
    Screen.apply(this.keepOn);
    if (this._initialized) {
      this.startAuto();
      this.refresh();
    }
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

  setView(name) {
    Net.cancel();
    this.view = name;
    this.showHome = name === 'home';
    this.showDetail = name === 'detail';
    this.showSettings = name === 'settings';
    this.showAdd = name === 'add';
    if (name !== 'detail') {
      this.removeText = '取消订阅';
    }
    if (name === 'detail') {
      this.detailPage = 0;
      this.showChart = false;
      this._chartLevel = -1;
      this._chartEnd = 0;
      this.updateDots(0);
    } else {
      this.showChart = false;
    }
    this.applyCrown();
  },

  applyCrown() {
    Crown.applyLater(this, [
      ['homeList', this.showHome && this.hasSymbols],
      ['detailSwiper', this.showDetail && !this.showChart]
    ]);
  },

  rebuildRows() {
    var output = [];
    for (var i = 0; i < this.symbols.length; i += 1) {
      var symbol = this.symbols[i];
      var quote = this._quotes[symbol];
      var hasQuote = quote && quote.ok;
      output.push({
        symbol: symbol,
        name: Quote.shortName(symbol),
        priceText: hasQuote ? Quote.price(quote.price) : '—',
        changeText: hasQuote ? Quote.signed(quote.changePercent, '%') : (this._missing[symbol] ? '未找到' : '等待更新'),
        changeColor: hasQuote ? changeColor(quote.change, this.redUp) : GREY
      });
    }
    this.rows = output;
    this.hasSymbols = output.length > 0;
    this.showEmpty = output.length === 0;
  },

  refresh() {
    if (!this._active || !this._initialized) {
      return;
    }
    if (this.view === 'home') {
      this.refreshHome();
    } else if (this.view === 'detail') {
      // 月K / 年K 载荷较大，不做 15 秒轮询；点按当前周期或切换周期时手动刷新。
      if (this.period === 'month' || this.period === 'year') {
        return;
      }
      this.refreshDetail();
    }
  },

  onRefresh() {
    this.refresh();
  },

  refreshHome() {
    var that = this;
    if (!this.symbols.length || Net.isBusy()) {
      return;
    }
    var requested = this.symbols.slice();
    this.statusText = '正在更新…';
    Net.request(Quote.quoteUrl(requested), {
      onSuccess: function (text) {
        if (that.view !== 'home') {
          return;
        }
        var quotes = Quote.parseQuotes(text, requested);
        var valid = 0;
        for (var i = 0; i < quotes.length; i += 1) {
          var quote = quotes[i];
          if (quote.ok) {
            valid += 1;
            that._quotes[quote.symbol] = quote;
            delete that._missing[quote.symbol];
          } else {
            that._missing[quote.symbol] = true;
          }
        }
        that.rebuildRows();
        if (valid === requested.length) {
          that.statusText = clock() + ' 已更新';
        } else if (valid > 0) {
          that.statusText = '部分无效 · 点按刷新';
        } else {
          that.statusText = '代码无效或暂无报价';
        }
      },
      onFail: function () {
        if (that.view === 'home') {
          that.statusText = '连接失败 · 点按重试';
        }
      }
    });
  },

  onOpen(index) {
    var symbol = this.symbols[Number(index)];
    if (!symbol) {
      return;
    }
    this.selected = symbol;
    this.period = 'day';
    this.applyPeriodUI('day');
    this.setView('detail');
    this.updateDetail(symbol);
    this.refreshDetail();
  },

  applyPeriodUI(period) {
    var active = period;
    if (active !== 'minute' && active !== 'day' && active !== 'month' && active !== 'year') {
      active = 'day';
    }
    this.period = active;
    this.pMinuteBg = active === 'minute' ? PERIOD_ACTIVE_BG : PERIOD_IDLE_BG;
    this.pMinuteFg = active === 'minute' ? PERIOD_ACTIVE_FG : PERIOD_IDLE_FG;
    this.pDayBg = active === 'day' ? PERIOD_ACTIVE_BG : PERIOD_IDLE_BG;
    this.pDayFg = active === 'day' ? PERIOD_ACTIVE_FG : PERIOD_IDLE_FG;
    this.pMonthBg = active === 'month' ? PERIOD_ACTIVE_BG : PERIOD_IDLE_BG;
    this.pMonthFg = active === 'month' ? PERIOD_ACTIVE_FG : PERIOD_IDLE_FG;
    this.pYearBg = active === 'year' ? PERIOD_ACTIVE_BG : PERIOD_IDLE_BG;
    this.pYearFg = active === 'year' ? PERIOD_ACTIVE_FG : PERIOD_IDLE_FG;
    this.periodTabs = [
      { key: 'minute', label: '分时', bg: this.pMinuteBg, fg: this.pMinuteFg },
      { key: 'day', label: '日K', bg: this.pDayBg, fg: this.pDayFg },
      { key: 'month', label: '月K', bg: this.pMonthBg, fg: this.pMonthFg },
      { key: 'year', label: '年K', bg: this.pYearBg, fg: this.pYearFg }
    ];
  },

  onPeriodTab(index) {
    var tab = this.periodTabs[Number(index)];
    if (!tab || !tab.key) {
      return;
    }
    this.onPeriod(tab.key);
  },

  onPeriod(period) {
    if (period !== 'minute' && period !== 'day' && period !== 'month' && period !== 'year') {
      return;
    }
    if (this.period === period && this.view === 'detail') {
      if (!Net.isBusy()) {
        this.refreshDetail();
      }
      return;
    }
    this.applyPeriodUI(period);
    Net.cancel();
    if (this.showChart) {
      this._chartLevel = -1;
      this._chartEnd = 0;
    }
    if (this.view === 'detail' && this.selected) {
      this.updateDetail(this.selected);
      this.refreshDetail();
    }
  },

  refreshDetail() {
    var symbol = this.selected;
    if (!symbol || Net.isBusy()) {
      return;
    }
    if (this._quotes[symbol] && this._quotes[symbol].ok) {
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
    Net.request(Quote.minuteUrl(symbol), {
      onSuccess: function (text) {
        if (that.view !== 'detail' || that.selected !== symbol || that.period !== 'minute') {
          return;
        }
        var result = Quote.parseMinute(text, symbol);
        if (!result || !result.quote.ok) {
          that.detailFailed();
          return;
        }
        that._quotes[symbol] = result.quote;
        delete that._missing[symbol];
        if (result.prices.length) {
          that._charts[symbol] = Quote.makeChart(result.prices, 32);
        }
        that.updateDetail(symbol);
        that.rebuildRows();
      },
      onFail: function () {
        if (that.view === 'detail' && that.selected === symbol && that.period === 'minute') {
          that.detailFailed();
        }
      }
    });
  },

  requestKline(symbol, period, allowAlt) {
    var that = this;
    var quote = this._quotes[symbol];
    var quoteCode = quote && quote.ok && quote.code ? quote.code : '';
    var spec = Kline.request(symbol, period, quoteCode);
    var timeout = (period === 'month' || period === 'year') ? 25000 : 15000;
    Net.request(spec.url, {
      onSuccess: function (text) {
        if (that.view !== 'detail' || that.selected !== symbol || that.period !== period) {
          return;
        }
        var result = Kline.parse(text, symbol, period, quoteCode);
        if ((!result || !result.bars.length) && allowAlt && spec.altUrl) {
          that.requestKlineUrl(symbol, period, spec.altUrl);
          return;
        }
        that.handleKline(symbol, period, result);
      },
      onFail: function () {
        if (that.view !== 'detail' || that.selected !== symbol || that.period !== period) {
          return;
        }
        if (allowAlt && spec.altUrl) {
          that.requestKlineUrl(symbol, period, spec.altUrl);
        } else {
          that.detailFailed();
        }
      }
    }, timeout);
  },

  requestKlineUrl(symbol, period, url) {
    var that = this;
    var timeout = (period === 'month' || period === 'year') ? 25000 : 15000;
    Net.request(url, {
      onSuccess: function (text) {
        if (that.view !== 'detail' || that.selected !== symbol || that.period !== period) {
          return;
        }
        var result = Kline.parse(text, symbol, period, '');
        that.handleKline(symbol, period, result);
      },
      onFail: function () {
        if (that.view === 'detail' && that.selected === symbol && that.period === period) {
          that.detailFailed();
        }
      }
    }, timeout);
  },

  handleKline(symbol, period, result) {
    if (!result) {
      this.detailFailed();
      return;
    }
    var hasBars = result.bars.length > 0;
    if (result.quote && result.quote.ok) {
      this._quotes[symbol] = result.quote;
      delete this._missing[symbol];
    }
    if (hasBars) {
      if (!this._klines) {
        this._klines = {};
      }
      if (!this._klines[symbol]) {
        this._klines[symbol] = {};
      }
      this._klines[symbol][period] = { bars: result.bars };
    } else if (!result.quote || !result.quote.ok) {
      this.detailFailed();
      return;
    }
    this.updateDetail(symbol);
    this.rebuildRows();
  },

  detailFailed() {
    var quote = this._quotes[this.selected];
    if (quote && quote.ok) {
      this.sourceText = '刷新失败 · 保留 ' + Quote.quoteTime(quote);
    } else {
      this.sourceText = '连接失败 · 自动重试';
    }
    var hasData = false;
    if (this.period === 'minute') {
      hasData = !!(this._charts && this._charts[this.selected]);
    } else {
      var cache = this._klines && this._klines[this.selected] && this._klines[this.selected][this.period];
      hasData = !!(cache && cache.bars && cache.bars.length);
    }
    if (!hasData) {
      var label = PERIOD_LABELS[this.period] || '分时';
      this.showChartMessage = true;
      this.chartMessage = label + '获取失败 · 自动重试';
    }
  },

  /**
   * 把“日内数据”“更多指标”两页的多行指标合并成循环渲染的数据源，
   * 减少 HML 中重复的几何绑定（Lite JS 堆只有 512KB，需给蜡烛图留空间）。
   */
  syncIndicatorRows() {
    var g = this.g || {};
    this.indicatorRows = [
      { label: '开盘', value: this.openText || '—', top: g.m1Y || '120px' },
      { label: '昨收', value: this.previousText || '—', top: g.m2Y || '172px' },
      { label: '日内最高', value: this.dayHighText || '—', top: g.m3Y || '224px' },
      { label: '日内最低', value: this.dayLowText || '—', top: g.m4Y || '276px' },
      { label: '成交量', value: this.volumeText || '—', top: g.m5Y || '328px' },
      { label: '成交额', value: this.amountText || '—', top: g.m6Y || '380px' }
    ];
    this.extraRows = [
      { label: '52 周最高', value: this.yearHighText || '—', top: g.more1Y || '120px' },
      { label: '52 周最低', value: this.yearLowText || '—', top: g.more2Y || '176px' },
      { label: '总市值', value: this.marketCapText || '—', top: g.more3Y || '232px' },
      { label: '市盈率', value: this.peText || '—', top: g.more4Y || '288px' }
    ];
  },

  updateDetail(symbol) {
    var quote = this._quotes[symbol];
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
      this.changeColor = changeColor(quote.change, this.redUp);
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
      this.peText = validNumber(quote.pe) ? quote.pe.toFixed(2) : '—';
      this.sourceText = Quote.sourceLine(quote);
    }
    this.syncIndicatorRows();
    if (this.period === 'minute') {
      var chart = this._charts && this._charts[symbol];
      var hasMinute = !!(chart && chart.data.length);
      this.hasChart = this.showChart ? false : hasMinute;
      this.showCandleChart = false;
      this.kCandles = [];
      this.kStartText = '';
      this.kEndText = '';
      this.showChartMessage = !hasMinute;
      this.chartMessage = hasMinute ? '' : '正在加载分时…';
      if (hasMinute) {
        var color = quote && quote.ok ? changeColor(quote.change, this.redUp) : GREY;
        this.chartSets = [{ strokeColor: color, fillColor: color, gradient: false, data: chart.data }];
      }
      if (this.showChart) {
        this.updateFullChart();
      }
      return;
    }
    this.hasChart = false;
    var period = this.period;
    var cache = this._klines && this._klines[symbol] && this._klines[symbol][period];
    var bars = cache && cache.bars ? cache.bars : [];
    var label = PERIOD_LABELS[period] || '日K';
    if (this.showChart) {
      // 详细看图时卸载紧凑图表（24 根蜡烛），避免两套蜡烛同时占用 Lite 512KB 堆
      this.showCandleChart = false;
      this.kCandles = [];
      this.kStartText = '';
      this.kEndText = '';
      this.showChartMessage = bars.length === 0;
      this.chartMessage = bars.length === 0 ? '正在加载' + label + '…' : '';
      this.updateFullChart();
      return;
    }
    var spec = Kline.periodSpec(period);
    var chartW = this._geo && this._geo.chartBoxW ? this._geo.chartBoxW : parseInt(this.g && this.g.chartBoxW, 10);
    var chartH = this._geo && this._geo.chartPlotH ? this._geo.chartPlotH : parseInt(this.g && this.g.chartPlotH, 10);
    var built = Kline.buildCandles(bars, chartW || 352, chartH || 88, this.redUp, spec.maxBars);
    this.showCandleChart = built.candles.length > 0;
    this.kCandles = built.candles;
    this.kStartText = this.showCandleChart ? Kline.dateLabel(period, built.firstDate) : '';
    this.kEndText = this.showCandleChart ? Kline.dateLabel(period, built.lastDate) : '';
    this.showChartMessage = !this.showCandleChart;
    this.chartMessage = this.showCandleChart ? '' : '正在加载' + label + '…';
  },

  /**
   * 详细看图模式：按当前周期缓存生成大尺寸蜡烛、价格刻度与 OHLC 信息。
   * 缩放档位来自 Kline.zoomLevels；翻看偏移 _chartEnd 表示右侧隐藏（更新的）根数。
   */
  clearFullChart(minuteOn) {
    this.fullCandleChart = false;
    this.fullMinuteChart = minuteOn === true;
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

  /**
   * 详细看图模式：按当前周期缓存生成大尺寸蜡烛、价格刻度与 OHLC 信息。
   * 缩放档位来自 Kline.zoomLevels；翻看偏移 _chartEnd 表示右侧隐藏（更新的）根数。
   */
  updateFullChart() {
    var period = this.period;
    if (period === 'minute') {
      var chart = this._charts && this._charts[this.selected];
      this.clearFullChart(!!(chart && chart.data.length));
      return;
    }
    var cache = this._klines && this._klines[this.selected] && this._klines[this.selected][period];
    var bars = cache && cache.bars ? cache.bars : [];
    this.fullMinuteChart = false;
    if (!bars.length) {
      this.clearFullChart(false);
      return;
    }
    var levels = Kline.zoomLevels(period);
    var level = typeof this._chartLevel === 'number' ? this._chartLevel : -1;
    if (level < 0 || level >= levels.length) {
      level = Kline.defaultZoomIndex(period, bars.length);
    }
    var win = Kline.windowBars(bars, levels[level], this._chartEnd);
    this._chartLevel = level;
    this._chartEnd = win.offset;
    var plotW = parseInt(this.g && this.g.fullPlotW, 10) || 294;
    var plotH = parseInt(this.g && this.g.fullPlotH, 10) || 200;
    var built = Kline.buildCandles(win.bars, plotW, plotH, this.redUp, win.visible);
    this.fullCandles = built.candles;
    this.fullCandleChart = built.candles.length > 0;
    this.fullStartText = this.fullCandleChart ? Kline.dateLabel(period, built.firstDate) : '';
    this.fullEndText = this.fullCandleChart ? Kline.dateLabel(period, built.lastDate) : '';
    if (this.fullCandleChart) {
      this.fullAxisRows = [
        { top: '0px', text: Kline.axisPrice(built.max) },
        { top: this.g.fullAxisMid, text: Kline.axisPrice((built.max + built.min) / 2) },
        { top: this.g.fullAxisLow, text: Kline.axisPrice(built.min) }
      ];
    } else {
      this.fullAxisRows = [];
    }
    var last = win.bars[win.bars.length - 1];
    if (last && this.fullCandleChart) {
      this.fullInfoRows = [
        {
          top: this.g.fullInfo1Y,
          text: '开 ' + Quote.price(last.open) + '  高 ' + Quote.price(last.high) + '  低 ' + Quote.price(last.low)
        },
        {
          top: this.g.fullInfo2Y,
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

  onOpenFullChart() {
    if (this.view !== 'detail' || this.showChart) {
      return;
    }
    this.showChart = true;
    this._chartLevel = -1;
    this._chartEnd = 0;
    // 卸载紧凑图表数据，详细图复用同一份 512KB 堆
    this.hasChart = false;
    this.showCandleChart = false;
    this.kCandles = [];
    this.kStartText = '';
    this.kEndText = '';
    this.updateFullChart();
    this.applyCrown();
  },

  onCloseChart() {
    if (!this.showChart) {
      return;
    }
    this.showChart = false;
    this.clearFullChart(false);
    this.fullStartText = '';
    this.fullEndText = '';
    if (this.selected) {
      this.updateDetail(this.selected);
    }
    this.applyCrown();
  },

  stepZoom(direction) {
    if (this.view !== 'detail' || this.showChart !== true || this.period === 'minute') {
      return;
    }
    var cache = this._klines && this._klines[this.selected] && this._klines[this.selected][this.period];
    var bars = cache && cache.bars ? cache.bars : [];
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
    if (this.view !== 'detail' || this.showChart !== true || this.period === 'minute') {
      return;
    }
    var cache = this._klines && this._klines[this.selected] && this._klines[this.selected][this.period];
    var bars = cache && cache.bars ? cache.bars : [];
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

  onDetailChange(event) {
    var index = event && event.index !== undefined ? Number(event.index) : 0;
    this.detailPage = index;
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

  onBack() {
    if (this.showChart) {
      this.onCloseChart();
      return;
    }
    if (this.view === 'home') {
      return;
    }
    this.setView('home');
    this.refreshHome();
  },

  onSettings() {
    this.applyKeepUI();
    this.setView('settings');
  },

  applyKeepUI() {
    var on = this.keepOn === true;
    this.kOnBg = on ? KEEP_ON_BG : KEEP_OFF_BG;
    this.kOffBg = on ? KEEP_OFF_BG : KEEP_ON_BG;
    this.kOnFg = on ? KEEP_ON_FG : KEEP_OFF_FG;
    this.kOffFg = on ? KEEP_OFF_FG : KEEP_ON_FG;
  },

  onKeep(on) {
    var that = this;
    var next = on === true;
    this.keepOn = next;
    this.applyKeepUI();
    Screen.apply(next);
    Store.saveKeepOn(next, function (ok) {
      if (!ok) {
        that.statusText = '常亮设置保存失败';
      }
    });
  },

  buildResultRows(entries) {
    var output = [];
    for (var i = 0; i < entries.length; i += 1) {
      var entry = entries[i];
      var added = this.symbols.indexOf(entry.s) >= 0;
      output.push({
        symbol: entry.s,
        name: entry.cn,
        badge: added ? '已添加' : '添加',
        badgeColor: added ? '#8C8C8C' : '#0091FF'
      });
    }
    return output;
  },

  commitAddResults(rows, message, color) {
    this._results = rows;
    this.addResults = rows;
    this.hasAddResults = rows.length > 0;
    this.addMessage = message;
    this.addMessageColor = color;
  },

  showHotResults() {
    var rows = this.buildResultRows(Catalog.hot());
    this.commitAddResults(rows, '热门推荐 · 可搜代码或英文名', GREY);
  },

  runSearch(raw) {
    var q = Catalog.cleanQuery(raw);
    if (!q) {
      this.showHotResults();
      return;
    }
    var entries = Catalog.search(q, 8);
    if (entries.length) {
      var rows = this.buildResultRows(entries);
      this.commitAddResults(rows, '找到 ' + rows.length + ' 只 · 点按添加', GREY);
      return;
    }
    var code = Quote.normalizeSymbol(q);
    if (code) {
      var direct = [{ s: code, cn: '按代码直接添加', en: '' }];
      this.commitAddResults(this.buildResultRows(direct), '未收录名称 · 按代码直接添加', GREY);
    } else {
      this.commitAddResults([], '没有匹配 · 试试代码或英文名', RED);
    }
  },

  onAddView() {
    // 输入框在首帧就已随页面创建（show 隐藏），这里只切换显示，不重建 input。
    this.setView('add');
    if (this._query) {
      this.runSearch(this._query);
    } else {
      this.showHotResults();
    }
  },

  onQueryChange(event) {
    // 只记录非响应式字段，不触发 setData（避免输入法输入时崩溃）。
    this._query = inputValue(event);
  },

  onSearch() {
    this.runSearch(this._query);
  },

  onAddResult(index) {
    var item = this._results[Number(index)];
    if (!item || !item.symbol) {
      return;
    }
    this.addSymbol(item.symbol);
  },

  addSymbol(input) {
    var that = this;
    var symbol = Quote.normalizeSymbol(input);
    if (!symbol) {
      this.addMessage = '请输入有效的股票代码';
      this.addMessageColor = RED;
      return;
    }
    if (this.symbols.indexOf(symbol) >= 0) {
      this.addMessage = symbol + ' 已在自选股中';
      this.addMessageColor = '#0091FF';
      return;
    }
    if (this.symbols.length >= 6) {
      this.addMessage = '最多订阅 6 只股票';
      this.addMessageColor = RED;
      return;
    }
    var next = this.symbols.slice();
    next.push(symbol);
    this.symbols = next;
    this.selected = symbol;
    this.addMessage = '已订阅 ' + symbol;
    this.addMessageColor = '#0091FF';
    Store.saveSymbols(next, function (ok) {
      if (!ok) {
        that.statusText = '已添加 · 保存失败';
      }
    });
    this.rebuildRows();
    this.setView('home');
    this.refreshHome();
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
    var removed = this.selected;
    var next = [];
    for (var i = 0; i < this.symbols.length; i += 1) {
      if (this.symbols[i] !== removed) {
        next.push(this.symbols[i]);
      }
    }
    this.symbols = next;
    delete this._quotes[removed];
    delete this._charts[removed];
    if (this._klines) {
      delete this._klines[removed];
    }
    delete this._missing[removed];
    this.removeText = '取消订阅';
    Store.saveSymbols(next, function (ok) {
      if (!ok) {
        that.statusText = '已移除 · 保存失败';
      }
    });
    this.rebuildRows();
    this.setView('home');
    this.refreshHome();
  },

  applyScheme() {
    this.redUpBg = this.redUp ? '#1C1C1E' : '#141416';
    this.greenUpBg = this.redUp ? '#141416' : '#1C1C1E';
    this.redUpBorder = this.redUp ? '#0091FF' : '#2C2C2E';
    this.greenUpBorder = this.redUp ? '#2C2C2E' : '#0091FF';
    this.redUpMark = this.redUp ? '已选' : '';
    this.greenUpMark = this.redUp ? '' : '已选';
    this.rebuildRows();
    if (this.selected) {
      this.updateDetail(this.selected);
    }
  },

  onScheme(redUp) {
    var that = this;
    this.redUp = redUp === true;
    this.applyScheme();
    Store.saveScheme(this.redUp, function (ok) {
      if (!ok) {
        that.statusText = '配色保存失败';
      }
    });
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