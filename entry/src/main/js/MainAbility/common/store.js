import storage from '@system.storage';
import Quote from './quote.js';

var KEY_SYMBOLS = 'ws_symbols';
var KEY_RED_UP = 'ws_red_up';
var KEY_KEEP_ON = 'ws_keep_on';
var KEY_ACTIVE_SYMBOL = 'ws_active_symbol';
var KEY_ACTIVE_QUOTE = 'ws_active_quote';
var MAX_LITE_VALUE_BYTES = 128;
var DEFAULTS = ['NVDA', 'AAPL', 'TSLA'];
// 个别运行环境（例如 DevEco 模拟器）的 storage.get 不回调 success/fail；
// 超时后使用默认值，避免首屏一直停在空列表。真机本地读取通常只需几毫秒。
var READ_TIMEOUT_MS = 600;

function get(key, fallback, done) {
  var finished = false;
  var timer = 0;
  function complete(value) {
    if (finished) {
      return;
    }
    finished = true;
    if (timer) {
      clearTimeout(timer);
      timer = 0;
    }
    done(value);
  }
  try {
    storage.get({
      key: key,
      default: fallback,
      success: function (value) {
        complete(typeof value === 'string' ? value : fallback);
      },
      fail: function () {
        complete(fallback);
      }
    });
    if (!finished) {
      timer = setTimeout(function () {
        timer = 0;
        complete(fallback);
      }, READ_TIMEOUT_MS);
    }
  } catch (err) {
    complete(fallback);
  }
}

function set(key, value, done) {
  try {
    storage.set({
      key: key,
      value: value,
      success: function () {
        if (done) {
          done(true);
        }
      },
      fail: function () {
        if (done) {
          done(false);
        }
      }
    });
  } catch (err) {
    if (done) {
      done(false);
    }
  }
}

export default {
  load: function (done) {
    get(KEY_SYMBOLS, DEFAULTS.join(','), function (rawSymbols) {
      get(KEY_RED_UP, '1', function (rawScheme) {
        get(KEY_KEEP_ON, '1', function (rawKeepOn) {
          var symbols = rawSymbols === '-' ? [] : Quote.normalizeSymbols(rawSymbols, 6);
          done({
            symbols: symbols,
            redUp: rawScheme !== '0',
            keepOn: rawKeepOn !== '0'
          });
        });
      });
    });
  },
  saveSymbols: function (symbols, done) {
    var normalized = Quote.normalizeSymbols(symbols, 6);
    set(KEY_SYMBOLS, normalized.length ? normalized.join(',') : '-', done);
  },
  saveScheme: function (redUp, done) {
    set(KEY_RED_UP, redUp ? '1' : '0', done);
  },
  saveKeepOn: function (on, done) {
    set(KEY_KEEP_ON, on === true ? '1' : '0', done);
  },
  /** 多页之间不共享全局状态，首页打开详情前把目标标的写入本地存储完成交接。 */
  saveActiveSymbol: function (symbol, done) {
    set(KEY_ACTIVE_SYMBOL, symbol || '', done);
  },
  /** 交接首页已拿到的轻量报价（<128 字节），详情页首帧先显示价格再等网络更新。 */
  saveActiveQuote: function (quote, done) {
    var packed = '';
    try {
      packed = Quote.packBrief(quote);
    } catch (err) {
      packed = '';
    }
    if (!packed || packed.length >= MAX_LITE_VALUE_BYTES) {
      if (done) {
        done(false);
      }
      return;
    }
    set(KEY_ACTIVE_QUOTE, packed, done);
  },
  loadActiveSymbol: function (done) {
    get(KEY_ACTIVE_SYMBOL, '', function (value) {
      var symbol = typeof value === 'string' ? value : '';
      get(KEY_ACTIVE_QUOTE, '', function (rawQuote) {
        done(symbol, typeof rawQuote === 'string' ? rawQuote : '');
      });
    });
  },
  defaults: function () {
    return DEFAULTS.slice();
  }
};
