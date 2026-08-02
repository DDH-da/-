import { useEffect, useRef } from 'react';
import { useStore } from '../store/useStore';
import { Shield, Lock, Wifi, Clock } from 'lucide-react';

export default function TopStatusBar() {
  const { currentTime, setCurrentTime, protocols, blockedThreats, securityLevel } = useStore();
  const intervalRef = useRef<ReturnType<typeof setInterval>>(null);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const str = now.toLocaleTimeString('zh-CN', {
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      setCurrentTime(str);
    };
    updateTime();
    intervalRef.current = setInterval(updateTime, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [setCurrentTime]);

  const activeProtocols = Object.values(protocols).filter(Boolean).length;

  return (
    <header
      className="fixed top-0 left-0 right-0 h-[52px] flex items-center justify-between px-6 z-40"
      style={{
        background: 'rgba(255, 255, 255, 0.92)',
        borderBottom: '1px solid #E5E5EA',
        backdropFilter: 'blur(12px)',
      }}
    >
      {/* 左侧：品牌 */}
      <div className="flex items-center gap-3">
        <div
          className="flex items-center justify-center w-7 h-7 rounded-lg"
          style={{ background: '#0071E3' }}
        >
          <Shield className="w-4 h-4 text-white" />
        </div>
        <div className="flex flex-col">
          <span
            className="text-[13px] font-semibold tracking-tight"
            style={{ color: '#1D1D1F' }}
          >
            源盾
          </span>
          <span className="font-mono text-[9px] tracking-wider" style={{ color: '#C7C7CC' }}>
            YUAN SHIELD v4.0.1
          </span>
        </div>
      </div>

      {/* 右侧：状态信息 */}
      <div className="flex items-center gap-5">
        {/* 协议状态 */}
        <div className="flex items-center gap-1.5">
          <div
            className="w-2 h-2 rounded-full"
            style={{
              background: '#34C759',
              boxShadow: '0 0 4px rgba(52, 199, 89, 0.4)',
            }}
          />
          <span className="text-[12px]" style={{ color: '#86868B' }}>
            {activeProtocols}/6 协议活跃
          </span>
        </div>

        {/* DNS 加密 */}
        <div className="flex items-center gap-1.5">
          <Lock className="w-3 h-3" style={{ color: '#0071E3' }} />
          <span
            className="font-mono text-[11px] tracking-wide"
            style={{ color: '#0071E3' }}
          >
            DoH ACTIVE
          </span>
        </div>

        {/* 防护等级 */}
        <div
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md"
          style={{ background: securityLevel >= 80 ? '#F0FDF4' : securityLevel >= 50 ? '#FFFBEB' : '#FFF1F0' }}
        >
          <Wifi
            className="w-3 h-3"
            style={{
              color: securityLevel >= 80 ? '#059669' : securityLevel >= 50 ? '#D97706' : '#DC2626',
            }}
          />
          <span
            className="font-mono text-[11px] font-medium"
            style={{
              color: securityLevel >= 80 ? '#059669' : securityLevel >= 50 ? '#D97706' : '#DC2626',
            }}
          >
            {securityLevel}%
          </span>
        </div>

        <div className="w-px h-4" style={{ background: '#E5E5EA' }} />

        {/* 拦截计数 */}
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-[11px]" style={{ color: '#86868B' }}>
            已拦截
          </span>
          <span className="font-mono text-[12px] font-semibold" style={{ color: '#1D1D1F' }}>
            {blockedThreats.toLocaleString()}
          </span>
        </div>

        <div className="w-px h-4" style={{ background: '#E5E5EA' }} />

        {/* 时间 */}
        <div className="flex items-center gap-1.5">
          <Clock className="w-3 h-3" style={{ color: '#C7C7CC' }} />
          <span className="font-mono text-[12px] tabular-nums" style={{ color: '#86868B' }}>
            {currentTime}
          </span>
        </div>
      </div>
    </header>
  );
}
