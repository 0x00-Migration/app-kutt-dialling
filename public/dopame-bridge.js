function esc(s) {
    return String(s ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

let currentLang = (() => {
    try {
        const saved = localStorage.getItem("dk_lang");
        if (saved === "zh" || saved === "en") return saved;
    } catch {}
    return "en";
})();

const KUTT_UI_I18N = {
    en: {
        close: "Close",
        closeModalAria: "Close dialog",
        loading: "Loading...",
        checking: "Checking...",
        processing: "Processing...",
        navAnalytics: "Analytics",
        navAnalyticsTitle: "Site Traffic Analytics",
        navBulk: "Bulk & Export",
        navBulkTitle: "Bulk Shorten & Export",
        navHealth: "Link Health",
        navHealthTitle: "Link Health Check",
        navUtm: "UTM & QR",
        navUtmTitle: "UTM Builder & QR Codes",
        langBtnText: "中文",
        langBtnTitle: "Switch to Simplified Chinese (切换为简体中文)",
        insightsTitle: "Site Analytics",
        protectedBadge: "[Protected]",
        noData: "No data yet",
        totalLinks: "Total Links",
        totalClicks: "Total Clicks",
        protectedLinks: "Protected Links",
        expiringLinks: "Expiring Links",
        browsersLabel: "Browsers: ",
        osLabel: "OS: ",
        topLinksHeading: "Top Links (Top 10)",
        colShortLink: "Short Link",
        colTargetUrl: "Target URL",
        colClicks: "Views",
        colStatsPage: "Stats",
        statsBtn: "Stats",
        noLinks: "No shortened links yet.",
        bulkTitle: "Bulk Shorten & Export",
        bulkHint: "One entry per line: <code>Target URL</code> or <code>Target URL, Custom Slug, Description</code> (up to 50 per batch):",
        bulkPlaceholder: "https://example.com, demo1, Example site\nhttp://acde.local/dopame-test-target?tag=batch, batch1, Local test page",
        bulkInputAria: "Bulk short links input",
        bulkSubmit: "Bulk Shorten",
        exportCsv: "Export CSV",
        exportJson: "Export JSON",
        enterOneLink: "Please enter at least one URL",
        bulkCreatedSummary: "Created <strong>{ok}</strong> link(s){failPart}.",
        bulkFailedPart: ", {n} failed",
        colDesc: "Description",
        bulkCreatedToast: "Created {n} short link(s)",
        bulkFailedToast: "Bulk create failed: {msg}",
        healthTitle: "Link Health Check",
        noHealthLinks: "No links available to check.",
        unreachable: "Unreachable",
        checkedSummary: "Checked <strong>{n}</strong> link(s):",
        colStatus: "Status",
        colLatency: "Latency",
        colFinalOrErr: "Final URL / Error",
        utmTitle: "UTM Builder & QR Codes",
        utmSection: "UTM Parameter Builder",
        utmBasePh: "Target URL (e.g. https://example.com/docs)",
        utmBaseAria: "UTM target URL",
        utmSrcPh: "utm_source (e.g. wechat)",
        utmSrcAria: "UTM source",
        utmMedPh: "utm_medium (e.g. social)",
        utmMedAria: "UTM medium",
        utmCmpPh: "utm_campaign (e.g. release)",
        utmCmpAria: "UTM campaign",
        utmFillBtn: "Fill into Shortener",
        qrSection: "Short Link QR Codes",
        enterTargetUrl: "Please enter a target URL",
        filledTargetToast: "Filled into target URL input",
        generatedToast: "Generated: {url}",
        invalidUrlToast: "Invalid target URL",
        ariaShorten: "Shorten URL",
        ariaEdit: "Edit link",
        ariaDelete: "Delete link",
        ariaQr: "Show QR code",
        ariaStats: "View link stats"
    },
    zh: {
        close: "关闭",
        closeModalAria: "关闭弹窗",
        loading: "加载中...",
        checking: "检测中...",
        processing: "处理中...",
        navAnalytics: "访问统计",
        navAnalyticsTitle: "全站访问统计",
        navBulk: "批量与导出",
        navBulkTitle: "批量生成与导出",
        navHealth: "链接巡检",
        navHealthTitle: "链接可用性检测",
        navUtm: "UTM 与二维码",
        navUtmTitle: "UTM 参数与二维码",
        langBtnText: "EN",
        langBtnTitle: "切换为英文 (Switch to English)",
        insightsTitle: "访问统计",
        protectedBadge: "[加密]",
        noData: "暂无数据",
        totalLinks: "短链总数",
        totalClicks: "总访问量",
        protectedLinks: "加密短链",
        expiringLinks: "限时短链",
        browsersLabel: "浏览器：",
        osLabel: "系统：",
        topLinksHeading: "访问排行（Top 10）",
        colShortLink: "短链",
        colTargetUrl: "目标地址",
        colClicks: "访问次数",
        colStatsPage: "统计页",
        statsBtn: "统计",
        noLinks: "暂无短链接。",
        bulkTitle: "批量生成与导出",
        bulkHint: "每行一条，格式：<code>目标网址</code> 或 <code>目标网址, 自定义后缀, 描述</code>（单次最多 50 条）：",
        bulkPlaceholder: "https://example.com, demo1, 示例网站\nhttp://acde.local/dopame-test-target?tag=batch, batch1, 本地测试页",
        bulkInputAria: "批量短链输入",
        bulkSubmit: "批量生成",
        exportCsv: "导出 CSV",
        exportJson: "导出 JSON",
        enterOneLink: "请输入至少一条链接",
        bulkCreatedSummary: "已创建 <strong>{ok}</strong> 条{failPart}。",
        bulkFailedPart: "，失败 {n} 条",
        colDesc: "描述",
        bulkCreatedToast: "已生成 {n} 条短链",
        bulkFailedToast: "批量生成失败：{msg}",
        healthTitle: "链接可用性检测",
        noHealthLinks: "暂无可检测的短链接。",
        unreachable: "不可达",
        checkedSummary: "共检测 <strong>{n}</strong> 条短链：",
        colStatus: "状态",
        colLatency: "耗时",
        colFinalOrErr: "落地地址 / 错误",
        utmTitle: "UTM 参数与二维码",
        utmSection: "UTM 参数拼接",
        utmBasePh: "目标网址（如 https://example.com/docs）",
        utmBaseAria: "UTM 目标网址",
        utmSrcPh: "utm_source（如 wechat）",
        utmSrcAria: "UTM 来源",
        utmMedPh: "utm_medium（如 social）",
        utmMedAria: "UTM 媒介",
        utmCmpPh: "utm_campaign（如 release）",
        utmCmpAria: "UTM 活动名",
        utmFillBtn: "填入输入框",
        qrSection: "短链二维码",
        enterTargetUrl: "请输入目标网址",
        filledTargetToast: "已填入目标网址输入框",
        generatedToast: "已生成：{url}",
        invalidUrlToast: "目标网址格式无效",
        ariaShorten: "生成短链接",
        ariaEdit: "编辑短链接",
        ariaDelete: "删除短链接",
        ariaQr: "查看二维码",
        ariaStats: "查看短链统计"
    }
};

// Kutt 原生英文页面到简体中文的精确映射（切回 EN 时按 WeakMap 原文无损还原）
const KUTT_PAGE_ZH_MAP = new Map([
    ["Homepage", "首页"],
    ["Report", "举报"],
    ["Report abuse", "举报滥用"],
    ["Report Abuse", "举报滥用"],
    ["Log in / Sign up", "登录 / 注册"],
    ["Log in or sign up", "登录或注册"],
    ["Settings", "设置"],
    ["Admin", "管理"],
    ["Log out", "退出登录"],
    ["Terms of Service", "服务条款"],
    ["Contact us", "联系我们"],
    ["Powered by", "由以下驱动"],
    ["Cut your links", "让你的链接"],
    ["shorter", "更简短"],
    ["Cut your links shorter.", "让你的链接更简短。"],
    ["Show advanced options", "显示高级选项"],
    ["Hide advanced options", "隐藏高级选项"],
    ["Paste your long URL", "粘贴你的长链接"],
    ["Custom address...", "自定义后缀..."],
    ["Password...", "密码..."],
    ["2 minutes/hours/days", "例如 2 minutes/hours/days"],
    ["Description...", "描述..."],
    ["Domain:", "域名："],
    ["Password:", "密码："],
    ["Passwod:", "密码："],
    ["Expire in:", "有效期："],
    ["Description:", "描述："],
    ["Recent shortened links.", "最近缩短的链接。"],
    ["Recent created users.", "最近创建的用户。"],
    ["Recent added domains.", "最近添加的域名。"],
    ["Original URL", "原始链接"],
    ["Created at", "创建时间"],
    ["Short link", "短链接"],
    ["Views", "访问量"],
    ["Search...", "搜索..."],
    ["Search link...", "搜索链接..."],
    ["Search domain...", "搜索域名..."],
    ["Search user...", "搜索用户..."],
    ["Target:", "目标地址："],
    ["Target...", "目标地址..."],
    ["Custom URL...", "自定义短链..."],
    ["Close", "关闭"],
    ["Update", "更新"],
    ["Cancel", "取消"],
    ["Delete", "删除"],
    ["Ban", "封禁"],
    ["Copy", "复制"],
    ["No link was found.", "未找到该短链接。"],
    ["No links found.", "暂无短链接。"],
    ["Delete link?", "确认删除该短链接？"],
    ["Ban link?", "确认封禁该短链接？"],
    ["Are you sure do you want to delete the link", "确定要删除短链接"],
    ["Are you sure do you want to ban the link", "确定要封禁短链接"],
    ["User", "用户"],
    ["User links", "用户所有短链"],
    ["Host", "主机"],
    ["Domain", "域名"],
    ["Links", "短链"],
    ["Users", "用户"],
    ["Domains", "域名"],
    ["Verification...", "验证状态..."],
    ["Verified", "已验证"],
    ["Not verified", "未验证"],
    ["Welcome,", "欢迎，"],
    ["Change email", "修改邮箱"],
    ["Enter your password and a new email address to change your email address.", "输入当前密码与新邮箱地址以更改邮箱。"],
    ["New email address:", "新邮箱地址："],
    ["Change password", "修改密码"],
    ["Enter your current password and a new password to change it to.", "输入当前密码与新密码以修改登录密码。"],
    ["Current password:", "当前密码："],
    ["Current password...", "当前密码..."],
    ["New password:", "新密码："],
    ["New password...", "新密码..."],
    ["Delete account", "注销账号"],
    ["Custom domain", "自定义域名"],
    ["Add domain", "添加域名"],
    ["Address:", "域名地址："],
    ["Homepage (Optional):", "首页跳转地址（可选）："],
    ["Homepage URL", "首页跳转地址"],
    ["Generate key", "生成密钥"],
    ["Regenerate key", "重新生成密钥"],
    ["Read API docs.", "查看 API 文档。"],
    ["API Docs", "API 文档"],
    ["DO NOT share this key on the client side of your website.", "请勿在前端页面暴露此 API 密钥。"],
    ["Loading stats...", "正在加载统计数据..."],
    ["← Back to homepage", "← 返回首页"],
    ["Stats for:", "短链统计："],
    ["Total views:", "总访问量："],
    ["Year", "年"],
    ["Month", "月"],
    ["Week", "周"],
    ["Day", "天"],
    ["Referrers.", "来源网站"],
    ["Browsers.", "浏览器分布"],
    ["Countries.", "国家与地区"],
    ["Operating systems.", "操作系统分布"],
    ["tracked visits in the last day.", "次最近一天访问记录。"],
    ["tracked visits in the last week.", "次最近一周访问记录。"],
    ["tracked visits in the last month.", "次最近一月访问记录。"],
    ["tracked visits in the last year.", "次最近一年访问记录。"],
    ["Last update at", "最后更新于"],
    ["Create an Admin account first:", "请先创建管理员账号："],
    ["Email address:", "邮箱地址："],
    ["Email address...", "邮箱地址..."],
    ["Log in", "登录"],
    ["Sign up", "注册"],
    ["Create admin account", "创建管理员账号"],
    ["Forgot your password?", "忘记密码？"]
]);

function t(key, vars = null) {
    const dict = KUTT_UI_I18N[currentLang] || KUTT_UI_I18N.en;
    let out = dict[key] ?? KUTT_UI_I18N.en[key] ?? key;
    if (vars) {
        for (const [k, v] of Object.entries(vars)) {
            out = out.replace(new RegExp(`\\{${k}\\}`, "g"), String(v ?? ""));
        }
    }
    return out;
}

function translateRelativeTimeEnToZh(raw) {
    const s = raw.trim();
    if (s === "just now" || s === "a few seconds ago") return "刚刚";
    if (s === "a minute ago") return "1 分钟前";
    if (s === "an hour ago") return "1 小时前";
    if (s === "a day ago") return "1 天前";
    if (s === "a month ago") return "1 个月前";
    if (s === "a year ago") return "1 年前";
    let m = s.match(/^(\d+)\s+seconds?\s+ago$/i);
    if (m) return `${m[1]} 秒前`;
    m = s.match(/^(\d+)\s+minutes?\s+ago$/i);
    if (m) return `${m[1]} 分钟前`;
    m = s.match(/^(\d+)\s+hours?\s+ago$/i);
    if (m) return `${m[1]} 小时前`;
    m = s.match(/^(\d+)\s+days?\s+ago$/i);
    if (m) return `${m[1]} 天前`;
    m = s.match(/^(\d+)\s+months?\s+ago$/i);
    if (m) return `${m[1]} 个月前`;
    m = s.match(/^(\d+)\s+years?\s+ago$/i);
    if (m) return `${m[1]} 年前`;
    return null;
}

const origTextNodes = new WeakMap();
const origAttrs = new WeakMap();

function translatePageRoot(root) {
    if (!root) return;
    const isZh = currentLang === "zh";
    const skipTags = new Set(["SCRIPT", "STYLE", "CODE", "PRE", "TEXTAREA"]);

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
            const p = node.parentElement;
            if (!p) return NodeFilter.FILTER_REJECT;
            if (skipTags.has(p.tagName)) return NodeFilter.FILTER_REJECT;
            if (p.closest("#dk-modal-backdrop, #dk-toast, .dk-nav-item, .dk-lang-item")) {
                return NodeFilter.FILTER_REJECT;
            }
            return NodeFilter.FILTER_ACCEPT;
        }
    });

    const nodes = [];
    let cur;
    while ((cur = walker.nextNode())) nodes.push(cur);

    for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        if (!origTextNodes.has(node)) {
            origTextNodes.set(node, node.nodeValue);
        }
        const orig = origTextNodes.get(node);
        if (!isZh) {
            if (node.nodeValue !== orig) node.nodeValue = orig;
            continue;
        }
        const trimmed = orig.trim();
        if (!trimmed) continue;
        const lead = orig.slice(0, orig.indexOf(trimmed));
        const trail = orig.slice(orig.indexOf(trimmed) + trimmed.length);
        const mapped = KUTT_PAGE_ZH_MAP.get(trimmed) || translateRelativeTimeEnToZh(trimmed);
        if (mapped) {
            const next = lead + mapped + trail;
            if (node.nodeValue !== next) node.nodeValue = next;
        }
    }

    const attrNames = ["placeholder", "title"];
    const els = root.querySelectorAll ? root.querySelectorAll("[placeholder], [title]") : [];
    for (let i = 0; i < els.length; i++) {
        const el = els[i];
        if (el.closest("#dk-modal-backdrop, .dk-nav-item, .dk-lang-item")) continue;
        let saved = origAttrs.get(el);
        if (!saved) {
            saved = {};
            origAttrs.set(el, saved);
        }
        for (const attr of attrNames) {
            if (!el.hasAttribute(attr)) continue;
            if (!(attr in saved)) saved[attr] = el.getAttribute(attr);
            const origVal = saved[attr];
            if (!isZh) {
                if (el.getAttribute(attr) !== origVal) el.setAttribute(attr, origVal);
            } else {
                const mapped = KUTT_PAGE_ZH_MAP.get(origVal.trim());
                if (mapped && el.getAttribute(attr) !== mapped) el.setAttribute(attr, mapped);
            }
        }
    }
}

let activeModalKind = null;

function setLanguage(lang) {
    currentLang = lang === "zh" ? "zh" : "en";
    try { localStorage.setItem("dk_lang", currentLang); } catch {}
    document.documentElement.lang = currentLang === "zh" ? "zh-CN" : "en";
    updateDockTexts();
    patchLinksAndAria();
    translatePageRoot(document.body);
    const closeBtn = document.getElementById("dk-modal-close");
    if (closeBtn) {
        closeBtn.textContent = t("close");
        closeBtn.setAttribute("aria-label", t("closeModalAria"));
    }
    const bd = document.getElementById("dk-modal-backdrop");
    if (bd && bd.classList.contains("open") && activeModalKind) {
        if (activeModalKind === "insights") openInsightsModal();
        else if (activeModalKind === "bulk") openBulkExportModal();
        else if (activeModalKind === "health") openHealthCheckModal();
        else if (activeModalKind === "utm") openUtmQrModal();
    }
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
              <button type="button" class="dk-modal-close" id="dk-modal-close" aria-label="${esc(t("closeModalAria"))}">${esc(t("close"))}</button>
            </div>
            <div class="dk-modal-body" id="dk-modal-body"></div>
          </div>
        `;
        document.body.appendChild(bd);
        bd.querySelector("#dk-modal-close").addEventListener("click", closeModal);
        bd.addEventListener("click", (e) => { if (e.target === bd) closeModal(); });
    } else {
        const closeBtn = bd.querySelector("#dk-modal-close");
        if (closeBtn) {
            closeBtn.textContent = t("close");
            closeBtn.setAttribute("aria-label", t("closeModalAria"));
        }
    }
    return bd;
}

let modalSessionId = 0;

function openModal(title, renderFn, kind = null) {
    activeModalKind = kind;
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
    activeModalKind = null;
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
    const sid = openModal(t("insightsTitle"), (body) => { body.innerHTML = `<p>${esc(t("loading"))}</p>`; }, "insights");
    try {
        const data = await apiJson("GET", "/api/dopame/insights");
        if (sid !== modalSessionId) return;
        const body = document.getElementById("dk-modal-body");
        if (!body) return;
        const topRows = (data.topLinks || []).map((l) => `
          <tr>
            <td style="white-space:nowrap;"><a href="${esc(l.shortUrl)}">${esc(l.address)}</a>${l.hasPassword ? ` <span style="font-size:11px;color:#64748b">${esc(t("protectedBadge"))}</span>` : ""}</td>
            <td>${esc(l.target)}</td>
            <td style="white-space:nowrap;"><strong>${l.visit_count}</strong></td>
            <td style="white-space:nowrap;"><a class="button secondary dk-action-btn" style="padding:3px 10px;font-size:11px;" href="/stats?id=${esc(l.id)}">${esc(t("statsBtn"))}</a></td>
          </tr>
        `).join("");
        const brText = (data.browsers || []).map((b) => `${esc(b.name)}: ${b.value}`).join(" · ") || esc(t("noData"));
        const osText = (data.os || []).map((o) => `${esc(o.name)}: ${o.value}`).join(" · ") || esc(t("noData"));
        body.innerHTML = `
          <div class="dk-stats-grid">
            <div class="dk-stat-card"><div class="dk-stat-val">${data.totalLinks}</div><div class="dk-stat-lbl">${esc(t("totalLinks"))}</div></div>
            <div class="dk-stat-card"><div class="dk-stat-val">${data.totalClicks}</div><div class="dk-stat-lbl">${esc(t("totalClicks"))}</div></div>
            <div class="dk-stat-card"><div class="dk-stat-val">${data.protectedCount}</div><div class="dk-stat-lbl">${esc(t("protectedLinks"))}</div></div>
            <div class="dk-stat-card"><div class="dk-stat-val">${data.expiringCount}</div><div class="dk-stat-lbl">${esc(t("expiringLinks"))}</div></div>
          </div>
          <p><strong>${esc(t("browsersLabel"))}</strong>${brText}<br><strong>${esc(t("osLabel"))}</strong>${osText}</p>
          <h4 style="margin:12px 0 6px;">${esc(t("topLinksHeading"))}</h4>
          ${topRows ? `
            <table class="dk-table">
              <thead><tr><th>${esc(t("colShortLink"))}</th><th>${esc(t("colTargetUrl"))}</th><th>${esc(t("colClicks"))}</th><th>${esc(t("colStatsPage"))}</th></tr></thead>
              <tbody>${topRows}</tbody>
            </table>
          ` : `<p>${esc(t("noLinks"))}</p>`}
        `;
    } catch (err) {
        if (sid !== modalSessionId) return;
        const body = document.getElementById("dk-modal-body");
        if (body) body.innerHTML = `<p style="color:#dc2626">${esc(err.message)}</p>`;
    }
}

function openBulkExportModal() {
    openModal(t("bulkTitle"), (body) => {
        body.innerHTML = `
          <p>${t("bulkHint")}</p>
          <textarea id="dk-bulk-input" class="dk-textarea" placeholder="${esc(t("bulkPlaceholder"))}" aria-label="${esc(t("bulkInputAria"))}"></textarea>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
            <button type="button" id="dk-bulk-submit" class="primary dk-action-btn">${esc(t("bulkSubmit"))}</button>
            <a class="button secondary dk-action-btn" href="/api/dopame/export?format=csv&download=1" download="kutt-links.csv">${esc(t("exportCsv"))}</a>
            <a class="button secondary dk-action-btn" href="/api/dopame/export?format=json&download=1" download="kutt-links.json">${esc(t("exportJson"))}</a>
          </div>
          <div id="dk-bulk-result"></div>
        `;
        body.querySelector("#dk-bulk-submit").addEventListener("click", async () => {
            const raw = body.querySelector("#dk-bulk-input").value.trim();
            if (!raw) { showToast(t("enterOneLink")); return; }
            const items = raw.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
                const parts = line.split(",").map((p) => p.trim());
                return { target: parts[0], customurl: parts[1] || "", description: parts[2] || "" };
            });
            const btn = body.querySelector("#dk-bulk-submit");
            btn.disabled = true;
            btn.textContent = t("processing");
            try {
                const res = await apiJson("POST", "/api/dopame/bulk-create", { items });
                refreshMainLinksTable();
                const rows = (res.created || []).map((c) => `<tr><td><a href="${esc(c.shortUrl)}">${esc(c.shortUrl)}</a></td><td>${esc(c.target)}</td><td>${esc(c.description)}</td></tr>`).join("");
                const errs = (res.failed || []).map((f) => `<div style="color:#dc2626">${esc(f.target)}: ${esc(f.error)}</div>`).join("");
                const failPart = res.failedCount ? t("bulkFailedPart", { n: res.failedCount }) : "";
                body.querySelector("#dk-bulk-result").innerHTML = `
                  <p>${t("bulkCreatedSummary", { ok: res.createdCount, failPart })}</p>
                  ${errs}
                  ${rows ? `<table class="dk-table"><thead><tr><th>${esc(t("colShortLink"))}</th><th>${esc(t("colTargetUrl"))}</th><th>${esc(t("colDesc"))}</th></tr></thead><tbody>${rows}</tbody></table>` : ""}
                `;
                showToast(t("bulkCreatedToast", { n: res.createdCount }));
            } catch (err) {
                showToast(t("bulkFailedToast", { msg: err.message }));
            } finally {
                btn.disabled = false;
                btn.textContent = t("bulkSubmit");
            }
        });
    }, "bulk");
}

async function openHealthCheckModal() {
    const sid = openModal(t("healthTitle"), (body) => { body.innerHTML = `<p>${esc(t("checking"))}</p>`; }, "health");
    try {
        const res = await apiJson("POST", "/api/dopame/health-check", {});
        if (sid !== modalSessionId) return;
        const body = document.getElementById("dk-modal-body");
        if (!body) return;
        if (!res.results?.length) {
            body.innerHTML = `<p>${esc(t("noHealthLinks"))}</p>`;
            return;
        }
        const rows = res.results.map((r) => `
          <tr>
            <td style="white-space:nowrap;"><a href="http://acde.local/${esc(r.address)}">${esc(r.address)}</a></td>
            <td>${esc(r.target)}</td>
            <td style="white-space:nowrap;">${r.ok ? `<span class="dk-pill-ok">HTTP ${r.status}</span>` : `<span class="dk-pill-err">${r.status ? "HTTP " + r.status : esc(t("unreachable"))}</span>`}</td>
            <td style="white-space:nowrap;">${r.latencyMs} ms</td>
            <td>${esc(r.error || r.finalUrl)}</td>
          </tr>
        `).join("");
        body.innerHTML = `
          <p>${t("checkedSummary", { n: res.checkedCount })}</p>
          <table class="dk-table">
            <thead><tr><th>${esc(t("colShortLink"))}</th><th>${esc(t("colTargetUrl"))}</th><th>${esc(t("colStatus"))}</th><th>${esc(t("colLatency"))}</th><th>${esc(t("colFinalOrErr"))}</th></tr></thead>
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
    openModal(t("utmTitle"), (body, sid) => {
        body.innerHTML = `
          <h4 style="margin:0 0 8px;">${esc(t("utmSection"))}</h4>
          <input type="text" id="dk-utm-base" class="dk-input" placeholder="${esc(t("utmBasePh"))}" aria-label="${esc(t("utmBaseAria"))}" />
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
            <input type="text" id="dk-utm-src" class="dk-input" placeholder="${esc(t("utmSrcPh"))}" aria-label="${esc(t("utmSrcAria"))}" />
            <input type="text" id="dk-utm-med" class="dk-input" placeholder="${esc(t("utmMedPh"))}" aria-label="${esc(t("utmMedAria"))}" />
            <input type="text" id="dk-utm-cmp" class="dk-input" placeholder="${esc(t("utmCmpPh"))}" aria-label="${esc(t("utmCmpAria"))}" />
          </div>
          <div style="display:flex;gap:8px;margin-bottom:14px;">
            <button type="button" id="dk-utm-fill" class="primary dk-action-btn">${esc(t("utmFillBtn"))}</button>
          </div>
          <h4 style="margin:14px 0 8px;">${esc(t("qrSection"))}</h4>
          <div id="dk-qr-slot" class="dk-qr-grid"><p>${esc(t("loading"))}</p></div>
        `;
        body.querySelector("#dk-utm-fill").addEventListener("click", () => {
            let base = body.querySelector("#dk-utm-base").value.trim();
            if (!base) { showToast(t("enterTargetUrl")); return; }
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
                    showToast(t("filledTargetToast"));
                } else {
                    showToast(t("generatedToast", { url: u.toString() }));
                }
            } catch {
                showToast(t("invalidUrlToast"));
            }
        });

        apiJson("GET", "/api/dopame/export?format=json").then((res) => {
            if (sid !== modalSessionId) return;
            const slot = body.querySelector("#dk-qr-slot");
            if (!slot) return;
            const links = (res.links || []).slice(0, 12);
            if (!links.length) {
                slot.innerHTML = `<p>${esc(t("noLinks"))}</p>`;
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
    }, "utm");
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
    if (submitBtn) submitBtn.setAttribute("aria-label", t("ariaShorten"));
    for (const btn of document.querySelectorAll("button.action.edit")) {
        btn.setAttribute("aria-label", t("ariaEdit"));
    }
    for (const btn of document.querySelectorAll("button.action.delete")) {
        btn.setAttribute("aria-label", t("ariaDelete"));
    }
    for (const btn of document.querySelectorAll("button.action.qrcode")) {
        btn.setAttribute("aria-label", t("ariaQr"));
    }
    for (const a of document.querySelectorAll("a.action.stats")) {
        a.setAttribute("aria-label", t("ariaStats"));
    }
}

function updateDockTexts() {
    const navItems = [
        ["dk-btn-insights", "navAnalytics", "navAnalyticsTitle"],
        ["dk-btn-bulk", "navBulk", "navBulkTitle"],
        ["dk-btn-health", "navHealth", "navHealthTitle"],
        ["dk-btn-utm", "navUtm", "navUtmTitle"]
    ];
    for (const [id, txtKey, titleKey] of navItems) {
        const el = document.getElementById(id);
        if (!el) continue;
        el.textContent = t(txtKey);
        el.title = t(titleKey);
        el.setAttribute("aria-label", t(titleKey));
    }
    const langBtn = document.getElementById("dk-btn-lang");
    if (langBtn) {
        langBtn.textContent = t("langBtnText");
        langBtn.title = t("langBtnTitle");
        langBtn.setAttribute("aria-label", t("langBtnTitle"));
    }
}

function mountLangToggle() {
    if (document.getElementById("dk-btn-lang")) return;
    const navUl = document.querySelector("header nav ul") || document.querySelector("header ul.logo-links");
    if (!navUl) return;
    const li = document.createElement("li");
    li.className = "dk-lang-item";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "dk-btn-lang";
    btn.className = "dk-lang-btn";
    btn.textContent = t("langBtnText");
    btn.title = t("langBtnTitle");
    btn.setAttribute("aria-label", t("langBtnTitle"));
    btn.addEventListener("click", () => {
        setLanguage(currentLang === "zh" ? "en" : "zh");
    });
    li.appendChild(btn);
    if (navUl.firstChild) navUl.insertBefore(li, navUl.firstChild);
    else navUl.appendChild(li);
}

function mountDock() {
    mountLangToggle();
    if (document.getElementById("dk-btn-insights")) return;
    const path = window.location.pathname;
    if (path.startsWith("/login") || path.startsWith("/create-admin") || path.startsWith("/signup")) {
        return;
    }
    const logoLinks = document.querySelector("header ul.logo-links");
    if (!logoLinks) return;

    const items = [
        { id: "dk-btn-insights", textKey: "navAnalytics", titleKey: "navAnalyticsTitle", handler: openInsightsModal },
        { id: "dk-btn-bulk", textKey: "navBulk", titleKey: "navBulkTitle", handler: openBulkExportModal },
        { id: "dk-btn-health", textKey: "navHealth", titleKey: "navHealthTitle", handler: openHealthCheckModal },
        { id: "dk-btn-utm", textKey: "navUtm", titleKey: "navUtmTitle", handler: openUtmQrModal }
    ];

    for (const item of items) {
        const li = document.createElement("li");
        li.className = "dk-nav-item";
        const a = document.createElement("a");
        a.href = "#";
        a.className = "nav";
        a.id = item.id;
        a.textContent = t(item.textKey);
        a.title = t(item.titleKey);
        a.setAttribute("aria-label", t(item.titleKey));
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
    document.documentElement.lang = currentLang === "zh" ? "zh-CN" : "en";
    registerAcdeActions();
    mountDock();
    patchLinksAndAria();
    if (currentLang === "zh") translatePageRoot(document.body);
    const onSwap = (ev) => {
        mountDock();
        patchLinksAndAria();
        if (currentLang === "zh") translatePageRoot(ev?.target || document.body);
    };
    document.body.addEventListener("htmx:afterSwap", onSwap);
    document.body.addEventListener("htmx:afterSettle", onSwap);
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
