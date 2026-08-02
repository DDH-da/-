// 网络净化协议 — 后台脚本
// 拦截网络请求，阻止追踪和恶意域名

const BLOCKED_DOMAINS = [
  'doubleclick.net', 'googlesyndication.com', 'googleadservices.com',
  'googletagmanager.com', 'google-analytics.com', 'googletagservices.com',
  'hm.baidu.com', 'pos.baidu.com', 'cpro.baidu.com', 'cpro.baidustatic.com',
  'tanx.com', 'alimama.com', 'mmstat.com', 'go.mmstat.com',
  'scorecardresearch.com', 'quantserve.com', 'moatads.com',
  'mixpanel.com', 'segment.io', 'segment.com', 'hotjar.com', 'hotjar.io',
  'bugsnag.com', 'sentry.io', 'newrelic.com', 'nr-data.net',
  'firebase-analytics.com', 'app-measurement.com',
  'outbrain.com', 'taboola.com',
  'popads.net', 'popcash.net', 'propellerads.com', 'exoclick.com',
  'onclickads.net', 'adf.ly',
  'adsrvr.org', 'adsystem.com',
  'facebook.com/tr', 'analytics.twitter.com',
];

const TRACKER_PATTERNS = [
  /\/analytics\//i, /\/tracking\//i, /\/telemetry/i,
  /\/beacon/i, /\/collect\?/i, /\/pixel\//i,
  /google-analytics/i, /googletagmanager/i, /gtm\.js/i,
  /\/1x1\.gif/i, /\/px\.gif/i, /\/s\.gif/i,
];

// 统计
let stats = { blocked: 0, trackers: 0 };

// 拦截网络请求
chrome.webRequest.onBeforeRequest.addListener(
  (details) => {
    const url = details.url;
    const domain = new URL(url).hostname.toLowerCase();

    // 检查域名黑名单
    for (const blocked of BLOCKED_DOMAINS) {
      if (domain === blocked || domain.endsWith('.' + blocked)) {
        stats.blocked++;
        console.log(`[NETCLEAN] 拦截: ${domain}`);
        reportToBackend('tracker', domain);
        return { cancel: true };
      }
    }

    // 检查追踪路径
    for (const pattern of TRACKER_PATTERNS) {
      if (pattern.test(url)) {
        stats.trackers++;
        console.log(`[NETCLEAN] 拦截追踪: ${url.substring(0, 80)}`);
        reportToBackend('tracker', url.substring(0, 120));
        return { cancel: true };
      }
    }

    return { cancel: false };
  },
  { urls: ['<all_urls>'] },
  ['blocking']
);

// 向 Python 后端上报
function reportToBackend(type, detail) {
  fetch('http://127.0.0.1:5000/api/report', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, detail }),
  }).catch(() => {}); // 静默失败
}

console.log('[NETCLEAN] 后台脚本已加载，开始拦截');
