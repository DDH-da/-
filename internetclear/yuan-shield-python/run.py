#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
网络净化协议 — 统一入口
启动: python run.py

启动以下服务:
  1. DNS 代理 (UDP 5353) — 拦截恶意域名解析
  2. HTTP 代理 (TCP 8080) — 拦截 HTTP 请求/强制 HTTPS
  3. Web 控制界面 (TCP 5000) — 实时展示拦截数据

拦截数据从 0 开始，每次真实拦截才计数。
"""

import json
import threading
import time
import webbrowser
import os
import platform
from http.server import HTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs

from blocker import engine
from dns_proxy import DNSProxy
from http_proxy import HTTPProxy

# ========== 配置 ==========
DNS_PORT = 5353
HTTP_PROXY_PORT = 8080
WEB_UI_PORT = 5000


# ========== Web UI HTML ==========
HTML_UI = r"""
<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta http-equiv="refresh" content="3">
<title>网络净化协议</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',system-ui,sans-serif;background:#F5F5F7;color:#1D1D1F;min-height:100vh}
.topbar{position:fixed;top:0;left:0;right:0;height:52px;background:rgba(255,255,255,.92);backdrop-filter:blur(12px);border-bottom:1px solid #E5E5EA;display:flex;align-items:center;justify-content:space-between;padding:0 24px;z-index:100}
.brand{display:flex;align-items:center;gap:10px}
.bicon{width:30px;height:30px;background:#0071E3;border-radius:8px;display:flex;align-items:center;justify-content:center}
.bicon svg{width:18px;height:18px;fill:#fff}
.bt{font-size:15px;font-weight:600}.bv{font-size:10px;color:#C7C7CC;font-family:monospace}
.tr{display:flex;align-items:center;gap:16px}
.pill{display:flex;align-items:center;gap:6px;padding:4px 12px;border-radius:20px;font-size:12px;font-weight:500}
.pill.g{background:#F0FDF4;color:#059669}.pill.r{background:#FFF1F0;color:#DC2626}
.pill .dot{width:7px;height:7px;border-radius:50%;background:currentColor;animation:pulse 2s ease-in-out infinite}
@keyframes pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.6;transform:scale(1.2)}}

.layout{display:flex;padding-top:52px;min-height:100vh}
.sidebar{width:340px;background:rgba(255,255,255,.96);border-right:1px solid #E5E5EA;padding:20px;overflow-y:auto;position:fixed;top:52px;bottom:0;left:0}
.card{background:#fff;border-radius:12px;border:1px solid #E5E5EA;padding:16px;margin-bottom:16px;box-shadow:0 1px 3px rgba(0,0,0,.04)}
.sch{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}
.sct{font-size:13px;font-weight:600}.scs{font-family:monospace;font-size:22px;font-weight:700}
.scs.ok{color:#059669}.scs.wa{color:#D97706}.scs.da{color:#DC2626}
.pbar{height:6px;background:#E5E5EA;border-radius:3px;overflow:hidden}
.pfill{height:100%;border-radius:3px;transition:width .5s ease}
.pfill.ok{background:#34C759}.pfill.wa{background:#FF9F0A}.pfill.da{background:#FF3B30}
.scm{display:flex;justify-content:space-between;margin-top:8px;font-size:11px;color:#86868B}

.st{display:flex;align-items:center;gap:6px;margin-bottom:10px;padding:0 2px}
.st .sd{width:6px;height:6px;border-radius:50%}
.st span{font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase}

.info-list{display:flex;flex-direction:column;gap:8px}
.info-item{padding:10px 12px;background:#FAFAFA;border-radius:8px;font-size:12px}
.info-item .label{color:#86868B}.info-item .val{color:#1D1D1F;font-weight:500}
.info-item .code{font-family:monospace;background:#F0F0F2;padding:2px 6px;border-radius:4px;font-size:11px}

.log-box{max-height:300px;overflow-y:auto}
.log-entry{padding:6px 10px;font-size:11px;border-bottom:1px solid #F5F5F5;display:flex;gap:8px}
.log-entry .t{color:#86868B;font-family:monospace;flex-shrink:0}
.log-entry .m{flex:1}.log-entry.dns .m{color:#0071E3}
.log-entry.http .m{color:#DC2626}.log-entry.script .m{color:#059669}

.guide{background:#F0F9FF;border:1px solid #BFDBFE;padding:14px;border-radius:10px;margin-bottom:16px}
.guide-title{font-size:12px;font-weight:600;color:#1D1D1F;margin-bottom:6px}
.guide-text{font-size:11px;color:#4B5563;line-height:1.6}
.guide-text code{background:#E0F2FE;padding:1px 5px;border-radius:3px;font-family:monospace}

.content{flex:1;margin-left:340px;padding:24px;display:flex;flex-direction:column;gap:20px}
.stats-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}
.si{display:flex;align-items:center;gap:10px;padding:14px;border-radius:10px}
.si.b{background:#F0F9FF}.si.r{background:#FFF1F0}.si.g{background:#F0FDF4}.si.o{background:#FFFBEB}
.sic{width:36px;height:36px;border-radius:9px;background:rgba(255,255,255,.7);display:flex;align-items:center;justify-content:center}
.sl{font-size:10px;opacity:.7;margin-bottom:2px}
.sv{font-family:monospace;font-size:18px;font-weight:700}

.core-a{flex:1;display:flex;align-items:center;justify-content:center;min-height:200px}
.core-w{position:relative;width:300px;height:300px}
.core-r{position:absolute;border:2px solid #E5E5EA;border-radius:50%;top:50%;left:50%;transform:translate(-50%,-50%);animation:rr linear infinite}
.core-r:nth-child(1){width:280px;height:280px;animation-duration:12s;border-color:#E5E5EA}
.core-r:nth-child(2){width:220px;height:220px;animation-duration:9s;border-color:#D1D1D6;border-width:1.5px;animation-direction:reverse}
.core-r:nth-child(3){width:160px;height:160px;animation-duration:7s;border-color:#C7C7CC;border-width:1px}
.core-r:nth-child(4){width:100px;height:100px;animation-duration:5s;border-color:rgba(0,113,227,.25);border-width:2px;animation-direction:reverse}
.core-c{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:24px;height:24px;background:#0071E3;border-radius:50%;box-shadow:0 0 30px rgba(0,113,227,.3);animation:cp 2s ease-in-out infinite}
.core-i{position:absolute;bottom:-10px;left:50%;transform:translateX(-50%);text-align:center;white-space:nowrap;font-size:11px;color:#86868B}
@keyframes rr{from{transform:translate(-50%,-50%) rotateX(60deg) rotateZ(0)}to{transform:translate(-50%,-50%) rotateX(60deg) rotateZ(360deg)}}
@keyframes cp{0%,100%{transform:translate(-50%,-50%) scale(1);opacity:1}50%{transform:translate(-50%,-50%) scale(1.15);opacity:.8}}

.scrad{background:#fff;border-radius:12px;border:1px solid #E5E5EA;padding:20px;box-shadow:0 1px 3px rgba(0,0,0,.04)}
.scrh{display:flex;align-items:center;justify-content:space-between;margin-bottom:16px}
.scrt{font-size:14px;font-weight:600}
.scrs{font-family:monospace;font-size:14px;color:#86868B}

::-webkit-scrollbar{width:5px}::-webkit-scrollbar-thumb{background:#D1D1D6;border-radius:3px}
@media(max-width:900px){.sidebar{display:none}.content{margin-left:0}.stats-grid{grid-template-columns:repeat(2,1fr)}}
</style>
</head>
<body>
<nav class="topbar">
<div class="brand">
<div class="bicon"><svg viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></div>
<div><div class="bt">网络净化</div><div class="bv">v4.0.1 | 运行中</div></div>
</div>
<div class="tr">
<div class="pill g"><div class="dot"></div><span id="dnsStat">DNS代理 运行中</span></div>
<div class="pill g"><div class="dot"></div><span id="httpStat">HTTP代理 运行中</span></div>
<div style="font-family:monospace;font-size:12px;color:#86868B" id="clock">--:--:--</div>
</div>
</nav>

<div class="layout">
<aside class="sidebar">
<div class="card">
<div class="sch"><span class="sct">安全防护状态</span><span class="scs ok" id="scdis">ACTIVE</span></div>
<div class="pbar"><div class="pfill ok" id="scbar" style="width:100%"></div></div>
<div class="scm"><span id="uptime">运行 00:00:00</span><span id="status">工作中</span></div>
</div>

<div class="guide">
<div class="guide-title">如何让防护生效</div>
<div class="guide-text">
<b>方式1 - 设置系统DNS（推荐，全局有效）：</b><br>
将DNS服务器设置为 <code>127.0.0.1</code>，本程序会过滤恶意域名。<br><br>
<b>方式2 - 浏览器PAC脚本：</b><br>
在浏览器代理设置中使用地址 <code>http://127.0.0.1:PORT/proxy.pac</code><br><br>
<b>方式3 - 安装浏览器扩展：</b><br>
打开 <code>chrome://extensions/</code> → 开启开发者模式 → 加载 <code>extension/</code> 文件夹
</div>
</div>

<div class="st"><div class="sd" style="background:#0071E3"></div><span style="color:#0071E3">DNS 拦截日志</span></div>
<div class="card log-box" id="logBox">
<div style="color:#C7C7CC;font-size:11px;padding:10px">等待拦截事件...</div>
</div>

<div class="st" style="margin-top:16px"><div class="sd" style="background:#059669"></div><span style="color:#059669">代理信息</span></div>
<div class="info-list">
<div class="info-item"><span class="label">DNS 代理: </span><span class="code">127.0.0.1:DNS_PORT</span></div>
<div class="info-item"><span class="label">HTTP 代理: </span><span class="code">127.0.0.1:PROXY_PORT</span></div>
<div class="info-item"><span class="label">PAC 脚本: </span><span class="code">http://127.0.0.1:PROXY_PORT/proxy.pac</span></div>
<div class="info-item"><span class="label">本页面: </span><span class="code">http://127.0.0.1:WEB_PORT</span></div>
</div>
</aside>

<main class="content">
<div class="stats-grid">
<div class="si b">
<div class="sic" style="color:#0071E3"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></div>
<div><div class="sl" style="color:#0071E3">DNS 拦截</div><div class="sv" style="color:#0071E3" id="v_dns">0</div></div>
</div>
<div class="si r">
<div class="sic" style="color:#DC2626"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></div>
<div><div class="sl" style="color:#DC2626">HTTP 拦截</div><div class="sv" style="color:#DC2626" id="v_http">0</div></div>
</div>
<div class="si g">
<div class="sic" style="color:#059669"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg></div>
<div><div class="sl" style="color:#059669">HTTPS 升级</div><div class="sv" style="color:#059669" id="v_https">0</div></div>
</div>
<div class="si o">
<div class="sic" style="color:#D97706"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg></div>
<div><div class="sl" style="color:#D97706">追踪拦截</div><div class="sv" style="color:#D97706" id="v_track">0</div></div>
</div>
</div>

<div class="core-a">
<div class="core-w">
<div class="core-r"></div><div class="core-r"></div><div class="core-r"></div><div class="core-r"></div>
<div class="core-c"></div>
<div class="core-i"><span id="tinfo">已拦截 0 次威胁</span></div>
</div>
</div>

<div class="scrad">
<div class="scrh">
<div style="display:flex;align-items:center;gap:8px">
<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#86868B" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
<span class="scrt">最近拦截记录</span>
</div>
<span class="scrs" id="totalBox">总计: 0</span>
</div>
<div id="recentBox" style="display:flex;flex-direction:column;gap:6px">
<div style="color:#C7C7CC;font-size:12px;padding:8px">暂无拦截记录。设置 DNS 代理后开始防护。</div>
</div>
</div>
</main>
</div>

<script>
// 刷新数据
async function load(){
try{
const r=await fetch('/api/live-stats');
const d=await r.json();
document.getElementById('v_dns').textContent=d.dns_blocked;
document.getElementById('v_http').textContent=d.http_blocked;
document.getElementById('v_https').textContent=d.https_upgraded;
document.getElementById('v_track').textContent=d.trackers_blocked;
document.getElementById('totalBox').textContent='总计: '+d.total_blocked;
document.getElementById('uptime').textContent='运行 '+d.uptime_formatted;
document.getElementById('tinfo').textContent='已拦截 '+d.total_blocked+' 次威胁';

// 日志
const lb=document.getElementById('logBox');
if(d.recent_blocks&&d.recent_blocks.length>0){
lb.innerHTML='';
d.recent_blocks.forEach(b=>{
const e=document.createElement('div');e.className='log-entry '+b.type;
e.innerHTML='<span class="t">'+b.time+'</span><span class="m">'+escapeHtml(b.domain||b.url||b.detail||'')+'</span>';
lb.appendChild(e);
});
}

// 最近记录
const rb=document.getElementById('recentBox');
if(d.recent_blocks&&d.recent_blocks.length>0){
rb.innerHTML='';
d.recent_blocks.slice(0,10).forEach(b=>{
const e=document.createElement('div');e.style.cssText='padding:8px 10px;background:#FAFAFA;border-radius:8px;font-size:12px';
const typeLabels={dns:'DNS拦截',http:'HTTP拦截',script:'脚本拦截'};
e.innerHTML='<span style="color:#86868B">'+b.time+'</span> <span style="color:#0071E3;font-weight:500">'+typeLabels[b.type]+'</span> <span style="color:#1D1D1F">'+escapeHtml(b.domain||b.url||b.detail||'')+'</span>';
rb.appendChild(e);
});
}
}catch(e){}
}
function escapeHtml(t){const d=document.createElement('div');d.textContent=t;return d.innerHTML}

// 时钟
function uc(){const n=new Date(),h=String(n.getHours()).padStart(2,'0'),m=String(n.getMinutes()).padStart(2,'0'),s=String(n.getSeconds()).padStart(2,'0');document.getElementById('clock').textContent=h+':'+m+':'+s}
setInterval(uc,1000);uc();

load();
setInterval(load,2000);
</script>
</body>
</html>
"""


# ========== Web UI API 处理器 ==========

class UIHandler(BaseHTTPRequestHandler):
    """Web UI + API 请求处理器"""

    def log_message(self, format, *args):
        pass

    def _send_json(self, data, status=200):
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(json.dumps(data, ensure_ascii=False).encode())

    def _send_html(self, html, status=200):
        self.send_response(status)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.end_headers()
        self.wfile.write(html.encode())

    def _read_body(self):
        cl = int(self.headers.get("Content-Length", 0))
        if cl > 0:
            try:
                return json.loads(self.rfile.read(cl).decode("utf-8"))
            except (json.JSONDecodeError, UnicodeDecodeError):
                return {}
        return {}

    def do_GET(self):
        path = urlparse(self.path).path

        if path in ("/", "/index.html"):
            # 注入实际端口号
            html = HTML_UI
            html = html.replace("DNS_PORT", str(DNS_PORT))
            html = html.replace("PROXY_PORT", str(HTTP_PROXY_PORT))
            html = html.replace("WEB_PORT", str(WEB_UI_PORT))
            self._send_html(html)

        elif path == "/api/live-stats":
            self._send_json(engine.stats.to_dict())

        elif path == "/api/status":
            self._send_json({
                "dns_proxy": {"host": "127.0.0.1", "port": DNS_PORT},
                "http_proxy": {"host": "127.0.0.1", "port": HTTP_PROXY_PORT, "pac": f"http://127.0.0.1:{HTTP_PROXY_PORT}/proxy.pac"},
                "stats": engine.stats.to_dict(),
            })

        else:
            self.send_error(404)

    def do_POST(self):
        path = urlparse(self.path).path
        body = self._read_body()

        if path == "/api/report":
            # 浏览器扩展上报拦截事件
            etype = body.get("type", "")
            detail = body.get("detail", "")
            if etype == "script":
                engine.stats.add_script_block(detail)
            elif etype == "tracker":
                engine.stats.add_tracker_block(detail)
            self._send_json({"ok": True})

        else:
            self.send_error(404)


# ========== 服务管理 ==========

def start_dns_proxy():
    """启动 DNS 代理（后台线程）"""
    proxy = DNSProxy("127.0.0.1", DNS_PORT)
    proxy.start()


def start_http_proxy():
    """启动 HTTP 代理（后台线程）"""
    proxy = HTTPProxy("127.0.0.1", HTTP_PROXY_PORT)
    proxy.start()


def start_web_ui():
    """启动 Web UI（主线程）"""
    server = HTTPServer(("127.0.0.1", WEB_UI_PORT), UIHandler)
    print(f"  [Web] 控制界面: http://127.0.0.1:{WEB_UI_PORT}")
    print()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n  正在停止所有服务...\n")
        server.shutdown()


def print_banner():
    """打印启动横幅"""
    print("=" * 56)
    print("  网络净化协议 v4.0.1")
    print("  纯 Python 实现 | 零第三方依赖 | 真实拦截")
    print("=" * 56)
    print()
    print("  启动以下服务:")
    print(f"    [DNS]  代理服务器  -> 127.0.0.1:{DNS_PORT}")
    print(f"    [HTTP] 代理服务器  -> 127.0.0.1:{HTTP_PROXY_PORT}")
    print(f"    [Web]  控制界面    -> http://127.0.0.1:{WEB_UI_PORT}")
    print()


def print_setup_guide():
    """打印配置指南"""
    print("  ┌─────────────────────────────────────────────────────┐")
    print("  │  配置方式（选择其一即可）                            │")
    print("  ├─────────────────────────────────────────────────────┤")
    print("  │                                                      │")
    print("  │  [推荐] 设置系统 DNS：                               │")
    print("  │    Windows: 设置 → 网络 → DNS → 127.0.0.1          │")
    print("  │    macOS:   系统设置 → 网络 → DNS → 127.0.0.1      │")
    print("  │    Android: 设置 → 私人DNS → 关闭                    │")
    print("  │              然后 Wi-Fi → 修改网络 → 高级 → DNS1:    │")
    print("  │              127.0.0.1  DNS2: 1.1.1.1                │")
    print("  │                                                      │")
    print("  │  [备选] 浏览器 PAC 脚本：                            │")
    print(f"  │    http://127.0.0.1:{HTTP_PROXY_PORT}/proxy.pac                         │")
    print("  │    Chrome: 设置 → 系统 → 打开代理设置 → 使用自动   │")
    print("  │              配置脚本 → 填入上方地址                  │")
    print("  │                                                      │")
    print("  │  [备选] 安装浏览器扩展：                             │")
    print("  │    1. 打开 chrome://extensions/                      │")
    print("  │    2. 开启右上角 开发者模式                          │")
    print("  │    3. 点击 加载已解压的扩展程序                      │")
    print(f"  │    4. 选择 extension/ 文件夹                         │")
    print("  │                                                      │")
    print("  │  设置完成后，所有上网流量将自动经过防护过滤          │")
    print("  │  拦截数据从 0 开始，真实发生才计数                   │")
    print("  │                                                      │")
    print("  └─────────────────────────────────────────────────────┘")
    print()


def open_browser_delayed():
    """延迟打开浏览器"""
    time.sleep(2)
    webbrowser.open(f"http://127.0.0.1:{WEB_UI_PORT}")


# ========== 主入口 ==========

if __name__ == "__main__":
    print_banner()

    # 启动 DNS 代理
    t_dns = threading.Thread(target=start_dns_proxy, daemon=True)
    t_dns.start()
    time.sleep(0.3)

    # 启动 HTTP 代理
    t_http = threading.Thread(target=start_http_proxy, daemon=True)
    t_http.start()
    time.sleep(0.3)

    # 打印配置指南
    print_setup_guide()

    # 自动打开浏览器
    threading.Thread(target=open_browser_delayed, daemon=True).start()

    # 启动 Web UI（阻塞主线程）
    start_web_ui()
