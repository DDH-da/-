import { create } from 'zustand';

export interface ProtocolConfig {
  dohEncryption: boolean;
  tlsForce: boolean;
  sniProtection: boolean;
  scriptBlock: boolean;
  contentFilter: boolean;
  popupBlock: boolean;
}

export interface AppState {
  // 启动状态
  bootComplete: boolean;
  setBootComplete: (v: boolean) => void;

  // 协议配置
  protocols: ProtocolConfig;
  toggleProtocol: (key: keyof ProtocolConfig) => void;

  // 统计数据
  blockedThreats: number;
  incrementBlocked: () => void;

  // 脚本生成器
  showScriptModal: boolean;
  setShowScriptModal: (v: boolean) => void;

  // 鼠标位置（用于3D核心交互）
  mouseX: number;
  mouseY: number;
  setMousePos: (x: number, y: number) => void;

  // 安全等级 0-100
  securityLevel: number;

  // 当前时间
  currentTime: string;
  setCurrentTime: (t: string) => void;
}

export const useStore = create<AppState>((set) => ({
  bootComplete: false,
  setBootComplete: (v) => set({ bootComplete: v }),

  protocols: {
    dohEncryption: true,
    tlsForce: true,
    sniProtection: false,
    scriptBlock: true,
    contentFilter: true,
    popupBlock: true,
  },
  toggleProtocol: (key) => {
    set((state) => {
      const newProtocols = {
        ...state.protocols,
        [key]: !state.protocols[key],
      };
      // 计算安全等级
      const enabled = Object.values(newProtocols).filter(Boolean).length;
      const securityLevel = Math.round((enabled / 6) * 100);
      return { protocols: newProtocols, securityLevel };
    });
  },

  blockedThreats: 14203,
  incrementBlocked: () => set((s) => ({ blockedThreats: s.blockedThreats + 1 })),

  showScriptModal: false,
  setShowScriptModal: (v) => set({ showScriptModal: v }),

  mouseX: 0.5,
  mouseY: 0.5,
  setMousePos: (x, y) => set({ mouseX: x, mouseY: y }),

  securityLevel: 67,

  currentTime: '',
  setCurrentTime: (t) => set({ currentTime: t }),
}));
