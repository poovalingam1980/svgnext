// ============================================================================
// Cloudflare Worker + Static Assets — cg.ceosvg.in (v4.54)
// Handles /api/auth, /api/bookmarks, /api/schools, /api/mcq-score,
// /api/admin-data, /api/admin-export, /api/admin/schools-upload, /api/admin/school
// Backed by Cloudflare D1 (DB) + Static Assets (ASSETS)
// ============================================================================

const enc = new TextEncoder();
const dec = new TextDecoder();
const MOBILE_RE = /^[6-9]\d{9}$/;
const PIN_RE = /^\d{4}$/;

let _schemaReady = false;

function jsonResponse(data, status = 200, cacheCtrl = "no-store") {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": cacheCtrl
    }
  });
}

async function ensureExtendedSchema(db) {
  if (_schemaReady || !db) return;
  try {
    await db.prepare(`CREATE TABLE IF NOT EXISTS schools (
      udise TEXT PRIMARY KEY,
      uno TEXT DEFAULT '',
      dge_no TEXT DEFAULT '',
      block_name TEXT NOT NULL DEFAULT '',
      assembly TEXT DEFAULT '',
      school_name_en TEXT NOT NULL DEFAULT '',
      school_name_ta TEXT DEFAULT '',
      management TEXT DEFAULT '',
      level TEXT DEFAULT '',
      updated_at TEXT DEFAULT (datetime('now'))
    )`).run();
    await db.prepare(`CREATE TABLE IF NOT EXISTS mcq_scores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      chapter_id TEXT NOT NULL,
      class_name TEXT DEFAULT '',
      subject TEXT DEFAULT '',
      chapter_title TEXT DEFAULT '',
      score INTEGER NOT NULL,
      total INTEGER NOT NULL,
      pct INTEGER NOT NULL,
      mode TEXT DEFAULT 'Quiz',
      submitted_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    )`).run();
    for (const col of ["school_udise TEXT DEFAULT ''", "school_name TEXT DEFAULT ''", "block_name TEXT DEFAULT ''"]) {
      try { await db.prepare(`ALTER TABLE students ADD COLUMN ${col}`).run(); } catch {}
    }
    _schemaReady = true;
  } catch (e) {
    // Non-fatal if already initialized
  }
}

function generateSaltHex(len = 16) {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function hashPin(pin, saltHex) {
  const keyMaterial = await crypto.subtle.importKey(
    "raw", enc.encode(String(pin)), { name: "PBKDF2" }, false, ["deriveBits"]
  );
  const derived = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: enc.encode(String(saltHex)), iterations: 100000, hash: "SHA-256" },
    keyMaterial, 256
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
    "raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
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

function checkAdminKey(request, env) {
  const expectedKey = env.ADMIN_KEY || "";
  if (!expectedKey) return { ok: false, status: 503, error: "ADMIN_KEY secret is not configured." };
  const url = new URL(request.url);
  const providedKey = request.headers.get("x-admin-key") || url.searchParams.get("key") || "";
  if (!safeEqual(providedKey, expectedKey)) {
    return { ok: false, status: 403, error: "தவறான நிர்வாகி கடவுச்சொல் (Invalid Admin Key)." };
  }
  return { ok: true };
}

async function handleSchoolsPublic(request, env) {
  if (request.method !== "GET") return jsonResponse({ ok: false, error: "Method not allowed." }, 405);
  if (!env.DB) return jsonResponse({ ok: true, schools: [] });
  await ensureExtendedSchema(env.DB);
  const res = await env.DB.prepare(
    "SELECT udise, block_name, school_name_en, school_name_ta, management, level FROM schools ORDER BY block_name ASC, school_name_en ASC"
  ).all();
  return jsonResponse({ ok: true, schools: res.results || [] }, 200, "public, max-age=300");
}

async function handleAuth(request, env) {
  if (!env.DB) return jsonResponse({ ok: false, error: "D1 database (DB) is not bound yet." }, 503);
  await ensureExtendedSchema(env.DB);
  const secret = env.AUTH_SECRET || "ceosvg-fallback-change-in-cloudflare-env";

  if (request.method === "GET") {
    const session = await verifySessionToken(getBearerToken(request), secret);
    if (!session || !session.student_id) return jsonResponse({ ok: false, error: "Invalid or expired session." }, 401);
    const student = await env.DB.prepare(
      "SELECT id, mobile, name, class_group, school_udise, school_name, block_name, login_count, last_login_at FROM students WHERE id = ?"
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
      const schoolUdise = String(body.school_udise || "").trim().slice(0, 30);
      const schoolName = String(body.school_name || "").trim().slice(0, 180);
      const blockName = String(body.block_name || "").trim().slice(0, 80);
      if (name.length < 2) return jsonResponse({ ok: false, error: "மாணவர் பெயரை உள்ளிடவும் (Enter student name)." }, 400);

      const existing = await env.DB.prepare("SELECT id FROM students WHERE mobile = ?").bind(mobile).first();
      if (existing) {
        return jsonResponse({ ok: false, error: "இந்த அலைபேசி எண் ஏற்கனவே பதிவு செய்யப்பட்டுள்ளது. 'உள்நுழைவு' (Login) பயன்படுத்தவும்." }, 409);
      }

      const salt = generateSaltHex(16);
      const pinHash = await hashPin(pin, salt);
      const res = await env.DB.prepare(
        "INSERT INTO students (mobile, name, class_group, school_udise, school_name, block_name, pin_hash, pin_salt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
      ).bind(mobile, name, classGroup, schoolUdise, schoolName, blockName, pinHash, salt).run();
      const studentId = res.meta.last_row_id;

      await env.DB.prepare(
        "INSERT INTO login_logs (student_id, device_type, action) VALUES (?, ?, 'register')"
      ).bind(studentId, device).run();

      const token = await createSessionToken({ student_id: studentId, mobile }, secret);
      return jsonResponse({
        ok: true,
        token,
        student: { id: studentId, mobile, name, class_group: classGroup, school_udise: schoolUdise, school_name: schoolName, block_name: blockName, login_count: 1 },
        bookmarks: []
      }, 201);
    }

    if (action === "login") {
      const student = await env.DB.prepare(
        "SELECT id, mobile, name, class_group, school_udise, school_name, block_name, pin_hash, pin_salt, login_count FROM students WHERE mobile = ?"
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
          school_udise: student.school_udise || "",
          school_name: student.school_name || "",
          block_name: student.block_name || "",
          login_count: (student.login_count || 0) + 1
        },
        bookmarks: bm.results || []
      });
    }

    return jsonResponse({ ok: false, error: "Unsupported action." }, 400);
  }

  return jsonResponse({ ok: false, error: "Method not allowed." }, 405);
}

async function handleMcqScore(request, env) {
  if (!env.DB) return jsonResponse({ ok: false, error: "D1 database (DB) is not bound yet." }, 503);
  await ensureExtendedSchema(env.DB);
  const secret = env.AUTH_SECRET || "ceosvg-fallback-change-in-cloudflare-env";
  const session = await verifySessionToken(getBearerToken(request), secret);
  if (!session || !session.student_id) return jsonResponse({ ok: false, error: "Unauthorized session." }, 401);

  if (request.method === "POST") {
    let body;
    try { body = await request.json(); } catch { return jsonResponse({ ok: false, error: "Invalid JSON." }, 400); }
    const chapterId = String(body.chapter_id || "").trim().slice(0, 60);
    const className = String(body.class_name || "").trim().slice(0, 10);
    const subject = String(body.subject || "").trim().slice(0, 30);
    const chapterTitle = String(body.chapter_title || "").trim().slice(0, 140);
    const score = Number(body.score);
    const total = Number(body.total);
    const mode = String(body.mode || "Quiz").trim().slice(0, 30);
    if (!chapterId || !Number.isFinite(score) || !Number.isFinite(total) || total < 1 || score < 0 || score > total) {
      return jsonResponse({ ok: false, error: "Invalid score payload." }, 400);
    }
    const pct = Math.round((score * 100) / total);
    await env.DB.prepare(
      `INSERT INTO mcq_scores (student_id, chapter_id, class_name, subject, chapter_title, score, total, pct, mode)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(session.student_id, chapterId, className, subject, chapterTitle, Math.round(score), Math.round(total), pct, mode).run();
    return jsonResponse({ ok: true, pct }, 201);
  }

  if (request.method === "GET") {
    const res = await env.DB.prepare(
      "SELECT chapter_id, class_name, subject, chapter_title, score, total, pct, mode, submitted_at FROM mcq_scores WHERE student_id = ? ORDER BY submitted_at DESC LIMIT 200"
    ).bind(session.student_id).all();
    return jsonResponse({ ok: true, scores: res.results || [] });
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

async function handleAdminSchoolsUpload(request, env) {
  if (!env.DB) return jsonResponse({ ok: false, error: "D1 database (DB) is not bound yet." }, 503);
  const auth = checkAdminKey(request, env);
  if (!auth.ok) return jsonResponse({ ok: false, error: auth.error }, auth.status);
  await ensureExtendedSchema(env.DB);

  if (request.method === "DELETE") {
    const udise = (new URL(request.url).searchParams.get("udise") || "").trim();
    if (!udise) return jsonResponse({ ok: false, error: "udise is required." }, 400);
    await env.DB.prepare("DELETE FROM schools WHERE udise = ?").bind(udise).run();
    return jsonResponse({ ok: true, deleted_udise: udise });
  }

  if (request.method !== "POST") return jsonResponse({ ok: false, error: "Method not allowed." }, 405);
  let body;
  try { body = await request.json(); } catch { return jsonResponse({ ok: false, error: "Invalid JSON." }, 400); }
  const rows = Array.isArray(body.schools) ? body.schools : [];
  if (!rows.length) return jsonResponse({ ok: false, error: "No school records provided." }, 400);

  if (body.replace_all === true) {
    await env.DB.prepare("DELETE FROM schools").run();
  }

  const valid = rows
    .map((r) => ({
      udise: String(r.udise || "").trim().slice(0, 30),
      uno: String(r.uno || "").trim().slice(0, 20),
      dge_no: String(r.dge_no || "").trim().slice(0, 30),
      block_name: String(r.block_name || "").trim().slice(0, 80),
      assembly: String(r.assembly || "").trim().slice(0, 80),
      school_name_en: String(r.school_name_en || "").trim().slice(0, 180),
      school_name_ta: String(r.school_name_ta || "").trim().slice(0, 180),
      management: String(r.management || "").trim().slice(0, 30),
      level: String(r.level || "").trim().slice(0, 20)
    }))
    .filter((r) => r.udise && (r.school_name_en || r.school_name_ta));

  const BATCH_SIZE = 50;
  for (let i = 0; i < valid.length; i += BATCH_SIZE) {
    const slice = valid.slice(i, i + BATCH_SIZE);
    const stmts = slice.map((s) =>
      env.DB.prepare(
        `INSERT INTO schools (udise, uno, dge_no, block_name, assembly, school_name_en, school_name_ta, management, level, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
         ON CONFLICT(udise) DO UPDATE SET
           uno = excluded.uno, dge_no = excluded.dge_no, block_name = excluded.block_name,
           assembly = excluded.assembly, school_name_en = excluded.school_name_en,
           school_name_ta = excluded.school_name_ta, management = excluded.management,
           level = excluded.level, updated_at = datetime('now')`
      ).bind(s.udise, s.uno, s.dge_no, s.block_name, s.assembly, s.school_name_en, s.school_name_ta, s.management, s.level)
    );
    await env.DB.batch(stmts);
  }

  return jsonResponse({ ok: true, upserted: valid.length });
}

async function handleAdminExport(request, env) {
  if (!env.DB) return jsonResponse({ ok: false, error: "D1 database (DB) is not bound yet." }, 503);
  const auth = checkAdminKey(request, env);
  if (!auth.ok) return jsonResponse({ ok: false, error: auth.error }, auth.status);
  await ensureExtendedSchema(env.DB);

  const url = new URL(request.url);
  const type = (url.searchParams.get("type") || "students").toLowerCase();
  let query, filename;
  if (type === "bookmarks") {
    query = `SELECT b.id, s.mobile, s.name, s.block_name, s.school_name, s.class_group, b.course_title, b.page_url, b.category, b.saved_at
             FROM bookmarks b JOIN students s ON b.student_id = s.id ORDER BY b.saved_at DESC`;
    filename = "cg_ceosvg_bookmarks.csv";
  } else if (type === "logs") {
    query = `SELECT l.id, s.mobile, s.name, s.school_name, l.device_type, l.action, l.logged_at
             FROM login_logs l JOIN students s ON l.student_id = s.id ORDER BY l.logged_at DESC LIMIT 5000`;
    filename = "cg_ceosvg_login_logs.csv";
  } else if (type === "schools") {
    query = `SELECT udise, uno, dge_no, block_name, assembly, school_name_en, school_name_ta, management, level, updated_at
             FROM schools ORDER BY block_name ASC, school_name_en ASC`;
    filename = "cg_ceosvg_schools_master.csv";
  } else if (type === "mcq_scores") {
    query = `SELECT m.id, s.name AS student_name, s.mobile, s.block_name, s.school_udise, s.school_name, s.class_group,
                    m.class_name, m.subject, m.chapter_title, m.score, m.total, m.pct, m.mode, m.submitted_at
             FROM mcq_scores m JOIN students s ON m.student_id = s.id ORDER BY m.submitted_at DESC LIMIT 5000`;
    filename = "cg_ceosvg_mcq_scores.csv";
  } else if (type === "school_stats") {
    query = `SELECT
               COALESCE(NULLIF(s.block_name,''), sc.block_name, 'Not Specified') AS block_name,
               COALESCE(NULLIF(s.school_udise,''), sc.udise, '') AS school_udise,
               COALESCE(NULLIF(s.school_name,''), sc.school_name_en, 'Not Specified') AS school_name,
               COUNT(DISTINCT s.id) AS registered_students,
               COUNT(DISTINCT m.student_id) AS mcq_participants,
               COUNT(m.id) AS total_mcq_attempts,
               COALESCE(ROUND(AVG(m.pct), 1), 0) AS avg_mcq_pct,
               COALESCE(MAX(m.pct), 0) AS best_mcq_pct
             FROM students s
             LEFT JOIN schools sc ON s.school_udise = sc.udise
             LEFT JOIN mcq_scores m ON m.student_id = s.id
             GROUP BY block_name, school_udise, school_name
             ORDER BY registered_students DESC, avg_mcq_pct DESC`;
    filename = "cg_ceosvg_school_wise_report.csv";
  } else {
    query = `SELECT id, mobile, name, block_name, school_udise, school_name, class_group, login_count, created_at, last_login_at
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
  const auth = checkAdminKey(request, env);
  if (!auth.ok) return jsonResponse({ ok: false, error: auth.error }, auth.status);
  await ensureExtendedSchema(env.DB);

  if (request.method === "DELETE") {
    const url = new URL(request.url);
    const sid = Number(url.searchParams.get("student_id") || 0);
    if (!sid) return jsonResponse({ ok: false, error: "student_id required." }, 400);
    await env.DB.prepare("DELETE FROM students WHERE id = ?").bind(sid).run();
    return jsonResponse({ ok: true, deleted_id: sid });
  }

  if (request.method !== "GET") return jsonResponse({ ok: false, error: "Method not allowed." }, 405);

  const [studentsRes, bookmarksRes, logsRes, todayRes, schoolsRes, mcqRes] = await Promise.all([
    env.DB.prepare(`SELECT s.id, s.mobile, s.name, s.class_group, s.school_udise, s.school_name, s.block_name,
                           s.login_count, s.created_at, s.last_login_at,
                           COUNT(m.id) AS mcq_attempts, COALESCE(ROUND(AVG(m.pct), 1), 0) AS avg_mcq_pct
                    FROM students s LEFT JOIN mcq_scores m ON m.student_id = s.id
                    GROUP BY s.id ORDER BY s.last_login_at DESC LIMIT 1000`).all(),
    env.DB.prepare("SELECT b.id, s.mobile, s.name, s.class_group, b.course_title, b.page_url, b.category, b.saved_at FROM bookmarks b JOIN students s ON b.student_id = s.id ORDER BY b.saved_at DESC LIMIT 500").all(),
    env.DB.prepare("SELECT l.id, s.mobile, s.name, l.device_type, l.action, l.logged_at FROM login_logs l JOIN students s ON l.student_id = s.id ORDER BY l.logged_at DESC LIMIT 300").all(),
    env.DB.prepare("SELECT COUNT(*) AS cnt FROM students WHERE date(last_login_at) = date('now')").first(),
    env.DB.prepare("SELECT udise, uno, dge_no, block_name, assembly, school_name_en, school_name_ta, management, level FROM schools ORDER BY block_name ASC, school_name_en ASC").all(),
    env.DB.prepare(`SELECT m.id, m.student_id, s.name AS student_name, s.mobile, s.block_name, s.school_udise, s.school_name,
                           s.class_group, m.chapter_id, m.class_name, m.subject, m.chapter_title,
                           m.score, m.total, m.pct, m.mode, m.submitted_at
                    FROM mcq_scores m JOIN students s ON m.student_id = s.id
                    ORDER BY m.submitted_at DESC LIMIT 1000`).all()
  ]);

  const students = studentsRes.results || [];
  const bookmarks = bookmarksRes.results || [];
  const logs = logsRes.results || [];
  const schools = schoolsRes.results || [];
  const mcqScores = mcqRes.results || [];

  // Aggregate school_stats in JS so all uploaded schools + any student-entered schools appear cleanly
  const statMap = new Map();
  for (const sc of schools) {
    statMap.set(sc.udise, {
      udise: sc.udise,
      block_name: sc.block_name || "",
      school_name_en: sc.school_name_en || "",
      school_name_ta: sc.school_name_ta || "",
      level: sc.level || "",
      management: sc.management || "",
      registered_students: 0,
      mcq_student_ids: new Set(),
      total_attempts: 0,
      pct_sum: 0,
      best_pct: 0
    });
  }
  for (const st of students) {
    const key = st.school_udise || ("OTHER:" + (st.school_name || "குறிப்பிடப்படவில்லை"));
    if (!statMap.has(key)) {
      statMap.set(key, {
        udise: st.school_udise || "",
        block_name: st.block_name || "பிற / குறிப்பிடப்படவில்லை",
        school_name_en: st.school_name || "பள்ளி குறிப்பிடப்படவில்லை",
        school_name_ta: "",
        level: "",
        management: "",
        registered_students: 0,
        mcq_student_ids: new Set(),
        total_attempts: 0,
        pct_sum: 0,
        best_pct: 0
      });
    }
    statMap.get(key).registered_students++;
  }
  for (const m of mcqScores) {
    const key = m.school_udise || ("OTHER:" + (m.school_name || "குறிப்பிடப்படவில்லை"));
    const rec = statMap.get(key);
    if (rec) {
      rec.mcq_student_ids.add(m.student_id);
      rec.total_attempts++;
      rec.pct_sum += Number(m.pct || 0);
      if (Number(m.pct || 0) > rec.best_pct) rec.best_pct = Number(m.pct || 0);
    }
  }
  const schoolStats = Array.from(statMap.values()).map((r) => ({
    udise: r.udise,
    block_name: r.block_name,
    school_name_en: r.school_name_en,
    school_name_ta: r.school_name_ta,
    level: r.level,
    management: r.management,
    registered_students: r.registered_students,
    mcq_students: r.mcq_student_ids.size,
    total_attempts: r.total_attempts,
    avg_pct: r.total_attempts ? Math.round((r.pct_sum / r.total_attempts) * 10) / 10 : 0,
    best_pct: r.best_pct
  })).sort((a, b) => (b.registered_students - a.registered_students) || (b.total_attempts - a.total_attempts) || a.block_name.localeCompare(b.block_name));

  const totalLogins = students.reduce((acc, s) => acc + (Number(s.login_count) || 0), 0);
  const avgMcqPct = mcqScores.length ? Math.round((mcqScores.reduce((a, m) => a + Number(m.pct || 0), 0) / mcqScores.length) * 10) / 10 : 0;
  const activeSchools = schoolStats.filter((s) => s.registered_students > 0).length;

  return jsonResponse({
    ok: true,
    stats: {
      total_students: students.length,
      total_bookmarks: bookmarks.length,
      total_logins: totalLogins,
      active_today: Number(todayRes && todayRes.cnt ? todayRes.cnt : 0),
      total_schools: schools.length,
      active_schools: activeSchools,
      total_mcq_attempts: mcqScores.length,
      avg_mcq_pct: avgMcqPct
    },
    students,
    schools,
    school_stats: schoolStats,
    mcq_scores: mcqScores,
    bookmarks,
    logs
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/schools") return handleSchoolsPublic(request, env);
    if (url.pathname === "/api/auth") return handleAuth(request, env);
    if (url.pathname === "/api/mcq-score") return handleMcqScore(request, env);
    if (url.pathname === "/api/bookmarks") return handleBookmarks(request, env);
    if (url.pathname === "/api/admin-export") return handleAdminExport(request, env);
    if (url.pathname === "/api/admin-data") return handleAdminData(request, env);
    if (url.pathname === "/api/admin/schools-upload" || url.pathname === "/api/admin/school") return handleAdminSchoolsUpload(request, env);
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response("Not Found", { status: 404 });
  }
};
