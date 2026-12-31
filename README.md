# TR3000 · WireGuard 配置管理（24.10.6 隔离预览）

本地版本 0.1.0-r3。上游 [mateusrdp/openwrt-wgswitch](https://github.com/mateusrdp/openwrt-wgswitch/tree/572d764e4dbc2256fa90466d9b764c0e602c612c) 源码保存在 upstream，许可证见 upstream/LICENSE。基于该版本修改的代码沿用 GPL-2.0-only。与上游 APK 不可混装。

## 使用范围

LuCI → 服务 → WireGuard 管理。首次安装后刷新或重新登录。支持导入、列出、校验、设为首选和删除单 Peer 客户端 .conf，文件限 32 KiB。配置名限 1 到 64 位，首位英数字或下划线，其后也可用点和短横线。重复名字请另取新名。首选名称保存在 wgswitch.state.preferred，删除首选项会清除记录。导入和选择均不会连接或更改路由。界面不会回显密钥，原文件按 600 权限保存在路由器 /etc/wgswitch/profiles/，可能被系统备份包含。不要将含私钥的配置、系统备份放进本项目或聊天。

如果 LuCI 仅提供 HTTP，真实配置请通过已验证的 SSH 隧道或 HTTPS 传输。预览阶段优先用测试配置。上传前检查当前连接与地址。原首页控制 wg_home，保持独立。没有自动导入家庭配置。

## 改动

packages 中保留上游解析、状态及队列框架。新 LuCI 视图使用受限的 panel 入口，关闭强制覆盖、密钥查看、外部脚本和自动故障切换。配置默认为 live=0，未启用守护进程。wg_test 只作为预留接口，不在安装时创建。握手实验分支只供隔离环境，不自动配置 LAN 转发、策略路由或开机连接。不要在生产设备手动打开 live。实验分支仍可能整体重载和恢复 network，默认探测目标为公网地址，分流环境需另行配置。实际切换前需另行验证 DNS、地址冲突、回滚和防火墙。旧首页开关启动优化尚未纳入此版本。

## 构建和验证

在项目目录执行 python3 build/ipk.py，直接封装架构无关的 LuCI 与 Shell 文件，非官方 SDK 编译。releases/SHA256SUMS 用于核对本地构建产物。node build/ui-test.js 模拟页面交互。build/smoke.sh 在已安装的隔离版本上运行，生成临时密钥验证后清理。build/lab.py 输出模拟测试用 tar 流，仅在隔离的 Linux 临时目录解开，用非特权账号运行 sh tests/run.sh，依赖 busybox、python3、jq。patches 由 diff -ruN 生成。

## 卸载

分别执行 opkg remove luci-app-wgswitch 和 opkg remove wgswitch，再重载 rpcd 并刷新 LuCI 菜单缓存。用户导入的配置不自动删除。不要删除现有的 luci-wg-switch 首页组件。
