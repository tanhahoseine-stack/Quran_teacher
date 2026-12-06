/* Quran Recitation Tracker (ردیاب تلاوت قرآن)
 * Track daily Quran recitation by page or surah, with a khatm progress map,
 * goals, streaks, verse counting, daily recitation rank and reports.
 * Data lives in plain Markdown notes in your vault.
 * No network access, no telemetry.
 */
"use strict";
const { Plugin, ItemView, PluginSettingTab, Setting, MarkdownRenderChild, Notice, TFile, Vault, normalizePath, debounce } = require("obsidian");

const VIEW_TYPE = "quran-recitation-tracker-view";
const QUICK_VIEW_TYPE = "quran-recitation-tracker-quick";   // سایدبار: ثبت سریع
const CODE_BLOCK = "quran-tracker";
const WEEKDAYS = ["یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه", "شنبه"];   // مطابق Date.getDay()
const WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5];                                                  // هفته از شنبه شروع می‌شود

// ---- داده‌ی سوره‌ها (مصحف مدینه، ۶۰۴ صفحه) ----
const SURAH_NAMES = "فاتحه|بقره|آل‌عمران|نساء|مائده|انعام|اعراف|انفال|توبه|یونس|هود|یوسف|رعد|ابراهیم|حجر|نحل|اسراء|کهف|مریم|طه|انبیاء|حج|مؤمنون|نور|فرقان|شعراء|نمل|قصص|عنکبوت|روم|لقمان|سجده|احزاب|سبأ|فاطر|یس|صافات|ص|زمر|غافر|فصلت|شوری|زخرف|دخان|جاثیه|احقاف|محمد|فتح|حجرات|ق|ذاریات|طور|نجم|قمر|الرحمن|واقعه|حدید|مجادله|حشر|ممتحنه|صف|جمعه|منافقون|تغابن|طلاق|تحریم|ملک|قلم|حاقه|معارج|نوح|جن|مزمل|مدثر|قیامه|انسان|مرسلات|نبأ|نازعات|عبس|تکویر|انفطار|مطففین|انشقاق|بروج|طارق|اعلی|غاشیه|فجر|بلد|شمس|لیل|ضحی|شرح|تین|علق|قدر|بینه|زلزله|عادیات|قارعه|تکاثر|عصر|همزه|فیل|قریش|ماعون|کوثر|کافرون|نصر|مسد|اخلاص|فلق|ناس".split("|");
const SURAH_START = "1,2,50,77,106,128,151,177,187,208,221,235,249,255,262,267,282,293,305,312,322,332,342,350,359,367,377,385,396,404,411,415,418,428,434,440,446,453,458,467,477,483,489,496,499,502,507,511,515,518,520,523,526,528,531,534,537,542,545,549,551,553,554,556,558,560,562,564,566,568,570,572,574,575,577,578,580,582,583,585,586,587,587,589,590,591,591,592,593,594,595,595,596,596,597,597,598,598,599,599,600,600,601,601,601,602,602,602,603,603,603,604,604,604".split(",").map(Number);
// ---- آیه‌های هر صفحه (مصحف مدینه، حفص عن عاصم، ۶۰۴ صفحه · ۶۲۳۶ آیه) ----
// PAGE_FIRST[p] = شماره‌ی سراسری (۱ تا ۶۲۳۶) اولین آیه‌ای که در صفحه‌ی p شروع می‌شود؛ PAGE_FIRST[605] = ۶۲۳۷ (پایان قرآن).
// منبع: PageList در کتابخانه‌ی quran-meta (حفص). آیه‌ای که در یک صفحه شروع می‌شود و به صفحه‌ی بعد ادامه دارد، جزو همان صفحه‌ای که شروع شده حساب می‌شود.
const PAGE_FIRST = [0, 1,8,13,24,32,37,45,56,65,69,77,84,91,96,101,109,113,120,127,134,142,149,153,161,171,177,184,189,194,198,204,210,218,223,227,232,238,241,245,253,256,260,264,267,272,277,282,289,290,294,303,309,316,323,331,339,346,355,364,371,377,385,394,402,409,415,426,434,442,447,451,459,467,474,480,488,494,500,505,508,513,517,520,527,531,538,545,553,559,568,573,580,585,588,595,599,607,615,621,628,634,641,648,656,664,669,672,675,679,683,687,693,701,706,711,715,720,727,734,740,746,752,759,765,773,778,783,790,798,808,817,825,834,842,849,858,863,871,880,884,891,900,908,914,921,927,932,936,941,947,955,966,977,985,992,998,1006,1012,1022,1028,1036,1042,1050,1059,1075,1085,1092,1098,1104,1110,1114,1118,1125,1133,1142,1150,1161,1169,1177,1186,1194,1201,1206,1213,1222,1230,1236,1242,1249,1256,1262,1267,1272,1276,1283,1290,1297,1304,1308,1315,1322,1329,1335,1342,1347,1353,1358,1365,1371,1379,1385,1390,1398,1407,1418,1426,1435,1443,1453,1462,1471,1479,1486,1493,1502,1511,1519,1527,1536,1545,1555,1562,1571,1582,1591,1601,1611,1619,1627,1634,1640,1649,1660,1666,1675,1683,1692,1700,1708,1713,1721,1726,1736,1742,1750,1756,1761,1769,1775,1784,1793,1803,1818,1834,1854,1873,1893,1908,1916,1928,1936,1944,1956,1966,1974,1981,1989,1995,2004,2012,2020,2030,2037,2047,2057,2068,2079,2088,2096,2105,2116,2126,2134,2145,2156,2161,2168,2175,2186,2194,2202,2215,2224,2238,2251,2262,2276,2289,2302,2315,2327,2346,2361,2386,2400,2413,2425,2436,2447,2462,2474,2484,2494,2508,2519,2528,2541,2556,2565,2574,2585,2596,2601,2611,2619,2626,2634,2642,2651,2660,2668,2674,2691,2701,2716,2733,2748,2763,2778,2792,2802,2812,2819,2823,2828,2835,2845,2850,2853,2858,2867,2876,2888,2899,2911,2923,2933,2952,2972,2993,3016,3044,3069,3092,3116,3139,3160,3173,3182,3195,3204,3215,3223,3236,3248,3258,3266,3274,3281,3288,3296,3303,3312,3323,3330,3337,3347,3355,3364,3371,3379,3386,3393,3404,3415,3425,3434,3442,3451,3460,3470,3481,3489,3498,3504,3515,3524,3534,3540,3549,3556,3564,3569,3577,3584,3588,3596,3607,3614,3621,3629,3638,3646,3655,3664,3672,3679,3691,3699,3705,3718,3733,3746,3760,3776,3789,3813,3840,3865,3891,3915,3942,3971,3987,3997,4013,4032,4054,4064,4069,4080,4090,4099,4106,4115,4126,4133,4141,4150,4159,4167,4174,4183,4192,4200,4211,4219,4230,4239,4248,4257,4265,4273,4283,4288,4295,4304,4317,4324,4336,4348,4359,4373,4386,4399,4415,4433,4454,4474,4487,4496,4506,4516,4525,4531,4539,4546,4557,4565,4575,4584,4593,4599,4607,4612,4617,4624,4631,4646,4666,4682,4706,4727,4750,4767,4785,4811,4829,4853,4874,4896,4918,4942,4969,4996,5030,5056,5079,5087,5094,5100,5105,5111,5116,5126,5130,5136,5143,5151,5156,5162,5169,5178,5186,5193,5200,5209,5218,5223,5230,5237,5242,5254,5268,5287,5314,5332,5358,5386,5415,5430,5448,5461,5476,5495,5513,5543,5571,5597,5617,5642,5673,5703,5728,5759,5801,5830,5855,5883,5910,5932,5964,5994,6017,6044,6073,6099,6126,6138,6156,6177,6194,6208,6222,6237];
// تعداد آیه‌های هر سوره (۱۱۴ سوره)
const SURAH_AYAHS = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];
const normName = s => String(s ?? "").replace(/[\u200c\s]/g, "").replace(/ؤ/g, "و").replace(/[أإآ]/g, "ا").replace(/ي/g, "ی").replace(/ك/g, "ک");
const surahByName = nm => SURAH_NAMES.findIndex(x => normName(x) === normName(nm)) + 1;   // ۰ = پیدا نشد

// ---- رتبه‌ی قرائتِ روزانه ----
// طبق روایت امام باقر (علیه‌السلام) از رسول خدا (صلی‌الله‌علیه‌وآله)؛ الکافی، جلد ۲، صفحه ۶۱۲:
// ۱۰ آیه: از غافلین نوشته نمی‌شود · ۵۰: ذاکرین · ۱۰۰: قانتین · ۲۰۰: خاشعین · ۳۰۰: فائزین · ۵۰۰: مجتهدین · ۱۰۰۰: یک قنطار طلا
const TIERS = [
  { n: 10, name: "از غافلین نیست", icon: "🌱", full: "از جمله‌ی غافلین نوشته نمی‌شود" },
  { n: 50, name: "ذاکرین", icon: "📿", full: "در زمره‌ی ذاکرین نوشته می‌شود" },
  { n: 100, name: "قانتین", icon: "🤲", full: "در زمره‌ی قانتین (فرمانبرداران) نوشته می‌شود" },
  { n: 200, name: "خاشعین", icon: "🌙", full: "از خاشعین نوشته می‌شود" },
  { n: 300, name: "فائزین", icon: "🌟", full: "از فائزین نوشته می‌شود" },
  { n: 500, name: "مجتهدین", icon: "🏅", full: "از مجتهدین نوشته می‌شود" },
  { n: 1000, name: "قنطار", icon: "🏆", full: "یک قنطار طلا برایش نوشته می‌شود" },
];
const tierIdx = ay => { let r = -1; for (let i = 0; i < TIERS.length; i++) if (ay >= TIERS[i].n) r = i; return r; };   // ۱- = کمتر از ۱۰ آیه
const tierName = ay => { const i = tierIdx(ay); return i < 0 ? "" : TIERS[i].name; };
const tierTxt = ay => { const n = tierName(ay); return n ? ` · 🏅 ${n}` : ""; };   // برای نوشتن در یادداشت روزانه

const DEFAULTS = {
  goal: 8,                         // هدف روزانه (صفحه)
  perDay: false,                   // هدف جداگانه برای هر روز هفته
  dayGoals: [8, 8, 8, 8, 8, 8, 8], // به ترتیب Date.getDay(): یکشنبه … شنبه
  heatWeeks: 16,
  etaDays: 14,
  digits: "fa",                    // fa | en
  defaultMapTab: "juz",            // juz | surah
  reflection: false,               // پرسش‌های اختیاری پایان روز
  showTranslation: true,
  show: { verse: true, links: true, tiles: true, tier: true, reports: true, map: true, week: true, heat: true, stats: true },
  surahFavs: ["مؤمنون", "واقعه", "جمعه", "فتح"],
  surahWeekly: { 4: ["واقعه", "جمعه"], 5: ["مؤمنون"] },
  dailyPattern: "Quran Recitation Tracker/{date}.md",
  dailyTemplate: "",
  trackerNoteName: "ردیاب تلاوت قرآن",
};

const clamp = (v, a, b, def) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : def; };
const parseNames = v => (Array.isArray(v) ? v : String(v ?? "").split(/[،,\n]/)).map(x => String(x).trim()).filter(Boolean);

// ======================= ساخت DOM بدون تنظیم مستقیم HTML =======================
// قالب‌های داخلی افزونه رشته‌ی HTML هستند؛ این تابع آن‌ها را فقط با createElement / createTextNode / setAttribute
// به گره‌های DOM تبدیل می‌کند (هیچ رشته‌ی HTML مستقیماً در صفحه گذاشته نمی‌شود). برچسب‌های خطرناک و ویژگی‌های on* نادیده گرفته می‌شوند
// و style فقط برای چند متغیر/ویژگیِ عددی (از راه setCssProps) پذیرفته می‌شود.
const VOID_TAGS = new Set(["input", "br", "hr", "img", "wbr"]);
const BLOCKED_TAGS = new Set(["script", "style", "iframe", "object", "embed", "link", "meta", "base", "form"]);
const CSS_NAME_OK = /^(--[a-z][a-z-]*|width|height)$/;
const CSS_VALUE_OK = /^[-\d.]+(%|px|em)?$/;
const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0" };
const decodeEntities = s => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
  if (e[0] === "#") { const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m; }
  return ENTITIES[e.toLowerCase()] ?? m;
});
const TAG_RE = /<(\/?)([a-zA-Z][\w-]*)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|([^<]+)|</g;
const ATTR_RE = /([^\s=>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;

function applyStyle(el, css) {
  const props = {};
  for (const part of css.split(";")) {
    const i = part.indexOf(":");
    if (i < 0) continue;
    const k = part.slice(0, i).trim().toLowerCase(), v = part.slice(i + 1).trim();
    if (CSS_NAME_OK.test(k) && CSS_VALUE_OK.test(v)) props[k] = v;
  }
  if (Object.keys(props).length) el.setCssProps(props);
}

function buildDom(doc, src) {
  const frag = doc.createDocumentFragment();
  const stack = [frag];
  const top = () => stack[stack.length - 1];
  TAG_RE.lastIndex = 0;
  let m;
  while ((m = TAG_RE.exec(src))) {
    if (m[5] !== undefined) { top().appendChild(doc.createTextNode(decodeEntities(m[5]))); continue; }
    if (m[2] === undefined) { top().appendChild(doc.createTextNode("<")); continue; }
    const tag = m[2].toLowerCase();
    if (m[1]) { if (stack.length > 1 && top().localName === tag) stack.pop(); continue; }
    if (BLOCKED_TAGS.has(tag)) continue;
    const el = doc.createElement(tag);
    for (const a of m[3].matchAll(ATTR_RE)) {
      const name = a[1].toLowerCase(), val = decodeEntities(a[2] ?? a[3] ?? a[4] ?? "");
      if (name.startsWith("on")) continue;
      if (name === "style") applyStyle(el, val);
      else el.setAttribute(name, val);
    }
    top().appendChild(el);
    if (!VOID_TAGS.has(tag) && !m[4]) stack.push(el);
  }
  return frag;
}

function fill(el, html) {
  el.empty();
  el.appendChild(buildDom(el.doc, html));
}

// ======================= ردیاب (هسته) =======================
function buildTracker(plugin, C, opts = {}) {
const APP = plugin.app;
const compact = !!opts.compact;   // سایدبار: فقط ثبت تلاوت و گزارش پایان روز

// ======================= تنظیمات (از صفحه‌ی تنظیمات پلاگین) =======================
const CFG = {};
const syncCfg = () => { for (const k of Object.keys(CFG)) delete CFG[k]; Object.assign(CFG, plugin.buildCfg()); };
syncCfg();
const TOTAL = CFG.pages;
// هدف هر روز (اگر «هدف جداگانه برای روزهای هفته» روشن باشد)
const goalOn = k => (CFG.goalByDay ? (CFG.goalByDay[dateOf(k).getDay()] ?? CFG["goal"]) : CFG["goal"]);
// مسیر یادداشت روزانه از روی الگوی تنظیمات
const dailyPath = key => {
  const [jy, jm, jd] = jOf(key), p2 = n => String(n).padStart(2, "0");
  return CFG.dailyPattern.replace(/\{date\}/g, key).replace(/\{jy\}/g, jy).replace(/\{jm\}/g, p2(jm)).replace(/\{jd\}/g, p2(jd));
};

// ======================= ابزارها =======================
const toEn = s => String(s ?? "").replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
const num = v => { const n = parseInt(toEn(v).replace(/[^0-9]/g, ""), 10); return Number.isNaN(n) ? null : n; };
const fa = n => Number(n).toLocaleString(CFG.digits === "en" ? "en-US" : "fa-IR");
const fa1 = n => Number(n).toLocaleString(CFG.digits === "en" ? "en-US" : "fa-IR", { maximumFractionDigits: 1 });
const fd = s => String(s).replace(/\d/g, d => CFG.digits === "en" ? d : "۰۱۲۳۴۵۶۷۸۹"[d]);
const esc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const pad = n => String(n).padStart(2, "0");
// فیلد درون‌خطی دیتاویو: [کلید:: مقدار] یا (کلید:: مقدار)
const fld = (s, k) => { const m = String(s).match(new RegExp("[\\[(]" + k + "::\\s*([^\\])]*)[\\])]")); return m ? m[1].trim() : null; };
const FM_RE = /^---\r?\n[\s\S]*?\r?\n---\r?\n?/;
const minutesOf = s => {
  s = toEn(s);
  const p = s.match(/\(\s*(\d+)\s*دقیقه\s*\)/); if (p) return +p[1];
  const h = s.match(/(\d+)\s*ساعت/), m = s.match(/(\d+)\s*دقیقه/);
  if (h || m) return (h ? +h[1] * 60 : 0) + (m ? +m[1] : 0);
  return num(s);
};

// وضعیت فرم (برای اینکه با تازه‌شدن خودکار دیتاویو، چیزی که تایپ کرده‌ای پاک نشود)
const S = compact ? plugin.uiSide : plugin.ui;

// ======================= تاریخ (میلادی ⇄ شمسی) =======================
function g2j(gy, gm, gd) {
  const gdm = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  let jy = gy > 1600 ? 979 : 0;
  gy -= gy > 1600 ? 1600 : 621;
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days = 365 * gy + Math.floor((gy2 + 3) / 4) - Math.floor((gy2 + 99) / 100) + Math.floor((gy2 + 399) / 400) - 80 + gd + gdm[gm - 1];
  jy += 33 * Math.floor(days / 12053); days %= 12053;
  jy += 4 * Math.floor(days / 1461); days %= 1461;
  if (days > 365) { jy += Math.floor((days - 1) / 365); days = (days - 1) % 365; }
  const jm = days < 186 ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
  const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
  return [jy, jm, jd];
}
function j2g(jy, jm, jd) {
  jy += 1595;
  let days = -355668 + 365 * jy + Math.floor(jy / 33) * 8 + Math.floor(((jy % 33) + 3) / 4) + jd + (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);
  let gy = 400 * Math.floor(days / 146097); days %= 146097;
  if (days > 36524) { days--; gy += 100 * Math.floor(days / 36524); days %= 36524; if (days >= 365) days++; }
  gy += 4 * Math.floor(days / 1461); days %= 1461;
  if (days > 365) { gy += Math.floor((days - 1) / 365); days = (days - 1) % 365; }
  let gd = days + 1;
  const sal = [0, 31, ((gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let gm = 0;
  while (gm < 13 && gd > sal[gm]) { gd -= sal[gm]; gm++; }
  return [gy, gm, gd];
}
const JM = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];
const WD_UI = ["یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه", "شنبه"];
const WD_SHORT = ["ی", "د", "س", "چ", "پ", "ج", "ش"];

const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dateOf = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d, 12); };
const addDays = (k, n) => { const d = dateOf(k); d.setDate(d.getDate() + n); return keyOf(d); };
const diffDays = (a, b) => Math.round((dateOf(b) - dateOf(a)) / 86400000);
const todayKey = () => keyOf(new Date());
const jOf = k => { const [y, m, d] = k.split("-").map(Number); return g2j(y, m, d); };
const jShort = k => { const [, m, d] = jOf(k); return `${fd(d)} ${JM[m - 1]}`; };
const jDate = k => { const [y, m, d] = jOf(k); return `${fd(d)} ${JM[m - 1]} ${fd(y)}`; };
const jFull = k => `${WD_UI[dateOf(k).getDay()]} ${jDate(k)}`;
// ======================= داده‌های قرآن (۶۰۴ صفحه) =======================
// سوره‌ای که با پایان صفحه‌ی p به آن رسیده‌ای (آخرین سوره‌ای که آغازش تا صفحه‌ی p آمده)
const surahIdxAt = p => { let r = 0; for (let i = 0; i < SURAH_START.length; i++) if (SURAH_START[i] <= p) r = i; return r; };
const surahAt = p => SURAH_NAMES[surahIdxAt(p)];
// ---- سوره‌خوانی ----
// صفحه‌ی شروع/پایان هر سوره (i از ۰ شروع می‌شود). پایان = یک صفحه قبل از شروعِ سوره‌ی بعد؛ اگر سوره‌ی بعد در همان صفحه شروع شود، همان صفحه.
const surahStart = i => SURAH_START[i];
const surahEnd = i => {
  const fix = CFG.surahEndFix[i + 1]; if (fix != null) return fix;
  if (i >= SURAH_START.length - 1) return TOTAL;
  const nx = SURAH_START[i + 1];
  return nx === SURAH_START[i] ? nx : nx - 1;
};
// تعداد آیه‌ی صفحه‌های a تا b (آیه‌هایی که آغازشان در این صفحه‌ها می‌افتد)
const ayahsBetween = (a, b) => { const x = Math.max(1, a), y = Math.min(TOTAL, b); return y < x ? 0 : PAGE_FIRST[y + 1] - PAGE_FIRST[x]; };
// تعداد آیه‌ی یک ثبت: سوره‌خوانیِ کامل = تعداد دقیق آیه‌های سوره (چون چند سوره‌ی کوتاه ممکن است در یک صفحه باشند)، وگرنه بر اساس صفحه‌ها
const ayahsOf = s => (s.surah && s.from === surahStart(s.surah - 1) && s.to === surahEnd(s.surah - 1)) ? SURAH_AYAHS[s.surah - 1] : ayahsBetween(s.from, s.to);
const surahOf = l => { const n = num(fld(l, "سوره")); return n >= 1 && n <= 114 ? n : null; };
// ثبتِ سوره‌خوانی: نشانگر (سوره:: N) دارد و در موقعیت ختم حساب نمی‌شود، اما جزو صفحه‌های همان روز است
const surahLine = (from, to, sn, batch = "") => `- 📖 ص (از:: ${from}) تا (تا:: ${to}) — ${fd(to - from + 1)} صفحه · ${fd(ayahsOf({ from, to, surah: sn }))} آیه · 🕌 سوره‌خوانی: ${SURAH_NAMES[sn - 1]} (سوره:: ${sn}) · جزء ${fd(juzAt(from))}${batch ? ` %%b:${batch}%%` : ""}`;
// متن «۱. امروز چند صفحه خواندم؟» وقتی سوره‌خوانی هم هست: مجموع + صفحه‌خوانی + سوره‌خوانی جدا
function breakdownText(d) {
  const kh = d.sess.filter(s => !s.surah), su = d.sess.filter(s => s.surah);
  const pg = a => a.reduce((x, s) => x + s.to - s.from + 1, 0);
  const ay = a => a.reduce((x, s) => x + ayahsOf(s), 0);
  const by = {}, byAy = {};
  for (const s of su) { by[s.surah] = (by[s.surah] || 0) + s.to - s.from + 1; byAy[s.surah] = (byAy[s.surah] || 0) + ayahsOf(s); }
  const surahTxt = Object.keys(by).map(k => `${SURAH_NAMES[k - 1]} ${fd(by[k])} صفحه · ${fd(byAy[k])} آیه`).join("، ");
  return [
    `${fd(d.pages)} صفحه · ${fd(d.ayahs)} آیه${tierTxt(d.ayahs)} (مجموع)`,
    `- 📗 صفحه‌خوانی (ادامه‌ی ختم): ${fd(pg(kh))} صفحه · ${fd(ay(kh))} آیه` + (kh.length ? ` (${kh.map(s => `ص ${fd(s.from)} تا ${fd(s.to)}`).join("، ")})` : ""),
    `- 🕌 سوره‌خوانی: ${fd(pg(su))} صفحه · ${fd(ay(su))} آیه — ${surahTxt}`,
  ].join("\n");
}
const juzAt = p => p < 22 ? 1 : Math.min(30, Math.floor((p - 2) / 20) + 1);
const juzStart = j => j === 1 ? 1 : 2 + 20 * (j - 1);
const juzEnd = j => j === 30 ? TOTAL : juzStart(j + 1) - 1;

const VERSES = [
  { a: "وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا", tr: "و قرآن را شمرده و آهسته بخوان", src: "مزمل ۴" },
  { a: "أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ", tr: "آگاه باشید، تنها با یاد خدا دل‌ها آرام می‌گیرد", src: "رعد ۲۸" },
  { a: "وَنُنَزِّلُ مِنَ الْقُرْآنِ مَا هُوَ شِفَاءٌ وَرَحْمَةٌ لِّلْمُؤْمِنِينَ", tr: "و از قرآن آنچه شفا و رحمت است برای مؤمنان نازل می‌کنیم", src: "اسراء ۸۲" },
  { a: "إِنَّ هَٰذَا الْقُرْآنَ يَهْدِي لِلَّتِي هِيَ أَقْوَمُ", tr: "همانا این قرآن به استوارترین راه هدایت می‌کند", src: "اسراء ۹" },
  { a: "وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِن مُّدَّكِرٍ", tr: "و به‌راستی قرآن را برای یادآوری آسان کردیم؛ پس آیا پندگیرنده‌ای هست؟", src: "قمر ۱۷" },
  { a: "كِتَابٌ أَنزَلْنَاهُ إِلَيْكَ مُبَارَكٌ لِّيَدَّبَّرُوا آيَاتِهِ", tr: "کتابی مبارک که به سوی تو نازل کردیم تا در آیاتش تدبر کنند", src: "ص ۲۹" },
  { a: "أَفَلَا يَتَدَبَّرُونَ الْقُرْآنَ", tr: "آیا در قرآن تدبر نمی‌کنند؟", src: "محمد ۲۴" },
  { a: "فَاقْرَءُوا مَا تَيَسَّرَ مِنَ الْقُرْآنِ", tr: "پس آنچه از قرآن برایتان میسر است بخوانید", src: "مزمل ۲۰" },
  { a: "وَإِذَا تُلِيَتْ عَلَيْهِمْ آيَاتُهُ زَادَتْهُمْ إِيمَانًا", tr: "و چون آیاتش بر آنان خوانده شود، ایمانشان را می‌افزاید", src: "انفال ۲" },
];

// مانع‌های پرتکرار (برای آمار و دکمه‌های فرم)
const OBST = [
  ["گوشی و فضای مجازی", /گوشی|فضای\s*مجازی|شبکه/],
  ["بی‌برنامگی", /بی[\s\u200c]*برنامگی/],
  ["تنبلی", /تنبلی/],
  ["کافی دانستن", /کافی\s*دانستن/],
  ["کم‌توجهی", /کم[\s\u200c]*توجهی/],
  ["فراموشی", /فراموشی/],
  ["خستگی", /خستگی/],
  ["کم‌توفیقی", /کم[\s\u200c]*توفیقی/],
];

// ======================= ساختار یادداشت روزانه =======================
const H_Q = "## گزارش قرآن";
const Q1_RE = /^\s*(\*\*)?\s*[۱1][.)]\s*امروز چند صفحه/;
const Q5_RE = /مهم.?ترین چیزی که امروز نذاشت/;
const isSess = l => l.includes("📖") && /^\s*[-*+]\s/.test(l) && num(fld(l, "از")) != null && num(fld(l, "تا")) != null;

function sectionRange(lines, heading) {
  const i = lines.findIndex(l => l.trim() === heading);
  if (i < 0) return null;
  let j = lines.findIndex((l, idx) => idx > i && /^##\s/.test(l));
  if (j < 0) j = lines.length;
  return [i, j];
}
const clean = s => String(s ?? "").replace(/[()\[\]\r\n]+/g, " ").replace(/\s+/g, " ").trim();

// ۵ پرسش (بدون خط خالی انتهایی)
function qaLines(pagesInfo, rep) {
  const q = (n, t) => `**${n}. ${t}**`;
  const soc = rep.social, nec = rep.nec;
  if (!CFG.reflection) return [q("۱", "امروز چند صفحه قرآن خوندم؟"), pagesInfo];
  return [
    q("۱", "امروز چند صفحه قرآن خوندم؟"), pagesInfo, "",
    q("۲", "امروز تقریباً چند دقیقه توی فضای مجازی بودم؟"), soc != null ? `(فضای_مجازی:: ${soc}) دقیقه` : "—", "",
    q("۳", "چقدر از این زمان برای کارهای ضروری، درسی یا شغلی بود و چقدرش استفاده غیرضروری؟"),
    nec != null ? `(ضروری:: ${nec}) دقیقه ضروری` + (soc != null ? ` · ${fd(Math.max(0, soc - nec))} دقیقه غیرضروری` : "") : "—", "",
    q("۴", "امروز چند بار تونستم به‌جای اینکه بی‌هدف برم سراغ فضای مجازی، قرآن بخونم؟"), rep.repl != null ? `(جایگزینی:: ${rep.repl}) بار` : "—", "",
    q("۵", "مهم‌ترین چیزی که امروز نذاشت بیشتر قرآن بخونم چی بود؟"), rep.obst ? `(مانع:: ${clean(rep.obst)})` : "—",
  ];
}
const quranSkeleton = () => [H_Q, "", "> این بخش را افزونه‌ی ردیاب تلاوت قرآن پر می‌کند.", "", ...qaLines("۰ صفحه", {}), ""];

// اگر یادداشت بخش «گزارش قرآن» را ندارد، در انتهای آن اضافه‌اش می‌کند
function ensureStructure(text) {
  const nl = text.includes("\r\n") ? "\r\n" : "\n";
  const lines = text.split(/\r?\n/);
  if (lines.some(l => l.trim() === H_Q)) return text;
  let at = lines.length;
  while (at > 0 && lines[at - 1].trim() === "") at--;
  lines.splice(at, lines.length - at, "", ...quranSkeleton());
  return lines.join(nl);
}

function insertSession(text, line) {
  const nl = text.includes("\r\n") ? "\r\n" : "\n";
  const lines = text.split(/\r?\n/);
  const r = sectionRange(lines, H_Q);
  let last = -1;
  for (let i = r[0] + 1; i < r[1]; i++) if (isSess(lines[i])) last = i;
  if (last >= 0) lines.splice(last + 1, 0, line);
  else {
    let qi = -1;
    for (let i = r[0] + 1; i < r[1]; i++) if (Q1_RE.test(lines[i])) { qi = i; break; }
    if (qi < 0) qi = r[1];
    const ins = [line, ""];
    if (qi > 0 && lines[qi - 1].trim() !== "") ins.unshift("");
    lines.splice(qi, 0, ...ins);
  }
  return lines.join(nl);
}

function removeLastSession(text) {
  const nl = text.includes("\r\n") ? "\r\n" : "\n";
  const lines = text.split(/\r?\n/);
  const r = sectionRange(lines, H_Q);
  if (!r) return null;
  let last = -1;
  for (let i = r[0] + 1; i < r[1]; i++) if (isSess(lines[i])) last = i;
  if (last < 0) return null;
  const bm = lines[last].match(/%%b:(\w+)%%/);   // ثبت گروهیِ سوره‌ها یک‌جا برمی‌گردد
  if (bm) { for (let i = r[1] - 1; i > r[0]; i--) if (isSess(lines[i]) && lines[i].includes("%%b:" + bm[1] + "%%")) lines.splice(i, 1); }
  else lines.splice(last, 1);
  return lines.join(nl);
}

function writeReport(text, rep) {
  const nl = text.includes("\r\n") ? "\r\n" : "\n";
  const d = deriveDay(text);
  const rngs = d.sess.length ? ` (${d.sess.map(s => `${s.surah ? "سوره‌ی " + SURAH_NAMES[s.surah - 1] + ": " : ""}ص ${fd(s.from)} تا ${fd(s.to)}`).join("، ")})` : "";
  const block = qaLines(d.sess.some(s => s.surah) ? breakdownText(d) : `${fd(d.pages)} صفحه · ${fd(d.ayahs)} آیه${tierTxt(d.ayahs)}${rngs}`, rep);
  const lines = text.split(/\r?\n/);
  const r = sectionRange(lines, H_Q);
  let qi = -1;
  for (let i = r[0] + 1; i < r[1]; i++) if (Q1_RE.test(lines[i])) { qi = i; break; }
  if (qi < 0) {
    let at = r[1];
    while (at > r[0] + 1 && lines[at - 1].trim() === "") at--;
    lines.splice(at, 0, "", ...block, "");
  } else {
    let end = qi + 1;
    if (!CFG.reflection) {
      while (end < r[1] && lines[end].trim() !== "") end++;     // فقط بلوک «۱»؛ پاسخ‌های قبلیِ پرسش‌های ۲ تا ۵ دست‌نخورده می‌مانند
    } else {
      let q5 = -1;
      for (let i = qi; i < r[1]; i++) if (Q5_RE.test(lines[i])) { q5 = i; break; }
      end = r[1];
      if (q5 >= 0) {
        end = q5 + 1;
        while (end < r[1] && lines[end].trim() === "") end++;
        while (end < r[1] && lines[end].trim() !== "") end++;
      }
    }
    lines.splice(qi, end - qi, ...block);
  }
  return lines.join(nl);
}

// ======================= خواندن گزارش‌ها =======================
function deriveDay(text) {
  const body = text.replace(FM_RE, "");
  const lines = body.split(/\r?\n/);
  const rep = { social: null, nec: null, repl: null, obst: "" };
  const sess = [];
  const r = sectionRange(lines, H_Q);
  if (!r) return { sess, pages: 0, ayahs: 0, rep };
  const sec = lines.slice(r[0] + 1, r[1]);
  for (const l of sec) if (isSess(l)) { const a = num(fld(l, "از")), b = num(fld(l, "تا")); if (a >= 1 && b >= a && b <= TOTAL) sess.push({ from: a, to: b, surah: surahOf(l) }); }
  for (const x of sess) x.ay = ayahsOf(x);
  const st = sec.join("\n");
  rep.social = num(fld(st, "فضای_مجازی")); rep.nec = num(fld(st, "ضروری"));
  rep.repl = num(fld(st, "جایگزینی")); rep.obst = fld(st, "مانع") || "";
  return { sess, pages: sess.reduce((s, x) => s + x.to - x.from + 1, 0), ayahs: sess.reduce((s, x) => s + x.ay, 0), rep };
}

// فایل‌های markdown داخل پوشه‌ی ریشه‌ی الگوی مسیر (یا کل ولت اگر الگو با { شروع شود)
function dailyFiles() {
  const root = CFG.journal ? APP.vault.getFolderByPath(CFG.journal) : APP.vault.getRoot();
  const out = [];
  if (root) Vault.recurseChildren(root, f => { if (f instanceof TFile && f.extension === "md") out.push(f); });
  return out;
}

async function load() {
  const days = new Map();
  for (const f of dailyFiles()) {
    const m = toEn(f.basename).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) continue;
    const text = await APP.vault.cachedRead(f);
    if (!text.includes("گزارش قرآن")) continue;
    let key = m[0];
    if (+m[1] < 1700) { const [gy, gm, gd] = j2g(+m[1], +m[2], +m[3]); key = `${gy}-${pad(gm)}-${pad(gd)}`; }
    days.set(key, { key, file: f, ...deriveDay(text) });
  }
  return days;
}

function compute(days, tk) {
  const keys = [...days.keys()].sort();
  const sessions = [];
  const surahSess = [], surahReads = {};
  for (const k of keys) for (const s of days.get(k).sess) {
    if (s.surah) { surahSess.push({ key: k, from: s.from, to: s.to, surah: s.surah, ay: s.ay }); surahReads[s.surah] = (surahReads[s.surah] || 0) + 1; }   // سوره‌خوانی: بیرون از مسیر ختم
    else sessions.push({ key: k, from: s.from, to: s.to });
  }
  const pagesOn = k => days.get(k)?.pages ?? 0;
  const ok = k => pagesOn(k) >= goalOn(k);
  let cur = 0, d = tk;
  if (!ok(d)) d = addDays(d, -1);
  while (ok(d)) { cur++; d = addDays(d, -1); }
  let best = 0, run = 0, prev = null;
  for (const k of keys.filter(ok)) { run = prev && diffDays(prev, k) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = k; }
  const ayOn = k => days.get(k)?.ayahs ?? 0;
  const tierDays = TIERS.map(() => 0);   // تعداد روزهایی که بالاترین رتبه‌شان این رتبه بوده
  for (const k of keys) { const i = tierIdx(ayOn(k)); if (i >= 0) tierDays[i]++; }
  let total = 0, active = 0, ayTotal = 0;
  for (const k of keys) { total += pagesOn(k); ayTotal += ayOn(k); if (pagesOn(k) > 0) active++; }
  let sum = 0;
  for (let i = 0; i < CFG.etaDays; i++) sum += pagesOn(addDays(tk, -i));
  const [jy, jm] = jOf(tk);
  let month = 0, ayMonth = 0;
  for (const k of keys) { const [y, m] = jOf(k); if (y === jy && m === jm) { month += pagesOn(k); ayMonth += ayOn(k); } }
  const soc = [];
  for (let i = 0; i < 7; i++) { const v = days.get(addDays(tk, -i))?.rep.social; if (v != null) soc.push(v); }
  const obs = OBST.map(([n, re]) => [n, keys.filter(k => re.test(days.get(k).rep.obst || "")).length]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
  return {
    keys, sessions, cur, best, total, active, avg: sum / CFG.etaDays, month, ayTotal, ayMonth, tierDays,
    socAvg: soc.length ? soc.reduce((a, b) => a + b, 0) / soc.length : null, obs,
    khatm: sessions.filter(s => s.to >= TOTAL).length, surahSess, surahReads,
    lastTo: sessions.length ? sessions[sessions.length - 1].to : null,
  };
}
const posAt = (sessions, key) => { let r = null; for (const s of sessions) if (s.key <= key) r = s.to; return r; };

// ======================= نوشتن در یادداشت روزانه =======================
async function ensureFolder(path) {
  let acc = "";
  for (const seg of path.split("/").filter(Boolean)) {
    acc = acc ? acc + "/" + seg : seg;
    if (!APP.vault.getFolderByPath(acc)) await APP.vault.createFolder(acc);
  }
}

function findDaily(key) {
  const direct = APP.vault.getFileByPath(normalizePath(dailyPath(key)));
  if (direct) return direct;
  return dailyFiles().find(f => toEn(f.basename).startsWith(key)) || null;   // نام فایل شمسی یا با پسوند اضافه
}

async function ensureDaily(key) {
  const ex = findDaily(key);
  if (ex) return ex;
  const full = normalizePath(dailyPath(key)), i = full.lastIndexOf("/");
  await ensureFolder(i > 0 ? full.slice(0, i) : "");
  const t = CFG.dailyTemplate ? APP.vault.getFileByPath(normalizePath(CFG.dailyTemplate)) : null;
  return await APP.vault.create(full, t ? await APP.vault.read(t) : "");
}

async function syncFrontmatter(file, text, key) {
  const d = deriveDay(text);
  await APP.fileManager.processFrontMatter(file, fm => {
    fm["قرآن_صفحات"] = d.pages;
    fm["قرآن_آیات"] = d.ayahs;
    const tn = tierName(d.ayahs);
    if (tn) fm["قرآن_رتبه"] = tn; else delete fm["قرآن_رتبه"];
    const kh = d.sess.filter(s => !s.surah);
    if (kh.length) fm["قرآن_تا_صفحه"] = kh[kh.length - 1].to;
    fm["قرآن_هدف_محقق"] = d.pages >= goalOn(key);
    if (d.rep.social != null) fm["قرآن_فضای_مجازی_دقیقه"] = d.rep.social;
  });
}

async function saveSession(key, from, to, surah = null) {
  const file = await ensureDaily(key);
  const line = `- 📖 ص (از:: ${from}) تا (تا:: ${to}) — ${fd(to - from + 1)} صفحه · ${fd(ayahsBetween(from, to))} آیه · سوره‌ی ${surahAt(to)} · جزء ${fd(juzAt(to))}`;
  let nt = "";
  await APP.vault.process(file, t => { const a = insertSession(ensureStructure(t), surah ? surahLine(from, to, surah) : line); nt = writeReport(a, deriveDay(a).rep); return nt; });
  await syncFrontmatter(file, nt, key);
  { const dd = deriveDay(nt); S.lastAy = dd.ayahs; return dd.pages; }
}

// ثبت چند سوره با هم (هر سوره یک خط؛ همه با یک شناسه‌ی گروه تا «برگرداندن» یک‌جا انجام شود)
async function saveSurahs(key, list) {
  const file = await ensureDaily(key);
  const batch = Date.now().toString(36);
  let nt = "";
  await APP.vault.process(file, t => {
    let a = ensureStructure(t);
    for (const sn of list) a = insertSession(a, surahLine(surahStart(sn - 1), surahEnd(sn - 1), sn, batch));
    nt = writeReport(a, deriveDay(a).rep);
    return nt;
  });
  await syncFrontmatter(file, nt, key);
  { const dd = deriveDay(nt); S.lastAy = dd.ayahs; return dd.pages; }
}

async function undoSession(key) {
  const file = findDaily(key);
  if (!file) return false;
  let nt = null;
  await APP.vault.process(file, t => { nt = removeLastSession(t); if (nt != null) nt = writeReport(nt, deriveDay(nt).rep); return nt ?? t; });
  if (nt == null) return false;
  await syncFrontmatter(file, nt, key);
  return true;
}

async function saveReport(key, rep) {
  const file = await ensureDaily(key);
  let nt = "";
  await APP.vault.process(file, t => (nt = writeReport(ensureStructure(t), rep)));
  await syncFrontmatter(file, nt, key);
}

// ======================= نمایش =======================
async function render() {
  if (!S.t || Date.now() - S.t > 15 * 60000) { for (const k of Object.keys(S)) delete S[k]; }   // فرم بعد از ۱۵ دقیقه بی‌حرکتی پاک می‌شود
  S.t = Date.now();
  const days = await load();
  const tk = todayKey();
  const off = Math.min(Math.max(S.off || 0, 0), 6);
  const tg = addDays(tk, -off);
  const st = compute(days, tk);
  const rec = days.get(tg);
  const tPages = rec?.pages ?? 0;
  const posT = posAt(st.sessions, tg);
  const defFrom = posT == null ? "" : String(posT >= TOTAL ? 1 : posT + 1);
  const pos = st.lastTo;
  const nextKh = posT == null ? null : (posT >= TOTAL ? 1 : posT + 1);   // صفحه‌ای که ختم باید از آن ادامه پیدا کند
  const surahMode = S.mode === "surah";
  const reportOn = !!CFG.reflection;                                  // تب «گزارش پایان روز» فقط وقتی پرسش‌ها فعال است
  const mt = reportOn && S.mt === "report" ? "report" : "log";        // تب اصلی: ثبت تلاوت | گزارش پایان روز
  const mapTab = (S.mapTab || CFG.defaultMapTab) === "surah" ? "surah" : "juz";
  const done = pos != null && pos >= TOTAL;
  const remain = pos == null ? null : (done ? 0 : TOTAL - pos);
  const pctDay = Math.min(100, Math.round(tPages / goalOn(tg) * 100));
  const dayLabel = off === 0 ? "امروز" : jShort(tg);
  const pagesOn = k => days.get(k)?.pages ?? 0;
  const v = VERSES[Math.floor(dateOf(tk).getTime() / 86400000) % VERSES.length];
  const sh = (t, sub) => `<div class="qn-sh"><span class="qn-st"><b class="qn-star sm"></b>${t}</span>${sub ?? ""}</div>`;

  // نقشه‌ی ۳۰ جزء
  const juz = [...Array(30)].map((_, i) => {
    const j = i + 1, s = juzStart(j), e = juzEnd(j);
    const f = pos == null ? 0 : Math.max(0, Math.min(1, (pos - s + 1) / (e - s + 1)));
    const cls = (f >= 1 ? " full" : "") + (pos != null && !done && juzAt(pos) === j ? " cur" : "");
    return `<div class="qn-juz${cls}" style="--f:${Math.round(f * 100)}%" title="جزء ${j} · ص ${s} تا ${e}">${fa(j)}</div>`;
  }).join("");

  // پیش‌بینی ختم
  // نقشه‌ی سوره‌ها (۱۱۴ سوره) بر اساس موقعیت ختم
  const curS = pos != null && !done ? surahIdxAt(pos) : -1;
  const surahsDone = pos == null ? 0 : SURAH_NAMES.filter((_, i) => pos >= surahEnd(i)).length;
  const surahCells = SURAH_NAMES.map((nm, i) => {
    const s = surahStart(i), e = surahEnd(i);
    const f = pos == null ? 0 : Math.max(0, Math.min(1, (pos - s + 1) / (e - s + 1)));
    const cnt = st.surahReads[i + 1] || 0;
    const cls = (f >= 1 ? " full" : "") + (i === curS ? " cur" : "") + (cnt ? " rd" : "");
    const tip = `سوره‌ی ${nm} · ص ${fa(s)}${e > s ? " تا " + fa(e) : ""}${cnt ? " · سوره‌خوانی: " + fa(cnt) + " بار" : ""}`;
    return `<div class="qn-sur${cls}" style="--f:${Math.round(f * 100)}%" title="${tip}"><small>${fa(i + 1)}</small><span>${nm}</span></div>`;
  }).join("");

  // پنل انتخاب سوره (حالت سوره‌خوانی)
  const wd = dateOf(tg).getDay();
  const sugg = (CFG.surahWeekly[wd] || []).map(surahByName).filter(Boolean);
  const favs = [...new Set([...sugg, ...CFG.surahFavs.map(surahByName).filter(Boolean)])];
  const doneToday = new Set((rec?.sess || []).filter(s => s.surah).map(s => s.surah));
  const favChips = favs.map(n => `<button class="qn-fv${sugg.includes(n) ? " sug" : ""}${(S.sel || []).includes(n) ? " on" : ""}" data-s="${n}">${sugg.includes(n) ? "⭐ " : ""}${SURAH_NAMES[n - 1]}${doneToday.has(n) ? " ✓" : ""}</button>`).join("");
  const surahPanel = `<div class="qn-spanel">
      <label>جستجوی سوره (نام یا شماره)<input class="qn-ssearch" type="text" autocomplete="off" placeholder="مثلاً بنویس «یو» ← یونس و یوسف می‌آید"></label>
      <div class="qn-sres"></div>
      ${favChips ? `<div class="qn-favs"><span class="qn-sub">سوره‌های ثابت:</span>${favChips}</div>` : ""}
      ${sugg.length ? `<div class="qn-sub">⭐ پیشنهاد ${dayLabel} (${WD_UI[wd]}): ${sugg.map(n => SURAH_NAMES[n - 1]).join("، ")}</div>` : ""}
      <div class="qn-selw"><div class="qn-sub">سوره‌های انتخاب‌شده (با کلیک حذف می‌شوند) — در پایان یک‌جا ثبت می‌شوند:</div><div class="qn-sel"></div></div>
    </div>`;

  // گزارش‌های تفکیکی: صفحه‌خوانی / سوره‌خوانی / مجموع
  const joinFa = a => a.length < 2 ? a.join("") : a.slice(0, -1).join("، ") + " و " + a[a.length - 1];
  const dayList = rec?.sess || [];
  const dayKh = dayList.filter(s => !s.surah);
  const daySurahs = {};
  for (const s of dayList) if (s.surah) daySurahs[s.surah] = (daySurahs[s.surah] || 0) + s.to - s.from + 1;
  const dsKeys = Object.keys(daySurahs).map(Number);
  const dsNames = dsKeys.map(k => SURAH_NAMES[k - 1]);
  const daySurahNote = dsNames.length ? `<small class="qn-dsn">🕌 ${dsNames.length > 1 ? "سوره‌های" : "سوره‌ی"} ${joinFa(dsNames)} را خواندی</small>` : "";
  const pgSum = a => a.reduce((x, s) => x + s.to - s.from + 1, 0);
  const dayKhPages = pgSum(dayKh), daySuPages = pgSum(dayList.filter(s => s.surah));
  const aySum = a => a.reduce((x, s) => x + ayahsOf(s), 0);
  const dayKhAy = aySum(dayKh), daySuAy = aySum(dayList.filter(s => s.surah)), dayAy = dayKhAy + daySuAy;
  const daySurahAy = {};
  for (const s of dayList) if (s.surah) daySurahAy[s.surah] = (daySurahAy[s.surah] || 0) + ayahsOf(s);
  const allBy = {};
  for (const s of st.surahSess) { const o = (allBy[s.surah] = allBy[s.surah] || { n: 0, p: 0, a: 0 }); o.n++; o.p += s.to - s.from + 1; o.a += s.ay; }
  const allKeys = Object.keys(allBy).map(Number).sort((a, b) => allBy[b].p - allBy[a].p || a - b);
  const suTotal = pgSum(st.surahSess), khTotal = Math.max(0, st.total - suTotal);
  const suAyTotal = st.surahSess.reduce((x, s) => x + s.ay, 0), khAyTotal = Math.max(0, st.ayTotal - suAyTotal);
  const reportSections = `<section class="qn-sec">
    ${sh("گزارش تفکیکی " + dayLabel, `<span class="qn-sub">${jFull(tg)}</span>`)}
    <div class="qn-rpt">
      <div class="qn-rc"><small>📗 صفحه‌خوانی (ادامه‌ی ختم)</small><b>${fa(dayKhPages)} صفحه · ${fa(dayKhAy)} آیه</b><em>${dayKh.length ? dayKh.map(s => `ص ${fa(s.from)} تا ${fa(s.to)}`).join("، ") : "—"}</em></div>
      <div class="qn-rc"><small>🕌 سوره‌خوانی</small><b>${fa(daySuPages)} صفحه · ${fa(daySuAy)} آیه</b><em>${dsKeys.length ? dsKeys.map(k => `${SURAH_NAMES[k - 1]} ${fa(daySurahs[k])} صفحه · ${fa(daySurahAy[k])} آیه`).join("، ") : "—"}</em></div>
      <div class="qn-rc tot"><small>∑ مجموع (هدف ${fa(goalOn(tg))} صفحه)</small><b>${fa(tPages)} صفحه · ${fa(dayAy)} آیه</b><em>${fa(dayKhPages)} + ${fa(daySuPages)} صفحه</em></div>
    </div>
  </section>

  <section class="qn-sec">
    ${sh("گزارش سوره‌خوانی", `<span class="qn-sub">همه‌ی روزها</span>`)}
    <div class="qn-rpt">
      <div class="qn-rc"><small>🕌 سوره‌های متفاوتِ خوانده‌شده</small><b>${fa(allKeys.length)} از ${fa(114)}</b></div>
      <div class="qn-rc"><small>🕌 مجموع صفحه‌ی سوره‌خوانی</small><b>${fa(suTotal)} صفحه · ${fa(suAyTotal)} آیه</b></div>
      <div class="qn-rc"><small>📗 مجموع صفحه‌خوانی (ختم)</small><b>${fa(khTotal)} صفحه · ${fa(khAyTotal)} آیه</b></div>
    </div>
    ${allKeys.length ? `<div class="qn-obs"><span>سوره‌های خوانده‌شده:</span>${allKeys.map(k => `<em>${SURAH_NAMES[k - 1]} · ${fa(allBy[k].n)}× · ${fa(allBy[k].p)} صفحه · ${fa(allBy[k].a)} آیه</em>`).join("")}</div>` : `<div class="qn-sub">هنوز سوره‌خوانی ثبت نشده است.</div>`}
  </section>`;

  let eta = "";
  if (pos != null && !done) {
    let recentDays = 0;
    for (let i = 0; i < CFG.etaDays; i++) if (pagesOn(addDays(tk, -i)) > 0) recentDays++;
    const l1 = recentDays >= 3 && st.avg > 0 ? Math.ceil(remain / st.avg) : null;   // پیش‌بینی با میانگین فقط وقتی داده‌ی کافی هست
    const l2 = Math.ceil(remain / CFG.goalAvg);
    eta = `<div class="qn-eta">` +
      (l1 != null ? `<div>📆 با میانگین ${fa(CFG.etaDays)} روز اخیر (${fa1(st.avg)} صفحه در روز): حدود <b>${fa(l1)} روز</b> دیگر — ${jDate(addDays(tk, l1))}</div>` : `<div>📆 پیش‌بینی بر اساس میانگین، بعد از ۳ روز تلاوت در ${fa(CFG.etaDays)} روز اخیر فعال می‌شود.</div>`) +
      `<div>🎯 با هدف ${fa1(CFG.goalAvg)} صفحه در روز: <b>${fa(l2)} روز</b> — ${jDate(addDays(tk, l2))}</div></div>`;
  } else if (done) {
    eta = `<div class="qn-eta"><div>🌙 ختم کامل شد — تقبل‌الله. ثبت بعدی از صفحه‌ی ۱ شروع می‌شود.</div></div>`;
  }

  // نقشه حرارتی
  const idx = (dateOf(tk).getDay() + 1) % 7;               // شنبه = ۰
  const startK = addDays(tk, -idx - (CFG.heatWeeks - 1) * 7);
  const lvl = (p, k) => { const g = goalOn(k); return p >= g * 1.5 ? 4 : p >= g ? 3 : p >= g / 2 ? 2 : p > 0 ? 1 : 0; };
  let heat = "";
  for (let w = 0; w < CFG.heatWeeks; w++) for (let r = 0; r < 7; r++) {
    const k = addDays(startK, w * 7 + r);
    if (k > tk) { heat += `<i class="qn-h x"></i>`; continue; }
    const p = pagesOn(k);
    heat += `<i class="qn-h l${lvl(p, k)}${k === tg ? " sel" : ""}" title="${jFull(k)} · ${fa(p)} صفحه"></i>`;
  }
  const heatLbl = ["ش", "ی", "د", "س", "چ", "پ", "ج"].map(x => `<i>${x}</i>`).join("");

  // هفته‌ی اخیر + نقطه‌های زنجیره
  const last7 = [...Array(7)].map((_, i) => addDays(tk, i - 6));
  const maxP = Math.max(Math.max(...last7.map(goalOn)) * 1.25, ...last7.map(pagesOn));
  const bars = last7.map(k => {
    const p = pagesOn(k), soc = days.get(k)?.rep.social;
    return `<div class="qn-bar${k === tg ? " sel" : ""}" title="${jFull(k)}"><span class="qn-bn">${fa(p)}</span><div class="qn-bt"><div class="qn-bf${p >= goalOn(k) ? " hit" : ""}" style="height:${Math.round(p / maxP * 100)}%"></div></div><span class="qn-bd">${WD_SHORT[dateOf(k).getDay()]}</span>${CFG.reflection ? `<span class="qn-bs">${soc != null ? fa(soc) + "د" : "·"}</span>` : ""}</div>`;
  }).join("");
  const dots = last7.map(k => `<i class="qn-dot${pagesOn(k) >= goalOn(k) ? " on" : ""}${k === tk ? " sel" : ""}" title="${jFull(k)} · ${fa(pagesOn(k))} صفحه"></i>`).join("");

  // فرم‌ها
  const dayOpts = [...Array(7)].map((_, i) => `<option value="${i}"${i === off ? " selected" : ""}>${i === 0 ? "امروز" : i === 1 ? "دیروز" : fa(i) + " روز قبل"} — ${jShort(addDays(tk, -i))}</option>`).join("");
  const rv = (k, saved) => S[k] !== undefined ? S[k] : (saved ?? "");
  const rep = rec?.rep || {};
  const recent = S.msg && Date.now() - S.msg.t < 15000 ? S.msg : null;
  const recent2 = S.msg2 && Date.now() - S.msg2.t < 15000 ? S.msg2 : null;
  const chips = OBST.map(([n]) => `<button class="qn-chip" data-o="${esc(n)}">${esc(n)}</button>`).join("");

  const SEC = k => CFG.show[k] === false ? ' data-hide="1"' : "";

  // ---- رتبه‌ی تلاوتِ روز ----
  const ti = tierIdx(dayAy), curT = ti >= 0 ? TIERS[ti] : null, nxtT = ti + 1 < TIERS.length ? TIERS[ti + 1] : null;
  const tLo = curT ? curT.n : 0;
  const tPct = nxtT ? Math.max(0, Math.min(100, Math.round((dayAy - tLo) / (nxtT.n - tLo) * 100))) : 100;
  const ayWhen = off === 0 ? "امروز" : "در " + dayLabel;
  const tierChip = ay => {
    const i = tierIdx(ay);
    return i >= 0
      ? `<span class="qn-chip2 tier">${TIERS[i].icon} با این ثبت ${dayLabel}: ${fa(ay)} آیه · ${esc(TIERS[i].name)}</span>`
      : `<span class="qn-chip2">🕊️ با این ثبت ${dayLabel}: ${fa(ay)} آیه · ${fa(TIERS[0].n - ay)} آیه تا ${fa(TIERS[0].n)} آیه</span>`;
  };
  const tierMsg = ay => { const i = tierIdx(ay); return i >= 0 ? ` · ${TIERS[i].icon} ${TIERS[i].name}` : ""; };
  const ladder = TIERS.map((x, i) => `<div class="qn-rk${i <= ti ? " got" : ""}${i === ti ? " cur" : ""}" title="${esc(x.full)}"><span>${x.icon}</span><b>${esc(x.name)}</b><small>${fa(x.n)} آیه</small></div>`).join("");
  const tierDist = TIERS.map((x, i) => st.tierDays[i] ? `<em>${x.icon} ${esc(x.name)} · ${fa(st.tierDays[i])} روز</em>` : "").join("");
  const tierSection = `<section class="qn-sec"${SEC("tier")}>
    ${sh("رتبه‌ی تلاوت", `<span class="qn-sub">${jFull(tg)} · طبق روایت امام باقر (ع)</span>`)}
    <div class="qn-tbanner${curT ? " on" : ""}">
      <div class="qn-ticon">${curT ? curT.icon : "🕊️"}</div>
      <div class="qn-tmain"><b>${curT ? esc(curT.name) : "هنوز به ۱۰ آیه نرسیده‌ای"}</b><span>${fa(dayAy)} آیه ${ayWhen}${curT ? " · " + esc(curT.full) : ""}</span></div>
    </div>
    <div class="qn-pbar"><div style="width:${tPct}%"></div></div>
    <div class="qn-sub">${nxtT ? `${fa(nxtT.n - dayAy)} آیه تا «${esc(nxtT.name)}» (${fa(nxtT.n)} آیه)` : "به بالاترین رتبه رسیده‌ای، ماشاءالله 🌙"}</div>
    <div class="qn-lad">${ladder}</div>
    ${tierDist ? `<div class="qn-obs"><span>روزهای ثبت‌شده در هر رتبه:</span>${tierDist}</div>` : ""}
    <div class="qn-sub">ملاک: روایت امام باقر (ع) از رسول خدا (ص) در الکافی، ج۲، ص۶۱۲ درباره‌ی قرائت «هر شب». آیه‌های نماز جزو این شمارش نیستند؛ صفحه‌خوانی و سوره‌خوانیِ همان روز با هم حساب می‌شود.</div>
  </section>`;
  fill(C, `<div class="qn${compact ? " qn-compact" : ""}">
  ${compact ? "" : `<div class="qn-hero">
    <div class="qn-bism">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>
    <div class="qn-orn"><i></i><b class="qn-star"></b><i></i></div>
    <div class="qn-title">انس با قرآن</div>
    <div class="qn-date">${jFull(tk)}</div>
    <div class="qn-verse"${SEC("verse")}><div class="qn-ayah">﴿ ${v.a} ﴾</div>${CFG.showTranslation ? `<div class="qn-tr">${v.tr}</div>` : ""}<div class="qn-src">${v.src}</div></div>
    <div class="qn-links"${SEC("links")}>
      <button class="qn-lk" data-go="daily">📓 یادداشت روزانه</button>
    </div>
  </div>

  <div class="qn-tiles"${SEC("tiles")}>
    <div class="qn-tile"><div class="qn-ring" style="--p:${pctDay}"><span>${fa(tPages)}<small>/${fa(goalOn(tg))}</small></span></div><div class="qn-tl">${dayLabel}</div><small>📜 ${fa(dayAy)} آیه${tierName(dayAy) ? " · " + esc(tierName(dayAy)) : ""}</small>${daySurahNote}</div>
    <div class="qn-tile"><b class="qn-big">🔥 ${fa(st.cur)}</b><div class="qn-tl">زنجیره‌ی روزِ هدف</div><div class="qn-dots">${dots}</div><small>بهترین: ${fa(st.best)} روز</small></div>
    <div class="qn-tile">${pos == null ? `<b class="qn-big">—</b><div class="qn-tl">موقعیت فعلی</div><small>هنوز ثبت نشده</small>` : `<b class="qn-big">ص ${fa(pos)}</b><div class="qn-tl">موقعیت فعلی</div><small>سوره‌ی ${surahAt(pos)} · جزء ${fa(juzAt(pos))}</small>`}</div>
    <div class="qn-tile"><b class="qn-big">${fa(st.khatm)}</b><div class="qn-tl">ختم کامل</div><small>${pos == null ? "—" : `ختم جاری: ${fa(Math.round(pos / TOTAL * 100))}٪`}</small></div>
  </div>

`}

  <section class="qn-sec">
    ${sh("ثبت تلاوت", `<select class="qn-day">${dayOpts}</select>`)}
    ${reportOn ? `<div class="qn-mt" role="tablist"><button class="qn-mtb${mt === "log" ? " on" : ""}" data-mt="log">📝 ثبت تلاوت</button><button class="qn-mtb${mt === "report" ? " on" : ""}" data-mt="report">🌙 گزارش پایان روز</button></div>` : ""}
    <div class="qn-pane qn-pane-log"${mt === "log" ? "" : ' data-hide="1"'}>
    <div class="qn-mode"><button class="qn-m${surahMode ? "" : " on"}" data-m="khatm">📖 ادامه‌ی ختم</button><button class="qn-m${surahMode ? " on" : ""}" data-m="surah">🕌 سوره‌خوانی</button></div>
    ${surahMode ? surahPanel : ""}
    <div class="qn-grid">
      <label>از صفحه<input class="qn-from" type="text" inputmode="numeric" autocomplete="off"></label>
      <label>تا صفحه<input class="qn-to" type="text" inputmode="numeric" autocomplete="off" placeholder="تا کجا رسیدی؟"></label>
      <div class="qn-quick"${surahMode ? ' data-hide="1"' : ""}><button class="qn-q1">🎯 تا هدف</button><button class="qn-q2">⏭ پایان جزء</button></div>
    </div>
    <div class="qn-info"></div>
    <div class="qn-act"><button class="qn-go mod-cta">✅ ثبت تلاوت</button><button class="qn-undo">↩️ برگرداندن آخرین ثبتِ ${dayLabel}</button><span class="qn-msg ${recent ? (recent.ok ? "ok" : "bad") : ""}">${recent ? esc(recent.text) : ""}</span></div>
    </div>
    <div class="qn-pane qn-pane-rep"${reportOn && mt === "report" ? "" : ' data-hide="1"'}>
    <div class="qn-sub">گزارش ${jFull(tg)}</div>
    <div class="qn-q"><b>۱.</b> امروز چند صفحه قرآن خوندم؟ <span class="qn-pill">${fa(tPages)} صفحه · ${fa(dayAy)} آیه</span></div>
    <div class="qn-grid">
      <label>۲. دقیقه‌ی فضای مجازی<input class="qn-social" type="text" inputmode="numeric" autocomplete="off" value="${esc(rv("social", rep.social))}"></label>
      <label>۳. چند دقیقه‌اش ضروری بود؟<input class="qn-nec" type="text" inputmode="numeric" autocomplete="off" value="${esc(rv("nec", rep.nec))}"></label>
      <label>۴. چند بار قرآن را جایگزین کردم؟<input class="qn-repl" type="text" inputmode="numeric" autocomplete="off" value="${esc(rv("repl", rep.repl))}"></label>
    </div>
    <div class="qn-info qn-unn"></div>
    <label class="qn-wide">۵. مهم‌ترین چیزی که نگذاشت بیشتر قرآن بخوانم<input class="qn-obst" type="text" autocomplete="off" value="${esc(rv("obst", rep.obst))}"></label>
    <div class="qn-chips">${chips}</div>
    <div class="qn-act"><button class="qn-rep mod-cta">📝 ثبت گزارش</button><span class="qn-msg2 ${recent2 ? (recent2.ok ? "ok" : "bad") : ""}">${recent2 ? esc(recent2.text) : ""}</span></div>
    </div>
  </section>

  ${compact ? "" : `${tierSection}

  ${CFG.show.reports ? reportSections : ""}

  <section class="qn-sec"${SEC("map")}>
    ${sh("نقشه‌ی ختم", `<span class="qn-sub">${pos == null ? "" : `${fa(pos)} از ${fa(TOTAL)} صفحه` + (remain ? ` · ${fa(remain)} صفحه مانده` : "")}</span>`)}
    <div class="qn-pbar"><div style="width:${pos == null ? 0 : Math.round(pos / TOTAL * 100)}%"></div></div>
    <div class="qn-tabs"><button class="qn-tab${mapTab === "juz" ? " on" : ""}" data-t="juz">📚 به تفکیک جزء</button><button class="qn-tab${mapTab === "surah" ? " on" : ""}" data-t="surah">🕌 به تفکیک سوره</button></div>
    ${mapTab === "juz" ? `<div class="qn-juzs">${juz}</div>` : `<div class="qn-sub">${fa(surahsDone)} سوره از ${fa(114)} در ختم جاری کامل شده · نوار طلایی = سوره‌خوانی ثبت‌شده · قاب طلایی = سوره‌ی جاری</div><div class="qn-surahs">${surahCells}</div>`}
    ${eta}
  </section>

  <section class="qn-sec"${SEC("week")}>
    ${sh("هفته‌ی اخیر", `<span class="qn-sub">ستون: صفحه · زیر هر روز: دقیقه‌ی فضای مجازی</span>`)}
    <div class="qn-bars">${bars}</div>
  </section>

  <section class="qn-sec"${SEC("heat")}>
    ${sh(`نقشه‌ی حرارتی ${fa(CFG.heatWeeks)} هفته`, `<span class="qn-sub">روشن‌تر = نزدیک‌تر به هدف · طلایی = بیش از ۱٫۵ برابر هدف</span>`)}
    <div class="qn-heatw"><div class="qn-hl">${heatLbl}</div><div class="qn-heat">${heat}</div></div>
  </section>

  <section class="qn-sec"${SEC("stats")}>
    ${sh("آمار")}
    <div class="qn-stats">
      <div><b>${fa(st.total)}</b><small>کل صفحه‌های ثبت‌شده</small></div>
      <div><b>${fa(st.ayTotal)}</b><small>کل آیه‌های ثبت‌شده</small></div>
      <div><b>${fa(st.active)}</b><small>روز تلاوت</small></div>
      <div><b>${fa1(st.avg)}</b><small>میانگین روزانه (${fa(CFG.etaDays)} روز اخیر)</small></div>
      <div><b>${fa(st.month)}</b><small>صفحه در این ماه</small></div>
      <div><b>${fa(st.ayMonth)}</b><small>آیه در این ماه</small></div>
      ${CFG.reflection ? `<div><b>${st.socAvg == null ? "—" : fa(Math.round(st.socAvg))}</b><small>میانگین دقیقه‌ی فضای مجازی (۷ روز)</small></div>` : ""}
    </div>
    ${CFG.reflection && st.obs.length ? `<div class="qn-obs"><span>مانع‌های پرتکرار:</span>${st.obs.slice(0, 4).map(([n, c]) => `<em>${esc(n)} · ${fa(c)}×</em>`).join("")}</div>` : ""}
  </section>`}
  </div>`);

  // ---------- رفتار ----------
  const $ = s => C.querySelector(s);
  const inF = $(".qn-from"), inT = $(".qn-to"), info = $(".qn-info"), msg = $(".qn-msg"), go = $(".qn-go");
  const inS = $(".qn-social"), inN = $(".qn-nec"), inR = $(".qn-repl"), inO = $(".qn-obst"), unn = $(".qn-unn"), msg2 = $(".qn-msg2");
  const flash = (el, t, ok) => { el.className = (el === msg ? "qn-msg " : "qn-msg2 ") + (ok ? "ok" : "bad"); el.textContent = t; };

  function update() {
    if (surahMode) return updateSurahInfo();
    const f = num(inF.value), t = num(inT.value);
    S.from = inF.value; S.to = inT.value; S.t = Date.now();
    const c = [];
    if (f == null) c.push(`<span class="qn-chip2">صفحه‌ی شروع را وارد کن${posT == null ? " (برای بار اول: از کدام صفحه شروع می‌کنی؟)" : ""}</span>`);
    else {
      if (f < 1 || f > TOTAL) c.push(`<span class="qn-chip2 bad">⚠️ صفحه‌ی شروع باید بین ۱ تا ${fa(TOTAL)} باشد</span>`);
      else if (!surahMode && posT != null && f <= posT && f !== 1) c.push(`<span class="qn-chip2">↻ مرور: تا ص ${fa(posT)} را قبلاً خوانده‌ای</span>`);
      if (t != null) {
        if (t < f) c.push(`<span class="qn-chip2 bad">⚠️ صفحه‌ی پایان نباید از شروع کمتر باشد</span>`);
        else if (t > TOTAL) c.push(`<span class="qn-chip2 bad">⚠️ قرآن ${fa(TOTAL)} صفحه است</span>`);
        else {
          const n = t - f + 1;
          c.push(`<span class="qn-chip2 acc">📄 ${fa(n)} صفحه · ${fa(ayahsBetween(f, t))} آیه</span>`);
          c.push(tierChip(dayAy + ayahsBetween(f, t)));
          c.push(`<span class="qn-chip2">📍 سوره‌ی ${surahAt(t)} · جزء ${fa(juzAt(t))}</span>`);
          c.push(tPages + n >= goalOn(tg) ? `<span class="qn-chip2 acc">✅ هدف ${dayLabel} کامل می‌شود</span>` : `<span class="qn-chip2">${fa(goalOn(tg) - tPages - n)} صفحه تا هدف ${dayLabel}</span>`);
          if (t === TOTAL && !surahMode) c.push(`<span class="qn-chip2 acc">🌙 با این ثبت، ختم کامل می‌شود</span>`);
        }
      }
    }
    if (surahMode) {
      const sn = +S.surah || 0;
      if (!sn) { c.length = 0; c.push(`<span class="qn-chip2 bad">یک سوره انتخاب کن</span>`); }
      else if (f != null && t != null && (f < surahStart(sn - 1) || t > surahEnd(sn - 1))) c.push(`<span class="qn-chip2 bad">⚠️ خارج از محدوده‌ی سوره (ص ${fa(surahStart(sn - 1))} تا ${fa(surahEnd(sn - 1))})</span>`);
      c.push(`<span class="qn-chip2 acc">📌 ختم از ${nextKh == null ? "ابتدا" : "ص " + fa(nextKh)} ادامه می‌یابد (تغییر نمی‌کند)</span>`);
    }
    fill(info, c.join(""));
  }
  function updateUnn() {
    S.social = inS.value; S.nec = inN.value; S.repl = inR.value; S.obst = inO.value; S.t = Date.now();
    const a = num(inS.value), b = num(inN.value);
    fill(unn, a != null && b != null ? (b > a ? `<span class="qn-chip2 bad">⚠️ زمان ضروری بیشتر از کل زمان است</span>` : `<span class="qn-chip2">غیرضروری: ${fa(a - b)} دقیقه</span>`) : "");
  }

  inF.addEventListener("input", () => { S.fromEdited = true; update(); });
  inT.addEventListener("input", update);
  inT.addEventListener("keydown", e => { if (e.key === "Enter") go.click(); });
  $(".qn-q1").addEventListener("click", () => {
    const f = num(inF.value); if (f == null) return;
    inT.value = String(Math.min(TOTAL, f + Math.max(1, goalOn(tg) - tPages) - 1)); update();
  });
  $(".qn-q2").addEventListener("click", () => {
    const f = num(inF.value); if (f == null || f < 1 || f > TOTAL) return;
    inT.value = String(juzEnd(juzAt(f))); update();
  });
  C.querySelectorAll(".qn-m").forEach(b => b.addEventListener("click", async () => {
    const m = b.getAttribute("data-m");
    if (m === (S.mode || "khatm")) return;
    S.mode = m; S.from = ""; S.fromEdited = false; S.to = ""; S.surah = ""; S.sel = []; S.search = "";
    await render();
  }));
  // تب‌های اصلی: ثبت تلاوت | گزارش پایان روز (هر دو پنل در صفحه هستند؛ فقط نمایش عوض می‌شود تا چیزی که تایپ شده پاک نشود)
  C.querySelectorAll(".qn-mtb").forEach(b => b.addEventListener("click", () => {
    const m = b.getAttribute("data-mt");
    S.mt = m; S.t = Date.now();
    C.querySelectorAll(".qn-mtb").forEach(x => x.classList.toggle("on", x === b));
    const pl = $(".qn-pane-log"), pr = $(".qn-pane-rep");
    if (pl) { if (m === "log") pl.removeAttribute("data-hide"); else pl.setAttribute("data-hide", "1"); }
    if (pr) { if (m === "report") pr.removeAttribute("data-hide"); else pr.setAttribute("data-hide", "1"); }
  }));
  C.querySelectorAll(".qn-tab").forEach(b => b.addEventListener("click", async () => { S.mapTab = b.getAttribute("data-t"); await render(); }));
  // ---- سوره‌خوانی: جستجو + انتخاب چندتایی + ثبت یک‌جا ----
  const sq = $(".qn-ssearch"), sres = $(".qn-sres");
  const selAy = () => (S.sel || []).reduce((a, n) => a + SURAH_AYAHS[n - 1], 0);
  const selPages = () => (S.sel || []).reduce((a, n) => a + surahEnd(n - 1) - surahStart(n - 1) + 1, 0);
  function updateSurahInfo() {
    const sel = S.sel || [], c = [];
    if (!sel.length) c.push(`<span class="qn-chip2 bad">یک یا چند سوره انتخاب کن</span>`);
    else {
      const n = selPages();
      c.push(`<span class="qn-chip2 acc">🕌 ${fa(sel.length)} سوره · ${fa(n)} صفحه · ${fa(selAy())} آیه</span>`);
      c.push(tierChip(dayAy + selAy()));
      c.push(tPages + n >= goalOn(tg) ? `<span class="qn-chip2 acc">✅ هدف ${dayLabel} کامل می‌شود</span>` : `<span class="qn-chip2">${fa(goalOn(tg) - tPages - n)} صفحه تا هدف ${dayLabel}</span>`);
    }
    c.push(`<span class="qn-chip2 acc">📌 ختم از ${nextKh == null ? "ابتدا" : "ص " + fa(nextKh)} ادامه می‌یابد (تغییر نمی‌کند)</span>`);
    fill(info, c.join(""));
    go.textContent = sel.length > 1 ? `🕌 ثبت سوره‌خوانی (${fa(sel.length)} سوره)` : "🕌 ثبت سوره‌خوانی";
  }
  function runSearch() {
    if (!sq || !sres) return;
    S.search = sq.value; S.t = Date.now();
    const raw = toEn(sq.value).trim(), q = normName(sq.value);
    if (!q) { sres.empty(); return; }
    const isNum = /^\d+$/.test(raw), sel = S.sel || [], hits = [];
    SURAH_NAMES.forEach((nm, i) => {
      const idx = isNum ? (String(i + 1) === raw ? 0 : -1) : normName(nm).indexOf(q);
      if (idx >= 0) hits.push([idx, i]);
    });
    hits.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    fill(sres, hits.length
      ? hits.slice(0, 30).map(([, i]) => `<button class="qn-sr${sel.includes(i + 1) ? " on" : ""}" data-s="${i + 1}">${fa(i + 1)}. ${SURAH_NAMES[i]} <small>ص ${fa(surahStart(i))}${surahEnd(i) > surahStart(i) ? "–" + fa(surahEnd(i)) : ""}</small></button>`).join("")
      : `<span class="qn-sub">سوره‌ای پیدا نشد</span>`);
    sres.querySelectorAll(".qn-sr").forEach(b => b.addEventListener("click", () => toggleSurah(+b.getAttribute("data-s"))));
  }
  function refreshSurah() {
    const sel = S.sel || [], box = $(".qn-sel");
    if (box) {
      fill(box, sel.length
        ? sel.map(n => `<button class="qn-sc" data-s="${n}">${SURAH_NAMES[n - 1]} · ${fa(surahEnd(n - 1) - surahStart(n - 1) + 1)} ص ✕</button>`).join("")
        : `<span class="qn-sub">هنوز سوره‌ای انتخاب نشده</span>`);
      box.querySelectorAll(".qn-sc").forEach(b => b.addEventListener("click", () => toggleSurah(+b.getAttribute("data-s"))));
    }
    C.querySelectorAll(".qn-fv").forEach(x => x.classList.toggle("on", sel.includes(+x.getAttribute("data-s"))));
    runSearch(); update();
  }
  function toggleSurah(n) {
    S.sel = S.sel || [];
    const i = S.sel.indexOf(n);
    if (i >= 0) S.sel.splice(i, 1); else S.sel.push(n);
    S.t = Date.now();
    refreshSurah();
  }
  async function saveSurahMode() {
    const sel = (S.sel || []).slice();
    if (!sel.length) return flash(msg, "⚠️ حداقل یک سوره انتخاب کن.", false);
    go.disabled = true;
    try {
      const dayPages = await saveSurahs(tg, sel);
      const pg = selPages();
      S.msg = { t: Date.now(), ok: true, text: `🕌 ثبت شد: ${sel.map(n => SURAH_NAMES[n - 1]).join("، ")} (${fa(pg)} صفحه · ${fa(selAy())} آیه) · ختم همچنان از ${nextKh == null ? "ابتدا" : "ص " + fa(nextKh)} ادامه می‌یابد · ${dayLabel}: ${fa(dayPages)} از ${fa(goalOn(tg))} صفحه · ${fa(S.lastAy)} آیه${tierMsg(S.lastAy)}` + (dayPages >= goalOn(tg) ? " 🎉 هدف کامل شد!" : "") };
      S.sel = []; S.search = "";
    } catch (e) {
      console.error("QuranLogger:", e);
      S.msg = { t: Date.now(), ok: false, text: "⚠️ خطا در ثبت: " + e.message };
    }
    S.from = ""; S.fromEdited = false; S.to = "";
    await render();
  }
  if (sq) {
    sq.addEventListener("input", runSearch);
    sq.addEventListener("keydown", e => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      const b = sres.querySelector(".qn-sr:not(.on)") || sres.querySelector(".qn-sr");
      if (b) { toggleSurah(+b.getAttribute("data-s")); sq.value = ""; runSearch(); }
    });
  }
  C.querySelectorAll(".qn-fv").forEach(b => b.addEventListener("click", () => toggleSurah(+b.getAttribute("data-s"))));
  $(".qn-day").addEventListener("change", async e => {
    S.off = +e.target.value; S.from = ""; S.fromEdited = false; S.to = "";
    S.social = S.nec = S.repl = S.obst = undefined;
    await render();
  });
  [inS, inN, inR, inO].forEach(el => el.addEventListener("input", updateUnn));
  inO.addEventListener("keydown", e => { if (e.key === "Enter") $(".qn-rep").click(); });
  C.querySelectorAll(".qn-chip").forEach(b => b.addEventListener("click", () => {
    const n = b.getAttribute("data-o");
    const parts = inO.value.split(/[،,]/).map(x => x.trim()).filter(Boolean);
    const i = parts.indexOf(n);
    if (i >= 0) parts.splice(i, 1); else parts.push(n);
    inO.value = parts.join("، "); updateUnn();
  }));
  C.querySelectorAll(".qn-lk").forEach(b => b.addEventListener("click", async () => {
    const f = await ensureDaily(tg);
    await APP.workspace.getLeaf(false).openFile(f);
  }));

  go.addEventListener("click", async () => {
    if (surahMode) return saveSurahMode();
    const f = num(inF.value), t = num(inT.value);
    if (f == null || t == null) return flash(msg, "⚠️ صفحه‌ی شروع و پایان را وارد کن.", false);
    if (f < 1 || t > TOTAL) return flash(msg, `⚠️ صفحه‌ها باید بین ۱ تا ${fa(TOTAL)} باشند.`, false);
    if (t < f) return flash(msg, "⚠️ صفحه‌ی پایان نباید از شروع کمتر باشد.", false);
    const sn = surahMode ? (+S.surah || 0) : 0;
    if (surahMode && !sn) return flash(msg, "⚠️ یک سوره انتخاب کن.", false);
    go.disabled = true;
    try {
      const dayPages = await saveSession(tg, f, t, sn || null);
      if (sn) S.surah = "";
      S.msg = { t: Date.now(), ok: true, text: (sn ? `🕌 سوره‌خوانی ثبت شد؛ ختم همچنان از ${nextKh == null ? "ابتدا" : "ص " + fa(nextKh)} ادامه می‌یابد. ` : "") + `✅ ثبت شد: ص ${fa(f)} تا ${fa(t)} (${fa(t - f + 1)} صفحه · ${fa(ayahsBetween(f, t))} آیه) · سوره‌ی ${surahAt(t)} · جزء ${fa(juzAt(t))} · ${dayLabel}: ${fa(dayPages)} از ${fa(goalOn(tg))} صفحه · ${fa(S.lastAy)} آیه${tierMsg(S.lastAy)}` + (dayPages >= goalOn(tg) ? " 🎉 هدف کامل شد!" : "") + (t === TOTAL && !sn ? " 🌙 ختم کامل شد، تقبل‌الله!" : "") };
    } catch (e) {
      console.error("QuranLogger:", e);
      S.msg = { t: Date.now(), ok: false, text: "⚠️ خطا در ثبت: " + e.message };
    }
    S.from = ""; S.fromEdited = false; S.to = "";
    await render();
  });

  $(".qn-undo").addEventListener("click", async () => {
    try {
      const okU = await undoSession(tg);
      S.msg = { t: Date.now(), ok: okU, text: okU ? `↩️ آخرین ثبتِ ${dayLabel} برگردانده شد.` : `⚠️ برای ${dayLabel} ثبتی پیدا نشد.` };
    } catch (e) { console.error("QuranLogger:", e); S.msg = { t: Date.now(), ok: false, text: "⚠️ خطا: " + e.message }; }
    S.from = ""; S.fromEdited = false; S.to = "";
    await render();
  });

  $(".qn-rep").addEventListener("click", async () => {
    const a = num(inS.value), b = num(inN.value), c = num(inR.value);
    if (a != null && b != null && b > a) return flash(msg2, "⚠️ زمان ضروری نمی‌تواند بیشتر از کل زمان فضای مجازی باشد.", false);
    try {
      await saveReport(tg, { social: a, nec: b, repl: c, obst: inO.value });
      S.msg2 = { t: Date.now(), ok: true, text: `✅ گزارش ${dayLabel} ثبت شد. قبول باشد.` };
      S.social = S.nec = S.repl = S.obst = undefined;
    } catch (e) {
      console.error("QuranLogger:", e);
      S.msg2 = { t: Date.now(), ok: false, text: "⚠️ خطا در ثبت: " + e.message };
    }
    await render();
  });

  // بازگرداندن وضعیت
  if (surahMode) inF.value = S.from || (+S.surah ? String(surahStart(+S.surah - 1)) : "");
  else inF.value = S.fromEdited && S.from != null ? S.from : defFrom;
  inT.value = S.to || (surahMode && +S.surah ? String(surahEnd(+S.surah - 1)) : "");
  update(); updateUnn();
  if (surahMode) { const g = inF.closest(".qn-grid"); if (g) g.setAttribute("data-hide", "1"); if (sq) sq.value = S.search || ""; refreshSurah(); }
}



  const safeRender = async () => {
    syncCfg();
    try { await render(); }
    catch (e) { console.error("Quran Recitation Tracker:", e); fill(C, `<div class="qn-err">⚠️ خطا در ردیاب قرآن: ${esc(e.message)}</div>`); }
  };
  return {
    render: safeRender,
    refresh: async force => {
      if (!C.isConnected) return;
      const a = C.doc.activeElement;
      if (!force && a && C.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;   // وسط تایپ، فرم را بازنویسی نکن
      await safeRender();
    },
  };
}

// ======================= نمایش‌ها =======================
class QuranTrackerView extends ItemView {
  constructor(leaf, plugin) { super(leaf); this.plugin = plugin; }
  getViewType() { return VIEW_TYPE; }
  getDisplayText() { return "ردیاب تلاوت قرآن"; }
  getIcon() { return "book-open"; }
  async onOpen() {
    this.contentEl.empty();
    this.contentEl.addClass("qn-host");
    this.tracker = buildTracker(this.plugin, this.contentEl);
    this.plugin.trackers.add(this.tracker);
    await this.tracker.render();
  }
  async onClose() { this.plugin.trackers.delete(this.tracker); }
}

// سایدبار: فقط «ثبت تلاوت» و «گزارش پایان روز» (بدون آمار و گزارش‌ها تا شلوغ نشود)
class QuranQuickView extends ItemView {
  constructor(leaf, plugin) { super(leaf); this.plugin = plugin; }
  getViewType() { return QUICK_VIEW_TYPE; }
  getDisplayText() { return "ثبت سریع تلاوت"; }
  getIcon() { return "pencil"; }
  async onOpen() {
    this.contentEl.empty();
    this.contentEl.addClass("qn-host");
    this.contentEl.addClass("qn-host-side");
    this.tracker = buildTracker(this.plugin, this.contentEl, { compact: true });
    this.plugin.trackers.add(this.tracker);
    await this.tracker.render();
  }
  async onClose() { this.plugin.trackers.delete(this.tracker); }
}

class TrackerChild extends MarkdownRenderChild {
  constructor(el, plugin) { super(el); this.plugin = plugin; }
  async onload() {
    this.tracker = buildTracker(this.plugin, this.containerEl);
    this.plugin.trackers.add(this.tracker);
    await this.tracker.render();
  }
  onunload() { this.plugin.trackers.delete(this.tracker); }
}

// ======================= صفحه‌ی تنظیمات =======================
class QuranSettingTab extends PluginSettingTab {
  constructor(app, plugin) { super(app, plugin); this.plugin = plugin; }
  display() {
    const el = this.containerEl, P = this.plugin, s = P.settings;
    el.empty(); el.addClass("qn-settings");
    const save = () => P.saveSoon();
    const head = t => new Setting(el).setName(t).setHeading();
    const toggle = (name, desc, get, set, rerender) => new Setting(el).setName(name).setDesc(desc || "")
      .addToggle(t => t.setValue(get()).onChange(v => { set(v); save(); if (rerender) this.display(); }));
    const numberRow = (name, desc, get, set, min, max) => new Setting(el).setName(name).setDesc(desc || "")
      .addText(t => { t.inputEl.type = "number"; t.inputEl.min = String(min); t.inputEl.max = String(max); t.setValue(String(get()))
        .onChange(v => { set(clamp(v, min, max, get())); save(); }); });
    const checkNames = (setting, base, list) => {
      const bad = list.filter(n => !surahByName(n));
      setting.setDesc(base + (bad.length ? "  ⚠️ نام نامعتبر: " + bad.join("، ") : ""));
    };

    // ---- شروع سریع (بدون عنوان) ----
    new Setting(el).setName("ساخت ردیاب تلاوت قرآن")
      .setDesc("یک یادداشت می‌سازد که ردیاب داخل آن نمایش داده می‌شود. اگر از قبل وجود داشته باشد، همان را باز می‌کند.")
      .addText(t => t.setPlaceholder(DEFAULTS.trackerNoteName).setValue(s.trackerNoteName || "").onChange(v => { s.trackerNoteName = v.trim(); save(); }))
      .addButton(b => b.setButtonText("ساخت ردیاب تلاوت قرآن").setCta().onClick(() => P.createTrackerNote()));

    new Setting(el).setName("هدف روزانه (صفحه)").setDesc("مبنای حلقه‌ی روز، زنجیره‌ی روزهای هدف، نمودار هفته، نقشه‌ی حرارتی و پیش‌بینی ختم.")
      .addSlider(sl => sl.setLimits(1, 60, 1).setValue(s.goal).setDynamicTooltip().onChange(v => { s.goal = v; save(); }));
    toggle("هدف جداگانه برای هر روز هفته", "مثلاً جمعه‌ها هدف بیشتر. اگر خاموش باشد، همان هدف بالا برای همه‌ی روزها است.", () => s.perDay, v => { s.perDay = v; }, true);
    if (s.perDay) for (const i of WEEK_ORDER) numberRow("هدف " + WEEKDAYS[i], "", () => s.dayGoals[i], v => { s.dayGoals[i] = v; }, 1, 604);

    head("سوره‌خوانی");
    const favSet = new Setting(el).setName("سوره‌های ثابت");
    const favBase = "دکمه‌های میان‌بر. نام سوره‌ها را با ویرگول جدا کن؛ مثلاً: مؤمنون، واقعه، جمعه، فتح";
    checkNames(favSet, favBase, s.surahFavs);
    favSet.addText(t => t.setValue(s.surahFavs.join("، ")).onChange(v => { s.surahFavs = parseNames(v); checkNames(favSet, favBase, s.surahFavs); save(); }));
    new Setting(el).setName("پیشنهاد هر روز هفته").setDesc("سوره‌هایی که در آن روز با ⭐ پیشنهاد می‌شوند؛ مثلاً پنجشنبه‌ها واقعه و جمعه.");
    for (const i of WEEK_ORDER) {
      const row = new Setting(el).setName(WEEKDAYS[i]);
      const cur = parseNames(s.surahWeekly?.[i]);
      checkNames(row, "", cur);
      row.addText(t => t.setValue(cur.join("، ")).onChange(v => { s.surahWeekly = s.surahWeekly || {}; s.surahWeekly[i] = parseNames(v); checkNames(row, "", s.surahWeekly[i]); save(); }));
    }

    head("نمایش");
    new Setting(el).setName("ارقام").addDropdown(d => d.addOption("fa", "فارسی (۱۲۳)").addOption("en", "انگلیسی (123)").setValue(s.digits).onChange(v => { s.digits = v; save(); }));
    new Setting(el).setName("تب پیش‌فرض نقشه‌ی ختم").addDropdown(d => d.addOption("juz", "به تفکیک جزء").addOption("surah", "به تفکیک سوره").setValue(s.defaultMapTab).onChange(v => { s.defaultMapTab = v; save(); }));
    numberRow("تعداد هفته‌های نقشه‌ی حرارتی", "بین ۴ تا ۵۲", () => s.heatWeeks, v => { s.heatWeeks = v; }, 4, 52);
    numberRow("میانگین چند روز اخیر برای پیش‌بینی ختم", "بین ۳ تا ۹۰", () => s.etaDays, v => { s.etaDays = v; }, 3, 90);
    toggle("نمایش ترجمه‌ی آیه‌ی روز", "", () => s.showTranslation !== false, v => { s.showTranslation = v; });
    const sec = [["verse", "آیه‌ی روز"], ["links", "دکمه‌ی یادداشت روزانه"], ["tiles", "کاشی‌های بالا (حلقه‌ی روز، زنجیره، موقعیت، ختم)"], ["tier", "رتبه‌ی تلاوت (ذاکرین، قانتین و ...)"],
      ["reports", "گزارش‌های تفکیکی (صفحه‌خوانی / سوره‌خوانی)"], ["map", "نقشه‌ی ختم"], ["week", "نمودار هفته‌ی اخیر"], ["heat", "نقشه‌ی حرارتی"], ["stats", "آمار"]];
    for (const [k, n] of sec) toggle(n, "", () => s.show[k] !== false, v => { s.show[k] = v; });

    head("پرسش‌های پایان روز");
    toggle("فعال‌سازی پرسش‌های اختیاری", "چهار پرسشِ کوتاه (دقیقه‌ی فضای مجازی، زمان ضروری، تعداد جایگزینی با قرآن، مانع اصلی) به یادداشت روزانه اضافه می‌شود و در آمار نمایش داده می‌شود. اگر خاموش باشد، تب «گزارش پایان روز» نمایش داده نمی‌شود و فقط خلاصه‌ی صفحه‌ها و آیه‌ها نوشته می‌شود.", () => s.reflection, v => { s.reflection = v; });

    head("یادداشت‌ها");
    const txt = (name, desc, key, ph) => new Setting(el).setName(name).setDesc(desc).addText(t => t.setPlaceholder(ph || "").setValue(s[key] || "").onChange(v => { s[key] = v.trim(); save(); }));
    txt("الگوی مسیر یادداشت روزانه", "هر روز یک یادداشت. نشانه‌ها: {date}=تاریخ میلادی مثل 2026-11-22 ، {jy}=سال شمسی ، {jm}=ماه شمسی ، {jd}=روز شمسی. اگر از یادداشت روزانه‌ی خودت استفاده می‌کنی، همان مسیر را بنویس؛ مثلاً Journal/{jy}/Daily/{date}.md", "dailyPattern", DEFAULTS.dailyPattern);
    txt("الگوی یادداشت جدید (اختیاری)", "مسیر یک یادداشت الگو؛ اگر یادداشتِ آن روز وجود نداشت، از روی آن ساخته می‌شود. خالی = یادداشت خالی.", "dailyTemplate", "Templates/Daily.md");

    head("بازنشانی");
    new Setting(el).setName("بازگرداندن تنظیمات پیش‌فرض").setDesc("هیچ یادداشتی تغییر نمی‌کند؛ فقط تنظیمات افزونه.")
      .addButton(b => b.setButtonText("بازگردانی").setWarning().onClick(async () => { P.settings = P.defaultSettings(); await P.saveData(P.settings); P.refreshAll(true); this.display(); }));
  }
}

// ======================= افزونه =======================
module.exports = class QuranRecitationTrackerPlugin extends Plugin {
  defaultSettings() { return JSON.parse(JSON.stringify(DEFAULTS)); }

  async loadSettings() {
    const d = (await this.loadData()) || {}, base = this.defaultSettings();
    for (const k of Object.keys(base)) if (d[k] !== undefined) base[k] = d[k];     // فقط کلیدهای شناخته‌شده
    base.show = Object.assign({}, DEFAULTS.show, d.show || {});
    if (!Array.isArray(base.dayGoals) || base.dayGoals.length !== 7) base.dayGoals = [...DEFAULTS.dayGoals];
    if (!base.surahWeekly || typeof base.surahWeekly !== "object") base.surahWeekly = JSON.parse(JSON.stringify(DEFAULTS.surahWeekly));
    if (!Array.isArray(base.surahFavs)) base.surahFavs = parseNames(base.surahFavs);
    this.settings = base;
  }

  // تنظیمات را به شکلی که کد ردیاب انتظار دارد درمی‌آورد
  buildCfg() {
    const s = this.settings;
    const pattern = (s.dailyPattern || "").trim() || DEFAULTS.dailyPattern;
    const cut = pattern.indexOf("{"), rootPart = cut >= 0 ? pattern.slice(0, cut) : pattern, sl = rootPart.lastIndexOf("/");
    const goal = clamp(s.goal, 1, 604, 8);
    const dayGoals = s.dayGoals.map(v => clamp(v, 1, 604, goal));
    const weekly = {};
    for (let i = 0; i < 7; i++) weekly[i] = parseNames(s.surahWeekly?.[i]);
    return {
      journal: sl >= 0 ? normalizePath(rootPart.slice(0, sl)) : "", dailyPattern: pattern,
      dailyTemplate: (s.dailyTemplate || "").trim(),
      goal, goalByDay: s.perDay ? dayGoals : null,
      goalAvg: s.perDay ? dayGoals.reduce((a, b) => a + b, 0) / 7 : goal,
      pages: 604, heatWeeks: clamp(s.heatWeeks, 4, 52, 16), etaDays: clamp(s.etaDays, 3, 90, 14),
      digits: s.digits === "en" ? "en" : "fa", defaultMapTab: s.defaultMapTab === "surah" ? "surah" : "juz",
      reflection: !!s.reflection, showTranslation: s.showTranslation !== false,
      show: Object.assign({}, DEFAULTS.show, s.show || {}),
      surahFavs: parseNames(s.surahFavs), surahWeekly: weekly, surahEndFix: {},
    };
  }

  refreshAll(force) { for (const t of this.trackers) t.refresh(!!force); }

  async activateView() {
    const { workspace } = this.app;
    let leaf = workspace.getLeavesOfType(VIEW_TYPE)[0];
    if (!leaf) { leaf = workspace.getLeaf("tab"); await leaf.setViewState({ type: VIEW_TYPE, active: true }); }
    await workspace.revealLeaf(leaf);
  }

  async activateQuickView() {
    const { workspace } = this.app;
    let leaf = workspace.getLeavesOfType(QUICK_VIEW_TYPE)[0];
    if (!leaf) {
      leaf = workspace.getRightLeaf(false);
      if (!leaf) return;
      await leaf.setViewState({ type: QUICK_VIEW_TYPE, active: true });
    }
    await workspace.revealLeaf(leaf);
  }

  // یادداشتی با بلوک ردیاب می‌سازد؛ قبل از بلوک یک خط خالی می‌گذارد تا نشانگر متن بیرون از بلوک باشد
  // و کاربر به‌جای کد، خودِ ردیاب را ببیند.
  async createTrackerNote() {
    const raw = (this.settings.trackerNoteName || DEFAULTS.trackerNoteName).trim();
    const name = raw.replace(/[\\/:*?"<>|#^[\]]/g, "").trim() || DEFAULTS.trackerNoteName;
    const parent = this.app.fileManager.getNewFileParent("");
    const path = normalizePath((parent.path === "/" || !parent.path ? "" : parent.path + "/") + name + ".md");
    let file = this.app.vault.getFileByPath(path);
    if (file) new Notice("این یادداشت از قبل وجود داشت؛ همان باز شد.");
    else { file = await this.app.vault.create(path, "\n```" + CODE_BLOCK + "\n```\n"); new Notice("ردیاب تلاوت قرآن ساخته شد."); }
    await this.app.workspace.getLeaf(false).openFile(file, { state: { mode: "preview" } });
  }

  async onload() {
    this.ui = {};                 // وضعیت فرم‌ها (مشترک بین نمایش‌های اصلی)
    this.uiSide = {};             // وضعیت فرم‌های سایدبار (جدا از نمایش اصلی)
    this.trackers = new Set();
    await this.loadSettings();
    this.saveSoon = debounce(async () => { await this.saveData(this.settings); this.refreshAll(true); }, 600, true);

    this.registerView(VIEW_TYPE, leaf => new QuranTrackerView(leaf, this));
    this.registerView(QUICK_VIEW_TYPE, leaf => new QuranQuickView(leaf, this));
    this.addRibbonIcon("book-open", "ردیاب تلاوت قرآن", () => { void this.activateView(); });
    this.addRibbonIcon("pencil", "ثبت سریع تلاوت (سایدبار)", () => { void this.activateQuickView(); });
    this.addCommand({ id: "open-quick-log", name: "باز کردن ثبت سریع تلاوت در سایدبار", callback: () => { void this.activateQuickView(); } });
    this.addCommand({ id: "open-tracker", name: "باز کردن ردیاب تلاوت", callback: () => { void this.activateView(); } });
    this.addCommand({ id: "create-tracker-note", name: "ساخت یادداشت ردیاب تلاوت", callback: () => { void this.createTrackerNote(); } });
    this.registerMarkdownCodeBlockProcessor(CODE_BLOCK, (src, el, ctx) => { ctx.addChild(new TrackerChild(el, this)); });
    this.addSettingTab(new QuranSettingTab(this.app, this));

    // وقتی یادداشتی تغییر کرد (مثلاً ویرایش دستی)، ردیاب‌های باز تازه شوند
    const soon = debounce(() => this.refreshAll(false), 1200, true);
    const touch = f => {
      if (!this.trackers.size || !f || f.extension !== "md") return;
      const root = this.buildCfg().journal;
      if (!root || f.path.startsWith(root + "/")) soon();
    };
    this.app.workspace.onLayoutReady(() => {
      for (const ev of ["modify", "create", "delete", "rename"]) this.registerEvent(this.app.vault.on(ev, touch));
    });
  }
};
