/* cg.ceosvg.in — Shared Portal Common JavaScript (portal-common.js · v4.73) */

/* 1. Service Worker Registration */

if (!window.__ceosvgSwInit) { window.__ceosvgSwInit = true;
(function(){
  if (!("serviceWorker" in navigator)) return;
  if (location.protocol !== "https:" && location.hostname !== "localhost" && location.hostname !== "127.0.0.1") return;
  window.addEventListener("load", function() {
    navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(function(){});
  });
})();
}

/* 2. Universal Automatic Last-Updated Date Engine */

if (!window.__ceosvgDateInit) { window.__ceosvgDateInit = true;
/* ==========================================================================
   UNIVERSAL AUTOMATIC LAST-UPDATED DATE ENGINE (TAMIL & ENGLISH)
   Automatically updates #portalLastUpdatedDate & .footer-last-updated across all pages
   ========================================================================== */
(function() {
  var TAMIL_MONTHS = [
    "ஜனவரி", "பிப்ரவரி", "மார்ச்", "ஏப்ரல்", "மே", "ஜூன்",
    "ஜூலை", "ஆகஸ்ட்", "செப்டம்பர்", "அக்டோபர்", "நவம்பர்", "டிசம்பர்"
  ];
  var ENGLISH_MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  window.PORTAL_LAST_UPDATED = { day: 15, month: 11, year: 2026 };

  function getCurrentPortalDateParts() {
    return window.PORTAL_LAST_UPDATED;
  }

  window.updatePortalLastUpdatedDate = function(langOverride) {
    var pName = (window.location.pathname || "/").split("/").pop().toLowerCase();
    var isHome = (pName === "" || pName === "index.html") && (window.location.pathname || "/").indexOf("/ncert-mcqs") === -1;
    if (!isHome) {
      var nonHomeNodes = document.querySelectorAll(".footer-last-updated, #footerAutoUpdatedBadge");
      for (var k = 0; k < nonHomeNodes.length; k++) nonHomeNodes[k].style.display = "none";
      return;
    }
    var d = getCurrentPortalDateParts();
    var isEn = false;
    if (langOverride) {
      isEn = (langOverride === "en");
    } else {
      try {
        isEn = (localStorage.getItem("svgnext_lang") === "en") || (document.documentElement.lang === "en");
      } catch (e) {}
    }
    var formattedDate = isEn
      ? (d.day + " " + ENGLISH_MONTHS[d.month] + " " + d.year)
      : (d.day + " " + TAMIL_MONTHS[d.month] + " " + d.year);

    var dateNodes = document.querySelectorAll("#portalLastUpdatedDate, [data-auto-last-updated='date']");
    for (var i = 0; i < dateNodes.length; i++) {
      dateNodes[i].textContent = formattedDate;
      dateNodes[i].setAttribute("data-ta-date", d.day + " " + TAMIL_MONTHS[d.month] + " " + d.year);
      dateNodes[i].setAttribute("data-en-date", d.day + " " + ENGLISH_MONTHS[d.month] + " " + d.year);
    }

    var labelNodes = document.querySelectorAll(".auto-last-updated-label");
    for (var j = 0; j < labelNodes.length; j++) {
      labelNodes[j].textContent = isEn ? "Last Updated: " : "கடைசியாகப் புதுப்பிக்கப்பட்டது: ";
    }

    var badge = document.getElementById("footerAutoUpdatedBadge");
    if (badge && !badge.querySelector("#portalLastUpdatedDate")) {
      badge.innerHTML = '📅 <span class="auto-last-updated-label">' +
        (isEn ? 'Last Updated: ' : 'கடைசியாகப் புதுப்பிக்கப்பட்டது: ') +
        '</span><span id="portalLastUpdatedDate" data-auto-last-updated="date">' + formattedDate + '</span>';
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function() { window.updatePortalLastUpdatedDate(); });
  } else {
    window.updatePortalLastUpdatedDate();
  }

  document.addEventListener("click", function(e) {
    var btn = e.target && e.target.closest ? e.target.closest("#btnBilingualToggle, .lang-switch-btn") : null;
    if (btn) {
      setTimeout(function() { window.updatePortalLastUpdatedDate(); }, 60);
    }
  });
})();
}

/* 3. Universal Intl 9-Button Accessibility Toolbar */

(function() {
  if (window.__hasUniversalIntl9BtnToolbar) return;
  window.__hasUniversalIntl9BtnToolbar = true;

  var currentFontStep = 0;
  window.adjustPortalFontSize = window.adjustPortalFontSize || function(delta) {
    if (delta === 0) currentFontStep = 0;
    else currentFontStep = Math.max(-2, Math.min(3, currentFontStep + delta));
    var scale = 100 + (currentFontStep * 6);
    document.documentElement.style.fontSize = scale + "%";
    var btnNormal = document.getElementById("btnFontNormal");
    if (btnNormal) btnNormal.classList.toggle("active", currentFontStep === 0);
    try { localStorage.setItem("svgnext_font_step", String(currentFontStep)); } catch(e) {}
  };

  window.toggleHighContrastMode = window.toggleHighContrastMode || function() {
    var isHC = document.body.classList.toggle("high-contrast-mode");
    var btn = document.getElementById("btnHighContrast");
    if (btn) btn.classList.toggle("active", isHC);
    try { localStorage.setItem("svgnext_hc", isHC ? "1" : "0"); } catch(e) {}
  };

  window.toggleReadableSpacing = window.toggleReadableSpacing || function() {
    var isRS = document.body.classList.toggle("readable-spacing-mode");
    var btn = document.getElementById("btnReadableSpacing");
    if (btn) btn.classList.toggle("active", isRS);
    try { localStorage.setItem("svgnext_rs", isRS ? "1" : "0"); } catch(e) {}
  };

  var audioSpeaking = false;
  window.togglePortalAudioGuide = window.togglePortalAudioGuide || function() {
    var btn = document.getElementById("btnAudioGuide");
    if (!("speechSynthesis" in window)) {
      alert("உங்கள் உலாவியில் குரல் வழிகாட்டி வசதி (Web Speech Synthesis) இல்லை.");
      return;
    }
    if (audioSpeaking) {
      window.speechSynthesis.cancel();
      audioSpeaking = false;
      if (btn) {
        btn.classList.remove("active");
        btn.innerHTML = "🔊";
        btn.title = "பக்கத்தின் சுருக்கத்தைக் குரல் வழியாகக் கேட்க (Audio Screen Reader)";
      }
      return;
    }
    var titleText = document.title || "உயர்கல்வி மற்றும் வேலைவாய்ப்பு வழிகாட்டி";
    var h1El = document.querySelector("h1, .banner-main-title, .banner-title-tamil");
    var descEl = document.querySelector(".banner-desc, h2, p");
    var text = titleText + ". " + (h1El ? h1El.innerText : "") + ". " + (descEl ? descEl.innerText : "");
    var utter = new SpeechSynthesisUtterance(text.slice(0, 480));
    utter.lang = window.isEnglishMode ? "en-IN" : "ta-IN";
    utter.rate = 0.95;
    utter.onend = function() {
      audioSpeaking = false;
      if (btn) {
        btn.classList.remove("active");
        btn.innerHTML = "🔊";
        btn.title = "பக்கத்தின் சுருக்கத்தைக் குரல் வழியாகக் கேட்க (Audio Screen Reader)";
      }
    };
    audioSpeaking = true;
    if (btn) {
      btn.classList.add("active");
      btn.innerHTML = "⏹️";
      btn.title = "குரல் வழிகாட்டியை நிறுத்து (Stop Audio Guide)";
    }
    window.speechSynthesis.speak(utter);
  };

  var PORTAL_THEMES = [
    { cls: "", labelTa: "வண்ணம்: Neo-Aurora", labelEn: "Theme: Neo-Aurora" },
    { cls: "theme-emerald-luxe", labelTa: "வண்ணம்: Royal Emerald", labelEn: "Theme: Royal Emerald" },
    { cls: "theme-sunset-velvet", labelTa: "வண்ணம்: Sunset Velvet", labelEn: "Theme: Sunset Velvet" },
    { cls: "theme-cyber-dark", labelTa: "வண்ணம்: Cyber Dark", labelEn: "Theme: Cyber Dark" }
  ];
  var currentThemeIndex = 0;

  function applyThemeByIndex(idx) {
    currentThemeIndex = ((idx % PORTAL_THEMES.length) + PORTAL_THEMES.length) % PORTAL_THEMES.length;
    PORTAL_THEMES.forEach(function(t) {
      if (t.cls) document.body.classList.remove(t.cls);
    });
    var chosen = PORTAL_THEMES[currentThemeIndex];
    if (chosen.cls) document.body.classList.add(chosen.cls);
    var btn = document.getElementById("btnThemePalette");
    if (btn) {
      btn.innerHTML = "🎨";
      btn.title = window.isEnglishMode ? chosen.labelEn : chosen.labelTa;
    }
    try { localStorage.setItem("svgnext_theme_idx", String(currentThemeIndex)); } catch(e) {}
  }

  window.cyclePortalColorTheme = window.cyclePortalColorTheme || function() {
    applyThemeByIndex(currentThemeIndex + 1);
  };

  function ensureSubpageSearchModal() {
    var existing = document.getElementById("univSubpageSearchBackdrop");
    if (existing) return existing;
    var backdrop = document.createElement("div");
    backdrop.id = "univSubpageSearchBackdrop";
    backdrop.className = "univ-search-modal-backdrop";
    backdrop.innerHTML = [
      '<div class="univ-search-modal" role="dialog" aria-label="குரல் வழித் தேடல்">',
      '  <div class="univ-search-modal-header">',
      '    <div class="univ-search-modal-title">🎤 Voice & Instant Page Search • குரல் வழித் தேடல்</div>',
      '    <button type="button" class="univ-search-close-btn" id="univSearchCloseBtn">✕ Close / மூடுக</button>',
      '  </div>',
      '  <div class="univ-search-input-wrap">',
      '    <input type="text" id="univSearchInput" class="univ-search-input" placeholder="Type or speak to search this page / இப்பக்கத்தில் தேடவும்..." />',
      '  </div>',
      '  <div id="univSearchResults" class="univ-search-results">Search headings, tables & details on this page • இப்பக்கத்தில் உள்ள விவரங்களைத் தேடலாம்...</div>',
      '</div>'
    ].join("");
    document.body.appendChild(backdrop);

    document.getElementById("univSearchCloseBtn").onclick = function() {
      backdrop.classList.remove("open");
    };
    backdrop.addEventListener("click", function(e) {
      if (e.target === backdrop) backdrop.classList.remove("open");
    });

    var input = document.getElementById("univSearchInput");
    input.addEventListener("input", function() {
      runSubpageSearch(input.value);
    });
    return backdrop;
  }

  function runSubpageSearch(q) {
    var resBox = document.getElementById("univSearchResults");
    if (!resBox) return;
    var query = (q || "").trim().toLowerCase();
    if (!query) {
      resBox.innerHTML = "Search headings, tables & details on this page • இப்பக்கத்தில் உள்ள விவரங்களைத் தேடலாம்.";
      return;
    }
    var nodes = document.querySelectorAll("h1, h2, h3, h4, p, li, td, th, .resource-card, .card, .res-card");
    var hits = [];
    var seen = {};
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.closest("#intlAccessibilityToolbar") || el.closest("#univSubpageSearchBackdrop")) continue;
      var txt = (el.innerText || "").trim().replace(/\s+/g, " ");
      if (txt.length > 8 && txt.toLowerCase().indexOf(query) !== -1 && !seen[txt.slice(0, 80)]) {
        seen[txt.slice(0, 80)] = true;
        hits.push({ el: el, text: txt.slice(0, 160) });
        if (hits.length >= 12) break;
      }
    }
    if (!hits.length) {
      resBox.innerHTML = '<div>இப்பக்கத்தில் முடிவுகள் இல்லை. <a href="index.html" style="color:#4f46e5;font-weight:700;">🏠 முதன்மை வழிகாட்டிப் பக்கத்தில் தேட இங்கே சொடுக்கவும் →</a></div>';
      return;
    }
    resBox.innerHTML = "";
    hits.forEach(function(h) {
      var div = document.createElement("div");
      div.className = "univ-search-hit";
      div.textContent = h.text;
      div.onclick = function() {
        document.getElementById("univSubpageSearchBackdrop").classList.remove("open");
        h.el.scrollIntoView({ behavior: "smooth", block: "center" });
        var origBg = h.el.style.backgroundColor;
        h.el.style.transition = "background-color 0.4s ease";
        h.el.style.backgroundColor = "#fef08a";
        setTimeout(function() { h.el.style.backgroundColor = origBg; }, 2200);
      };
      resBox.appendChild(div);
    });
  }

  window.openVoiceSearchDirectly = window.openVoiceSearchDirectly || function() {
    var pageSearchInput = document.getElementById("searchInput") || document.getElementById("portalUniversalSearchInput");
    var modal = ensureSubpageSearchModal();
    modal.classList.add("open");
    var univInput = document.getElementById("univSearchInput");
    if (univInput) univInput.focus();

    var SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    var vBtn = document.getElementById("btnVoiceQuickSearch");
    if (!SpeechRec) return;
    try {
      var rec = new SpeechRec();
      rec.lang = window.isEnglishMode ? "en-IN" : "ta-IN";
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      if (vBtn) vBtn.innerHTML = "🔴";
      rec.onresult = function(event) {
        var transcript = event.results[0][0].transcript || "";
        if (univInput) {
          univInput.value = transcript;
          runSubpageSearch(transcript);
        }
        if (pageSearchInput) {
          pageSearchInput.value = transcript;
          pageSearchInput.dispatchEvent(new Event("input", { bubbles: true }));
        }
      };
      rec.onend = function() {
        if (vBtn) vBtn.innerHTML = "🎤";
      };
      rec.onerror = function() {
        if (vBtn) vBtn.innerHTML = "🎤";
      };
      rec.start();
    } catch(e) {}
  };

  window.isEnglishMode = false;
  var COMMON_TA_EN_PAIRS = [
    ["முகப்பு", "Home"],
    ["வழிகாட்டி முகப்பு", "Guidance Home"],
    ["தள வரைபடம்", "Sitemap"],
    ["முழு தள வரைபடம் (Sitemap)", "Complete Sitemap"],
    ["கல்வி வளங்கள்", "Educational Resources"],
    ["உயர்கல்வி வழிகாட்டி", "Higher Education Guide"],
    ["வேலைவாய்ப்பு", "Career & Employment"],
    ["கல்வி உதவித்தொகை", "Scholarships"],
    ["கல்விக் கடன்", "Education Loan"],
    ["நுழைவுத் தேர்வுகள்", "Entrance Exams"],
    ["கல்லூரிகள்", "Colleges"]
  ];

  window.toggleBilingualMode = window.toggleBilingualMode || function() {
    window.isEnglishMode = !window.isEnglishMode;
    var isEn = window.isEnglishMode;
    var btnLang = document.getElementById("btnBilingualToggle");
    if (btnLang) {
      btnLang.classList.toggle("active", isEn);
      btnLang.innerHTML = "🌐";
      btnLang.title = isEn ? "Language: English ⇄ தமிழ்" : "இருமொழி மாற்றி: தமிழ் ⇄ English";
    }
    var btnHC = document.getElementById("btnHighContrast");
    if (btnHC) btnHC.innerHTML = "🌓";
    var btnRS = document.getElementById("btnReadableSpacing");
    if (btnRS) btnRS.innerHTML = "📖";
    var btnAG = document.getElementById("btnAudioGuide");
    if (btnAG && !audioSpeaking) btnAG.innerHTML = "🔊";
    var btnVQ = document.getElementById("btnVoiceQuickSearch");
    if (btnVQ) btnVQ.innerHTML = "🎤";
    var btnTP = document.getElementById("btnThemePalette");
    if (btnTP) {
      var chosen = PORTAL_THEMES[currentThemeIndex];
      btnTP.innerHTML = "🎨";
      btnTP.title = isEn ? chosen.labelEn : chosen.labelTa;
    }

    var els = document.querySelectorAll("a, button, span.btn-text, .nav-btn");
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.closest("#intlAccessibilityToolbar")) continue;
      if (el.children.length === 0) {
        var txt = (el.textContent || "").trim();
        COMMON_TA_EN_PAIRS.forEach(function(pair) {
          if (isEn && txt === pair[0]) {
            el.setAttribute("data-orig-ta", txt);
            el.textContent = pair[1];
          } else if (!isEn && el.getAttribute("data-orig-ta")) {
            el.textContent = el.getAttribute("data-orig-ta");
          }
        });
      }
    }
    try { localStorage.setItem("svgnext_lang_en", isEn ? "1" : "0"); } catch(e) {}
  };

  function restorePrefs() {
    try {
      var fs = parseInt(localStorage.getItem("svgnext_font_step") || "0", 10);
      if (fs) window.adjustPortalFontSize(fs);
      if (localStorage.getItem("svgnext_hc") === "1") window.toggleHighContrastMode();
      if (localStorage.getItem("svgnext_rs") === "1") window.toggleReadableSpacing();
      var ti = parseInt(localStorage.getItem("svgnext_theme_idx") || "0", 10);
      if (ti > 0) applyThemeByIndex(ti);
    } catch(e) {}
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", restorePrefs);
  } else {
    restorePrefs();
  }
})();

/* 4. Sidebar Navigation Toggle */

if (typeof window.toggleSidebarMenu !== 'function') {
window.toggleSidebarMenu = function toggleSidebarMenu() {
  var sidebar = document.getElementById('desktopLeftSidebar');
  var backdrop = document.getElementById('sidebarBackdrop');
  if (sidebar) sidebar.classList.toggle('sidebar-open');
  if (backdrop) backdrop.classList.toggle('active');
}

function toggleAccordion(id) {
  var header = document.getElementById('acc-hdr-' + id);
  var content = document.getElementById('acc-cnt-' + id);
  if (header && content) {
    var isOpen = content.classList.contains('open');
    if (isOpen) {
      content.classList.remove('open');
      header.classList.remove('open');
    } else {
      content.classList.add('open');
      header.classList.add('open');
    }
  }
}

function toggleSubAccordion(id) {
  var header = document.getElementById('sub-hdr-' + id);
  var content = document.getElementById('sub-cnt-' + id);
  if (header && content) {
    var isOpen = content.classList.contains('open');
    if (isOpen) {
      content.classList.remove('open');
      header.classList.remove('open');
    } else {
      content.classList.add('open');
      header.classList.add('open');
    }
  }
}

document.addEventListener('DOMContentLoaded', function() {
  var rawPath = window.location.pathname;
  var currentPage = rawPath.substring(rawPath.lastIndexOf('/') + 1) || 'index.html';
  
  // Highlight active main button
  var mainBtns = document.querySelectorAll('.desktop-left-sidebar .sidebar-main-btn');
  mainBtns.forEach(function(btn) {
    var href = btn.getAttribute('href');
    if (href && href.split('#')[0] === currentPage) {
      btn.classList.add('active-page');
    }
  });

  // Highlight active sub-link and auto-expand parent accordion & nested sub-accordion
  var subLinks = document.querySelectorAll('.desktop-left-sidebar .sidebar-link');
  subLinks.forEach(function(l) {
    var href = l.getAttribute('href');
    if (href) {
      var baseHref = href.split('#')[0];
      if (baseHref === currentPage) {
        l.classList.add('active-page');
        
        // Open nested sub-accordion if inside one
        var parentNested = l.closest('.sidebar-nested-content');
        if (parentNested) {
          parentNested.classList.add('open');
          var subId = parentNested.id.replace('sub-cnt-', '');
          var subHdr = document.getElementById('sub-hdr-' + subId);
          if (subHdr) subHdr.classList.add('open');
        }

        // Open main accordion if inside one
        var parentContent = l.closest('.sidebar-accordion-content');
        if (parentContent) {
          parentContent.classList.add('open');
          var accId = parentContent.id.replace('acc-cnt-', '');
          var header = document.getElementById('acc-hdr-' + accId);
          if (header) header.classList.add('open');
        }
      }
    }
    l.addEventListener('click', function() {
      if (window.innerWidth <= 1024) toggleSidebarMenu();
    });
  });
});
}

/* 5. Creator Typewriter Animation & Back-To-Top */

if (!window.__ceosvgCreatorInit) { window.__ceosvgCreatorInit = true;
// Standardized Creator Typewriter Animation (Guaranteed Execution & Colors)
(function() {
  let hasTyped = false;
  const creatorSegments = [
    { text: "இணையதள வடிவமைப்பு: ", tag: "span", class: "creator-label" },
    { text: "கூ. பூவலிங்கம்", tag: "span", class: "creator-name-ta" },
    { text: ", பள்ளித் துணை ஆய்வாளர்  |  ", tag: "span", class: "creator-role" },
    { text: "K. Poovalingam", tag: "span", class: "creator-name-en" },
    { text: ", Deputy Inspector of Schools", tag: "span", class: "creator-role" }
  ];

  function runCreatorTypewriter() {
    if (hasTyped || window.__ceosvgCreatorTypedDone) return;
    window.__ceosvgCreatorTypedDone = true;
    const container = document.getElementById('creatorTypewriterTarget');
    const cursor = document.getElementById('creatorCursor');
    const phonePill = document.getElementById('footerPhonePill');
    if (!container) return;

    hasTyped = true;
    container.innerHTML = '';
    if (cursor) cursor.style.display = 'inline-block';
    if (phonePill) phonePill.style.display = 'none';

    let segIdx = 0;
    let charIdx = 0;
    let currentElem = null;

    function step() {
      if (segIdx >= creatorSegments.length) {
        if (cursor) {
          cursor.style.animation = 'none';
          cursor.style.opacity = '0';
          setTimeout(() => { if (cursor) cursor.remove(); }, 300);
        }
        if (phonePill) {
          phonePill.style.display = 'inline-flex';
          phonePill.style.opacity = '1';
        }
        return;
      }

      const seg = creatorSegments[segIdx];
      if (charIdx === 0) {
        currentElem = document.createElement(seg.tag);
        currentElem.className = seg.class;
        container.appendChild(currentElem);
      }

      currentElem.textContent += seg.text.charAt(charIdx);
      charIdx++;

      if (charIdx >= seg.text.length) {
        segIdx++;
        charIdx = 0;
      }

      setTimeout(step, 25);
    }

    step();
  }

  function initCreatorObserver() {
    const cardElem = document.querySelector('.creator-card');
    if (!cardElem) {
      setTimeout(runCreatorTypewriter, 500);
      return;
    }

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            runCreatorTypewriter();
            observer.disconnect();
          }
        });
      }, { threshold: 0.1 });
      observer.observe(cardElem);
      // Fallback timer: guarantees execution even if scroll event is missed
      setTimeout(runCreatorTypewriter, 3500);
    } else {
      setTimeout(runCreatorTypewriter, 500);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCreatorObserver);
  } else {
    initCreatorObserver();
  }
})();


  // Floating Back to Top Button Controller
  (function() {
    function setupBackToTop() {
      const btt = document.getElementById('floatingBackToTop');
      if (!btt) return;
      function checkScroll() {
        const scrollPos = window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
        if (scrollPos > 120) {
          btt.classList.add('visible');
        } else {
          btt.classList.remove('visible');
        }
      }
      window.addEventListener('scroll', checkScroll, { passive: true });
      checkScroll();
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', setupBackToTop);
    } else {
      setupBackToTop();
    }
  })();
}

/* 6. Floating Back-To-Top Button */

(function() {
  function initFloatingBtt() {
    var btt = document.getElementById('floatingBackToTop');
    if (!btt) return;
    function checkScroll() {
      var sy = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
      if (sy > 100) {
        btt.classList.add('visible');
      } else {
        btt.classList.remove('visible');
      }
    }
    window.addEventListener('scroll', checkScroll, { passive: true });
    btt.addEventListener('click', function(e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    checkScroll();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initFloatingBtt);
  } else {
    initFloatingBtt();
  }
})();

/* 7. Hybrid Bookmark (localStorage) + Optional Cloudflare D1 Cloud Sync (v4.73) */
(function() {
  if (window.__ceosvgBookmarkInit) return;
  window.__ceosvgBookmarkInit = true;

  var rawPath = (window.location.pathname || "").split("/").pop() || "index.html";
  if (rawPath === "portal_feedback.html" || rawPath === "student_queries.html") return;

  var LS_BM_KEY = "ceosvg_saved_bookmarks_v1";
  var LS_AUTH_KEY = "ceosvg_student_session_v1";

  function inferCategory(file) {
    if (file.indexOf("01_") === 0) return "நுழைவுத்தேர்வுகள்";
    if (file.indexOf("02_") === 0) return "நேரடிச் சேர்க்கை";
    if (file.indexOf("03_") === 0) return "கல்லூரிகள் அடைவு";
    if (file.indexOf("04_") === 0) return "அரசுத் தேர்வுகள்";
    if (file.indexOf("05_") === 0) return "திறன் & வேலைவாய்ப்பு";
    if (file.indexOf("06_") === 0) return "உதவி மையம்";
    if (file.indexOf("07_") === 0) return "கல்வி வளங்கள்";
    if (file.indexOf("neet") !== -1 || file.indexOf("choice_filling") !== -1) return "சாய்ஸ் ஃபில்லிங்";
    return "உயர்கல்வி வழிகாட்டி";
  }

  function getCurrentPageMeta() {
    var title = (document.title || rawPath).split("|")[0].trim();
    return {
      page_url: rawPath,
      course_title: title || rawPath,
      category: inferCategory(rawPath),
      saved_at: new Date().toISOString()
    };
  }

  function loadBookmarks() {
    try {
      var arr = JSON.parse(localStorage.getItem(LS_BM_KEY) || "[]");
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }

  function saveBookmarks(arr) {
    try { localStorage.setItem(LS_BM_KEY, JSON.stringify(arr)); } catch (e) {}
  }

  function loadSession() {
    try {
      var obj = JSON.parse(localStorage.getItem(LS_AUTH_KEY) || "null");
      return (obj && obj.token && obj.student) ? obj : null;
    } catch (e) { return null; }
  }

  function saveSession(obj) {
    try {
      if (!obj) localStorage.removeItem(LS_AUTH_KEY);
      else localStorage.setItem(LS_AUTH_KEY, JSON.stringify(obj));
    } catch (e) {}
  }

  function showToast(msg) {
    var el = document.getElementById("cgBmToast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(window.__cgBmToastTimer);
    window.__cgBmToastTimer = setTimeout(function() { el.classList.remove("show"); }, 2600);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function mergeBookmarks(localList, remoteList) {
    var map = {};
    (remoteList || []).forEach(function(it) { if (it && it.page_url) map[it.page_url] = it; });
    (localList || []).forEach(function(it) { if (it && it.page_url && !map[it.page_url]) map[it.page_url] = it; });
    return Object.keys(map).map(function(k) { return map[k]; });
  }

  function cloudSyncAdd(item) {
    var sess = loadSession();
    if (!sess) return;
    fetch("/api/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + sess.token },
      body: JSON.stringify(item)
    }).catch(function() {});
  }

  function cloudSyncDelete(pageUrl) {
    var sess = loadSession();
    if (!sess) return;
    fetch("/api/bookmarks?page_url=" + encodeURIComponent(pageUrl), {
      method: "DELETE",
      headers: { "Authorization": "Bearer " + sess.token }
    }).catch(function() {});
  }

  function initBookmarkUI() {
    if (document.getElementById("cgBmFab")) return;

    var fab = document.createElement("div");
    fab.id = "cgBmFab";
    fab.className = "cg-bm-fab no-print";
    fab.innerHTML =
      '<button type="button" class="cg-bm-btn" id="cgBmToggleBtn" title="Save this page • இந்தப் பக்கத்தைச் சேமிக்க"><span>⭐</span><span id="cgBmToggleTxt">சேமி</span></button>' +
      '<span class="cg-bm-divider"></span>' +
      '<button type="button" class="cg-bm-btn" id="cgBmOpenBtn" title="Saved Courses • சேமித்த படிப்புகள்"><span>📌</span><span class="cg-bm-count" id="cgBmCountBadge">0</span></button>';
    document.body.appendChild(fab);

    var toast = document.createElement("div");
    toast.id = "cgBmToast";
    toast.className = "cg-bm-toast no-print";
    document.body.appendChild(toast);

    var overlay = document.createElement("div");
    overlay.id = "cgBmOverlay";
    overlay.className = "cg-bm-overlay no-print";
    overlay.innerHTML =
      '<div class="cg-bm-modal" role="dialog" aria-label="எனது விருப்பப் படிப்புகள்">' +
        '<div class="cg-bm-hdr">' +
          '<h3>⭐ Saved Courses &amp; Portal Login • விருப்பப் படிப்புகள்</h3>' +
          '<button type="button" class="cg-bm-close" id="cgBmCloseBtn" aria-label="மூடு">✕</button>' +
        '</div>' +
        '<div class="cg-bm-body">' +
          '<div id="cgBmListWrap"></div>' +
          '<div class="cg-bm-actions">' +
            '<button type="button" class="cg-bm-wa" id="cgBmWaBtn">💬 Share via WhatsApp / வாட்ஸ்அப்பில் பகிர்</button>' +
          '</div>' +
          '<div class="cg-bm-cloud" id="cgBmCloudBox"></div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(overlay);

    var authMode = "login";

    function updateFabState() {
      var list = loadBookmarks();
      var saved = list.some(function(it) { return it.page_url === rawPath; });
      var tBtn = document.getElementById("cgBmToggleBtn");
      var tTxt = document.getElementById("cgBmToggleTxt");
      var cnt = document.getElementById("cgBmCountBadge");
      if (tBtn) tBtn.classList.toggle("is-saved", saved);
      if (tTxt) tTxt.textContent = saved ? "Saved • சேமிக்கப்பட்டது" : "Save • சேமி";
      if (cnt) cnt.textContent = String(list.length);
      updateHeaderPill(list.length);
    }

    function updateHeaderPill(count) {
      var hp = document.getElementById("cgHdrAuthPill");
      if (!hp) return;
      var sess = loadSession();
      if (sess && sess.student) {
        hp.classList.add("is-logged-in");
        var shortName = String(sess.student.name || "Student").slice(0, 18);
        hp.innerHTML = '<span class="cg-hdr-auth-dot"></span><span>👤 ' + escapeHtml(shortName) + '</span><span class="cg-bm-count">⭐ ' + count + '</span>';
        hp.title = "My Account & Saved Courses • எனது கணக்கு";
      } else {
        hp.classList.remove("is-logged-in");
        hp.innerHTML = '<span>👤</span><span>Login / Register • உள்நுழைக / பதிவு</span>' + (count > 0 ? '<span class="cg-bm-count">⭐ ' + count + '</span>' : '');
        hp.title = "Login / Register • மாணவர் / பள்ளி / பொதுமக்கள் உள்நுழைவு (Cloudflare D1)";
      }
    }

    function injectHeaderPill() {
      if (document.getElementById("cgHdrAuthPill")) return;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.id = "cgHdrAuthPill";
      btn.className = "cg-hdr-auth-pill no-print";
      btn.onclick = function() {
        renderList();
        renderCloudBox();
        overlay.classList.add("open");
        var cb = document.getElementById("cgBmCloudBox");
        if (cb && cb.scrollIntoView) setTimeout(function() { cb.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, 60);
      };
      var hdr = document.querySelector("header.portal-top-frame");
      if (hdr) {
        if (hdr.querySelector(".top-frame-side-btn")) btn.classList.add("has-home-btn");
        hdr.appendChild(btn);
      } else {
        var tb = document.getElementById("intlAccessibilityToolbar");
        if (tb && tb.parentNode) {
          var bar = document.createElement("div");
          bar.className = "cg-hdr-auth-fallback-bar no-print";
          bar.appendChild(btn);
          tb.parentNode.insertBefore(bar, tb.nextSibling);
        }
      }
    }
    injectHeaderPill();

    var activeLoginRole = "student"; // 'student' | 'school' | 'public' | 'ceo' | 'admin'

    function renderCloudBox() {
      var box = document.getElementById("cgBmCloudBox");
      if (!box) return;
      var sess = loadSession();
      if (sess) {
        var isPub = sess.role === "public";
        var uObj = isPub ? (sess.user || {}) : (sess.student || {});
        var idLbl = isPub ? ("📱 " + escapeHtml(uObj.mobile || "")) : ("🆔 EMIS: " + escapeHtml(uObj.emis_id || uObj.mobile || ""));
        var badgeTxt = isPub ? "👥 Public Account • பொதுமக்கள் கணக்கு" : "🎓 Student EMIS • மாணவர் கணக்கு (Cloud D1)";
        box.innerHTML =
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
            '<div>' +
              '<div style="font-size:0.84rem;font-weight:800;color:#065f46;">☁️ ' + badgeTxt + '</div>' +
              '<div style="font-size:0.78rem;color:#334155;margin-top:2px;">👤 ' + escapeHtml(uObj.name || "") + ' • ' + idLbl + (uObj.class_group ? (' • ' + escapeHtml(uObj.class_group)) : '') + (isPub && uObj.location ? (' • ' + escapeHtml(uObj.location)) : '') + '</div>' +
              (!isPub && uObj.school_name ? ('<div style="font-size:0.74rem;color:#1e40af;margin-top:2px;font-weight:700;">🏫 ' + escapeHtml(uObj.school_name) + (uObj.block_name ? (' (' + escapeHtml(uObj.block_name) + ')') : '') + '</div>') : '') +
            '</div>' +
            '<button type="button" id="cgBmLogoutBtn" style="background:#e2e8f0;color:#0f172a;border:none;border-radius:8px;padding:6px 12px;font-size:0.76rem;font-weight:800;cursor:pointer;">Logout / வெளியேறு</button>' +
          '</div>';
        document.getElementById("cgBmLogoutBtn").onclick = function() {
          saveSession(null);
          renderCloudBox();
          updateFabState();
          showToast("Logged out / வெளியேறப்பட்டது");
        };
        return;
      }

      function roleBtn(role, icon, en, ta, color) {
        var active = activeLoginRole === role;
        return '<button type="button" class="cg-role-pill" data-role="' + role + '" style="padding:7px 4px;border-radius:10px;cursor:pointer;text-align:center;line-height:1.25;border:1.5px solid ' +
          (active ? (color + ';background:' + color + ';color:#fff;box-shadow:0 3px 10px rgba(15,23,42,0.16);') : '#cbd5e1;background:#fff;color:#1e293b;') + '">' +
          '<div style="font-size:0.78rem;font-weight:800;">' + icon + ' ' + en + '</div>' +
          '<div style="font-size:0.64rem;font-weight:600;opacity:' + (active ? '0.92' : '0.72') + ';">' + ta + '</div>' +
        '</button>';
      }

      var rolePills =
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(84px,1fr));gap:6px;margin:8px 0 11px;">' +
          roleBtn("student", "🎓", "Student", "மாணவர்", "#4f46e5") +
          roleBtn("school", "🏫", "School", "பள்ளி", "#0f766e") +
          roleBtn("public", "👥", "Public", "பொதுமக்கள்", "#0284c7") +
          roleBtn("ceo", "🏛️", "CEO", "மாவட்ட CEO", "#1e3a8a") +
          roleBtn("admin", "⚙️", "Admin", "நிர்வாகி", "#7c3aed") +
        '</div>';

      var formHtml = "";
      if (activeLoginRole === "student") {
        formHtml =
          '<div class="cg-bm-tabs">' +
            '<button type="button" class="cg-bm-tab ' + (authMode === "login" ? "active" : "") + '" id="cgBmTabLogin">Login / உள்நுழைவு</button>' +
            '<button type="button" class="cg-bm-tab ' + (authMode === "register" ? "active" : "") + '" id="cgBmTabReg">New Register / புதிய பதிவு</button>' +
          '</div>' +
          '<form id="cgBmAuthForm">' +
            (authMode === "register" ? '<input class="cg-bm-input" id="cgBmName" type="text" placeholder="Student Name / மாணவர் பெயர்" required maxlength="80"/>' : '') +
            '<input class="cg-bm-input" id="cgBmMobile" type="tel" inputmode="numeric" placeholder="10-Digit EMIS ID / 10-இலக்க EMIS எண்" required maxlength="10"/>' +
            (authMode === "register" ? (
              '<select class="cg-bm-input" id="cgBmBlock" style="background:#fff;"><option value="">📍 Select Block / ஒன்றியம் தேர்வு செய்க</option></select>' +
              '<input class="cg-bm-input" id="cgBmSchoolSearch" type="search" placeholder="🔍 Search School (English / தமிழ்)..." autocomplete="off"/>' +
              '<select class="cg-bm-input" id="cgBmSchool" style="background:#fff;"><option value="">🏫 Select School / பள்ளியைத் தேர்வு செய்க</option></select>' +
              '<input class="cg-bm-input" id="cgBmSchoolOther" type="text" placeholder="Other School Name / பிற பள்ளி பெயர்" maxlength="140" style="display:none;"/>' +
              '<input class="cg-bm-input" id="cgBmGroup" type="text" placeholder="Class &amp; Group (e.g. 12 Bio-Maths / 11 CS)" maxlength="60"/>'
            ) : '') +
            '<input class="cg-bm-input" id="cgBmPin" type="password" inputmode="numeric" placeholder="4-Digit PIN / 4-இலக்க PIN" required maxlength="4"/>' +
            '<button type="submit" class="cg-bm-submit" id="cgBmAuthSubmit">' + (authMode === "register" ? "Register with EMIS / பதிவு செய்க" : "Student Login / மாணவர் உள்நுழைவு") + '</button>' +
            '<div style="font-size:0.72rem;color:#475569;margin-top:6px;">💡 Forgot PIN? Reset via your <strong>School Login</strong> (PIN மறந்தால் பள்ளி உள்நுழைவில் புதிய PIN பெறலாம்).</div>' +
            '<div class="cg-bm-msg" id="cgBmAuthMsg"></div>' +
          '</form>';
      } else if (activeLoginRole === "public") {
        formHtml =
          '<div class="cg-bm-tabs">' +
            '<button type="button" class="cg-bm-tab ' + (authMode === "login" ? "active" : "") + '" id="cgBmTabLogin">Login / உள்நுழைவு</button>' +
            '<button type="button" class="cg-bm-tab ' + (authMode === "register" ? "active" : "") + '" id="cgBmTabReg">New Register / புதிய பதிவு</button>' +
          '</div>' +
          '<form id="cgBmPublicForm">' +
            (authMode === "register" ? '<input class="cg-bm-input" id="cgPubName" type="text" placeholder="Full Name (Parent / Public) / பெயர்" required maxlength="80"/>' : '') +
            '<input class="cg-bm-input" id="cgPubMobile" type="tel" inputmode="numeric" placeholder="10-Digit Mobile Number / 10-இலக்க அலைபேசி" required maxlength="10"/>' +
            (authMode === "register" ? '<input class="cg-bm-input" id="cgPubLoc" type="text" placeholder="Town / Block (Optional) / ஊர்" maxlength="80"/>' : '') +
            '<input class="cg-bm-input" id="cgPubPin" type="password" inputmode="numeric" placeholder="4-Digit PIN / 4-இலக்க PIN" required maxlength="4"/>' +
            '<button type="submit" class="cg-bm-submit" style="background:#0284c7;" id="cgPubSubmit">' + (authMode === "register" ? "Public Register / பொதுமக்கள் பதிவு" : "Public Login / பொதுமக்கள் உள்நுழைவு") + '</button>' +
            '<div class="cg-bm-msg" id="cgBmAuthMsg"></div>' +
          '</form>';
      } else if (activeLoginRole === "school") {
        formHtml =
          '<form id="cgBmSchoolForm">' +
            '<div style="font-size:0.74rem;background:#f0fdfa;border:1px solid #99f6e4;color:#0f766e;padding:6px 9px;border-radius:8px;margin-bottom:8px;font-weight:700;">🔗 portal.ceosvg.in உள்நுழைவு (U.No / UDISE + கடவுச்சொல் / 6-இலக்க PIN)</div>' +
            '<input class="cg-bm-input" id="cgSchUdise" type="text" placeholder="School U.No or 11-Digit UDISE / பள்ளி U.No அல்லது UDISE" required maxlength="20"/>' +
            '<div style="position:relative;margin-bottom:8px;">' +
              '<input class="cg-bm-input" id="cgSchPwd" type="password" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="portal.ceosvg.in Password / 6-Digit PIN • கடவுச்சொல்" required style="margin-bottom:0 !important;padding-right:42px !important;"/>' +
              '<button type="button" data-eye-for="cgSchPwd" title="Show/Hide Password" style="position:absolute;right:8px;top:50%;transform:translateY(-50%);background:none;border:none;cursor:pointer;font-size:1rem;padding:2px 6px;color:#475569;">👁️</button>' +
            '</div>' +
            '<button type="submit" class="cg-bm-submit" style="background:#0f766e;" id="cgSchSubmit">🏫 Open School Dashboard / பள்ளிப் பலகை திறக்க</button>' +
            '<div style="font-size:0.72rem;color:#475569;margin-top:6px;">Use your <a href="https://portal.ceosvg.in/" target="_blank" rel="noopener" style="color:#0f766e;font-weight:700;">portal.ceosvg.in</a> credentials to view students &amp; MCQ reports.</div>' +
            '<div class="cg-bm-msg" id="cgBmAuthMsg"></div>' +
          '</form>';
      } else if (activeLoginRole === "ceo") {
        formHtml =
          '<form id="cgBmCeoForm">' +
            '<div style="position:relative;margin-bottom:8px;">' +
              '<input class="cg-bm-input" id="cgCeoPwd" type="password" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="CEO Password / கடவுச்சொல்" required style="margin-bottom:0 !important;padding-right:42px !important;"/>' +
              '<button type="button" data-eye-for="cgCeoPwd" title="Show/Hide Password" style="position:absolute;right:8px;top:50%;transform:translateY(-50%);background:none;border:none;cursor:pointer;font-size:1rem;padding:2px 6px;color:#475569;">👁️</button>' +
            '</div>' +
            '<button type="submit" class="cg-bm-submit" style="background:#1e3a8a;" id="cgCeoSubmit">🏛️ Open CEO Dashboard / CEO பலகை</button>' +
            '<div style="font-size:0.72rem;color:#475569;margin-top:6px;">District Executive Overview: State Board HSS Schools.</div>' +
            '<div class="cg-bm-msg" id="cgBmAuthMsg"></div>' +
          '</form>';
      } else if (activeLoginRole === "admin") {
        formHtml =
          '<form id="cgBmAdminForm">' +
            '<div style="position:relative;margin-bottom:8px;">' +
              '<input class="cg-bm-input" id="cgAdmKey" type="password" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="Admin Password (ADMIN_KEY) / நிர்வாகி கடவுச்சொல்" required style="margin-bottom:0 !important;padding-right:42px !important;"/>' +
              '<button type="button" data-eye-for="cgAdmKey" title="Show/Hide Password" style="position:absolute;right:8px;top:50%;transform:translateY(-50%);background:none;border:none;cursor:pointer;font-size:1rem;padding:2px 6px;color:#475569;">👁️</button>' +
            '</div>' +
            '<button type="submit" class="cg-bm-submit" style="background:#7c3aed;" id="cgAdmSubmit">⚙️ Open Admin Dashboard / நிர்வாகி பலகை திறக்க</button>' +
            '<div class="cg-bm-msg" id="cgBmAuthMsg"></div>' +
          '</form>';
      }

      box.innerHTML =
        '<div style="font-size:0.84rem;font-weight:800;color:#1e3a8a;">🔐 Portal Login (5-Role Access) • ஒருங்கிணைந்த உள்நுழைவு</div>' +
        rolePills + formHtml;

      box.querySelectorAll(".cg-role-pill").forEach(function(p) {
        p.onclick = function() {
          activeLoginRole = p.getAttribute("data-role") || "student";
          renderCloudBox();
        };
      });
      box.querySelectorAll("[data-eye-for]").forEach(function(eyeBtn) {
        eyeBtn.onclick = function() {
          var target = document.getElementById(eyeBtn.getAttribute("data-eye-for"));
          if (!target) return;
          var isPwd = target.type === "password";
          target.type = isPwd ? "text" : "password";
          eyeBtn.textContent = isPwd ? "🙈" : "👁️";
          target.focus();
        };
      });

      var tabLogin = document.getElementById("cgBmTabLogin");
      var tabReg = document.getElementById("cgBmTabReg");
      if (tabLogin) tabLogin.onclick = function() { authMode = "login"; renderCloudBox(); };
      if (tabReg) tabReg.onclick = function() { authMode = "register"; renderCloudBox(); };

      if (activeLoginRole === "student" && authMode === "register") {
        (function initSchoolPicker() {
          var blockSel = document.getElementById("cgBmBlock");
          var searchInp = document.getElementById("cgBmSchoolSearch");
          var schoolSel = document.getElementById("cgBmSchool");
          var otherInp = document.getElementById("cgBmSchoolOther");
          if (!blockSel || !schoolSel) return;

          function populate(list) {
            window.__cgSchoolsCache = list || [];
            var blocks = [];
            list.forEach(function(s) {
              if (s.block_name && blocks.indexOf(s.block_name) === -1) blocks.push(s.block_name);
            });
            blocks.sort();
            blockSel.innerHTML = '<option value="">📍 All Blocks / அனைத்து ஒன்றியங்கள் (' + blocks.length + ')</option>' +
              blocks.map(function(b) { return '<option value="' + escapeHtml(b) + '">' + escapeHtml(b) + '</option>'; }).join('') +
              '<option value="__OTHER__">Other District / Private (பிற பள்ளி)</option>';

            function filterSchools() {
              var b = blockSel.value;
              var q = (searchInp.value || "").trim().toLowerCase();
              if (b === "__OTHER__") {
                schoolSel.innerHTML = '<option value="__OTHER__">Other School (Enter below)</option>';
                otherInp.style.display = "block";
                return;
              }
              otherInp.style.display = "none";
              var filtered = list.filter(function(s) {
                if (b && s.block_name !== b) return false;
                if (q) {
                  var hay = ((s.school_name_en || "") + " " + (s.school_name_ta || "") + " " + (s.udise || "") + " " + (s.block_name || "")).toLowerCase();
                  if (hay.indexOf(q) === -1) return false;
                }
                return true;
              });
              schoolSel.innerHTML = '<option value="">🏫 Select School / பள்ளி தேர்வு (' + filtered.length + ')</option>' +
                filtered.slice(0, 320).map(function(s) {
                  var lbl = (s.school_name_en || '') + (s.school_name_ta ? (' — ' + s.school_name_ta) : '') + (s.level ? (' [' + s.level + ']') : '');
                  return '<option value="' + escapeHtml(s.udise) + '" data-name="' + escapeHtml(s.school_name_en || s.school_name_ta) + '" data-block="' + escapeHtml(s.block_name || '') + '">' + escapeHtml(lbl) + '</option>';
                }).join('') +
                '<option value="__OTHER__">Not Listed — Other School</option>';
            }

            blockSel.onchange = filterSchools;
            searchInp.oninput = filterSchools;
            schoolSel.onchange = function() {
              otherInp.style.display = (schoolSel.value === "__OTHER__") ? "block" : "none";
            };
            filterSchools();
          }

          if (window.__cgSchoolsCache && window.__cgSchoolsCache.length) {
            populate(window.__cgSchoolsCache);
            return;
          }
          fetch("/api/schools").then(function(r) { return r.json(); }).then(function(d) {
            if (d && d.ok && Array.isArray(d.schools) && d.schools.length) {
              populate(d.schools);
            } else {
              return fetch("/sivagangai_schools.json").then(function(r2) { return r2.json(); }).then(populate);
            }
          }).catch(function() {
            fetch("/sivagangai_schools.json").then(function(r2) { return r2.json(); }).then(populate).catch(function() {});
          });
        })();
      }

      var stuForm = document.getElementById("cgBmAuthForm");
      if (stuForm) {
        stuForm.onsubmit = function(e) {
          e.preventDefault();
          var msgEl = document.getElementById("cgBmAuthMsg");
          var btn = document.getElementById("cgBmAuthSubmit");
          var emisId = (document.getElementById("cgBmMobile").value || "").replace(/\D/g, "");
          var pin = (document.getElementById("cgBmPin").value || "").trim();
          var payload = { action: authMode, emis_id: emisId, mobile: emisId, pin: pin };
          if (authMode === "register") {
            payload.name = (document.getElementById("cgBmName").value || "").trim();
            payload.class_group = (document.getElementById("cgBmGroup").value || "").trim();
            var schSel = document.getElementById("cgBmSchool");
            var blkSel = document.getElementById("cgBmBlock");
            var othInp = document.getElementById("cgBmSchoolOther");
            if (schSel && schSel.value && schSel.value !== "__OTHER__") {
              var opt = schSel.options[schSel.selectedIndex];
              payload.school_udise = schSel.value;
              payload.school_name = (opt && opt.getAttribute("data-name")) || opt.textContent || "";
              payload.block_name = (opt && opt.getAttribute("data-block")) || (blkSel ? blkSel.value : "");
            } else if (othInp && othInp.value.trim()) {
              payload.school_udise = "";
              payload.school_name = othInp.value.trim();
              payload.block_name = (blkSel && blkSel.value && blkSel.value !== "__OTHER__") ? blkSel.value : "Other";
            }
          }
          btn.disabled = true;
          msgEl.style.color = "#1e3a8a";
          msgEl.textContent = "Connecting... / இணைக்கப்படுகிறது...";

          fetch("/api/auth", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          })
          .then(function(r) { return r.json().then(function(d) { return { status: r.status, data: d }; }); })
          .then(function(res) {
            btn.disabled = false;
            if (!res.data || !res.data.ok) {
              msgEl.style.color = "#b91c1c";
              msgEl.textContent = (res.data && res.data.error) || "Login failed / உள்நுழைவு தோல்வி.";
              return;
            }
            saveSession({ role: "student", token: res.data.token, student: res.data.student });
            var localList = loadBookmarks();
            var merged = mergeBookmarks(localList, res.data.bookmarks || []);
            saveBookmarks(merged);
            updateFabState();
            renderList();
            renderCloudBox();
            showToast("🎓 Student EMIS Connected!");
            if (localList.length > 0) {
              fetch("/api/bookmarks", {
                method: "POST",
                headers: { "Content-Type": "application/json", "Authorization": "Bearer " + res.data.token },
                body: JSON.stringify({ items: localList })
              }).catch(function() {});
            }
          })
          .catch(function() {
            btn.disabled = false;
            msgEl.style.color = "#b45309";
            msgEl.textContent = "Network error / இணைய இணைப்புப் பிழை.";
          });
        };
      }

      var pubForm = document.getElementById("cgBmPublicForm");
      if (pubForm) {
        pubForm.onsubmit = function(e) {
          e.preventDefault();
          var msgEl = document.getElementById("cgBmAuthMsg");
          var btn = document.getElementById("cgPubSubmit");
          var payload = {
            action: authMode,
            mobile: (document.getElementById("cgPubMobile").value || "").replace(/\D/g, ""),
            pin: (document.getElementById("cgPubPin").value || "").trim()
          };
          if (authMode === "register") {
            payload.name = (document.getElementById("cgPubName").value || "").trim();
            payload.location = (document.getElementById("cgPubLoc").value || "").trim();
          }
          btn.disabled = true;
          msgEl.style.color = "#0284c7";
          msgEl.textContent = "Connecting... / இணைக்கப்படுகிறது...";
          fetch("/api/public-auth", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          })
          .then(function(r) { return r.json(); })
          .then(function(d) {
            btn.disabled = false;
            if (!d || !d.ok) { msgEl.style.color = "#b91c1c"; msgEl.textContent = (d && d.error) || "Failed."; return; }
            saveSession({ role: "public", token: d.token, user: d.user, student: { name: d.user.name, mobile: d.user.mobile } });
            var localList = loadBookmarks();
            saveBookmarks(mergeBookmarks(localList, d.bookmarks || []));
            updateFabState();
            renderList();
            renderCloudBox();
            showToast("👥 Public Account Connected!");
          })
          .catch(function() { btn.disabled = false; msgEl.style.color = "#b91c1c"; msgEl.textContent = "Network error."; });
        };
      }

      var schForm = document.getElementById("cgBmSchoolForm");
      if (schForm) {
        schForm.onsubmit = function(e) {
          e.preventDefault();
          var msgEl = document.getElementById("cgBmAuthMsg");
          var btn = document.getElementById("cgSchSubmit");
          btn.disabled = true;
          msgEl.style.color = "#0f766e";
          msgEl.textContent = "Verifying... / சரிபார்க்கப்படுகிறது...";
          fetch("/api/school-auth", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "login",
              login_id: (document.getElementById("cgSchUdise").value || "").trim(),
              password: (document.getElementById("cgSchPwd").value || "").trim()
            })
          })
          .then(function(r) { return r.json(); })
          .then(function(d) {
            btn.disabled = false;
            if (!d || !d.ok) { msgEl.style.color = "#b91c1c"; msgEl.textContent = (d && d.error) || "Login failed."; return; }
            var str = JSON.stringify({ token: d.token, school: d.school });
            sessionStorage.setItem("ceosvg_school_session_v1", str);
            localStorage.setItem("ceosvg_school_session_v1", str);
            window.location.href = "/school-dashboard.html";
          })
          .catch(function() { btn.disabled = false; msgEl.style.color = "#b91c1c"; msgEl.textContent = "Network error."; });
        };
      }

      var ceoForm = document.getElementById("cgBmCeoForm");
      if (ceoForm) {
        ceoForm.onsubmit = function(e) {
          e.preventDefault();
          var msgEl = document.getElementById("cgBmAuthMsg");
          var btn = document.getElementById("cgCeoSubmit");
          btn.disabled = true;
          msgEl.style.color = "#1e3a8a";
          msgEl.textContent = "Verifying... / சரிபார்க்கப்படுகிறது...";
          fetch("/api/ceo-auth", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "login",
              password: (document.getElementById("cgCeoPwd").value || "").trim()
            })
          })
          .then(function(r) { return r.json(); })
          .then(function(d) {
            btn.disabled = false;
            if (!d || !d.ok) { msgEl.style.color = "#b91c1c"; msgEl.textContent = (d && d.error) || "Login failed."; return; }
            var str = JSON.stringify({ token: d.token, ceo: d.ceo });
            sessionStorage.setItem("ceosvg_ceo_session_v1", str);
            localStorage.setItem("ceosvg_ceo_session_v1", str);
            window.location.href = "/ceo-dashboard.html";
          })
          .catch(function() { btn.disabled = false; msgEl.style.color = "#b91c1c"; msgEl.textContent = "Network error."; });
        };
      }

      var admForm = document.getElementById("cgBmAdminForm");
      if (admForm) {
        admForm.onsubmit = function(e) {
          e.preventDefault();
          var msgEl = document.getElementById("cgBmAuthMsg");
          var btn = document.getElementById("cgAdmSubmit");
          var k = (document.getElementById("cgAdmKey").value || "").trim();
          btn.disabled = true;
          msgEl.style.color = "#7c3aed";
          msgEl.textContent = "Verifying... / சரிபார்க்கப்படுகிறது...";
          fetch("/api/admin-data", { headers: { "x-admin-key": k }, cache: "no-store" })
          .then(function(r) {
            return r.text().then(function(txt) {
              var d = null;
              try { d = JSON.parse(txt); } catch (e) {}
              if (!d) {
                throw new Error("HTTP " + r.status + (r.status === 404 ? " (API route not deployed)" : " (Non-JSON server response)"));
              }
              return { ok: r.ok, status: r.status, data: d };
            });
          })
          .then(function(res) {
            btn.disabled = false;
            var d = res.data;
            if (!res.ok || !d || !d.ok) {
              msgEl.style.color = "#b91c1c";
              msgEl.textContent = (d && d.error) || ("Login failed (HTTP " + res.status + ").");
              return;
            }
            sessionStorage.setItem("ceosvg_admin_key_v1", k);
            window.location.href = "/admin.html";
          })
          .catch(function(err) {
            btn.disabled = false;
            msgEl.style.color = "#b91c1c";
            msgEl.textContent = (err && err.message && err.message.indexOf("HTTP ") === 0)
              ? ("Server Error: " + err.message)
              : ("Network error (இணைய இணைப்பு / சர்வர் பிழை): " + ((err && err.message) || "Failed to fetch"));
          });
        };
      }
    }

    function renderList() {
      var wrap = document.getElementById("cgBmListWrap");
      if (!wrap) return;
      var list = loadBookmarks();
      if (!list.length) {
        wrap.innerHTML = '<div style="text-align:center;padding:18px 10px;color:#64748b;font-size:0.84rem;">No courses saved yet • இன்னும் எந்தப் படிப்பும் சேமிக்கப்படவில்லை.<br/>பிடித்த பக்கங்களில் கீழே உள்ள <b>⭐ சேமி</b> பொத்தானை அழுத்தவும்.</div>';
        return;
      }
      wrap.innerHTML = list.map(function(it) {
        return '<div class="cg-bm-item">' +
          '<div><a href="./' + escapeHtml(it.page_url) + '">' + escapeHtml(it.course_title) + '</a><div><span class="cg-bm-cat">' + escapeHtml(it.category || "வழிகாட்டி") + '</span></div></div>' +
          '<button type="button" class="cg-bm-del" data-del-url="' + escapeHtml(it.page_url) + '">Remove / நீக்கு</button>' +
        '</div>';
      }).join("");

      wrap.querySelectorAll("[data-del-url]").forEach(function(b) {
        b.onclick = function() {
          var u = b.getAttribute("data-del-url");
          var next = loadBookmarks().filter(function(x) { return x.page_url !== u; });
          saveBookmarks(next);
          cloudSyncDelete(u);
          updateFabState();
          renderList();
          showToast("Removed from list • பட்டியலில் இருந்து நீக்கப்பட்டது");
        };
      });
    }

    document.getElementById("cgBmToggleBtn").onclick = function() {
      var list = loadBookmarks();
      var exists = list.some(function(it) { return it.page_url === rawPath; });
      if (exists) {
        saveBookmarks(list.filter(function(it) { return it.page_url !== rawPath; }));
        cloudSyncDelete(rawPath);
        showToast("⭐ Removed from saved • சேமிப்பிலிருந்து நீக்கப்பட்டது");
      } else {
        var meta = getCurrentPageMeta();
        list.unshift(meta);
        saveBookmarks(list);
        cloudSyncAdd(meta);
        showToast("⭐ Saved to bookmarks! • விருப்பப் படிப்புகளில் சேமிக்கப்பட்டது!");
      }
      updateFabState();
    };

    document.getElementById("cgBmOpenBtn").onclick = function() {
      renderList();
      renderCloudBox();
      overlay.classList.add("open");
    };

    document.getElementById("cgBmCloseBtn").onclick = function() { overlay.classList.remove("open"); };
    overlay.onclick = function(e) { if (e.target === overlay) overlay.classList.remove("open"); };

    document.getElementById("cgBmWaBtn").onclick = function() {
      var list = loadBookmarks();
      if (!list.length) { showToast("Save at least 1 page first to share • பகிர முதலில் 1 பக்கத்தைச் சேமிக்கவும்"); return; }
      var lines = ["⭐ *எனது உயர்கல்வி விருப்பப் படிப்புகள் (cg.ceosvg.in)*", ""];
      list.forEach(function(it, idx) {
        lines.push((idx + 1) + ". " + it.course_title);
        lines.push("   https://cg.ceosvg.in/" + it.page_url);
      });
      window.open("https://wa.me/?text=" + encodeURIComponent(lines.join("\n")), "_blank", "noopener,noreferrer");
    };

    updateFabState();

    // Background silent Cloud sync if already logged in
    var sess = loadSession();
    if (sess) {
      fetch(sess.role === "public" ? "/api/public-auth" : "/api/auth", { headers: { "Authorization": "Bearer " + sess.token } })
        .then(function(r) { return r.ok ? r.json() : null; })
        .then(function(d) {
          if (d && d.ok && Array.isArray(d.bookmarks)) {
            saveBookmarks(mergeBookmarks(loadBookmarks(), d.bookmarks));
            updateFabState();
          }
        })
        .catch(function() {});
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initBookmarkUI);
  } else {
    initBookmarkUI();
  }
})();


/* =========================================================================
   v4.73: LIVE PORTAL NOTIFICATIONS FOR REGISTERED STUDENTS & PUBLIC USERS
   ========================================================================= */
(function initPortalUserNotifications() {
  function run() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem("ceosvg_student_session_v1") || "null"); } catch (e) {}
    if (!raw || !raw.token) return; // Show specifically for registered logged-in Students & Public Users
    var role = raw.role === "public" ? "public" : "student";
    var udise = (raw.student && raw.student.school_udise) ? raw.student.school_udise : "";

    fetch("/api/notifications?role=" + encodeURIComponent(role) + "&udise=" + encodeURIComponent(udise))
      .then(function(r) { return r.ok ? r.json() : null; })
      .then(function(d) {
        if (!d || !d.ok || !Array.isArray(d.notifications) || !d.notifications.length) return;
        var list = d.notifications;
        var seen = [];
        try { seen = JSON.parse(localStorage.getItem("ceosvg_seen_notif_ids_v1") || "[]"); } catch (e) {}
        var unread = list.filter(function(n) { return seen.indexOf(n.id) === -1; }).length;

        var escH = function(s) {
          return String(s == null ? "" : s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
        };

        var bell = document.createElement("button");
        bell.id = "cgUserNotifBell";
        bell.type = "button";
        bell.title = "CEO Office Notifications / அறிவிப்புகள்";
        bell.style.cssText = "position:fixed;right:18px;bottom:142px;z-index:9990;background:linear-gradient(135deg,#1d4ed8,#0f766e);color:#fff;border:2px solid #fff;border-radius:999px;padding:9px 14px;font-family:inherit;font-size:13px;font-weight:800;box-shadow:0 8px 24px rgba(15,23,42,0.28);cursor:pointer;display:flex;align-items:center;gap:6px;";
        bell.innerHTML = '🔔 <span>Alerts • அறிவிப்புகள்</span>' + (unread > 0 ? '<span id="cgNotifBadge" style="background:#ef4444;color:#fff;border-radius:999px;padding:1px 7px;font-size:11px;font-weight:900;">' + unread + '</span>' : '');
        document.body.appendChild(bell);

        var modal = document.createElement("div");
        modal.id = "cgUserNotifModal";
        modal.style.cssText = "display:none;position:fixed;inset:0;background:rgba(15,23,42,0.65);z-index:10050;align-items:center;justify-content:center;padding:16px;";
        var itemsHtml = list.map(function(n) {
          var bc = n.priority === "urgent" ? "#dc2626" : (n.priority === "important" ? "#d97706" : "#2563eb");
          var bg = n.priority === "urgent" ? "#fef2f2" : (n.priority === "important" ? "#fffbeb" : "#f8fafc");
          var tag = n.priority === "urgent" ? "🔴 URGENT" : (n.priority === "important" ? "🟠 IMPORTANT" : "🔵 INFO");
          return '<div style="padding:11px 13px;border-radius:10px;border:1px solid #e2e8f0;border-left:4px solid ' + bc + ';background:' + bg + ';margin-bottom:9px;">'
            + '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">'
            + '<strong style="color:#0f172a;font-size:13.5px;">' + tag + ' • ' + escH(n.title) + '</strong>'
            + '<span style="font-size:11px;color:#64748b;">' + escH((n.created_at || "").slice(0, 10)) + '</span>'
            + '</div>'
            + '<div style="font-size:13px;color:#334155;margin-top:5px;line-height:1.5;white-space:pre-line;">' + escH(n.message) + '</div>'
            + (n.action_url ? '<a href="' + escH(n.action_url) + '" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:6px;font-size:12px;font-weight:800;color:#1d4ed8;">🔗 இணைப்பைத் திற / Open Link →</a>' : '')
            + '</div>';
        }).join("");

        modal.innerHTML = '<div style="background:#fff;border-radius:16px;max-width:500px;width:100%;max-height:85vh;overflow-y:auto;padding:20px;box-shadow:0 24px 48px rgba(0,0,0,0.3);font-family:inherit;">'
          + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">'
          + '<h3 style="margin:0;font-size:16px;color:#0f172a;">🔔 Notifications • அறிவிப்புகள்</h3>'
          + '<button type="button" id="cgNotifCloseBtn" style="border:none;background:#f1f5f9;border-radius:8px;padding:5px 10px;font-weight:800;cursor:pointer;">✕</button>'
          + '</div>'
          + itemsHtml
          + '<div style="text-align:right;margin-top:8px;"><button type="button" id="cgNotifReadBtn" style="background:#0f766e;color:#fff;border:none;border-radius:8px;padding:7px 14px;font-weight:800;font-size:12.5px;cursor:pointer;">✓ Mark All Read / அனைத்தும் படித்தேன்</button></div>'
          + '</div>';
        document.body.appendChild(modal);

        bell.onclick = function() { modal.style.display = "flex"; };
        modal.onclick = function(e) { if (e.target === modal) modal.style.display = "none"; };
        document.getElementById("cgNotifCloseBtn").onclick = function() { modal.style.display = "none"; };
        document.getElementById("cgNotifReadBtn").onclick = function() {
          var allIds = list.map(function(n) { return n.id; });
          try { localStorage.setItem("ceosvg_seen_notif_ids_v1", JSON.stringify(allIds)); } catch (e) {}
          var b = document.getElementById("cgNotifBadge");
          if (b) b.remove();
          modal.style.display = "none";
        };
      })
      .catch(function() {});
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
})();

/* ==========================================================================
   v4.73: GLOBAL ONE-CLICK SSO BRIDGE FROM portal.ceosvg.in (?sso_code=...)
   ========================================================================== */
(function () {
  try {
    var path = (window.location.pathname || "").toLowerCase();
    if (path.indexOf("school-dashboard") !== -1) return; // handled natively by school-dashboard.html
    var url = new URL(window.location.href);
    var ssoCode = (url.searchParams.get("sso_code") || "").trim();
    if (!ssoCode) return;
    url.searchParams.delete("sso_code");
    window.history.replaceState({}, document.title, url.pathname + (url.search || "") + (url.hash || ""));
    fetch("/api/school-auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "portal_sso", sso_code: ssoCode })
    })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.ok && d.token) {
          var str = JSON.stringify({ token: d.token, school: d.school, auth_source: "portal.ceosvg.in", sso: true });
          sessionStorage.setItem("ceosvg_school_session_v1", str);
          localStorage.setItem("ceosvg_school_session_v1", str);
          window.location.href = "/school-dashboard.html";
        } else {
          alert((d && d.error) || "portal.ceosvg.in SSO இணைப்பு காலாவதியாகிவிட்டது. மீண்டும் உள்நுழையவும்.");
        }
      })
      .catch(function () {});
  } catch (e) {}
})();
