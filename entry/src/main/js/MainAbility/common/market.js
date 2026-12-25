/**
 * 详情页行情请求：分时 / K 线（含美股 .OQ→.N 回退）。
 * 成功后把报价与 K 线/分时（带本地时间戳）写入会话缓存，失败返回 null 由页面保留旧数据并提示。
 * 极低 fetch 性能设备：分时/日K/月K 超时放宽到 20 秒，年K 25 秒；K 线载荷已减半。
 */
import Net from './net.js';
import Quote from './quote.js';
import Kline from './kline.js';
import Session from './session.js';

function nowMs() {
  return new Date().getTime();
}

function fetchKline(symbol, period, allowAlt, cb) {
  var st = Session.get();
  var quote = Session.currentQuote(symbol);
  var quoteCode = quote && quote.ok ? quote.code : '';
  var spec = Kline.request(symbol, period, quoteCode);
  var timeout = (period === 'year') ? 25000 : 20000;

  function finish(result) {
    if (result && result.quote && result.quote.ok) {
      Session.rememberQuote(symbol, result.quote);
    }
    if (result && result.bars && result.bars.length && st.detail.symbol === symbol) {
      st.detail.klines[period] = { bars: result.bars, at: nowMs() };
    }
    if (typeof cb === 'function') {
      cb(result);
    }
  }

  function issue(url, isAlt) {
    Net.request(url, {
      onSuccess: function (text) {
        var result = Kline.parse(text, symbol, period, spec.code);
        var empty = !result || !result.bars || result.bars.length === 0;
        if (empty && !isAlt && allowAlt && spec.altUrl) {
          issue(spec.altUrl, true);
          return;
        }
        finish(result);
      },
      onFail: function () {
        if (!isAlt && allowAlt && spec.altUrl) {
          issue(spec.altUrl, true);
          return;
        }
        if (typeof cb === 'function') {
          cb(null);
        }
      }
    }, timeout);
  }

  issue(spec.url, false);
}

function fetchMinute(symbol, cb) {
  var st = Session.get();
  Net.request(Quote.minuteUrl(symbol), {
    onSuccess: function (text) {
      var info = Quote.parseMinute(text, symbol);
      if (!info || !info.quote || !info.quote.ok) {
        if (typeof cb === 'function') {
          cb(null);
        }
        return;
      }
      Session.rememberQuote(symbol, info.quote);
      if (st.detail.symbol === symbol) {
        st.detail.chart = { data: Quote.makeChart(info.prices, 32).data, at: nowMs() };
      }
      if (typeof cb === 'function') {
        cb(info);
      }
    },
    onFail: function () {
      if (typeof cb === 'function') {
        cb(null);
      }
    }
  }, 20000);
}

export default {
  currentQuote: Session.currentQuote,
  fetchKline: fetchKline,
  fetchMinute: fetchMinute
};