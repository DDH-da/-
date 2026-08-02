# 网络净化协议 v4.0.1

```
纯 Python 实现 | 零第三方依赖 | 真实拦截
```

启动后自动运行三个服务：DNS 代理 + HTTP 代理 + Web 控制界面。所有拦截数据从 **0** 开始，每次真实拦截才计数。

---

## 解决的三大问题

1. **运营商 DNS 劫持** — 强制插入广告、木马脚本
2. **流量中间人篡改** — HTTP 明文传输中注入恶意 JavaScript
3. **ISP 恶意代码植入** — 低俗网站无加密，运营商植入追踪代码

## 六层防护机制

| 层级 | 机制 | 作用 |
|------|------|------|
| DNS 代理 | 拦截恶意域名解析 | 广告/追踪域名返回 NXDOMAIN |
| HTTP 代理 | 黑名单请求拦截 | 恶意 URL 返回 403 |
| HTTPS 升级 | 301 重定向 | HTTP 强制升级 HTTPS |
| 追踪拦截 | 路径模式匹配 | analytics/telemetry/beacon 返回 204 |
| 扩展脚本拦截 | MutationObserver | 实时拦截页面注入的 `<script>` |
| 扩展弹窗屏蔽 | 重写 window.open | 拦截非用户触发的弹窗 |

---

## 文件结构

```
yuan-shield-python/
├── run.py              # 统一入口：启动所有服务 + Web UI
├── blocker.py          # 拦截规则引擎 + 真实统计管理
├── dns_proxy.py        # DNS 代理服务器 (DoH 转发 + 黑名单)
├── http_proxy.py       # HTTP 中间代理 + PAC 脚本
├── extension/          # 浏览器扩展 (Chrome/Edge)
│   ├── manifest.json
│   ├── background.js   # 网络请求拦截
│   └── content.js      # 页面脚本/弹窗/广告拦截
└── README.md
```

**总代码量：~500 行 Python + ~200 行 JavaScript。纯标准库，无 pip 安装。**

---

## 启动方式

```bash
cd yuan-shield-python
python run.py
```

输出示例：
```
========================================================
  网络净化协议 v4.0.1
  纯 Python 实现 | 零第三方依赖 | 真实拦截
========================================================

  启动以下服务:
    [DNS]  代理服务器  -> 127.0.0.1:5353
    [HTTP] 代理服务器  -> 127.0.0.1:8080
    [Web]  控制界面    -> http://127.0.0.1:5000

  [DNS] 代理已启动: 127.0.0.1:5353
  [DNS] 请将系统 DNS 设置为: 127.0.0.1#5353
  [HTTP] 代理已启动: http://127.0.0.1:8080
  [HTTP] PAC 脚本: http://127.0.0.1:8080/proxy.pac

  配置方式（选择其一即可）...

  [Web] 控制界面: http://127.0.0.1:5000
```

浏览器自动打开控制界面。所有统计数据从 **0** 开始。

---

## 三种配置方式（生效后自动拦截）

### 方式一：设置系统 DNS（推荐，全局保护所有程序）

**Windows:**
```
设置 → 网络和 Internet → 高级网络设置 → 更多网络适配器选项
→ 右键你的网络 → 属性 → Internet 协议版本 4 (TCP/IPv4)
→ 使用下面的 DNS 服务器地址:
    首选: 127.0.0.1
    备用: 1.1.1.1
```

**macOS:**
```
系统设置 → 网络 → 详细信息 → DNS → + 127.0.0.1
```

**Android:**
```
设置 → WLAN → 长按你的 Wi-Fi → 修改网络
→ 高级 → IP设置:静态 → DNS1: 127.0.0.1 → DNS2: 1.1.1.1
```

### 方式二：浏览器 PAC 脚本（仅保护浏览器）

```
Chrome: 设置 → 系统 → 打开代理设置 → 使用自动配置脚本
→ 填入: http://127.0.0.1:8080/proxy.pac
```

### 方式三：安装浏览器扩展（最完整保护）

```
1. 打开 chrome://extensions/
2. 开启右上角 开发者模式
3. 点击 加载已解压的扩展程序
4. 选择 extension/ 文件夹
```

扩展提供页面内脚本注入拦截 + 弹窗屏蔽 + 后台追踪拦截，配合 DNS/HTTP 代理形成完整防护链。

---

## Web 控制界面

浏览器打开 `http://127.0.0.1:5000`：

- **左侧**：DNS 代理信息 + 实时拦截日志 + 配置指南
- **顶部四卡片**：DNS 拦截 / HTTP 拦截 / HTTPS 升级 / 追踪拦截（全部从 0 开始）
- **中央**：3D 旋转核心动画 + 总拦截次数
- **底部**：最近 20 条拦截记录（含时间、类型、域名）
- **自动刷新**：每 2 秒从后端获取最新数据

---

## 拦截的域名（部分）

DNS 和 HTTP 代理共拦截 **200+ 恶意域名**：

- Google: doubleclick.net, google-analytics.com, googletagmanager.com...
- 百度: hm.baidu.com, pos.baidu.com, cpro.baidu.com...
- 阿里: tanx.com, alimama.com, mmstat.com...
- 追踪: mixpanel.com, hotjar.com, sentry.io, firebase-analytics.com...
- 广告网络: outbrain.com, taboola.com, scorecardresearch.com...
- 弹窗: popads.net, onclickads.net, propellerads.com...
- 运营商劫持: ad.xiaomi.com, ad.mi.com, ad.sohu.com...

---

## API 接口

| 接口 | 方法 | 说明 |
|------|------|------|
| `/` | GET | Web 控制界面 |
| `/api/live-stats` | GET | 实时统计数据（页面轮询） |
| `/api/status` | GET | 服务状态信息 |
| `/api/report` | POST | 扩展上报拦截事件 |
| `/proxy.pac` | GET | PAC 自动代理配置脚本 |

---

## 常见问题

**Q: 统计数字为什么是 0？**

这是正常的。数据从 0 开始，只有你实际访问了被拦截的网站后，数字才会增加。尝试访问含有广告的网站（如某些新闻站），你会看到拦截计数上升。

**Q: 设置了 DNS 后无法上网？**

确保程序正在运行（`python run.py` 的窗口没有关闭）。程序关闭后，请将系统 DNS 改回自动获取或 1.1.1.1。

**Q: 某些正常网站被误拦截？**

在 Web 界面查看拦截日志，确认被拦截的域名。如果确实误判，可以修改 `blocker.py` 中的 `BLOCKED_DOMAINS` 移除该域名，然后重启程序。

**Q: HTTPS 网站也能拦截吗？**

DNS 代理和 HTTP 代理可以拦截 HTTPS 网站的 DNS 解析和追踪请求（通过 SNI 信息）。对于页面内的脚本注入，需要安装浏览器扩展才能完全拦截。

---

MIT License

