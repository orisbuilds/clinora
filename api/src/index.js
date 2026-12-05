/**
 * Clinora — API (Cloudflare Worker)
 * -------------------------------------------------------------
 * Feedback + review routing for med spas and aesthetic clinics.
 * Started from the live Chairside Worker (orisbuilds/reputation-watch), then changed:
 *   - clients log in with email + password (stored only as a PBKDF2 hash), not an access key
 *   - logins create 30-day sessions (only a hash of the session token is stored)
 *   - admin endpoints to add / list / pause / reset password / change plan / remove clients
 *   - a welcome email (login details + QR code) is sent when a client is added
 *   - complaint alert emails no longer contain what the client wrote ("log in to view")
 *
 * Storage : Cloudflare D1 (SQLite)   -> binding env.DB
 * Email   : Resend                   -> secret env.RESEND_API_KEY
 * Secrets : env.ADMIN_TOKEN          -> the admin code typed on admin.html
 * Vars    : env.FROM_EMAIL           -> e.g. "Clinora <alerts@trychairside.com>"
 *           env.SITE_URL             -> e.g. "https://clinora.trychairside.com"
 *
 * Endpoints
 *   Public
 *     GET  /api/health
 *     GET  /api/practice?slug=            spa name, provider, Google link (never email/password data)
 *     POST /api/track     {slug, action}  action = scan | happy | unhappy
 *     POST /api/complaint {slug, message, name?, contact?}
 *     POST /api/login     {email, password} -> {token, client}
 *     GET  /api/qr.svg?slug=              the spa's QR code (it only encodes the public scan link)
 *   Client (Authorization: Bearer <session token>)
 *     GET  /api/me                        the logged-in spa's profile
 *     POST /api/logout
 *     POST /api/password  {current, next}
 *     GET  /api/stats  |  /api/timeseries?days=  |  /api/complaints
 *     POST /api/complaints/:id/status {status, note?}  new | contacted | resolved | unresolved
 *     PUT  /api/profile   {provider_name?, email?, google_url?}
 *   Admin (Authorization: Bearer <ADMIN_TOKEN>)
 *     GET    /api/admin/clients
 *     POST   /api/admin/clients                       {spa_name, email, google_url?, provider_name?, plan?, slug?}
 *     POST   /api/admin/clients/:slug/status          {active: true|false}
 *     POST   /api/admin/clients/:slug/reset-password
 *     POST   /api/admin/clients/:slug/plan            {plan}
 *     DELETE /api/admin/clients/:slug                 {confirm: "<exact spa name>"}
 */

import qrcode from "./qrcode.js";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400",
};

const PLANS = ["standard", "annual"];      // standard = $299/mo + $300 setup · annual = $2,990/yr
const PILOT_DAYS = 30;                       // every spa starts with a free 30-day pilot
const SESSION_DAYS = 30;
// PBKDF2 strength. Generated passwords are long and random, so this mainly protects
// passwords clients choose themselves. Kept moderate so login fits the free plan's CPU limit.
const PBKDF2_ITER = 20000;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...CORS },
  });
}

function bearer(request) {
  const h = request.headers.get("Authorization") || "";
  return h.startsWith("Bearer ") ? h.slice(7).trim() : "";
}

function slugify(s) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])
  );
}

const siteUrl = (env) => (env.SITE_URL || "https://clinora.trychairside.com").replace(/\/+$/, "");
const scanUrl = (env, slug) => `${siteUrl(env)}/scan.html?p=${encodeURIComponent(slug)}`;

// ---------- crypto helpers ----------
function b64(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)));
}
function randomBytes(n) {
  const a = new Uint8Array(n);
  crypto.getRandomValues(a);
  return a;
}
function newToken(bytes = 32) {
  return b64(randomBytes(bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
// Easy-to-read password, e.g. "Kp7m-Xw4r-Ta9z" (no 0/O, 1/l/I)
function newPassword() {
  const abc = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const r = randomBytes(12);
  let s = "";
  for (let i = 0; i < 12; i++) {
    s += abc[r[i] % abc.length];
    if (i === 3 || i === 7) s += "-";
  }
  return s;
}
async function sha256(text) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
async function pbkdf2(password, saltB64, iter) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const salt = Uint8Array.from(atob(saltB64), (c) => c.charCodeAt(0));
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: iter }, key, 256);
  return b64(bits);
}
async function hashPassword(password) {
  const salt = b64(randomBytes(16));
  const hash = await pbkdf2(password, salt, PBKDF2_ITER);
  return { password_hash: `pbkdf2-sha256$${PBKDF2_ITER}$${hash}`, password_salt: salt };
}
function sameString(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
async function checkPassword(password, row) {
  const parts = String(row.password_hash || "").split("$");
  if (parts.length !== 3) return false;
  const iter = parseInt(parts[1], 10);
  const got = await pbkdf2(password, row.password_salt, iter);
  return sameString(got, parts[2]);
}

// ---------- sessions ----------
async function createSession(env, slug) {
  const token = newToken(32);
  await env.DB.prepare(
    "INSERT INTO sessions (token_hash, slug, expires_at) VALUES (?, ?, datetime('now', ?))"
  ).bind(await sha256(token), slug, `+${SESSION_DAYS} days`).run();
  return token;
}
async function endSessions(env, slug) {
  await env.DB.prepare("DELETE FROM sessions WHERE slug = ?").bind(slug).run();
}
// Resolve the logged-in client from the bearer session token
async function authClient(env, request) {
  const token = bearer(request);
  if (!token) return { error: json({ error: "Please log in." }, 401) };
  const row = await env.DB.prepare(
    "SELECT c.* FROM sessions s JOIN clients c ON c.slug = s.slug " +
    "WHERE s.token_hash = ? AND s.expires_at > datetime('now')"
  ).bind(await sha256(token)).first();
  if (!row) return { error: json({ error: "Your session has ended. Please log in again." }, 401) };
  if (row.active === 0) return { error: json({ error: "This account is paused. Please contact Clinora." }, 403) };
  return { client: row, token };
}
function isAdmin(env, request) {
  const t = bearer(request);
  return !!env.ADMIN_TOKEN && t.length > 0 && sameString(t, env.ADMIN_TOKEN);
}

// ---------- QR ----------
function qrFor(env, slug) {
  const q = qrcode(0, "M");
  q.addData(scanUrl(env, slug));
  q.make();
  return q;
}
// QR drawn as an HTML table, so it shows in email without an attachment or image host.
function qrEmailTable(env, slug, cell = 5) {
  const q = qrFor(env, slug);
  const n = q.getModuleCount();
  const quiet = 4;
  const size = n + quiet * 2;
  let rows = "";
  for (let r = 0; r < size; r++) {
    let tds = "";
    let c = 0;
    while (c < size) {
      const dark = (x, y) => x >= quiet && y >= quiet && x < quiet + n && y < quiet + n && q.isDark(y - quiet, x - quiet);
      const d = dark(c, r);
      let span = 1;
      while (c + span < size && dark(c + span, r) === d) span++;
      tds += `<td colspan="${span}" width="${cell * span}" height="${cell}" bgcolor="${d ? "#1f1418" : "#ffffff"}"></td>`;
      c += span;
    }
    rows += `<tr>${tds}</tr>`;
  }
  return `<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;table-layout:fixed">${rows}</table>`;
}

// ---------- email ----------
const ROSE = "#b4475f";

async function sendEmail(env, to, subject, html) {
  if (!env.RESEND_API_KEY) return { skipped: "no RESEND_API_KEY set" };
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env.FROM_EMAIL || "Clinora <onboarding@resend.dev>", to: [to], subject, html }),
  });
  if (!res.ok) return { error: `resend ${res.status}: ${await res.text()}` };
  return { ok: true };
}

function shell(title, inner) {
  return `
  <div style="font-family:system-ui,-apple-system,Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#2a1d21">
    <div style="background:${ROSE};color:#fff;padding:18px 22px;border-radius:12px 12px 0 0">
      <div style="font-size:12px;letter-spacing:1px;text-transform:uppercase;opacity:.85">Clinora</div>
      <div style="font-size:18px;font-weight:600;margin-top:4px">${title}</div>
    </div>
    <div style="border:1px solid #efe3e6;border-top:none;border-radius:0 0 12px 12px;padding:22px">${inner}</div>
    <p style="color:#a8999d;font-size:11px;text-align:center;margin:14px 0 0">Clinora · client feedback for med spas and aesthetic clinics</p>
  </div>`;
}

async function sendComplaintEmail(env, client) {
  const dash = `${siteUrl(env)}/dashboard.html`;
  const html = shell("New private feedback", `
    <p style="margin:0 0 14px">A client at <strong>${esc(client.spa_name)}</strong> left private feedback.</p>
    <p style="margin:0 0 16px">Log in to read it and reply. A quick, personal reply within 24 hours is what turns an unhappy visit around.</p>
    <p style="margin:0"><a href="${esc(dash)}" style="background:${ROSE};color:#fff;text-decoration:none;padding:10px 16px;border-radius:8px;font-weight:600;font-size:14px">Open your dashboard</a></p>`);
  return sendEmail(env, client.email, `New private feedback for ${client.spa_name}`, html);
}

async function sendWelcomeEmail(env, client, password, isReset) {
  const dash = `${siteUrl(env)}/dashboard.html`;
  const title = isReset ? "Your new Clinora password" : `Welcome to Clinora, ${esc(client.spa_name)}`;
  const intro = isReset
    ? "Here is your new password. Your old password no longer works."
    : "Your Clinora account is live. Here's everything you need:";
  const html = shell(title, `
    <p style="margin:0 0 14px">Hi ${esc(client.spa_name)} team,</p>
    <p style="margin:0 0 14px">${intro}</p>
    <table style="font-size:14px;border-collapse:collapse;margin:0 0 16px">
      <tr><td style="color:#8f7f84;padding:3px 14px 3px 0">Log in</td><td><a href="${esc(dash)}" style="color:${ROSE}">${esc(dash.replace(/^https?:\/\//, ""))}</a></td></tr>
      <tr><td style="color:#8f7f84;padding:3px 14px 3px 0">Email</td><td>${esc(client.email)}</td></tr>
      <tr><td style="color:#8f7f84;padding:3px 14px 3px 0">Password</td><td style="font-family:ui-monospace,Menlo,monospace;font-size:15px;font-weight:600">${esc(password)}</td></tr>
    </table>
    ${isReset ? "" : `
    <p style="margin:0 0 10px"><strong>Your QR code</strong> — print it for your front desk, or download a print-ready copy from your dashboard:</p>
    <div style="margin:0 0 16px">${qrEmailTable(env, client.slug)}</div>
    <p style="margin:0 0 14px"><strong>How it works:</strong> clients scan after their treatment. Happy clients go straight to your Google review page; anyone unhappy can tell you privately first, so you can make it right.</p>
    <p style="margin:0 0 14px">Your first ${PILOT_DAYS} days are a free pilot.</p>`}
    <p style="margin:0">You can change your password in Settings after you log in. Questions? Just reply to this email.</p>
    <p style="margin:14px 0 0">— Clinora</p>`);
  return sendEmail(env, client.email, isReset ? "Your new Clinora password" : `Welcome to Clinora, ${client.spa_name}`, html);
}

// ---------- worker ----------
export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { headers: CORS });

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "");
    let body = {};
    if (["POST", "PUT", "DELETE"].includes(request.method)) {
      try { body = await request.json(); } catch { body = {}; }
    }

    try {
      // ================= public =================
      if (path === "/api/health") return json({ ok: true, service: "clinora" });

      if (path === "/api/track" && request.method === "POST") {
        const slug = slugify(body.slug);
        const action = String(body.action || "");
        if (!slug || !["scan", "happy", "unhappy"].includes(action)) return json({ error: "bad request" }, 400);
        const c = await env.DB.prepare("SELECT active FROM clients WHERE slug = ?").bind(slug).first();
        if (!c || c.active === 0) return json({ error: "unknown spa" }, 404);
        await env.DB.prepare("INSERT INTO events (slug, action) VALUES (?, ?)").bind(slug, action).run();
        return json({ ok: true });
      }

      if (path === "/api/complaint" && request.method === "POST") {
        const slug = slugify(body.slug);
        const message = String(body.message || "").trim();
        if (!slug || !message) return json({ error: "slug and message required" }, 400);
        const client = await env.DB.prepare("SELECT * FROM clients WHERE slug = ?").bind(slug).first();
        if (!client) return json({ error: "unknown spa" }, 404);
        if (client.active === 0) return json({ error: "paused" }, 403);
        const name = (body.name || "").toString().slice(0, 120) || null;
        const contact = (body.contact || "").toString().slice(0, 200) || null;
        await env.DB.prepare(
          "INSERT INTO complaints (slug, message, name, contact) VALUES (?, ?, ?, ?)"
        ).bind(slug, message.slice(0, 4000), name, contact).run();
        await env.DB.prepare("INSERT INTO events (slug, action) VALUES (?, 'unhappy')").bind(slug).run();
        const mail = await sendComplaintEmail(env, client);
        return json({ ok: true, emailed: mail.ok === true });
      }

      if (path === "/api/practice" && request.method === "GET") {
        const slug = slugify(url.searchParams.get("slug"));
        if (!slug) return json({ error: "missing slug" }, 400);
        const row = await env.DB.prepare("SELECT slug, spa_name, provider_name, google_url, active FROM clients WHERE slug = ?").bind(slug).first();
        if (!row || row.active === 0) return json({ error: "unknown spa" }, 404);
        return json({ slug: row.slug, spa_name: row.spa_name, provider_name: row.provider_name, google_url: row.google_url });
      }

      if (path === "/api/qr.svg" && request.method === "GET") {
        const slug = slugify(url.searchParams.get("slug"));
        const row = slug && await env.DB.prepare("SELECT slug FROM clients WHERE slug = ?").bind(slug).first();
        if (!row) return json({ error: "unknown spa" }, 404);
        const svg = qrFor(env, slug).createSvgTag({ cellSize: 10, margin: 40, scalable: true });
        return new Response(svg, {
          headers: { "Content-Type": "image/svg+xml", "Content-Disposition": `inline; filename="clinora-qr-${slug}.svg"`, ...CORS },
        });
      }

      if (path === "/api/login" && request.method === "POST") {
        const email = String(body.email || "").trim().toLowerCase();
        const password = String(body.password || "");
        const generic = json({ error: "Incorrect email or password." }, 401);
        if (!email || !password) return generic;
        const row = await env.DB.prepare("SELECT * FROM clients WHERE lower(email) = ?").bind(email).first();
        if (!row) return generic;
        if (!(await checkPassword(password, row))) return generic;
        if (row.active === 0) return json({ error: "This account is paused. Please contact Clinora." }, 403);
        const token = await createSession(env, row.slug);
        // tidy up expired sessions now and then
        await env.DB.prepare("DELETE FROM sessions WHERE expires_at <= datetime('now')").run();
        return json({
          ok: true, token,
          client: { slug: row.slug, spa_name: row.spa_name, provider_name: row.provider_name, email: row.email, google_url: row.google_url },
        });
      }

      // ================= client (logged in) =================
      if (path === "/api/logout" && request.method === "POST") {
        const t = bearer(request);
        if (t) await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256(t)).run();
        return json({ ok: true });
      }

      if (path === "/api/me" && request.method === "GET") {
        const a = await authClient(env, request);
        if (a.error) return a.error;
        const c = a.client;
        return json({ client: { slug: c.slug, spa_name: c.spa_name, provider_name: c.provider_name, email: c.email, google_url: c.google_url } });
      }

      if (path === "/api/password" && request.method === "POST") {
        const a = await authClient(env, request);
        if (a.error) return a.error;
        const current = String(body.current || "");
        const next = String(body.next || "");
        if (!(await checkPassword(current, a.client))) return json({ error: "Your current password is incorrect." }, 400);
        if (next.length < 10) return json({ error: "Your new password needs at least 10 characters." }, 400);
        const h = await hashPassword(next);
        const keep = await sha256(a.token);
        await env.DB.batch([
          env.DB.prepare("UPDATE clients SET password_hash = ?, password_salt = ? WHERE slug = ?").bind(h.password_hash, h.password_salt, a.client.slug),
          env.DB.prepare("DELETE FROM sessions WHERE slug = ? AND token_hash != ?").bind(a.client.slug, keep),
        ]);
        return json({ ok: true });
      }

      if (path === "/api/stats" && request.method === "GET") {
        const a = await authClient(env, request);
        if (a.error) return a.error;
        const slug = a.client.slug;
        const rows = await env.DB.prepare("SELECT action, COUNT(*) AS n FROM events WHERE slug = ? GROUP BY action").bind(slug).all();
        const counts = { scan: 0, happy: 0, unhappy: 0 };
        for (const r of rows.results || []) counts[r.action] = r.n;
        const comp = await env.DB.prepare("SELECT COUNT(*) AS n FROM complaints WHERE slug = ?").bind(slug).first();
        const rec = await env.DB.prepare(
          "SELECT status, COUNT(*) AS n FROM complaints WHERE slug = ? AND created_at >= datetime('now','-30 days') GROUP BY status"
        ).bind(slug).all();
        const r = { new: 0, contacted: 0, resolved: 0, unresolved: 0 };
        for (const x of rec.results || []) if (x.status in r) r[x.status] = x.n;
        const total30 = r.new + r.contacted + r.resolved + r.unresolved;
        return json({
          scans: counts.scan, happy: counts.happy, unhappy: counts.unhappy, complaints: comp ? comp.n : 0,
          recovery: { ...r, open: r.new + r.contacted, total: total30, rate: total30 ? Math.round(r.resolved / total30 * 100) : null },
        });
      }

      if (path === "/api/timeseries" && request.method === "GET") {
        const a = await authClient(env, request);
        if (a.error) return a.error;
        const slug = a.client.slug;
        let days = parseInt(url.searchParams.get("days") || "30", 10);
        if (!Number.isFinite(days) || days < 7) days = 30;
        if (days > 180) days = 180;
        const rows = await env.DB.prepare(
          "SELECT substr(created_at,1,10) AS day, action, COUNT(*) AS n " +
          "FROM events WHERE slug = ? AND action IN ('happy','unhappy') " +
          "AND created_at >= datetime('now', ?) GROUP BY day, action"
        ).bind(slug, `-${days} days`).all();
        const byDay = {};
        for (const r of rows.results || []) {
          byDay[r.day] = byDay[r.day] || { happy: 0, unhappy: 0 };
          byDay[r.day][r.action] = r.n;
        }
        const series = [];
        const today = new Date();
        for (let i = days - 1; i >= 0; i--) {
          const key = new Date(today.getTime() - i * 86400000).toISOString().slice(0, 10);
          const v = byDay[key] || { happy: 0, unhappy: 0 };
          series.push({ day: key, happy: v.happy || 0, unhappy: v.unhappy || 0 });
        }
        return json({ days, series });
      }

      if (path === "/api/complaints" && request.method === "GET") {
        const a = await authClient(env, request);
        if (a.error) return a.error;
        const rows = await env.DB.prepare(
          "SELECT id, message, name, contact, status, contacted_at, resolved_at, resolution_note, created_at FROM complaints WHERE slug = ? ORDER BY id DESC LIMIT 200"
        ).bind(a.client.slug).all();
        return json({ complaints: rows.results || [] });
      }

      const cm = path.match(/^\/api\/complaints\/(\d+)\/status$/);
      if (cm && request.method === "POST") {
        const a = await authClient(env, request);
        if (a.error) return a.error;
        const id = parseInt(cm[1], 10);
        const status = String(body.status || "");
        if (!["new", "contacted", "resolved", "unresolved"].includes(status)) return json({ error: "Unknown status" }, 400);
        const row = await env.DB.prepare("SELECT id, contacted_at FROM complaints WHERE id = ? AND slug = ?").bind(id, a.client.slug).first();
        if (!row) return json({ error: "Not found" }, 404);
        const note = body.note != null ? String(body.note).slice(0, 1000) : null;
        await env.DB.prepare(
          "UPDATE complaints SET status = ?, " +
          "contacted_at = CASE WHEN ? IN ('contacted','resolved','unresolved') THEN COALESCE(contacted_at, datetime('now')) ELSE contacted_at END, " +
          "resolved_at = CASE WHEN ? IN ('resolved','unresolved') THEN datetime('now') ELSE NULL END, " +
          "resolution_note = COALESCE(?, resolution_note) WHERE id = ? AND slug = ?"
        ).bind(status, status, status, note, id, a.client.slug).run();
        return json({ ok: true, id, status });
      }

      if (path === "/api/profile" && request.method === "PUT") {
        const a = await authClient(env, request);
        if (a.error) return a.error;
        const c = a.client;
        const provider = body.provider_name != null ? String(body.provider_name).slice(0, 160) : c.provider_name;
        const email = body.email != null ? String(body.email).trim().slice(0, 200) : c.email;
        const google = body.google_url != null ? String(body.google_url).slice(0, 500) : c.google_url;
        if (!email) return json({ error: "email required" }, 400);
        const taken = await env.DB.prepare("SELECT slug FROM clients WHERE lower(email) = ? AND slug != ?").bind(email.toLowerCase(), c.slug).first();
        if (taken) return json({ error: "That email is already used by another account." }, 409);
        await env.DB.prepare("UPDATE clients SET provider_name = ?, email = ?, google_url = ? WHERE slug = ?").bind(provider, email, google, c.slug).run();
        return json({ ok: true });
      }

      // ================= admin =================
      if (path.startsWith("/api/admin/")) {
        if (!isAdmin(env, request)) return json({ error: "Wrong code" }, 401);

        if (path === "/api/admin/clients" && request.method === "GET") {
          const rows = await env.DB.prepare(
            "SELECT c.slug, c.spa_name, c.provider_name, c.email, c.google_url, c.plan, c.active, c.pilot_ends, c.created_at, " +
            "(SELECT COUNT(*) FROM events e WHERE e.slug = c.slug AND e.action = 'scan'  AND e.created_at >= datetime('now','-30 days')) AS scans_30d, " +
            "(SELECT COUNT(*) FROM events e WHERE e.slug = c.slug AND e.action = 'happy' AND e.created_at >= datetime('now','-30 days')) AS happy_30d, " +
            "(SELECT COUNT(*) FROM complaints k WHERE k.slug = c.slug AND k.created_at >= datetime('now','-30 days')) AS complaints_30d " +
            "FROM clients c ORDER BY c.created_at DESC"
          ).all();
          return json({ clients: rows.results || [], site_url: siteUrl(env) });
        }

        if (path === "/api/admin/clients" && request.method === "POST") {
          const spa = String(body.spa_name || "").trim();
          const email = String(body.email || "").trim();
          if (!spa || !email) return json({ error: "Spa name and login email are required." }, 400);
          const slug = slugify(body.slug || spa);
          if (!slug) return json({ error: "Could not make a scan-link code from that name." }, 400);
          const plan = String(body.plan || "standard").toLowerCase();
          if (!PLANS.includes(plan)) return json({ error: `Plan must be one of: ${PLANS.join(", ")}` }, 400);
          if (await env.DB.prepare("SELECT slug FROM clients WHERE slug = ?").bind(slug).first())
            return json({ error: `The code '${slug}' is already taken. Pick another.` }, 409);
          if (await env.DB.prepare("SELECT slug FROM clients WHERE lower(email) = ?").bind(email.toLowerCase()).first())
            return json({ error: "That email already has a Clinora account." }, 409);
          const password = newPassword();
          const h = await hashPassword(password);
          await env.DB.prepare(
            "INSERT INTO clients (slug, spa_name, provider_name, email, google_url, password_hash, password_salt, plan, pilot_ends) " +
            "VALUES (?,?,?,?,?,?,?,?, date('now', ?))"
          ).bind(slug, spa, body.provider_name || null, email, body.google_url || null, h.password_hash, h.password_salt, plan, `+${PILOT_DAYS} days`).run();
          const client = { slug, spa_name: spa, email };
          const mail = await sendWelcomeEmail(env, client, password, false);
          return json({ ok: true, slug, password, scan_url: scanUrl(env, slug), qr_url: `${url.origin}/api/qr.svg?slug=${slug}`, emailed: mail.ok === true, mail });
        }

        const m = path.match(/^\/api\/admin\/clients\/([a-z0-9-]+)(?:\/(status|reset-password|plan))?$/);
        if (m) {
          const slug = m[1];
          const action = m[2];
          const row = await env.DB.prepare("SELECT * FROM clients WHERE slug = ?").bind(slug).first();
          if (!row) return json({ error: "Unknown spa" }, 404);

          if (action === "status" && request.method === "POST") {
            const active = body.active ? 1 : 0;
            await env.DB.prepare("UPDATE clients SET active = ? WHERE slug = ?").bind(active, slug).run();
            if (!active) await endSessions(env, slug);
            return json({ ok: true, slug, active });
          }

          if (action === "reset-password" && request.method === "POST") {
            const password = newPassword();
            const h = await hashPassword(password);
            await env.DB.prepare("UPDATE clients SET password_hash = ?, password_salt = ? WHERE slug = ?").bind(h.password_hash, h.password_salt, slug).run();
            await endSessions(env, slug);
            const mail = await sendWelcomeEmail(env, row, password, true);
            return json({ ok: true, slug, password, emailed: mail.ok === true, mail });
          }

          if (action === "plan" && request.method === "POST") {
            const plan = String(body.plan || "").toLowerCase();
            if (!PLANS.includes(plan)) return json({ error: `Plan must be one of: ${PLANS.join(", ")}` }, 400);
            await env.DB.prepare("UPDATE clients SET plan = ? WHERE slug = ?").bind(plan, slug).run();
            return json({ ok: true, slug, plan });
          }

          if (!action && request.method === "DELETE") {
            if (String(body.confirm || "").trim() !== row.spa_name)
              return json({ error: "The name you typed doesn't match this spa exactly." }, 400);
            await env.DB.batch([
              env.DB.prepare("DELETE FROM events WHERE slug = ?").bind(slug),
              env.DB.prepare("DELETE FROM complaints WHERE slug = ?").bind(slug),
              env.DB.prepare("DELETE FROM sessions WHERE slug = ?").bind(slug),
              env.DB.prepare("DELETE FROM clients WHERE slug = ?").bind(slug),
            ]);
            return json({ ok: true, removed: slug });
          }
        }
        return json({ error: "not found", path }, 404);
      }

      return json({ error: "not found", path }, 404);
    } catch (err) {
      return json({ error: "server error", detail: String((err && err.message) || err) }, 500);
    }
  },
};
