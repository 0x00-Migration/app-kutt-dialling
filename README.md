# Kutt URL Shortener for Dopame OS

将开源现代短链接服务 [Kutt v3](https://github.com/thedevs-network/kutt)（`v3.2.6`）**100% 原生态完整迁移**至 **Dopame OS**（`acdev 1.2.3` + Bun 运行时 + `bun:sqlite`）：**前端 100% 保留原版 Handlebars 模板 + HTMX 网页界面（零重写、天然 60 FPS）**，后端 100% 运行原版 Express + Knex 服务端，启动自动建表、零原生二进制依赖、离线开箱即用。

## 原项目

- **仓库地址**：https://github.com/thedevs-network/kutt
- **版本**：`v3.2.6`（commit `6ca803373a`）
- **许可证**：MIT（见根目录 [LICENSE](./LICENSE)）

## 改了什么

1. **`better-sqlite3` → `bun:sqlite` 纯 JS 兼容层**（`kutt-app/node_modules/better-sqlite3/index.cjs`）
   - 移除上游原生 V8 模块 `better-sqlite3`（`.node`），改用 Bun 原生 `bun:sqlite` 完整兼容 Knex SQLite 方言与事务语义；同时移除约 80 MB 的外置 `geoip-lite` 离线地理库（替换为轻量本地回环降级模块），整个仓库零 `.node` 原生二进制。
2. **启动自动执行数据库迁移（`src/server.ts`）**
   - 原项目需要手动执行 `npm run migrate` 建表；本入口在启动 Express 之前自动执行 `knex.migrate.latest()`，将数据持久化至 `$ACDE_APP_DATA/kutt.sqlite`，并在 `$ACDE_APP_DATA/.jwt_secret` 持久化随机签名密钥，确保退出重开后账号、短链与统计数据完整保留。
   - 首次启动（用户表为空）时访问 `/` 自动跳转至原版 `/create-admin` 创建管理员页。
   - 适配 AF_UNIX 套接字（`req.socket.remoteAddress` 兜底 `127.0.0.1`），默认域设为 `acde.local`，`NODE_ENV=development` 使生成的短链为 `http://acde.local/<slug>` 且 Cookie 在同源 HTTP 下正常落盘。
3. **非侵入式 Dopame 桥接与 `libacde` 兼容适配（`public/dopame-bridge.js`、`public/dopame-bridge.css`、`src/server.ts`）**
   - **100% 保留原版页面结构与样式**：仅在 `<head>` 注入 15 行 `XPathEvaluator` 轻量 polyfill 以适配 `libacde` 下 `htmx.min.js` 的 `hx-on:*` 扫描；为缺少 `User-Agent` 头的请求补充默认 UA 以防 `express-useragent` 空指针；修复上游 `user.queries.js` 创建首个管理员时未返回 `id` 导致立即跳回登录页的缺陷；对浏览器 HTML 请求的短链跳转返回立即客户端跳转页（非 HTML 客户端保持 HTTP 302），并移除同源短链的 `target="_blank"`，确保普通短链与密码保护短链均能在应用窗口内直接打开并准确计入访问统计。
   - 为原版图标按钮补充 ARIA 语义标注并注册 8 个总管 AI 动作，在右下角以可折叠工具栏提供 4 项新功能。

## 服务

- **随包带的**：单进程 Bun 后端（`src/server.ts` 拉起原版 `kutt-app/server/server.js`），使用 `bun:sqlite` 进程内读写 SQLite，关闭 Redis（访问计数由原版进程内队列即时写入），监听 `8080` 并由 Dopame OS 自动映射至 `$ACDE_APP_SOCKETS/8080.sock`。
- **现场安装的**：无。

## 安装与运行

```sh
bun install
acdev check --platform linux
acdev build
acdev dev
```

全部依赖与 Kutt 运行时均已随仓库打包，无需手动运行 `npm run migrate` 或配置 `.env`。

## 核心功能怎么验

1. **首次打开创建管理员并登录**
   - 首次启动自动进入 Kutt 原版「Create admin account」页 → 输入邮箱与密码（至少 8 位）点击提交 → 自动创建管理员并登录进入主界面；完全退出应用再重开后登录态与数据完好保留。
2. **输入长链接生成短链接，在应用里打开这个短链接会跳到原地址**
   - 在顶部输入框填入长链接（例如 `https://example.com` 或内置离线测试目标 `http://acde.local/dopame-test-target?tag=test`）点击提交 → 立刻生成 `http://acde.local/<slug>` 短链接并显示在下方列表 → 直接点击该短链接即在应用内发起跳转并到达原目标地址。
3. **自定义短链后缀；给短链设密码，打开时先要求输入密码**
   - 勾选「Show advanced options」展开高级选项 → 填入自定义后缀（如 `secret2026`）与密码（如 `Pass1234`）后生成 → 点击 `http://acde.local/secret2026` → 先进入 Kutt 原版受保护短链密码校验页，输入错误密码报错，输入正确密码后自动跳转原地址。
4. **在列表里查看、编辑、删除自己的短链接**
   - 在下方「Recent shortened links」列表中查看全部短链 → 点击铅笔图标编辑目标 URL、自定义后缀或描述并保存 → 点击垃圾桶图标在弹窗确认删除 → 列表即时更新且重开后一致。
5. **打开过的短链在统计页显示访问次数**
   - 打开前面创建并访问过的短链接后回到主页刷新列表，可看到 `Views` 列实时累加 → 点击该行统计图标进入 Kutt 原版 `/stats?id=...` 统计页，查看总访问次数、时间趋势图以及浏览器/操作系统/来源分布。

## 新功能

以下 4 项上游原版没有的功能通过右下角可折叠 Dopame 增强工具栏提供：

1. **全站流量洞察与排行榜（`📊 全站洞察`）**
   - **用途**：跨账户下全部短链汇总短链总数、累计总点击、密码保护数、过期链接数、Top 10 热门短链排行与全站浏览器/操作系统分布。
   - **验证步骤**：点击右下角 `📊 全站洞察` → 查看统计指标卡与 Top 10 排行榜，点击「详情」直达对应统计页。
2. **批量短链生成与 CSV/JSON 导出（`📦 批量与导出`）**
   - **用途**：按行粘贴多条长链接（支持 `URL, 自定义后缀, 描述`）一键批量生成短链，并支持将全部短链及点击统计导出为 `.csv` 或 `.json` 文件。
   - **验证步骤**：点击 `📦 批量与导出` → 粘贴 2–3 行链接点「🚀 一键批量生成」→ 主列表立即出现新短链；点击「⬇️ 导出全部 CSV / JSON」验证导出。
3. **短链健康检测与重定向追踪（`🩺 链接体检`）**
   - **用途**：由服务端并发探测短链目标地址的 HTTP 状态码、重定向最终落地 URL 与响应延迟（ms），快速识别失效死链。
   - **验证步骤**：点击 `🩺 链接体检` → 查看每条短链的 HTTP 状态徽章、耗时毫秒数与最终落地地址。
4. **UTM 营销参数构建器与二维码画廊（`🏷️ UTM & 二维码`）**
   - **用途**：可视化拼装 `utm_source` / `utm_medium` / `utm_campaign` 并一键回填至 Kutt 原版短链输入框；同屏以卡片墙展示账户下全部短链的二维码。
   - **验证步骤**：点击 `🏷️ UTM & 二维码` → 填写网址与 UTM 参数点「✨ 拼装并填入原版输入框」→ 查看下方二维码卡片墙。

## 总管

- **总管能操作**：原版 Kutt HTML 表单与表格天然语义清晰，配合 `dopame-bridge.js` 为所有图标按钮补齐中文/英文 `aria-label`，总管 AI 可直接通过语义定位完成管理员创建、生成/编辑/删除短链与查看统计页。
- **总管能调用**：在 `acde.config.jsonc` 中声明并在 `public/dopame-bridge.js` 中注册了 **8 个**动作：
  1. `get_status`（只读）：返回初始化状态、当前登录用户、短链总数与总点击数。
  2. `create_link`：生成短链接（支持 `target`、`customurl`、`password`、`description`、`expire_in`）。
  3. `list_links`（只读）：列出并按关键字检索当前用户的短链接，参数 `{ search?, limit? }`。
  4. `update_link`：编辑指定短链的目标地址、后缀、描述或过期时间，参数 `{ id, target?, address?, description?, expire_in? }`。
  5. `delete_link`：按 UUID 删除指定短链，参数 `{ id }`。
  6. `get_link_stats`（只读）：查询指定短链的访问次数与流量分布统计，参数 `{ id }`。
  7. `check_link_health`（只读）：探测单条或全部短链目标地址的 HTTP 状态码与延迟，参数 `{ id? }`。
  8. `export_links`（只读）：导出全部短链及点击数为 `json` 或 `csv`，参数 `{ format? }`。

  本地测试命令示例：
  ```sh
  acdev action kutt get_status '{}'
  acdev action kutt create_link '{"target":"http://acde.local/dopame-test-target?tag=ai","customurl":"ai2026","description":"AI 测试短链"}'
  acdev action kutt list_links '{"search":"ai2026"}'
  acdev action kutt export_links '{"format":"csv"}'
  ```

## 已知差异与说明

- 本迁移 100% 保留 Kutt `v3.2.6` 原版 Handlebars + HTMX 前端界面与 Express/Knex 后端逻辑。
- 为控制体积并保持完全离线可用，去掉了约 80 MB 的 `geoip-lite` IP 地理数据库（本机回环访问统计国家显示 `Local` / `Unknown`），且关闭了需要外部 SMTP/Redis/OIDC 的可选配置。

## AI 工具

- 使用了 **Antigravity（Gemini）** 辅助完成 Kutt v3.2.6 源码适配、`bun:sqlite` 兼容层与自动迁移入口编写、非侵入式 Dopame 增强工具栏、总管 `actions` 及端到端验证。
