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
equal('A-share name resolved from catalog', cnQuote.name, '贵州茅台');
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
equal('Shenzhen stock name resolved', multi[1].name, '平安银行');
equal('ChiNext stock price parsed', multi[2].price, 208.8);
const hkQuote = multi[3];
equal('HK price parsed', hkQuote.price, 349.4);
equal('HK name resolved from catalog', hkQuote.name, '腾讯控股');
equal('HK currency is HKD', hkQuote.currency, 'HKD');
equal('HK market detected', hkQuote.market, 'HK');
equal('HK market cap converted from yi to HKD', Math.round(hkQuote.marketCap), 3176241010000);
equal('HK 52w high parsed', hkQuote.yearHigh, 633.7);
equal('HK 52w low parsed', hkQuote.yearLow, 333);
equal('HK time display in Hong Kong time', Quote.quoteTime(hkQuote), '12-21 16:08 香港时间');
equal('HK amount display', Quote.amount(hkQuote.amount, Quote.currencyUnit(hkQuote.currency)), '82.26 亿港元');
equal('HK market cap display', Quote.marketCap(hkQuote.marketCap, Quote.currencyUnit(hkQuote.currency)), '3.18 万亿港元');
equal('HK second stock name resolved', multi[4].name, '阿里巴巴-W');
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

// ---- K 线：日K / 月K / 年K（真实腾讯 fqkline 样本） ----
equal('Kline CN day URL', Kline.request('600519', 'day').url,
  'https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=sh600519,day,,,60,qfq');
equal('Kline CN month URL', Kline.request('600519', 'month').url,
  'https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=sh600519,month,,,60,qfq');
equal('Kline HK day URL', Kline.request('700', 'day').url,
  'https://web.ifzq.gtimg.cn/appstock/app/hkfqkline/get?param=hk00700,day,,,60,qfq');
equal('Kline HK month URL', Kline.request('HK00700', 'month').url,
  'https://web.ifzq.gtimg.cn/appstock/app/hkfqkline/get?param=hk00700,month,,,60,qfq');
equal('Kline US day URL uses quote exchange suffix', Kline.request('NVDA', 'day', 'NVDA.OQ').url,
  'https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=usNVDA.OQ,day,,,60,qfq');
equal('Kline US month URL uses quote exchange suffix', Kline.request('NVDA', 'month', 'NVDA.OQ').url,
  'https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=usNVDA.OQ,month,,,60,qfq');
equal('Kline US year requests 240 monthly bars', Kline.request('NVDA', 'year', 'NVDA.OQ').url,
  'https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=usNVDA.OQ,month,,,240,qfq');
equal('Kline US fallback suffix when quote code missing', Kline.request('NVDA', 'day').url,
  'https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=usNVDA.OQ,day,,,60,qfq');
equal('Kline US alternate NYSE URL prepared', Kline.request('BABA', 'day').altUrl,
  'https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=usBABA.N,day,,,60,qfq');
equal('Kline year period metadata', Kline.request('600519', 'year').period, 'year');
equal('Kline year request period is month', Kline.request('600519', 'year').requestPeriod, 'month');
test('Kline explicit US exchange code leaves no alt URL', Kline.request('BABA', 'day', 'BABA.N').altUrl === '');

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

// ---- 屏幕形态与圆屏缩放 ----
const fitInfo = Layout.classify({ windowWidth: 408, windowHeight: 480, screenShape: 'rect', model: 'FIT 5 Pro' });
test('classify FIT as rect', fitInfo.round === false && fitInfo.w === 408 && fitInfo.h === 480);
const round466Info = Layout.classify({ windowWidth: 466, windowHeight: 466, screenShape: 'circle', model: 'GT 6' });
test('classify 466x466 as round', round466Info.round === true && round466Info.w === 466 && round466Info.h === 466);
const round454Info = Layout.classify({ windowWidth: 454, windowHeight: 454, screenShape: 'rect', model: 'GT 2 Pro' });
test('1:1 dimensions beat misleading rect shape', round454Info.round === true && round454Info.w === 454 && round454Info.h === 454);
const round390Info = Layout.classify({ windowWidth: 390, windowHeight: 390, model: 'GT 2 42mm' });
test('classify 390x390 unknown shape as round', round390Info.round === true && round390Info.w === 390 && round390Info.h === 390);
const gtNoSize = Layout.classify({ model: 'HUAWEI WATCH GT 7' });
test('GT model fallback defaults to 466 round', gtNoSize.round === true && gtNoSize.w === 466 && gtNoSize.h === 466);
const circleNoSize = Layout.classify({ screenShape: 'circle' });
test('circle shape fallback defaults to 466', circleNoSize.round === true && circleNoSize.w === 466);
const unknownInfo = Layout.classify(null);
test('missing info falls back to FIT', unknownInfo.round === false && unknownInfo.w === 408 && unknownInfo.h === 480);

const fitGeo = Layout.geometry(null);
test('FIT geometry keeps v1.0.5 key positions', fitGeo.w === 408 && fitGeo.h === 480 &&
  fitGeo.listX === 16 && fitGeo.listY === 104 && fitGeo.listW === 376 && fitGeo.listH === 376 &&
  fitGeo.chartBoxX === 28 && fitGeo.chartBoxY === 268 && fitGeo.chartBoxW === 352 && fitGeo.chartBoxH === 106 &&
  fitGeo.navX === 21 && fitGeo.periodX === 28 && fitGeo.periodY === 220 && fitGeo.periodW === 352 &&
  fitGeo.homeTitleAlign === 'left' && fitGeo.tabW === 85);
const roundGeo466 = Layout.geometry(round466Info);
test('466 round geometry safe areas', roundGeo466.w === 466 && roundGeo466.h === 466 &&
  roundGeo466.listX === 63 && roundGeo466.listW === 340 && roundGeo466.listY === 94 && roundGeo466.listH === 214 &&
  roundGeo466.navX === 96 && roundGeo466.navY === 56 && roundGeo466.navW === 68 &&
  roundGeo466.chartBoxX === 73 && roundGeo466.chartBoxY === 270 && roundGeo466.chartBoxW === 320 &&
  roundGeo466.homeTitleAlign === 'center' && roundGeo466.tabW === 77);
test('466 round pager dots centered', roundGeo466.pager0X === 194 && roundGeo466.pager1X === 220 && roundGeo466.pager2X === 246);
test('466 period tabs fill row', roundGeo466.tabW * 4 + 12 === roundGeo466.periodW);
const roundGeo454 = Layout.geometry(round454Info);
test('454 scales geometry proportionally', roundGeo454.w === 454 && roundGeo454.h === 454 &&
  roundGeo454.chartBoxX === 71 && roundGeo454.chartBoxW === 312 &&
  roundGeo454.tabW * 4 + 12 === roundGeo454.periodW);
const roundGeo390 = Layout.geometry(round390Info);
test('390 scales geometry proportionally', roundGeo390.w === 390 && roundGeo390.h === 390 &&
  roundGeo390.listX === 53 && roundGeo390.listW === 285 && roundGeo390.chartBoxX === 61 &&
  roundGeo390.chartBoxY === 226 && roundGeo390.chartBoxW === 268 && roundGeo390.tabW === 64 &&
  roundGeo390.tabW * 4 + 12 === roundGeo390.periodW);
test('390 pager dots centered', roundGeo390.pager0X === 156 && roundGeo390.pager1X === 182 && roundGeo390.pager2X === 208);
test('round font sizes stay readable', roundGeo390.detailPriceFs >= 40 && roundGeo390.declFs >= 12 && roundGeo390.statusFs >= 15);
test('FIT geometry has no stale round fields leaking', fitGeo.shape === 'rect' && fitGeo.round === false);
const fitStyles = Layout.styles(fitGeo);
test('style map converts geometry lengths to px strings', fitStyles.listX === '16px' &&
  fitStyles.chartBoxW === '352px' && fitStyles.chartBoxH === '106px' &&
  fitStyles.homeTitleAlign === 'left' && fitStyles.homeTitleFs === '38px');
const roundStyles390 = Layout.styles(roundGeo390);
test('round style map carries scaled px strings', roundStyles390.chartBoxX === '61px' &&
  roundStyles390.chartBoxW === '268px' && roundStyles390.homeTitleAlign === 'center' &&
  roundStyles390.w === '390px' && roundStyles390.h === '390px');

Layout._reset();
let detectedProfile = null;
deviceHandler = function (options) {
  options.success({ windowWidth: 466, windowHeight: 466, screenShape: 'circle', model: 'GT 6', apiVersion: 23 });
};
Layout.init(function (profile) { detectedProfile = profile; });
test('Layout.init detects round device via device.getInfo', !!detectedProfile && detectedProfile.round === true &&
  detectedProfile.w === 466 && Layout.isRound() === true);
Layout._reset();
let fallbackProfile = null;
deviceHandler = function (options) { options.fail(); };
Layout.init(function (profile) { fallbackProfile = profile; });
test('Layout.init falls back to FIT on getInfo failure', !!fallbackProfile && fallbackProfile.round === false &&
  fallbackProfile.w === 408 && fallbackProfile.h === 480 && Layout.isRound() === false);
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
          Store.saveSymbols([], function () {
            Store.load(function (empty) {
              equal('empty watchlist persists', empty.symbols.length, 0);
              Screen.apply(true);
              test('screen keep-on forwards to brightness', brightnessMock.keep === true);
              Screen.apply(false);
              test('screen keep-off forwards to brightness', brightnessMock.keep === false);
              runNetworkTests();
            });
          });
        });
      });
    });
  });
});

function runNetworkTests() {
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
  equal('single Lite page', config.module.js[0].pages.join(','), 'pages/index/index');
  equal('upgrade version code', config.app.version.code, 1008);
  equal('upgrade version name', config.app.version.name, '1.0.8');
  equal('distroFilter rolled back to known-good FIT shape', config.module.distroFilter.screenShape.value.join(','), 'rect');
  equal('distroFilter rolled back to known-good FIT resolution', config.module.distroFilter.screenWindow.value.join(','),
    '408*480');
  const app = fs.readFileSync(path.join(ROOT, 'AppScope/app.json5'), 'utf8');
  test('bundle name consistent', app.indexOf('com.liteharmony.stocks') >= 0 && config.app.bundleName === 'com.liteharmony.stocks');
  test('vendor renamed to liteharmony', app.indexOf('"vendor": "liteharmony"') >= 0 && config.app.vendor === 'liteharmony');
  test('AppScope version upgraded consistently', app.indexOf('"versionCode": 1008') >= 0 && app.indexOf('"versionName": "1.0.8"') >= 0);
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
  const pageSource = fs.readFileSync(path.join(ROOT, 'entry/src/main/js/MainAbility/pages/index/index.js'), 'utf8');
  test('no unavailable system prompt', pageSource.indexOf('@system.prompt') < 0);
  test('no unavailable background notification', pageSource.indexOf('@system.notification') < 0);
  test('front refresh interval defined', pageSource.indexOf('REFRESH_MS = 15000') >= 0);
  const pageCss = fs.readFileSync(path.join(ROOT, 'entry/src/main/js/MainAbility/pages/index/index.css'), 'utf8');
  test('all 40px icons explicitly centered in 70px discs', pageCss.indexOf('.corner-icon { left: 15px; top: 15px;') >= 0 && pageCss.indexOf('.nav-icon { left: 15px; top: 15px;') >= 0);
  test('pager dots use computed center offsets', pageSource.indexOf('dot0Left: 4') >= 0 && pageSource.indexOf('dot1Left: 9') >= 0);
  test('page source shows 轻鸿股票 v1.0.8 version text', pageSource.indexOf('轻鸿股票 v1.0.8 (1008)') >= 0 && pageSource.indexOf('腕上行情') < 0);
  const pageHml = fs.readFileSync(path.join(ROOT, 'entry/src/main/js/MainAbility/pages/index/index.hml'), 'utf8');
  test('home header renamed to 轻鸿股票', pageHml.indexOf('class="home-title"') >= 0 && pageHml.indexOf('>轻鸿股票</text>') >= 0 && pageHml.indexOf('腕上行情') < 0);
  test('settings shows author 豚鼠', pageHml.indexOf('作者：豚鼠') >= 0 && pageCss.indexOf('.author-line') >= 0);
  test('add-stock input is mounted from first frame via show (not elif)',
    pageHml.indexOf('class="view" show="{{showAdd}}"') >= 0 && pageHml.indexOf('elif="{{showAdd}}"') < 0);
  test('add-stock input has no responsive value binding',
    pageHml.indexOf('class="add-input"') >= 0 && pageHml.indexOf('value="{{') < 0);
  test('settings branch is explicit elif showSettings', pageHml.indexOf('elif="{{showSettings}}"') >= 0);
  test('home bottom shader image present', pageHml.indexOf('/common/shader.png') >= 0);
  test('settings shows keep-on, version and data source declaration',
    pageHml.indexOf('屏幕常亮') >= 0 && pageHml.indexOf('onKeep(true)') >= 0 && pageHml.indexOf('onKeep(false)') >= 0 &&
    pageHml.indexOf('{{versionText}}') >= 0 && pageHml.indexOf('腾讯财经') >= 0 &&
    pageHml.indexOf('数据可能有延迟') >= 0 && pageHml.indexOf('不构成任何投资建议') >= 0);
  test('home list reserves tail spacer so last row clears shader', pageHml.indexOf('list-tail-item') >= 0);
  const shaderFile = path.join(ROOT, 'entry/src/main/js/MainAbility/common/shader.png');
  test('shader.png exists and is 408x48', fs.existsSync(shaderFile) && pngSize(shaderFile)[0] === 408 && pngSize(shaderFile)[1] === 48);
  test('status line pinned near bottom (top 402), shader fade above solid bottom bar (348/396)',
    pageCss.indexOf('top: 402px') >= 0 && pageCss.indexOf('top: 348px') >= 0 && pageCss.indexOf('top: 396px') >= 0 && pageCss.indexOf('.bottom-bar') >= 0);
  test('home has bottom bar layer behind status and settings buttons', pageHml.indexOf('class="bottom-bar"') >= 0);
  test('settings card exposes keep-on row and declaration lines',
    pageCss.indexOf('.keep-row') >= 0 && pageCss.indexOf('.version-line') >= 0 && pageCss.indexOf('.decl-line') >= 0);
  test('dark theme card panels present', pageCss.indexOf('.stock-card') >= 0 && pageCss.indexOf('background-color: #141416') >= 0 && pageCss.indexOf('background-color: #000000') >= 0);

  // ---- v1.0.6：K 线周期切换 + 蜡烛图 + GT 圆屏缩放 ----
  test('detail page has four period tabs', pageHml.indexOf('for="{{(index, tab) in periodTabs}}"') >= 0 &&
    pageHml.indexOf('onclick="onPeriodTab(index)"') >= 0 && pageHml.indexOf('>{{tab.label}}</text>') >= 0 &&
    pageSource.indexOf("label: '分时'") >= 0 && pageSource.indexOf("label: '日K'") >= 0 &&
    pageSource.indexOf("label: '月K'") >= 0 && pageSource.indexOf("label: '年K'") >= 0);
  test('detail page renders candle wick and body via for block',
    pageHml.indexOf('class="k-chart"') >= 0 && pageHml.indexOf('for="{{(index, c) in kCandles}}"') >= 0 &&
    pageHml.indexOf('class="k-wick"') >= 0 && pageHml.indexOf('class="k-body"') >= 0 &&
    pageHml.indexOf('class="k-date k-date-left"') >= 0 && pageHml.indexOf('class="k-date k-date-right"') >= 0);
  test('detail page keeps native line chart for minute view',
    pageHml.indexOf('class="line-chart"') >= 0 && pageHml.indexOf('if="{{hasChart}}"') >= 0);
  test('detail layout uses geometry bindings for FIT/GT scaling',
    pageHml.indexOf('style="width: {{g.viewW}}; height: {{g.viewH}};"') >= 0 &&
    pageHml.indexOf('left: {{g.chartBoxX}}; top: {{g.chartBoxY}}; width: {{g.chartBoxW}}; height: {{g.chartBoxH}};') >= 0 &&
    pageHml.indexOf('left: {{g.periodX}}; top: {{g.periodY}}; width: {{g.periodW}}; height: {{g.periodH}};') >= 0 &&
    pageHml.indexOf('style="left: {{g.homeTitleX}}; top: {{g.homeTitleY}};') >= 0 &&
    pageHml.indexOf('text-align: {{g.homeTitleAlign}};') >= 0);
  test('settings and add views also use geometry bindings',
    pageHml.indexOf('left: {{g.schemeX}}; top: {{g.schemeRedY}};') >= 0 &&
    pageHml.indexOf('left: {{g.keepX}}; top: {{g.keepY}};') >= 0 &&
    pageHml.indexOf('left: {{g.addInputX}}; top: {{g.addInputY}};') >= 0 &&
    pageHml.indexOf('left: {{g.addListX}}; top: {{g.addListY}};') >= 0);
  test('geometry bindings are pre-united px strings (no g.*}}px overhead)',
    pageHml.indexOf('{{g.homeTitleX}}px') < 0 && pageHml.indexOf('{{g.chartBoxX}}px') < 0 &&
    pageHml.indexOf('{{g.viewW}}px') < 0 && pageSource.indexOf('Layout.styles(') >= 0);
  test('CSS defines period tabs and candle primitives',
    pageCss.indexOf('.period-row') >= 0 && pageCss.indexOf('.period-tab') >= 0 &&
    pageCss.indexOf('.period-text') >= 0 && pageCss.indexOf('.k-chart') >= 0 &&
    pageCss.indexOf('.k-wick') >= 0 && pageCss.indexOf('.k-body') >= 0 && pageCss.indexOf('.k-date') >= 0);
  test('page imports Kline and Layout modules',
    pageSource.indexOf("common/kline.js") >= 0 && pageSource.indexOf("common/layout.js") >= 0);

  const Page = load(path.join(ROOT, 'entry/src/main/js/MainAbility/pages/index/index.js'));
  const vm = Object.assign({}, Page, Page.data);
  vm._quotes = { NVDA: quotes[0] };
  vm._charts = {};
  vm._missing = {};
  vm.symbols = ['NVDA'];
  vm.selected = 'NVDA';
  vm.redUp = true;
  vm.rebuildRows();
  equal('page applies red-up to rising quote', vm.rows[0].changeColor, '#FF4245');
  vm.redUp = false;
  vm.rebuildRows();
  equal('page applies green-up to rising quote', vm.rows[0].changeColor, '#30D158');
  vm.redUp = true;
  vm.symbols = ['NVDA', 'AAPL', 'TSLA', 'MSFT', 'GOOGL', 'AMD'];
  vm.addSymbol('AVGO');
  equal('six stock limit enforced', vm.addMessage, '最多订阅 6 只股票');
  vm.symbols = ['NVDA'];
  vm.addSymbol('NVDA');
  equal('duplicate subscription blocked', vm.addMessage, 'NVDA 已在自选股中');
  vm.updateDots(1);
  equal('inactive first pager dot centered', vm.dot0Left, 9);
  equal('active second pager dot centered', vm.dot1Left, 4);

  // ---- v1.0.4：设置 / 常亮 / 添加股票搜索流程 ----
  vm.symbols = ['NVDA'];
  vm.view = 'home';
  vm._active = false;
  if (typeof vm.applyCrown !== 'function') { vm.applyCrown = function () {}; }
  vm.onSettings();
  test('settings view opens and highlights keep-on default', vm.showSettings === true && vm.showHome === false && vm.view === 'settings' && vm.kOnBg === '#0091FF');
  vm.onKeep(false);
  equal('keep-on switched off persists to storage', storageData.ws_keep_on, '0');
  test('keep-off applied to system brightness', brightnessMock.keep === false);
  equal('keep-off updates option colors', vm.kOnBg + '/' + vm.kOffBg, '#1C1C1E/#0091FF');
  equal('keep-off UI state stored in data', vm.keepOn, false);
  vm.onKeep(true);
  equal('keep-on switched on persists to storage', storageData.ws_keep_on, '1');
  test('keep-on reapplied to system brightness', brightnessMock.keep === true);
  vm.setView('home');

  vm.onAddView();
  test('add view opens with first-frame show flags synced',
    vm.showAdd === true && vm.showHome === false && vm.showSettings === false && vm.view === 'add');
  test('add view initially lists hot picks from all markets',
    vm.addResults.length > 0 && vm.addResults.some(function (row) { return row.symbol.indexOf('HK') === 0; }) &&
    vm.addResults.some(function (row) { return row.symbol.indexOf('SH') === 0 || row.symbol.indexOf('SZ') === 0; }) &&
    vm.addResults.some(function (row) { return row.symbol === 'MSFT'; }));
  equal('add view hint mentions search by code or english', vm.addMessage, '热门推荐 · 可搜代码或英文名');

  vm._query = '600519';
  vm.onSearch();
  equal('search by A-share code finds row', vm.addResults[0].symbol, 'SH600519');
  equal('search result shows chinese name', vm.addResults[0].name, '贵州茅台');
  equal('search result add badge', vm.addResults[0].badge, '添加');
  vm._query = '腾讯';
  vm.onSearch();
  equal('search by chinese name finds HK row', vm.addResults[0].symbol, 'HK00700');
  vm._query = 'nvda';
  vm.onSearch();
  equal('search by US code finds subscribed row', vm.addResults[0].symbol, 'NVDA');
  equal('subscribed row marked already-added', vm.addResults[0].badge, '已添加');
  vm._query = 'zzzz';
  vm.onSearch();
  equal('unknown valid ticker offers direct add', vm.addResults[0].symbol, 'ZZZZ');
  equal('direct-add row hint name', vm.addResults[0].name, '按代码直接添加');
  vm._query = '??';
  vm.onSearch();
  test('invalid query clears result list with error message', vm.hasAddResults === false && vm.addMessage.indexOf('没有匹配') === 0);

  vm._query = '700';
  vm.onSearch();
  equal('numeric HK code search maps to HK00700', vm.addResults[0].symbol, 'HK00700');
  vm.refreshHome = function () {};
  vm.onAddResult(0);
  equal('tapping search result adds symbol', vm.symbols.join(','), 'NVDA,HK00700');
  test('tapping search result returns to home view', vm.view === 'home' && vm.showHome === true && vm.showAdd === false);
  test('added HK row accepted with catalog name', vm.rows.length === 2 && vm.rows[1].name === '腾讯控股');

  equal('search trims blanks', Quote.normalizeSymbol('  sh600519 '), 'SH600519');

  equal('symbol trims leading/trailing blanks', Quote.normalizeSymbol('  nvda\t'), 'NVDA');
  equal('symbol trims full-width and nbsp blanks', Quote.normalizeSymbol('\u3000nvda\u00a0'), 'NVDA');
  equal('all-blank symbol rejected', Quote.normalizeSymbol(' \t\u3000 '), '');

  // ---- v1.0.6：详情周期切换 / K 线渲染 / 配色重算 / 失败提示 ----
  Net.cancel();
  const issued = [];
  fetchHandler = function (options) { issued.push(options); };
  vm._klines = {};
  vm._geo = fitGeo;
  vm.g = fitStyles;
  vm._charts = { NVDA: { data: Quote.makeChart(minute.prices, 32).data } };
  vm._quotes = { NVDA: Object.assign({}, quotes[0]), AAPL: Object.assign({}, quotes[1]) };
  vm.symbols = ['NVDA', 'AAPL'];
  vm.selected = 'NVDA';
  vm.redUp = true;
  vm.view = 'detail';
  vm.showDetail = true;
  vm.showHome = false;
  vm.applyPeriodUI('day');
  vm.updateDetail('NVDA');
  test('detail starts on day K with cached minute chart hidden',
    vm.hasChart === false && vm.showCandleChart === false && vm.showChartMessage === true &&
    vm.chartMessage === '正在加载日K…' && vm.pDayBg === '#0091FF' && vm.pMinuteBg === '#141416');

  vm.onPeriod('minute');
  equal('period switch requests minute endpoint', issued.length, 1);
  test('minute URL requested after switching to 分时',
    issued[0].url === Quote.minuteUrl('NVDA'));
  test('switching to minute shows cached minute chart',
    vm.period === 'minute' && vm.pMinuteBg === '#0091FF' && vm.pDayBg === '#141416' &&
    vm.hasChart === true && vm.showCandleChart === false && vm.showChartMessage === false);
  issued[0].success({ code: 200, data: minuteText });
  test('minute response refreshes quote and line chart',
    vm.hasChart === true && vm.hasChart && vm.priceText === '141.22');

  vm.onPeriod('day');
  equal('day K request issued after minute', issued.length, 2);
  test('day K URL requests 60 daily bars with quote suffix',
    issued[1].url === 'https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=usNVDA.OQ,day,,,60,qfq');
  test('day K loading message shown before response',
    vm.period === 'day' && vm.showCandleChart === false && vm.chartMessage === '正在加载日K…');
  issued[1].success({ code: 200, data: nvdaKDayText });
  test('day K response stores bars and renders candles',
    !!vm._klines.NVDA.day && vm._klines.NVDA.day.bars.length >= 30 &&
    vm.showCandleChart === true && vm.hasChart === false && vm.showChartMessage === false &&
    vm.kCandles.length === 24 && vm.kEndText === '26-12-22' && vm.kStartText.length === 8);
  equal('day K also updates price header', vm.priceText, '134.93');
  equal('day K rising last candle uses red-up', vm.kCandles[23].color, '#FF4245');
  test('day K candles stay inside FIT chart box', vm.kCandles.every(function (c) {
    return c.wickX >= 0 && c.wickX + c.wickW <= fitGeo.chartBoxW &&
      c.wickTop >= 0 && c.wickTop + c.wickH <= fitGeo.chartPlotH &&
      c.bodyX >= 0 && c.bodyX + c.bodyW <= fitGeo.chartBoxW &&
      c.bodyTop >= 0 && c.bodyTop + c.bodyH <= fitGeo.chartPlotH;
  }));

  vm.onPeriod('month');
  equal('month K request issued', issued.length, 3);
  test('month K URL requests monthly bars',
    issued[2].url === 'https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=usNVDA.OQ,month,,,60,qfq');
  test('month K loading message shown before response',
    vm.pMonthBg === '#0091FF' && vm.pDayBg === '#141416' && vm.chartMessage === '正在加载月K…');
  issued[2].success({ code: 200, data: nvdaKMonthText });
  test('month K response renders 24 monthly candles',
    !!vm._klines.NVDA.month && vm._klines.NVDA.month.bars.length === 60 &&
    vm.showCandleChart === true && vm.kCandles.length === 24 && vm.kEndText === '26-12-22');

  vm.onPeriod('year');
  equal('year K request issued', issued.length, 4);
  test('year K URL requests 240 monthly bars for aggregation',
    issued[3].url === 'https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=usNVDA.OQ,month,,,240,qfq');
  issued[3].success({ code: 200, data: nvdaKMonthText });
  test('year K aggregates 5 years and renders 5 candles',
    !!vm._klines.NVDA.year && vm._klines.NVDA.year.bars.length === 5 &&
    vm.showCandleChart === true && vm.kCandles.length === 5 &&
    vm.kStartText === '2022' && vm.kEndText === '2026' && vm.pYearBg === '#0091FF');

  vm._active = true;
  vm._initialized = true;
  const issuedBeforeAuto = issued.length;
  vm.period = 'year';
  vm.refresh();
  equal('year K skips 15s auto polling', issued.length, issuedBeforeAuto);
  vm._active = false;
  vm._initialized = false;

  const originalRefreshDetail = vm.refreshDetail;
  let reopenCalls = 0;
  vm.refreshDetail = function () { reopenCalls += 1; };
  Net.cancel();
  vm.period = 'year';
  vm.applyPeriodUI('year');
  vm.onOpen(0);
  test('opening detail resets period to day K',
    vm.view === 'detail' && vm.period === 'day' && vm.pDayBg === '#0091FF' &&
    vm.pYearBg === '#141416' && vm.showCandleChart === true && vm.kCandles.length === 24 && reopenCalls === 1);
  vm.refreshDetail = originalRefreshDetail;

  vm.onScheme(false);
  test('green-up scheme recolors rising K candle immediately',
    vm.redUp === false && vm.kCandles[23].color === '#30D158');
  vm.onScheme(true);
  equal('red-up scheme restores K candle color', vm.kCandles[23].color, '#FF4245');

  vm._geo = roundGeo466;
  vm.g = Layout.styles(roundGeo466);
  vm.period = 'day';
  vm.updateDetail('NVDA');
  test('466 round geometry rebuilds candles inside 320x84 plot', vm.showCandleChart === true &&
    vm.kCandles.length === 24 && vm.kCandles.every(function (c) {
      return c.wickX >= 0 && c.wickX + c.wickW <= 320 && c.wickTop >= 0 && c.wickTop + c.wickH <= 84 &&
        c.bodyX >= 0 && c.bodyX + c.bodyW <= 320 && c.bodyTop >= 0 && c.bodyTop + c.bodyH <= 84;
    }));
  vm._geo = roundGeo390;
  vm.g = roundStyles390;
  vm.updateDetail('NVDA');
  test('390 round geometry rebuilds candles inside scaled plot', vm.kCandles.length === 24 &&
    vm.kCandles.every(function (c) {
      return c.wickX >= 0 && c.wickX + c.wickW <= roundGeo390.chartBoxW &&
        c.wickTop >= 0 && c.wickTop + c.wickH <= roundGeo390.chartPlotH &&
        c.bodyX >= 0 && c.bodyX + c.bodyW <= roundGeo390.chartBoxW &&
        c.bodyTop >= 0 && c.bodyTop + c.bodyH <= roundGeo390.chartPlotH;
    }));
  vm._geo = fitGeo;
  vm.g = fitStyles;

  delete vm._geo;
  vm.g = Layout.styles(roundGeo390);
  vm.period = 'day';
  vm.updateDetail('NVDA');
  test('without runtime _geo, detail candles derive plot size from g strings', vm.showCandleChart === true &&
    vm.kCandles.length === 24 && vm.kCandles.every(function (c) {
      return c.wickX >= 0 && c.wickX + c.wickW <= roundGeo390.chartBoxW &&
        c.bodyTop >= 0 && c.bodyTop + c.bodyH <= roundGeo390.chartPlotH;
    }));
  vm.syncIndicatorRows();
  test('detail indicator rows are prebuilt with g-scaled top strings',
    vm.indicatorRows.length === 6 && vm.extraRows.length === 4 &&
    vm.indicatorRows[1].top === roundStyles390.m2Y && vm.extraRows[3].top === roundStyles390.more4Y);
  vm.g = fitStyles;
  test('render gate keeps first frame unmounted until device geometry is known',
    pageSource.indexOf('ready: false') >= 0 && pageSource.indexOf('that.ready = true') >= 0 &&
    pageHml.indexOf('class="stage" if="{{ready}}"') >= 0);
  test('detail page content is conditionally mounted per swiper page',
    pageHml.indexOf('if="{{detailPage === 0}}"') >= 0 && pageHml.indexOf('if="{{detailPage === 1}}"') >= 0 &&
    pageHml.indexOf('if="{{detailPage === 2}}"') >= 0);
  test('home list item height is not pinned by CSS (round scaling must control row stride)',
    !/\.stock-item\s*\{[^}]*height\s*:\s*112px/.test(pageCss));

  Net.cancel();
  vm.selected = 'AAPL';
  vm.period = 'month';
  vm.applyPeriodUI('month');
  delete vm._klines.AAPL;
  vm.updateDetail('AAPL');
  const issuedBeforeFail = issued.length;
  vm.refreshDetail();
  equal('failed month K request issued', issued.length, issuedBeforeFail + 1);
  test('AAPL month K uses its own quote exchange suffix',
    issued[issued.length - 1].url.indexOf('param=usAAPL.OQ,month,,,60,qfq') >= 0);
  issued[issued.length - 1].fail({}, -1);
  test('month K failure keeps quote and shows period error',
    vm.sourceText.indexOf('刷新失败 · 保留') === 0 && vm.showChartMessage === true &&
    vm.chartMessage === '月K获取失败 · 自动重试');

  Net.cancel();
  delete vm._quotes.BABA;
  delete vm._klines.BABA;
  vm.selected = 'BABA';
  vm.period = 'day';
  vm.applyPeriodUI('day');
  vm.updateDetail('BABA');
  const issuedBeforeAlt = issued.length;
  vm.refreshDetail();
  equal('US day K without quote code tries default suffix first', issued.length, issuedBeforeAlt + 1);
  test('US fallback primary URL uses .OQ', issued[issued.length - 1].url.indexOf('param=usBABA.OQ,day,,,60,qfq') >= 0);
  issued[issued.length - 1].success({ code: 200, data: '{"code":0,"data":{}}' });
  equal('empty primary payload triggers NYSE alternate', issued.length, issuedBeforeAlt + 2);
  test('US fallback alternate URL uses .N', issued[issued.length - 1].url.indexOf('param=usBABA.N,day,,,60,qfq') >= 0);
  issued[issued.length - 1].fail({}, -1);
  test('alternate failure surfaces day K error', vm.showChartMessage === true &&
    vm.chartMessage === '日K获取失败 · 自动重试');
  Net.cancel();

  // ---- v1.0.7：周期胶囊文字居中 / 详细看图模式 / 缩放翻看控件 ----
  const v107PeriodCss = pageCss.slice(pageCss.indexOf('.period-tab {'), pageCss.indexOf('}', pageCss.indexOf('.period-tab {')));
  test('period tabs are stacks with explicit centered text box',
    pageHml.indexOf('<stack class="period-tab" for="{{(index, tab) in periodTabs}}"') >= 0 &&
    pageHml.indexOf('top: {{g.tabTextTop}}; width: {{g.tabW}}; height: {{g.tabTextH}}; font-size: {{g.tabFs}}; line-height: {{g.tabLh}};') >= 0 &&
    pageHml.indexOf('onclick="onPeriodTab(index)"') >= 0 && pageHml.indexOf('<div class="period-tab"') < 0 &&
    v107PeriodCss.indexOf('justify-content') < 0 && pageCss.indexOf('.period-text') >= 0);
  test('period text box is geometrically centered in FIT and round tabs',
    fitGeo.tabTextTop * 2 + fitGeo.tabTextH === fitGeo.tabH && fitGeo.tabLh === fitGeo.tabTextH &&
    roundGeo466.tabTextTop * 2 + roundGeo466.tabTextH === roundGeo466.tabH &&
    Math.abs(roundGeo390.tabTextTop * 2 + roundGeo390.tabTextH - roundGeo390.tabH) <= 1 &&
    roundGeo390.tabTextTop === 4);
  test('FIT full chart geometry fits text-safe column and bottom safe line',
    fitGeo.fullChartY === 96 && fitGeo.fullChartH === 200 && fitGeo.fullPlotW === 294 && fitGeo.fullPlotH === 200 &&
    fitGeo.fullAxisX === 298 && fitGeo.fullAxisW === 54 && fitGeo.fullPeriodY === 364 &&
    fitGeo.fullDateY + fitGeo.kDateH <= fitGeo.fullInfo1Y &&
    fitGeo.fullInfo2Y + fitGeo.fullInfoH <= fitGeo.fullPeriodY &&
    fitGeo.ctrlY === 410 && fitGeo.ctrlY + fitGeo.ctrlH <= 455 && fitGeo.ctrlBtnW === 82 && fitGeo.ctrlBtnH === 44);
  test('466 round full chart geometry matches circle safe area',
    roundGeo466.chartBoxX === 73 && roundGeo466.fullChartY === 126 && roundGeo466.chartBoxW === 320 &&
    roundGeo466.fullChartH === 158 && roundGeo466.fullPlotW === 268 && roundGeo466.fullAxisX === 272 &&
    roundGeo466.fullPeriodY === 346 && roundGeo466.ctrlX === 111 && roundGeo466.ctrlY === 388 &&
    roundGeo466.ctrlBtnW === 52 && roundGeo466.ctrlH === 36);
  test('390 round full chart scales from 466 baseline',
    roundGeo390.fullChartY === Math.round(126 * 390 / 466) &&
    roundGeo390.fullPlotW === Math.round(268 * 390 / 466) &&
    roundGeo390.fullPeriodY === Math.round(346 * 390 / 466) &&
    roundGeo390.ctrlY === Math.round(388 * 390 / 466));
  test('full chart HML wires chart tap, overlay, axis/info loops and control buttons',
    pageHml.indexOf('class="full-chart" if="{{showChart}}"') >= 0 &&
    pageHml.indexOf('onclick="onOpenFullChart"') >= 0 &&
    pageHml.indexOf('for="{{(index, c) in fullCandles}}"') >= 0 &&
    pageHml.indexOf('for="{{(index, row) in fullAxisRows}}"') >= 0 &&
    pageHml.indexOf('for="{{(index, row) in fullInfoRows}}"') >= 0 &&
    pageHml.indexOf('for="{{(index, btn) in ctrlButtons}}"') >= 0 &&
    pageHml.indexOf('onclick="onCtrl(index)"') >= 0 &&
    pageSource.indexOf('onCloseChart()') >= 0 &&
    pageHml.indexOf('class="detail-swiper" if="{{!showChart}}"') >= 0 &&
    pageCss.indexOf('.full-chart {') >= 0 && pageCss.indexOf('.ctrl-btn:active') >= 0);

  equal('day/month zoom levels capped for 512KB Lite heap',
    Kline.zoomLevels('day').join(',') + '|' + Kline.zoomLevels('month').join(','), '6,10,16,20|6,10,16,20');
  equal('year zoom levels capped at 10', Kline.zoomLevels('year').join(','), '4,6,8,10');
  equal('default day zoom picks 16 bars for 40-bar data', Kline.defaultZoomIndex('day', 40), 2);
  equal('default day zoom shows all 12 bars when data short', Kline.defaultZoomIndex('day', 12), 2);
  equal('default year zoom shows all 5 years', Kline.defaultZoomIndex('year', 5), 1);
  equal('default year zoom picks 8 years for 10-year data', Kline.defaultZoomIndex('year', 10), 2);
  const v107WinEnd = Kline.windowBars(nvdaKDay.bars, 16, 0);
  test('windowBars takes latest bars by default',
    v107WinEnd.total === 40 && v107WinEnd.visible === 16 && v107WinEnd.start === 24 && v107WinEnd.end === 40 &&
    v107WinEnd.offset === 0 && v107WinEnd.bars[0].date === nvdaKDay.bars[24].date &&
    v107WinEnd.bars[15].date === nvdaKDay.bars[39].date);
  const v107WinPan = Kline.windowBars(nvdaKDay.bars, 16, 8);
  test('windowBars pans older by offset',
    v107WinPan.start === 16 && v107WinPan.end === 32 && v107WinPan.offset === 8 &&
    v107WinPan.bars[0].date === nvdaKDay.bars[16].date);
  const v107WinClamp = Kline.windowBars(nvdaKDay.bars, 16, 999);
  test('windowBars clamps offset at oldest start', v107WinClamp.start === 0 && v107WinClamp.end === 16 && v107WinClamp.offset === 24);
  const v107WinEmpty = Kline.windowBars([], 16, 0);
  test('windowBars handles empty arrays', v107WinEmpty.total === 0 && v107WinEmpty.bars.length === 0 && v107WinEmpty.visible === 0);
  equal('axisPrice keeps 2 decimals below 1000', Kline.axisPrice(159.98), '159.98');
  equal('axisPrice uses 1 decimal above 1000', Kline.axisPrice(1535.84), '1535.8');
  equal('axisPrice abbreviates 10000+ as k', Kline.axisPrice(20000), '20.0k');
  equal('axisPrice rejects invalid values', Kline.axisPrice(null), '');
  equal('volumeShort uses 亿 for large volumes', Kline.volumeShort(206977735), '2.07亿');
  equal('volumeShort uses 万 for mid volumes', Kline.volumeShort(3046100), '304.61万');
  equal('volumeShort drops 万 below 10000', Kline.volumeShort(8500), '8500');
  equal('volumeShort shows dash for missing volume', Kline.volumeShort(0), '—');

  Net.cancel();
  const v107MonthBars = Kline.parse(nvdaKMonthText, 'NVDA', 'month', 'NVDA.OQ').bars;
  vm._quotes = { NVDA: Object.assign({}, quotes[0]) };
  vm._klines = {
    NVDA: {
      day: { bars: nvdaKDay.bars },
      month: { bars: v107MonthBars },
      year: { bars: nvdaKYear.bars }
    }
  };
  vm._charts = { NVDA: { data: Quote.makeChart(minute.prices, 32).data } };
  vm.symbols = ['NVDA'];
  vm.selected = 'NVDA';
  vm.redUp = true;
  vm.view = 'detail';
  vm.showDetail = true;
  vm.showHome = false;
  vm.showChart = false;
  vm._chartLevel = -1;
  vm._chartEnd = 0;
  vm._geo = fitGeo;
  vm.g = fitStyles;
  vm.applyPeriodUI('day');
  vm.updateDetail('NVDA');
  test('compact day chart ready before opening full mode',
    vm.showCandleChart === true && vm.kCandles.length === 24 && vm.hasChart === false);

  vm.onOpenFullChart();
  test('tapping chart opens full chart and unmounts compact candles',
    vm.showChart === true && vm.fullCandleChart === true && vm.fullMinuteChart === false &&
    vm.fullCandles.length === 16 && vm.kCandles.length === 0 && vm.showCandleChart === false);
  test('default day full chart windows 16 of 40 bars',
    vm._chartEnd === 0 &&
    vm.fullStartText === Kline.dateLabel('day', nvdaKDay.bars[24].date) &&
    vm.fullEndText === Kline.dateLabel('day', nvdaKDay.bars[39].date));
  test('full chart candles stay inside enlarged FIT plot', vm.fullCandles.length === 16 && vm.fullCandles.every(function (c) {
    return c.wickX >= 0 && c.wickX + c.wickW <= fitGeo.fullPlotW && c.wickTop >= 0 && c.wickTop + c.wickH <= fitGeo.fullPlotH &&
      c.bodyX >= 0 && c.bodyX + c.bodyW <= fitGeo.fullPlotW && c.bodyTop >= 0 && c.bodyTop + c.bodyH <= fitGeo.fullPlotH;
  }));
  test('full chart price axis rows use top/mid/low positions',
    vm.fullAxisRows.length === 3 && vm.fullAxisRows[0].top === '0px' &&
    vm.fullAxisRows[1].top === fitStyles.fullAxisMid && vm.fullAxisRows[2].top === fitStyles.fullAxisLow &&
    parseFloat(vm.fullAxisRows[0].text) > parseFloat(vm.fullAxisRows[1].text) &&
    parseFloat(vm.fullAxisRows[1].text) > parseFloat(vm.fullAxisRows[2].text));
  test('full chart info rows show OHLC, volume and visible/total counter',
    vm.fullInfoRows.length === 2 && vm.fullInfoRows[0].top === fitStyles.fullInfo1Y &&
    vm.fullInfoRows[1].top === fitStyles.fullInfo2Y &&
    vm.fullInfoRows[0].text.indexOf('开 ') === 0 && vm.fullInfoRows[0].text.indexOf('高 ') > 0 &&
    vm.fullInfoRows[0].text.indexOf('低 ') > 0 && vm.fullInfoRows[1].text.indexOf('收 ') === 0 &&
    vm.fullInfoRows[1].text.indexOf('量 ') > 0 && vm.fullInfoRows[1].text.indexOf('量 —') < 0 &&
    vm.fullInfoRows[1].text.indexOf('16/40根') > 0);
  test('full chart control buttons enable/disable by available actions',
    vm.ctrlButtons.length === 4 && vm.ctrlButtons[0].label === '−' && vm.ctrlButtons[1].label === '+' &&
    vm.ctrlButtons[2].label === '<' && vm.ctrlButtons[3].label === '>' &&
    vm.zoomOutColor === '#FFFFFF' && vm.zoomInColor === '#FFFFFF' &&
    vm.panOlderColor === '#FFFFFF' && vm.panNewerColor === '#4A4A4E' &&
    vm.ctrlButtons[3].color === '#4A4A4E');

  vm.onCtrl(0);
  test('zoom-out control widens to 20 bars and disables at max',
    vm.fullCandles.length === 20 && vm.fullInfoRows[1].text.indexOf('20/40根') > 0 &&
    vm.zoomOutColor === '#4A4A4E' && vm.zoomInColor === '#FFFFFF');
  vm.onCtrl(2);
  test('pan-older control shifts window by half visible bars',
    vm._chartEnd === 10 && vm.fullInfoRows[1].text.indexOf('20/40根') > 0 &&
    vm.fullStartText === Kline.dateLabel('day', nvdaKDay.bars[10].date) &&
    vm.fullEndText === Kline.dateLabel('day', nvdaKDay.bars[29].date) &&
    vm.panOlderColor === '#FFFFFF' && vm.panNewerColor === '#FFFFFF');
  vm.onCtrl(3);
  test('pan-newer control returns to latest bars and disables',
    vm._chartEnd === 0 && vm.panNewerColor === '#4A4A4E' &&
    vm.fullEndText === Kline.dateLabel('day', nvdaKDay.bars[39].date));
  vm.onCtrl(1);
  vm.onCtrl(1);
  vm.onCtrl(1);
  vm.onCtrl(1);
  test('zoom-in control clamps at 6 bars and disables',
    vm.fullCandles.length === 6 && vm.fullInfoRows[1].text.indexOf('6/40根') > 0 &&
    vm.zoomInColor === '#4A4A4E' && vm.zoomOutColor === '#FFFFFF');

  vm.onPeriodTab(2);
  test('period tab inside full chart switches to month', vm.period === 'month' && vm.showChart === true);
  if (issued.length) {
    issued[issued.length - 1].success({ code: 200, data: nvdaKMonthText });
  }
  test('month full chart defaults to 16 of 60 bars',
    vm.fullCandleChart === true && vm.fullCandles.length === 16 && vm.fullMinuteChart === false &&
    vm.fullInfoRows[1].text.indexOf('16/60根') > 0 &&
    vm.fullStartText === Kline.dateLabel('month', v107MonthBars[44].date) &&
    vm.fullEndText === Kline.dateLabel('month', v107MonthBars[59].date) &&
    vm.zoomOutColor === '#FFFFFF' && vm.panOlderColor === '#FFFFFF' && vm.panNewerColor === '#4A4A4E');

  vm.onPeriodTab(0);
  test('period tab inside full chart switches to full minute line',
    vm.period === 'minute' && vm.fullMinuteChart === true && vm.fullCandleChart === false &&
    vm.fullCandles.length === 0 && vm.fullAxisRows.length === 0 && vm.fullInfoRows.length === 0 &&
    vm.hasChart === false && vm.chartSets.length === 1 &&
    vm.ctrlButtons.every(function (b) { return b.color === '#4A4A4E'; }));
  vm.onBack();
  test('back closes full chart, clears full arrays and restores compact minute view',
    vm.view === 'detail' && vm.showChart === false && vm.period === 'minute' &&
    vm.hasChart === true && vm.fullCandleChart === false && vm.fullMinuteChart === false &&
    vm.fullCandles.length === 0 && vm.fullAxisRows.length === 0 && vm.fullInfoRows.length === 0 &&
    vm.fullStartText === '' && vm.fullEndText === '');
  Net.cancel();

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

  console.log('\n' + passed + ' passed, ' + failed + ' failed');
  process.exit(failed ? 1 : 0);
}
