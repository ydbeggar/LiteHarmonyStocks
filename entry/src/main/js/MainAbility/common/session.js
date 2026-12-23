/**
 * 跨页会话状态：LiteWearable 每个页面打成独立 bundle，模块级变量不跨页共享；
 * 同一 VM 内的 globalThis 可跨页共享（轻鸿浏览器路由真机验证）。纯内存、无文件 I/O。
 * 自选、配色、常亮持久化仍由 common/store.js 负责。
 */
import Store from './store.js';

var fallback = null;
var waiters = [];

function blank() {
  return {
    symbols: Store.defaults(),
    quotes: {},
    missing: {},
    redUp: true,
    keepOn: true,
    loaded: false,
    statusText: '点按刷新 · 15 秒自动',
    detail: {
      symbol: '',
      period: 'day',
      page: 0,
      quote: null,
      klines: {},
      chart: null,
      chartLevel: -1,
      chartEnd: 0
    }
  };
}

function root() {
  try {
    if (typeof globalThis === 'object' && globalThis) {
      return globalThis;
    }
  } catch (err) {
    /* ignore */
  }
  return null;
}

function get() {
  var g = root();
  if (g) {
    if (!g.__wsState) {
      g.__wsState = blank();
    }
    return g.__wsState;
  }
  if (!fallback) {
    fallback = blank();
  }
  return fallback;
}

/**
 * 读取本地持久化；已读则同步回调 true，否则读取完成后回调 false。
 * 各页可独立调用；冷启动由首页发起，其余页只在未读到时补读。
 */
function ensure(cb) {
  var st = get();
  if (st.loaded) {
    if (typeof cb === 'function') {
      cb(true);
    }
    return;
  }
  if (typeof cb === 'function') {
    waiters.push(cb);
  }
  Store.load(function (state) {
    st.symbols = state.symbols;
    st.redUp = state.redUp;
    st.keepOn = state.keepOn !== false;
    st.loaded = true;
    var queue = waiters;
    waiters = [];
    for (var i = 0; i < queue.length; i += 1) {
      try {
        queue[i](false);
      } catch (err) {
        /* 单个回调异常不影响其它等待者 */
      }
    }
  });
}

/** 从首页打开某只股票详情：切换标的才重置该标的缓存；重开同一只保留 K 线缓存。 */
function openDetail(symbol) {
  var d = get().detail;
  if (d.symbol !== symbol) {
    d.symbol = symbol;
    d.quote = null;
    d.klines = {};
    d.chart = null;
  }
  d.period = 'day';
  d.page = 0;
  d.chartLevel = -1;
  d.chartEnd = 0;
}

function currentQuote(symbol) {
  var st = get();
  var quote = st.quotes[symbol];
  if (quote && quote.ok) {
    return quote;
  }
  if (st.detail.symbol === symbol && st.detail.quote && st.detail.quote.ok) {
    return st.detail.quote;
  }
  return quote || null;
}

function rememberQuote(symbol, quote) {
  if (!quote || !quote.ok) {
    return;
  }
  var st = get();
  st.quotes[symbol] = quote;
  delete st.missing[symbol];
  if (st.detail.symbol === symbol) {
    st.detail.quote = quote;
  }
}

function resetForTest() {
  waiters = [];
  fallback = null;
  var g = root();
  if (g) {
    g.__wsState = null;
  }
}

export default {
  get: get,
  ensure: ensure,
  openDetail: openDetail,
  currentQuote: currentQuote,
  rememberQuote: rememberQuote,
  _reset: resetForTest
};