import { useStore } from './store/useStore';
import { useMouseTracker } from './hooks/useMouseTracker';
import AmbientParticles from './components/AmbientParticles';
import MechanicalCore from './components/MechanicalCore';
import TopStatusBar from './components/TopStatusBar';
import ControlPanel from './components/ControlPanel';
import ThreatDashboard from './components/ThreatDashboard';
import ScriptGenerator from './components/ScriptGenerator';
import BootSequence from './components/BootSequence';

export default function App() {
  const bootComplete = useStore((s) => s.bootComplete);

  useMouseTracker();

  return (
    <div
      className="fixed inset-0"
      style={{
        background: '#F5F5F7',
        overflow: 'hidden',
      }}
    >
      {/* 启动序列 */}
      {!bootComplete && <BootSequence />}

      {/* 极淡的粒子背景 */}
      <AmbientParticles />

      {/* 主内容区域 */}
      <div
        className="fixed inset-0"
        style={{
          opacity: bootComplete ? 1 : 0,
          transition: 'opacity 0.6s ease-out',
          zIndex: 10,
        }}
      >
        {/* 顶部状态栏 */}
        <TopStatusBar />

        {/* 左侧控制面板 */}
        <ControlPanel />

        {/* 中央 3D 核心 */}
        <MechanicalCore />

        {/* 威胁统计仪表盘 */}
        <ThreatDashboard />
      </div>

      {/* 脚本生成器模态框 */}
      <ScriptGenerator />

      {/* 底部版权信息 */}
      <div
        className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-center"
        style={{
          paddingLeft: '380px',
          height: '28px',
        }}
      >
        <span className="text-[10px] text-[#C7C7CC] tracking-wider">
          源盾 YUAN SHIELD v4.0.1 · 网络净化协议
        </span>
      </div>
    </div>
  );
}
