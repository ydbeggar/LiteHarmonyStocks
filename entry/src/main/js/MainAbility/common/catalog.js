/**
 * 行情搜索目录：美股（US）、港股（HK）、A 股（CN）的代码 / 中文名 / 英文名。
 * 仅用于本地搜索匹配，无网络依赖；全部手写字符串匹配，不使用正则（Lite JS 引擎限制）。
 *
 * 代码格式：美股 NVDA；港股 HK00700（5 位数字）；A 股 SH600519 / SZ000001（6 位数字）。
 *
 * 内存优化（v1.0.6）：目录改为单条紧凑字符串保存（每行 s,m,cn,en），按需解析，
 * 避免在 512KB Lite JS 堆中常驻 274 个对象（约 1300 个属性），为 K 线行情留出空间。
 */

var RAW = 'NVDA,US,英伟达,NVIDIA|AAPL,US,苹果,APPLE|TSLA,US,特斯拉,TESLA|MSFT,US,微软,MICROSOFT|AMZN,US,亚马逊,AMAZON|GOOGL,US,谷歌,ALPHABET|GOOG,US,谷歌C,ALPHABET|META,US,Meta,META PLATFORMS|AMD,US,超威半导,ADVANCED MICRO DEVICES|AVGO,US,博通,BROADCOM|NFLX,US,奈飞,NETFLIX|INTC,US,英特尔,INTEL|QCOM,US,高通,QUALCOMM|TSM,US,台积电,TSMC|ORCL,US,甲骨文,ORACLE|CRM,US,赛富时,SALESFORCE|ADBE,US,奥多比,ADOBE|IBM,US,IBM,IBM|CSCO,US,思科,CISCO|TXN,US,德州仪器,TEXAS INSTRUMENTS|MU,US,美光科技,MICRON|AMAT,US,应用材料,APPLIED MATERIALS|ASML,US,阿斯麦,ASML|ARM,US,安谋,ARM HOLDINGS|PLTR,US,Palantir,PALANTIR|SNOW,US,雪花,SNOWFLAKE|UBER,US,优步,UBER|ABNB,US,爱彼迎,AIRBNB|SHOP,US,Shopify,SHOPIFY|COIN,US,Coinbase,COINBASE|PYPL,US,PayPal,PAYPAL|BABA,US,阿里巴巴,ALIBABA|PDD,US,拼多多,PDD|JD,US,京东,JD.COM|BIDU,US,百度,BAIDU|NIO,US,蔚来,NIO|XPEV,US,小鹏汽车,XPENG|LI,US,理想汽车,LI AUTO|RIVN,US,Rivian,RIVIAN|LCID,US,Lucid,LUCID|F,US,福特,FORD|GM,US,通用汽车,GENERAL MOTORS|T,US,AT&T,AT&T|VZ,US,威瑞森,VERIZON|V,US,Visa,VISA|MA,US,万事达,MASTERCARD|JPM,US,摩根大通,JPMORGAN|BAC,US,美国银行,BANK OF AMERICA|WFC,US,富国银行,WELLS FARGO|C,US,花旗集团,CITIGROUP|GS,US,高盛,GOLDMAN SACHS|MS,US,摩根士丹利,MORGAN STANLEY|WMT,US,沃尔玛,WALMART|COST,US,好市多,COSTCO|TGT,US,塔吉特,TARGET|HD,US,家得宝,HOME DEPOT|LOW,US,劳氏,LOWES|NKE,US,耐克,NIKE|SBUX,US,星巴克,STARBUCKS|MCD,US,麦当劳,MCDONALDS|KO,US,可口可乐,COCA-COLA|PEP,US,百事,PEPSICO|PG,US,宝洁,PROCTER GAMBLE|JNJ,US,强生,JOHNSON JOHNSON|PFE,US,辉瑞,PFIZER|MRK,US,默沙东,MERCK|LLY,US,礼来,ELI LILLY|ABBV,US,艾伯维,ABBVIE|UNH,US,联合健康,UNITEDHEALTH|CVS,US,西维斯,CVS HEALTH|TMO,US,赛默飞,THERMO FISHER|ABT,US,雅培,ABBOTT|DHR,US,丹纳赫,DANAHER|BMY,US,百时美,BRISTOL MYERS|AMGN,US,安进,AMGEN|GILD,US,吉利德,GILEAD|MRNA,US,Moderna,MODERNA|DIS,US,迪士尼,DISNEY|CMCSA,US,康卡斯特,COMCAST|TCOM,US,携程,TRIP.COM|BKNG,US,Booking,BOOKING|MAR,US,万豪,MARRIOTT|UAL,US,联合航空,UNITED AIRLINES|DAL,US,达美航空,DELTA AIR|AAL,US,美国航空,AMERICAN AIRLINES|LUV,US,西南航空,SOUTHWEST|BA,US,波音,BOEING|CAT,US,卡特彼勒,CATERPILLAR|DE,US,迪尔,DEERE|GE,US,通用电气,GE AEROSPACE|RTX,US,雷神技术,RTX|LMT,US,洛克希德,LOCKHEED MARTIN|NOC,US,诺斯洛普,NORTHROP GRUMMAN|HON,US,霍尼韦尔,HONEYWELL|UPS,US,联合包裹,UPS|FDX,US,联邦快递,FEDEX|XOM,US,埃克森美孚,EXXON MOBIL|CVX,US,雪佛龙,CHEVRON|COP,US,康菲石油,CONOCOPHILLIPS|SLB,US,斯伦贝谢,SLB|OXY,US,西方石油,OCCIDENTAL|GME,US,游戏驿站,GAMESTOP|AMC,US,AMC院线,AMC|RDDT,US,Reddit,REDDIT|SNAP,US,Snap,SNAP|PINS,US,Pinterest,PINTEREST|SPOT,US,Spotify,SPOTIFY|ROKU,US,Roku,ROKU|ZM,US,Zoom,ZOOM|DOCU,US,DocuSign,DOCUSIGN|CRWD,US,CrowdStrike,CROWDSTRIKE|PANW,US,派拓网络,PALO ALTO NETWORKS|NET,US,Cloudflare,CLOUDFLARE|DDOG,US,Datadog,DATADOG|MDB,US,MongoDB,MONGODB|OKTA,US,Okta,OKTA|TEAM,US,Atlassian,ATLASSIAN|WDAY,US,Workday,WORKDAY|NOW,US,ServiceNow,SERVICENOW|INTU,US,Intuit,INTUIT|ACN,US,埃森哲,ACCENTURE|MDLZ,US,亿滋,MONDELEZ|ON,US,安森美,ONSEMI|NXPI,US,恩智浦,NXP|MRVL,US,迈威尔,MARVELL|LRCX,US,泛林集团,LAM RESEARCH|KLAC,US,科磊,KLA|SNPS,US,新思科技,SYNOPSYS|CDNS,US,楷登电子,CADENCE|ADI,US,亚德诺,ANALOG DEVICES|MCHP,US,微芯科技,MICROCHIP|WDC,US,西部数据,WESTERN DIGITAL|STX,US,希捷,SEAGATE|DELL,US,戴尔,DELL|HPQ,US,惠普,HP|HPE,US,慧与,HEWLETT PACKARD|SMCI,US,超微电脑,SUPER MICRO|VRT,US,维谛,VERTIV|ANET,US,Arista,ARISTA NETWORKS|UNP,US,联合太平洋,UNION PACIFIC|HK00700,HK,腾讯控股,TENCENT|HK09988,HK,阿里巴巴-W,BABA|HK03690,HK,美团-W,MEITUAN|HK01810,HK,小米集团-W,XIAOMI|HK09618,HK,京东集团-SW,JD.COM|HK09999,HK,网易-S,NETEASE|HK01024,HK,快手-W,KUAISHOU|HK02015,HK,理想汽车-W,LI AUTO|HK09868,HK,小鹏汽车-W,XPENG|HK01211,HK,比亚迪股份,BYD|HK02333,HK,长城汽车,GREAT WALL|HK00175,HK,吉利汽车,GEELY|HK00981,HK,中芯国际,SMIC|HK01347,HK,华虹半导体,HUA HONG|HK00941,HK,中国移动,CHINA MOBILE|HK00728,HK,中国电信,CHINA TELECOM|HK00762,HK,中国联通,CHINA UNICOM|HK00005,HK,汇丰控股,HSBC|HK00939,HK,建设银行,CCB|HK01398,HK,工商银行,ICBC|HK03988,HK,中国银行,BANK OF CHINA|HK03968,HK,招商银行,CMB|HK02318,HK,中国平安,PING AN|HK02628,HK,中国人寿,CHINA LIFE|HK00883,HK,中国海洋石油,CNOOC|HK00857,HK,中国石油,PETROCHINA|HK00386,HK,中国石化,SINOPEC|HK01801,HK,信达生物,INNOVENT|HK02269,HK,药明生物,WUXI BIO|HK02359,HK,药明康德,WUXI APPTEC|HK00027,HK,银河娱乐,GALAXY ENT|HK01928,HK,金沙中国,SANDS CHINA|HK00016,HK,新鸿基地产,SUN HUNG KAI|HK00011,HK,恒生银行,HANG SENG BANK|HK00001,HK,长和,CKH HOLDINGS|HK00002,HK,中电控股,CLP HOLDINGS|HK00003,HK,香港中华煤气,HK CHINA GAS|HK00006,HK,电能实业,POWER ASSETS|HK00012,HK,恒基地产,HENDERSON LAND|HK00017,HK,新世界发展,NEW WORLD DEV|HK00688,HK,中国海外发展,CHINA OVERSEAS|HK01109,HK,华润置地,CHINA RES LAND|HK01113,HK,长实集团,CK ASSET|HK00066,HK,港铁公司,MTR|HK00293,HK,国泰航空,CATHAY PACIFIC|HK00753,HK,中国国航,AIR CHINA|HK01055,HK,南方航空,CHINA SOUTHERN|HK00670,HK,东方航空,CHINA EASTERN|HK02382,HK,舜宇光学,SUNNY OPTICAL|HK00992,HK,联想集团,LENOVO|HK02388,HK,中银香港,BOC HONG KONG|HK06618,HK,京东健康,JD HEALTH|HK09626,HK,哔哩哔哩-W,BILIBILI|HK03888,HK,金山软件,KINGSOFT|HK06862,HK,海底捞,HAIDILAO|HK02020,HK,安踏体育,ANTA SPORTS|HK02331,HK,李宁,LI NING|HK09987,HK,百胜中国,YUM CHINA|HK00168,HK,青岛啤酒,TSINGTAO|HK00291,HK,华润啤酒,CR BEER|SH600519,CN,贵州茅台,KWEICHOW MOUTAI|SZ000858,CN,五粮液,WULIANGYE|SH600809,CN,山西汾酒,SHANXI FENJIU|SZ000568,CN,泸州老窖,LUZHOU LAOJIAO|SZ300750,CN,宁德时代,CATL|SZ002594,CN,比亚迪,BYD|SH601318,CN,中国平安,PING AN|SH600036,CN,招商银行,CHINA MERCHANTS BANK|SH601398,CN,工商银行,ICBC|SH601939,CN,建设银行,CCB|SH601288,CN,农业银行,ABC|SH601988,CN,中国银行,BANK OF CHINA|SH600030,CN,中信证券,CITIC SECURITIES|SH601688,CN,华泰证券,HUATAI|SZ000001,CN,平安银行,PING AN BANK|SZ000002,CN,万科A,VANKE|SZ000333,CN,美的集团,MIDEA|SZ000651,CN,格力电器,GREE|SZ000063,CN,中兴通讯,ZTE|SH600276,CN,恒瑞医药,HENG RUI|SH603259,CN,药明康德,WUXI APPTEC|SH600900,CN,长江电力,YANGTZE POWER|SH601899,CN,紫金矿业,ZIJIN MINING|SH600028,CN,中国石化,SINOPEC|SH601857,CN,中国石油,PETROCHINA|SH600941,CN,中国移动,CHINA MOBILE|SH601728,CN,中国电信,CHINA TELECOM|SH600050,CN,中国联通,CHINA UNICOM|SH601668,CN,中国建筑,CSCEC|SH601390,CN,中国中铁,CHINA RAILWAY|SH601186,CN,中国铁建,CRCC|SH600048,CN,保利发展,POLY|SZ000725,CN,京东方A,BOE|SH688981,CN,中芯国际,SMIC|SH688111,CN,金山办公,KINGSOFT OFFICE|SZ300059,CN,东方财富,EAST MONEY|SZ300760,CN,迈瑞医疗,MINDRAY|SZ300124,CN,汇川技术,INOVANCE|SZ002415,CN,海康威视,HIKVISION|SZ002475,CN,立讯精密,LUXSHARE|SZ300308,CN,中际旭创,INNOLIGHT|SH601012,CN,隆基绿能,LONGI|SH600438,CN,通威股份,TONGWEI|SZ002460,CN,赣锋锂业,GANFENG|SZ002466,CN,天齐锂业,TIANQI|SH603288,CN,海天味业,HADAY|SH600887,CN,伊利股份,YILI|SZ000538,CN,云南白药,YUNNAN BAIYAO|SH601607,CN,上海医药,SHANGHAI PHARMA|SH600016,CN,民生银行,MINSHENG BANK|SH601166,CN,兴业银行,INDUSTRIAL BANK|SH600000,CN,浦发银行,SPD BANK|SH601328,CN,交通银行,BANK OF COMMUNICATIONS|SH601658,CN,邮储银行,PSBC|SH600585,CN,海螺水泥,CONCH CEMENT|SH601088,CN,中国神华,CHINA SHENHUA|SH600031,CN,三一重工,SANY|SH600104,CN,上汽集团,SAIC|SH601633,CN,长城汽车,GREAT WALL|SZ002371,CN,北方华创,NAURA|SH688012,CN,中微公司,AMEC|SH688008,CN,澜起科技,MONTAGE|SZ000977,CN,浪潮信息,INSPUR|SZ002230,CN,科大讯飞,IFLYTEK|SH600570,CN,恒生电子,HUNDSUN|SH600588,CN,用友网络,YONYOU|SZ000100,CN,TCL科技,TCL|SH601138,CN,工业富联,FOXCONN INDUSTRIAL|SH600690,CN,海尔智家,HAIER|SH603501,CN,韦尔股份,WILL SEMI|SH688041,CN,海光信息,HYGON|SH688256,CN,寒武纪,CAMBRICON|SH601127,CN,赛力斯,SERES|SZ002050,CN,三花智控,SANHUA';
var HOT = [
  'HK00700', 'SH600519', 'SZ300750', 'SZ002594',
  'HK09988', 'HK01810', 'HK03690', 'SZ000858',
  'MSFT', 'GOOGL', 'AMZN', 'META'
];
var MAX_RESULTS = 8;
var RAW_ROWS = null;

function splitRows() {
  if (!RAW_ROWS) {
    RAW_ROWS = RAW.split('|');
  }
  return RAW_ROWS;
}

function parseRow(line) {
  var parts = line.split(',');
  return { s: parts[0], m: parts[1], cn: parts[2], en: parts[3] };
}

function rowOfSymbol(symbol) {
  var needle = symbol + ',';
  var from = 0;
  var at = -1;
  while (from < RAW.length) {
    var hit = RAW.indexOf(needle, from);
    if (hit < 0) {
      return '';
    }
    if (hit === 0 || RAW.charAt(hit - 1) === '|') {
      at = hit;
      break;
    }
    from = hit + 1;
  }
  if (at < 0) {
    return '';
  }
  var end = RAW.indexOf('|', at);
  if (end < 0) {
    end = RAW.length;
  }
  return RAW.substring(at, end);
}

function isBlank(code) {
  return code === 32 || (code >= 9 && code <= 13) || code === 160 || code === 12288;
}

function cleanQuery(input) {
  var text = String(input === null || input === undefined ? '' : input);
  var start = 0;
  var end = text.length;
  while (start < end && isBlank(text.charCodeAt(start))) {
    start += 1;
  }
  while (end > start && isBlank(text.charCodeAt(end - 1))) {
    end -= 1;
  }
  return text.substring(start, end).toUpperCase();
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

function bySymbol(symbol) {
  var line = rowOfSymbol(symbol);
  if (!line) {
    return null;
  }
  return parseRow(line);
}

function nameOf(symbol) {
  var line = rowOfSymbol(symbol);
  if (!line) {
    return symbol;
  }
  var parts = line.split(',');
  return parts[2] || symbol;
}

function scoreOf(s, market, en, cn, q, numeric, padded) {
  if (s === q) {
    return 0;
  }
  var digits = market === 'US' ? '' : s.substring(2);
  if (numeric) {
    if (market === 'HK' && padded && digits === padded) {
      return 0;
    }
    if (market === 'CN' && q.length === 6 && digits === q) {
      return 0;
    }
    if (digits && digits.indexOf(q) === 0) {
      return 1;
    }
    if (market === 'HK' && padded && digits.indexOf(padded) === 0) {
      return 1;
    }
    if (en.indexOf(q) >= 0) {
      return 4;
    }
    if (cn.indexOf(q) >= 0) {
      return 5;
    }
    return -1;
  }
  if (s.indexOf(q) === 0) {
    return 1;
  }
  if (en.indexOf(q) === 0) {
    return 2;
  }
  if (en.indexOf(' ' + q) >= 0) {
    return 3;
  }
  if (en.indexOf(q) >= 0) {
    return 4;
  }
  if (cn.indexOf(q) >= 0) {
    return 5;
  }
  return -1;
}

/**
 * 按 代码（含数字补零/市场前缀）/ 英文名或缩写 / 中文名 匹配；
 * 返回按相关度排序的条目（最多 limit 条）。
 */
function search(input, limit) {
  var q = cleanQuery(input);
  var max = limit || MAX_RESULTS;
  if (!q) {
    return [];
  }
  var numeric = allDigits(q);
  var padded = numeric && q.length <= 5 ? padHk(q) : '';
  var rows = splitRows();
  var scored = [];
  for (var i = 0; i < rows.length; i += 1) {
    var parts = rows[i].split(',');
    var score = scoreOf(parts[0], parts[1], parts[3], parts[2], q, numeric, padded);
    if (score >= 0) {
      scored.push({ score: score, order: i, s: parts[0], m: parts[1], cn: parts[2], en: parts[3] });
    }
  }
  scored.sort(function (a, b) {
    if (a.score !== b.score) {
      return a.score - b.score;
    }
    if (a.s.length !== b.s.length) {
      return a.s.length - b.s.length;
    }
    return a.order - b.order;
  });
  var output = [];
  for (var k = 0; k < scored.length && k < max; k += 1) {
    output.push({ s: scored[k].s, m: scored[k].m, cn: scored[k].cn, en: scored[k].en });
  }
  return output;
}

function hot() {
  var output = [];
  for (var i = 0; i < HOT.length; i += 1) {
    var entry = bySymbol(HOT[i]);
    if (entry) {
      output.push(entry);
    }
  }
  return output;
}

export default {
  search: search,
  hot: hot,
  bySymbol: bySymbol,
  nameOf: nameOf,
  cleanQuery: cleanQuery
};
