import { useStore, type ProtocolConfig } from '../store/useStore';
import {
  Lock,
  ShieldCheck,
  EyeOff,
  FileCode,
  Filter,
  Ban,
  ChevronRight,
  Download,
  Settings,
} from 'lucide-react';

interface ProtocolItem {
  key: keyof ProtocolConfig;
  label: string;
  desc: string;
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
}

const connectionProtocols: ProtocolItem[] = [
  {
    key: 'dohEncryption',
    label: 'DoH 加密',
    desc: 'DNS-over-HTTPS 防止 DNS 劫持与污染',
    icon: <Lock className="w-4 h-4" />,
    iconBg: '#F0F9FF',
    iconColor: '#0071E3',
  },
  {
    key: 'tlsForce',
    label: 'TLS 1.3 强制',
    desc: '强制使用最新 TLS 加密通信协议',
    icon: <ShieldCheck className="w-4 h-4" />,
    iconBg: '#F0FDF4',
    iconColor: '#059669',
  },
  {
    key: 'sniProtection',
    label: 'SNI 防封锁',
    desc: '加密 SNI 扩展防止域名审查阻断',
    icon: <EyeOff className="w-4 h-4" />,
    iconBg: '#FFFBEB',
    iconColor: '#D97706',
  },
];

const contentProtocols: ProtocolItem[] = [
  {
    key: 'scriptBlock',
    label: '恶意脚本拦截',
    desc: '阻止运营商注入的广告与木马脚本',
    icon: <FileCode className="w-4 h-4" />,
    iconBg: '#FFF1F0',
    iconColor: '#DC2626',
  },
  {
    key: 'contentFilter',
    label: '内容净化过滤',
    desc: '过滤低俗内容与恶意 iframe 嵌套',
    icon: <Filter className="w-4 h-4" />,
    iconBg: '#F5F3FF',
    iconColor: '#7C3AED',
  },
  {
    key: 'popupBlock',
    label: '运营商弹窗屏蔽',
    desc: '拦截强制弹窗与后台流量偷跑',
    icon: <Ban className="w-4 h-4" />,
    iconBg: '#FFF7ED',
    iconColor: '#EA580C',
  },
];

export default function ControlPanel() {
  const { protocols, setShowScriptModal, securityLevel } = useStore();

  return (
    <aside
      className="fixed left-0 top-[52px] bottom-0 w-[340px] z-30 flex flex-col"
      style={{
        background: 'rgba(255, 255, 255, 0.96)',
        backdropFilter: 'blur(16px)',
        borderRight: '1px solid #E5E5EA',
      }}
    >
      {/* 安全等级指示 */}
      <div className="px-5 pt-5 pb-4">
        <div className="modern-card p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Settings className="w-4 h-4" style={{ color: '#86868B' }} />
              <span className="text-[13px] font-semibold" style={{ color: '#1D1D1F' }}>
                安全防护等级
              </span>
            </div>
            <span
              className="font-mono text-[20px] font-bold"
              style={{
                color: securityLevel >= 80 ? '#059669' : securityLevel >= 50 ? '#D97706' : '#DC2626',
              }}
            >
              {securityLevel}%
            </span>
          </div>
          <div className="security-bar">
            <div
              className="security-bar-fill"
              style={{
                width: `${securityLevel}%`,
                background:
                  securityLevel >= 80
                    ? '#34C759'
                    : securityLevel >= 50
                      ? '#FF9F0A'
                      : '#FF3B30',
              }}
            />
          </div>
          <div className="flex items-center justify-between mt-2">
            <span className="text-[10px]" style={{ color: '#C7C7CC' }}>
              {Object.values(protocols).filter(Boolean).length} / 6 协议已启用
            </span>
            <div className="flex items-center gap-1">
              <div
                className="w-1.5 h-1.5 rounded-full"
                style={{
                  background: securityLevel >= 80 ? '#34C759' : '#FF9F0A',
                }}
              />
              <span
                className="text-[10px]"
                style={{
                  color: securityLevel >= 80 ? '#059669' : '#D97706',
                }}
              >
                {securityLevel >= 80 ? '安全' : securityLevel >= 50 ? '一般' : '风险'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 协议状态条 */}
      <div className="px-5 pb-3 flex items-center gap-1">
        {Object.entries(protocols).map(([key, active]) => (
          <div
            key={key}
            className="flex-1 h-1 rounded-full transition-all duration-500"
            style={{
              background: active ? '#0071E3' : '#E5E5EA',
              opacity: active ? 1 : 0.5,
            }}
          />
        ))}
      </div>

      {/* 滚动区域 */}
      <div className="flex-1 overflow-y-auto px-5 pb-4">
        {/* 连接安全模块 */}
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-3 px-1">
            <div
              className="w-5 h-5 rounded-md flex items-center justify-center"
              style={{ background: '#F0F9FF' }}
            >
              <ChevronRight className="w-3 h-3" style={{ color: '#0071E3' }} />
            </div>
            <span
              className="text-[11px] font-semibold tracking-wider uppercase"
              style={{ color: '#0071E3' }}
            >
              连接安全
            </span>
          </div>
          <div className="space-y-2">
            {connectionProtocols.map((item) => (
              <ProtocolCard key={item.key} item={item} />
            ))}
          </div>
        </div>

        {/* 内容净化模块 */}
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-3 px-1">
            <div
              className="w-5 h-5 rounded-md flex items-center justify-center"
              style={{ background: '#FFF1F0' }}
            >
              <ChevronRight className="w-3 h-3" style={{ color: '#DC2626' }} />
            </div>
            <span
              className="text-[11px] font-semibold tracking-wider uppercase"
              style={{ color: '#DC2626' }}
            >
              内容净化
            </span>
          </div>
          <div className="space-y-2">
            {contentProtocols.map((item) => (
              <ProtocolCard key={item.key} item={item} />
            ))}
          </div>
        </div>
      </div>

      {/* 导出按钮 */}
      <div
        className="px-5 py-4"
        style={{ borderTop: '1px solid #E5E5EA' }}
      >
        <button className="btn-primary w-full" onClick={() => setShowScriptModal(true)}>
          <Download className="w-3.5 h-3.5" />
          <span>导出防护脚本</span>
        </button>
      </div>
    </aside>
  );
}

function ProtocolCard({ item }: { item: ProtocolItem }) {
  const { protocols, toggleProtocol } = useStore();
  const isActive = protocols[item.key];

  return (
    <div
      className={`protocol-card ${isActive ? 'protocol-card-active' : ''}`}
      onClick={() => toggleProtocol(item.key)}
    >
      {/* 图标 */}
      <div
        className="icon-box"
        style={{
          background: isActive ? item.iconBg : '#F5F5F7',
          color: isActive ? item.iconColor : '#C7C7CC',
          transition: 'all 0.2s ease',
        }}
      >
        {item.icon}
      </div>

      {/* 文本 */}
      <div className="flex-1 min-w-0">
        <div className="text-[13px] font-medium" style={{ color: '#1D1D1F' }}>
          {item.label}
        </div>
        <div className="text-[11px] mt-0.5 truncate" style={{ color: '#86868B' }}>
          {item.desc}
        </div>
      </div>

      {/* 开关 */}
      <div className={`toggle-modern ${isActive ? 'toggle-modern-active' : ''}`} />
    </div>
  );
}
