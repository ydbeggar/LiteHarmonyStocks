/**
 * K 线数据与蜡烛图几何（日K / 月K / 年K）。
 *
 * 数据源：腾讯行情 fqkline 系列（与分时接口同域 web.ifzq.gtimg.cn，前复权 qfq）
 * - A 股：/appstock/app/fqkline/get?param=sh600519,day,,,30,qfq
 * - 港股：/appstock/app/hkfqkline/get?param=hk00700,day,,,30,qfq
 * - 美股：/appstock/app/fqkline/get?param=usNVDA.OQ,day,,,30,qfq
 *          （美股代码必须带交易所后缀，取自实时报价 fields[2]，如 NVDA.OQ / BABA.N）
 * - 年K：接口没有 year 周期，取 240 条月K后按自然年聚合（首开 / 最高 / 最低 / 末收 / 量合计）。
 *
 * 行格式统一为 [date, open, close, high, low, volume, ...]，已剔除前复权为负的历史行，
 * 避免老股票早年负价破坏坐标轴。纯 ES5、零正则字面量。
 */
import Quote from './quote.js';

var BASE = 'https://web.ifzq.gtimg.cn/appstock/app/';
var FQ_PATH = 'fqkline/get?param=';
var HK_PATH = 'hkfqkline/get?param=';
var ADJUST = 'qfq';

var COLOR_UP = '#FF4245';
var COLOR_DOWN = '#30D158';
var COLOR_FLAT = '#8C8C8C';

function finite(value) {
  return typeof value === 'number' && isFinite(value);
}

function toNumber(value) {
  if (typeof value === 'number') {
    return isFinite(value) ? value : NaN;
  }
  if (typeof value !== 'string' || value === '') {
    return NaN;
  }
  var cleaned = '';
  for (var i = 0; i < value.length; i += 1) {
    var ch = value.charAt(i);
    if (ch !== ',' && ch !== ' ') {
      cleaned += ch;
    }
  }
  if (cleaned === '') {
    return NaN;
  }
  return Number(cleaned);
}

function periodSpec(period) {
  if (period === 'month') {
    return { period: 'month', requestPeriod: 'month', count: 60, maxBars: 24 };
  }
  if (period === 'year') {
    return { period: 'year', requestPeriod: 'month', count: 240, maxBars: 10 };
  }
  return { period: 'day', requestPeriod: 'day', count: 60, maxBars: 24 };
}

/* 详细看图模式的缩放档位（显示根数）：日K/月K 6~20 根，年K 4~10 年。
   上限受 Lite 512KB JS 堆约束：每根蜡烛需要影线+实体两个 DOM 节点，20 根为实测安全上限。 */
function zoomLevels(period) {
  if (period === 'year') {
    return [4, 6, 8, 10];
  }
  return [6, 10, 16, 20];
}

/* 默认档位：日K/月K 目标 16 根，年K 目标 8 年。
   数据不足目标时向上取能一次显示全部数据的档位；超过目标时取不超过目标的最大档。 */
function defaultZoomIndex(period, total) {
  var levels = zoomLevels(period);
  var target = period === 'year' ? 8 : 16;
  var count = typeof total === 'number' && isFinite(total) && total > 0 ? Math.floor(total) : 0;
  if (count <= 0) {
    return 0;
  }
  var best = 0;
  if (count <= target) {
    for (var j = 0; j < levels.length; j += 1) {
      if (levels[j] >= count) {
        return j;
      }
    }
    return levels.length - 1;
  }
  for (var i = 0; i < levels.length; i += 1) {
    if (levels[i] <= target) {
      best = i;
    }
  }
  return best;
}

/* 从 bars 中截取 [end-visible, end)，endOffset=右侧隐藏（更新的）根数 */
function windowBars(bars, count, endOffset) {
  var empty = { bars: [], total: 0, start: 0, end: 0, visible: 0, offset: 0 };
  if (Object.prototype.toString.call(bars) !== '[object Array]' || bars.length === 0) {
    return empty;
  }
  var total = bars.length;
  var visible = typeof count === 'number' && isFinite(count) ? Math.floor(count) : total;
  if (visible < 1) {
    visible = 1;
  }
  if (visible > total) {
    visible = total;
  }
  var maxOffset = total - visible;
  var offset = typeof endOffset === 'number' && isFinite(endOffset) ? Math.floor(endOffset) : 0;
  if (offset < 0) {
    offset = 0;
  }
  if (offset > maxOffset) {
    offset = maxOffset;
  }
  var end = total - offset;
  var start = end - visible;
  var rows = [];
  for (var i = start; i < end; i += 1) {
    rows.push(bars[i]);
  }
  return { bars: rows, total: total, start: start, end: end, visible: visible, offset: offset };
}

/* 轴标签价格：千元以上保留 1 位小数，压缩宽度；万元级缩写为 k */
function axisPrice(value) {
  if (!finite(value)) {
    return '';
  }
  if (value >= 10000) {
    return (value / 1000).toFixed(1) + 'k';
  }
  if (value >= 1000) {
    return value.toFixed(1);
  }
  return value.toFixed(2);
}

/* 详细图信息行的简短成交量（不标单位，避免 A股手/美股股口径混淆） */
function volumeShort(value) {
  if (!finite(value) || value <= 0) {
    return '—';
  }
  if (value >= 100000000) {
    return (value / 100000000).toFixed(2) + '亿';
  }
  if (value >= 10000) {
    return (value / 10000).toFixed(2) + '万';
  }
  return String(Math.round(value));
}

function hasExchange(raw) {
  var tails = ['.OQ', '.N', '.A', '.US', '.O', '.NQ', '.AM'];
  for (var i = 0; i < tails.length; i += 1) {
    var tail = tails[i];
    if (raw.length > tail.length && raw.substring(raw.length - tail.length) === tail) {
      return true;
    }
  }
  return false;
}

function usKlineCode(symbol, quoteCode) {
  var raw = quoteCode ? String(quoteCode).toUpperCase() : '';
  if (raw && hasExchange(raw)) {
    return 'us' + raw;
  }
  return 'us' + symbol + '.OQ';
}

function klineCode(symbol, market, quoteCode) {
  if (market === 'US') {
    return usKlineCode(symbol, quoteCode);
  }
  return Quote.apiCode(symbol);
}

function request(symbol, period, quoteCode) {
  var norm = Quote.normalizeSymbol(symbol);
  var market = Quote.marketOf(norm);
  var spec = periodSpec(period);
  var code = klineCode(norm, market, quoteCode);
  var base = market === 'HK' ? (BASE + HK_PATH) : (BASE + FQ_PATH);
  var tail = ',' + spec.requestPeriod + ',,,' + spec.count + ',' + ADJUST;
  var url = base + code + tail;
  var altUrl = '';
  if (market === 'US') {
    var raw = quoteCode ? String(quoteCode).toUpperCase() : '';
    if (!raw || !hasExchange(raw)) {
      altUrl = base + 'us' + norm + '.N' + tail;
    }
  }
  return {
    symbol: norm,
    market: market,
    period: spec.period,
    requestPeriod: spec.requestPeriod,
    count: spec.count,
    maxBars: spec.maxBars,
    code: code,
    url: url,
    altUrl: altUrl,
    adjust: ADJUST
  };
}

function findDataNode(data, code, market, symbol) {
  if (!data || typeof data !== 'object') {
    return null;
  }
  if (data[code] && typeof data[code] === 'object') {
    return { key: code, node: data[code] };
  }
  var keys = Object.keys(data);
  var upperSymbol = symbol.toUpperCase();
  for (var i = 0; i < keys.length; i += 1) {
    var key = keys[i];
    var node = data[key];
    if (!node || typeof node !== 'object') {
      continue;
    }
    if (market === 'US' && key.substring(0, 2) === 'us') {
      var tail = key.substring(2).toUpperCase();
      if (tail.indexOf(upperSymbol) === 0) {
        return { key: key, node: node };
      }
    }
    if (market !== 'US' && key.toLowerCase() === code.toLowerCase()) {
      return { key: key, node: node };
    }
  }
  return null;
}

function extractRows(node, requestPeriod, market) {
  var candidates = market === 'US'
    ? [requestPeriod, 'qfq' + requestPeriod]
    : ['qfq' + requestPeriod, requestPeriod];
  for (var i = 0; i < candidates.length; i += 1) {
    var rows = node[candidates[i]];
    if (Object.prototype.toString.call(rows) === '[object Array]' && rows.length > 0) {
      return rows;
    }
  }
  return [];
}

function parseBar(row) {
  if (Object.prototype.toString.call(row) !== '[object Array]' || row.length < 6) {
    return null;
  }
  var date = row[0] ? String(row[0]) : '';
  if (!date) {
    return null;
  }
  var open = toNumber(row[1]);
  var close = toNumber(row[2]);
  var high = toNumber(row[3]);
  var low = toNumber(row[4]);
  var vol = toNumber(row[5]);
  if (!finite(open) || !finite(close) || !finite(high) || !finite(low)) {
    return null;
  }
  /* 前复权口径下早年价格可能为负，跳过这些行，图表只展示正价区间 */
  if (open <= 0 || close <= 0 || high <= 0 || low <= 0) {
    return null;
  }
  return {
    date: date,
    open: open,
    close: close,
    high: high,
    low: low,
    volume: finite(vol) && vol > 0 ? vol : 0
  };
}

function sortBars(bars) {
  bars.sort(function (a, b) {
    if (a.date < b.date) {
      return -1;
    }
    if (a.date > b.date) {
      return 1;
    }
    return 0;
  });
  return bars;
}

function aggregateYears(months) {
  var output = [];
  var current = null;
  var currentYear = '';
  for (var i = 0; i < months.length; i += 1) {
    var bar = months[i];
    var year = bar.date.substring(0, 4);
    if (!year) {
      continue;
    }
    if (!current || year !== currentYear) {
      current = {
        date: year,
        open: bar.open,
        close: bar.close,
        high: bar.high,
        low: bar.low,
        volume: bar.volume
      };
      currentYear = year;
      output.push(current);
    } else {
      if (bar.high > current.high) {
        current.high = bar.high;
      }
      if (bar.low < current.low) {
        current.low = bar.low;
      }
      current.close = bar.close;
      current.volume += bar.volume;
    }
  }
  return output;
}

function quoteFromNode(node, dataKey, code, symbol) {
  var qt = node ? node.qt : null;
  if (!qt || typeof qt !== 'object') {
    return null;
  }
  var candidates = [dataKey, code, Quote.apiCode(symbol)];
  var i;
  for (i = 0; i < candidates.length; i += 1) {
    var fields = qt[candidates[i]];
    if (Object.prototype.toString.call(fields) === '[object Array]' && fields.length >= 35) {
      return Quote.fromFields(fields, symbol);
    }
  }
  var keys = Object.keys(qt);
  for (i = 0; i < keys.length; i += 1) {
    var key = keys[i];
    if (key === 'market') {
      continue;
    }
    var value = qt[key];
    if (Object.prototype.toString.call(value) === '[object Array]' && value.length >= 35) {
      return Quote.fromFields(value, symbol);
    }
  }
  return null;
}

function emptyResult(norm, market, spec) {
  return {
    ok: false,
    symbol: norm,
    market: market,
    period: spec.period,
    requestPeriod: spec.requestPeriod,
    adjust: ADJUST,
    bars: [],
    quote: null,
    dataKey: ''
  };
}

function parse(text, symbol, period, quoteCode) {
  var norm = Quote.normalizeSymbol(symbol);
  var market = Quote.marketOf(norm);
  var spec = periodSpec(period);
  var root;
  try {
    root = JSON.parse(text);
  } catch (err) {
    return null;
  }
  if (!root || !root.data || typeof root.data !== 'object') {
    return emptyResult(norm, market, spec);
  }
  var code = klineCode(norm, market, quoteCode);
  var found = findDataNode(root.data, code, market, norm);
  if (!found) {
    return emptyResult(norm, market, spec);
  }
  var rows = extractRows(found.node, spec.requestPeriod, market);
  var bars = [];
  for (var i = 0; i < rows.length; i += 1) {
    var bar = parseBar(rows[i]);
    if (bar) {
      bars.push(bar);
    }
  }
  sortBars(bars);
  if (spec.period === 'year') {
    bars = aggregateYears(bars);
  }
  var quote = quoteFromNode(found.node, found.key, code, norm);
  return {
    ok: bars.length > 0,
    symbol: norm,
    market: market,
    period: spec.period,
    requestPeriod: spec.requestPeriod,
    adjust: ADJUST,
    bars: bars,
    quote: quote,
    dataKey: found.key
  };
}

function clamp(value, low, high) {
  if (value < low) {
    return low;
  }
  if (value > high) {
    return high;
  }
  return value;
}

/**
 * 把 OHLC 柱映射为像素蜡烛（含影线与实体），颜色遵循用户红涨/绿涨设置。
 * 返回 { candles, count, firstDate, lastDate, min, max }。
 */
function buildCandles(bars, width, height, redUp, maxBars) {
  var empty = { candles: [], count: 0, firstDate: '', lastDate: '', min: NaN, max: NaN };
  if (Object.prototype.toString.call(bars) !== '[object Array]' || bars.length === 0) {
    return empty;
  }
  if (!finite(width) || !finite(height) || width <= 0 || height <= 0) {
    return empty;
  }
  var limit = maxBars > 0 ? maxBars : bars.length;
  var start = bars.length > limit ? bars.length - limit : 0;
  var display = [];
  var i;
  for (i = start; i < bars.length; i += 1) {
    var item = bars[i];
    if (item && finite(item.open) && finite(item.close) && finite(item.high) && finite(item.low)) {
      display.push(item);
    }
  }
  if (display.length === 0) {
    return empty;
  }
  var n = display.length;
  var minValue = display[0].low;
  var maxValue = display[0].high;
  for (i = 1; i < n; i += 1) {
    if (display[i].low < minValue) {
      minValue = display[i].low;
    }
    if (display[i].high > maxValue) {
      maxValue = display[i].high;
    }
  }
  var span = maxValue - minValue;
  var yMin = minValue;
  var yMax = maxValue;
  if (span <= 0) {
    span = Math.max(0.01, Math.abs(maxValue) * 0.02);
    yMin = minValue - span / 2;
    yMax = maxValue + span / 2;
    span = yMax - yMin;
  }
  var topPad = 2;
  var usable = height - topPad * 2;
  if (usable < 4) {
    usable = 4;
  }
  var slot = width / n;
  var maxBody = n <= 12 ? 14 : 9;
  var bodyW = clamp(Math.round(slot * 0.56), 2, maxBody);
  var wickW = Math.max(1, Math.round(bodyW * 0.28));
  if (wickW > bodyW) {
    wickW = bodyW;
  }
  var candles = [];
  for (i = 0; i < n; i += 1) {
    var bar = display[i];
    var centerX = slot * (i + 0.5);
    var bodyX = Math.round(centerX - bodyW / 2);
    var wickX = Math.round(centerX - wickW / 2);
    var highY = clamp(Math.round(topPad + (yMax - bar.high) / span * usable), 0, height);
    var lowY = clamp(Math.round(topPad + (yMax - bar.low) / span * usable), 0, height);
    if (lowY <= highY) {
      lowY = highY + 1;
    }
    if (lowY > height) {
      highY = height - 1;
      lowY = height;
    }
    var bodyTopY = clamp(Math.round(topPad + (yMax - Math.max(bar.open, bar.close)) / span * usable), 0, height);
    var bodyBottomY = clamp(Math.round(topPad + (yMax - Math.min(bar.open, bar.close)) / span * usable), 0, height);
    if (bodyBottomY - bodyTopY < 2) {
      bodyBottomY = bodyTopY + 2;
    }
    if (bodyBottomY > height) {
      bodyBottomY = height;
      bodyTopY = Math.max(0, height - 2);
    }
    var color;
    if (bar.close > bar.open) {
      color = redUp ? COLOR_UP : COLOR_DOWN;
    } else if (bar.close < bar.open) {
      color = redUp ? COLOR_DOWN : COLOR_UP;
    } else {
      color = COLOR_FLAT;
    }
    candles.push({
      id: i,
      wickX: wickX,
      wickTop: highY,
      wickW: wickW,
      wickH: lowY - highY,
      bodyX: bodyX,
      bodyTop: bodyTopY,
      bodyW: bodyW,
      bodyH: bodyBottomY - bodyTopY,
      color: color
    });
  }
  return {
    candles: candles,
    count: n,
    firstDate: display[0].date,
    lastDate: display[n - 1].date,
    min: minValue,
    max: maxValue
  };
}

function dateLabel(period, date) {
  if (!date) {
    return '';
  }
  if (period === 'year') {
    return date.substring(0, 4);
  }
  if (date.length >= 10) {
    return date.substring(2, 4) + '-' + date.substring(5, 7) + '-' + date.substring(8, 10);
  }
  return date;
}

export default {
  request: request,
  parse: parse,
  buildCandles: buildCandles,
  dateLabel: dateLabel,
  periodSpec: periodSpec,
  zoomLevels: zoomLevels,
  defaultZoomIndex: defaultZoomIndex,
  windowBars: windowBars,
  axisPrice: axisPrice,
  volumeShort: volumeShort
};