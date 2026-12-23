import Quote from '../../common/quote.js';
import Catalog from '../../common/catalog.js';
import Session from '../../common/session.js';
import Store from '../../common/store.js';
import Layout from '../../common/layout.js';
import Gesture from '../../common/gesture.js';
import Nav from '../../common/nav.js';
import Fmt from '../../common/format.js';

var RED = '#FF4245';
var GREY = '#BFBFBF';
var BLUE = '#0091FF';

export default {
  data: {
    g: {},
    ready: false,
    addResults: [],
    hasAddResults: false,
    addMessage: '',
    addMessageColor: GREY
  },

  onInit() {
    var that = this;
    this._active = false;
    this._state = Session.get();
    // 输入内容只放非响应式字段：Lite 的 input 若绑定 value 并在每次输入时 setData，
    // 会触发输入法内存尖峰导致崩溃；搜索只在点按“搜索”或结果行时更新数据。
    this._query = '';
    this._results = [];
    this.g = Layout.geometry(null);
    this.showHotResults();
    Layout.init(function (profile) {
      that.g = Layout.geometry(profile);
      that.ready = true;
    });
    Session.ensure(function () {
      that.showHotResults();
    });
  },

  onShow() {
    this._active = true;
  },

  onHide() {
    this._active = false;
  },

  onDestroy() {
    this.onHide();
  },

  buildResultRows(entries) {
    var symbols = this._state.symbols;
    var output = [];
    for (var i = 0; i < entries.length; i += 1) {
      var entry = entries[i];
      var added = symbols.indexOf(entry.s) >= 0;
      output.push({
        symbol: entry.s,
        name: entry.cn,
        badge: added ? '已添加' : '添加',
        badgeColor: added ? '#8C8C8C' : BLUE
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

  onQueryChange(event) {
    this._query = Fmt.inputValue(event);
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
    var symbol = Quote.normalizeSymbol(input);
    if (!symbol) {
      this.addMessage = '请输入有效的股票代码';
      this.addMessageColor = RED;
      return;
    }
    var st = this._state;
    if (st.symbols.indexOf(symbol) >= 0) {
      this.addMessage = symbol + ' 已在自选股中';
      this.addMessageColor = BLUE;
      return;
    }
    if (st.symbols.length >= 6) {
      this.addMessage = '最多订阅 6 只股票';
      this.addMessageColor = RED;
      return;
    }
    var next = st.symbols.slice();
    next.push(symbol);
    st.symbols = next;
    this.addMessage = '已订阅 ' + symbol;
    this.addMessageColor = BLUE;
    Store.saveSymbols(next, function (ok) {
      if (!ok) {
        st.statusText = '已添加 · 保存失败';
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
