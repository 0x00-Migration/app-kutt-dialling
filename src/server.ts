import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { createRequire } from "node:module";
import { Database } from "bun:sqlite";

const KUTT_DIR = path.resolve(import.meta.dir, "../kutt-app");
const DATA_DIR = process.env.ACDE_APP_DATA
    ? path.resolve(process.env.ACDE_APP_DATA)
    : path.join(os.homedir(), ".local", "share", "acde", "apps", "kutt");

fs.mkdirSync(DATA_DIR, { recursive: true });

// Persist a per-installation JWT_SECRET so login cookies survive app quit & reopen
const secretFile = path.join(DATA_DIR, ".jwt_secret");
let jwtSecret = "";
try {
    if (fs.existsSync(secretFile)) {
        jwtSecret = fs.readFileSync(secretFile, "utf8").trim();
    }
} catch {}
if (!jwtSecret) {
    jwtSecret = crypto.randomBytes(32).toString("hex");
    fs.writeFileSync(secretFile, jwtSecret, { mode: 0o600 });
}

const DB_FILE = path.join(DATA_DIR, "kutt.sqlite");

// Configure Kutt v3.2.6 environment BEFORE loading any upstream modules.
// NODE_ENV=development keeps HTTP short URLs (http://acde.local/...) and non-Secure cookies on Dopame OS.
process.env.NODE_ENV = "development";
process.env.PORT = String(process.env.PORT || 8080);
process.env.SITE_NAME = "Kutt";
process.env.DEFAULT_DOMAIN = "acde.local";
process.env.DB_CLIENT = "better-sqlite3";
process.env.DB_FILENAME = DB_FILE;
process.env.REDIS_ENABLED = "false";
process.env.MAIL_ENABLED = "false";
process.env.OIDC_ENABLED = "false";
process.env.ENABLE_RATE_LIMIT = "false";
process.env.DISALLOW_ANONYMOUS_LINKS = "true";
process.env.DISALLOW_REGISTRATION = "false";
process.env.TRUST_PROXY = "true";
process.env.JWT_SECRET = jwtSecret;

// Upstream Kutt resolves static/, custom/, and migrations relative to process.cwd()
process.chdir(KUTT_DIR);

const require = createRequire(path.join(KUTT_DIR, "package.json"));
const jwtLib = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { customAlphabet } = require("nanoid");

// Step 1: Run Knex migrations automatically on startup (replaces manual `npm run migrate`)
const migrationsDir = path.join(KUTT_DIR, "server/migrations");
let needMigrate = true;
try {
    if (fs.existsSync(DB_FILE)) {
        const checkDb = new Database(DB_FILE, { readonly: true });
        try {
            const cnt = checkDb.query("SELECT COUNT(*) AS c FROM knex_migrations").get() as { c: number } | null;
            if (cnt && Number(cnt.c) >= 10) needMigrate = false;
        } finally {
            checkDb.close();
        }
    }
} catch {}

if (needMigrate) {
    const knexInit = require(path.join(KUTT_DIR, "server/knex.js"));
    console.log(`[kutt-dopame] running automatic migrations on ${DB_FILE}...`);
    const [batchNo, applied] = await knexInit.migrate.latest({ directory: migrationsDir });
    console.log(`[kutt-dopame] migrations ready (batch ${batchNo}, newly applied: ${applied.length})`);
}
const knex = require(path.join(KUTT_DIR, "server/knex.js"));

// ============================================================
// Helper utilities for Dopame Enhancement APIs (/api/dopame/*)
// ============================================================
function openReadDb(): Database | null {
    if (!fs.existsSync(DB_FILE)) return null;
    return new Database(DB_FILE, { readonly: true });
}

function sendJson(res: http.ServerResponse, status: number, payload: unknown) {
    const buf = Buffer.from(JSON.stringify(payload), "utf8");
    res.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Length": String(buf.length),
        "Cache-Control": "no-store"
    });
    res.end(buf);
}

async function readJsonBody(req: http.IncomingMessage): Promise<Record<string, any>> {
    const chunks: Buffer[] = [];
    for await (const c of req) {
        chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c));
    }
    const raw = Buffer.concat(chunks).toString("utf8").trim();
    if (!raw) return {};
    return JSON.parse(raw);
}

function parseCookies(header?: string): Record<string, string> {
    const out: Record<string, string> = {};
    if (!header) return out;
    for (const part of header.split(";")) {
        const idx = part.indexOf("=");
        if (idx === -1) continue;
        const k = part.slice(0, idx).trim();
        const v = decodeURIComponent(part.slice(idx + 1).trim());
        out[k] = v;
    }
    return out;
}

function getAuthenticatedUser(req: http.IncomingMessage): { id: number; email: string; role: string } | null {
    const cookies = parseCookies(req.headers.cookie);
    const token = cookies.token;
    if (!token) return null;
    try {
        const payload = jwtLib.verify(token, jwtSecret) as { sub?: number | string };
        const userId = Number(payload?.sub);
        if (!userId) return null;
        const db = openReadDb();
        if (!db) return null;
        try {
            const row = db.query("SELECT id, email, role FROM users WHERE id = ?").get(userId) as any;
            return row || null;
        } finally {
            db.close();
        }
    } catch {
        return null;
    }
}

function getUserCount(): number {
    const db = openReadDb();
    if (!db) return 0;
    try {
        const row = db.query("SELECT COUNT(*) AS c FROM users").get() as { c: number } | null;
        return Number(row?.c || 0);
    } catch {
        return 0;
    } finally {
        db.close();
    }
}

function escapeCsvCell(v: unknown): string {
    const s = String(v ?? "");
    if (/[",\n\r]/.test(s)) {
        return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
}

async function handleDopameApi(req: http.IncomingMessage, res: http.ServerResponse): Promise<boolean> {
    const url = new URL(req.url || "/", "http://acde.local");
    const pathname = url.pathname;
    const method = req.method || "GET";

    // Built-in offline demo landing page so short-link redirect verification always works cleanly inside the app
    if (method === "GET" && pathname === "/dopame-test-target") {
        const tag = url.searchParams.get("tag") || "demo";
        const html = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <title>短链目标落地页 · Kutt</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #f8fafc; color: #0f172a; margin: 0; display: grid; place-items: center; min-height: 100vh; }
    .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 28px 32px; max-width: 520px; text-align: center; }
    h1 { margin: 0 0 10px; font-size: 22px; color: #4f46e5; }
    p { color: #475569; margin: 8px 0 20px; }
    a.btn { display: inline-block; padding: 10px 18px; border-radius: 8px; background: #4f46e5; color: #fff; text-decoration: none; font-weight: 600; }
  </style>
</head>
<body>
  <div class="card">
    <h1>✅ 短链接跳转成功！</h1>
    <p>您已成功通过 Kutt 短链接重定向至此目标地址（标签：<code>${tag.replace(/[<>&"]/g, "")}</code>）。访问次数已实时计入统计。</p>
    <a class="btn" href="/" aria-label="返回 Kutt 短链主页">← 返回 Kutt 短链管理</a>
  </div>
</body>
</html>`;
        const buf = Buffer.from(html, "utf8");
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Content-Length": String(buf.length) });
        res.end(buf);
        return true;
    }

    if (!pathname.startsWith("/api/dopame/")) {
        return false;
    }

    // 1. Status
    if (method === "GET" && pathname === "/api/dopame/status") {
        const userCount = getUserCount();
        const user = getAuthenticatedUser(req);
        let totalLinks = 0;
        let totalClicks = 0;
        const db = openReadDb();
        if (db) {
            try {
                if (user) {
                    const row = db.query("SELECT COUNT(*) AS c, COALESCE(SUM(visit_count), 0) AS clicks FROM links WHERE user_id = ?").get(user.id) as any;
                    totalLinks = Number(row?.c || 0);
                    totalClicks = Number(row?.clicks || 0);
                } else {
                    const row = db.query("SELECT COUNT(*) AS c, COALESCE(SUM(visit_count), 0) AS clicks FROM links").get() as any;
                    totalLinks = Number(row?.c || 0);
                    totalClicks = Number(row?.clicks || 0);
                }
            } finally {
                db.close();
            }
        }
        sendJson(res, 200, {
            ok: true,
            appVersion: "3.2.6",
            hasAdmin: userCount > 0,
            loggedIn: Boolean(user),
            user: user ? { id: user.id, email: user.email, role: user.role } : null,
            totalLinks,
            totalClicks,
            domain: "acde.local"
        });
        return true;
    }

    const user = getAuthenticatedUser(req);
    if (!user) {
        sendJson(res, 401, { ok: false, error: "请先登录 Kutt 账号" });
        return true;
    }

    // 2. Global Traffic Insights Dashboard
    if (method === "GET" && pathname === "/api/dopame/insights") {
        const db = openReadDb();
        if (!db) {
            sendJson(res, 200, { ok: true, totalLinks: 0, totalClicks: 0, protectedCount: 0, expiringCount: 0, topLinks: [], browsers: [], os: [], referrers: [] });
            return true;
        }
        try {
            const summary = db.query(`
                SELECT
                    COUNT(*) AS totalLinks,
                    COALESCE(SUM(visit_count), 0) AS totalClicks,
                    SUM(CASE WHEN password IS NOT NULL AND password != '' THEN 1 ELSE 0 END) AS protectedCount,
                    SUM(CASE WHEN expire_in IS NOT NULL AND expire_in != '' THEN 1 ELSE 0 END) AS expiringCount
                FROM links
                WHERE user_id = ?
            `).get(user.id) as any;

            const topLinks = db.query(`
                SELECT uuid AS id, address, target, description, visit_count, (password IS NOT NULL AND password != '') AS hasPassword, created_at
                FROM links
                WHERE user_id = ?
                ORDER BY visit_count DESC, created_at DESC
                LIMIT 10
            `).all(user.id) as any[];

            const visitRows = db.query(`
                SELECT br_chrome, br_edge, br_firefox, br_ie, br_opera, br_other, br_safari,
                       os_android, os_ios, os_linux, os_macos, os_other, os_windows,
                       referrers, countries
                FROM visits
                WHERE user_id = ?
            `).all(user.id) as any[];

            const brTotals: Record<string, number> = { Chrome: 0, Edge: 0, Firefox: 0, Safari: 0, Opera: 0, IE: 0, Other: 0 };
            const osTotals: Record<string, number> = { macOS: 0, Linux: 0, Windows: 0, iOS: 0, Android: 0, Other: 0 };
            const refTotals: Record<string, number> = {};

            for (const v of visitRows) {
                brTotals.Chrome += Number(v.br_chrome || 0);
                brTotals.Edge += Number(v.br_edge || 0);
                brTotals.Firefox += Number(v.br_firefox || 0);
                brTotals.Safari += Number(v.br_safari || 0);
                brTotals.Opera += Number(v.br_opera || 0);
                brTotals.IE += Number(v.br_ie || 0);
                brTotals.Other += Number(v.br_other || 0);

                osTotals.macOS += Number(v.os_macos || 0);
                osTotals.Linux += Number(v.os_linux || 0);
                osTotals.Windows += Number(v.os_windows || 0);
                osTotals.iOS += Number(v.os_ios || 0);
                osTotals.Android += Number(v.os_android || 0);
                osTotals.Other += Number(v.os_other || 0);

                if (v.referrers) {
                    try {
                        const refs = typeof v.referrers === "string" ? JSON.parse(v.referrers) : v.referrers;
                        for (const [k, cnt] of Object.entries(refs || {})) {
                            refTotals[k] = (refTotals[k] || 0) + Number(cnt || 0);
                        }
                    } catch {}
                }
            }

            const toSortedList = (m: Record<string, number>) =>
                Object.entries(m)
                    .filter(([, value]) => value > 0)
                    .map(([name, value]) => ({ name, value }))
                    .sort((a, b) => b.value - a.value);

            sendJson(res, 200, {
                ok: true,
                totalLinks: Number(summary?.totalLinks || 0),
                totalClicks: Number(summary?.totalClicks || 0),
                protectedCount: Number(summary?.protectedCount || 0),
                expiringCount: Number(summary?.expiringCount || 0),
                topLinks: topLinks.map((l) => ({
                    ...l,
                    hasPassword: Boolean(l.hasPassword),
                    shortUrl: `http://acde.local/${l.address}`
                })),
                browsers: toSortedList(brTotals),
                os: toSortedList(osTotals),
                referrers: toSortedList(refTotals).slice(0, 10)
            });
        } finally {
            db.close();
        }
        return true;
    }

    // 3. Bulk Shortener (uses Kutt's own Knex DB & bcryptjs)
    if (method === "POST" && pathname === "/api/dopame/bulk-create") {
        const body = await readJsonBody(req);
        const items: Array<{ target: string; customurl?: string; description?: string; password?: string }> = Array.isArray(body.items) ? body.items : [];
        if (items.length === 0) {
            sendJson(res, 400, { ok: false, error: "请至少输入一条目标链接" });
            return true;
        }
        const genSlug = customAlphabet("abcdefghkmnpqrstuvwxyzABCDEFGHKLMNPQRSTUVWXYZ23456789", 6);
        const created: any[] = [];
        const failed: Array<{ target: string; error: string }> = [];

        for (const item of items.slice(0, 50)) {
            let target = String(item?.target || "").trim();
            if (!target) continue;
            if (!/^https?:\/\//i.test(target)) target = `https://${target}`;
            try {
                new URL(target);
            } catch {
                failed.push({ target, error: "无效的 URL 格式" });
                continue;
            }
            const slug = String(item?.customurl || "").trim() || genSlug();
            try {
                const exists = await knex("links").where({ address: slug, domain_id: null }).first();
                if (exists) {
                    failed.push({ target, error: `短链后缀 "${slug}" 已被占用` });
                    continue;
                }
                let hashedPassword: string | null = null;
                if (item?.password && String(item.password).trim()) {
                    const salt = await bcrypt.genSalt(10);
                    hashedPassword = await bcrypt.hash(String(item.password), salt);
                }
                const uuid = crypto.randomUUID();
                await knex("links").insert({
                    uuid,
                    address: slug,
                    target,
                    description: item?.description ? String(item.description).trim() : null,
                    password: hashedPassword,
                    user_id: user.id,
                    visit_count: 0
                });
                created.push({
                    id: uuid,
                    address: slug,
                    shortUrl: `http://acde.local/${slug}`,
                    target,
                    description: item?.description || ""
                });
            } catch (err: any) {
                failed.push({ target, error: String(err?.message || err) });
            }
        }
        sendJson(res, 200, { ok: true, createdCount: created.length, failedCount: failed.length, created, failed });
        return true;
    }

    // 4. Export All Links (CSV or JSON)
    if (method === "GET" && pathname === "/api/dopame/export") {
        const format = (url.searchParams.get("format") || "json").toLowerCase();
        const download = url.searchParams.get("download") === "1";
        const db = openReadDb();
        let rows: any[] = [];
        if (db) {
            try {
                rows = db.query(`
                    SELECT uuid AS id, address, target, description, visit_count,
                           (password IS NOT NULL AND password != '') AS passwordProtected,
                           expire_in, created_at
                    FROM links
                    WHERE user_id = ?
                    ORDER BY created_at DESC
                `).all(user.id) as any[];
            } finally {
                db.close();
            }
        }
        const normalized = rows.map((r) => ({
            id: r.id,
            shortUrl: `http://acde.local/${r.address}`,
            address: r.address,
            target: r.target,
            description: r.description || "",
            visitCount: Number(r.visit_count || 0),
            passwordProtected: Boolean(r.passwordProtected),
            expireIn: r.expire_in || "",
            createdAt: r.created_at || ""
        }));

        if (format === "csv") {
            const header = "id,short_url,address,target,description,visit_count,password_protected,expire_in,created_at";
            const lines = normalized.map((r) => [
                r.id, r.shortUrl, r.address, r.target, r.description, r.visitCount, r.passwordProtected, r.expireIn, r.createdAt
            ].map(escapeCsvCell).join(","));
            const csv = [header, ...lines].join("\n");
            if (download) {
                const buf = Buffer.from(csv, "utf8");
                res.writeHead(200, {
                    "Content-Type": "text/csv; charset=utf-8",
                    "Content-Disposition": 'attachment; filename="kutt-links-export.csv"',
                    "Content-Length": String(buf.length)
                });
                res.end(buf);
                return true;
            }
            sendJson(res, 200, { ok: true, format: "csv", count: normalized.length, csv });
            return true;
        }

        if (download) {
            const buf = Buffer.from(JSON.stringify(normalized, null, 2), "utf8");
            res.writeHead(200, {
                "Content-Type": "application/json; charset=utf-8",
                "Content-Disposition": 'attachment; filename="kutt-links-export.json"',
                "Content-Length": String(buf.length)
            });
            res.end(buf);
            return true;
        }
        sendJson(res, 200, { ok: true, format: "json", count: normalized.length, links: normalized });
        return true;
    }

    // 5. Link Health Checker & Redirect Tracer
    if (method === "POST" && pathname === "/api/dopame/health-check") {
        const body = await readJsonBody(req);
        const targetId = body.id ? String(body.id).trim() : "";
        const db = openReadDb();
        let rows: any[] = [];
        if (db) {
            try {
                if (targetId) {
                    const row = db.query("SELECT uuid AS id, address, target FROM links WHERE user_id = ? AND uuid = ?").get(user.id, targetId);
                    if (row) rows = [row];
                } else {
                    rows = db.query("SELECT uuid AS id, address, target FROM links WHERE user_id = ? ORDER BY created_at DESC LIMIT 20").all(user.id) as any[];
                }
            } finally {
                db.close();
            }
        }

        const results = await Promise.all(rows.map(async (r) => {
            const started = Date.now();
            // Handle local self-origin test targets cleanly
            let probeUrl = String(r.target || "");
            if (probeUrl.startsWith("http://acde.local/dopame-test-target")) {
                return {
                    id: r.id,
                    address: r.address,
                    target: r.target,
                    ok: true,
                    status: 200,
                    finalUrl: r.target,
                    latencyMs: 1
                };
            }
            try {
                const controller = new AbortController();
                const timer = setTimeout(() => controller.abort(), 5000);
                let resp: Response;
                try {
                    resp = await fetch(probeUrl, { method: "HEAD", redirect: "follow", signal: controller.signal });
                    if (resp.status === 405 || resp.status === 403) {
                        resp = await fetch(probeUrl, { method: "GET", redirect: "follow", signal: controller.signal });
                    }
                } finally {
                    clearTimeout(timer);
                }
                return {
                    id: r.id,
                    address: r.address,
                    target: r.target,
                    ok: resp.status >= 200 && resp.status < 400,
                    status: resp.status,
                    finalUrl: resp.url || r.target,
                    latencyMs: Date.now() - started
                };
            } catch (err: any) {
                return {
                    id: r.id,
                    address: r.address,
                    target: r.target,
                    ok: false,
                    status: 0,
                    finalUrl: r.target,
                    latencyMs: Date.now() - started,
                    error: String(err?.message || err)
                };
            }
        }));

        sendJson(res, 200, { ok: true, checkedCount: results.length, results });
        return true;
    }

    return false;
}

// ============================================================
// Patch http.createServer to wrap upstream Kutt Express cleanly
// ============================================================
const HEAD_POLYFILL = `<script>(function(){if(typeof window.XPathEvaluator==="undefined"){window.XPathEvaluator=function(){};window.XPathEvaluator.prototype.createExpression=function(){return{evaluate:function(root){var list=[];if(root&&typeof root.querySelectorAll==="function"){var all=root.querySelectorAll("*");for(var i=0;i<all.length;i++){var attrs=all[i].attributes;if(!attrs)continue;for(var j=0;j<attrs.length;j++){var n=attrs[j].name;if(n.indexOf("hx-on:")===0||n.indexOf("data-hx-on:")===0||n.indexOf("hx-on-")===0||n.indexOf("data-hx-on-")===0){list.push(all[i]);break;}}}}var idx=0;return{iterateNext:function(){return idx<list.length?list[idx++]:null;}};}};};}})();</script>`;
const BRIDGE_INJECT = `<link rel="stylesheet" href="/dopame-bridge.css"><script type="module" src="/dopame-bridge.js"></script>`;
const origCreateServer = http.createServer.bind(http);

(http as any).createServer = function patchedCreateServer(optionsOrListener: any, maybeListener?: any) {
    const hasOptions = typeof optionsOrListener !== "function";
    const listener: http.RequestListener | undefined = hasOptions ? maybeListener : optionsOrListener;

    const wrappedListener: http.RequestListener = (req, res) => {
        // AF_UNIX loopback fallback for req.ip / express-rate-limit
        if (req.socket && !req.socket.remoteAddress) {
            try {
                Object.defineProperty(req.socket, "remoteAddress", { value: "127.0.0.1", configurable: true });
            } catch {}
        }
        // Provide a standard User-Agent fallback when libacde omits it so express-useragent never throws
        if (!req.headers["user-agent"]) {
            req.headers["user-agent"] = "Mozilla/5.0 (X11; Linux x86_64) DopameOS/1.2 Chrome/130.0.0.0";
        }

        const urlStr = req.url || "/";
        const pathname = urlStr.split("?")[0];

        // On first launch (0 users in DB), direct "/" and "/login" straight to Kutt's native /create-admin page
        if (req.method === "GET" && (pathname === "/" || pathname === "/login") && getUserCount() === 0) {
            res.writeHead(302, { Location: "/create-admin" });
            res.end();
            return;
        }

        // Intercept Dopame helper & enhancement routes
        if (pathname.startsWith("/api/dopame/") || pathname === "/dopame-test-target") {
            handleDopameApi(req, res).catch((err) => {
                console.error("[kutt-dopame] api error:", err);
                if (!res.headersSent) {
                    sendJson(res, 500, { ok: false, error: String(err?.message || err) });
                }
            });
            return;
        }

        // Inject dopame-bridge into full HTML document responses (never touching HTMX partials without </body>)
        const isHtmxPartial = req.headers["hx-request"] === "true";
        if (req.method === "GET" && !isHtmxPartial && !pathname.startsWith("/api/")) {
            const origWriteHead = res.writeHead.bind(res);
            const origWrite = res.write.bind(res);
            const origEnd = res.end.bind(res);
            let capturedStatus = 200;
            const chunks: Buffer[] = [];
            let isHtml = false;

            const checkHtml = () => String(res.getHeader("content-type") || "").includes("text/html");

            (res as any).writeHead = function (statusCode: number, statusMessageOrHeaders?: any, maybeHeaders?: any) {
                capturedStatus = statusCode;
                const hdrs = typeof statusMessageOrHeaders === "object" ? statusMessageOrHeaders : maybeHeaders;
                if (hdrs) {
                    for (const [k, v] of Object.entries(hdrs)) {
                        res.setHeader(k, v as any);
                    }
                }
                isHtml = statusCode >= 200 && statusCode < 300 && checkHtml();
                if (!isHtml) return origWriteHead(statusCode, res.getHeaders() as any);
                return res;
            };

            (res as any).write = function (chunk: any, encoding?: any, cb?: any) {
                if (!isHtml) isHtml = capturedStatus >= 200 && capturedStatus < 300 && checkHtml();
                if (!isHtml) return origWrite(chunk, encoding, cb);
                if (chunk) {
                    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, typeof encoding === "string" ? encoding as BufferEncoding : "utf8"));
                }
                if (typeof encoding === "function") encoding();
                else if (typeof cb === "function") cb();
                return true;
            };

            (res as any).end = function (chunk?: any, encoding?: any, cb?: any) {
                if (!isHtml) isHtml = capturedStatus >= 200 && capturedStatus < 300 && checkHtml();
                if (!isHtml) return origEnd(chunk, encoding, cb);
                if (chunk && typeof chunk !== "function") {
                    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, typeof encoding === "string" ? encoding as BufferEncoding : "utf8"));
                }
                let html = Buffer.concat(chunks).toString("utf8");
                if (html.includes("</head>") && !html.includes("XPathEvaluator")) {
                    html = html.replace("</head>", `${HEAD_POLYFILL}</head>`);
                }
                if (html.includes("</body>") && !html.includes("/dopame-bridge.js")) {
                    html = html.replace("</body>", `${BRIDGE_INJECT}</body>`);
                }
                const outBuf = Buffer.from(html, "utf8");
                res.removeHeader("content-length");
                res.setHeader("content-length", String(outBuf.length));
                origWriteHead(capturedStatus, res.getHeaders() as any);
                return origEnd(outBuf, typeof chunk === "function" ? chunk : (typeof encoding === "function" ? encoding : cb));
            };
        }

        if (listener) {
            return listener(req, res);
        }
    };

    if (hasOptions) {
        return origCreateServer(optionsOrListener, wrappedListener);
    }
    return origCreateServer(wrappedListener);
};

// Step 2: Boot 100% original upstream Kutt v3.2.6 server
require(path.join(KUTT_DIR, "server/server.js"));
