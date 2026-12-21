import Net from '../../common/net.js';
import Quote from '../../common/quote.js';
import Store from '../../common/store.js';
import Catalog from '../../common/catalog.js';
import Crown from '../../common/crown.js';
import Gesture from '../../common/gesture.js';
import Screen from '../../common/screen.js';

var RED = '#FF4245';
var GREEN = '#30D158';
var GREY = '#BFBFBF';
var REFRESH_MS = 15000;
var VERSION_TEXT = '轻鸿股票 v1.0.5 (1005)';
var KEEP_ON_BG = '#0091FF';
var KEEP_OFF_BG = '#1C1C1E';
var KEEP_ON_FG = '#FFFFFF';
var KEEP_OFF_FG = '#8C8C8C';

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
    hasChart: false,
    showChartMessage: true,
    chartMessage: '正在加载分时…',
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
    this._missing = {};
    this._active = false;
    this._initialized = false;
    this._timer = 0;
    this._removeTimer = 0;
    // 输入框内容只放非响应式字段：Lite 的 input 若绑定 value 并在每次输入时 setData，
    // 会触发输入法内存尖峰导致崩溃；搜索只在点按“搜索”或结果行时更新数据。
    this._query = '';
    this._results = [];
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
      this.updateDots(0);
    }
    this.applyCrown();
  },

  applyCrown() {
    Crown.applyLater(this, [
      ['homeList', this.showHome && this.hasSymbols],
      ['detailSwiper', this.showDetail]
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
    this.setView('detail');
    this.updateDetail(symbol);
    this.refreshDetail();
  },

  refreshDetail() {
    var that = this;
    var symbol = this.selected;
    if (!symbol || Net.isBusy()) {
      return;
    }
    if (this._quotes[symbol] && this._quotes[symbol].ok) {
      this.sourceText = '正在更新 · 保留报价';
    } else {
      this.sourceText = '正在获取行情…';
    }
    Net.request(Quote.minuteUrl(symbol), {
      onSuccess: function (text) {
        if (that.view !== 'detail' || that.selected !== symbol) {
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
        if (that.view === 'detail' && that.selected === symbol) {
          that.detailFailed();
        }
      }
    });
  },

  detailFailed() {
    var quote = this._quotes[this.selected];
    if (quote && quote.ok) {
      this.sourceText = '刷新失败 · 保留 ' + Quote.quoteTime(quote);
    } else {
      this.sourceText = '连接失败 · 自动重试';
    }
    if (!this._charts[this.selected]) {
      this.chartMessage = '分时获取失败 · 自动重试';
    }
  },

  updateDetail(symbol) {
    var quote = this._quotes[symbol];
    var chart = this._charts[symbol];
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
    this.hasChart = !!(chart && chart.data.length);
    this.showChartMessage = !this.hasChart;
    this.chartMessage = this.hasChart ? '' : '正在加载分时…';
    if (this.hasChart) {
      var color = quote && quote.ok ? changeColor(quote.change, this.redUp) : GREY;
      this.chartSets = [{ strokeColor: color, fillColor: color, gradient: false, data: chart.data }];
    }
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