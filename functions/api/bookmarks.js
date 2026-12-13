// Cloudflare Pages Function: /api/bookmarks (Cloud Sync Bookmarks -> D1)
import {
  jsonResponse,
  verifySessionToken,
  getBearerToken,
  detectDeviceType
} from "./_crypto.js";

async function requireStudent(request, env) {
  if (!env.DB) return { error: jsonResponse({ ok: false, error: "D1 database (DB) is not bound yet." }, 503) };
  const secret = env.AUTH_SECRET || "ceosvg-fallback-change-in-cloudflare-env";
  const session = await verifySessionToken(getBearerToken(request), secret);
  if (!session || !session.student_id) {
    return { error: jsonResponse({ ok: false, error: "Unauthorized session." }, 401) };
  }
  return { studentId: session.student_id };
}

export async function onRequestGet({ request, env }) {
  const auth = await requireStudent(request, env);
  if (auth.error) return auth.error;

  const bm = await env.DB.prepare(
    "SELECT page_url, course_title, category, saved_at FROM bookmarks WHERE student_id = ? ORDER BY saved_at DESC"
  ).bind(auth.studentId).all();

  return jsonResponse({ ok: true, bookmarks: bm.results || [] });
}

export async function onRequestPost({ request, env }) {
  const auth = await requireStudent(request, env);
  if (auth.error) return auth.error;

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid JSON payload." }, 400);
  }

  // Supports both single item and batch merge { items: [...] }
  const items = Array.isArray(body.items) ? body.items : [body];
  const validItems = items
    .map((it) => ({
      page_url: String(it.page_url || "").trim().slice(0, 200),
      course_title: String(it.course_title || "").trim().slice(0, 180),
      category: String(it.category || "").trim().slice(0, 80)
    }))
    .filter((it) => it.page_url && it.course_title)
    .slice(0, 60);

  if (validItems.length === 0) {
    return jsonResponse({ ok: false, error: "No valid bookmark items provided." }, 400);
  }

  const stmts = validItems.map((it) =>
    env.DB.prepare(
      `INSERT INTO bookmarks (student_id, page_url, course_title, category, saved_at)
       VALUES (?, ?, ?, ?, datetime('now'))
       ON CONFLICT(student_id, page_url) DO UPDATE SET
         course_title = excluded.course_title,
         category = excluded.category,
         saved_at = datetime('now')`
    ).bind(auth.studentId, it.page_url, it.course_title, it.category)
  );

  if (Array.isArray(body.items) && validItems.length > 0) {
    stmts.push(
      env.DB.prepare("INSERT INTO login_logs (student_id, device_type, action) VALUES (?, ?, 'sync')")
        .bind(auth.studentId, detectDeviceType(request))
    );
  }

  await env.DB.batch(stmts);

  const bm = await env.DB.prepare(
    "SELECT page_url, course_title, category, saved_at FROM bookmarks WHERE student_id = ? ORDER BY saved_at DESC"
  ).bind(auth.studentId).all();

  return jsonResponse({ ok: true, bookmarks: bm.results || [] });
}

export async function onRequestDelete({ request, env }) {
  const auth = await requireStudent(request, env);
  if (auth.error) return auth.error;

  let pageUrl = new URL(request.url).searchParams.get("page_url") || "";
  if (!pageUrl) {
    try {
      const body = await request.json();
      pageUrl = String(body.page_url || "").trim();
    } catch {}
  }
  if (!pageUrl) return jsonResponse({ ok: false, error: "page_url is required." }, 400);

  await env.DB.prepare(
    "DELETE FROM bookmarks WHERE student_id = ? AND page_url = ?"
  ).bind(auth.studentId, pageUrl).run();

  const bm = await env.DB.prepare(
    "SELECT page_url, course_title, category, saved_at FROM bookmarks WHERE student_id = ? ORDER BY saved_at DESC"
  ).bind(auth.studentId).all();

  return jsonResponse({ ok: true, bookmarks: bm.results || [] });
}
