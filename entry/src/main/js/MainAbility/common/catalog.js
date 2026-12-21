/**
 * 行情搜索目录：美股（US）、港股（HK）、A 股（CN）的代码 / 中文名 / 英文名。
 * 仅用于本地搜索匹配，无网络依赖；全部手写字符串匹配，不使用正则（Lite JS 引擎限制）。
 *
 * 代码格式：美股 NVDA；港股 HK00700（5 位数字）；A 股 SH600519 / SZ000001（6 位数字）。
 */

var LIST = [
  /* ---------------- 美股 ---------------- */
  { s: 'NVDA', m: 'US', cn: '英伟达', en: 'NVIDIA' },
  { s: 'AAPL', m: 'US', cn: '苹果', en: 'APPLE' },
  { s: 'TSLA', m: 'US', cn: '特斯拉', en: 'TESLA' },
  { s: 'MSFT', m: 'US', cn: '微软', en: 'MICROSOFT' },
  { s: 'AMZN', m: 'US', cn: '亚马逊', en: 'AMAZON' },
  { s: 'GOOGL', m: 'US', cn: '谷歌', en: 'ALPHABET' },
  { s: 'GOOG', m: 'US', cn: '谷歌C', en: 'ALPHABET' },
  { s: 'META', m: 'US', cn: 'Meta', en: 'META PLATFORMS' },
  { s: 'AMD', m: 'US', cn: '超威半导', en: 'ADVANCED MICRO DEVICES' },
  { s: 'AVGO', m: 'US', cn: '博通', en: 'BROADCOM' },
  { s: 'NFLX', m: 'US', cn: '奈飞', en: 'NETFLIX' },
  { s: 'INTC', m: 'US', cn: '英特尔', en: 'INTEL' },
  { s: 'QCOM', m: 'US', cn: '高通', en: 'QUALCOMM' },
  { s: 'TSM', m: 'US', cn: '台积电', en: 'TSMC' },
  { s: 'ORCL', m: 'US', cn: '甲骨文', en: 'ORACLE' },
  { s: 'CRM', m: 'US', cn: '赛富时', en: 'SALESFORCE' },
  { s: 'ADBE', m: 'US', cn: '奥多比', en: 'ADOBE' },
  { s: 'IBM', m: 'US', cn: 'IBM', en: 'IBM' },
  { s: 'CSCO', m: 'US', cn: '思科', en: 'CISCO' },
  { s: 'TXN', m: 'US', cn: '德州仪器', en: 'TEXAS INSTRUMENTS' },
  { s: 'MU', m: 'US', cn: '美光科技', en: 'MICRON' },
  { s: 'AMAT', m: 'US', cn: '应用材料', en: 'APPLIED MATERIALS' },
  { s: 'ASML', m: 'US', cn: '阿斯麦', en: 'ASML' },
  { s: 'ARM', m: 'US', cn: '安谋', en: 'ARM HOLDINGS' },
  { s: 'PLTR', m: 'US', cn: 'Palantir', en: 'PALANTIR' },
  { s: 'SNOW', m: 'US', cn: '雪花', en: 'SNOWFLAKE' },
  { s: 'UBER', m: 'US', cn: '优步', en: 'UBER' },
  { s: 'ABNB', m: 'US', cn: '爱彼迎', en: 'AIRBNB' },
  { s: 'SHOP', m: 'US', cn: 'Shopify', en: 'SHOPIFY' },
  { s: 'COIN', m: 'US', cn: 'Coinbase', en: 'COINBASE' },
  { s: 'PYPL', m: 'US', cn: 'PayPal', en: 'PAYPAL' },
  { s: 'BABA', m: 'US', cn: '阿里巴巴', en: 'ALIBABA' },
  { s: 'PDD', m: 'US', cn: '拼多多', en: 'PDD' },
  { s: 'JD', m: 'US', cn: '京东', en: 'JD.COM' },
  { s: 'BIDU', m: 'US', cn: '百度', en: 'BAIDU' },
  { s: 'NIO', m: 'US', cn: '蔚来', en: 'NIO' },
  { s: 'XPEV', m: 'US', cn: '小鹏汽车', en: 'XPENG' },
  { s: 'LI', m: 'US', cn: '理想汽车', en: 'LI AUTO' },
  { s: 'RIVN', m: 'US', cn: 'Rivian', en: 'RIVIAN' },
  { s: 'LCID', m: 'US', cn: 'Lucid', en: 'LUCID' },
  { s: 'F', m: 'US', cn: '福特', en: 'FORD' },
  { s: 'GM', m: 'US', cn: '通用汽车', en: 'GENERAL MOTORS' },
  { s: 'T', m: 'US', cn: 'AT&T', en: 'AT&T' },
  { s: 'VZ', m: 'US', cn: '威瑞森', en: 'VERIZON' },
  { s: 'V', m: 'US', cn: 'Visa', en: 'VISA' },
  { s: 'MA', m: 'US', cn: '万事达', en: 'MASTERCARD' },
  { s: 'JPM', m: 'US', cn: '摩根大通', en: 'JPMORGAN' },
  { s: 'BAC', m: 'US', cn: '美国银行', en: 'BANK OF AMERICA' },
  { s: 'WFC', m: 'US', cn: '富国银行', en: 'WELLS FARGO' },
  { s: 'C', m: 'US', cn: '花旗集团', en: 'CITIGROUP' },
  { s: 'GS', m: 'US', cn: '高盛', en: 'GOLDMAN SACHS' },
  { s: 'MS', m: 'US', cn: '摩根士丹利', en: 'MORGAN STANLEY' },
  { s: 'WMT', m: 'US', cn: '沃尔玛', en: 'WALMART' },
  { s: 'COST', m: 'US', cn: '好市多', en: 'COSTCO' },
  { s: 'TGT', m: 'US', cn: '塔吉特', en: 'TARGET' },
  { s: 'HD', m: 'US', cn: '家得宝', en: 'HOME DEPOT' },
  { s: 'LOW', m: 'US', cn: '劳氏', en: 'LOWES' },
  { s: 'NKE', m: 'US', cn: '耐克', en: 'NIKE' },
  { s: 'SBUX', m: 'US', cn: '星巴克', en: 'STARBUCKS' },
  { s: 'MCD', m: 'US', cn: '麦当劳', en: 'MCDONALDS' },
  { s: 'KO', m: 'US', cn: '可口可乐', en: 'COCA-COLA' },
  { s: 'PEP', m: 'US', cn: '百事', en: 'PEPSICO' },
  { s: 'PG', m: 'US', cn: '宝洁', en: 'PROCTER GAMBLE' },
  { s: 'JNJ', m: 'US', cn: '强生', en: 'JOHNSON JOHNSON' },
  { s: 'PFE', m: 'US', cn: '辉瑞', en: 'PFIZER' },
  { s: 'MRK', m: 'US', cn: '默沙东', en: 'MERCK' },
  { s: 'LLY', m: 'US', cn: '礼来', en: 'ELI LILLY' },
  { s: 'ABBV', m: 'US', cn: '艾伯维', en: 'ABBVIE' },
  { s: 'UNH', m: 'US', cn: '联合健康', en: 'UNITEDHEALTH' },
  { s: 'CVS', m: 'US', cn: '西维斯', en: 'CVS HEALTH' },
  { s: 'TMO', m: 'US', cn: '赛默飞', en: 'THERMO FISHER' },
  { s: 'ABT', m: 'US', cn: '雅培', en: 'ABBOTT' },
  { s: 'DHR', m: 'US', cn: '丹纳赫', en: 'DANAHER' },
  { s: 'BMY', m: 'US', cn: '百时美', en: 'BRISTOL MYERS' },
  { s: 'AMGN', m: 'US', cn: '安进', en: 'AMGEN' },
  { s: 'GILD', m: 'US', cn: '吉利德', en: 'GILEAD' },
  { s: 'MRNA', m: 'US', cn: 'Moderna', en: 'MODERNA' },
  { s: 'DIS', m: 'US', cn: '迪士尼', en: 'DISNEY' },
  { s: 'CMCSA', m: 'US', cn: '康卡斯特', en: 'COMCAST' },
  { s: 'TCOM', m: 'US', cn: '携程', en: 'TRIP.COM' },
  { s: 'BKNG', m: 'US', cn: 'Booking', en: 'BOOKING' },
  { s: 'MAR', m: 'US', cn: '万豪', en: 'MARRIOTT' },
  { s: 'UAL', m: 'US', cn: '联合航空', en: 'UNITED AIRLINES' },
  { s: 'DAL', m: 'US', cn: '达美航空', en: 'DELTA AIR' },
  { s: 'AAL', m: 'US', cn: '美国航空', en: 'AMERICAN AIRLINES' },
  { s: 'LUV', m: 'US', cn: '西南航空', en: 'SOUTHWEST' },
  { s: 'BA', m: 'US', cn: '波音', en: 'BOEING' },
  { s: 'CAT', m: 'US', cn: '卡特彼勒', en: 'CATERPILLAR' },
  { s: 'DE', m: 'US', cn: '迪尔', en: 'DEERE' },
  { s: 'GE', m: 'US', cn: '通用电气', en: 'GE AEROSPACE' },
  { s: 'RTX', m: 'US', cn: '雷神技术', en: 'RTX' },
  { s: 'LMT', m: 'US', cn: '洛克希德', en: 'LOCKHEED MARTIN' },
  { s: 'NOC', m: 'US', cn: '诺斯洛普', en: 'NORTHROP GRUMMAN' },
  { s: 'HON', m: 'US', cn: '霍尼韦尔', en: 'HONEYWELL' },
  { s: 'UPS', m: 'US', cn: '联合包裹', en: 'UPS' },
  { s: 'FDX', m: 'US', cn: '联邦快递', en: 'FEDEX' },
  { s: 'XOM', m: 'US', cn: '埃克森美孚', en: 'EXXON MOBIL' },
  { s: 'CVX', m: 'US', cn: '雪佛龙', en: 'CHEVRON' },
  { s: 'COP', m: 'US', cn: '康菲石油', en: 'CONOCOPHILLIPS' },
  { s: 'SLB', m: 'US', cn: '斯伦贝谢', en: 'SLB' },
  { s: 'OXY', m: 'US', cn: '西方石油', en: 'OCCIDENTAL' },
  { s: 'GME', m: 'US', cn: '游戏驿站', en: 'GAMESTOP' },
  { s: 'AMC', m: 'US', cn: 'AMC院线', en: 'AMC' },
  { s: 'RDDT', m: 'US', cn: 'Reddit', en: 'REDDIT' },
  { s: 'SNAP', m: 'US', cn: 'Snap', en: 'SNAP' },
  { s: 'PINS', m: 'US', cn: 'Pinterest', en: 'PINTEREST' },
  { s: 'SPOT', m: 'US', cn: 'Spotify', en: 'SPOTIFY' },
  { s: 'ROKU', m: 'US', cn: 'Roku', en: 'ROKU' },
  { s: 'ZM', m: 'US', cn: 'Zoom', en: 'ZOOM' },
  { s: 'DOCU', m: 'US', cn: 'DocuSign', en: 'DOCUSIGN' },
  { s: 'CRWD', m: 'US', cn: 'CrowdStrike', en: 'CROWDSTRIKE' },
  { s: 'PANW', m: 'US', cn: '派拓网络', en: 'PALO ALTO NETWORKS' },
  { s: 'NET', m: 'US', cn: 'Cloudflare', en: 'CLOUDFLARE' },
  { s: 'DDOG', m: 'US', cn: 'Datadog', en: 'DATADOG' },
  { s: 'MDB', m: 'US', cn: 'MongoDB', en: 'MONGODB' },
  { s: 'OKTA', m: 'US', cn: 'Okta', en: 'OKTA' },
  { s: 'TEAM', m: 'US', cn: 'Atlassian', en: 'ATLASSIAN' },
  { s: 'WDAY', m: 'US', cn: 'Workday', en: 'WORKDAY' },
  { s: 'NOW', m: 'US', cn: 'ServiceNow', en: 'SERVICENOW' },
  { s: 'INTU', m: 'US', cn: 'Intuit', en: 'INTUIT' },
  { s: 'ACN', m: 'US', cn: '埃森哲', en: 'ACCENTURE' },
  { s: 'MDLZ', m: 'US', cn: '亿滋', en: 'MONDELEZ' },
  { s: 'ON', m: 'US', cn: '安森美', en: 'ONSEMI' },
  { s: 'NXPI', m: 'US', cn: '恩智浦', en: 'NXP' },
  { s: 'MRVL', m: 'US', cn: '迈威尔', en: 'MARVELL' },
  { s: 'LRCX', m: 'US', cn: '泛林集团', en: 'LAM RESEARCH' },
  { s: 'KLAC', m: 'US', cn: '科磊', en: 'KLA' },
  { s: 'SNPS', m: 'US', cn: '新思科技', en: 'SYNOPSYS' },
  { s: 'CDNS', m: 'US', cn: '楷登电子', en: 'CADENCE' },
  { s: 'ADI', m: 'US', cn: '亚德诺', en: 'ANALOG DEVICES' },
  { s: 'MCHP', m: 'US', cn: '微芯科技', en: 'MICROCHIP' },
  { s: 'WDC', m: 'US', cn: '西部数据', en: 'WESTERN DIGITAL' },
  { s: 'STX', m: 'US', cn: '希捷', en: 'SEAGATE' },
  { s: 'DELL', m: 'US', cn: '戴尔', en: 'DELL' },
  { s: 'HPQ', m: 'US', cn: '惠普', en: 'HP' },
  { s: 'HPE', m: 'US', cn: '慧与', en: 'HEWLETT PACKARD' },
  { s: 'SMCI', m: 'US', cn: '超微电脑', en: 'SUPER MICRO' },
  { s: 'VRT', m: 'US', cn: '维谛', en: 'VERTIV' },
  { s: 'ANET', m: 'US', cn: 'Arista', en: 'ARISTA NETWORKS' },
  { s: 'UNP', m: 'US', cn: '联合太平洋', en: 'UNION PACIFIC' },

  /* ---------------- 港股 ---------------- */
  { s: 'HK00700', m: 'HK', cn: '腾讯控股', en: 'TENCENT' },
  { s: 'HK09988', m: 'HK', cn: '阿里巴巴-W', en: 'BABA' },
  { s: 'HK03690', m: 'HK', cn: '美团-W', en: 'MEITUAN' },
  { s: 'HK01810', m: 'HK', cn: '小米集团-W', en: 'XIAOMI' },
  { s: 'HK09618', m: 'HK', cn: '京东集团-SW', en: 'JD.COM' },
  { s: 'HK09999', m: 'HK', cn: '网易-S', en: 'NETEASE' },
  { s: 'HK01024', m: 'HK', cn: '快手-W', en: 'KUAISHOU' },
  { s: 'HK02015', m: 'HK', cn: '理想汽车-W', en: 'LI AUTO' },
  { s: 'HK09868', m: 'HK', cn: '小鹏汽车-W', en: 'XPENG' },
  { s: 'HK01211', m: 'HK', cn: '比亚迪股份', en: 'BYD' },
  { s: 'HK02333', m: 'HK', cn: '长城汽车', en: 'GREAT WALL' },
  { s: 'HK00175', m: 'HK', cn: '吉利汽车', en: 'GEELY' },
  { s: 'HK00981', m: 'HK', cn: '中芯国际', en: 'SMIC' },
  { s: 'HK01347', m: 'HK', cn: '华虹半导体', en: 'HUA HONG' },
  { s: 'HK00941', m: 'HK', cn: '中国移动', en: 'CHINA MOBILE' },
  { s: 'HK00728', m: 'HK', cn: '中国电信', en: 'CHINA TELECOM' },
  { s: 'HK00762', m: 'HK', cn: '中国联通', en: 'CHINA UNICOM' },
  { s: 'HK00005', m: 'HK', cn: '汇丰控股', en: 'HSBC' },
  { s: 'HK00939', m: 'HK', cn: '建设银行', en: 'CCB' },
  { s: 'HK01398', m: 'HK', cn: '工商银行', en: 'ICBC' },
  { s: 'HK03988', m: 'HK', cn: '中国银行', en: 'BANK OF CHINA' },
  { s: 'HK03968', m: 'HK', cn: '招商银行', en: 'CMB' },
  { s: 'HK02318', m: 'HK', cn: '中国平安', en: 'PING AN' },
  { s: 'HK02628', m: 'HK', cn: '中国人寿', en: 'CHINA LIFE' },
  { s: 'HK00883', m: 'HK', cn: '中国海洋石油', en: 'CNOOC' },
  { s: 'HK00857', m: 'HK', cn: '中国石油', en: 'PETROCHINA' },
  { s: 'HK00386', m: 'HK', cn: '中国石化', en: 'SINOPEC' },
  { s: 'HK01801', m: 'HK', cn: '信达生物', en: 'INNOVENT' },
  { s: 'HK02269', m: 'HK', cn: '药明生物', en: 'WUXI BIO' },
  { s: 'HK02359', m: 'HK', cn: '药明康德', en: 'WUXI APPTEC' },
  { s: 'HK00027', m: 'HK', cn: '银河娱乐', en: 'GALAXY ENT' },
  { s: 'HK01928', m: 'HK', cn: '金沙中国', en: 'SANDS CHINA' },
  { s: 'HK00016', m: 'HK', cn: '新鸿基地产', en: 'SUN HUNG KAI' },
  { s: 'HK00011', m: 'HK', cn: '恒生银行', en: 'HANG SENG BANK' },
  { s: 'HK00001', m: 'HK', cn: '长和', en: 'CKH HOLDINGS' },
  { s: 'HK00002', m: 'HK', cn: '中电控股', en: 'CLP HOLDINGS' },
  { s: 'HK00003', m: 'HK', cn: '香港中华煤气', en: 'HK CHINA GAS' },
  { s: 'HK00006', m: 'HK', cn: '电能实业', en: 'POWER ASSETS' },
  { s: 'HK00012', m: 'HK', cn: '恒基地产', en: 'HENDERSON LAND' },
  { s: 'HK00017', m: 'HK', cn: '新世界发展', en: 'NEW WORLD DEV' },
  { s: 'HK00688', m: 'HK', cn: '中国海外发展', en: 'CHINA OVERSEAS' },
  { s: 'HK01109', m: 'HK', cn: '华润置地', en: 'CHINA RES LAND' },
  { s: 'HK01113', m: 'HK', cn: '长实集团', en: 'CK ASSET' },
  { s: 'HK00066', m: 'HK', cn: '港铁公司', en: 'MTR' },
  { s: 'HK00293', m: 'HK', cn: '国泰航空', en: 'CATHAY PACIFIC' },
  { s: 'HK00753', m: 'HK', cn: '中国国航', en: 'AIR CHINA' },
  { s: 'HK01055', m: 'HK', cn: '南方航空', en: 'CHINA SOUTHERN' },
  { s: 'HK00670', m: 'HK', cn: '东方航空', en: 'CHINA EASTERN' },
  { s: 'HK02382', m: 'HK', cn: '舜宇光学', en: 'SUNNY OPTICAL' },
  { s: 'HK00992', m: 'HK', cn: '联想集团', en: 'LENOVO' },
  { s: 'HK02388', m: 'HK', cn: '中银香港', en: 'BOC HONG KONG' },
  { s: 'HK06618', m: 'HK', cn: '京东健康', en: 'JD HEALTH' },
  { s: 'HK09626', m: 'HK', cn: '哔哩哔哩-W', en: 'BILIBILI' },
  { s: 'HK03888', m: 'HK', cn: '金山软件', en: 'KINGSOFT' },
  { s: 'HK06862', m: 'HK', cn: '海底捞', en: 'HAIDILAO' },
  { s: 'HK02020', m: 'HK', cn: '安踏体育', en: 'ANTA SPORTS' },
  { s: 'HK02331', m: 'HK', cn: '李宁', en: 'LI NING' },
  { s: 'HK09987', m: 'HK', cn: '百胜中国', en: 'YUM CHINA' },
  { s: 'HK00168', m: 'HK', cn: '青岛啤酒', en: 'TSINGTAO' },
  { s: 'HK00291', m: 'HK', cn: '华润啤酒', en: 'CR BEER' },

  /* ---------------- A 股 ---------------- */
  { s: 'SH600519', m: 'CN', cn: '贵州茅台', en: 'KWEICHOW MOUTAI' },
  { s: 'SZ000858', m: 'CN', cn: '五粮液', en: 'WULIANGYE' },
  { s: 'SH600809', m: 'CN', cn: '山西汾酒', en: 'SHANXI FENJIU' },
  { s: 'SZ000568', m: 'CN', cn: '泸州老窖', en: 'LUZHOU LAOJIAO' },
  { s: 'SZ300750', m: 'CN', cn: '宁德时代', en: 'CATL' },
  { s: 'SZ002594', m: 'CN', cn: '比亚迪', en: 'BYD' },
  { s: 'SH601318', m: 'CN', cn: '中国平安', en: 'PING AN' },
  { s: 'SH600036', m: 'CN', cn: '招商银行', en: 'CHINA MERCHANTS BANK' },
  { s: 'SH601398', m: 'CN', cn: '工商银行', en: 'ICBC' },
  { s: 'SH601939', m: 'CN', cn: '建设银行', en: 'CCB' },
  { s: 'SH601288', m: 'CN', cn: '农业银行', en: 'ABC' },
  { s: 'SH601988', m: 'CN', cn: '中国银行', en: 'BANK OF CHINA' },
  { s: 'SH600030', m: 'CN', cn: '中信证券', en: 'CITIC SECURITIES' },
  { s: 'SH601688', m: 'CN', cn: '华泰证券', en: 'HUATAI' },
  { s: 'SZ000001', m: 'CN', cn: '平安银行', en: 'PING AN BANK' },
  { s: 'SZ000002', m: 'CN', cn: '万科A', en: 'VANKE' },
  { s: 'SZ000333', m: 'CN', cn: '美的集团', en: 'MIDEA' },
  { s: 'SZ000651', m: 'CN', cn: '格力电器', en: 'GREE' },
  { s: 'SZ000063', m: 'CN', cn: '中兴通讯', en: 'ZTE' },
  { s: 'SH600276', m: 'CN', cn: '恒瑞医药', en: 'HENG RUI' },
  { s: 'SH603259', m: 'CN', cn: '药明康德', en: 'WUXI APPTEC' },
  { s: 'SH600900', m: 'CN', cn: '长江电力', en: 'YANGTZE POWER' },
  { s: 'SH601899', m: 'CN', cn: '紫金矿业', en: 'ZIJIN MINING' },
  { s: 'SH600028', m: 'CN', cn: '中国石化', en: 'SINOPEC' },
  { s: 'SH601857', m: 'CN', cn: '中国石油', en: 'PETROCHINA' },
  { s: 'SH600941', m: 'CN', cn: '中国移动', en: 'CHINA MOBILE' },
  { s: 'SH601728', m: 'CN', cn: '中国电信', en: 'CHINA TELECOM' },
  { s: 'SH600050', m: 'CN', cn: '中国联通', en: 'CHINA UNICOM' },
  { s: 'SH601668', m: 'CN', cn: '中国建筑', en: 'CSCEC' },
  { s: 'SH601390', m: 'CN', cn: '中国中铁', en: 'CHINA RAILWAY' },
  { s: 'SH601186', m: 'CN', cn: '中国铁建', en: 'CRCC' },
  { s: 'SH600048', m: 'CN', cn: '保利发展', en: 'POLY' },
  { s: 'SZ000725', m: 'CN', cn: '京东方A', en: 'BOE' },
  { s: 'SH688981', m: 'CN', cn: '中芯国际', en: 'SMIC' },
  { s: 'SH688111', m: 'CN', cn: '金山办公', en: 'KINGSOFT OFFICE' },
  { s: 'SZ300059', m: 'CN', cn: '东方财富', en: 'EAST MONEY' },
  { s: 'SZ300760', m: 'CN', cn: '迈瑞医疗', en: 'MINDRAY' },
  { s: 'SZ300124', m: 'CN', cn: '汇川技术', en: 'INOVANCE' },
  { s: 'SZ002415', m: 'CN', cn: '海康威视', en: 'HIKVISION' },
  { s: 'SZ002475', m: 'CN', cn: '立讯精密', en: 'LUXSHARE' },
  { s: 'SZ300308', m: 'CN', cn: '中际旭创', en: 'INNOLIGHT' },
  { s: 'SH601012', m: 'CN', cn: '隆基绿能', en: 'LONGI' },
  { s: 'SH600438', m: 'CN', cn: '通威股份', en: 'TONGWEI' },
  { s: 'SZ002460', m: 'CN', cn: '赣锋锂业', en: 'GANFENG' },
  { s: 'SZ002466', m: 'CN', cn: '天齐锂业', en: 'TIANQI' },
  { s: 'SH603288', m: 'CN', cn: '海天味业', en: 'HADAY' },
  { s: 'SH600887', m: 'CN', cn: '伊利股份', en: 'YILI' },
  { s: 'SZ000538', m: 'CN', cn: '云南白药', en: 'YUNNAN BAIYAO' },
  { s: 'SH601607', m: 'CN', cn: '上海医药', en: 'SHANGHAI PHARMA' },
  { s: 'SH600016', m: 'CN', cn: '民生银行', en: 'MINSHENG BANK' },
  { s: 'SH601166', m: 'CN', cn: '兴业银行', en: 'INDUSTRIAL BANK' },
  { s: 'SH600000', m: 'CN', cn: '浦发银行', en: 'SPD BANK' },
  { s: 'SH601328', m: 'CN', cn: '交通银行', en: 'BANK OF COMMUNICATIONS' },
  { s: 'SH601658', m: 'CN', cn: '邮储银行', en: 'PSBC' },
  { s: 'SH600585', m: 'CN', cn: '海螺水泥', en: 'CONCH CEMENT' },
  { s: 'SH601088', m: 'CN', cn: '中国神华', en: 'CHINA SHENHUA' },
  { s: 'SH600031', m: 'CN', cn: '三一重工', en: 'SANY' },
  { s: 'SH600104', m: 'CN', cn: '上汽集团', en: 'SAIC' },
  { s: 'SH601633', m: 'CN', cn: '长城汽车', en: 'GREAT WALL' },
  { s: 'SZ002371', m: 'CN', cn: '北方华创', en: 'NAURA' },
  { s: 'SH688012', m: 'CN', cn: '中微公司', en: 'AMEC' },
  { s: 'SH688008', m: 'CN', cn: '澜起科技', en: 'MONTAGE' },
  { s: 'SZ000977', m: 'CN', cn: '浪潮信息', en: 'INSPUR' },
  { s: 'SZ002230', m: 'CN', cn: '科大讯飞', en: 'IFLYTEK' },
  { s: 'SH600570', m: 'CN', cn: '恒生电子', en: 'HUNDSUN' },
  { s: 'SH600588', m: 'CN', cn: '用友网络', en: 'YONYOU' },
  { s: 'SZ000100', m: 'CN', cn: 'TCL科技', en: 'TCL' },
  { s: 'SH601138', m: 'CN', cn: '工业富联', en: 'FOXCONN INDUSTRIAL' },
  { s: 'SH600690', m: 'CN', cn: '海尔智家', en: 'HAIER' },
  { s: 'SH603501', m: 'CN', cn: '韦尔股份', en: 'WILL SEMI' },
  { s: 'SH688041', m: 'CN', cn: '海光信息', en: 'HYGON' },
  { s: 'SH688256', m: 'CN', cn: '寒武纪', en: 'CAMBRICON' },
  { s: 'SH601127', m: 'CN', cn: '赛力斯', en: 'SERES' },
  { s: 'SZ002050', m: 'CN', cn: '三花智控', en: 'SANHUA' }
];

// 热门推荐：美股 / 港股 / A 股混合
var HOT = [
  'HK00700', 'SH600519', 'SZ300750', 'SZ002594',
  'HK09988', 'HK01810', 'HK03690', 'SZ000858',
  'MSFT', 'GOOGL', 'AMZN', 'META'
];
var MAX_RESULTS = 8;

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
  for (var i = 0; i < LIST.length; i += 1) {
    if (LIST[i].s === symbol) {
      return { s: LIST[i].s, m: LIST[i].m, cn: LIST[i].cn, en: LIST[i].en };
    }
  }
  return null;
}

function nameOf(symbol) {
  var entry = bySymbol(symbol);
  return entry ? entry.cn : symbol;
}

function scoreOf(item, q, numeric, padded) {
  if (item.s === q) {
    return 0;
  }
  var market = item.m;
  var digits = market === 'US' ? '' : item.s.substring(2);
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
    if (item.en.indexOf(q) >= 0) {
      return 4;
    }
    if (item.cn.indexOf(q) >= 0) {
      return 5;
    }
    return -1;
  }
  if (item.s.indexOf(q) === 0) {
    return 1;
  }
  if (item.en.indexOf(q) === 0) {
    return 2;
  }
  if (item.en.indexOf(' ' + q) >= 0) {
    return 3;
  }
  if (item.en.indexOf(q) >= 0) {
    return 4;
  }
  if (item.cn.indexOf(q) >= 0) {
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
  var scored = [];
  for (var i = 0; i < LIST.length; i += 1) {
    var item = LIST[i];
    var score = scoreOf(item, q, numeric, padded);
    if (score >= 0) {
      scored.push({ score: score, order: i, s: item.s, m: item.m, cn: item.cn, en: item.en });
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