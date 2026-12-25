var ZONE_US = 'ET';
var ZONE_HK = '香港时间';
var ZONE_CN = '北京时间';

function finite(value) {
  return typeof value === 'number' && isFinite(value);
}

function number(value) {
  if (value === null || value === undefined || value === '') {
    return NaN;
  }
  var parsed = parseFloat(value);
  return finite(parsed) ? parsed : NaN;
}

function scaled(value, factor) {
  return finite(value) ? value * factor : NaN;
}

function allDigits(text) {
  if (!text) {
    return false;
  }
  for (var i = 0; i < text.length; i += 1) {
    var code = text.charCodeAt(i);
    if (code < 48 || code > 57) {
      return false;
    }
  }
  return true;
}

function padHk(digits) {
  var out = digits;
  while (out.length < 5) {
    out = '0' + out;
  }
  return out;
}

// Lite JS 引擎（JerryScript 裁剪版）不支持正则字面量：页面 JS 包在模拟器和真机
// 上会直接解析失败（Eval JS file failed / 黑屏）。这里用逐字符扫描代替 /^\s+|\s+$/g。
function isBlank(code) {
  return code === 32 || (code >= 9 && code <= 13) || code === 160 || code === 12288;
}

function trimBlank(input) {
  var start = 0;
  var end = input.length;
  while (start < end && isBlank(input.charCodeAt(start))) {
    start += 1;
  }
  while (end > start && isBlank(input.charCodeAt(end - 1))) {
    end -= 1;
  }
  return input.substring(start, end);
}

/**
 * 规范化证券代码（支持美股 / 港股 / A 股）：
 *   NVDA、aapl          -> NVDA / AAPL（美股）
 *   00700、700、hk700   -> HK00700（港股，数字不足 5 位补 0）
 *   600519              -> SH600519（沪市）
 *   000001、300750      -> SZ000001 / SZ300750（深市）
 *   sh600519 / sz000001 -> 原样大写
 * 返回 '' 表示非法。
 */
function normalizeSymbol(input) {
  var symbol = String(input === null || input === undefined ? '' : input);
  symbol = trimBlank(symbol).toUpperCase();
  if (!symbol || symbol.length > 10) {
    return '';
  }
  if (symbol.indexOf('HK') === 0) {
    var hkDigits = symbol.substring(2);
    if (hkDigits.length >= 1 && hkDigits.length <= 5 && allDigits(hkDigits)) {
      return 'HK' + padHk(hkDigits);
    }
    return '';
  }
  if (symbol.indexOf('SH') === 0 || symbol.indexOf('SZ') === 0) {
    var cnDigits = symbol.substring(2);
    if (cnDigits.length === 6 && allDigits(cnDigits)) {
      return symbol;
    }
    return '';
  }
  if (allDigits(symbol)) {
    if (symbol.length === 6) {
      var first = symbol.charAt(0);
      if (first === '6' || first === '9' || first === '5') {
        return 'SH' + symbol;
      }
      if (first === '0' || first === '1' || first === '2' || first === '3') {
        return 'SZ' + symbol;
      }
      return '';
    }
    if (symbol.length <= 5) {
      return 'HK' + padHk(symbol);
    }
    return '';
  }
  // 美股：首字符必须是字母，只允许字母/数字/./-
  for (var i = 0; i < symbol.length; i += 1) {
    var code = symbol.charCodeAt(i);
    var alpha = code >= 65 && code <= 90;
    var digit = code >= 48 && code <= 57;
    if (!alpha && !digit && code !== 46 && code !== 45) {
      return '';
    }
    if (i === 0 && !alpha) {
      return '';
    }
  }
  return symbol;
}

function normalizeSymbols(input, maxItems) {
  var source = Array.isArray(input) ? input : String(input || '').split(',');
  var output = [];
  var limit = maxItems || 6;
  for (var i = 0; i < source.length && output.length < limit; i += 1) {
    var symbol = normalizeSymbol(source[i]);
    if (symbol && output.indexOf(symbol) < 0) {
      output.push(symbol);
    }
  }
  return output;
}

function marketOf(symbol) {
  if (symbol.indexOf('HK') === 0) {
    return 'HK';
  }
  if (symbol.indexOf('SH') === 0 || symbol.indexOf('SZ') === 0) {
    return 'CN';
  }
  return 'US';
}

// 腾讯行情接口代码：美股 usNVDA、港股 hk00700、A股 sh600519 / sz000001
function apiCode(symbol) {
  var market = marketOf(symbol);
  if (market === 'HK') {
    return 'hk' + symbol.substring(2);
  }
  if (market === 'CN') {
    return symbol.substring(0, 2).toLowerCase() + symbol.substring(2);
  }
  return 'us' + symbol;
}

function zoneLabel(market) {
  if (market === 'HK') {
    return ZONE_HK;
  }
  if (market === 'CN') {
    return ZONE_CN;
  }
  return ZONE_US;
}

function quoteUrl(symbols) {
  var codes = [];
  for (var i = 0; i < symbols.length; i += 1) {
    var symbol = normalizeSymbol(symbols[i]);
    if (symbol) {
      codes.push(encodeURIComponent(apiCode(symbol)));
    }
  }
  return 'https://qt.gtimg.cn/q=' + codes.join(',');
}

function minuteUrl(symbol) {
  var normalized = normalizeSymbol(symbol);
  var market = marketOf(normalized);
  var code = encodeURIComponent(apiCode(normalized));
  if (market === 'HK') {
    return 'https://web.ifzq.gtimg.cn/appstock/app/hkMinute/query?code=' + code;
  }
  if (market === 'CN') {
    return 'https://web.ifzq.gtimg.cn/appstock/app/minute/query?code=' + code;
  }
  return 'https://web.ifzq.gtimg.cn/appstock/app/usMinute/query?code=' + code;
}

function fieldsFor(text, symbol) {
  var marker = 'v_' + apiCode(symbol) + '="';
  var start = text.indexOf(marker);
  if (start < 0) {
    return null;
  }
  start += marker.length;
  var end = text.indexOf('";', start);
  if (end < 0) {
    return null;
  }
  return text.substring(start, end).split('~');
}

function fromFields(fields, symbol) {
  var market = marketOf(symbol);
  if (!fields || fields.length < 35) {
    return { ok: false, symbol: symbol, market: market, name: symbol };
  }
  var price = number(fields[3]);
  var previous = number(fields[4]);
  var change = number(fields[31]);
  var changePercent = number(fields[32]);
  if (!finite(change) && finite(price) && finite(previous)) {
    change = price - previous;
  }
  if (!finite(changePercent) && finite(change) && previous > 0) {
    changePercent = change / previous * 100;
  }

  var currency = 'USD';
  var volume = NaN;
  var amount = NaN;
  var marketCap = NaN;
  var yearHigh = NaN;
  var yearLow = NaN;
  var pe = number(fields[39]);
  var delayed = false;
  var company = fields[46] || '';
  var time = fields[30] || '';

  if (market === 'HK') {
    currency = 'HKD';
    volume = number(fields[36] || fields[6]);          // 股
    amount = number(fields[37]);                       // 港元
    marketCap = scaled(number(fields[45]), 100000000); // 亿港元 -> 港元
    yearHigh = number(fields[48]);
    yearLow = number(fields[49]);
  } else if (market === 'CN') {
    currency = 'CNY';
    volume = scaled(number(fields[36] || fields[6]), 100); // 手 -> 股
    amount = scaled(number(fields[37]), 10000);            // 万元 -> 元
    marketCap = scaled(number(fields[45]), 100000000);     // 亿元 -> 元
    // A 股该接口无 52 周高低（48/49 为跌停价/量比），保持 NaN 显示为 —
  } else {
    currency = fields[35] || 'USD';
    volume = number(fields[36] || fields[6]);          // 股
    amount = number(fields[37]);                       // 美元
    marketCap = scaled(number(fields[45]), 100000000); // 亿美元 -> 美元
    yearHigh = number(fields[48]);
    yearLow = number(fields[49]);
    delayed = fields[0] === 'delay';
  }

  return {
    ok: price > 0,
    symbol: symbol,
    market: market,
    code: fields[2] || symbol,
    name: fields[1] || symbol,
    company: company || fields[1] || symbol,
    price: price,
    previousClose: previous,
    open: number(fields[5]),
    time: time,
    change: change,
    changePercent: changePercent,
    high: number(fields[33]),
    low: number(fields[34]),
    currency: currency,
    volume: volume,
    amount: amount,
    pe: pe,
    marketCap: marketCap,
    yearHigh: yearHigh,
    yearLow: yearLow,
    delayed: delayed
  };
}

function parseQuotes(text, symbols) {
  var output = [];
  for (var i = 0; i < symbols.length; i += 1) {
    var symbol = normalizeSymbol(symbols[i]);
    output.push(fromFields(fieldsFor(text, symbol), symbol));
  }
  return output;
}

function parseMinute(text, symbol) {
  var root;
  var normalized = normalizeSymbol(symbol);
  try {
    root = typeof text === 'string' ? JSON.parse(text) : text;
  } catch (err) {
    return null;
  }
  var key = apiCode(normalized);
  var node = root && root.data ? root.data[key] : null;
  if (!node || !node.qt || !node.qt[key]) {
    return null;
  }
  var quote = fromFields(node.qt[key], normalized);
  var lines = node.data && node.data.data ? node.data.data : [];
  var prices = [];
  var times = [];
  for (var i = 0; i < lines.length; i += 1) {
    var parts = String(lines[i]).split(' ');
    var price = number(parts[1]);
    if (price > 0) {
      times.push(parts[0]);
      prices.push(price);
    }
  }
  return { quote: quote, prices: prices, times: times };
}

function makeChart(prices, count) {
  var target = count || 32;
  var source = prices || [];
  var output = [];
  if (!source.length) {
    for (var empty = 0; empty < target; empty += 1) {
      output.push(50);
    }
    return { data: output, min: NaN, max: NaN };
  }
  var min = source[0];
  var max = source[0];
  var minIndex = 0;
  var maxIndex = 0;
  for (var i = 1; i < source.length; i += 1) {
    if (source[i] < min) {
      min = source[i];
      minIndex = i;
    }
    if (source[i] > max) {
      max = source[i];
      maxIndex = i;
    }
  }
  for (var point = 0; point < target; point += 1) {
    var index = source.length === 1 ? 0 : Math.round(point * (source.length - 1) / (target - 1));
    var value = source[index];
    output.push(max === min ? 50 : Math.round(8 + (value - min) / (max - min) * 84));
  }
  if (max !== min) {
    var minPoint = Math.round(minIndex * (target - 1) / (source.length - 1));
    var maxPoint = Math.round(maxIndex * (target - 1) / (source.length - 1));
    if (minPoint === maxPoint) {
      minPoint = minPoint > 0 ? minPoint - 1 : 1;
    }
    output[minPoint] = 8;
    output[maxPoint] = 92;
  }
  return { data: output, min: min, max: max };
}

function price(value) {
  return finite(value) ? value.toFixed(2) : '—';
}

function signed(value, suffix) {
  if (!finite(value)) {
    return '—';
  }
  var sign = value > 0 ? '+' : '';
  return sign + value.toFixed(2) + (suffix || '');
}

function volume(value) {
  if (!finite(value)) {
    return '—';
  }
  if (value >= 100000000) {
    return (value / 100000000).toFixed(2) + ' 亿股';
  }
  if (value >= 10000) {
    return (value / 10000).toFixed(2) + ' 万股';
  }
  return Math.round(value) + ' 股';
}

function currencyUnit(currency) {
  if (currency === 'HKD') {
    return '港元';
  }
  if (currency === 'CNY') {
    return '元';
  }
  return '美元';
}

function amount(value, unit) {
  if (!finite(value)) {
    return '—';
  }
  var suffix = unit || '美元';
  if (value >= 100000000) {
    return (value / 100000000).toFixed(2) + ' 亿' + suffix;
  }
  if (value >= 10000) {
    return (value / 10000).toFixed(2) + ' 万' + suffix;
  }
  return Math.round(value) + ' ' + suffix;
}

function marketCap(value, unit) {
  if (!finite(value)) {
    return '—';
  }
  var suffix = unit || '美元';
  if (value >= 1000000000000) {
    return (value / 1000000000000).toFixed(2) + ' 万亿' + suffix;
  }
  if (value >= 100000000) {
    return (value / 100000000).toFixed(2) + ' 亿' + suffix;
  }
  if (value >= 10000) {
    return (value / 10000).toFixed(2) + ' 万' + suffix;
  }
  return value.toFixed(2) + ' ' + suffix;
}

/**
 * 报价时间显示：'12-18 16:00 ET'（美股）/'12-21 16:08 香港时间'/'12-21 16:14 北京时间'
 * 原始格式：美股 2026-12-18 16:00:02；港股 2026/12/21 16:08:10；A股 20261221161441
 */
function quoteTime(quote) {
  var raw = quote && quote.time ? String(quote.time) : '';
  var month = '';
  var day = '';
  var hourMin = '';
  if (raw.length >= 16 && raw.charAt(4) === '-' && raw.charAt(7) === '-') {
    month = raw.substring(5, 7);
    day = raw.substring(8, 10);
    hourMin = raw.substring(11, 16);
  } else if (raw.length >= 16 && raw.charAt(4) === '/' && raw.charAt(7) === '/') {
    month = raw.substring(5, 7);
    day = raw.substring(8, 10);
    hourMin = raw.substring(11, 16);
  } else if (raw.length >= 12 && allDigits(raw.substring(0, 12))) {
    month = raw.substring(4, 6);
    day = raw.substring(6, 8);
    hourMin = raw.substring(8, 10) + ':' + raw.substring(10, 12);
  }
  if (!month || !day || !hourMin) {
    return '时间未知';
  }
  return month + '-' + day + ' ' + hourMin + ' ' + zoneLabel(quote.market || marketOf(quote.symbol || ''));
}

function sourceLine(quote) {
  if (!quote || !quote.ok) {
    return '暂无报价';
  }
  return (quote.delayed ? '延迟行情 · ' : '腾讯行情 · ') + quoteTime(quote);
}

/* 轻量报价交接（<128 字节，适配 LiteWearable storage.set 单值上限）：
   symbol|code|price|change|changePercent|previousClose|open|high|low|currency|time
   首页点击标的时写入，详情页首帧先展示缓存报价，慢网下无需空等 K 线请求。 */
function briefNumber(value) {
  return finite(value) ? String(Math.round(value * 100) / 100) : '';
}

function briefNumberOrNaN(text) {
  return text === '' || text === null || text === undefined ? NaN : Number(text);
}

function packBrief(quote) {
  if (!quote || !quote.ok) {
    return '';
  }
  return [
    quote.symbol || '',
    quote.code || quote.symbol || '',
    briefNumber(quote.price),
    briefNumber(quote.change),
    briefNumber(quote.changePercent),
    briefNumber(quote.previousClose),
    briefNumber(quote.open),
    briefNumber(quote.high),
    briefNumber(quote.low),
    quote.currency || '',
    quote.time || ''
  ].join('|');
}

function unpackBrief(text, symbol) {
  if (typeof text !== 'string' || !text) {
    return null;
  }
  var parts = text.split('|');
  if (parts.length < 11) {
    return null;
  }
  var norm = normalizeSymbol(symbol || parts[0]);
  if (normalizeSymbol(parts[0]) !== norm) {
    return null;
  }
  var price = briefNumberOrNaN(parts[2]);
  if (!(price > 0)) {
    return null;
  }
  return {
    ok: true,
    cached: true,
    symbol: norm,
    market: marketOf(norm),
    code: parts[1] || norm,
    name: norm,
    company: norm,
    price: price,
    previousClose: briefNumberOrNaN(parts[5]),
    open: briefNumberOrNaN(parts[6]),
    time: parts[10] || '',
    change: briefNumberOrNaN(parts[3]),
    changePercent: briefNumberOrNaN(parts[4]),
    high: briefNumberOrNaN(parts[7]),
    low: briefNumberOrNaN(parts[8]),
    currency: parts[9] || 'USD',
    volume: NaN,
    amount: NaN,
    pe: NaN,
    marketCap: NaN,
    yearHigh: NaN,
    yearLow: NaN,
    delayed: false
  };
}

export default {
  normalizeSymbol: normalizeSymbol,
  normalizeSymbols: normalizeSymbols,
  marketOf: marketOf,
  apiCode: apiCode,
  quoteUrl: quoteUrl,
  minuteUrl: minuteUrl,
  parseQuotes: parseQuotes,
  parseMinute: parseMinute,
  fromFields: fromFields,
  makeChart: makeChart,
  price: price,
  signed: signed,
  volume: volume,
  currencyUnit: currencyUnit,
  amount: amount,
  marketCap: marketCap,
  quoteTime: quoteTime,
  sourceLine: sourceLine,
  packBrief: packBrief,
  unpackBrief: unpackBrief
};
