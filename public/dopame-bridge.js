function esc(s) {
    return String(s ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function showToast(msg) {
    let el = document.getElementById("dk-toast");
    if (!el) {
        el = document.createElement("div");
        el.id = "dk-toast";
        el.setAttribute("role", "status");
        el.setAttribute("aria-live", "polite");
        document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.display = "block";
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.style.display = "none"; }, 2600);
}

function ensureModal() {
    let bd = document.getElementById("dk-modal-backdrop");
    if (!bd) {
        bd = document.createElement("div");
        bd.id = "dk-modal-backdrop";
        bd.setAttribute("role", "dialog");
        bd.setAttribute("aria-modal", "true");
        bd.innerHTML = `
          <div class="dk-modal">
            <div class="dk-modal-header">
              <h3 class="dk-modal-title" id="dk-modal-title"></h3>
              <button type="button" class="dk-modal-close" id="dk-modal-close" aria-label="关闭弹窗">关闭</button>
            </div>
            <div class="dk-modal-body" id="dk-modal-body"></div>
          </div>
        `;
        document.body.appendChild(bd);
        bd.querySelector("#dk-modal-close").addEventListener("click", closeModal);
        bd.addEventListener("click", (e) => { if (e.target === bd) closeModal(); });
    }
    return bd;
}

let modalSessionId = 0;

function openModal(title, renderFn) {
    const sid = ++modalSessionId;
    const bd = ensureModal();
    bd.querySelector("#dk-modal-title").textContent = title;
    const body = bd.querySelector("#dk-modal-body");
    body.innerHTML = "";
    renderFn(body, sid);
    bd.classList.add("open");
    return sid;
}

function closeModal() {
    modalSessionId++;
    document.getElementById("dk-modal-backdrop")?.classList.remove("open");
}

async function apiJson(method, path, body) {
    const resp = await fetch(path, {
        method,
        headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        credentials: "include",
        cache: "no-store"
    });
    const text = await resp.text();
    let data = {};
    try { data = text ? JSON.parse(text) : {}; } catch { data = { error: text }; }
    if (!resp.ok || data.ok === false) {
        throw new Error(data.error || data.message || `HTTP ${resp.status}`);
    }
    return data;
}

function refreshMainLinksTable() {
    if (window.htmx) {
        window.htmx.trigger(document.body, "reloadMainTable");
    }
}

async function openInsightsModal() {
    const sid = openModal("访问统计", (body) => { body.innerHTML = "<p>加载中...</p>"; });
    try {
        const data = await apiJson("GET", "/api/dopame/insights");
        if (sid !== modalSessionId) return;
        const body = document.getElementById("dk-modal-body");
        if (!body) return;
        const topRows = (data.topLinks || []).map((l) => `
          <tr>
            <td style="white-space:nowrap;"><a href="${esc(l.shortUrl)}">${esc(l.address)}</a>${l.hasPassword ? ' <span style="font-size:11px;color:#64748b">[密码]</span>' : ""}</td>
            <td>${esc(l.target)}</td>
            <td style="white-space:nowrap;"><strong>${l.visit_count}</strong></td>
            <td style="white-space:nowrap;"><a class="button secondary dk-action-btn" style="padding:3px 10px;font-size:11px;" href="/stats?id=${esc(l.id)}">Stats</a></td>
          </tr>
        `).join("");
        const brText = (data.browsers || []).map((b) => `${esc(b.name)}: ${b.value}`).join(" · ") || "暂无数据";
        const osText = (data.os || []).map((o) => `${esc(o.name)}: ${o.value}`).join(" · ") || "暂无数据";
        body.innerHTML = `
          <div class="dk-stats-grid">
            <div class="dk-stat-card"><div class="dk-stat-val">${data.totalLinks}</div><div class="dk-stat-lbl">短链总数</div></div>
            <div class="dk-stat-card"><div class="dk-stat-val">${data.totalClicks}</div><div class="dk-stat-lbl">总访问量</div></div>
            <div class="dk-stat-card"><div class="dk-stat-val">${data.protectedCount}</div><div class="dk-stat-lbl">加密短链</div></div>
            <div class="dk-stat-card"><div class="dk-stat-val">${data.expiringCount}</div><div class="dk-stat-lbl">限时短链</div></div>
          </div>
          <p><strong>浏览器：</strong>${brText}<br><strong>系统：</strong>${osText}</p>
          <h4 style="margin:12px 0 6px;">访问排行（Top 10）</h4>
          ${topRows ? `
            <table class="dk-table">
              <thead><tr><th>短链</th><th>目标地址</th><th>访问次数</th><th>统计页</th></tr></thead>
              <tbody>${topRows}</tbody>
            </table>
          ` : "<p>暂无短链接。</p>"}
        `;
    } catch (err) {
        if (sid !== modalSessionId) return;
        const body = document.getElementById("dk-modal-body");
        if (body) body.innerHTML = `<p style="color:#dc2626">${esc(err.message)}</p>`;
    }
}

function openBulkExportModal() {
    openModal("批量生成与导出", (body) => {
        body.innerHTML = `
          <p>每行一条，格式：<code>目标网址</code> 或 <code>目标网址, 自定义后缀, 描述</code>（单次最多 50 条）：</p>
          <textarea id="dk-bulk-input" class="dk-textarea" placeholder="https://example.com, demo1, 示例网站&#10;http://acde.local/dopame-test-target?tag=batch, batch1, 本地测试页" aria-label="批量短链输入"></textarea>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
            <button type="button" id="dk-bulk-submit" class="primary dk-action-btn">批量生成</button>
            <a class="button secondary dk-action-btn" href="/api/dopame/export?format=csv&download=1" download="kutt-links.csv">导出 CSV</a>
            <a class="button secondary dk-action-btn" href="/api/dopame/export?format=json&download=1" download="kutt-links.json">导出 JSON</a>
          </div>
          <div id="dk-bulk-result"></div>
        `;
        body.querySelector("#dk-bulk-submit").addEventListener("click", async () => {
            const raw = body.querySelector("#dk-bulk-input").value.trim();
            if (!raw) { showToast("请输入至少一条链接"); return; }
            const items = raw.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
                const parts = line.split(",").map((p) => p.trim());
                return { target: parts[0], customurl: parts[1] || "", description: parts[2] || "" };
            });
            const btn = body.querySelector("#dk-bulk-submit");
            btn.disabled = true;
            btn.textContent = "处理中...";
            try {
                const res = await apiJson("POST", "/api/dopame/bulk-create", { items });
                refreshMainLinksTable();
                const rows = (res.created || []).map((c) => `<tr><td><a href="${esc(c.shortUrl)}">${esc(c.shortUrl)}</a></td><td>${esc(c.target)}</td><td>${esc(c.description)}</td></tr>`).join("");
                const errs = (res.failed || []).map((f) => `<div style="color:#dc2626">${esc(f.target)}: ${esc(f.error)}</div>`).join("");
                body.querySelector("#dk-bulk-result").innerHTML = `
                  <p>已创建 <strong>${res.createdCount}</strong> 条${res.failedCount ? `，失败 ${res.failedCount} 条` : ""}。</p>
                  ${errs}
                  ${rows ? `<table class="dk-table"><thead><tr><th>短链接</th><th>目标地址</th><th>描述</th></tr></thead><tbody>${rows}</tbody></table>` : ""}
                `;
                showToast(`已生成 ${res.createdCount} 条短链`);
            } catch (err) {
                showToast(`批量生成失败：${err.message}`);
            } finally {
                btn.disabled = false;
                btn.textContent = "批量生成";
            }
        });
    });
}

async function openHealthCheckModal() {
    const sid = openModal("链接可用性检测", (body) => { body.innerHTML = "<p>检测中...</p>"; });
    try {
        const res = await apiJson("POST", "/api/dopame/health-check", {});
        if (sid !== modalSessionId) return;
        const body = document.getElementById("dk-modal-body");
        if (!body) return;
        if (!res.results?.length) {
            body.innerHTML = "<p>暂无可检测的短链接。</p>";
            return;
        }
        const rows = res.results.map((r) => `
          <tr>
            <td style="white-space:nowrap;"><a href="http://acde.local/${esc(r.address)}">${esc(r.address)}</a></td>
            <td>${esc(r.target)}</td>
            <td style="white-space:nowrap;">${r.ok ? `<span class="dk-pill-ok">HTTP ${r.status}</span>` : `<span class="dk-pill-err">${r.status ? "HTTP " + r.status : "不可达"}</span>`}</td>
            <td style="white-space:nowrap;">${r.latencyMs} ms</td>
            <td>${esc(r.error || r.finalUrl)}</td>
          </tr>
        `).join("");
        body.innerHTML = `
          <p>共检测 <strong>${res.checkedCount}</strong> 条短链：</p>
          <table class="dk-table">
            <thead><tr><th>短链</th><th>目标地址</th><th>状态</th><th>耗时</th><th>落地地址 / 错误</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        `;
    } catch (err) {
        if (sid !== modalSessionId) return;
        const body = document.getElementById("dk-modal-body");
        if (body) body.innerHTML = `<p style="color:#dc2626">${esc(err.message)}</p>`;
    }
}

async function openUtmQrModal() {
    openModal("UTM 参数与二维码", (body, sid) => {
        body.innerHTML = `
          <h4 style="margin:0 0 8px;">UTM 参数拼接</h4>
          <input type="text" id="dk-utm-base" class="dk-input" placeholder="目标网址（如 https://example.com/docs）" aria-label="UTM 目标网址" />
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
            <input type="text" id="dk-utm-src" class="dk-input" placeholder="utm_source（如 wechat）" aria-label="UTM 来源" />
            <input type="text" id="dk-utm-med" class="dk-input" placeholder="utm_medium（如 social）" aria-label="UTM 媒介" />
            <input type="text" id="dk-utm-cmp" class="dk-input" placeholder="utm_campaign（如 release）" aria-label="UTM 活动名" />
          </div>
          <div style="display:flex;gap:8px;margin-bottom:14px;">
            <button type="button" id="dk-utm-fill" class="primary dk-action-btn">填入输入框</button>
          </div>
          <h4 style="margin:14px 0 8px;">短链二维码</h4>
          <div id="dk-qr-slot" class="dk-qr-grid"><p>加载中...</p></div>
        `;
        body.querySelector("#dk-utm-fill").addEventListener("click", () => {
            let base = body.querySelector("#dk-utm-base").value.trim();
            if (!base) { showToast("请输入目标网址"); return; }
            if (!/^https?:\/\//i.test(base)) base = `https://${base}`;
            try {
                const u = new URL(base);
                const s = body.querySelector("#dk-utm-src").value.trim();
                const m = body.querySelector("#dk-utm-med").value.trim();
                const c = body.querySelector("#dk-utm-cmp").value.trim();
                if (s) u.searchParams.set("utm_source", s);
                if (m) u.searchParams.set("utm_medium", m);
                if (c) u.searchParams.set("utm_campaign", c);
                const targetInp = document.getElementById("target");
                if (targetInp) {
                    targetInp.value = u.toString();
                    targetInp.dispatchEvent(new Event("input", { bubbles: true }));
                    closeModal();
                    targetInp.focus();
                    showToast("已填入目标网址输入框");
                } else {
                    showToast(`已生成：${u.toString()}`);
                }
            } catch {
                showToast("目标网址格式无效");
            }
        });

        apiJson("GET", "/api/dopame/export?format=json").then((res) => {
            if (sid !== modalSessionId) return;
            const slot = body.querySelector("#dk-qr-slot");
            if (!slot) return;
            const links = (res.links || []).slice(0, 12);
            if (!links.length) {
                slot.innerHTML = "<p>暂无短链接。</p>";
                return;
            }
            slot.innerHTML = links.map((l, idx) => `
              <div class="dk-qr-card">
                <div style="font-weight:700;font-size:12px;">${esc(l.address)}</div>
                <div id="dk-qr-box-${idx}" style="margin:6px auto;display:flex;justify-content:center;"></div>
                <div style="font-size:11px;color:#64748b;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(l.target)}</div>
              </div>
            `).join("");
            if (typeof window.QRCode === "function") {
                links.forEach((l, idx) => {
                    const box = document.getElementById(`dk-qr-box-${idx}`);
                    if (box) {
                        try {
                            new window.QRCode(box, { text: l.shortUrl, width: 120, height: 120 });
                        } catch {}
                    }
                });
            }
        }).catch(() => {});
    });
}

function patchLinksAndAria() {
    for (const f of document.querySelectorAll("form")) {
        if (!f.hasAttribute("novalidate")) {
            f.setAttribute("novalidate", "");
        }
    }
    for (const a of document.querySelectorAll('a[href^="http://acde.local/"], a[href^="/"]')) {
        if (a.getAttribute("target") === "_blank") {
            a.removeAttribute("target");
        }
    }
    const submitBtn = document.querySelector("#shortener-form button.submit");
    if (submitBtn && !submitBtn.getAttribute("aria-label")) {
        submitBtn.setAttribute("aria-label", "生成短链接");
    }
    for (const btn of document.querySelectorAll("button.action.edit")) {
        btn.setAttribute("aria-label", "编辑短链接");
    }
    for (const btn of document.querySelectorAll("button.action.delete")) {
        btn.setAttribute("aria-label", "删除短链接");
    }
    for (const btn of document.querySelectorAll("button.action.qrcode")) {
        btn.setAttribute("aria-label", "查看二维码");
    }
    for (const a of document.querySelectorAll("a.action.stats")) {
        a.setAttribute("aria-label", "查看短链统计");
    }
}

function mountDock() {
    if (document.getElementById("dk-btn-insights")) return;
    const path = window.location.pathname;
    if (path.startsWith("/login") || path.startsWith("/create-admin") || path.startsWith("/signup")) {
        return;
    }
    const logoLinks = document.querySelector("header ul.logo-links");
    if (!logoLinks) return;

    const items = [
        { id: "dk-btn-insights", text: "Analytics", label: "全站访问统计", handler: openInsightsModal },
        { id: "dk-btn-bulk", text: "Bulk & Export", label: "批量生成与导出", handler: openBulkExportModal },
        { id: "dk-btn-health", text: "Link Health", label: "链接可用性检测", handler: openHealthCheckModal },
        { id: "dk-btn-utm", text: "UTM & QR", label: "UTM 参数与二维码", handler: openUtmQrModal }
    ];

    for (const item of items) {
        const li = document.createElement("li");
        li.className = "dk-nav-item";
        const a = document.createElement("a");
        a.href = "#";
        a.className = "nav";
        a.id = item.id;
        a.textContent = item.text;
        a.title = item.label;
        a.setAttribute("aria-label", item.label);
        a.addEventListener("click", (e) => {
            e.preventDefault();
            item.handler();
        });
        li.appendChild(a);
        logoLinks.appendChild(li);
    }
}

async function registerAcdeActions() {
    let actionsApi = null;
    try {
        const mod = await import("acde:actions");
        actionsApi = mod.actions || mod.default || mod;
    } catch {
        return;
    }
    if (!actionsApi || typeof actionsApi.handle !== "function") return;

    actionsApi.handle("get_status", async () => {
        try {
            return { ok: true, output: await apiJson("GET", "/api/dopame/status") };
        } catch (err) {
            return { error: { code: "status_failed", message: err.message } };
        }
    });

    actionsApi.handle("create_link", async (args) => {
        try {
            const payload = {
                target: String(args?.target || "").trim(),
                ...(args?.customurl ? { customurl: String(args.customurl).trim() } : {}),
                ...(args?.password ? { password: String(args.password) } : {}),
                ...(args?.description ? { description: String(args.description) } : {}),
                ...(args?.expire_in ? { expire_in: String(args.expire_in) } : {})
            };
            const data = await apiJson("POST", "/api/v2/links", payload);
            refreshMainLinksTable();
            return { ok: true, output: data };
        } catch (err) {
            return { error: { code: "create_link_failed", message: err.message } };
        }
    });

    actionsApi.handle("list_links", async (args) => {
        try {
            const limit = Number(args?.limit || 50);
            const search = args?.search ? `&search=${encodeURIComponent(String(args.search))}` : "";
            const data = await apiJson("GET", `/api/v2/links?limit=${limit}${search}`);
            return { ok: true, output: data };
        } catch (err) {
            return { error: { code: "list_links_failed", message: err.message } };
        }
    });

    actionsApi.handle("update_link", async (args) => {
        try {
            const id = String(args?.id || "").trim();
            if (!id) return { error: { code: "invalid_args", message: "id is required" } };
            // Fetch existing link if target/address omitted since Kutt PATCH expects target & address
            const list = await apiJson("GET", "/api/v2/links?limit=100");
            const cur = (list.data || []).find((l) => l.id === id);
            const payload = {
                target: args?.target !== undefined ? String(args.target) : (cur?.target || ""),
                address: args?.address !== undefined ? String(args.address) : (cur?.address || ""),
                description: args?.description !== undefined ? String(args.description) : (cur?.description || ""),
                ...(args?.expire_in ? { expire_in: String(args.expire_in) } : {})
            };
            const data = await apiJson("PATCH", `/api/v2/links/${encodeURIComponent(id)}`, payload);
            refreshMainLinksTable();
            return { ok: true, output: data };
        } catch (err) {
            return { error: { code: "update_link_failed", message: err.message } };
        }
    });

    actionsApi.handle("delete_link", async (args) => {
        try {
            const id = String(args?.id || "").trim();
            if (!id) return { error: { code: "invalid_args", message: "id is required" } };
            const data = await apiJson("DELETE", `/api/v2/links/${encodeURIComponent(id)}`);
            refreshMainLinksTable();
            return { ok: true, output: data };
        } catch (err) {
            return { error: { code: "delete_link_failed", message: err.message } };
        }
    });

    actionsApi.handle("get_link_stats", async (args) => {
        try {
            const id = String(args?.id || "").trim();
            if (!id) return { error: { code: "invalid_args", message: "id is required" } };
            const data = await apiJson("GET", `/api/v2/links/${encodeURIComponent(id)}/stats`);
            return { ok: true, output: data };
        } catch (err) {
            return { error: { code: "stats_failed", message: err.message } };
        }
    });

    actionsApi.handle("check_link_health", async (args) => {
        try {
            const data = await apiJson("POST", "/api/dopame/health-check", args?.id ? { id: String(args.id) } : {});
            return { ok: true, output: data };
        } catch (err) {
            return { error: { code: "health_check_failed", message: err.message } };
        }
    });

    actionsApi.handle("export_links", async (args) => {
        try {
            const format = String(args?.format || "json").toLowerCase();
            const data = await apiJson("GET", `/api/dopame/export?format=${encodeURIComponent(format)}`);
            return { ok: true, output: data };
        } catch (err) {
            return { error: { code: "export_failed", message: err.message } };
        }
    });
}

function init() {
    registerAcdeActions();
    mountDock();
    patchLinksAndAria();
    document.body.addEventListener("htmx:afterSwap", () => {
        mountDock();
        patchLinksAndAria();
    });
    window.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            closeModal();
            if (typeof window.closeDialog === "function") window.closeDialog();
        }
    });
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
} else {
    init();
}
