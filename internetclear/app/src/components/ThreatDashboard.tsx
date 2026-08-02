import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store/useStore';
import { Shield, Zap, Bug, AlertTriangle, TrendingUp } from 'lucide-react';

interface ThreatCard {
  label: string;
  value: number;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
}

function AnimatedNumber({ value, duration = 1500 }: { value: number; duration?: number }) {
  const [display, setDisplay] = useState(0);
  const startRef = useRef(0);
  const fromRef = useRef(0);

  useEffect(() => {
    fromRef.current = display;
    startRef.current = performance.now();

    let animId: number;
    const animate = (now: number) => {
      const elapsed = now - startRef.current;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(fromRef.current + (value - fromRef.current) * eased);
      setDisplay(current);
      if (progress < 1) animId = requestAnimationFrame(animate);
    };
    animId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animId);
  }, [value, duration]);

  return <span>{display.toLocaleString()}</span>;
}

export default function ThreatDashboard() {
  const { blockedThreats } = useStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 3500);
    return () => clearTimeout(timer);
  }, []);

  const dnsBlocked = Math.floor(blockedThreats * 0.35);
  const scriptBlocked = Math.floor(blockedThreats * 0.28);
  const contentBlocked = Math.floor(blockedThreats * 0.22);
  const popupBlocked = Math.floor(blockedThreats * 0.15);

  const cards: ThreatCard[] = [
    {
      label: 'DNS 劫持拦截',
      value: dnsBlocked,
      icon: <Shield className="w-4 h-4" />,
      color: '#0071E3',
      bgColor: '#F0F9FF',
    },
    {
      label: '恶意脚本拦截',
      value: scriptBlocked,
      icon: <Bug className="w-4 h-4" />,
      color: '#DC2626',
      bgColor: '#FFF1F0',
    },
    {
      label: '内容净化过滤',
      value: contentBlocked,
      icon: <Zap className="w-4 h-4" />,
      color: '#059669',
      bgColor: '#F0FDF4',
    },
    {
      label: '弹窗广告屏蔽',
      value: popupBlocked,
      icon: <AlertTriangle className="w-4 h-4" />,
      color: '#D97706',
      bgColor: '#FFFBEB',
    },
  ];

  if (!mounted) return null;

  return (
    <div
      className="fixed z-30"
      style={{
        bottom: '40px',
        left: '360px',
        right: '24px',
        animation: 'slideUp 0.6s ease-out',
      }}
    >
      <div className="modern-card p-5">
        {/* 标题行 */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4" style={{ color: '#86868B' }} />
            <span className="text-[13px] font-semibold" style={{ color: '#1D1D1F' }}>
              威胁拦截统计
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px]" style={{ color: '#86868B' }}>
              累计拦截
            </span>
            <span
              className="font-mono text-[18px] font-bold"
              style={{ color: '#1D1D1F', minWidth: '90px', textAlign: 'right' }}
            >
              <AnimatedNumber value={blockedThreats} />
            </span>
            <span className="text-[11px]" style={{ color: '#C7C7CC' }}>
              次
            </span>
          </div>
        </div>

        {/* 卡片网格 */}
        <div className="grid grid-cols-4 gap-3">
          {cards.map((card, index) => (
            <div
              key={card.label}
              className="flex items-center gap-3 p-3 rounded-xl"
              style={{
                background: card.bgColor,
                animationDelay: `${index * 0.08}s`,
                animation: 'slideUp 0.5s ease-out backwards',
              }}
            >
              <div
                className="flex items-center justify-center w-9 h-9 rounded-lg flex-shrink-0"
                style={{ background: 'rgba(255, 255, 255, 0.7)' }}
              >
                <span style={{ color: card.color }}>{card.icon}</span>
              </div>
              <div>
                <div className="text-[10px] mb-0.5" style={{ color: card.color, opacity: 0.8 }}>
                  {card.label}
                </div>
                <div
                  className="font-mono text-[15px] font-bold"
                  style={{ color: card.color }}
                >
                  <AnimatedNumber value={card.value} duration={2000} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
