// Cloudflare Pages Function: /api/admin-export?type=students|bookmarks|logs&key=ADMIN_KEY
// Downloads UTF-8 BOM CSV directly from Cloudflare D1 (opens Tamil cleanly in Excel)
import { jsonResponse, safeEqual } from "./_crypto.js";

function csvEscape(val) {
  const s = val == null ? "" : String(val);
  if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

export async function onRequestGet({ request, env }) {
  if (!env.DB) return jsonResponse({ ok: false, error: "D1 database (DB) is not bound yet." }, 503);
  const expectedKey = env.ADMIN_KEY || "";
  if (!expectedKey) {
    return jsonResponse({ ok: false, error: "ADMIN_KEY environment variable is not configured." }, 503);
  }

  const url = new URL(request.url);
  const providedKey = request.headers.get("x-admin-key") || url.searchParams.get("key") || "";
  if (!safeEqual(providedKey, expectedKey)) {
    return jsonResponse({ ok: false, error: "Forbidden." }, 403);
  }

  const type = (url.searchParams.get("type") || "students").toLowerCase();
  let query, filename;
  if (type === "bookmarks") {
    query = `SELECT b.id, s.mobile, s.name, s.class_group, b.course_title, b.page_url, b.category, b.saved_at
             FROM bookmarks b JOIN students s ON b.student_id = s.id
             ORDER BY b.saved_at DESC`;
    filename = "cg_ceosvg_bookmarks.csv";
  } else if (type === "logs") {
    query = `SELECT l.id, s.mobile, s.name, l.device_type, l.action, l.logged_at
             FROM login_logs l JOIN students s ON l.student_id = s.id
             ORDER BY l.logged_at DESC LIMIT 5000`;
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
  for (const r of rows) {
    lines.push(headers.map((h) => csvEscape(r[h])).join(","));
  }
  const csvWithBom = "\uFEFF" + lines.join("\r\n");

  return new Response(csvWithBom, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store"
    }
  });
}
