// Cloudflare Pages Function: /api/auth (Optional Student Register & Login -> D1)
import {
  jsonResponse,
  generateSaltHex,
  hashPin,
  safeEqual,
  createSessionToken,
  verifySessionToken,
  getBearerToken,
  detectDeviceType
} from "./_crypto.js";

const MOBILE_RE = /^[6-9]\d{9}$/;
const PIN_RE = /^\d{4}$/;

export async function onRequestGet({ request, env }) {
  if (!env.DB) return jsonResponse({ ok: false, error: "D1 database (DB) is not bound yet." }, 503);
  const secret = env.AUTH_SECRET || "ceosvg-fallback-change-in-cloudflare-env";
  const token = getBearerToken(request);
  const session = await verifySessionToken(token, secret);
  if (!session || !session.student_id) {
    return jsonResponse({ ok: false, error: "Invalid or expired session." }, 401);
  }
  const student = await env.DB.prepare(
    "SELECT id, mobile, name, class_group, login_count, last_login_at FROM students WHERE id = ?"
  ).bind(session.student_id).first();
  if (!student) return jsonResponse({ ok: false, error: "Account not found." }, 404);

  const bm = await env.DB.prepare(
    "SELECT page_url, course_title, category, saved_at FROM bookmarks WHERE student_id = ? ORDER BY saved_at DESC"
  ).bind(student.id).all();

  return jsonResponse({ ok: true, student, bookmarks: bm.results || [] });
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return jsonResponse({ ok: false, error: "D1 database (DB) is not bound yet." }, 503);
  const secret = env.AUTH_SECRET || "ceosvg-fallback-change-in-cloudflare-env";

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid JSON payload." }, 400);
  }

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
    if (name.length < 2) {
      return jsonResponse({ ok: false, error: "மாணவர் பெயரை உள்ளிடவும் (Enter student name)." }, 400);
    }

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
