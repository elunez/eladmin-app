# ELADMIN 移动控制台

[English](README.en.md) | 简体中文

ELADMIN 移动端跨平台管理控制台，基于 **uni-app（Vue 3 + TypeScript + Vite + Pinia）** 构建，一套代码覆盖 **H5 / iOS & Android App / 微信小程序**。默认对接 `eladmin-mp`（1-based 分页），并可通过环境变量切换兼容 `eladmin-jpa`（0-based 分页）。

- 本版源码 [GitHub](https://github.com/elunez/eladmin-app) · [Gitee](https://gitee.com/elunez/eladmin-app)
- MyBatis-Plus 后端源码 [GitHub](https://github.com/elunez/eladmin-mp) · [Gitee](https://gitee.com/elunez/eladmin-mp)
- JPA 后端源码 [GitHub](https://github.com/elunez/eladmin) · [Gitee](https://gitee.com/elunez/eladmin)
- [移动端文档](https://eladmin.vip/pages/050101/) · [移动端演示](https://eladmin.vip/app-demo) · [桌面端演示](https://eladmin.vip/demo/)

在线演示账号为 `admin`，密码为 `123456`。

## 界面预览

<table>
  <tr>
    <td align="center">
      <img src="https://eladmin.vip/images/2026/app-login.png" width="240" alt="移动端登录界面" /><br />
      登录界面
    </td>
    <td align="center">
      <img src="https://eladmin.vip/images/2026/app-workbench.png" width="240" alt="移动端工作台首页" /><br />
      工作台
    </td>
    <td align="center">
      <img src="https://eladmin.vip/images/2026/app-apps.png" width="240" alt="移动端全部应用与自定义常用" /><br />
      全部应用
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="https://eladmin.vip/images/2026/app-monitor.png" width="240" alt="移动端服务监控与实时趋势图" /><br />
      服务监控
    </td>
    <td align="center">
      <img src="https://eladmin.vip/images/2026/app-users.png" width="240" alt="移动端用户管理" /><br />
      用户管理
    </td>
    <td align="center">
      <img src="https://eladmin.vip/images/2026/app-profile.png" width="240" alt="移动端个人中心" /><br />
      个人中心
    </td>
  </tr>
</table>

## 快速开始

1. 先启动后端服务（`eladmin-mp` 或 `eladmin-jpa`，默认监听端口 `8000`）。
2. 准备 Node.js `>= 18.18.0`，进入项目根目录安装依赖并按目标平台启动：

   ```bash
   # 安装依赖
   npm install

   # 启动 H5 本地开发（默认访问 http://localhost:8015，代理至 http://127.0.0.1:8000）
   npm run dev:h5

   # 启动微信小程序开发编译（输出至 dist/dev/mp-weixin）
   npm run dev:mp-weixin

   # 启动 App 开发编译（可导入 HBuilderX 运行或云打包）
   npm run dev:app
   ```

3. 类型检查与生产构建：

   ```bash
   # TypeScript 类型检查
   npm run type-check

   # 构建 H5 / 小程序 / App 生产产物
   npm run build:h5
   npm run build:mp-weixin
   npm run build:app
   ```

## 目录结构

| 路径 | 用途 |
| --- | --- |
| [src/pages/](src/pages/) | 页面源码，包含登录、工作台与全部应用、运维监控、用户管理、消息中心和个人中心 |
| [src/config/](src/config/) | 应用全局配置（[settings.ts](src/config/settings.ts)）与工作台声明式菜单注册表（[menus.ts](src/config/menus.ts)） |
| [src/api/](src/api/) | 后端接口封装，覆盖认证、监控、在线用户、日志、定时任务、用户与站内通知 |
| [src/stores/](src/stores/) | Pinia 状态管理，维护用户会话权限、站点主题配置与消息未读推送 |
| [src/components/](src/components/) | 跨端公共组件（矢量图标、环形仪表盘、Canvas 趋势图、状态徽标与空状态） |
| [src/utils/](src/utils/) | 跨端请求与分页适配、纯 JS RSA 加密、WebSocket 票据连接、权限判断与底栏控制 |

## 主要功能

- **登录与动态权限**支持跨端 RSA-PKCS1 密码加密、动态图形验证码开关与记住账号；页面入口与按钮按账号细粒度权限控制，无运维权限时自动隐藏底部「运维」标签。
- **工作台与应用中心**为具备运维权限的账号展示实时运行概览（CPU、内存、Redis 与在线人数）；常用应用采用最多 7+1 自适应网格，并配备独立「全部应用」分组搜索与自定义置顶管理，下方展示最新公告与站内信。后续新增业务菜单只需在 [src/config/menus.ts](src/config/menus.ts) 注册。
- **运维监控**涵盖服务监控（资源仪表盘与实时趋势图）、Redis 缓存监控（QPS、命中率与命令排行）、在线用户搜索与防自锁强退、异常日志堆栈查看、登录日志与账号解锁，以及定时任务搜索、状态筛选、启停、立即执行与执行记录查看。
- **用户管理**支持按部门筛选与关键词检索、快捷拨号与邮箱复制、可分配角色白名单授权、账号启停和一次性随机密码重置。
- **消息中心**支持站内信与系统公告分级浏览、WebSocket 实时推送与未读角标同步、详情自动标已读、一键全部已读，以及管理员快速发布全员公告。
- **个人中心**支持头像上传、基本资料编辑、修改密码、换绑邮箱、个人操作日志与登录记录搜索，以及浅色 / 深色模式切换。

## 环境与后端对接

- **接口地址与 H5 代理**：通过 [.env.development](.env.development) 和 [.env.production](.env.production) 中的 `VITE_APP_BASE_API` 配置后端地址；H5 开发态经由 [vite.config.ts](vite.config.ts) 自动将 `/api`、`/auth`、`/avatar`、`/file`、`/webSocket` 代理至 `VITE_DEV_PROXY_TARGET`（默认 `http://127.0.0.1:8000`）。
- **分页模式兼容**：默认 `VITE_APP_BACKEND_MODE=mp`（1-based 分页）；对接 `eladmin-jpa` 时将其改为 `jpa` 即可自动切换为 0-based 分页。
- **RSA 公钥**：默认公钥定义在 [src/config/settings.ts](src/config/settings.ts) 中；如后端替换了 `rsa.private_key`，请同步更新 `RSA_PUBLIC_KEY`。

## 开源协议

基于 [Apache License 2.0](LICENSE) 开源。

QQ 交流群 `891137268`、`947578238`、`659622532`
