# Kutt for Dopame OS

把短链接服务 [Kutt](https://github.com/thedevs-network/kutt) `v3.2.6` 跑在 Dopame OS（Bun + `bun:sqlite`）里。前后端沿用上游的 Handlebars + HTMX + Express/Knex 代码，主要工作是去掉原生依赖、补上启动自动迁移，并在原版顶部导航栏集成了 4 个扩展功能入口与中英文一键切换。

## 原项目

- 仓库：https://github.com/thedevs-network/kutt
- 版本：`v3.2.6`（commit `6ca803373a`）
- 许可证：MIT（见 [LICENSE](./LICENSE)）

## 改了什么

1. **数据库与原生依赖处理**
   - 用 `bun:sqlite` 写了 `kutt-app/node_modules/better-sqlite3/index.cjs` 替代上游 `.node` 模块，让 Knex SQLite 方言在 Bun 下直接工作。
   - 删掉了 80 MB 左右的 `geoip-lite` 离线库，换成只返回本地默认值的轻量模块。
2. **启动入口与自动迁移**（`src/server.ts`）
   - 启动服务前检查 `knex_migrations`，首次运行自动执行 `knex.migrate.latest()`，不用手动跑 `npm run migrate`。
   - 数据存到 `$ACDE_APP_DATA/kutt.sqlite`，JWT 密钥存在 `$ACDE_APP_DATA/.jwt_secret`，关闭重开后账号、短链和点击数据都在。
   - 用户表为空时访问 `/` 自动跳 `/create-admin`。
   - 补了 AF_UNIX socket 下的 `remoteAddress`、`User-Agent` 兜底，默认域名设为 `acde.local`。
3. **页面与 `libacde` 兼容修补**（`public/dopame-bridge.js`、`kutt-app/server/*`）
   - `<head>` 注入简短 `XPathEvaluator` polyfill，解决 `htmx.min.js` 解析 `hx-on:*` 时报错。
   - 修了上游 `user.queries.js` 创建首个管理员没返回 `id` 导致跳回登录页的问题，也修了 `closeDialog()` 和 `.local` 域名校验超时问题。
   - 浏览器打开短链时返回客户端跳转页（非 HTML 请求仍返回 302），去掉同源链接的 `target="_blank"`，让普通短链和密码短链都能在当前窗口内直接跳。
   - 图标按钮补了 `aria-label`，并挂了 8 个 `acde:actions`。

## 服务

- 随包带的：单进程 Bun 服务（`src/server.ts` 加载 `kutt-app/server/server.js`），内置 SQLite，关闭 Redis，监听 `8080`（映射到 `$ACDE_APP_SOCKETS/8080.sock`）。
- 现场安装的：无。

## 安装与运行

```sh
bun install
acdev check --platform linux
acdev build
acdev dev
```

不需要单独配 `.env` 或执行迁移脚本。

## 核心功能怎么验

1. **首次建管理员并登录**：首次打开跳到 `Create admin account`，输入邮箱和不少于 8 位密码提交后自动登录；关掉应用重开，登录状态和已有数据都还在。
2. **生成短链并跳转**：顶部输入长链接（可用外网地址，也可用内置本地落地页 `http://acde.local/dopame-test-target?tag=demo`）提交，下方列表出现 `http://acde.local/<slug>`，直接点开会跳到目标地址。
3. **自定义后缀与密码保护**：勾选 `Show advanced options`，填自定义后缀（如 `secret2026`）和密码后生成；点开该短链会先弹密码框，输错报错、输对后跳转。
4. **查看、编辑、删除**：在下方列表点铅笔改目标地址/后缀/描述并保存，点垃圾桶在弹窗里确认删除，重开后保持一致。
5. **访问统计**：点开短链再回到列表能看到 `Views` 增加，点该行统计图标进 `/stats?id=...` 查看访问次数和趋势。

## 新功能

以下 5 个入口直接集成在 Kutt 原版顶部导航栏（`header ul.logo-links` 与右上角按钮栏）：

| 入口 | 说明 | 怎么验 |
| --- | --- | --- |
| `Analytics` / `访问统计` | 汇总账号下短链总数、总点击、加密/限时数量、Top 10 排行和浏览器/系统分布 | 点顶部 `Analytics` / `访问统计`，核对数字与排行，点 `Stats` 进原版统计页 |
| `Bulk & Export` / `批量与导出` | 按行粘贴 `URL, 后缀, 描述` 批量创建短链，支持导出全部链接为 CSV 或 JSON | 点顶部 `Bulk & Export`，粘两三行点「批量生成」，再试下载 CSV/JSON |
| `Link Health` / `链接巡检` | 服务端并发请求各短链目标地址，返回状态码、耗时和最终跳转地址 | 点顶部 `Link Health`，查看每条的状态徽章和响应 ms |
| `UTM & QR` / `UTM 与二维码` | 拼 `utm_source`/`utm_medium`/`utm_campaign` 回填到输入框，下方渲染短链二维码 | 点顶部 `UTM & QR`，填参数点「填入输入框」，检查二维码列表 |
| `中文` / `EN` 切换 | 基于 `WeakMap` 可逆 DOM 文本翻译并监听 `htmx:afterSwap`，免刷新实时同步主页面与扩展弹窗语言 | 点右上角 `中文` / `EN` 按钮，检查导航、表格与弹窗文案同步切换且重启保持 |

## 总管

- **界面操作**：原版表格和表单结构规整，图标按钮已通过 `dopame-bridge.js` 补全 `aria-label`，总管可直接定位表单和行内操作按钮。
- **动作接口**（共 8 个，声明在 `acde.config.jsonc`）：
  1. `get_status`（只读）：初始化状态、当前用户、短链数和总点击数
  2. `create_link`：创建短链，参数 `{ target, customurl?, password?, description?, expire_in? }`
  3. `list_links`（只读）：按关键字列出短链，参数 `{ search?, limit? }`
  4. `update_link`：修改短链，参数 `{ id, target?, address?, description?, expire_in? }`
  5. `delete_link`：按 UUID 删除短链，参数 `{ id }`
  6. `get_link_stats`（只读）：查单条短链统计，参数 `{ id }`
  7. `check_link_health`（只读）：探测单条或全部目标地址状态，参数 `{ id? }`
  8. `export_links`（只读）：导出 `json` 或 `csv`，参数 `{ format? }`

测试命令：

```sh
acdev action kutt get_status '{}'
acdev action kutt create_link '{"target":"http://acde.local/dopame-test-target?tag=docs","customurl":"docs2026","description":"测试短链"}'
acdev action kutt list_links '{"search":"docs2026"}'
acdev action kutt export_links '{"format":"csv"}'
```

## 已知限制

- 去掉了 `geoip-lite` 离线库，本机访问的地区统计显示为 `Local` 或 `Unknown`。
- 默认关闭 SMTP、Redis 和 OIDC，保持离线可运行。

## AI 工具

迁移排查阶段用 Gemini 查过部分 Express/Knex 兼容资料。
