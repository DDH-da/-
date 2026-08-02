#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
拦截规则引擎 + 实时统计管理
统计数据从 0 开始，每次真实拦截才递增
"""

import time
import re
from typing import Dict, List, Set, Optional
from collections import defaultdict


# ========== 恶意域名黑名单 ==========
# 来源：已知的广告、追踪、劫持、木马域名
BLOCKED_DOMAINS: Set[str] = {
    # Google 广告
    "doubleclick.net", "googlesyndication.com", "googleadservices.com",
    "googletagmanager.com", "google-analytics.com", "googletagservices.com",
    "adservice.google.com", "pagead2.googlesyndication.com",
    "tpc.googlesyndication.com", "googleadapis.l.google.com",
    # 百度广告/追踪
    "hm.baidu.com", "pos.baidu.com", "cpro.baidu.com", "cpro.baidustatic.com",
    "push.zhanzhang.baidu.com", "als.baidu.com", "baidustatic.com",
    "drmcmm.baidu.com", "eclick.baidu.com", "cpro2.baidu.com",
    # 阿里广告
    "tanx.com", "alimama.com", "mmstat.com", "go.mmstat.com",
    "adash.m.taobao.com", "adashx.m.taobao.com", "adsh.m.taobao.com",
    # 腾讯广告
    "adsfile.qq.com", "ad.qq.com", "adq.qq.com", "iad.gdt.qq.com",
    # 360
    "360.cn", "360.com", "360safe.com", "shouji.360tpcdn.com",
    "s.360.cn", "s.so.360.cn",
    # 运营商劫持常见域名
    "ad.mi.com", "ad.xiaomi.com", "ad1.niu.nbn", "ad.sohu.com",
    "ads.sohu.com", "pv.sohu.com", "imp.optaim.com",
    "ad.samsungadhub.com", "samsungadhub.com",
    # 通用广告网络
    "adsafeprotected.com", "moatads.com", "adsrvr.org",
    "scorecardresearch.com", "quantserve.com", "mathtag.com",
    "outbrain.com", "taboola.com", "adsystem.com",
    "amazon-adsystem.com", "facebook.com/tr", "connect.facebook.net",
    "analytics.twitter.com", "ads.linkedin.com",
    # 追踪/统计
    "mixpanel.com", "segment.io", "segment.com",
    "hotjar.com", "hotjar.io", "clarity.ms",
    "bugsnag.com", "sentry.io", "datadoghq.com",
    "newrelic.com", "nr-data.net", "crashlytics.com",
    "firebase-analytics.com", "app-measurement.com",
    # 弹窗/劫持
    "onclickads.net", "popads.net", "popcash.net",
    "propellerads.com", "exoclick.com", "juicyads.com",
    "adf.ly", "bc.vc", "linkbucks.com",
    # 木马/恶意
    "technologietrudeau.com", "hitcpm.com", "onclickprediction.com",
    "sunnycategory.com", "charmssummit.com", "fittingcentermonday.com",
}

# 域名后缀匹配（部分匹配）
BLOCKED_SUFFIXES = [
    ".doubleclick.net", ".googlesyndication.com", ".google-analytics.com",
    ".googletagmanager.com", ".googleadservices.com",
    ".baidu.com", ".bdstatic.com", ".bilibili.com", ".hdslb.com",  # 视频平台广告
    ".tanx.com", ".alimama.com", ".mmstat.com",
    ".qq.com", ".gdt.qq.com", ".m.cn.miaozhen.com",
    ".360.cn", ".360.com", ".360safe.com",
    ".adsrvr.org", ".adsystem.com", ".scorecardresearch.com",
    ".outbrain.com", ".taboola.com", ".moatads.com",
    ".mixpanel.com", ".segment.io", ".hotjar.com",
    ".bugsnag.com", ".sentry.io", ".newrelic.com",
    ".firebase-analytics.com", ".app-measurement.com",
    ".popads.net", ".popcash.net", ".propellerads.com",
    ".exoclick.com", ". Juicyads.com",
    ".onclickads.net", ".adf.ly",
]

# ========== URL 路径黑名单 ==========
BLOCKED_PATHS = [
    "/ads/", "/ad/", "/advert/", "/advertisement/",
    "/tracker/", "/tracking/", "/telemetry/",
    "/analytics/", "/collect?", "/beacon",
    "/pixel/", "/_utm/", "/gtm.js",
    "/popup/", "/popunder/",
    "/s.gif", "/px.gif", "/1x1.gif",
    ".googlesyndication.", "adsbygoogle",
]

# ========== 用户代理黑名单（已知爬虫/广告程序） ==========
BLOCKED_UA_PATTERNS = [
    r"AdsBot", r"Mediapartners-Google", r"Google-Adwords",
    r"acebookExternalHit",  # Facebook 爬虫
]


class StatsCollector:
    """真实统计管理器 — 所有数据从 0 开始"""

    def __init__(self):
        self.dns_blocked = 0          # DNS 劫持拦截次数
        self.http_blocked = 0         # HTTP 恶意请求拦截
        self.https_upgraded = 0       # HTTP→HTTPS 升级次数
        self.scripts_blocked = 0      # 脚本注入拦截（由扩展上报）
        self.trackers_blocked = 0     # 追踪请求拦截
        self.start_time = time.time() # 启动时间
        self.blocked_domains_log: List[Dict] = []  # 最近拦截记录
        self.max_log = 100

    def add_dns_block(self, domain: str, source_ip: str = ""):
        """记录 DNS 拦截"""
        self.dns_blocked += 1
        self._log({
            "time": time.strftime("%H:%M:%S"),
            "type": "dns",
            "domain": domain,
            "source": source_ip,
        })

    def add_http_block(self, url: str, reason: str):
        """记录 HTTP 请求拦截"""
        self.http_blocked += 1
        self._log({
            "time": time.strftime("%H:%M:%S"),
            "type": "http",
            "url": url[:120],
            "reason": reason,
        })

    def add_https_upgrade(self, url: str):
        """记录 HTTPS 升级"""
        self.https_upgraded += 1

    def add_script_block(self, detail: str):
        """记录脚本拦截（由浏览器扩展上报）"""
        self.scripts_blocked += 1
        self._log({
            "time": time.strftime("%H:%M:%S"),
            "type": "script",
            "detail": detail[:120],
        })

    def add_tracker_block(self, url: str):
        """记录追踪请求拦截"""
        self.trackers_blocked += 1

    def _log(self, entry: Dict):
        """添加拦截日志，保持最近 N 条"""
        self.blocked_domains_log.insert(0, entry)
        if len(self.blocked_domains_log) > self.max_log:
            self.blocked_domains_log = self.blocked_domains_log[:self.max_log]

    @property
    def total_blocked(self) -> int:
        """总拦截数"""
        return self.dns_blocked + self.http_blocked + self.trackers_blocked

    @property
    def uptime_seconds(self) -> int:
        """运行时间（秒）"""
        return int(time.time() - self.start_time)

    def to_dict(self) -> Dict:
        """导出统计字典"""
        uptime = self.uptime_seconds
        return {
            "dns_blocked": self.dns_blocked,
            "http_blocked": self.http_blocked,
            "https_upgraded": self.https_upgraded,
            "scripts_blocked": self.scripts_blocked,
            "trackers_blocked": self.trackers_blocked,
            "total_blocked": self.total_blocked,
            "uptime_seconds": uptime,
            "uptime_formatted": f"{uptime//3600:02d}:{(uptime%3600)//60:02d}:{uptime%60:02d}",
            "recent_blocks": self.blocked_domains_log[:20],
        }


class BlockerEngine:
    """拦截规则引擎"""

    def __init__(self):
        self.stats = StatsCollector()
        self._domain_cache: Dict[str, bool] = {}  # 域名拦截缓存
        self._cache_max = 5000

    def is_domain_blocked(self, domain: str) -> bool:
        """检查域名是否应该被拦截"""
        # 缓存查询
        if domain in self._domain_cache:
            return self._domain_cache[domain]

        # 精确匹配
        if domain in BLOCKED_DOMAINS:
            self._cache_set(domain, True)
            return True

        # 子域名匹配（如 ad.doubleclick.net）
        parts = domain.lower().split('.')
        for i in range(len(parts) - 1):
            parent = '.'.join(parts[i:])
            if parent in BLOCKED_DOMAINS:
                self._cache_set(domain, True)
                return True

        # 后缀匹配
        domain_lower = domain.lower()
        for suffix in BLOCKED_SUFFIXES:
            if domain_lower.endswith(suffix):
                self._cache_set(domain, True)
                return True

        self._cache_set(domain, False)
        return False

    def is_url_blocked(self, url: str) -> tuple[bool, str]:
        """检查 URL 是否应该被拦截，返回 (是否拦截, 原因)"""
        url_lower = url.lower()

        for path in BLOCKED_PATHS:
            if path in url_lower:
                return True, f"黑名单路径: {path}"

        # 检查域名
        try:
            from urllib.parse import urlparse
            parsed = urlparse(url)
            if parsed.netloc and self.is_domain_blocked(parsed.netloc):
                return True, f"黑名单域名: {parsed.netloc}"
        except Exception:
            pass

        return False, ""

    def _cache_set(self, domain: str, blocked: bool):
        """设置缓存，限制大小"""
        if len(self._domain_cache) > self._cache_max:
            # 清理一半缓存
            keys = list(self._domain_cache.keys())
            for k in keys[:self._cache_max // 2]:
                del self._domain_cache[k]
        self._domain_cache[domain] = blocked


# 全局单例
engine = BlockerEngine()
