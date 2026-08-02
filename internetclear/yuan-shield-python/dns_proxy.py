#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DNS 代理服务器
拦截恶意域名查询，正常域名通过 DoH/标准 DNS 转发
监听 UDP 端口（默认 5353，无需管理员权限）
"""

import socket
import struct
import threading
import time
import select
from typing import Tuple, Optional

from blocker import engine


# 上游 DNS 服务器（优先 DoH 回退到标准 DNS）
UPSTREAM_DNS = [
    ("1.1.1.1", 53),       # Cloudflare
    ("8.8.8.8", 53),       # Google
    ("9.9.9.9", 53),       # Quad9
    ("223.5.5.5", 53),     # 阿里（国内回退）
]

# DNS 响应类型
TYPE_A = 1      # IPv4 地址
TYPE_AAAA = 28  # IPv6 地址


class DNSProxy:
    """DNS 代理服务器"""

    def __init__(self, host: str = "127.0.0.1", port: int = 5353):
        self.host = host
        self.port = port
        self.sock: Optional[socket.socket] = None
        self.running = False
        self.query_count = 0
        self.blocked_count = 0

    def start(self):
        """启动 DNS 代理"""
        try:
            self.sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
            self.sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            self.sock.bind((self.host, self.port))
            self.running = True
            print(f"  [DNS] 代理已启动: {self.host}:{self.port}")
            print(f"  [DNS] 请将系统 DNS 设置为: {self.host}#{self.port}")
            self._serve()
        except OSError as e:
            print(f"  [DNS] 启动失败: {e}")
            print(f"  [DNS] 端口 {self.port} 可能被占用，尝试其他端口...")
            # 尝试其他端口
            for p in [5300, 5301, 5302, 5303]:
                try:
                    self.sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
                    self.sock.bind((self.host, p))
                    self.port = p
                    self.running = True
                    print(f"  [DNS] 代理已启动: {self.host}:{p}")
                    print(f"  [DNS] 请将系统 DNS 设置为: {self.host}#{p}")
                    self._serve()
                    return
                except OSError:
                    continue
            print("  [DNS] 所有端口均被占用，DNS 代理未启动")

    def stop(self):
        """停止 DNS 代理"""
        self.running = False
        if self.sock:
            self.sock.close()

    def _serve(self):
        """主服务循环"""
        while self.running:
            try:
                ready, _, _ = select.select([self.sock], [], [], 1.0)
                if not ready:
                    continue
                data, addr = self.sock.recvfrom(512)
                threading.Thread(
                    target=self._handle_query,
                    args=(data, addr),
                    daemon=True
                ).start()
            except (OSError, socket.error):
                break

    def _handle_query(self, data: bytes, client_addr: Tuple[str, int]):
        """处理单个 DNS 查询"""
        try:
            if len(data) < 12:
                return

            # 解析域名
            domain = self._parse_domain(data)
            if not domain:
                return

            self.query_count += 1

            # 检查是否在黑名单
            if engine.is_domain_blocked(domain):
                self.blocked_count += 1
                engine.stats.add_dns_block(domain, client_addr[0])

                # 构建 NXDOMAIN 响应（域名不存在）
                response = self._build_nxdomain(data)
                self.sock.sendto(response, client_addr)

                print(f"  [DNS拦截] {domain} (来自 {client_addr[0]})")
                return

            # 正常域名 → 转发到上游 DNS
            response = self._forward_query(data)
            if response:
                self.sock.sendto(response, client_addr)

        except Exception as e:
            print(f"  [DNS错误] {e}")

    def _parse_domain(self, data: bytes) -> str:
        """从 DNS 查询包中解析域名"""
        offset = 12  # 跳过 Header
        labels = []

        while offset < len(data):
            length = data[offset]
            if length == 0:
                break
            if length >= 192:  # 压缩指针
                break
            offset += 1
            label = data[offset:offset + length].decode('utf-8', errors='replace')
            labels.append(label)
            offset += length

        return '.'.join(labels).lower()

    def _build_nxdomain(self, query: bytes) -> bytes:
        """构建 NXDOMAIN 响应（域名不存在）"""
        # 复制查询的 ID
        response = bytearray(query[:2])  # Transaction ID
        # Flags: Standard response, NXDOMAIN (RCODE=3)
        response += struct.pack(">H", 0x8183)
        # QDCOUNT = 1, ANCOUNT = 0, NSCOUNT = 0, ARCOUNT = 0
        response += struct.pack(">HHHH", 1, 0, 0, 0)
        # 复制 Question section
        qend = self._find_question_end(query)
        response += query[12:qend + 4]  # +4 for QTYPE and QCLASS
        return bytes(response)

    def _find_question_end(self, data: bytes) -> int:
        """找到 Question section 的结束位置"""
        offset = 12
        while offset < len(data):
            length = data[offset]
            if length == 0:
                offset += 1
                break
            if length >= 192:
                offset += 2
                break
            offset += length + 1
        return offset

    def _forward_query(self, data: bytes) -> Optional[bytes]:
        """转发 DNS 查询到上游服务器"""
        for upstream_host, upstream_port in UPSTREAM_DNS:
            try:
                sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
                sock.settimeout(3.0)
                sock.sendto(data, (upstream_host, upstream_port))
                response, _ = sock.recvfrom(512)
                sock.close()
                return response
            except (socket.timeout, OSError):
                continue
        return None

    @staticmethod
    def auto_setup_windows(port: int = 5353) -> bool:
        """
        尝试自动设置 Windows 系统 DNS
        返回是否成功（需要管理员权限）
        """
        import subprocess
        import platform

        if platform.system() != "Windows":
            return False

        try:
            # 获取活动的网络适配器
            result = subprocess.run(
                ["netsh", "interface", "ipv4", "show", "config"],
                capture_output=True, text=True, timeout=10
            )

            # 查找第一个活动的适配器名称
            adapter = None
            for line in result.stdout.split('\n'):
                if 'Configuration for interface' in line:
                    adapter = line.split("'")[1] if "'" in line else None
                    break

            if not adapter:
                return False

            # 设置 DNS
            subprocess.run(
                ["netsh", "interface", "ipv4", "set", "dnsservers",
                 f"name=\"{adapter}\"", "source=static", "address=127.0.0.1",
                 "register=primary"],
                capture_output=True, timeout=10, check=True
            )

            # 添加备用 DNS（端口无法通过 netsh 设置，这里设为回环）
            print(f"  [DNS] 已设置系统 DNS 为 127.0.0.1")
            print(f"  [DNS] 注意: 需要配合端口 {port} 使用")
            return True

        except (subprocess.CalledProcessError, subprocess.TimeoutExpired, PermissionError):
            print("  [DNS] 自动设置需要管理员权限，请手动设置 DNS 为 127.0.0.1")
            return False
        except Exception as e:
            print(f"  [DNS] 自动设置失败: {e}")
            return False

    @staticmethod
    def print_manual_setup_guide(port: int = 5353):
        """打印手动设置指南"""
        print("""
  ┌─────────────────────────────────────────────────────────┐
  │  手动设置 DNS（选择适合你系统的方式）                    │
  ├─────────────────────────────────────────────────────────┤
  │                                                         │
  │  Windows:                                               │
  │    1. 设置 → 网络和 Internet → 高级网络设置            │
  │    2. 更多网络适配器选项 → 右键你的网络 → 属性         │
  │    3. Internet 协议版本 4 (TCP/IPv4) → 属性            │
  │    4. 使用下面的 DNS 服务器地址:                       │
  │       首选: 127.0.0.1                                   │
  │       备用: 1.1.1.1 （备用 DNS，防止程序关闭后断网）   │
  │                                                         │
  │  macOS:                                                 │
  │    系统设置 → 网络 → 详细信息 → DNS → + 127.0.0.1    │
  │                                                         │
  │  设置完成后，所有 DNS 查询将经过本程序过滤              │
  │                                                         │
  └─────────────────────────────────────────────────────────┘
        """)


# 全局实例
dns_proxy = DNSProxy()
