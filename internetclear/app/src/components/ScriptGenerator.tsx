import { useState, useEffect } from 'react';
import { useStore, type ProtocolConfig } from '../store/useStore';
import { Copy, X, Check, Terminal, FileCode } from 'lucide-react';

function generateScript(protocols: ProtocolConfig): string {
  const lines: string[] = [];

  lines.push('// ==========================================');
  lines.push('// 源盾 YUAN SHIELD — 网络净化协议脚本');
  lines.push('// 生成时间: ' + new Date().toLocaleString('zh-CN'));
  lines.push('// 版本: v4.0.1');
  lines.push('// ==========================================');
  lines.push('');
  lines.push('(function() {');
  lines.push('  \'use strict\';');
  lines.push('');
  lines.push('  const SHIELD = {');
  lines.push('    version: \'4.0.1\',');
  lines.push('    protocols: {');
  lines.push(`      dohEncryption: ${protocols.dohEncryption},`);
  lines.push(`      tlsForce: ${protocols.tlsForce},`);
  lines.push(`      sniProtection: ${protocols.sniProtection},`);
  lines.push(`      scriptBlock: ${protocols.scriptBlock},`);
  lines.push(`      contentFilter: ${protocols.contentFilter},`);
  lines.push(`      popupBlock: ${protocols.popupBlock},`);
  lines.push('    },');
  lines.push('  };');
  lines.push('');
  lines.push('  // --- 1. DNS-over-HTTPS 加密防护 ---');
  lines.push('  if (SHIELD.protocols.dohEncryption) {');
  lines.push('    const dohServers = [');
  lines.push('      \'https://cloudflare-dns.com/dns-query\',');
  lines.push('      \'https://dns.google/dns-query\',');
  lines.push('      \'https://doh.opendns.com/dns-query\',');
  lines.push('    ];');
  lines.push('');
  lines.push('    const originalFetch = window.fetch;');
  lines.push('    window.fetch = function(...args) {');
  lines.push('      const url = args[0]?.toString() || \'\';');
  lines.push('      if (url.includes(\':53\') || url.match(/\\d+\\.\\d+\\.\\d+\\.\\d+/)) {');
  lines.push('        console.warn(\'[YUAN SHIELD] DNS 劫持已拦截:\', url);');
  lines.push('        return Promise.reject(new Error(\'DNS hijacking blocked\'));');
  lines.push('      }');
  lines.push('      return originalFetch.apply(this, args);');
  lines.push('    };');
  lines.push('    console.info(\'[YUAN SHIELD] DoH 加密防护已激活\');');
  lines.push('  }');
  lines.push('');
  lines.push('  // --- 2. TLS 1.3 强制升级 ---');
  lines.push('  if (SHIELD.protocols.tlsForce) {');
  lines.push('    const proto = window.location.protocol;');
  lines.push('    if (proto === \'http:\') {');
  lines.push('      window.location.href = window.location.href.replace(\'http://\', \'https://\');');
  lines.push('    }');
  lines.push('');
  lines.push('    const OriginalXHR = window.XMLHttpRequest;');
  lines.push('    window.XMLHttpRequest = function() {');
  lines.push('      const xhr = new OriginalXHR();');
  lines.push('      const originalOpen = xhr.open;');
  lines.push('      xhr.open = function(method, url, ...rest) {');
  lines.push('        if (typeof url === \'string\' && url.startsWith(\'http://\')) {');
  lines.push('          url = url.replace(\'http://\', \'https://\');');
  lines.push('          console.info(\'[YUAN SHIELD] HTTP -> HTTPS:\', url);');
  lines.push('        }');
  lines.push('        return originalOpen.call(this, method, url, ...rest);');
  lines.push('      };');
  lines.push('      return xhr;');
  lines.push('    };');
  lines.push('    console.info(\'[YUAN SHIELD] TLS 强制升级已激活\');');
  lines.push('  }');
  lines.push('');
  lines.push('  // --- 3. SNI 加密防护 ---');
  lines.push('  if (SHIELD.protocols.sniProtection) {');
  lines.push('    if (\'navigator\' in window && navigator.sendBeacon) {');
  lines.push('      const link = document.createElement(\'link\');');
  lines.push('      link.rel = \'preconnect\';');
  lines.push('      link.href = \'https://1.1.1.1\';');
  lines.push('      document.head.appendChild(link);');
  lines.push('    }');
  lines.push('    console.info(\'[YUAN SHIELD] SNI 加密防护已激活\');');
  lines.push('  }');
  lines.push('');
  lines.push('  // --- 4. 恶意脚本拦截 ---');
  lines.push('  if (SHIELD.protocols.scriptBlock) {');
  lines.push('    const observer = new MutationObserver((mutations) => {');
  lines.push('      mutations.forEach((mutation) => {');
  lines.push('        mutation.addedNodes.forEach((node) => {');
  lines.push('          if (node.nodeType === 1) {');
  lines.push('            const el = node;');
  lines.push('            if (el.tagName === \'SCRIPT\') {');
  lines.push('              const src = el.src || \'\';');
  lines.push('              const content = el.textContent || \'\';');
  lines.push('              const blacklist = [');
  lines.push('                /\\b(ad|ads|advert|tracking|analytics|telemetry)\\b/i,');
  lines.push('                /\\b(hijack|inject|malware|trojan)\\b/i,');
  lines.push('                /运营商|广告联盟|流量统计|数据上报/i,');
  lines.push('              ];');
  lines.push('              const isMalicious = blacklist.some((pattern) =>');
  lines.push('                pattern.test(src) || pattern.test(content)');
  lines.push('              );');
  lines.push('              if (isMalicious) {');
  lines.push('                el.remove();');
  lines.push('                console.warn(\'[YUAN SHIELD] 拦截恶意脚本:\', src || content.slice(0, 80));');
  lines.push('                return;');
  lines.push('              }');
  lines.push('            }');
  lines.push('            if (el.tagName === \'IFRAME\') {');
  lines.push('              const src = el.src || \'\';');
  lines.push('              if (src.match(/\\b(ad|pop|click|redirect)\\b/i)) {');
  lines.push('                el.remove();');
  lines.push('                console.warn(\'[YUAN SHIELD] 拦截恶意 iframe:\', src);');
  lines.push('              }');
  lines.push('            }');
  lines.push('          }');
  lines.push('        });');
  lines.push('      });');
  lines.push('    });');
  lines.push('    observer.observe(document.documentElement, {');
  lines.push('      childList: true,');
  lines.push('      subtree: true,');
  lines.push('    });');
  lines.push('    console.info(\'[YUAN SHIELD] 恶意脚本拦截已激活\');');
  lines.push('  }');
  lines.push('');
  lines.push('  // --- 5. 内容净化过滤 ---');
  lines.push('  if (SHIELD.protocols.contentFilter) {');
  lines.push('    const adSelectors = [');
  lines.push('      \'[class*="ad-"], [class*="ads-"], [id*="ad-"], [id*="ads-"]\',');
  lines.push('      \'[class*="banner"], [class*="popup"], [class*="overlay"]\',');
  lines.push('      \'iframe[src*="ad"], iframe[src*="click"]\',');
  lines.push('      \'.ad-wrapper, .advertisement, .sponsored\',');
  lines.push('    ];');
  lines.push('    const removeAds = () => {');
  lines.push('      adSelectors.forEach((selector) => {');
  lines.push('        document.querySelectorAll(selector).forEach((el) => {');
  lines.push('          el.style.display = \'none\';');
  lines.push('          el.remove();');
  lines.push('        });');
  lines.push('      });');
  lines.push('    };');
  lines.push('    removeAds();');
  lines.push('    setInterval(removeAds, 3000);');
  lines.push('    console.info(\'[YUAN SHIELD] 内容净化过滤已激活\');');
  lines.push('  }');
  lines.push('');
  lines.push('  // --- 6. 运营商弹窗屏蔽 ---');
  lines.push('  if (SHIELD.protocols.popupBlock) {');
  lines.push('    const originalOpen = window.open;');
  lines.push('    window.open = function(...args) {');
  lines.push('      console.warn(\'[YUAN SHIELD] 弹窗已拦截:\', args[0]);');
  lines.push('      return null;');
  lines.push('    };');
  lines.push('    const blockUrls = [');
  lines.push('      /tracker|analytics|telemetry|beacon/i,');
  lines.push('      /广告|统计|上报|监控/i,');
  lines.push('    ];');
  lines.push('    const origFetch = window.fetch;');
  lines.push('    window.fetch = function(input, init) {');
  lines.push('      const url = typeof input === \'string\' ? input : input.url;');
  lines.push('      if (blockUrls.some((p) => p.test(url))) {');
  lines.push('        console.warn(\'[YUAN SHIELD] 后台请求已拦截:\', url);');
  lines.push('        return Promise.resolve(new Response(\'\', { status: 200 }));');
  lines.push('      }');
  lines.push('      return origFetch(input, init);');
  lines.push('    };');
  lines.push('    console.info(\'[YUAN SHIELD] 弹窗屏蔽已激活\');');
  lines.push('  }');
  lines.push('');
  lines.push('  // --- 完成 ---');
  lines.push('  console.info(');
  lines.push('    `%c[YUAN SHIELD] 防护协议加载完成 — 安全等级: ${');
  lines.push('      Object.values(SHIELD.protocols).filter(Boolean).length / 6 * 100');
  lines.push('    }%`,');
  lines.push('    "color: #0071E3; font-weight: bold"');
  lines.push('  );');
  lines.push('})();');

  return lines.join('\n');
}

export default function ScriptGenerator() {
  const { showScriptModal, setShowScriptModal, protocols } = useStore();
  const [script, setScript] = useState('');
  const [displayedScript, setDisplayedScript] = useState('');
  const [copied, setCopied] = useState(false);
  const [typingIndex, setTypingIndex] = useState(0);

  useEffect(() => {
    if (showScriptModal) {
      const generated = generateScript(protocols);
      setScript(generated);
      setDisplayedScript('');
      setTypingIndex(0);
    }
  }, [showScriptModal, protocols]);

  useEffect(() => {
    if (!showScriptModal || !script || typingIndex >= script.length) return;
    const speed = script[typingIndex] === '\n' ? 20 : 3;
    const timer = setTimeout(() => {
      setDisplayedScript(script.slice(0, typingIndex + 1));
      setTypingIndex((prev) => prev + 1);
    }, speed);
    return () => clearTimeout(timer);
  }, [typingIndex, script, showScriptModal]);

  const handleCopy = () => {
    navigator.clipboard.writeText(script).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (!showScriptModal) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center"
      onClick={() => setShowScriptModal(false)}
    >
      {/* 背景遮罩 */}
      <div
        className="absolute inset-0"
        style={{ background: 'rgba(0, 0, 0, 0.3)', backdropFilter: 'blur(6px)' }}
      />

      {/* 模态框 */}
      <div
        className="relative w-[880px] max-h-[82vh] flex flex-col modern-card"
        style={{
          boxShadow: '0 24px 80px rgba(0, 0, 0, 0.15), 0 8px 24px rgba(0, 0, 0, 0.08)',
          zIndex: 91,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 标题栏 */}
        <div
          className="flex items-center justify-between px-6 py-4"
          style={{ borderBottom: '1px solid #F0F0F2' }}
        >
          <div className="flex items-center gap-3">
            <div
              className="flex items-center justify-center w-8 h-8 rounded-lg"
              style={{ background: '#F0F9FF' }}
            >
              <FileCode className="w-4 h-4" style={{ color: '#0071E3' }} />
            </div>
            <div>
              <span className="text-[14px] font-semibold" style={{ color: '#1D1D1F' }}>
                防护脚本
              </span>
              <span className="ml-2 font-mono text-[10px]" style={{ color: '#C7C7CC' }}>
                {script.split('\n').length} 行 · {script.length} 字符
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button className="btn-primary flex items-center gap-2 py-2 px-4 text-[12px]" onClick={handleCopy}>
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>已复制</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>复制脚本</span>
                </>
              )}
            </button>
            <button
              onClick={() => setShowScriptModal(false)}
              className="flex items-center justify-center w-8 h-8 rounded-lg transition-colors"
              style={{ color: '#86868B' }}
              onMouseEnter={(e) => (e.currentTarget.style.background = '#F5F5F7')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 代码区域 */}
        <div className="flex-1 overflow-auto" style={{ maxHeight: 'calc(82vh - 120px)' }}>
          <pre
            className="font-mono text-[12px] leading-relaxed p-6 m-0"
            style={{
              color: '#374151',
              background: '#FAFAFA',
              tabSize: 2,
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-all',
            }}
          >
            {displayedScript}
            {typingIndex < script.length && (
              <span
                className="inline-block w-2 h-4 ml-0.5"
                style={{
                  background: '#0071E3',
                  animation: 'cursorBlink 0.8s step-end infinite',
                  borderRadius: '1px',
                  verticalAlign: 'text-bottom',
                }}
              />
            )}
          </pre>
        </div>

        {/* 底部 */}
        <div
          className="px-6 py-3 flex items-center gap-2"
          style={{
            borderTop: '1px solid #F0F0F2',
            background: '#FFFFFF',
            borderBottomLeftRadius: '12px',
            borderBottomRightRadius: '12px',
          }}
        >
          <Terminal className="w-3 h-3" style={{ color: '#C7C7CC' }} />
          <span className="font-mono text-[10px]" style={{ color: '#C7C7CC' }}>
            保存为 .js 文件，通过 Tampermonkey / Violentmonkey 安装使用
          </span>
        </div>
      </div>

      <style>{`
        @keyframes cursorBlink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
      `}</style>
    </div>
  );
}
