'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const COMMON = path.join(ROOT, 'entry', 'src', 'main', 'js', 'MainAbility', 'common');
const FIXTURES = path.join(__dirname, 'fixtures');
const storageData = {};
let fetchHandler = function (options) {
  options.success({ code: 200, data: '' });
};
const brightnessMock = { calls: [], keep: null };
let deviceHandler = function (options) {
  options.success({
    windowWidth: 408,
    windowHeight: 480,
    screenShape: 'rect',
    model: 'FIT 5 Pro',
    apiVersion: 23
  });
};

const mocks = {
  '@system.device': {
    getInfo(options) {
      deviceHandler(options);
    }
  },
  '@system.brightness': {
    setKeepScreenOn(options) {
      brightnessMock.calls.push(options && options.keepScreenOn);
      brightnessMock.keep = options && options.keepScreenOn;
      if (options && options.success) {
        options.success();
      }
    }
  },
  '@system.storage': {
    get(options) {
      const value = Object.prototype.hasOwnProperty.call(storageData, options.key)
        ? storageData[options.key] : options.default;
      options.success(value);
    },
    set(options) {
      storageData[options.key] = options.value;
      options.success();
    }
  },
  '@system.fetch': {
    fetch(options) {
      fetchHandler(options);
    }
  },
  '@system.router': {
    history: [],
    replace(options) {
      this.history.push(options && options.uri);
    }
  }
};
const cache = {};

function load(file) {
  if (cache[file]) {
    return cache[file];
  }
  let source = fs.readFileSync(file, 'utf8');
  source = source.replace(/\bimport\s+([A-Za-z_$][\w$]*)\s+from\s+(['"])([^'"]+)\2\s*;?/g,
    function (match, name, quote, spec) {
      return 'var ' + name + ' = __require(' + JSON.stringify(spec) + ');';
    });
  source = source.replace(/\bexport\s+default\s+/g, 'module.exports = ');
  const moduleObj = { exports: {} };
  cache[file] = moduleObj.exports;
  const localRequire = function (spec) {
    if (Object.prototype.hasOwnProperty.call(mocks, spec)) {
      return mocks[spec];
    }
    return load(path.resolve(path.dirname(file), spec));
  };
  const result = new Function('module', 'exports', '__require', source + '\n;return module.exports;')(
    moduleObj, moduleObj.exports, localRequire
  );
  cache[file] = result;
  return result;
}

function common(name) {
  return load(path.join(COMMON, name + '.js'));
}

function instantiatePage(relativePath) {
  const def = load(path.join(ROOT, relativePath));
  const vm = Object.create(def);
  const initial = JSON.parse(JSON.stringify(def.data || {}));
  Object.keys(initial).forEach(function (key) { vm[key] = initial[key]; });
  vm.$refs = null;
  return vm;
}

const Quote = common('quote');
const Store = common('store');
const Net = common('net');
const Gesture = common('gesture');
const Catalog = common('catalog');
const Screen = common('screen');
const Layout = common('layout');
const Kline = common('kline');
let passed = 0;
let failed = 0;

function test(name, condition) {
  if (condition) {
    passed += 1;
    console.log('PASS ' + name);
  } else {
    failed += 1;
    console.error('FAIL ' + name);
  }
}

function equal(name, actual, expected) {
  test(name + ' => ' + JSON.stringify(actual), actual === expected);
}

const normalized = Quote.normalizeSymbols([' nvda ', 'AAPL', 'AAPL', 'bad/code', 'MSFT'], 6);
equal('symbol normalization and de-duplication', normalized.join(','), 'NVDA,AAPL,MSFT');
equal('invalid symbol rejected', Quote.normalizeSymbol('^GSPC'), '');
equal('symbol length capped', Quote.normalizeSymbol('ABCDEFGHIJK'), '');
equal('quote URL is batched', Quote.quoteUrl(['NVDA', 'AAPL']),
  'https://qt.gtimg.cn/q=usNVDA,usAAPL');
equal('minute URL', Quote.minuteUrl('NVDA'),
  'https://web.ifzq.gtimg.cn/appstock/app/usMinute/query?code=usNVDA');

const batch = fs.readFileSync(path.join(FIXTURES, '_watchlist_tencent_quote.txt')).toString('latin1');
const quotes = Quote.parseQuotes(batch, ['NVDA', 'AAPL', 'TSLA']);
equal('batch quote count', quotes.length, 3);
test('all batch quotes valid', quotes.every(function (q) { return q.ok; }));
equal('NVDA price parsed', quotes[0].price, 141.22);
equal('NVDA previous close parsed', quotes[0].previousClose, 137.77);
equal('NVDA change parsed', quotes[0].change, 3.45);
equal('AAPL price parsed', quotes[1].price, 337.76);
equal('TSLA symbol retained', quotes[2].symbol, 'TSLA');

const minuteText = fs.readFileSync(path.join(FIXTURES, '_nvda_tencent_usminute.json'), 'utf8');
const minute = Quote.parseMinute(minuteText, 'NVDA');
test('minute payload exists', !!minute);
equal('minute point count', minute.prices.length, 391);
equal('minute last price', minute.prices[minute.prices.length - 1], 141.22);
test('delay marker is exposed', minute.quote.delayed === true);
equal('delayed source line', Quote.sourceLine(minute.quote), '延迟行情 · 12-18 16:00 ET');

const chart = Quote.makeChart(minute.prices, 32);
equal('chart downsample count', chart.data.length, 32);
equal('chart minimum maps to 8', Math.min.apply(null, chart.data), 8);
equal('chart maximum maps to 92', Math.max.apply(null, chart.data), 92);
test('flat chart stays centered', Quote.makeChart([5, 5, 5], 32).data.every(function (v) { return v === 50; }));
equal('empty chart also 32 points', Quote.makeChart([], 32).data.length, 32);

equal('signed percent', Quote.signed(2.504, '%'), '+2.50%');
equal('negative change keeps sign', Quote.signed(-1.2), '-1.20');
equal('large volume', Quote.volume(380979974), '3.81 亿股');
equal('market cap unit', Quote.marketCap(3389280000000, '美元'), '3.39 万亿美元');
equal('missing price placeholder', Quote.price(NaN), '—');
equal('unknown symbol not ok', Quote.parseQuotes('v_pv_none_match="1";', ['ZZZZ'])[0].ok, false);

// ---- 多市场：港股 + A 股 + 美股 ----
equal('A-share code normalization', Quote.normalizeSymbol('600519'), 'SH600519');
equal('SZ board code normalization', Quote.normalizeSymbol('300750'), 'SZ300750');
equal('SZ main board code normalization', Quote.normalizeSymbol('000001'), 'SZ000001');
equal('HK short code padded to 5 digits', Quote.normalizeSymbol('700'), 'HK00700');
equal('HK explicit prefix normalized', Quote.normalizeSymbol('hk09988'), 'HK09988');
equal('SH explicit prefix normalized', Quote.normalizeSymbol('sh600519'), 'SH600519');
equal('HK canonical symbol accepted', Quote.normalizeSymbol('HK00700'), 'HK00700');
equal('multi-market batches quote URL', Quote.quoteUrl(['600519', '700', 'NVDA']),
  'https://qt.gtimg.cn/q=sh600519,hk00700,usNVDA');
equal('A-share minute URL', Quote.minuteUrl('600519'),
  'https://web.ifzq.gtimg.cn/appstock/app/minute/query?code=sh600519');
equal('HK minute URL', Quote.minuteUrl('00700'),
  'https://web.ifzq.gtimg.cn/appstock/app/hkMinute/query?code=hk00700');

const multiText = fs.readFileSync(path.join(FIXTURES, '_multi_tencent_quote_gbk.txt')).toString('latin1');
const multi = Quote.parseQuotes(multiText, ['SH600519', 'SZ000001', 'SZ300750', 'HK00700', 'HK09988', 'NVDA', 'AAPL', 'TSLA']);
equal('multi-market quote count', multi.length, 8);
test('all multi-market quotes valid', multi.every(function (q) { return q.ok; }));
const cnQuote = multi[0];
equal('A-share price parsed', cnQuote.price, 1500.93);
equal('A-share change percent parsed', cnQuote.changePercent, -1.02);
equal('A-share name resolved from catalog', Catalog.nameOf(cnQuote.symbol), '贵州茅台');
equal('A-share currency is CNY', cnQuote.currency, 'CNY');
equal('A-share market detected', cnQuote.market, 'CN');
equal('A-share volume converted from lots to shares', cnQuote.volume, 2917400);
equal('A-share amount converted from wan to yuan', Math.round(cnQuote.amount), 4398780000);
equal('A-share market cap converted from yi to yuan', Math.round(cnQuote.marketCap), 1876285000000);
test('A-share 52w high not misread from limit price', cnQuote.yearHigh !== cnQuote.yearHigh);
equal('A-share time display in Beijing time', Quote.quoteTime(cnQuote), '12-21 16:14 北京时间');
equal('A-share amount display', Quote.amount(cnQuote.amount, Quote.currencyUnit(cnQuote.currency)), '43.99 亿元');
equal('A-share market cap display', Quote.marketCap(cnQuote.marketCap, Quote.currencyUnit(cnQuote.currency)), '1.88 万亿元');
equal('A-share source line without delay tag', Quote.sourceLine(cnQuote), '腾讯行情 · 12-21 16:14 北京时间');
equal('Shenzhen stock name resolved', Catalog.nameOf(multi[1].symbol), '平安银行');
equal('ChiNext stock price parsed', multi[2].price, 208.8);
const hkQuote = multi[3];
equal('HK price parsed', hkQuote.price, 349.4);
equal('HK name resolved from catalog', Catalog.nameOf(hkQuote.symbol), '腾讯控股');
equal('HK currency is HKD', hkQuote.currency, 'HKD');
equal('HK market detected', hkQuote.market, 'HK');
equal('HK market cap converted from yi to HKD', Math.round(hkQuote.marketCap), 3176241010000);
equal('HK 52w high parsed', hkQuote.yearHigh, 633.7);
equal('HK 52w low parsed', hkQuote.yearLow, 333);
equal('HK time display in Hong Kong time', Quote.quoteTime(hkQuote), '12-21 16:08 香港时间');
equal('HK amount display', Quote.amount(hkQuote.amount, Quote.currencyUnit(hkQuote.currency)), '82.26 亿港元');
equal('HK market cap display', Quote.marketCap(hkQuote.marketCap, Quote.currencyUnit(hkQuote.currency)), '3.18 万亿港元');
equal('HK second stock name resolved', Catalog.nameOf(multi[4].symbol), '阿里巴巴-W');
equal('US currency remains USD in mixed batch', multi[5].currency, 'USD');
equal('US quote still parses in mixed batch', multi[5].price, 141.22);

const cnMinuteText = fs.readFileSync(path.join(FIXTURES, '_sh600519_tencent_minute.json'), 'utf8');
const cnMinute = Quote.parseMinute(cnMinuteText, '600519');
test('A-share minute payload exists', !!cnMinute);
equal('A-share minute point count', cnMinute.prices.length, 267);
equal('A-share minute last price', cnMinute.prices[cnMinute.prices.length - 1], 1500.93);
equal('A-share minute quote name', cnMinute.quote.name, '贵州茅台');
const hkMinuteText = fs.readFileSync(path.join(FIXTURES, '_hk00700_tencent_hkminute.json'), 'utf8');
const hkMinute = Quote.parseMinute(hkMinuteText, '00700');
test('HK minute payload exists', !!hkMinute);
equal('HK minute point count', hkMinute.prices.length, 332);
equal('HK minute last price', hkMinute.prices[hkMinute.prices.length - 1], 349.4);
equal('HK minute quote currency', hkMinute.quote.currency, 'HKD');

// ---- K 线：日K / 月K / 年K（真实腾讯 fqkline 样本；v1.1.1 低 fetch 载荷减半：30/30/132 根） ----
equal('Kline CN day URL', Kline.request('600519', 'day').url,
  'https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=sh600519,day,,,30,qfq');
equal('Kline CN month URL', Kline.request('600519', 'month').url,
  'https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=sh600519,month,,,30,qfq');
equal('Kline HK day URL', Kline.request('700', 'day').url,
  'https://web.ifzq.gtimg.cn/appstock/app/hkfqkline/get?param=hk00700,day,,,30,qfq');
equal('Kline HK month URL', Kline.request('HK00700', 'month').url,
  'https://web.ifzq.gtimg.cn/appstock/app/hkfqkline/get?param=hk00700,month,,,30,qfq');
equal('Kline US day URL uses quote exchange suffix', Kline.request('NVDA', 'day', 'NVDA.OQ').url,
  'https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=usNVDA.OQ,day,,,30,qfq');
equal('Kline US month URL uses quote exchange suffix', Kline.request('NVDA', 'month', 'NVDA.OQ').url,
  'https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=usNVDA.OQ,month,,,30,qfq');
equal('Kline US year requests 132 monthly bars', Kline.request('NVDA', 'year', 'NVDA.OQ').url,
  'https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=usNVDA.OQ,month,,,132,qfq');
equal('Kline US fallback suffix when quote code missing', Kline.request('NVDA', 'day').url,
  'https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=usNVDA.OQ,day,,,30,qfq');
equal('Kline US alternate NYSE URL prepared', Kline.request('BABA', 'day').altUrl,
  'https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=usBABA.N,day,,,30,qfq');
equal('Kline year period metadata', Kline.request('600519', 'year').period, 'year');
equal('Kline year request period is month', Kline.request('600519', 'year').requestPeriod, 'month');
test('Kline explicit US exchange code leaves no alt URL', Kline.request('BABA', 'day', 'BABA.N').altUrl === '');
equal('Kline low-fetch request counts day/month/year',
  [Kline.periodSpec('day').count, Kline.periodSpec('month').count, Kline.periodSpec('year').count].join(','),
  '30,30,132');
equal('Kline display caps day/month/year',
  [Kline.periodSpec('day').maxBars, Kline.periodSpec('month').maxBars, Kline.periodSpec('year').maxBars].join(','),
  '24,24,10');
test('Kline detailed-chart dead code removed',
  Kline.zoomLevels === undefined && Kline.defaultZoomIndex === undefined && Kline.windowBars === undefined &&
  Kline.axisPrice === undefined && Kline.volumeShort === undefined);

const cnKDayText = fs.readFileSync(path.join(FIXTURES, '_sh600519_tencent_fqkline_day.json'), 'utf8');
const cnKDay = Kline.parse(cnKDayText, '600519', 'day');
test('CN day K parsed', cnKDay && cnKDay.ok && cnKDay.bars.length >= 30);
const cnKDayLast = cnKDay.bars[cnKDay.bars.length - 1];
equal('CN day K last date', cnKDayLast.date, '2026-12-23');
equal('CN day K open parsed', cnKDayLast.open, 1527);
equal('CN day K close parsed', cnKDayLast.close, 1535.84);
equal('CN day K high parsed', cnKDayLast.high, 1539.75);
equal('CN day K low parsed', cnKDayLast.low, 1519.11);
equal('CN day K volume parsed', cnKDayLast.volume, 30461);
test('CN K response also yields quote', !!cnKDay.quote && cnKDay.quote.ok === true &&
  cnKDay.quote.price === 1535.84 && cnKDay.quote.name === '贵州茅台' && cnKDay.quote.market === 'CN');

const cnKMonthText = fs.readFileSync(path.join(FIXTURES, '_sh600519_tencent_fqkline_month.json'), 'utf8');
const cnKMonth = Kline.parse(cnKMonthText, '600519', 'month');
test('CN month K parsed', cnKMonth && cnKMonth.ok && cnKMonth.bars.length === 120);
equal('CN month K drops negative qfq history', cnKMonth.bars[0].date, '2017-01-26');
test('CN month K all bars positive', cnKMonth.bars.every(function (b) {
  return b.open > 0 && b.close > 0 && b.high > 0 && b.low > 0;
}));
equal('CN month K last date', cnKMonth.bars[cnKMonth.bars.length - 1].date, '2026-12-23');
equal('CN month K last close', cnKMonth.bars[cnKMonth.bars.length - 1].close, 1535.84);

const cnKYear = Kline.parse(cnKMonthText, '600519', 'year');
test('CN year K aggregated from monthly bars', cnKYear && cnKYear.ok && cnKYear.bars.length === 10);
equal('CN year K first year', cnKYear.bars[0].date, '2017');
equal('CN year K last year', cnKYear.bars[9].date, '2026');
const cnKYearLast = cnKYear.bars[9];
equal('CN year K open from January', cnKYearLast.open, 1331.376);
equal('CN year K close from December', cnKYearLast.close, 1535.84);
equal('CN year K high is yearly max', cnKYearLast.high, 1539.75);
equal('CN year K low is yearly min', cnKYearLast.low, 1125.41);
test('CN year K volume summed', cnKYearLast.volume > 0);
equal('CN year K 2021 high matches real peak', cnKYear.bars[4].high, 2360.046);
equal('CN year K 2025 high matches real peak', cnKYear.bars[8].high, 1552.809);
equal('CN year K quote present', cnKYear.quote && cnKYear.quote.price, 1535.84);

const hkKDayText = fs.readFileSync(path.join(FIXTURES, '_hk00700_tencent_hkfqkline_day.json'), 'utf8');
const hkKDay = Kline.parse(hkKDayText, '00700', 'day');
test('HK day K parsed', hkKDay && hkKDay.ok && hkKDay.bars.length >= 30);
const hkKDayLast = hkKDay.bars[hkKDay.bars.length - 1];
equal('HK day K last date', hkKDayLast.date, '2026-12-23');
equal('HK day K close parsed', hkKDayLast.close, 362.6);
test('HK K response quote currency', hkKDay.quote && hkKDay.quote.ok === true &&
  hkKDay.quote.currency === 'HKD' && hkKDay.quote.name === '腾讯控股' && hkKDay.quote.price === 362.6);

const nvdaKDayText = fs.readFileSync(path.join(FIXTURES, '_nvda_tencent_fqkline_day.json'), 'utf8');
const nvdaKDay = Kline.parse(nvdaKDayText, 'NVDA', 'day', 'NVDA.OQ');
test('US day K parsed with exchange suffix', nvdaKDay && nvdaKDay.ok && nvdaKDay.bars.length >= 30);
const nvdaKDayLast = nvdaKDay.bars[nvdaKDay.bars.length - 1];
equal('US day K last date', nvdaKDayLast.date, '2026-12-22');
equal('US day K close parsed', nvdaKDayLast.close, 134.93);
test('US K response quote market/currency', nvdaKDay.quote && nvdaKDay.quote.ok === true &&
  nvdaKDay.quote.market === 'US' && nvdaKDay.quote.currency === 'USD' && nvdaKDay.quote.price === 134.93);
test('US K parse tolerates missing exchange suffix input', (function () {
  const alt = Kline.parse(nvdaKDayText, 'NVDA', 'day');
  return alt && alt.ok === true && alt.dataKey === 'usNVDA.OQ' && alt.quote && alt.quote.code === 'NVDA.OQ';
})());

const nvdaKMonthText = fs.readFileSync(path.join(FIXTURES, '_nvda_tencent_fqkline_month.json'), 'utf8');
const nvdaKYear = Kline.parse(nvdaKMonthText, 'NVDA', 'year', 'NVDA.OQ');
test('US year K aggregated', nvdaKYear && nvdaKYear.ok && nvdaKYear.bars.length === 5);
equal('US year K first year', nvdaKYear.bars[0].date, '2022');
equal('US year K last year', nvdaKYear.bars[4].date, '2026');
equal('US year K last close', nvdaKYear.bars[4].close, 134.93);
equal('US year K 2026 low real', nvdaKYear.bars[4].low, 118.25);

test('Kline rejects invalid JSON', Kline.parse('not-json', 'NVDA', 'day') === null);
const emptyK = Kline.parse('{"code":0,"data":{}}', 'NVDA', 'day');
test('Kline empty payload returns structured empty', !!emptyK && emptyK.ok === false && emptyK.bars.length === 0);

const dayBuilt = Kline.buildCandles(cnKDay.bars, 352, 88, true, 24);
equal('day candles limited to 24', dayBuilt.count, 24);
equal('day candles last date', dayBuilt.lastDate, '2026-12-23');
test('day candles inside plot bounds', dayBuilt.candles.every(function (c) {
  return c.wickX >= 0 && c.wickX + c.wickW <= 352 &&
    c.wickTop >= 0 && c.wickTop + c.wickH <= 88 && c.wickH >= 1 &&
    c.bodyX >= 0 && c.bodyX + c.bodyW <= 352 &&
    c.bodyTop >= 0 && c.bodyTop + c.bodyH <= 88 && c.bodyH >= 2 &&
    typeof c.color === 'string' && c.color.length === 7;
}));
equal('red-up rising candle color', dayBuilt.candles[23].color, '#FF4245');
const dayBuiltGreen = Kline.buildCandles(cnKDay.bars, 352, 88, false, 24);
equal('green-up rising candle color', dayBuiltGreen.candles[23].color, '#30D158');
test('rising candle wick spans body', (function () {
  const c = dayBuilt.candles[23];
  return c.wickTop <= c.bodyTop && c.bodyTop + c.bodyH <= c.wickTop + c.wickH;
})());
const dayBuiltRound = Kline.buildCandles(cnKDay.bars, 320, 84, true, 24);
test('round-screen candle widths still match plot', dayBuiltRound.candles.every(function (c) {
  return c.bodyX >= 0 && c.bodyX + c.bodyW <= 320 && c.wickTop + c.wickH <= 84;
}));
const yearBuilt = Kline.buildCandles(cnKYear.bars, 352, 88, true, 10);
equal('year candles all 10 years', yearBuilt.count, 10);
equal('year candles first date label', Kline.dateLabel('year', yearBuilt.firstDate), '2017');
equal('year candles last date label', Kline.dateLabel('year', yearBuilt.lastDate), '2026');
test('year candle bodies wider than daily', yearBuilt.candles[0].bodyW > dayBuilt.candles[0].bodyW);
equal('day date label short format', Kline.dateLabel('day', '2026-12-23'), '26-12-23');
equal('month date label short format', Kline.dateLabel('month', '2026-11-30'), '26-11-30');
const flatBuilt = Kline.buildCandles([{ date: '2026-01-01', open: 5, close: 5, high: 5, low: 5, volume: 1 }], 100, 80, true, 24);
test('flat candles stay drawable', flatBuilt.count === 1 && flatBuilt.candles[0].bodyH >= 2 &&
  finiteNumber(flatBuilt.candles[0].bodyTop) && flatBuilt.candles[0].color === '#8C8C8C');
test('empty candles return empty', Kline.buildCandles([], 352, 88, true, 24).candles.length === 0);

function finiteNumber(v) {
  return typeof v === 'number' && isFinite(v);
}

// ---- v1.0.9：双形态静态页面架构（FIT 408x480 / GT 466x466） ----
const s109Fit = Layout.classify({ windowWidth: 408, windowHeight: 480, screenShape: 'rect', model: 'FIT 5 Pro' });
test('classify FIT 408x480 as rect profile', s109Fit.round === false && s109Fit.w === 408 && s109Fit.h === 480);
const s109Round = Layout.classify({ windowWidth: 466, windowHeight: 466, screenShape: 'circle', model: 'GT 6' });
test('classify GT 466x466 as round profile', s109Round.round === true && s109Round.w === 466 && s109Round.h === 466);
const s109RoundShape = Layout.classify({ windowWidth: 454, windowHeight: 454, screenShape: 'rect', model: 'GT 2 Pro' });
test('1:1 screen is normalized to the single 466 round profile', s109RoundShape.round === true && s109RoundShape.w === 466);
const s109GtFallback = Layout.classify({ model: 'HUAWEI WATCH GT 7' });
test('GT model without size defaults to 466 round', s109GtFallback.round === true && s109GtFallback.w === 466);
const s109Unknown = Layout.classify(null);
test('missing info falls back to FIT 408x480', s109Unknown.round === false && s109Unknown.w === 408 && s109Unknown.h === 480);

const s109FitGeo = Layout.geometry(null);
test('slim FIT profile keeps plotting dimensions only', s109FitGeo.round === false && s109FitGeo.w === 408 && s109FitGeo.h === 480 &&
  s109FitGeo.chartW === 352 && s109FitGeo.chartH === 88 && typeof s109FitGeo.fullW === 'undefined' && typeof s109FitGeo.fullH === 'undefined');
const s109RoundGeo = Layout.geometry(s109Round);
test('slim round profile keeps plotting dimensions only', s109RoundGeo.round === true && s109RoundGeo.w === 466 && s109RoundGeo.h === 466 &&
  s109RoundGeo.chartW === 320 && s109RoundGeo.chartH === 84 && typeof s109RoundGeo.fullW === 'undefined' && typeof s109RoundGeo.fullH === 'undefined');
test('Layout.styles was removed with static CSS split', typeof Layout.styles === 'undefined');

Layout._reset();
let s109Detected = null;
deviceHandler = function (options) {
  options.success({ windowWidth: 466, windowHeight: 466, screenShape: 'circle', model: 'GT 6', apiVersion: 23 });
};
Layout.init(function (profile) { s109Detected = profile; });
test('Layout.init detects round device and caches profile', !!s109Detected && s109Detected.round === true &&
  Layout.isRound() === true && typeof globalThis.__wsLayoutProfile === 'object' && globalThis.__wsLayoutProfile.w === 466);
let s109Cached = null;
deviceHandler = function () { throw new Error('device.getInfo must not be called when cached'); };
Layout.init(function (profile) { s109Cached = profile; });
test('subsequent page Layout.init resolves synchronously from cache', !!s109Cached && s109Cached.round === true && s109Cached.w === 466);
Layout._reset();
let s109Fallback = null;
deviceHandler = function (options) { options.fail(); };
Layout.init(function (profile) { s109Fallback = profile; });
test('Layout.init falls back to FIT when device.getInfo fails', !!s109Fallback && s109Fallback.round === false &&
  s109Fallback.w === 408 && Layout.isRound() === false);
Layout._reset();
deviceHandler = function (options) {
  options.success({ windowWidth: 408, windowHeight: 480, screenShape: 'rect', model: 'FIT 5 Pro', apiVersion: 23 });
};

// ---- 搜索目录（三市场） ----
equal('catalog matches US symbol', Catalog.search('nvda')[0].s, 'NVDA');
equal('catalog matches US english prefix', Catalog.search('app')[0].s, 'AAPL');
equal('catalog matches A-share numeric code', Catalog.search('600519')[0].s, 'SH600519');
equal('catalog matches A-share chinese name', Catalog.search('茅台')[0].s, 'SH600519');
equal('catalog matches HK short numeric code', Catalog.search('700')[0].s, 'HK00700');
equal('catalog matches HK chinese name', Catalog.search('腾讯')[0].s, 'HK00700');
equal('catalog matches HK english name', Catalog.search('tencent')[0].s, 'HK00700');
equal('catalog matches market-qualified prefix', Catalog.search('sh600')[0].s, 'SH600519');
test('catalog hot list mixes US/HK/CN', ['US', 'HK', 'CN'].every(function (m) {
  return Catalog.hot().some(function (entry) { return entry.m === m; });
}));
equal('catalog rejects unmatched query', Catalog.search('zzzzzz').length, 0);
equal('catalog cleanQuery trims blanks', Catalog.cleanQuery('  nvda '), 'NVDA');

// ---- 格式化 / 会话 / 路由 ----
const Format = common('format');
const Session = common('session');
const Nav = common('nav');
equal('format changeColor red-up', Format.changeColor(1.2, true), '#FF4245');
equal('format changeColor green-up', Format.changeColor(1.2, false), '#30D158');
equal('format changeColor flat', Format.changeColor(0, true), Format.GREY);
equal('format inputValue reads value', Format.inputValue({ value: '600519' }), '600519');
equal('format inputValue reads text fallback', Format.inputValue({ text: 'AAPL' }), 'AAPL');
equal('format inputValue null safe', Format.inputValue(null), '');
equal('Route target FIT home', Layout.geometry(s109Fit) && Nav.target(Nav.HOME), 'pages/index/index');
Layout.classify({ windowWidth: 466, windowHeight: 466, screenShape: 'circle' });
equal('Route target ROUND home', Nav.target(Nav.HOME), 'pages/index_r/index_r');
equal('Route target ROUND detail', Nav.target(Nav.DETAIL), 'pages/detail_r/detail_r');
equal('Route target ROUND add', Nav.target(Nav.ADD), 'pages/add_r/add_r');
equal('Route target ROUND settings', Nav.target(Nav.SETTINGS), 'pages/settings_r/settings_r');
Nav.go(Nav.SETTINGS);
equal('Route go uses router.replace', mocks['@system.router'].history.slice(-1)[0], 'pages/settings_r/settings_r');
Layout._reset();
Layout.classify({ windowWidth: 408, windowHeight: 480, screenShape: 'rect' });
equal('Route target FIT detail', Nav.target(Nav.DETAIL), 'pages/detail/detail');
test('detail fullchart route has been removed', typeof Nav.FULL === 'undefined' && Nav.target('full') === 'full');

// ---- 存储 / 常亮 / 网络 / 页面与配置结构 ----
Store.load(function (state) {
  equal('default watchlist', state.symbols.join(','), 'NVDA,AAPL,TSLA');
  test('default scheme is red-up', state.redUp === true);
  test('default keep-screen-on is enabled', state.keepOn === true);
  Store.saveSymbols(['MSFT', 'MSFT', 'AMD'], function (ok) {
    test('watchlist saved', ok);
    Store.saveScheme(false, function (schemeOk) {
      test('scheme saved', schemeOk);
      Store.saveKeepOn(false, function (keepOk) {
        test('keep-screen-on saved', keepOk);
        Store.load(function (next) {
          equal('reloaded watchlist', next.symbols.join(','), 'MSFT,AMD');
          test('reloaded scheme green-up', next.redUp === false);
          test('reloaded keep-screen-on off', next.keepOn === false);
          Session._reset();
          Session.ensure(function (fromCache) {
            const shared = Session.get();
            test('Session shares persisted state across pages',
              shared.loaded === true && shared.symbols.join(',') === 'MSFT,AMD' &&
              shared.redUp === false && shared.keepOn === false);
            test('Session first ensure reports cold load', fromCache === false);
            Session.ensure(function (second) {
              test('Session second ensure resolves synchronously', second === true);
              Screen.apply(true);
              test('screen keep-on forwards to brightness', brightnessMock.keep === true);
              Screen.apply(false);
              test('screen keep-off forwards to brightness', brightnessMock.keep === false);
              Store.saveActiveSymbol('AAPL');
              let activeSymbol = '';
              Store.loadActiveSymbol(function (value) { activeSymbol = value; });
              test('active symbol handoff round-trips through storage', activeSymbol === 'AAPL');
              runV109NetworkAndStaticTests();
            });
          });
        });
      });
    });
  });
});

function runV109NetworkAndStaticTests() {
  fetchHandler = function (options) {
    options.success({ code: 200, data: 'ok' });
  };
  Net.request('https://example.test', {
    onSuccess: function (value) { equal('network success value', value, 'ok'); }
  });
  test('network not busy after success', Net.isBusy() === false);

  const pending = [];
  fetchHandler = function (options) { pending.push(options); };
  let oldCalled = false;
  Net.request('https://old.test', { onSuccess: function () { oldCalled = true; } });
  Net.request('https://new.test', { onSuccess: function () {} });
  pending[1].success({ code: 200, data: 'new' });
  pending[0].success({ code: 200, data: 'old' });
  test('stale request callback dropped', oldCalled === false);
  Net.cancel();
  test('cancel clears busy state', Net.isBusy() === false);
  equal('numeric swipe right', Gesture.swipeDir({ direction: 3 }), 'right');
  equal('text swipe right', Gesture.swipeDir({ direction: 'right' }), 'right');

  const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'entry/src/main/config.json'), 'utf8'));
  const expectedPages = [
    'pages/index/index', 'pages/index_r/index_r',
    'pages/detail/detail', 'pages/detail_r/detail_r',
    'pages/add/add', 'pages/add_r/add_r',
    'pages/settings/settings', 'pages/settings_r/settings_r'
  ];
  equal('eight Lite pages (FIT + ROUND static dirs)', config.module.js[0].pages.join(','), expectedPages.join(','));
  test('fullchart pages removed from config and disk',
    config.module.js[0].pages.every(function (p) { return p.indexOf('fullchart') < 0; }) &&
    !fs.existsSync(path.join(ROOT, 'entry/src/main/js/MainAbility/pages/fullchart')) &&
    !fs.existsSync(path.join(ROOT, 'entry/src/main/js/MainAbility/pages/fullchart_r')));
  equal('upgrade version code', config.app.version.code, 1101);
  equal('upgrade version name', config.app.version.name, '1.1.1');
  equal('API compatible baseline lowered to API 10', config.app.apiVersion.compatible, 40000010);
  equal('API target remains API 23', config.app.apiVersion.target, 60100023);
  const buildProfile = fs.readFileSync(path.join(ROOT, 'build-profile.example.json5'), 'utf8');
  test('build-profile example sets compatibleSdkVersion 4.0.0(10)',
    buildProfile.indexOf('"compatibleSdkVersion": "4.0.0(10)"') >= 0 && buildProfile.indexOf('"targetSdkVersion": "6.1.0(23)"') >= 0);
  equal('distroFilter supports rect and circle only', config.module.distroFilter.screenShape.value.join(','), 'rect,circle');
  equal('distroFilter targets 408x480 and 466x466 only', config.module.distroFilter.screenWindow.value.join(','),
    '408*480,466*466');
  const app = fs.readFileSync(path.join(ROOT, 'AppScope/app.json5'), 'utf8');
  test('bundle name consistent', app.indexOf('com.liteharmony.stocks') >= 0 && config.app.bundleName === 'com.liteharmony.stocks');
  test('vendor renamed to liteharmony', app.indexOf('"vendor": "liteharmony"') >= 0 && config.app.vendor === 'liteharmony');
  test('AppScope version upgraded consistently', app.indexOf('"versionCode": 1101') >= 0 && app.indexOf('"versionName": "1.1.1"') >= 0);
  const appStrings = JSON.parse(fs.readFileSync(path.join(ROOT, 'AppScope/res/element/string.json'), 'utf8'));
  const entryStrings = JSON.parse(fs.readFileSync(path.join(ROOT, 'entry/src/main/resources/base/element/string.json'), 'utf8'));
  test('launcher label renamed to 轻鸿股票', appStrings.string.some(function (e) { return e.name === 'app_name' && e.value === '轻鸿股票'; }) &&
    ['MainAbility_desc', 'MainAbility_label', 'app_name'].every(function (name) {
      return entryStrings.string.some(function (e) { return e.name === name && e.value === '轻鸿股票'; });
    }));
  test('app description mentions three markets', entryStrings.string.some(function (e) {
    return e.name === 'app_desc' && e.value.indexOf('港股') >= 0 && e.value.indexOf('A股') >= 0 && e.value.indexOf('美股') >= 0;
  }));
  const colorConfig = JSON.parse(fs.readFileSync(path.join(ROOT, 'entry/src/main/resources/base/element/color.json'), 'utf8'));
  test('startup and page colors present', ['start_window_background', 'page_bg', 'page_fg'].every(function (name) {
    return colorConfig.color.some(function (entry) { return entry.name === name; });
  }));
  function pngSize(file) {
    const data = fs.readFileSync(file);
    return [data.readUInt32BE(16), data.readUInt32BE(20)];
  }
  const iconFiles = [
    path.join(ROOT, 'AppScope/res/media/app_icon.png'),
    path.join(ROOT, 'entry/src/main/resources/base/media/icon.png'),
    path.join(ROOT, 'entry/src/main/resources/base/media/icon_small.png')
  ];
  test('all launcher icons match installable 92x92 baseline', iconFiles.every(function (file) {
    const size = pngSize(file);
    return size[0] === 92 && size[1] === 92;
  }));
  const shaderFile = path.join(ROOT, 'entry/src/main/js/MainAbility/common/shader.png');
  test('shader.png exists and is 408x48', fs.existsSync(shaderFile) && pngSize(shaderFile)[0] === 408 && pngSize(shaderFile)[1] === 48);

  const pagesRoot = path.join(ROOT, 'entry/src/main/js/MainAbility/pages');
  const pairs = [
    ['index', 'index_r'], ['detail', 'detail_r'],
    ['add', 'add_r'], ['settings', 'settings_r']
  ];
  let s109Missing = [];
  let s109DynClass = [];
  let s109DynGeom = [];
  let s109ShapePrefix = [];
  let s109Size = [];
  let s109Compat = [];
  pairs.forEach(function (pair) {
    [pair[0], pair[1]].forEach(function (name, idx) {
      const dir = path.join(pagesRoot, name);
      const jsFile = path.join(dir, name + '.js');
      const hmlFile = path.join(dir, name + '.hml');
      const cssFile = path.join(dir, name + '.css');
      [jsFile, hmlFile, cssFile].forEach(function (file) {
        if (!fs.existsSync(file)) { s109Missing.push(path.basename(file)); }
      });
      if (!fs.existsSync(jsFile) || !fs.existsSync(hmlFile) || !fs.existsSync(cssFile)) { return; }
      const js = fs.readFileSync(jsFile, 'utf8');
      const hml = fs.readFileSync(hmlFile, 'utf8');
      const css = fs.readFileSync(cssFile, 'utf8');
      if (/class="[^"]*\{\{/.test(hml)) { s109DynClass.push(name); }
      if (hml.replace(/<chart[^>]*>/g, '').indexOf('{{g.') >= 0) { s109DynGeom.push(name); }
      if (js.indexOf('Layout.styles') >= 0) { s109Compat.push(name); }
      if (css.indexOf('.fit-') >= 0 || css.indexOf('.round-') >= 0) { s109ShapePrefix.push(name); }
      const want = idx === 0 ? '408px' : '466px';
      if (css.indexOf(want) < 0) { s109Size.push(name); }
      const jsSize = fs.statSync(jsFile).size;
      if (jsSize >= 48 * 1024) { s109Size.push(name + '.js=' + jsSize); }
    });
  });
  test('all 8 FIT/ROUND page bundles exist', s109Missing.length === 0);
  test('HML never binds class attributes', s109DynClass.length === 0);
  test('HML uses {{g.*}} bindings only for native chart sizing', s109DynGeom.length === 0);
  test('page JS never calls removed Layout.styles', s109Compat.length === 0);
  test('per-shape CSS contains no shape-prefixed selectors', s109ShapePrefix.length === 0);
  test('FIT CSS uses 408px geometry and ROUND CSS uses 466px geometry', s109Size.length === 0);

  const indexJs = fs.readFileSync(path.join(pagesRoot, 'index/index.js'), 'utf8');
  const indexHml = fs.readFileSync(path.join(pagesRoot, 'index/index.hml'), 'utf8');
  const indexCss = fs.readFileSync(path.join(pagesRoot, 'index/index.css'), 'utf8');
  const indexRCss = fs.readFileSync(path.join(pagesRoot, 'index_r/index_r.css'), 'utf8');
  test('home page uses static FIT sizes and round page uses static 466 sizes',
    indexCss.indexOf('.root {') >= 0 && indexCss.indexOf('width: 408px') >= 0 &&
    indexRCss.indexOf('width: 466px') >= 0 && indexCss.indexOf('.fit-') < 0 && indexRCss.indexOf('.round-') < 0);
  test('no unavailable system prompt', indexJs.indexOf('@system.prompt') < 0);
  test('no unavailable background notification', indexJs.indexOf('@system.notification') < 0);
  test('front refresh interval defined', indexJs.indexOf('REFRESH_MS = 15000') >= 0);
  test('home imports Catalog and names rows via Catalog.nameOf', indexJs.indexOf("common/catalog.js") >= 0 && indexJs.indexOf('Catalog.nameOf') >= 0);
  test('home header renamed to 轻鸿股票', indexHml.indexOf('class="home-title"') >= 0 && indexHml.indexOf('>轻鸿股票</text>') >= 0 && indexHml.indexOf('腕上行情') < 0);
  test('home bottom shader image present', indexHml.indexOf('/common/shader.png') >= 0);
  test('home has bottom bar layer behind status and settings buttons', indexHml.indexOf('class="bottom-bar"') >= 0);
  test('home list reserves tail spacer so last row clears shader', indexHml.indexOf('list-tail-item') >= 0);
  test('home FIT CSS keeps status/shader/bottom bar coordinates',
    indexCss.indexOf('top: 402px') >= 0 && indexCss.indexOf('top: 348px') >= 0 && indexCss.indexOf('top: 396px') >= 0 &&
    indexCss.indexOf('.bottom-bar') >= 0);
  test('FIT all 40px corner icons explicitly centered in 70px discs',
    indexCss.indexOf('.corner-icon { left: 15px; top: 15px; width: 40px; height: 40px; }') >= 0);
  test('status pill text explicitly centered inside 60px FIT / 36px ROUND pills',
    indexCss.indexOf('.status-text { color: #B3B3B8; text-align: center; left: 0px; top: 15px; width: 250px; height: 30px; font-size: 24px; line-height: 30px; }') >= 0 &&
    indexRCss.indexOf('.status-text { color: #B3B3B8; text-align: center; left: 0px; top: 6px; width: 240px; height: 24px; font-size: 20px; line-height: 24px; }') >= 0 &&
    indexHml.indexOf('<stack class="status-button" onclick="onRefresh" if="{{hasSymbols}}">') >= 0);
  test('status-button exists in round markup with same stack/text structure',
    fs.readFileSync(path.join(pagesRoot, 'index_r/index_r.hml'), 'utf8').indexOf('<text class="status-text">{{statusText}}</text>') >= 0);
  test('home render gate waits for Layout profile before mounting stage',
    indexJs.indexOf('ready: false') >= 0 && indexHml.indexOf('class="stage" if="{{ready}}"') >= 0);
  test('round first launch redirects from FIT index to round page directory',
    indexJs.indexOf('profile.round') >= 0 && indexJs.indexOf('Nav.go(Nav.HOME)') >= 0);
  test('home saves clicked symbol before navigating to detail on both shapes',
    indexJs.indexOf("common/store.js") >= 0 && indexJs.indexOf('Store.saveActiveSymbol(symbol, go)') >= 0 && indexJs.indexOf('Nav.go(Nav.DETAIL)') >= 0 &&
    fs.readFileSync(path.join(pagesRoot, 'index_r/index_r.js'), 'utf8').indexOf('Store.saveActiveSymbol(symbol, go)') >= 0);
  test('home list row heights differ by shape (FIT 112px / ROUND 100px)',
    /\.stock-item\s*\{[^}]*height\s*:\s*112px/.test(indexCss) &&
    /\.stock-item\s*\{[^}]*height\s*:\s*100px/.test(indexRCss));

  const detailJs = fs.readFileSync(path.join(pagesRoot, 'detail/detail.js'), 'utf8');
  const detailHml = fs.readFileSync(path.join(pagesRoot, 'detail/detail.hml'), 'utf8');
  const detailCss = fs.readFileSync(path.join(pagesRoot, 'detail/detail.css'), 'utf8');
  test('FIT detail back/nav icons centered in 70px discs',
    detailCss.indexOf('.nav-icon { left: 15px; top: 15px;') >= 0);
  test('detail page has four period tabs', detailHml.indexOf('for="{{(index, tab) in periodTabs}}"') >= 0 &&
    detailHml.indexOf('onclick="onPeriodTab(index)"') >= 0 && detailHml.indexOf('>{{tab.label}}</text>') >= 0 &&
    detailJs.indexOf("label: '分时'") >= 0 && detailJs.indexOf("label: '日K'") >= 0 &&
    detailJs.indexOf("label: '月K'") >= 0 && detailJs.indexOf("label: '年K'") >= 0);
  test('period tabs render as stack plus centered absolute text',
    detailHml.indexOf('<stack class="period-tab"') >= 0 && detailHml.indexOf('<div class="period-tab"') < 0 &&
    detailCss.indexOf('.period-text') >= 0 && detailCss.indexOf('.period-tab {') >= 0 &&
    detailCss.slice(detailCss.indexOf('.period-tab {'), detailCss.indexOf('}', detailCss.indexOf('.period-tab {'))).indexOf('justify-content') < 0);
  test('detail page renders candle wick/body via for block and native line chart for minute',
    detailHml.indexOf('class="k-chart"') >= 0 && detailHml.indexOf('for="{{(index, c) in kCandles}}"') >= 0 &&
    detailHml.indexOf('class="k-wick"') >= 0 && detailHml.indexOf('class="k-body"') >= 0 &&
    detailHml.indexOf('class="line-chart"') >= 0 && detailHml.indexOf('if="{{hasChart}}"') >= 0);
  test('detail page imports Kline, Market and Layout modules',
    detailJs.indexOf('common/kline.js') >= 0 && detailJs.indexOf('common/market.js') >= 0 && detailJs.indexOf('common/layout.js') >= 0);
  test('detail metric rows use inline top px per form factor',
    detailHml.indexOf('class="metric-row" style="top: {{item.top}};"') >= 0 &&
    detailJs.indexOf('[124, 170, 216, 262, 308, 354]') >= 0 && detailJs.indexOf('[120, 172, 224, 276, 328, 380]') >= 0);
  test('detail page content is conditionally mounted per swiper page',
    detailHml.indexOf('if="{{detailPage === 0}}"') >= 0 && detailHml.indexOf('if="{{detailPage === 1}}"') >= 0 &&
    detailHml.indexOf('if="{{detailPage === 2}}"') >= 0);
  test('detail page uses slim chart profile dimensions',
    detailJs.indexOf('g.chartW') >= 0 && detailJs.indexOf('g.chartH') >= 0);
  test('detail native minute chart keeps full width and axis range',
    detailHml.indexOf('style="width: {{g.chartW}}; height: {{g.chartBoxH}};"') >= 0 &&
    detailJs.indexOf('xAxis: { min: 0, max: 31, display: false }') >= 0 &&
    detailJs.indexOf('yAxis: { min: 0, max: 100, display: false }') >= 0);
  test('remove button uses stack with absolute centered text on FIT and ROUND',
    detailHml.indexOf('<stack class="remove-button" onclick="onRemove"><text class="remove-text">{{removeText}}</text></stack>') >= 0 &&
    detailCss.indexOf('.remove-button { background-color: #2C2C2E; left: 28px; top: 352px; width: 352px; height: 84px; border-radius: 42px; }') >= 0 &&
    detailCss.indexOf('.remove-text { color: #FF4245; text-align: center; font-weight: bold; left: 0px; top: 21px; width: 352px; height: 42px; font-size: 32px; line-height: 42px; }') >= 0 &&
    detailCss.indexOf('.remove-button { background-color: #2C2C2E; text-align: center;') < 0);
  test('ROUND remove button centers text inside 64px pill',
    fs.readFileSync(path.join(pagesRoot, 'detail_r/detail_r.css'), 'utf8').indexOf('.remove-text { color: #FF4245; text-align: center; font-weight: bold; left: 0px; top: 16px; width: 240px; height: 32px; font-size: 24px; line-height: 32px; }') >= 0 &&
    fs.readFileSync(path.join(pagesRoot, 'detail_r/detail_r.hml'), 'utf8').indexOf('<stack class="remove-button" onclick="onRemove"><text class="remove-text">{{removeText}}</text></stack>') >= 0);
  test('detailed chart mode removed from detail markup and JS',
    detailHml.indexOf('onOpenFullChart') < 0 && detailHml.indexOf('onclick="onOpenFullChart"') < 0 &&
    detailJs.indexOf('onOpenFullChart') < 0 && detailJs.indexOf('Nav.FULL') < 0 &&
    fs.readFileSync(path.join(pagesRoot, 'detail_r/detail_r.hml'), 'utf8').indexOf('onOpenFullChart') < 0 &&
    fs.readFileSync(path.join(pagesRoot, 'detail_r/detail_r.js'), 'utf8').indexOf('onOpenFullChart') < 0);
  test('detail loads clicked symbol handoff from storage before falling back, on both shapes',
    detailJs.indexOf('Store.loadActiveSymbol') >= 0 && detailJs.indexOf('that.bindSymbol(next)') >= 0 &&
    detailJs.indexOf('this.bindSymbol(existing)') >= 0 && detailJs.indexOf('this._symbolReady') >= 0 &&
    detailJs.indexOf('this.maybeReady()') >= 0 && detailJs.indexOf('getParams') < 0 &&
    detailJs.indexOf('Nav.params') < 0 &&
    fs.readFileSync(path.join(pagesRoot, 'detail_r/detail_r.js'), 'utf8').indexOf('Store.loadActiveSymbol') >= 0 &&
    fs.readFileSync(path.join(pagesRoot, 'detail_r/detail_r.js'), 'utf8').indexOf('that.bindSymbol(next)') >= 0 &&
    fs.readFileSync(path.join(pagesRoot, 'detail_r/detail_r.js'), 'utf8').indexOf('getParams') < 0);
  test('detail low-fetch cache helpers present on both shapes',
    detailJs.indexOf('periodCacheFresh') >= 0 && detailJs.indexOf('hasPeriodCache') >= 0 &&
    detailJs.indexOf('Net.autoBlocked(REFRESH_MS)') >= 0 && detailJs.indexOf('Quote.unpackBrief(cachedRaw, next)') >= 0 &&
    detailJs.indexOf('进入详情属用户主动操作') >= 0 && detailJs.indexOf('this.refreshDetail(true);') >= 0 &&
    fs.readFileSync(path.join(pagesRoot, 'detail_r/detail_r.js'), 'utf8').indexOf('periodCacheFresh') >= 0);

  // ---- v1.1.1：API 10 基线 + 低 fetch 性能优化 ----
  test('home auto refresh respects slow-network throttle but manual refresh forces',
    indexJs.indexOf('refresh(force)') >= 0 && indexJs.indexOf('onRefresh() {\n    this.refresh(true);') >= 0 &&
    indexJs.indexOf('Net.autoBlocked(REFRESH_MS)') >= 0 &&
    fs.readFileSync(path.join(pagesRoot, 'index_r/index_r.js'), 'utf8').indexOf('refresh(force)') >= 0);
  test('home hands off compact quote before navigation',
    indexJs.indexOf('Store.saveActiveQuote(this._state.quotes[symbol])') >= 0 &&
    fs.readFileSync(path.join(pagesRoot, 'index_r/index_r.js'), 'utf8').indexOf('Store.saveActiveQuote(this._state.quotes[symbol])') >= 0);

  const briefSource = Quote.packBrief(quotes[0]);
  test('brief quote fits LiteWearable storage 128-byte limit', briefSource.length > 0 && briefSource.length < 128);
  const briefRound = Quote.unpackBrief(briefSource, 'NVDA');
  test('brief quote round-trips symbol/price/change/time',
    !!briefRound && briefRound.ok === true && briefRound.cached === true && briefRound.symbol === 'NVDA' &&
    briefRound.price === quotes[0].price && briefRound.change === quotes[0].change &&
    briefRound.changePercent === quotes[0].changePercent && briefRound.time === quotes[0].time);
  test('brief quote rejects mismatched symbol handoff', Quote.unpackBrief(briefSource, 'AAPL') === null);
  const briefMax = Quote.packBrief(cnQuote);
  test('brief quote stays <128 bytes for CN/HK/US worst case', briefMax.length < 128 && Quote.packBrief(hkQuote).length < 128);
  test('brief quote ignores non-ok quote', Quote.packBrief({ ok: false }) === '');

  storageData.ws_active_quote = '';
  Store.saveActiveSymbol('NVDA', function () {});
  Store.saveActiveQuote(quotes[0], function () {});
  test('store persists compact active quote under 128 bytes',
    typeof storageData.ws_active_quote === 'string' && storageData.ws_active_quote.length > 0 && storageData.ws_active_quote.length < 128);
  let activeSymbolBack = '';
  let activeRawBack = '';
  Store.loadActiveSymbol(function (symbol, raw) { activeSymbolBack = symbol; activeRawBack = raw; });
  test('store loadActiveSymbol returns symbol and compact quote',
    activeSymbolBack === 'NVDA' && activeRawBack === storageData.ws_active_quote);

  // Net 慢网统计：耗时 >=4000ms 进入慢速模式，一个轮询周期内抑制自动刷新，快速响应自动恢复
  const RealDate = global.Date;
  let fakeNow = 1700000000000;
  global.Date = function (value) {
    if (arguments.length === 0) { return new RealDate(fakeNow); }
    return new RealDate(value);
  };
  global.Date.now = RealDate.now;
  global.Date.parse = RealDate.parse;
  global.Date.UTC = RealDate.UTC;
  global.Date.prototype = RealDate.prototype;
  let netDone = 0;
  fetchHandler = function (options) {
    fakeNow += 5200;
    options.success({ code: 200, data: 'slow-ok' });
  };
  Net.request('https://slow.example.test', { onSuccess: function () { netDone += 1; } });
  test('slow fetch marks slow mode and records duration', netDone === 1 && Net.isSlow() === true && Net.lastDuration() === 5200);
  test('slow mode blocks automatic poll inside refresh interval', Net.autoBlocked(15000) === true);
  fakeNow += 16000;
  test('slow mode releases automatic poll after refresh interval', Net.autoBlocked(15000) === false);
  fetchHandler = function (options) {
    fakeNow += 150;
    options.success({ code: 200, data: 'fast-ok' });
  };
  Net.request('https://fast.example.test', { onSuccess: function () { netDone += 1; } });
  test('fast fetch clears slow mode', netDone === 2 && Net.isSlow() === false && Net.autoBlocked(15000) === false);
  global.Date = RealDate;

  // Market 超时放宽 + 请求载荷减半（stub Net.request 捕获调用，不真正发网络）
  const Market = common('market');
  const realNetRequest = Net.request;
  const capturedMarket = [];
  Net.request = function (url, opts, timeoutMs) {
    capturedMarket.push({ url: url, timeoutMs: timeoutMs });
    return 1;
  };
  Session._reset();
  Session.get().detail.symbol = 'NVDA';
  Market.fetchKline('NVDA', 'day', true, function () {});
  Market.fetchKline('NVDA', 'month', true, function () {});
  Market.fetchKline('NVDA', 'year', true, function () {});
  Market.fetchMinute('NVDA', function () {});
  Net.request = realNetRequest;
  test('market day/month K timeout raised to 20s and count cut to 30',
    capturedMarket[0].timeoutMs === 20000 && capturedMarket[0].url.indexOf('day,,,30,qfq') >= 0 &&
    capturedMarket[1].timeoutMs === 20000 && capturedMarket[1].url.indexOf('month,,,30,qfq') >= 0);
  test('market year K timeout 25s with 132 monthly bars', capturedMarket[2].timeoutMs === 25000 &&
    capturedMarket[2].url.indexOf('month,,,132,qfq') >= 0);
  test('market minute fetch timeout raised to 20s', capturedMarket[3].timeoutMs === 20000);
  Session._reset();

  // 详情页周期缓存复用：新鲜缓存不发请求，过期缓存重新请求
  Session._reset();
  Layout._reset();
  deviceHandler = function (options) {
    options.success({ windowWidth: 408, windowHeight: 480, screenShape: 'rect', model: 'FIT 5 Pro', apiVersion: 23 });
  };
  storageData.ws_symbols = 'NVDA,AAPL,TSLA';
  storageData.ws_active_symbol = 'AAPL';
  storageData.ws_active_quote = briefSource.replace(/^NVDA\|/, 'AAPL|').replace('NVDA.OQ', 'AAPL.OQ');
  const cachePage = instantiatePage('entry/src/main/js/MainAbility/pages/detail/detail.js');
  cachePage.onInit();
  cachePage._active = true;
  const monthBars = cnKMonth.bars;
  cachePage._state.detail.klines.month = { bars: monthBars, at: new Date().getTime() };
  let cacheRequests = 0;
  const realReq2 = Net.request;
  Net.request = function (url, opts, timeoutMs) { cacheRequests += 1; return 1; };
  cachePage.onPeriod('month');
  test('fresh month cache reuses session data without new fetch',
    cacheRequests === 0 && cachePage.period === 'month' && cachePage.sourceText === '已显示缓存' && cachePage.kCandles.length === 24);
  cachePage._state.detail.klines.month = { bars: monthBars, at: new Date().getTime() - 400000 };
  cachePage.onPeriod('month');
  Net.request = realReq2;
  test('stale month cache re-fetches on manual re-tap (force refresh)', cacheRequests === 1);
  test('cached quote handoff restores price before K-line loads',
    cachePage.priceText !== '—' && cachePage.symbol === 'AAPL');
  Session._reset();
  Layout._reset();
  storageData.ws_active_symbol = '';
  storageData.ws_active_quote = '';

  const addHml = fs.readFileSync(path.join(pagesRoot, 'add/add.hml'), 'utf8');
  const addJs = fs.readFileSync(path.join(pagesRoot, 'add/add.js'), 'utf8');
  const addCss = fs.readFileSync(path.join(pagesRoot, 'add/add.css'), 'utf8');
  test('add input stays mounted from first frame outside ready gate',
    addHml.indexOf('class="add-input"') >= 0 && addHml.indexOf('class="add-input"') < addHml.indexOf('class="list-layer" if="{{ready}}"'));
  test('add input has no responsive value binding', addHml.indexOf('class="add-input"') >= 0 && addHml.indexOf('value="{{') < 0);
  test('add input only writes query buffer and searches on button',
    addJs.indexOf('onQueryChange') >= 0 && addJs.indexOf('_query') >= 0 && addJs.indexOf('onSearch') >= 0);
  test('add page imports Catalog and uses static list-layer geometry',
    addJs.indexOf('common/catalog.js') >= 0 && addCss.indexOf('.list-layer {') >= 0 && addCss.indexOf('width: 408px') >= 0);

  const settingsHml = fs.readFileSync(path.join(pagesRoot, 'settings/settings.hml'), 'utf8');
  const settingsJs = fs.readFileSync(path.join(pagesRoot, 'settings/settings.js'), 'utf8');
  const settingsCss = fs.readFileSync(path.join(pagesRoot, 'settings/settings.css'), 'utf8');
  test('settings page shows author, keep-on, version and data source declaration',
    settingsHml.indexOf('作者：豚鼠') >= 0 && settingsHml.indexOf('屏幕常亮') >= 0 &&
    settingsHml.indexOf('onKeep(true)') >= 0 && settingsHml.indexOf('onKeep(false)') >= 0 &&
    settingsHml.indexOf('{{versionText}}') >= 0 && settingsHml.indexOf('腾讯财经') >= 0 &&
    settingsHml.indexOf('数据可能有延迟') >= 0 && settingsHml.indexOf('不构成任何投资建议') >= 0);
  test('settings page displays v1.1.1 version string', settingsJs.indexOf('轻鸿股票 v1.1.1 (1101)') >= 0 && settingsJs.indexOf('腕上行情') < 0);
  test('settings CSS defines keep/version/declaration rows', settingsCss.indexOf('.keep-row') >= 0 &&
    settingsCss.indexOf('.version-line') >= 0 && settingsCss.indexOf('.decl-line') >= 0 && settingsCss.indexOf('.author-line') >= 0);
  test('settings cards and declarations carry static geometry classes',
    settingsHml.indexOf('scheme-card scheme-red') >= 0 && settingsHml.indexOf('scheme-card scheme-green') >= 0 &&
    settingsHml.indexOf('decl-line decl-1') >= 0 && settingsCss.indexOf('.scheme-red {') >= 0 && settingsCss.indexOf('.decl-1 {') >= 0);
  test('page headers center nav titles', detailCss.indexOf('.nav-title {') >= 0 && detailCss.indexOf('text-align: center') >= 0);
  test('settings and add pages import Screen/Store/Layout modules as needed',
    settingsJs.indexOf('common/layout.js') >= 0 && settingsJs.indexOf('common/screen.js') >= 0 &&
    addJs.indexOf('common/layout.js') >= 0);

  // v1.0.10 回归：模拟多页独立运行时（globalThis 状态为空），详情页必须读取首页写入的标的交接
  Session._reset();
  Layout._reset();
  deviceHandler = function (options) {
    options.success({ windowWidth: 408, windowHeight: 480, screenShape: 'rect', model: 'FIT 5 Pro', apiVersion: 23 });
  };
  storageData.ws_symbols = 'NVDA,AAPL,TSLA';
  storageData.ws_active_symbol = '';
  const homePage = instantiatePage('entry/src/main/js/MainAbility/pages/index/index.js');
  homePage.onInit();
  homePage.onOpen(1);
  test('home row 1 (AAPL) writes handoff symbol and navigates to FIT detail',
    storageData.ws_active_symbol === 'AAPL' && mocks['@system.router'].history.slice(-1)[0] === 'pages/detail/detail');
  Session._reset();
  const handoffPage = instantiatePage('entry/src/main/js/MainAbility/pages/detail/detail.js');
  handoffPage.onInit();
  test('fresh detail runtime opens clicked AAPL from storage handoff instead of default NVDA',
    handoffPage.symbol === 'AAPL' && handoffPage.detailSymbol === 'AAPL' && handoffPage.ready === true);
  Session._reset();
  Layout._reset();
  storageData.ws_active_symbol = 'TSLA';
  const handoffRound = instantiatePage('entry/src/main/js/MainAbility/pages/detail_r/detail_r.js');
  handoffRound.onInit();
  test('fresh round detail runtime opens clicked TSLA from storage handoff instead of default NVDA',
    handoffRound.symbol === 'TSLA' && handoffRound.detailSymbol === 'TSLA' && handoffRound.ready === true);
  storageData.ws_active_symbol = 'AAPL';

  // v1.1.0 回归：所有带文字的可点击控件使用 stack 背景 + 绝对定位居中 text，禁止 div 文本控件
  const idxHml = fs.readFileSync(path.join(pagesRoot, 'index/index.hml'), 'utf8');
  const idxCss = fs.readFileSync(path.join(pagesRoot, 'index/index.css'), 'utf8');
  const idxRHml = fs.readFileSync(path.join(pagesRoot, 'index_r/index_r.hml'), 'utf8');
  const idxRCss = fs.readFileSync(path.join(pagesRoot, 'index_r/index_r.css'), 'utf8');
  const addRHml = fs.readFileSync(path.join(pagesRoot, 'add_r/add_r.hml'), 'utf8');
  const addRCss = fs.readFileSync(path.join(pagesRoot, 'add_r/add_r.css'), 'utf8');
  const settingsRHml = fs.readFileSync(path.join(pagesRoot, 'settings_r/settings_r.hml'), 'utf8');
  const settingsRCss = fs.readFileSync(path.join(pagesRoot, 'settings_r/settings_r.css'), 'utf8');
  test('empty-home add button is centered stack text (FIT)', idxHml.indexOf('<stack class="primary-button empty-add" onclick="onAddView">') >= 0 && idxHml.indexOf('<div class="primary-button') < 0 && idxCss.indexOf('left: 0px; top: 27px; width: 352px; height: 42px;') >= 0);
  test('empty-home add button is centered stack text (ROUND)', idxRHml.indexOf('<stack class="primary-button empty-add" onclick="onAddView">') >= 0 && idxRHml.indexOf('<div class="primary-button') < 0 && idxRCss.indexOf('left: 0px; top: 18px; width: 260px; height: 32px;') >= 0);
  test('search button is centered stack text (FIT)', addHml.indexOf('<stack class="search-button" onclick="onSearch">') >= 0 && addHml.indexOf('<div class="search-button') < 0 && addCss.indexOf('left: 0px; top: 19px; width: 96px; height: 38px;') >= 0);
  test('search button is centered stack text (ROUND)', addRHml.indexOf('<stack class="search-button" onclick="onSearch">') >= 0 && addRHml.indexOf('<div class="search-button') < 0 && addRCss.indexOf('left: 0px; top: 15px; width: 86px; height: 32px;') >= 0);
  test('keep-on pills are centered stack text (FIT)', settingsHml.indexOf('<stack class="keep-opt"') >= 0 && settingsHml.indexOf('<div class="keep-opt"') < 0 && settingsCss.indexOf('left: 0px; top: 9px; width: 82px; height: 34px;') >= 0);
  test('keep-on pills are centered stack text (ROUND)', settingsRHml.indexOf('<stack class="keep-opt"') >= 0 && settingsRHml.indexOf('<div class="keep-opt"') < 0 && settingsRCss.indexOf('left: 0px; top: 6px; width: 62px; height: 28px;') >= 0);
  test('round result row text vertically centered in 60px card', addRCss.indexOf('.result-symbol') >= 0 && addRCss.indexOf('top: 14px; width: 120px; height: 32px;') >= 0 && addRCss.indexOf('top: 16px; width: 104px; height: 28px;') >= 0 && addRCss.indexOf('top: 16px; width: 62px; height: 28px;') >= 0);
  const clickableControlChecks = [
    ['index/index.hml', '<stack class="status-button"'], ['index/index.hml', '<stack class="primary-button empty-add"'],
    ['detail/detail.hml', '<stack class="remove-button"'], ['index_r/index_r.hml', '<stack class="status-button"'],
    ['detail_r/detail_r.hml', '<stack class="remove-button"'], ['add/add.hml', '<stack class="search-button"'],
    ['add_r/add_r.hml', '<stack class="search-button"'], ['settings/settings.hml', '<stack class="keep-opt"'],
    ['settings_r/settings_r.hml', '<stack class="keep-opt"']
  ];
  test('no text-label control remains inside a div wrapper', clickableControlChecks.every(function (entry) {
    const html = fs.readFileSync(path.join(pagesRoot, entry[0]), 'utf8');
    return html.indexOf(entry[1]) >= 0 && html.indexOf('<div class="status-button"') < 0 &&
      html.indexOf('<div class="remove-button"') < 0 && html.indexOf('<div class="search-button"') < 0 &&
      html.indexOf('<div class="primary-button') < 0 && html.indexOf('<div class="keep-opt"') < 0;
  }));

  const compat = require('./check-lite-compat.js');
  test('compat checker flags regex literal', compat.scanText('var r = /x/g;').length > 0);
  test('compat checker allows division, strings and comments',
    compat.scanText("var a = b / c; var s = 'x/y'; // /re/\n/* /re/ */ var f = function (x) { return x; };").length === 0);
  const compatResult = compat.scanTargets([path.join(ROOT, 'entry', 'src', 'main', 'js', 'MainAbility')]);
  compatResult.issues.forEach(function (item) {
    console.error('  compat: ' + item.file + ':' + item.line + ':' + item.col + ' ' + item.message);
  });
  test('Lite JS compatibility: no regex literals / no ES6 syntax (' + compatResult.files.length + ' files)',
    compatResult.files.length > 0 && compatResult.issues.length === 0);

  Layout._reset();
  console.log('\n' + passed + ' passed, ' + failed + ' failed');
  process.exit(failed ? 1 : 0);
}






