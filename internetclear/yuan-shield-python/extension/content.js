// 网络净化协议 — 内容脚本
// 实时拦截页面内的恶意脚本注入、弹窗、广告元素

(function() {
  'use strict';

  // ========== 配置 ==========
  const BAD_SCRIPT_PATTERNS = [
    /\b(ad|ads|advert|tracking|analytics|telemetry)\b/i,
    /\b(hijack|inject|malware|trojan|keylogger)\b/i,
    /运营商|广告联盟|流量统计|数据上报|弹窗广告/i,
    /eval\s*\(/i,
    /document\.write\s*\(/i,
    /atob\s*\(/i,
    /String\.fromCharCode/i,
  ];

  const AD_SELECTORS = [
    '[class*="ad-"], [class*="ads-"], [id*="ad-"], [id*="ads-"]',
    '[class*="banner"][class*="ad"], [class*="popup"][class*="ad"]',
    'iframe[src*="ad"], iframe[src*="click"], iframe[src*="tracker"]',
    '.ad-wrapper, .advertisement, .sponsored, .promoted',
    '[class*="cpro"], [id*="cpro"]',
    '[class*="tanx"], [id*="tanx"]',
    '[class*="adsbygoogle"], [id*="adsbygoogle"]',
  ];

  let blockedCount = 0;

  // ========== 上报函数 ==========
  function report(type, detail) {
    blockedCount++;
    fetch('http://127.0.0.1:5000/api/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, detail: detail.substring(0, 200) }),
    }).catch(() => {});
  }

  // ========== 1. 拦截恶意脚本注入 ==========
  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeType !== 1) return; // 只处理元素节点

        // 拦截恶意 <script>
        if (node.tagName === 'SCRIPT') {
          const src = node.src || '';
          const text = node.textContent || '';
          const isBad = BAD_SCRIPT_PATTERNS.some(p => p.test(src) || p.test(text));
          if (isBad) {
            node.remove();
            report('script', `恶意脚本: ${src || text.substring(0, 80)}`);
            console.log(`[NETCLEAN] 拦截恶意脚本: ${src || text.substring(0, 60)}`);
            return;
          }
        }

        // 拦截恶意 <iframe>
        if (node.tagName === 'IFRAME') {
          const src = node.src || '';
          if (/ad|pop|click|redirect|tracker/i.test(src)) {
            node.remove();
            report('script', `恶意iframe: ${src}`);
            console.log(`[NETCLEAN] 拦截恶意iframe: ${src}`);
            return;
          }
        }

        // 拦截嵌套的恶意脚本（父元素包含脚本）
        if (node.querySelectorAll) {
          const badScripts = node.querySelectorAll('script');
          badScripts.forEach((s) => {
            const src = s.src || '';
            const text = s.textContent || '';
            if (BAD_SCRIPT_PATTERNS.some(p => p.test(src) || p.test(text))) {
              s.remove();
              report('script', `嵌套恶意脚本: ${src || text.substring(0, 80)}`);
            }
          });
        }
      });
    });
  });

  // 开始监控
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });

  // ========== 2. 清理已有广告 ==========
  function cleanAds() {
    AD_SELECTORS.forEach((selector) => {
      document.querySelectorAll(selector).forEach((el) => {
        if (el && el.parentNode) {
          el.style.cssText = 'display:none !important;visibility:hidden !important';
          el.remove();
        }
      });
    });
  }

  // 立即清理 + 定时扫描
  cleanAds();
  setInterval(cleanAds, 3000);

  // ========== 3. 拦截 window.open 弹窗 ==========
  const originalOpen = window.open;
  window.open = function(...args) {
    report('script', `弹窗拦截: ${args[0] || '未知'}`);
    console.log(`[NETCLEAN] 弹窗已拦截: ${args[0] || '未知'}`);
    return null;
  };

  // ========== 4. 拦截 fetch 追踪请求 ==========
  const origFetch = window.fetch;
  window.fetch = function(input, init) {
    const url = typeof input === 'string' ? input : (input?.url || '');
    const trackerPatterns = [
      /tracker|analytics|telemetry|beacon|monitor/i,
      /广告|统计|上报|监控|埋点/i,
    ];
    if (trackerPatterns.some(p => p.test(url))) {
      report('script', `追踪请求拦截: ${url}`);
      console.log(`[NETCLEAN] 追踪请求已拦截: ${url}`);
      return Promise.resolve(new Response('', { status: 200 }));
    }
    return origFetch(input, init);
  };

  // ========== 5. HTTPS 强制升级 ==========
  if (location.protocol === 'http:') {
    // 不强制跳转，避免影响本地开发
    // 但通过 MutationObserver 已拦截大部分注入
  }

  // ========== 完成 ==========
  console.log('[NETCLEAN] 内容脚本已加载，页面净化已激活');
  document.title = '[保护中] ' + document.title;
})();
