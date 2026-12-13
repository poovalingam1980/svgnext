// ============================================================================
// Cloudflare Worker + Static Assets — cg.ceosvg.in (v4.46)
// Handles /api/auth, /api/bookmarks, /api/admin-export backed by Cloudflare D1 (DB)
// Serves all static portal files from ./public via env.ASSETS
// ============================================================================

const enc = new TextEncoder();
const dec = new TextDecoder();
const MOBILE_RE = /^[6-9]\d{9}$/;
const PIN_RE = /^\d{4}$/;

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

function generateSaltHex(len = 16) {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function hashPin(pin, saltHex) {
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(String(pin)),
    { name: "PBKDF2" },
    false,
    ["deriveBits"]
  );
  const derived = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: enc.encode(String(saltHex)), iterations: 100000, hash: "SHA-256" },
    keyMaterial,
    256
  );
  return Array.from(new Uint8Array(derived), (b) => b.toString(16).padStart(2, "0")).join("");
}

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function toBase64Url(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str) {
  const pad = str.length % 4 === 0 ? "" : "=".repeat(4 - (str.length % 4));
  const bin = atob(str.replace(/-/g, "+").replace(/_/g, "/") + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function hmacSign(dataStr, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(dataStr));
  return toBase64Url(new Uint8Array(sig));
}

async function createSessionToken(payload, secret) {
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30;
  const body = toBase64Url(enc.encode(JSON.stringify({ ...payload, exp })));
  const sig = await hmacSign(body, secret);
  return `${body}.${sig}`;
}

async function verifySessionToken(token, secret) {
  if (!token || typeof token !== "string" || !token.includes(".")) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expectedSig = await hmacSign(body, secret);
  if (!safeEqual(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(dec.decode(fromBase64Url(body)));
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function getBearerToken(request) {
  const auth = request.headers.get("Authorization") || "";
  return auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
}

function detectDeviceType(request) {
  const ua = (request.headers.get("User-Agent") || "").toLowerCase();
  return /mobile|android|iphone|ipad|ipod/.test(ua) ? "mobile" : "desktop";
}

function csvEscape(val) {
  const s = val == null ? "" : String(val);
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

async function handleAuth(request, env) {
  if (!env.DB) return jsonResponse({ ok: false, error: "D1 database (DB) is not bound yet." }, 503);
  const secret = env.AUTH_SECRET || "ceosvg-fallback-change-in-cloudflare-env";

  if (request.method === "GET") {
    const session = await verifySessionToken(getBearerToken(request), secret);
    if (!session || !session.student_id) return jsonResponse({ ok: false, error: "Invalid or expired session." }, 401);
    const student = await env.DB.prepare(
      "SELECT id, mobile, name, class_group, login_count, last_login_at FROM students WHERE id = ?"
    ).bind(session.student_id).first();
    if (!student) return jsonResponse({ ok: false, error: "Account not found." }, 404);
    const bm = await env.DB.prepare(
      "SELECT page_url, course_title, category, saved_at FROM bookmarks WHERE student_id = ? ORDER BY saved_at DESC"
    ).bind(student.id).all();
    return jsonResponse({ ok: true, student, bookmarks: bm.results || [] });
  }

  if (request.method === "POST") {
    let body;
    try { body = await request.json(); } catch { return jsonResponse({ ok: false, error: "Invalid JSON payload." }, 400); }
    const action = String(body.action || "").trim().toLowerCase();
    const mobile = String(body.mobile || "").replace(/\D/g, "");
    const pin = String(body.pin || "").trim();
    const device = detectDeviceType(request);

    if (!MOBILE_RE.test(mobile)) {
      return jsonResponse({ ok: false, error: "சரியான 10-இலக்க அலைபேசி எண்ணை உள்ளிடவும் (Valid 10-digit mobile required)." }, 400);
    }
    if (!PIN_RE.test(pin)) {
      return jsonResponse({ ok: false, error: "4-இலக்க எண் PIN உள்ளிடவும் (4-digit numeric PIN required)." }, 400);
    }

    if (action === "register") {
      const name = String(body.name || "").trim().slice(0, 80);
      const classGroup = String(body.class_group || "").trim().slice(0, 60);
      if (name.length < 2) return jsonResponse({ ok: false, error: "மாணவர் பெயரை உள்ளிடவும் (Enter student name)." }, 400);

      const existing = await env.DB.prepare("SELECT id FROM students WHERE mobile = ?").bind(mobile).first();
      if (existing) {
        return jsonResponse({ ok: false, error: "இந்த அலைபேசி எண் ஏற்கனவே பதிவு செய்யப்பட்டுள்ளது. 'உள்நுழைவு' (Login) பயன்படுத்தவும்." }, 409);
      }

      const salt = generateSaltHex(16);
      const pinHash = await hashPin(pin, salt);
      const res = await env.DB.prepare(
        "INSERT INTO students (mobile, name, class_group, pin_hash, pin_salt) VALUES (?, ?, ?, ?, ?)"
      ).bind(mobile, name, classGroup, pinHash, salt).run();
      const studentId = res.meta.last_row_id;

      await env.DB.prepare(
        "INSERT INTO login_logs (student_id, device_type, action) VALUES (?, ?, 'register')"
      ).bind(studentId, device).run();

      const token = await createSessionToken({ student_id: studentId, mobile }, secret);
      return jsonResponse({
        ok: true,
        token,
        student: { id: studentId, mobile, name, class_group: classGroup, login_count: 1 },
        bookmarks: []
      }, 201);
    }

    if (action === "login") {
      const student = await env.DB.prepare(
        "SELECT id, mobile, name, class_group, pin_hash, pin_salt, login_count FROM students WHERE mobile = ?"
      ).bind(mobile).first();
      if (!student) {
        return jsonResponse({ ok: false, error: "இந்த எண் பதிவு செய்யப்படவில்லை. முதலில் 'புதிய பதிவு' (Register) செய்யவும்." }, 404);
      }
      const checkHash = await hashPin(pin, student.pin_salt);
      if (!safeEqual(checkHash, student.pin_hash)) {
        return jsonResponse({ ok: false, error: "தவறான 4-இலக்க PIN. மீண்டும் முயற்சிக்கவும்." }, 401);
      }

      await env.DB.prepare(
        "UPDATE students SET last_login_at = datetime('now'), login_count = login_count + 1 WHERE id = ?"
      ).bind(student.id).run();
      await env.DB.prepare(
        "INSERT INTO login_logs (student_id, device_type, action) VALUES (?, ?, 'login')"
      ).bind(student.id, device).run();

      const bm = await env.DB.prepare(
        "SELECT page_url, course_title, category, saved_at FROM bookmarks WHERE student_id = ? ORDER BY saved_at DESC"
      ).bind(student.id).all();
      const token = await createSessionToken({ student_id: student.id, mobile: student.mobile }, secret);
      return jsonResponse({
        ok: true,
        token,
        student: {
          id: student.id,
          mobile: student.mobile,
          name: student.name,
          class_group: student.class_group,
          login_count: (student.login_count || 0) + 1
        },
        bookmarks: bm.results || []
      });
    }

    return jsonResponse({ ok: false, error: "Unsupported action." }, 400);
  }

  return jsonResponse({ ok: false, error: "Method not allowed." }, 405);
}

async function handleBookmarks(request, env) {
  if (!env.DB) return jsonResponse({ ok: false, error: "D1 database (DB) is not bound yet." }, 503);
  const secret = env.AUTH_SECRET || "ceosvg-fallback-change-in-cloudflare-env";
  const session = await verifySessionToken(getBearerToken(request), secret);
  if (!session || !session.student_id) return jsonResponse({ ok: false, error: "Unauthorized session." }, 401);
  const studentId = session.student_id;

  if (request.method === "GET") {
    const bm = await env.DB.prepare(
      "SELECT page_url, course_title, category, saved_at FROM bookmarks WHERE student_id = ? ORDER BY saved_at DESC"
    ).bind(studentId).all();
    return jsonResponse({ ok: true, bookmarks: bm.results || [] });
  }

  if (request.method === "POST") {
    let body;
    try { body = await request.json(); } catch { return jsonResponse({ ok: false, error: "Invalid JSON payload." }, 400); }
    const items = Array.isArray(body.items) ? body.items : [body];
    const validItems = items
      .map((it) => ({
        page_url: String(it.page_url || "").trim().slice(0, 200),
        course_title: String(it.course_title || "").trim().slice(0, 180),
        category: String(it.category || "").trim().slice(0, 80)
      }))
      .filter((it) => it.page_url && it.course_title)
      .slice(0, 60);

    if (!validItems.length) return jsonResponse({ ok: false, error: "No valid bookmark items provided." }, 400);

    const stmts = validItems.map((it) =>
      env.DB.prepare(
        `INSERT INTO bookmarks (student_id, page_url, course_title, category, saved_at)
         VALUES (?, ?, ?, ?, datetime('now'))
         ON CONFLICT(student_id, page_url) DO UPDATE SET
           course_title = excluded.course_title,
           category = excluded.category,
           saved_at = datetime('now')`
      ).bind(studentId, it.page_url, it.course_title, it.category)
    );
    if (Array.isArray(body.items)) {
      stmts.push(
        env.DB.prepare("INSERT INTO login_logs (student_id, device_type, action) VALUES (?, ?, 'sync')")
          .bind(studentId, detectDeviceType(request))
      );
    }
    await env.DB.batch(stmts);

    const bm = await env.DB.prepare(
      "SELECT page_url, course_title, category, saved_at FROM bookmarks WHERE student_id = ? ORDER BY saved_at DESC"
    ).bind(studentId).all();
    return jsonResponse({ ok: true, bookmarks: bm.results || [] });
  }

  if (request.method === "DELETE") {
    let pageUrl = new URL(request.url).searchParams.get("page_url") || "";
    if (!pageUrl) {
      try { pageUrl = String((await request.json()).page_url || "").trim(); } catch {}
    }
    if (!pageUrl) return jsonResponse({ ok: false, error: "page_url is required." }, 400);
    await env.DB.prepare("DELETE FROM bookmarks WHERE student_id = ? AND page_url = ?").bind(studentId, pageUrl).run();
    const bm = await env.DB.prepare(
      "SELECT page_url, course_title, category, saved_at FROM bookmarks WHERE student_id = ? ORDER BY saved_at DESC"
    ).bind(studentId).all();
    return jsonResponse({ ok: true, bookmarks: bm.results || [] });
  }

  return jsonResponse({ ok: false, error: "Method not allowed." }, 405);
}

async function handleAdminExport(request, env) {
  if (!env.DB) return jsonResponse({ ok: false, error: "D1 database (DB) is not bound yet." }, 503);
  const expectedKey = env.ADMIN_KEY || "";
  if (!expectedKey) return jsonResponse({ ok: false, error: "ADMIN_KEY environment variable is not configured." }, 503);

  const url = new URL(request.url);
  const providedKey = request.headers.get("x-admin-key") || url.searchParams.get("key") || "";
  if (!safeEqual(providedKey, expectedKey)) return jsonResponse({ ok: false, error: "Forbidden." }, 403);

  const type = (url.searchParams.get("type") || "students").toLowerCase();
  let query, filename;
  if (type === "bookmarks") {
    query = `SELECT b.id, s.mobile, s.name, s.class_group, b.course_title, b.page_url, b.category, b.saved_at
             FROM bookmarks b JOIN students s ON b.student_id = s.id ORDER BY b.saved_at DESC`;
    filename = "cg_ceosvg_bookmarks.csv";
  } else if (type === "logs") {
    query = `SELECT l.id, s.mobile, s.name, l.device_type, l.action, l.logged_at
             FROM login_logs l JOIN students s ON l.student_id = s.id ORDER BY l.logged_at DESC LIMIT 5000`;
    filename = "cg_ceosvg_login_logs.csv";
  } else {
    query = `SELECT id, mobile, name, class_group, login_count, created_at, last_login_at
             FROM students ORDER BY last_login_at DESC`;
    filename = "cg_ceosvg_students.csv";
  }

  const { results } = await env.DB.prepare(query).all();
  const rows = results || [];
  const headers = rows.length ? Object.keys(rows[0]) : ["empty"];
  const lines = [headers.join(",")];
  for (const r of rows) lines.push(headers.map((h) => csvEscape(r[h])).join(","));
  return new Response("\uFEFF" + lines.join("\r\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store"
    }
  });
}


async function handleAdminData(request, env) {
  if (!env.DB) return jsonResponse({ ok: false, error: "D1 database (DB) is not bound yet." }, 503);
  const expectedKey = env.ADMIN_KEY || "";
  if (!expectedKey) return jsonResponse({ ok: false, error: "ADMIN_KEY secret is not configured." }, 503);

  const providedKey = request.headers.get("x-admin-key") || "";
  if (!safeEqual(providedKey, expectedKey)) {
    return jsonResponse({ ok: false, error: "தவறான நிர்வாகி கடவுச்சொல் (Invalid Admin Key)." }, 403);
  }

  if (request.method === "DELETE") {
    const url = new URL(request.url);
    const sid = Number(url.searchParams.get("student_id") || 0);
    if (!sid) return jsonResponse({ ok: false, error: "student_id required." }, 400);
    await env.DB.prepare("DELETE FROM students WHERE id = ?").bind(sid).run();
    return jsonResponse({ ok: true, deleted_id: sid });
  }

  if (request.method !== "GET") return jsonResponse({ ok: false, error: "Method not allowed." }, 405);

  const [studentsRes, bookmarksRes, logsRes, todayRes] = await Promise.all([
    env.DB.prepare("SELECT id, mobile, name, class_group, login_count, created_at, last_login_at FROM students ORDER BY last_login_at DESC LIMIT 500").all(),
    env.DB.prepare("SELECT b.id, s.mobile, s.name, s.class_group, b.course_title, b.page_url, b.category, b.saved_at FROM bookmarks b JOIN students s ON b.student_id = s.id ORDER BY b.saved_at DESC LIMIT 500").all(),
    env.DB.prepare("SELECT l.id, s.mobile, s.name, l.device_type, l.action, l.logged_at FROM login_logs l JOIN students s ON l.student_id = s.id ORDER BY l.logged_at DESC LIMIT 300").all(),
    env.DB.prepare("SELECT COUNT(*) AS cnt FROM students WHERE date(last_login_at) = date('now')").first()
  ]);

  const students = studentsRes.results || [];
  const bookmarks = bookmarksRes.results || [];
  const logs = logsRes.results || [];
  const totalLogins = students.reduce((acc, s) => acc + (Number(s.login_count) || 0), 0);

  return jsonResponse({
    ok: true,
    stats: {
      total_students: students.length,
      total_bookmarks: bookmarks.length,
      total_logins: totalLogins,
      active_today: Number(todayRes && todayRes.cnt ? todayRes.cnt : 0)
    },
    students,
    bookmarks,
    logs
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/auth") return handleAuth(request, env);
    if (url.pathname === "/api/bookmarks") return handleBookmarks(request, env);
    if (url.pathname === "/api/admin-export") return handleAdminExport(request, env);
    if (url.pathname === "/api/admin-data") return handleAdminData(request, env);
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response("Not Found", { status: 404 });
  }
};
