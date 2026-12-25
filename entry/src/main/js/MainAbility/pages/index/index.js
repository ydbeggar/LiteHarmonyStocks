import Net from '../../common/net.js';
import Quote from '../../common/quote.js';
import Catalog from '../../common/catalog.js';
import Session from '../../common/session.js';
import Store from '../../common/store.js';
import Layout from '../../common/layout.js';
import Crown from '../../common/crown.js';
import Screen from '../../common/screen.js';
import Nav from '../../common/nav.js';
import Fmt from '../../common/format.js';

var REFRESH_MS = 15000;

export default {
  data: {
    g: {},
    ready: false,
    rows: [],
    hasSymbols: false,
    showEmpty: false,
    statusText: '点按刷新 · 15 秒自动'
  },

  onInit() {
    var that = this;
    this._active = false;
    this._timer = 0;
    this._state = Session.get();
    this.g = Layout.geometry(null);
    this.statusText = this._state.statusText || '点按刷新 · 15 秒自动';
    this.rebuildRows();
    Layout.init(function (profile) {
      if (profile.round) {
        // 圆屏设备：首启进入的是 FIT 首页静态页，立即替换到圆屏专用首页目录
        Nav.go(Nav.HOME);
        return;
      }
      that.g = Layout.geometry(profile);
      that.ready = true;
      that.applyCrown();
    });
    Session.ensure(function () {
      that.rebuildRows();
      if (that._active) {
        Screen.apply(that._state.keepOn);
        that.startAuto();
        that.refresh();
      }
      that.applyCrown();
    });
  },

  onShow() {
    this._active = true;
    if (this._state.loaded) {
      Screen.apply(this._state.keepOn);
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
      ['homeList', this.hasSymbols]
    ]);
  },

  rebuildRows() {
    var st = this._state;
    var output = [];
    for (var i = 0; i < st.symbols.length; i += 1) {
      var symbol = st.symbols[i];
      var quote = st.quotes[symbol];
      var hasQuote = quote && quote.ok;
      output.push({
        symbol: symbol,
        name: Catalog.nameOf(symbol),
        priceText: hasQuote ? Quote.price(quote.price) : '—',
        changeText: hasQuote ? Quote.signed(quote.changePercent, '%') : (st.missing[symbol] ? '未找到' : '等待更新'),
        changeColor: hasQuote ? Fmt.changeColor(quote.change, st.redUp) : Fmt.GREY
      });
    }
    this.rows = output;
    this.hasSymbols = output.length > 0;
    this.showEmpty = output.length === 0;
  },

  refresh(force) {
    if (!this._active || !this._state.loaded) {
      return;
    }
    this.refreshHome(force === true);
  },

  onRefresh() {
    this.refresh(true);
  },

  refreshHome(force) {
    var that = this;
    var st = this._state;
    if (!st.symbols.length || Net.isBusy()) {
      return;
    }
    if (force !== true && Net.autoBlocked(REFRESH_MS)) {
      return;
    }
    var requested = st.symbols.slice();
    this.statusText = '正在更新…';
    Net.request(Quote.quoteUrl(requested), {
      onSuccess: function (text) {
        if (!that._active) {
          return;
        }
        var quotes = Quote.parseQuotes(text, requested);
        var valid = 0;
        for (var i = 0; i < quotes.length; i += 1) {
          var quote = quotes[i];
          if (quote.ok) {
            valid += 1;
            st.quotes[quote.symbol] = quote;
            delete st.missing[quote.symbol];
          } else {
            st.missing[quote.symbol] = true;
          }
        }
        that.rebuildRows();
        if (valid === requested.length) {
          that.statusText = Fmt.clock() + ' 已更新';
        } else if (valid > 0) {
          that.statusText = '部分无效 · 点按刷新';
        } else {
          that.statusText = '代码无效或暂无报价';
        }
        st.statusText = that.statusText;
      },
      onFail: function () {
        if (that._active) {
          that.statusText = '连接失败 · 点按重试';
          st.statusText = that.statusText;
        }
      }
    });
  },

  onOpen(index) {
    var symbol = this._state.symbols[Number(index)];
    if (!symbol) {
      return;
    }
    Session.openDetail(symbol);
    var navigated = false;
    var timer = 0;
    function go() {
      if (navigated) {
        return;
      }
      navigated = true;
      if (timer) {
        clearTimeout(timer);
        timer = 0;
      }
      Nav.go(Nav.DETAIL);
    }
    try {
      Store.saveActiveQuote(this._state.quotes[symbol]);
      Store.saveActiveSymbol(symbol, go);
    } catch (err) {
      /* 保存失败仍继续跳转 */
    }
    if (!navigated) {
      timer = setTimeout(go, 200);
    }
  },

  onAddView() {
    Nav.go(Nav.ADD);
  },

  onSettings() {
    Nav.go(Nav.SETTINGS);
  }
};

