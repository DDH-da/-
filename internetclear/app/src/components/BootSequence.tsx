import { useState, useEffect } from 'react';
import { useStore } from '../store/useStore';

const BOOT_LINES = [
  { text: '正在初始化源盾协议...', delay: 300 },
  { text: '> 加载核心防御模块 [OK]', delay: 600 },
  { text: '> 连接加密 DNS 服务器 [OK]', delay: 900 },
  { text: '> 启动脚本注入拦截器 [OK]', delay: 1200 },
  { text: '> 激活内容净化引擎 [OK]', delay: 1500 },
  { text: '> 检测网络环境...', delay: 1800 },
  { text: '> 发现 3 个潜在劫持节点', delay: 2100 },
  { text: '> 自动清除威胁源 [DONE]', delay: 2400 },
  { text: '> 建立安全隧道 [ACTIVE]', delay: 2700 },
  { text: '环境检测完成。系统就绪。', delay: 3000 },
];

export default function BootSequence() {
  const [visibleLines, setVisibleLines] = useState(0);
  const [fadeOut, setFadeOut] = useState(false);
  const setBootComplete = useStore((s) => s.setBootComplete);

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];

    BOOT_LINES.forEach((line, index) => {
      const timer = setTimeout(() => setVisibleLines(index + 1), line.delay);
      timers.push(timer);
    });

    const fadeTimer = setTimeout(() => setFadeOut(true), 3200);
    timers.push(fadeTimer);

    const completeTimer = setTimeout(() => setBootComplete(true), 3800);
    timers.push(completeTimer);

    return () => timers.forEach((t) => clearTimeout(t));
  }, [setBootComplete]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center"
      style={{
        background: '#F5F5F7',
        opacity: fadeOut ? 0 : 1,
        transition: 'opacity 0.6s ease-out',
        pointerEvents: fadeOut ? 'none' : 'auto',
      }}
    >
      {/* 中央内容 */}
      <div className="w-[560px]">
        {/* Logo */}
        <div
          className="flex items-center justify-center gap-3 mb-10"
          style={{ animation: 'fadeInUp 0.4s ease-out' }}
        >
          <div
            className="flex items-center justify-center w-12 h-12 rounded-xl"
            style={{
              background: '#0071E3',
              boxShadow: '0 4px 16px rgba(0, 113, 227, 0.25)',
            }}
          >
            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
            </svg>
          </div>
          <div>
            <div className="text-[22px] font-bold tracking-tight" style={{ color: '#1D1D1F' }}>
              源盾
            </div>
            <div className="font-mono text-[10px] tracking-widest" style={{ color: '#C7C7CC' }}>
              YUAN SHIELD
            </div>
          </div>
        </div>

        {/* 终端输出 */}
        <div
          className="modern-card p-6"
          style={{ animation: 'fadeInUp 0.5s ease-out 0.1s backwards' }}
        >
          <div className="font-mono text-[12px] leading-relaxed space-y-1.5">
            {BOOT_LINES.slice(0, visibleLines).map((line, index) => (
              <div
                key={index}
                className="flex items-start gap-2"
                style={{ animation: 'fadeIn 0.2s ease-out' }}
              >
                <span
                  className="flex-shrink-0 mt-0.5"
                  style={{
                    fontSize: '10px',
                    color: line.text.includes('劫持') || line.text.includes('威胁')
                      ? '#DC2626'
                      : '#0071E3',
                  }}
                >
                  {'>'}
                </span>
                <span
                  style={{
                    color: line.text.includes('OK') || line.text.includes('DONE') || line.text.includes('ACTIVE')
                      ? '#059669'
                      : line.text.includes('劫持') || line.text.includes('威胁')
                        ? '#DC2626'
                        : '#1D1D1F',
                  }}
                >
                  {line.text}
                </span>
              </div>
            ))}

            {/* 光标 */}
            {visibleLines < BOOT_LINES.length && (
              <div className="flex items-center gap-2 mt-1">
                <span style={{ color: '#0071E3', fontSize: '10px' }}>{'>'}</span>
                <span
                  className="inline-block w-2 h-4"
                  style={{
                    background: '#0071E3',
                    animation: 'blink 0.8s step-end infinite',
                    borderRadius: '1px',
                  }}
                />
              </div>
            )}
          </div>

          {/* 就绪提示 */}
          {visibleLines >= BOOT_LINES.length && (
            <div
              className="mt-5 pt-4 flex items-center gap-2.5"
              style={{
                borderTop: '1px solid #E5E5EA',
                animation: 'fadeIn 0.4s ease-out',
              }}
            >
              <div
                className="w-2.5 h-2.5 rounded-full"
                style={{
                  background: '#34C759',
                  boxShadow: '0 0 6px rgba(52, 199, 89, 0.4)',
                }}
              />
              <span
                className="font-mono text-[11px] font-medium tracking-wider"
                style={{ color: '#059669' }}
              >
                SYSTEM READY
              </span>
            </div>
          )}
        </div>

        {/* 进度条 */}
        <div className="mt-4 px-1">
          <div className="h-1 rounded-full overflow-hidden" style={{ background: '#E5E5EA' }}>
            <div
              className="h-full rounded-full transition-all duration-300 ease-out"
              style={{
                width: `${Math.min((visibleLines / BOOT_LINES.length) * 100, 100)}%`,
                background: '#0071E3',
              }}
            />
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
      `}</style>
    </div>
  );
}
