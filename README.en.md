# ELADMIN Mobile Console

English | [简体中文](README.md)

ELADMIN Mobile Console is a cross-platform mobile administration app built with **uni-app (Vue 3 + TypeScript + Vite + Pinia)**. A single codebase targets **H5, iOS & Android App, and WeChat Mini Program**. It connects to `eladmin-mp` (1-based pagination) by default and can switch to `eladmin-jpa` (0-based pagination) via environment variables.

- This repository: [GitHub](https://github.com/elunez/eladmin-app) · [Gitee](https://gitee.com/elunez/eladmin-app)
- MyBatis-Plus back end: [GitHub](https://github.com/elunez/eladmin-mp) · [Gitee](https://gitee.com/elunez/eladmin-mp)
- JPA back end: [GitHub](https://github.com/elunez/eladmin) · [Gitee](https://gitee.com/elunez/eladmin)
- [Mobile Docs](https://eladmin.vip/en/pages/050101/) · [Mobile demo](https://eladmin.vip/app-demo) · [Desktop demo](https://eladmin.vip/demo/)

The demo account is `admin` with the password `123456`.

> **Note**: the user interface and code comments are in Chinese.

## Screenshots

<table>
  <tr>
    <td align="center">
      <img src="https://eladmin.vip/images/2026/app-login.png" width="240" alt="Mobile login screen" /><br />
      Login
    </td>
    <td align="center">
      <img src="https://eladmin.vip/images/2026/app-workbench.png" width="240" alt="Mobile workbench home" /><br />
      Workbench
    </td>
    <td align="center">
      <img src="https://eladmin.vip/images/2026/app-apps.png" width="240" alt="Mobile all apps and pinned shortcuts" /><br />
      All Apps
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="https://eladmin.vip/images/2026/app-monitor.png" width="240" alt="Mobile server monitor and trend chart" /><br />
      Server Monitor
    </td>
    <td align="center">
      <img src="https://eladmin.vip/images/2026/app-users.png" width="240" alt="Mobile user management" /><br />
      User Management
    </td>
    <td align="center">
      <img src="https://eladmin.vip/images/2026/app-profile.png" width="240" alt="Mobile profile center" /><br />
      Profile
    </td>
  </tr>
</table>

## Quick Start

1. Start the ELADMIN back end (`eladmin-mp` or `eladmin-jpa`, listening on port `8000` by default).
2. Prepare Node.js `>= 18.18.0`, install dependencies in the project root, and start the target platform:

   ```bash
   # Install dependencies
   npm install

   # Start H5 development server (served at http://localhost:8015, proxied to http://127.0.0.1:8000 by default)
   npm run dev:h5

   # Compile WeChat Mini Program in dev mode (outputs to dist/dev/mp-weixin)
   npm run dev:mp-weixin

   # Compile App in dev mode (open in HBuilderX to run or cloud-build)
   npm run dev:app
   ```

3. Type checking and production builds:

   ```bash
   # TypeScript type check
   npm run type-check

   # Production builds for H5 / Mini Program / App
   npm run build:h5
   npm run build:mp-weixin
   npm run build:app
   ```

## Project Layout

| Path | Purpose |
| --- | --- |
| [src/pages/](src/pages/) | Application pages: login, workbench & all apps, operations monitor, user management, messages, and profile |
| [src/config/](src/config/) | Global settings ([settings.ts](src/config/settings.ts)) and declarative workbench menu registry ([menus.ts](src/config/menus.ts)) |
| [src/api/](src/api/) | Back-end API wrappers for auth, monitoring, online users, logs, scheduled jobs, users, and notices |
| [src/stores/](src/stores/) | Pinia stores for user sessions & permissions, site theme settings, and real-time notice counts |
| [src/components/](src/components/) | Cross-platform shared components (vector icons, ring gauges, canvas trend charts, status badges, and empty states) |
| [src/utils/](src/utils/) | Request & pagination adapter, zero-DOM RSA encryption, ticket-based WebSocket client, permission checks, and TabBar helpers |

## Features

- **Authentication and dynamic permissions** provide cross-platform RSA-PKCS1 password encryption, dynamic captcha toggle, and remembered username. Entries and actions follow fine-grained permissions, and the bottom Operations tab is hidden automatically when an account has no ops permissions.
- **Workbench and app center** show a live runtime overview (CPU, memory, Redis, online users) for ops-authorized accounts, a customizable 7+1 pinned shortcut grid paired with a grouped & searchable All Apps page, and latest notices below. New business menus can be registered declaratively in [src/config/menus.ts](src/config/menus.ts).
- **Operations monitoring** covers server metrics and live trend charts, Redis cache monitoring (QPS, hit rate, top commands), online session search and kick-out confirmation, exception stack details, login log inspection with account unlock, and scheduled job search, filtering, pause/resume, manual execution, and execution logs.
- **User management** supports department filtering, member search, quick call and email copy, allowlist-based role assignment, account enable/disable, and one-time random password reset.
- **Message center** supports categorized announcements and inbox notices, real-time WebSocket push with TabBar badge sync, mark-as-read on open, mark-all-read, and quick broadcast announcement publishing for authorized admins.
- **Profile** includes avatar upload, basic profile editing, password change, email rebinding, searchable personal operation logs and login history, and light / dark theme switching.

## Environment and Back-End Integration

- **API base URL and H5 proxy**: configure `VITE_APP_BASE_API` in [.env.development](.env.development) and [.env.production](.env.production). In H5 dev mode, [vite.config.ts](vite.config.ts) proxies `/api`, `/auth`, `/avatar`, `/file`, and `/webSocket` to `VITE_DEV_PROXY_TARGET` (default `http://127.0.0.1:8000`).
- **Pagination compatibility**: defaults to `VITE_APP_BACKEND_MODE=mp` (1-based pagination). Set it to `jpa` when connecting to `eladmin-jpa` to switch automatically to 0-based pagination.
- **RSA public key**: configured in [src/config/settings.ts](src/config/settings.ts). Update `RSA_PUBLIC_KEY` whenever the back-end `rsa.private_key` is changed.

## License

Released under the [Apache License 2.0](LICENSE).
