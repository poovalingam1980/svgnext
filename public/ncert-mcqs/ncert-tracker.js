(function(){
  'use strict';
  const STORAGE_KEY = 'cg_ncert_progress_v1';

  function getMeta(name) {
    const el = document.querySelector('meta[name="cg-ncert-' + name + '"]');
    return el ? el.getAttribute('content') : '';
  }

  const CH = {
    id: getMeta('id'),
    cls: getMeta('class'),
    subj: getMeta('subj'),
    ch: getMeta('ch'),
    en: getMeta('en'),
    ta: getMeta('ta'),
    mcqs: parseInt(getMeta('mcqs') || '100', 10)
  };
  if (!CH.id) return;

  function loadAll() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {}; }
    catch (e) { return {}; }
  }
  function saveAll(data) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (e) {}
  }

  function recordScore(score, total, mode) {
    if (!total || total < 5 || score < 0 || score > total) return;
    const pct = Math.round((score / total) * 100);
    const all = loadAll();
    const prev = all[CH.id] || {
      id: CH.id, cls: CH.cls, subj: CH.subj, ch: CH.ch, en: CH.en, ta: CH.ta,
      bestScore: 0, bestTotal: total, bestPct: 0, attempts: 0, history: []
    };
    // Avoid duplicate rapid fires for identical score within 4 seconds
    const now = Date.now();
    if (prev._lastTs && (now - prev._lastTs) < 4000 && prev.lastScore === score && prev.lastTotal === total) {
      return;
    }
    prev._lastTs = now;
    prev.attempts = (prev.attempts || 0) + 1;
    prev.lastScore = score;
    prev.lastTotal = total;
    prev.lastPct = pct;
    prev.lastMode = mode || 'Quiz';
    prev.lastDate = new Date().toLocaleString('ta-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    if (pct >= (prev.bestPct || 0)) {
      prev.bestPct = pct;
      prev.bestScore = score;
      prev.bestTotal = total;
    }
    prev.history = prev.history || [];
    prev.history.unshift({ score: score, total: total, pct: pct, mode: prev.lastMode, date: prev.lastDate });
    if (prev.history.length > 8) prev.history = prev.history.slice(0, 8);
    all[CH.id] = prev;
    saveAll(all);
    updateTopBar(prev);
    let syncedCloud = false;
    try {
      const sess = JSON.parse(localStorage.getItem('ceosvg_student_session_v1') || 'null');
      if (sess && sess.token) {
        syncedCloud = true;
        fetch('/api/mcq-score', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + sess.token },
          body: JSON.stringify({
            chapter_id: CH.id,
            class_name: CH.cls,
            subject: CH.subj === 'maths' ? 'Maths' : 'Physics',
            chapter_title: 'Ch ' + CH.ch + ': ' + CH.en,
            score: score,
            total: total,
            mode: prev.lastMode
          })
        }).catch(() => {});
      }
    } catch (e) {}
    showToast(score, total, pct, prev.bestPct, syncedCloud);
  }

  // Inject styles for top navigation & review bar
  const style = document.createElement('style');
  style.textContent = `
    #cgNcertTopBar {
      position: sticky; top: 0; z-index: 9999;
      background: linear-gradient(90deg, #0f172a 0%, #1e3a8a 60%, #0369a1 100%);
      color: #ffffff; padding: 10px 16px;
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
      font-family: system-ui, -apple-system, 'Noto Sans Tamil', sans-serif;
      box-shadow: 0 4px 14px rgba(15, 23, 42, 0.25);
      border-bottom: 2px solid #38bdf8;
    }
    #cgNcertTopBar a, #cgNcertTopBar button {
      text-decoration: none; font-size: 13px; font-weight: 600;
      padding: 6px 12px; border-radius: 999px; border: none; cursor: pointer;
      display: inline-flex; align-items: center; gap: 6px; transition: transform 0.15s, opacity 0.15s;
    }
    #cgNcertTopBar a:hover, #cgNcertTopBar button:hover { transform: translateY(-1px); opacity: 0.95; }
    .cg-nt-left { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .cg-nt-back { background: #ffffff; color: #0f172a !important; }
    .cg-nt-home { background: rgba(255,255,255,0.16); color: #ffffff !important; border: 1px solid rgba(255,255,255,0.3) !important; }
    .cg-nt-title { font-size: 13.5px; font-weight: 700; color: #e0f2fe; }
    .cg-nt-right { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .cg-nt-badge { background: rgba(16, 185, 129, 0.22); border: 1px solid #34d399; color: #ecfdf5; padding: 5px 12px; border-radius: 999px; font-size: 12.5px; font-weight: 700; }
    .cg-nt-review-btn { background: #f59e0b; color: #111827 !important; }
    #cgNcertToast {
      position: fixed; bottom: 18px; right: 18px; z-index: 10000;
      background: #0f172a; color: #ffffff; padding: 14px 18px; border-radius: 14px;
      box-shadow: 0 12px 30px rgba(0,0,0,0.3); border-left: 5px solid #10b981;
      max-width: 340px; font-family: system-ui, 'Noto Sans Tamil', sans-serif;
      display: none; animation: cgSlideUp 0.25s ease;
    }
    @keyframes cgSlideUp { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }
    #cgNcertModalBg {
      position: fixed; inset: 0; background: rgba(15,23,42,0.65); z-index: 10001;
      display: none; align-items: center; justify-content: center; padding: 16px;
      font-family: system-ui, 'Noto Sans Tamil', sans-serif;
    }
    #cgNcertModal {
      background: #ffffff; color: #0f172a; border-radius: 16px; max-width: 560px; width: 100%;
      max-height: 85vh; overflow-y: auto; padding: 20px; box-shadow: 0 20px 45px rgba(0,0,0,0.3);
    }
    .cg-nt-hist-row {
      display: flex; justify-content: space-between; align-items: center;
      padding: 8px 12px; border-radius: 10px; background: #f8fafc; border: 1px solid #e2e8f0; margin-bottom: 8px;
      font-size: 13px;
    }
    .cg-nt-filter-bar {
      display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0; padding: 10px 12px;
      background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 12px; align-items: center;
    }
    .cg-nt-fbtn {
      background: #ffffff; color: #1e3a8a; border: 1px solid #93c5fd; border-radius: 999px;
      padding: 5px 12px; font-size: 12.5px; font-weight: 700; cursor: pointer;
    }
    .cg-nt-fbtn.active { background: #1e3a8a; color: #ffffff; }
    @media print { #cgNcertTopBar, #cgNcertToast, #cgNcertModalBg { display: none !important; } }
  `;
  document.head.appendChild(style);

  // Build Sticky Top Bar
  const subjTa = CH.subj === 'maths' ? 'கணிதம்' : 'இயற்பியல்';
  const bar = document.createElement('div');
  bar.id = 'cgNcertTopBar';
  bar.innerHTML = `
    <div class="cg-nt-left">
      <a class="cg-nt-back" href="../index.html">← NCERT பயிற்சி மையம்</a>
      <a class="cg-nt-home" href="../../index.html">🏠 CG SVG</a>
      <span class="cg-nt-title">${CH.cls}-ஆம் வகுப்பு ${subjTa} • Ch ${CH.ch}: ${CH.en}</span>
    </div>
    <div class="cg-nt-right">
      <span class="cg-nt-badge" id="cgNtScoreBadge">📊 மதிப்பெண்: தொடங்கவில்லை</span>
      <button type="button" class="cg-nt-review-btn" id="cgNtOpenModal">📋 மதிப்பெண் & மீளாய்வு</button>
    </div>
  `;
  document.body.insertBefore(bar, document.body.firstChild);

  // Toast
  const toast = document.createElement('div');
  toast.id = 'cgNcertToast';
  document.body.appendChild(toast);

  function showToast(score, total, pct, bestPct, syncedCloud) {
    const grade = pct >= 80 ? '🌟 மிகச் சிறப்பு!' : (pct >= 60 ? '👍 நன்று!' : '💪 மேலும் பயிற்சி செய்க!');
    toast.innerHTML = `
      <div style="font-weight:800;font-size:14px;margin-bottom:4px;">${grade} ${syncedCloud ? "☁️ Cloud-இல் பதிவானது" : "💾 மதிப்பெண் சேமிக்கப்பட்டது"}</div>
      <div style="font-size:13px;color:#cbd5e1;">தற்போதைய மதிப்பெண்: <strong style="color:#34d399;">${score}/${total} (${pct}%)</strong> | சிறந்தது: <strong>${bestPct}%</strong></div>
      <div style="margin-top:8px;display:flex;gap:8px;">
        <a href="../index.html#my-scores" style="background:#38bdf8;color:#0f172a;padding:4px 10px;border-radius:8px;font-size:12px;font-weight:700;text-decoration:none;">📊 முழு மதிப்பெண் பலகை</a>
        <button type="button" onclick="this.closest('#cgNcertToast').style.display='none'" style="background:rgba(255,255,255,0.15);color:#fff;border:none;padding:4px 10px;border-radius:8px;font-size:12px;cursor:pointer;">மூடு</button>
      </div>
    `;
    toast.style.display = 'block';
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { toast.style.display = 'none'; }, 7500);
  }

  // Modal for chapter score history + quick wrong-answer filter
  const modalBg = document.createElement('div');
  modalBg.id = 'cgNcertModalBg';
  modalBg.innerHTML = `<div id="cgNcertModal"></div>`;
  modalBg.addEventListener('click', (e) => { if (e.target === modalBg) modalBg.style.display = 'none'; });
  document.body.appendChild(modalBg);

  function updateTopBar(rec) {
    const b = document.getElementById('cgNtScoreBadge');
    if (!b) return;
    if (rec && rec.attempts > 0) {
      b.textContent = `🏆 சிறந்தது: ${rec.bestScore}/${rec.bestTotal} (${rec.bestPct}%) • ${rec.attempts} முயற்சி`;
    } else {
      b.textContent = '📊 மதிப்பெண்: தொடங்கவில்லை';
    }
  }

  function renderModal() {
    const all = loadAll();
    const rec = all[CH.id];
    const m = document.getElementById('cgNcertModal');
    let histHtml = '<p style="color:#64748b;font-size:13.5px;">இந்தப் பாடத்தில் இன்னும் தேர்வு எழுதவில்லை. கீழே உள்ள Quiz / Mock Test-ஐ முடித்தவுடன் உங்கள் மதிப்பெண் தானாக இங்கே சேமிக்கப்படும்.</p>';
    if (rec && rec.history && rec.history.length) {
      histHtml = rec.history.map((h, i) => `
        <div class="cg-nt-hist-row">
          <div><strong>#${rec.attempts - i} (${h.mode})</strong><div style="font-size:11.5px;color:#64748b;">${h.date}</div></div>
          <div style="font-weight:800;color:${h.pct>=80?'#059669':h.pct>=60?'#d97706':'#dc2626'};">${h.score} / ${h.total} (${h.pct}%)</div>
        </div>
      `).join('');
    }
    m.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <div>
          <h3 style="margin:0;font-size:17px;color:#0f172a;">📋 ${CH.en}</h3>
          <div style="font-size:13px;color:#475569;">${CH.ta} (${CH.cls}-ஆம் வகுப்பு ${subjTa})</div>
        </div>
        <button type="button" onclick="document.getElementById('cgNcertModalBg').style.display='none'" style="background:#f1f5f9;border:none;border-radius:8px;padding:6px 10px;cursor:pointer;font-weight:700;">✕</button>
      </div>
      <div class="cg-nt-filter-bar">
        <span style="font-size:12.5px;font-weight:700;color:#1e3a8a;">🔍 விடை மீளாய்வு:</span>
        <button type="button" class="cg-nt-fbtn" id="cgFilterWrongBtn">❌ தவறானவை மட்டும்</button>
        <button type="button" class="cg-nt-fbtn" id="cgFilterAllBtn">📋 அனைத்தும் காட்டு</button>
        <button type="button" class="cg-nt-fbtn" id="cgJumpQuizBtn">⬇️ Quiz பகுதிக்குச் செல்</button>
      </div>
      <h4 style="margin:14px 0 8px 0;font-size:14px;color:#1e293b;">🏆 எனது முயற்சி வரலாறு (Score History)</h4>
      ${histHtml}
      <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between;border-top:1px solid #e2e8f0;padding-top:12px;">
        <a href="../index.html#my-scores" style="background:#1e3a8a;color:#fff;padding:8px 14px;border-radius:10px;font-size:13px;font-weight:700;text-decoration:none;">📊 அனைத்துப் பாட மதிப்பெண்கள்</a>
        <button type="button" onclick="document.getElementById('cgNcertModalBg').style.display='none'" style="background:#e2e8f0;color:#0f172a;border:none;padding:8px 14px;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer;">மூடு</button>
      </div>
    `;

    document.getElementById('cgFilterWrongBtn').onclick = () => { filterQuestions(true); modalBg.style.display = 'none'; };
    document.getElementById('cgFilterAllBtn').onclick = () => { filterQuestions(false); modalBg.style.display = 'none'; };
    document.getElementById('cgJumpQuizBtn').onclick = () => {
      modalBg.style.display = 'none';
      const q = document.querySelector('#quiz, #test, #testArea, #quizQuestions, #questions');
      if (q) q.scrollIntoView({ behavior: 'smooth' });
    };
  }

  function filterQuestions(wrongOnly) {
    // Works across Maths MCQ cards (.q-card, .question, .mcq, .quiz-item, #questions > div, #quizQuestions > div)
    const cards = document.querySelectorAll('#questions > div, #quizQuestions > div, .q-card, .question-card, .mcq-card, #reviewList > div, #reviewArea > div');
    if (!cards.length) return;
    let shown = 0;
    cards.forEach(c => {
      if (!wrongOnly) {
        c.style.display = '';
        shown++;
      } else {
        const txt = (c.innerText || '').toLowerCase();
        const isWrong = txt.includes('wrong') || txt.includes('incorrect') || txt.includes('✗') || txt.includes('✘') || txt.includes('❌') || c.querySelector('.wrong, .incorrect, [style*="dc2626"], [style*="ef4444"], [style*="b91c1c"]');
        c.style.display = isWrong ? '' : 'none';
        if (isWrong) shown++;
      }
    });
    if (wrongOnly && shown === 0) {
      cards.forEach(c => { c.style.display = ''; });
      alert('தவறான விடைகள் எதுவும் காணப்படவில்லை (அல்லது இன்னும் தேர்வை Submit செய்யவில்லை).');
    } else {
      const first = Array.from(cards).find(c => c.style.display !== 'none');
      if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  document.getElementById('cgNtOpenModal').addEventListener('click', () => {
    renderModal();
    modalBg.style.display = 'flex';
  });

  // Initial load of saved score
  updateTopBar(loadAll()[CH.id]);

  // Automatic Score Observer across all 28 Maths & Physics result containers
  const SCORE_SELECTORS = '#score, #scoreBox, #scorebox, #scorepill, #finalScore, #quizresult, #testResult, #practiceResult, #practiceScore, #result, #currentScore';
  function inspectElement(el) {
    if (!el) return;
    const txt = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!txt) return;
    // Match patterns like "Score: 42 / 100", "42/100", "Correct: 12 / 15", "You scored 14 out of 15"
    let m = txt.match(/(?:score|correct|marks|result|scored)[^0-9]{0,20}(\d+)\s*(?:\/|out of)\s*(\d+)/i);
    if (!m) m = txt.match(/\b(\d+)\s*\/\s*(\d+)\b/);
    if (m) {
      const s = parseInt(m[1], 10);
      const t = parseInt(m[2], 10);
      if (t >= 5 && s >= 0 && s <= t) {
        // Ignore initial "0 / 100" before any attempt unless text mentions submitted/completed/grade
        if (s === 0 && !/submit|complete|finish|result|grade|attempt/i.test(txt)) return;
        const mode = /practice/i.test(el.id || txt) ? 'Practice' : (t >= 50 ? 'Full Test' : 'Quiz');
        recordScore(s, t, mode);
      }
    }
  }

  const obs = new MutationObserver((mutations) => {
    for (const mut of mutations) {
      const target = mut.target.nodeType === 1 ? mut.target : mut.target.parentElement;
      if (!target) continue;
      const box = target.closest ? target.closest(SCORE_SELECTORS) : null;
      if (box) inspectElement(box);
    }
  });
  obs.observe(document.body, { childList: true, subtree: true, characterData: true });
})();
