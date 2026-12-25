import fetch from '@system.fetch';

var sequence = 0;
var busy = false;
var currentTimer = 0;
var TIMEOUT_MS = 12000;
/* 极低 fetch 性能设备：单次请求耗时达到阈值后进入慢网模式，页面自动轮询据此降频。 */
var SLOW_MS = 4000;
var slowMode = false;
var lastDuration = 0;
var lastDoneAt = 0;

function nowMs() {
  return new Date().getTime();
}

function request(url, callbacks, timeoutMs) {
  var cb = callbacks || {};
  var done = false;
  var timer = 0;
  var limit = (typeof timeoutMs === 'number' && timeoutMs > 0) ? timeoutMs : TIMEOUT_MS;
  var startedAt = nowMs();
  sequence += 1;
  var own = sequence;
  busy = true;

  function finish(ok, value) {
    if (done || own !== sequence) {
      return;
    }
    done = true;
    busy = false;
    var endedAt = nowMs();
    var cost = endedAt - startedAt;
    if (cost < 0) {
      cost = 0;
    }
    lastDuration = cost;
    lastDoneAt = endedAt;
    slowMode = cost >= SLOW_MS;
    if (timer) {
      clearTimeout(timer);
      timer = 0;
    }
    if (currentTimer) {
      currentTimer = 0;
    }
    if (ok) {
      if (typeof cb.onSuccess === 'function') {
        cb.onSuccess(value);
      }
    } else if (typeof cb.onFail === 'function') {
      cb.onFail(value);
    }
  }

  if (currentTimer) {
    clearTimeout(currentTimer);
  }
  timer = setTimeout(function () {
    finish(false, 'timeout');
  }, limit);
  currentTimer = timer;

  try {
    fetch.fetch({
      url: url,
      method: 'GET',
      responseType: 'text',
      header: {
        'Accept': 'application/json,text/plain,*/*',
        'Accept-Encoding': 'gzip, deflate',
        'Referer': 'https://gu.qq.com/',
        'User-Agent': 'Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36'
      },
      success: function (response) {
        var code = response && response.code ? Number(response.code) : 200;
        if (code >= 400) {
          finish(false, 'http-' + code);
          return;
        }
        var data = response ? response.data : '';
        if (typeof data !== 'string') {
          try {
            data = JSON.stringify(data);
          } catch (err) {
            data = '';
          }
        }
        if (!data) {
          finish(false, 'empty');
          return;
        }
        finish(true, data);
      },
      fail: function (data, code) {
        finish(false, Number(code) === 28 ? 'timeout' : 'network');
      }
    });
  } catch (err) {
    finish(false, 'exception');
  }
  return own;
}

export default {
  request: request,
  cancel: function () {
    sequence += 1;
    busy = false;
    if (currentTimer) {
      clearTimeout(currentTimer);
      currentTimer = 0;
    }
  },
  isBusy: function () {
    return busy;
  },
  isSlow: function () {
    return slowMode;
  },
  lastDuration: function () {
    return lastDuration;
  },
  /* 慢网下距离上次请求完成不足一个轮询周期时，自动轮询应跳过本轮，避免背靠背请求。 */
  autoBlocked: function (baseMs) {
    if (!slowMode || !lastDoneAt) {
      return false;
    }
    var gap = (typeof baseMs === 'number' && baseMs > 0) ? baseMs : 15000;
    return (nowMs() - lastDoneAt) < gap;
  }
};