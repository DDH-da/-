# 系统 DNS 设置指南

设置系统 DNS 后，**电脑上所有程序的上网请求**（浏览器、微信、游戏、视频软件等）都会经过本程序过滤。

> **核心原理**：DNS 是"域名解析系统"，作用是把 `www.baidu.com` 转换成 IP 地址。当你把 DNS 改成 `127.0.0.1` 后，你的电脑会问本程序"这个域名的 IP 是多少"。本程序检查黑名单，如果是恶意域名就返回"不存在"，如果是正常域名就帮你去 Cloudflare/Google 查询真实 IP。

---

## Windows 设置步骤

### 方式一：通过设置界面（推荐）

1. 按 `Win + I` 打开**设置**
2. 点击左侧 **"网络和 Internet"**
3. 点击右侧 **"高级网络设置"**
4. 点击 **"更多网络适配器选项"**
   - （Windows 10：直接在左侧点击 "更改适配器选项"）

5. 找到你正在使用的网络连接（名称可能是"以太网"或"Wi-Fi"），**右键 → 属性**

   ![网络连接](https://i.imgur.com/placeholder1.png)

6. 在列表中找到 **"Internet 协议版本 4 (TCP/IPv4)"**，双击它

7. 选择 **"使用下面的 DNS 服务器地址"**：
   ```
   首选 DNS 服务器: 127.0.0.1
   备用 DNS 服务器: 1.1.1.1
   ```

8. 点击 **确定 → 确定**

9. 打开命令提示符（按 `Win + R`，输入 `cmd`，回车），执行：
   ```cmd
   ipconfig /flushdns
   ```
   看到"已成功刷新 DNS 解析缓存"即可。

### 方式二：通过命令行（管理员权限）

1. 右键点击**开始菜单** → **终端（管理员）** 或 **命令提示符（管理员）**

2. 查看你的网络适配器名称：
   ```cmd
   netsh interface show interface
   ```
   记下"已连接"的那个接口名称，比如 "以太网" 或 "Wi-Fi"。

3. 设置 DNS：
   ```cmd
   netsh interface ip set dns "以太网" static 127.0.0.1
   netsh interface ip add dns "以太网" 1.1.1.1 index=2
   ```
   > 注意：把"以太网"替换成你实际的适配器名称

4. 刷新 DNS 缓存：
   ```cmd
   ipconfig /flushdns
   ```

---

## macOS 设置步骤

### 方式一：图形界面

1. 点击左上角 **苹果图标 → 系统设置**
2. 点击左侧 **"网络"**
3. 在右侧找到你正在使用的网络（Wi-Fi 或以太网），点击 **"详细信息"**
4. 点击左侧 **"DNS"**
5. 点击 **DNS 服务器** 下方的 **"+"** 按钮
6. 输入 `127.0.0.1`，按回车
7. 再点击 **"+"**，输入 `1.1.1.1`，按回车
8. 点击 **"好" → "应用"**

### 方式二：命令行

1. 打开 **终端**（Terminal）
2. 查看你的网络服务名称：
   ```bash
   networksetup -listallnetworkservices
   ```
   会输出类似：
   ```
   An asterisk (*) denotes that a network service is disabled.
   Wi-Fi
   Ethernet
   ```

3. 设置 DNS（把 "Wi-Fi" 替换成你的实际服务名）：
   ```bash
   sudo networksetup -setdnsservers "Wi-Fi" 127.0.0.1 1.1.1.1
   ```
   输入你的管理员密码（输入时不会显示字符，输完直接回车）

4. 刷新 DNS 缓存：
   ```bash
   sudo dscacheutil -flushcache
   sudo killall -HUP mDNSResponder
   ```

---

## 验证 DNS 是否设置成功

### Windows

打开命令提示符，执行：
```cmd
nslookup www.baidu.com
```

如果看到类似下面的输出，说明 DNS 已指向本程序：
```
服务器:  UnKnown
Address:  127.0.0.1

非权威应答:
名称:    www.baidu.com
Addresses:  220.181.38.150
            220.181.38.149
```

**关键看第一行 Address 是不是 127.0.0.1**。

再测试一个被拦截的域名：
```cmd
nslookup doubleclick.net
```

如果返回：
```
服务器:  UnKnown
Address:  127.0.0.1

*** UnKnown 找不到 doubleclick.net: Non-existent domain
```

说明拦截成功！`doubleclick.net` 已被本程序拦截。

### macOS / Linux

打开终端，执行：
```bash
scutil --dns | grep "nameserver"
```

应该看到 `127.0.0.1` 在列表中：
```
nameserver[0] : 127.0.0.1
nameserver[1] : 1.1.0.1
```

---

## 常见问题

### Q: 设置后无法上网？

**原因**：本程序（`python run.py`）没有运行，或者 DNS 服务端口被占用。

**解决**：
1. 确认 `python run.py` 的窗口没有关闭
2. 如果程序关闭了，**必须**把 DNS 改回自动获取：
   - Windows：重复上面的步骤，选择"自动获得 DNS 服务器地址"
   - macOS：`sudo networksetup -setdnsservers "Wi-Fi" empty`
3. 备用 DNS `1.1.1.1` 就是为了防止程序关闭后断网，如果设置了还是无法上网，说明本程序 DNS 服务有问题，请先改回自动获取

### Q: 只有浏览器需要保护，不想改系统 DNS？

使用 **PAC 脚本** 或 **浏览器扩展** 方式，见 README.md。

### Q: 某些网站打不开？

可能是被误判拦截了。查看 Web 界面（`http://127.0.0.1:5000`）的拦截日志，确认被拦截的域名。编辑 `blocker.py`，从 `BLOCKED_DOMAINS` 中移除该域名，保存后重启 `python run.py`。

### Q: 如何恢复到原来的 DNS？

**Windows**：
```cmd
netsh interface ip set dns "你的适配器名" dhcp
ipconfig /flushdns
```

**macOS**：
```bash
sudo networksetup -setdnsservers "你的服务名" empty
```

### Q: 需要管理员/Root 权限吗？

- **不需要**来运行本程序（`python run.py` 不需要管理员权限）
- **需要管理员权限**来修改系统 DNS 设置
- 如果通过命令行方式设置 DNS，需要管理员/Root 权限
- 如果通过图形界面设置，Windows 需要确认 UAC 提示，macOS 需要输入密码

---

## 简单总结

| 步骤 | 操作 |
|------|------|
| 1 | 运行 `python run.py` |
| 2 | 打开网络设置 → DNS |
| 3 | 首选 DNS 填 `127.0.0.1` |
| 4 | 备用 DNS 填 `1.1.1.1` |
| 5 | 刷新 DNS 缓存 |
| 6 | 打开 `http://127.0.0.1:5000` 查看实时拦截 |

设置完成后，访问任何网站，广告/追踪/恶意域名的请求都会被自动拦截，Web 界面上的数字从 0 开始实时增长。
