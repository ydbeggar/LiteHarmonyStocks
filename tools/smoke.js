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

const mocks = {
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
  equal('upgrade version code', config.app.version.code, 1005);
  equal('upgrade version name', config.app.version.name, '1.0.5');
  equal('rect only filter', config.module.distroFilter.screenShape.value.join(','), 'rect');
  equal('FIT 5 Pro resolution filter', config.module.distroFilter.screenWindow.value.join(','), '408*480');
  const app = fs.readFileSync(path.join(ROOT, 'AppScope/app.json5'), 'utf8');
  test('bundle name consistent', app.indexOf('com.liteharmony.stocks') >= 0 && config.app.bundleName === 'com.liteharmony.stocks');
  test('vendor renamed to liteharmony', app.indexOf('"vendor": "liteharmony"') >= 0 && config.app.vendor === 'liteharmony');
  test('AppScope version upgraded consistently', app.indexOf('"versionCode": 1005') >= 0 && app.indexOf('"versionName": "1.0.5"') >= 0);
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
  test('page source shows 轻鸿股票 v1.0.5 version text', pageSource.indexOf('轻鸿股票 v1.0.5 (1005)') >= 0 && pageSource.indexOf('腕上行情') < 0);
  const pageHml = fs.readFileSync(path.join(ROOT, 'entry/src/main/js/MainAbility/pages/index/index.hml'), 'utf8');
  test('home header renamed to 轻鸿股票', pageHml.indexOf('class="home-title">轻鸿股票</text>') >= 0 && pageHml.indexOf('腕上行情') < 0);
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
