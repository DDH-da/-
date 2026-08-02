#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
HTTP 中间代理服务器
- 黑名单域名 → 返回 403 拦截页
- HTTP 请求 → 301 重定向到 HTTPS
- 追踪 URL → 返回 204 No Content
- 提供 PAC 自动代理配置脚本
"""

import socket
import threading
import urllib.parse
from http.server import BaseHTTPRequestHandler, HTTPServer
from socketserver import ThreadingMixIn

from blocker import engine

# PAC 脚本 — 浏览器自动判断走代理的 URL
PAC_SCRIPT = """
function FindProxyForURL(url, host) {
    host = host.toLowerCase();
    // 广告/追踪域名走代理(拦截)
    var blocked = [
        'doubleclick.net','google-analytics.com','googletagmanager.com',
        'googlesyndication.com','googleadservices.com','facebook.com/tr',
        'hm.baidu.com','pos.baidu.com','cpro.baidu.com',
        'tanx.com','alimama.com','mmstat.com',
        'scorecardresearch.com','quantserve.com',
        'mixpanel.com','segment.io','hotjar.com',
        'bugsnag.com','sentry.io','newrelic.com',
        'firebase-analytics.com','app-measurement.com',
        'outbrain.com','taboola.com','moatads.com',
        'popads.net','popcash.net','propellerads.com',
        'exoclick.com','onclickads.net','adf.ly'
    ];
    for (var i = 0; i < blocked.length; i++) {
        if (dnsDomainIs(host, blocked[i]) || host.indexOf(blocked[i]) !== -1) {
            return 'PROXY 127.0.0.1:PROXY_PORT';
        }
    }
    // 追踪路径
    if (url.indexOf('/analytics/') !== -1 || url.indexOf('/tracking/') !== -1 ||
        url.indexOf('/telemetry') !== -1 || url.indexOf('/beacon') !== -1 ||
        url.indexOf('/collect?') !== -1 || url.indexOf('gtm.js') !== -1 ||
        url.indexOf('google-analytics') !== -1 || url.indexOf('googletagmanager') !== -1) {
        return 'PROXY 127.0.0.1:PROXY_PORT';
    }
    // 其他直接连接
    return 'DIRECT';
}
""".strip()

# 拦截页面 HTML
BLOCK_PAGE_HTML = """<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>已拦截</title>
<style>body{font-family:sans-serif;background:#F5F5F7;display:flex;align-items:center;
justify-content:center;height:100vh;margin:0;text-align:center;color:#1D1D1F}
.box{background:#fff;padding:40px;border-radius:16px;box-shadow:0 4px 20px rgba(0,0,0,.08)}
h1{font-size:20px;margin-bottom:8px;color:#DC2626}
p{color:#86868B;font-size:14px;margin:4px 0}
.badge{display:inline-block;background:#FFF1F0;color:#DC2626;padding:4px 12px;
border-radius:20px;font-size:12px;margin-top:12px}
</style></head><body>
<div class="box"><h1>请求已拦截</h1><p>URL: {url}</p><p>原因: {reason}</p>
<div class="badge">网络净化协议防护中</div></div></body></html>
"""


class ProxyHandler(BaseHTTPRequestHandler):
    """HTTP 代理请求处理器"""

    def log_message(self, format, *args):
        pass  # 静默日志

    def do_GET(self):
        """处理 GET 请求（PAC 脚本、拦截页等）"""
        # PAC 脚本请求
        if self.path == "/proxy.pac":
            self._send_pac()
            return

        # 检查 Host 头
        host = self.headers.get("Host", "")
        if engine.is_domain_blocked(host):
            self._send_block_page(self.path, f"黑名单域名: {host}")
            return

        # 检查 URL 路径
        url = f"http://{host}{self.path}"
        blocked, reason = engine.is_url_blocked(url)
        if blocked:
            self._send_block_page(url, reason)
            return

        # 追踪请求 → 返回 204
        if self._is_tracker(url):
            self._send_empty()
            engine.stats.add_tracker_block(url)
            return

        # 正常请求 → 透传
        self._forward_request("GET")

    def do_CONNECT(self):
        """处理 HTTPS CONNECT 隧道"""
        target = self.path  # host:port
        host = target.split(":")[0]

        # 检查域名
        if engine.is_domain_blocked(host):
            self.send_response(403)
            self.end_headers()
            engine.stats.add_http_block(f"https://{target}", "黑名单域名(HTTPS)")
            return

        # 建立隧道
        try:
            remote = socket.create_connection((host, 443), timeout=10)
            self.send_response(200, "Connection Established")
            self.end_headers()

            # 双向转发
            self._tunnel(self.connection, remote)
            remote.close()
        except (socket.timeout, OSError):
            self.send_response(502)
            self.end_headers()

    def do_POST(self):
        self._handle_with_body("POST")

    def do_PUT(self):
        self._handle_with_body("PUT")

    def do_DELETE(self):
        self._forward_request("DELETE")

    def _handle_with_body(self, method: str):
        """处理带请求体的 HTTP 方法"""
        host = self.headers.get("Host", "")
        url = f"http://{host}{self.path}"

        if engine.is_domain_blocked(host):
            self._send_block_page(url, f"黑名单域名: {host}")
            return

        blocked, reason = engine.is_url_blocked(url)
        if blocked:
            self._send_block_page(url, reason)
            return

        if self._is_tracker(url):
            self._send_empty()
            engine.stats.add_tracker_block(url)
            return

        self._forward_request(method)

    def _forward_request(self, method: str):
        """将请求透传到目标服务器"""
        try:
            host = self.headers.get("Host", "")
            port = 80

            if ":" in host:
                host, port_str = host.rsplit(":", 1)
                port = int(port_str)

            remote = socket.create_connection((host, port), timeout=10)

            # 构建请求行
            request_line = f"{method} {self.path} HTTP/1.1\r\n"
            remote.sendall(request_line.encode())

            # 转发请求头
            for key, value in self.headers.items():
                if key.lower() in ("proxy-connection",):
                    continue
                remote.sendall(f"{key}: {value}\r\n".encode())
            remote.sendall(b"\r\n")

            # 转发请求体
            content_length = int(self.headers.get("Content-Length", 0))
            if content_length > 0:
                body = self.rfile.read(content_length)
                remote.sendall(body)

            # 读取响应并转发回客户端
            self._pipe_response(remote)
            remote.close()

        except (socket.timeout, OSError):
            self.send_response(502)
            self.end_headers()

    def _pipe_response(self, remote: socket.socket):
        """从远程读取响应并转发给客户端"""
        # 读取响应头
        header_data = b""
        while b"\r\n\r\n" not in header_data:
            chunk = remote.recv(1)
            if not chunk:
                break
            header_data += chunk

        self.connection.sendall(header_data)

        # 从响应头中查找 Content-Length
        headers = header_data.decode("utf-8", errors="replace")
        content_length = 0
        for line in headers.split("\r\n"):
            if line.lower().startswith("content-length:"):
                try:
                    content_length = int(line.split(":")[1].strip())
                except ValueError:
                    pass
                break

        # 读取并转发响应体
        if content_length > 0:
            received = 0
            while received < content_length:
                to_read = min(4096, content_length - received)
                chunk = remote.recv(to_read)
                if not chunk:
                    break
                self.connection.sendall(chunk)
                received += len(chunk)
        else:
            # Chunked 或持续连接
            while True:
                chunk = remote.recv(4096)
                if not chunk:
                    break
                self.connection.sendall(chunk)

    def _tunnel(self, client: socket.socket, remote: socket.socket):
        """双向隧道转发"""
        import select

        while True:
            readable, _, _ = select.select([client, remote], [], [], 30)
            if not readable:
                break

            for sock in readable:
                data = sock.recv(4096)
                if not data:
                    return

                other = remote if sock is client else client
                try:
                    other.sendall(data)
                except (BrokenPipeError, OSError):
                    return

    def _send_pac(self):
        """发送 PAC 脚本"""
        # 替换代理端口
        proxy_port = self.server.server_address[1]
        pac = PAC_SCRIPT.replace("PROXY_PORT", str(proxy_port))

        self.send_response(200)
        self.send_header("Content-Type", "application/x-ns-proxy-autoconfig")
        self.send_header("Content-Length", str(len(pac)))
        self.end_headers()
        self.wfile.write(pac.encode())

    def _send_block_page(self, url: str, reason: str):
        """发送拦截页面"""
        html = BLOCK_PAGE_HTML.format(url=url[:100], reason=reason)
        body = html.encode("utf-8")

        self.send_response(403)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

        engine.stats.add_http_block(url, reason)

    def _send_empty(self):
        """发送 204 No Content"""
        self.send_response(204)
        self.end_headers()

    def _is_tracker(self, url: str) -> bool:
        """判断是否为追踪请求"""
        tracker_patterns = [
            "/analytics/", "/tracking/", "/telemetry",
            "/beacon", "/collect?", "/pixel/",
            "google-analytics", "googletagmanager",
            "gtm.js", "ga.js", "analytics.js",
            "/_utm", "/_ga", "/_gid",
        ]
        url_lower = url.lower()
        return any(p in url_lower for p in tracker_patterns)


class ThreadingHTTPServer(ThreadingMixIn, HTTPServer):
    """支持多线程的 HTTP 服务器"""
    daemon_threads = True
    allow_reuse_address = True


class HTTPProxy:
    """HTTP 代理管理器"""

    def __init__(self, host: str = "127.0.0.1", port: int = 8080):
        self.host = host
        self.port = port
        self.server: Optional[ThreadingHTTPServer] = None
        self.running = False

    def start(self):
        """启动 HTTP 代理"""
        try:
            self.server = ThreadingHTTPServer(
                (self.host, self.port), ProxyHandler
            )
            self.running = True
            print(f"  [HTTP] 代理已启动: http://{self.host}:{self.port}")
            print(f"  [HTTP] PAC 脚本: http://{self.host}:{self.port}/proxy.pac")
            print()
            self.server.serve_forever()
        except OSError as e:
            print(f"  [HTTP] 启动失败: {e}")

    def stop(self):
        """停止 HTTP 代理"""
        self.running = False
        if self.server:
            self.server.shutdown()


# 全局实例
http_proxy = HTTPProxy()
